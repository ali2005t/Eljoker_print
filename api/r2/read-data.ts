import { GetObjectCommand, S3Client } from '@aws-sdk/client-s3';
import firebaseConfig from './firebaseConfig.js';

type VercelRequest = { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown };
type VercelResponse = { status(code: number): VercelResponse; json(value: unknown): void; setHeader(name: string, value: string): void };

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ error: 'Method not allowed' }); }
  try {
    const auth = req.headers.authorization;
    const token = typeof auth === 'string' && auth.startsWith('Bearer ') ? auth.slice(7) : '';
    if (!token || token.length > 4096) return res.status(403).json({ error: 'غير مصرح.' });
    const lookup = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(firebaseConfig.apiKey)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ idToken: token }),
    });
    if (!lookup.ok) return res.status(403).json({ error: 'غير مصرح.' });
    const authBody = await lookup.json() as { users?: Array<{ localId?: string; email?: string; emailVerified?: boolean }> };
    const user = authBody.users?.[0];
    if (!user?.localId || !user.email || !user.emailVerified) return res.status(403).json({ error: 'غير مصرح.' });
    const email = user.email.toLowerCase();
    let admin = email === 'lwlmho44@gmail.com';
    const base = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(firebaseConfig.projectId)}/databases/${encodeURIComponent(firebaseConfig.firestoreDatabaseId)}/documents`;
    if (!admin) {
      for (const path of [`devEmails/${encodeURIComponent(email)}`, `adminEmails/${encodeURIComponent(email)}`, `admins/${encodeURIComponent(user.localId)}`]) {
        const role = await fetch(`${base}/${path}`, { headers: { Authorization: `Bearer ${token}` } });
        if (role.ok) { admin = true; break; }
      }
    }
    if (!admin) return res.status(403).json({ error: 'غير مصرح.' });

    const body = (req.body ?? {}) as { key?: unknown };
    const key = typeof body.key === 'string' ? body.key : '';
    if (!/^private\/(order-design|order-receipt)\/[a-zA-Z0-9-]+\.(jpg|png|webp)$/.test(key)) {
      return res.status(400).json({ error: 'مفتاح الملف غير صالح.' });
    }
    const endpoint = process.env.R2_ENDPOINT;
    const accessKeyId = process.env.R2_ACCESS_KEY_ID;
    const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;
    const bucket = process.env.R2_BUCKET_NAME;
    if (!endpoint || !accessKeyId || !secretAccessKey || !bucket) throw new Error('R2_NOT_CONFIGURED');
    const s3 = new S3Client({ region: 'auto', endpoint, credentials: { accessKeyId, secretAccessKey } });
    const object = await s3.send(new GetObjectCommand({ Bucket: bucket, Key: key }));
    const bytes = await object.Body?.transformToByteArray();
    if (!bytes?.length || bytes.length > 240_000) return res.status(404).json({ error: 'الملف غير موجود أو حجمه غير صالح.' });
    const mime = object.ContentType || (key.endsWith('.png') ? 'image/png' : key.endsWith('.webp') ? 'image/webp' : 'image/jpeg');
    return res.status(200).json({ dataUrl: `data:${mime};base64,${Buffer.from(bytes).toString('base64')}` });
  } catch (error) {
    console.error('R2 private image read failed:', error);
    return res.status(500).json({ error: 'تعذّر قراءة المرفق.' });
  }
}
