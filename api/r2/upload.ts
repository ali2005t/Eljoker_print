import { randomUUID } from 'node:crypto';
import { PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

type VercelRequest = { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown };
type VercelResponse = { status(code: number): VercelResponse; json(value: unknown): void; setHeader(name: string, value: string): void };

const MAX_DATA_URL_LENGTH = 320_000;
const IMAGE_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;

function client() {
  const account = process.env.R2_ACCOUNT_ID;
  const endpoint = process.env.R2_ENDPOINT;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!account || !endpoint || !accessKeyId || !secretAccessKey || !bucket) {
    throw new Error('R2_NOT_CONFIGURED');
  }
  return {
    bucket,
    s3: new S3Client({
      region: 'auto',
      endpoint,
      credentials: { accessKeyId, secretAccessKey },
    }),
  };
}

async function hasVerifiedFirebaseUser(req: VercelRequest): Promise<boolean> {
  const auth = req.headers.authorization;
  const token = typeof auth === 'string' && auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token || token.length > 4096 || !process.env.FIREBASE_APPLET_CONFIG) return false;
  let config: { apiKey: string };
  try { config = JSON.parse(process.env.FIREBASE_APPLET_CONFIG); } catch { return false; }
  const lookup = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(config.apiKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }),
  });
  if (!lookup.ok) return false;
  const body = await lookup.json() as { users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }> };
  const user = body.users?.[0];
  return Boolean(user?.localId && user.email && user.emailVerified);
}

async function isAdmin(req: VercelRequest): Promise<boolean> {
  const auth = req.headers.authorization;
  const token = typeof auth === 'string' && auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token || token.length > 4096) return false;
  const rawConfig = process.env.FIREBASE_APPLET_CONFIG;
  if (!rawConfig) return false;
  let config: { projectId: string; apiKey: string; firestoreDatabaseId: string };
  try { config = JSON.parse(rawConfig); } catch { return false; }

  const lookup = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(config.apiKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }),
  });
  if (!lookup.ok) return false;
  const body = await lookup.json() as { users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }> };
  const user = body.users?.[0];
  if (!user?.localId || !user.email || !user.emailVerified) return false;
  const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(config.projectId)}/databases/${encodeURIComponent(config.firestoreDatabaseId)}/documents`;
  const email = user.email.toLowerCase();
  const paths = email === 'lwlmho44@gmail.com'
    ? []
    : [`devEmails/${encodeURIComponent(email)}`, `adminEmails/${encodeURIComponent(email)}`, `admins/${encodeURIComponent(user.localId)}`];
  if (email === 'lwlmho44@gmail.com') return true;
  for (const path of paths) {
    const res = await fetch(`${base}/${path}`, { headers: { Authorization: `Bearer ${token}` } });
    if (res.ok) return true;
  }
  return false;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  try {
    const body = (req.body ?? {}) as { imageDataUrl?: unknown; purpose?: unknown };
    if (typeof body.imageDataUrl !== 'string' || body.imageDataUrl.length > MAX_DATA_URL_LENGTH) {
      return res.status(400).json({ error: 'حجم الصورة غير صالح.' });
    }
    const match = IMAGE_RE.exec(body.imageDataUrl);
    if (!match) return res.status(400).json({ error: 'نوع الصورة غير مدعوم.' });
    if (!(await hasVerifiedFirebaseUser(req))) return res.status(401).json({ error: 'يرجى تسجيل الدخول أولًا.' });
    const purpose = body.purpose;
    const publicAsset = purpose === 'product' || purpose === 'banner' || purpose === 'section';
    const privateAsset = purpose === 'order-design' || purpose === 'order-receipt';
    if (!publicAsset && !privateAsset) return res.status(400).json({ error: 'نوع الملف غير مسموح.' });
    if (publicAsset && !(await isAdmin(req))) return res.status(403).json({ error: 'غير مصرح برفع ملفات المتجر.' });

    const { bucket, s3 } = client();
    const mime = match[1];
    const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/png' ? 'png' : 'webp';
    const prefix = publicAsset ? 'public' : 'private';
    const key = `${prefix}/${String(purpose)}/${randomUUID()}.${ext}`;
    const bytes = Buffer.from(match[2], 'base64');
    if (!bytes.length || bytes.length > 240_000) return res.status(400).json({ error: 'حجم الصورة بعد فك الترميز غير صالح.' });
    await s3.send(new PutObjectCommand({
      Bucket: bucket, Key: key, Body: bytes, ContentType: mime,
      CacheControl: publicAsset ? 'public, max-age=31536000, immutable' : 'private, no-store',
      Metadata: { purpose: String(purpose) },
    }));
    return res.status(200).json({ key, url: publicAsset ? `/api/r2/image?key=${encodeURIComponent(key)}` : '' });
  } catch (error) {
    console.error('R2 upload failed:', error);
    return res.status(500).json({ error: 'تعذّر حفظ الصورة في التخزين.' });
  }
}
