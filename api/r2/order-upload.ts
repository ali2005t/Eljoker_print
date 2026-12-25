import { randomUUID } from 'node:crypto';
import { HeadObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3';

type VercelRequest = {
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  body?: unknown;
};
type VercelResponse = {
  status(code: number): VercelResponse;
  json(value: unknown): void;
  setHeader(name: string, value: string): void;
};

const MAX_DATA_URL_LENGTH = 320_000;
const MAX_BYTES = 240_000;
const IMAGE_RE = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/;
const ALLOWED_ORIGINS = new Set([
  'https://eljokerprint.online',
  'https://www.eljokerprint.online',
  'https://eljoker-print-git-r2-migration-ali2005ts-projects.vercel.app',
  'http://localhost:3000',
  'http://localhost:5173',
]);
const recentUploads = new Map<string, number[]>();

function client() {
  const endpoint = process.env.R2_ENDPOINT;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) {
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

function allowedOrigin(req: VercelRequest): boolean {
  const origin = req.headers.origin;
  return typeof origin === 'string' && ALLOWED_ORIGINS.has(origin);
}

function allowUpload(ip: string): boolean {
  const now = Date.now();
  const recent = (recentUploads.get(ip) ?? []).filter((time) => now - time < 10 * 60 * 1000);
  if (recent.length >= 4) return false;
  recent.push(now);
  recentUploads.set(ip, recent);
  if (recentUploads.size > 5000) {
    for (const [key, times] of recentUploads) {
      if (!times.some((time) => now - time < 10 * 60 * 1000)) recentUploads.delete(key);
    }
  }
  return true;
}

function hasValidImageSignature(bytes: Buffer, mime: string): boolean {
  if (mime === 'image/jpeg') return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mime === 'image/png') return bytes.length > 8 && bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mime === 'image/webp') return bytes.length > 12 && bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
  return false;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }
  if (!allowedOrigin(req)) return res.status(403).json({ error: 'مصدر الطلب غير مسموح.' });

  const forwarded = req.headers['x-forwarded-for'];
  const ip = (typeof forwarded === 'string' ? forwarded.split(',')[0] : Array.isArray(forwarded) ? forwarded[0] : '') || 'unknown';
  if (!allowUpload(ip.trim())) return res.status(429).json({ error: 'تم تجاوز عدد محاولات رفع الصور. حاول بعد قليل.' });

  try {
    const body = (req.body ?? {}) as { imageDataUrl?: unknown; purpose?: unknown };
    if (typeof body.imageDataUrl !== 'string' || body.imageDataUrl.length > MAX_DATA_URL_LENGTH) {
      return res.status(400).json({ error: 'حجم الصورة غير صالح.' });
    }
    const purpose = body.purpose;
    if (purpose !== 'order-design' && purpose !== 'order-receipt') {
      return res.status(400).json({ error: 'نوع المرفق غير مسموح.' });
    }
    const match = IMAGE_RE.exec(body.imageDataUrl);
    if (!match) return res.status(400).json({ error: 'نوع الصورة غير مدعوم.' });

    const mime = match[1];
    const bytes = Buffer.from(match[2], 'base64');
    if (!bytes.length || bytes.length > MAX_BYTES || !hasValidImageSignature(bytes, mime)) {
      return res.status(400).json({ error: 'ملف الصورة غير صالح أو حجمه أكبر من المسموح.' });
    }

    const { bucket, s3 } = client();
    const ext = mime === 'image/jpeg' ? 'jpg' : mime === 'image/png' ? 'png' : 'webp';
    const key = `private/${purpose}/${randomUUID()}.${ext}`;
    await s3.send(new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: bytes,
      ContentType: mime,
      CacheControl: 'private, no-store',
      Metadata: { purpose },
    }));
    const verified = await s3.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    if (verified.ContentLength !== bytes.length || verified.ContentType !== mime) {
      throw new Error('R2_OBJECT_VERIFICATION_FAILED');
    }
    return res.status(200).json({ key });
  } catch (error) {
    console.error('R2 customer attachment upload failed:', error);
    return res.status(500).json({ error: 'تعذّر حفظ المرفق في التخزين. حاول مرة أخرى.' });
  }
}
