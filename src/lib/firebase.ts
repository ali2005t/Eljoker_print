import { getApps, initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  inMemoryPersistence,
  initializeAuth,
  sendEmailVerification,
  signOut,
} from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

export const BOOTSTRAPPED_ADMIN_EMAIL = 'lwlmho44@gmail.com';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export type ProvisionAccountResult =
  | 'created_email_sent'
  | 'created_email_failed'
  | 'already_exists';

function getSecondaryAuth() {
  const name = 'user-provisioner';
  const existing = getApps().find((a) => a.name === name);
  const secondaryApp = existing ?? initializeApp(firebaseConfig, name);
  try {
    return initializeAuth(secondaryApp, { persistence: inMemoryPersistence });
  } catch {
    return getAuth(secondaryApp);
  }
}

export async function provisionEmailPasswordAccount(
  email: string,
  password: string
): Promise<ProvisionAccountResult> {
  const secondaryAuth = getSecondaryAuth();
  try {
    const cred = await createUserWithEmailAndPassword(secondaryAuth, email, password);
    let emailSent = false;
    try {
      await sendEmailVerification(cred.user);
      emailSent = true;
    } catch {
      emailSent = false;
    }
    await signOut(secondaryAuth);
    return emailSent ? 'created_email_sent' : 'created_email_failed';
  } catch (err) {
    const code =
      err && typeof err === 'object' && 'code' in err ? String(err.code) : '';
    if (code === 'auth/email-already-in-use') {
      return 'already_exists';
    }
    if (code === 'auth/weak-password') {
      throw new Error('كلمة المرور ضعيفة، يجب ألا تقل عن 6 أحرف.');
    }
    if (code === 'auth/invalid-email') {
      throw new Error('صيغة البريد الإلكتروني غير صحيحة.');
    }
    if (code === 'auth/operation-not-allowed') {
      throw new Error(
        'تسجيل الدخول بالبريد الإلكتروني وكلمة المرور غير مفعّل في Firebase Console (Authentication → Sign-in method).'
      );
    }
    throw new Error(
      code
        ? `تعذّر إنشاء حساب الدخول (${code}).`
        : 'تعذّر إنشاء حساب الدخول في Firebase Authentication.'
    );
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function formatFriendlyFirestoreError(
  raw: string,
  fallback = 'حدث خطأ أثناء الاتصال بقاعدة البيانات.'
): string {
  if (!raw) return fallback;
  if (
    raw.includes('Quota limit exceeded') ||
    raw.includes('Quota exceeded') ||
    raw.includes('Free daily read units') ||
    raw.includes('Free daily write units')
  ) {
    return 'تم استهلاك الحد اليومي المجاني لقراءات قاعدة البيانات (Firestore). سيعود للعمل تلقائيًا عند التصفير اليومي (حوالي 10 صباحًا بتوقيت القاهرة) أو بعد ترقية القاعدة من Firebase Console.';
  }
  if (raw.includes('Missing or insufficient permissions') || raw.includes('permission-denied')) {
    return 'ليس لديك صلاحية تنفيذ هذا الإجراء حاليًا.';
  }
  if (raw.trim().startsWith('{') && raw.includes('"error"')) {
    return fallback;
  }
  return raw;
}

let connectionTested = false;

export async function testConnection(): Promise<void> {
  if (connectionTested) return;
  connectionTested = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes('the client is offline')
    ) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
