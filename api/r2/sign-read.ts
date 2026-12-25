import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import firebaseConfig from './firebaseConfig.js';

type VercelRequest = { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown };
type VercelResponse = { status(code: number): VercelResponse; json(value: unknown): void; setHeader(name: string, value: string): void };

function storage() {
  const endpoint = process.env.R2_ENDPOINT;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) throw new Error('R2_NOT_CONFIGURED');
  return { bucket, s3: new S3Client({ region: 'auto', endpoint, credentials: { accessKeyId, secretAccessKey } }) };
}

async function isAdmin(req: VercelRequest): Promise<boolean> {
  const auth = req.headers.authorization;
  const token = typeof auth === 'string' && auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token || token.length > 4096) return false;
  const lookup = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }),
  });
  if (!lookup.ok) return false;
  const body = await lookup.json() as { users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }> };
  const user = body.users?.[0];
  if (!user?.localId || !user.email || !user.emailVerified) return false;
  const email = user.email.toLowerCase();
  if (email === 'lwlmho44@gmail.com') return true;
  const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${encodeURIComponent(firebaseConfig.firestoreDatabaseId)}/documents`;
  for (const path of [`devEmails/${encodeURIComponent(email)}`, `adminEmails/${encodeURIComponent(email)}`, `admins/${encodeURIComponent(user.localId)}`]) {
    const response = await fetch(`${base}/${path}`, { headers: { Authorization: `Bearer ${token}` } });
    if (response.ok) return true;
  }
  return false;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  try {
    if (!(await isAdmin(req))) return res.status(403).json({ error: 'غير مصرح بعرض مرفقات الطلبات.' });
    const body = (req.body ?? {}) as { key?: unknown; keys?: unknown };
    const keys = Array.isArray(body.keys)
      ? body.keys.filter((value): value is string => typeof value === 'string')
      : typeof body.key === 'string' ? [body.key] : [];
    if (!keys.length || keys.length > 200 || keys.some((key) => !/^private\/(order-design|order-receipt)\/[a-zA-Z0-9-]+\.(jpg|png|webp)$/.test(key))) {
      return res.status(400).json({ error: 'مفاتيح الملفات غير صالحة.' });
    }
    const { bucket, s3 } = storage();
    const entries = await Promise.all(keys.map(async (key) => [
      key,
      await getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 300 }),
    ] as const));
    return res.status(200).json({ urls: Object.fromEntries(entries) });
  } catch (error) {
    console.error('R2 signed read failed:', error);
    return res.status(500).json({ error: 'تعذّر تجهيز رابط المرفق.' });
  }
}
