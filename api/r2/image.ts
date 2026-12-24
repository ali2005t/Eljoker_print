import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';

type VercelRequest = { method?: string; headers: Record<string, string | string[] | undefined>; query?: Record<string, string | string[] | undefined> };
type VercelResponse = { status(code: number): VercelResponse; json(value: unknown): void; redirect(code: number, url: string): void; setHeader(name: string, value: string): void };

function client() {
  const endpoint = process.env.R2_ENDPOINT;
  const accessKeyId = process.env.R2_ACCESS_KEY_ID;
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
  const bucket = process.env.R2_BUCKET_NAME;
  if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) throw new Error('R2_NOT_CONFIGURED');
  return {
    bucket,
    s3: new S3Client({ region: 'auto', endpoint, credentials: { accessKeyId, secretAccessKey } }),
  };
}

async function isAdmin(req: VercelRequest): Promise<boolean> {
  const auth = req.headers.authorization;
  const token = typeof auth === 'string' && auth.startsWith('Bearer ') ? auth.slice(7) : '';
  if (!token || token.length > 4096 || !process.env.FIREBASE_APPLET_CONFIG) return false;
  let config: { projectId: string; apiKey: string; firestoreDatabaseId: string };
  try { config = JSON.parse(process.env.FIREBASE_APPLET_CONFIG); } catch { return false; }
  const lookup = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(config.apiKey)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }),
  });
  if (!lookup.ok) return false;
  const body = await lookup.json() as { users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }> };
  const user = body.users?.[0];
  if (!user?.localId || !user.email || !user.emailVerified) return false;
  const email = user.email.toLowerCase();
  if (email === 'lwlmho44@gmail.com') return true;
  const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(config.projectId)}/databases/${encodeURIComponent(config.firestoreDatabaseId)}/documents`;
  for (const path of [`devEmails/${encodeURIComponent(email)}`, `adminEmails/${encodeURIComponent(email)}`, `admins/${encodeURIComponent(user.localId)}`]) {
    const r = await fetch(`${base}/${path}`, { headers: { Authorization: `Bearer ${token}` } });
    if (r.ok) return true;
  }
  return false;
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'GET') { res.setHeader('Allow', 'GET'); return res.status(405).json({ error: 'Method not allowed' }); }
  try {
    const key = typeof req.query?.key === 'string' ? req.query.key : '';
    if (!key || key.length > 500 || key.includes('..') || key.startsWith('/') || key.includes('\\')) {
      return res.status(400).json({ error: 'رابط الصورة غير صالح.' });
    }
    const isPublic = key.startsWith('public/');
    const isPrivate = key.startsWith('private/');
    if (!isPublic && !isPrivate) return res.status(404).json({ error: 'الصورة غير موجودة.' });
    if (isPrivate && !(await isAdmin(req))) return res.status(403).json({ error: 'غير مصرح بعرض هذا الملف.' });
    const { bucket, s3 } = client();
    const signed = await getSignedUrl(s3, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 120 });
    res.setHeader('Cache-Control', isPublic ? 'public, max-age=60' : 'private, no-store');
    return res.redirect(302, signed);
  } catch (error) {
    console.error('R2 image read failed:', error);
    return res.status(500).json({ error: 'تعذّر تحميل الصورة.' });
  }
}
