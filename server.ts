import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import {
  CANONICAL_ORIGIN,
  buildSitemapXml,
  fetchAllSeoProducts,
  fetchSeoProductById,
  injectProductSeoIntoHtml,
  isValidProductId,
} from './api/_lib/seo.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const BOOTSTRAPPED_ADMIN_EMAIL = 'lwlmho44@gmail.com';
const MAX_RECEIPT_DATA_URL_LEN = 320_000;

interface FirebaseAppletConfig {
  projectId: string;
  apiKey: string;
  firestoreDatabaseId: string;
}

let cachedFirebaseConfig: FirebaseAppletConfig | null = null;
function getFirebaseConfig(): FirebaseAppletConfig {
  if (cachedFirebaseConfig) return cachedFirebaseConfig;
  const configPath = path.resolve(__dirname, 'firebase-applet-config.json');
  const raw = fs.readFileSync(configPath, 'utf-8');
  cachedFirebaseConfig = JSON.parse(raw) as FirebaseAppletConfig;
  return cachedFirebaseConfig;
}

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('MISSING_GEMINI_API_KEY');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

async function verifyAdminBearerToken(
  authHeader: string | undefined
): Promise<{ ok: true; uid: string; email: string } | { ok: false; status: number; error: string }> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return {
      ok: false,
      status: 401,
      error: 'يرجى تسجيل الدخول بحساب الإدارة أولًا.',
    };
  }
  const idToken = authHeader.slice('Bearer '.length).trim();
  if (!idToken || idToken.length > 4096) {
    return { ok: false, status: 401, error: 'رمز الدخول غير صالح.' };
  }

  const fb = getFirebaseConfig();
  const lookupUrl = `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(fb.apiKey)}`;
  const lookupRes = await fetch(lookupUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ idToken }),
  });

  if (!lookupRes.ok) {
    return {
      ok: false,
      status: 401,
      error: 'انتهت صلاحية الجلسة، يرجى إعادة تسجيل الدخول.',
    };
  }

  const data = (await lookupRes.json()) as {
    users?: Array<{
      localId?: string;
      email?: string;
      emailVerified?: boolean;
    }>;
  };
  const user = data.users?.[0];
  if (!user?.localId || !user.email || !user.emailVerified) {
    return {
      ok: false,
      status: 403,
      error: 'الحساب غير موثّق أو لا يملك صلاحية الدخول.',
    };
  }

  const emailLower = user.email.toLowerCase();
  const baseDocsUrl = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(
    fb.projectId
  )}/databases/${encodeURIComponent(fb.firestoreDatabaseId)}/documents`;

  // 0) Developer owner always retains access
  if (emailLower === BOOTSTRAPPED_ADMIN_EMAIL) {
    return { ok: true, uid: user.localId, email: emailLower };
  }
  const devEmailRes = await fetch(
    `${baseDocsUrl}/devEmails/${encodeURIComponent(emailLower)}`,
    { method: 'GET', headers: { Authorization: `Bearer ${idToken}` } }
  );
  if (devEmailRes.ok) {
    return { ok: true, uid: user.localId, email: emailLower };
  }

  // 1) Check self-service email-keyed admin collection
  const emailAdminRes = await fetch(
    `${baseDocsUrl}/adminEmails/${encodeURIComponent(emailLower)}`,
    { method: 'GET', headers: { Authorization: `Bearer ${idToken}` } }
  );
  if (emailAdminRes.ok) {
    return { ok: true, uid: user.localId, email: emailLower };
  }

  // 2) Check UID-keyed admins collection
  const adminRes = await fetch(
    `${baseDocsUrl}/admins/${encodeURIComponent(user.localId)}`,
    { method: 'GET', headers: { Authorization: `Bearer ${idToken}` } }
  );
  if (adminRes.ok) {
    return { ok: true, uid: user.localId, email: emailLower };
  }

  // 3) Check initial bootstrap owner (unless disabled in /storeConfig/security)
  if (emailLower === BOOTSTRAPPED_ADMIN_EMAIL) {
    const secRes = await fetch(`${baseDocsUrl}/storeConfig/security`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${idToken}` },
    });
    if (secRes.ok) {
      const secDoc = (await secRes.json()) as {
        fields?: { allowBootstrapOwner?: { booleanValue?: boolean } };
      };
      const enabled = secDoc.fields?.allowBootstrapOwner?.booleanValue;
      if (enabled === false) {
        return {
          ok: false,
          status: 403,
          error: 'تم تعطيل صلاحية الحساب المبدئي من إعدادات لوحة التحكم.',
        };
      }
    }
    return { ok: true, uid: user.localId, email: emailLower };
  }

  return {
    ok: false,
    status: 403,
    error: 'هذا الحساب غير مصرّح له باستخدام فحص الإيصالات.',
  };
}

function parseDataUrlImage(
  raw: unknown
): { mimeType: 'image/jpeg' | 'image/png' | 'image/webp'; base64: string } | null {
  if (typeof raw !== 'string' || raw.length === 0 || raw.length > MAX_RECEIPT_DATA_URL_LEN) {
    return null;
  }
  const match = raw.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return null;
  return {
    mimeType: match[1] as 'image/jpeg' | 'image/png' | 'image/webp',
    base64: match[2],
  };
}

function sanitizeText(val: unknown, maxLen: number): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

async function startServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '12mb' }));

  // Vercel runs files under api/ as serverless functions. The local Express
  // server needs to dispatch those handlers itself; otherwise Vite treats
  // requests such as /api/r2/image.ts as browser modules and shows a parse
  // error overlay.
  const r2ApiHandlers = await Promise.all([
    import('./api/r2/image.ts'),
    import('./api/r2/upload.ts'),
    import('./api/r2/order-upload.ts'),
    import('./api/r2/read-data.ts'),
    import('./api/r2/sign-read.ts'),
  ]);
  const r2ApiRoutes = [
    { paths: ['/api/r2/image', '/api/r2/image.ts'], handler: r2ApiHandlers[0].default },
    { paths: ['/api/r2/upload', '/api/r2/upload.ts'], handler: r2ApiHandlers[1].default },
    { paths: ['/api/r2/order-upload', '/api/r2/order-upload.ts'], handler: r2ApiHandlers[2].default },
    { paths: ['/api/r2/read-data', '/api/r2/read-data.ts'], handler: r2ApiHandlers[3].default },
    { paths: ['/api/r2/sign-read', '/api/r2/sign-read.ts'], handler: r2ApiHandlers[4].default },
  ];
  for (const route of r2ApiRoutes) {
    app.all(route.paths, (req, res) => {
      void (
        route.handler as (
          r: {
            method?: string;
            headers: Record<string, string | string[] | undefined>;
            body?: unknown;
            query?: Record<string, string | string[] | undefined>;
          },
          s: Response
        ) => Promise<unknown>
      )(
        {
          method: req.method,
          headers: req.headers as Record<string, string | string[] | undefined>,
          body: req.body,
          query: req.query as Record<string, string | string[] | undefined>,
        },
        res
      );
    });
  }

  app.get('/sitemap.xml', async (_req: Request, res: Response) => {
    try {
      const products = await fetchAllSeoProducts();
      const xml = buildSitemapXml(products, CANONICAL_ORIGIN);
      res.setHeader('Content-Type', 'application/xml; charset=utf-8');
      res.setHeader('Cache-Control', 'public, max-age=3600');
      res.status(200).send(xml);
    } catch (err) {
      console.error('Sitemap generation failed:', err);
      res.status(500).send('Unable to generate sitemap.');
    }
  });

  app.post('/api/verify-receipt', async (req: Request, res: Response) => {
    try {
      const authCheck = await verifyAdminBearerToken(req.headers.authorization);
      if (!authCheck.ok) {
        res.status(authCheck.status).json({ error: authCheck.error });
        return;
      }

      const body = (req.body ?? {}) as Record<string, unknown>;
      const parsedImage = parseDataUrlImage(body.imageDataUrl);
      if (!parsedImage) {
        res.status(400).json({
          error: 'صورة الإيصال غير صالحة أو حجمها يتجاوز الحد المسموح.',
        });
        return;
      }

      const orderCode = sanitizeText(body.orderCode, 24);
      const paymentMethodName = sanitizeText(body.paymentMethodName, 80);
      const expectedAccount = sanitizeText(body.expectedAccount, 180);
      const paymentReference = sanitizeText(body.paymentReference, 120);
      const rawAmount = Number(body.expectedAmount);
      const expectedAmount =
        Number.isFinite(rawAmount) && rawAmount > 0 ? Math.round(rawAmount) : 0;

      const ai = getAiClient();

      const systemInstruction = `أنت خبير تدقيق مالي متخصص في فحص إيصالات التحويل المصرية (فودافون كاش، أورنج كاش، اتصالات كاش، WE Pay، إنستاباي InstaPay، والتحويلات البنكية المصرية).
مهمتك تحليل صورة الإيصال بعناية ومقارنتها مع بيانات الطلب المتوقعة، واكتشاف أي علامات تزوير أو تعديل فوتوشوب مثل:
- اختلاف نوع أو حجم أو محاذاة الخط في الأرقام أو التاريخ أو رقم المستلم.
- آثار تعديل أو ضبابية أو مربعات لون مختلف خلف الأرقام.
- أخطاء لغوية أو تنسيق غير معتاد لتطبيقات الدفع المصرية المعروفة.
- عدم تطابق رقم/عنوان المستلم أو المبلغ أو رقم العملية مع البيانات المتوقعة.
- صورة غير واضحة أو مقصوصة أو لا تبدو كإيصال تحويل حقيقي.

كن موضوعيًا وحذرًا: إذا كانت الصورة تبدو متسقة ولا يوجد تلاعب ظاهر ومطابقة للبيانات المتوقعة اختر "likely_authentic". إذا تعذّرت المطابقة الكاملة أو الصورة غير واضحة أو ينقصها المبلغ/رقم المستلم اختر "needs_review". إذا ظهرت دلائل قوية على تعديل/فبركة أو اختلاف واضح في المبلغ/المستلم أو الصورة ليست إيصالًا اختر "suspicious".
أجب باللغة العربية الواضحة والمختصرة داخل البنية المطلوبة.`;

      const expectedSummary = [
        orderCode ? `- رقم الطلب: ${orderCode}` : null,
        paymentMethodName ? `- طريقة الدفع المختارة: ${paymentMethodName}` : null,
        expectedAccount
          ? `- رقم/عنوان الحساب المتوقع للتحويل إليه: ${expectedAccount}`
          : '- رقم/عنوان الحساب المتوقع: غير مسجل بعد',
        expectedAmount > 0
          ? `- المبلغ التقديري للطلب: ${expectedAmount} جنيه مصري`
          : '- المبلغ التقديري للطلب: غير محدد (قد يكون عربون أو كامل)',
        paymentReference
          ? `- رقم العملية الذي كتبه العميل: ${paymentReference}`
          : null,
      ]
        .filter(Boolean)
        .join('\n');

      const interaction = await ai.interactions.create({
        model: 'gemini-helium',
        store: false,
        system_instruction: systemInstruction,
        generation_config: {
          thinking_level: 'low',
        },
        input: [
          {
            type: 'image',
            mime_type: parsedImage.mimeType,
            data: parsedImage.base64,
          },
          {
            type: 'text',
            text: `افحص صورة إيصال التحويل التالية وقارنها ببيانات الطلب:\n${expectedSummary}`,
          },
        ],
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              verdict: {
                type: 'string',
                enum: ['likely_authentic', 'needs_review', 'suspicious'],
                description:
                  'likely_authentic if receipt looks genuine and matches, needs_review if partial/unclear, suspicious if likely edited/fake/mismatch.',
              },
              confidence: {
                type: 'number',
                description: 'Confidence percentage from 0 to 100.',
              },
              summary: {
                type: 'string',
                description: 'Concise Arabic summary explaining the assessment.',
              },
              extracted: {
                type: 'object',
                properties: {
                  provider: { type: 'string' },
                  amount: { type: 'string' },
                  recipient: { type: 'string' },
                  sender: { type: 'string' },
                  dateTime: { type: 'string' },
                  reference: { type: 'string' },
                },
                required: [
                  'provider',
                  'amount',
                  'recipient',
                  'sender',
                  'dateTime',
                  'reference',
                ],
              },
              checks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    label: { type: 'string' },
                    status: { type: 'string', enum: ['pass', 'warn', 'fail'] },
                    detail: { type: 'string' },
                  },
                  required: ['label', 'status', 'detail'],
                },
              },
            },
            required: ['verdict', 'confidence', 'summary', 'extracted', 'checks'],
          },
        },
      });

      const rawOutput = interaction.output_text?.trim();
      if (!rawOutput) {
        res.status(502).json({
          error: 'لم يُرجع نموذج الفحص نتيجة واضحة، يرجى المحاولة مرة أخرى.',
        });
        return;
      }

      const parsed = JSON.parse(rawOutput) as Record<string, unknown>;
      res.status(200).json({
        ok: true,
        result: parsed,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg === 'MISSING_GEMINI_API_KEY') {
        res.status(503).json({
          error:
            'خدمة الفحص التلقائي غير مفعّلة حاليًا. يرجى التحقق من إعداد GEMINI_API_KEY في الإعدادات.',
        });
        return;
      }
      if (msg.includes('429') || msg.includes('RESOURCE_EXHAUSTED')) {
        res.status(429).json({
          error:
            'تم الوصول لحد الاستخدام المؤقت لخدمة الفحص. يرجى المحاولة بعد قليل.',
        });
        return;
      }
      if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED')) {
        res.status(502).json({
          error:
            'مفتاح خدمة الذكاء الاصطناعي غير صالح. يرجى مراجعته من لوحة الإعدادات.',
        });
        return;
      }
      console.error('Receipt verification error:', err);
      res.status(500).json({
        error: 'تعذّر إتمام فحص الإيصال حاليًا. يرجى مراجعة الإيصال يدويًا.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });

    app.get('/product/:id', async (req: Request, res: Response, next) => {
      try {
        const rawId = String(req.params.id || '').trim();
        if (!isValidProductId(rawId)) return next();
        const template = fs.readFileSync(path.resolve(__dirname, 'index.html'), 'utf-8');
        const transformed = await vite.transformIndexHtml(req.originalUrl, template);
        const product = await fetchSeoProductById(rawId);
        const html = product
          ? injectProductSeoIntoHtml(transformed, product, CANONICAL_ORIGIN)
          : transformed;
        res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
      } catch (err) {
        next(err);
      }
    });

    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('/product/:id', async (req: Request, res: Response) => {
      const baseHtml = fs.readFileSync(path.join(distDir, 'index.html'), 'utf-8');
      const rawId = String(req.params.id || '').trim();
      const product = isValidProductId(rawId)
        ? await fetchSeoProductById(rawId)
        : null;
      const html = product
        ? injectProductSeoIntoHtml(baseHtml, product, CANONICAL_ORIGIN)
        : baseHtml;
      res.status(200).set({ 'Content-Type': 'text/html; charset=utf-8' }).end(html);
    });
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
