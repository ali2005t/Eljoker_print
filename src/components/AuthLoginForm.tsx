import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Loader2,
  LogOut,
  MailCheck,
  RefreshCw,
} from 'lucide-react';
import type { User } from 'firebase/auth';

interface AuthLoginFormProps {
  user: User | null;
  authLoading: boolean;
  authError: string;
  authSuccess: string;
  googleLabel: string;
  onEmailSubmit: (email: string, password: string) => Promise<void>;
  onGoogleClick: () => Promise<void>;
  onResetPassword: (email: string) => Promise<boolean>;
  onResendVerification: () => Promise<boolean>;
  onRefreshVerification: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackHome: () => void;
}

export function AuthLoginForm({
  user,
  authLoading,
  authError,
  authSuccess,
  googleLabel,
  onEmailSubmit,
  onGoogleClick,
  onResetPassword,
  onResendVerification,
  onRefreshVerification,
  onSignOut,
  onBackHome,
}: AuthLoginFormProps) {
  const [email, setEmail] = useState(user?.email ?? '');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    await onEmailSubmit(email, password);
  };

  return (
    <div className="space-y-4 text-right">
      {authError && (
        <p className="p-3 rounded-lg bg-rose-500/15 border border-rose-500/35 text-xs font-semibold text-rose-200 leading-relaxed text-center">
          {authError}
        </p>
      )}

      {authSuccess && (
        <p className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/35 text-xs font-semibold text-emerald-200 leading-relaxed text-center">
          {authSuccess}
        </p>
      )}

      {user && !user.emailVerified && (
        <div className="p-3.5 rounded-xl bg-amber-500/12 border border-amber-500/35 space-y-2.5">
          <p className="text-xs font-bold text-amber-200 leading-relaxed">
            الحساب{' '}
            <span dir="ltr" className="text-white">
              {user.email}
            </span>{' '}
            مسجّل دخول لكنه يحتاج تأكيد البريد الإلكتروني للوصول للوحة التحكم.
          </p>
          <div className="flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              disabled={authLoading}
              onClick={onResendVerification}
              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/35 text-amber-100 text-xs font-bold transition-colors disabled:opacity-60"
            >
              <MailCheck className="w-4 h-4 shrink-0" />
              <span>إعادة إرسال رابط التفعيل</span>
            </button>
            <button
              type="button"
              disabled={authLoading}
              onClick={onRefreshVerification}
              className="flex-1 min-h-[40px] inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white/[0.08] hover:bg-white/[0.14] text-white text-xs font-bold transition-colors disabled:opacity-60"
            >
              <RefreshCw className="w-4 h-4 shrink-0" />
              <span>تحديث الحالة</span>
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-3">
        <div className="space-y-1.5">
          <label
            htmlFor="auth-email"
            className="block text-xs font-bold text-white/75"
          >
            البريد الإلكتروني
          </label>
          <input
            id="auth-email"
            type="email"
            dir="ltr"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@example.com"
            className="w-full min-h-[46px] px-3.5 rounded-xl bg-[#0B0B0D] border border-white/12 focus:border-[#FF6A13] focus:outline-none text-sm text-white placeholder:text-white/30 transition-colors"
          />
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="auth-password"
              className="block text-xs font-bold text-white/75"
            >
              كلمة المرور
            </label>
            <button
              type="button"
              disabled={authLoading}
              onClick={() => void onResetPassword(email)}
              className="text-[11px] font-bold text-[#FF8A3D] hover:text-[#FF6A13] transition-colors disabled:opacity-50"
            >
              نسيت كلمة المرور؟
            </button>
          </div>
          <div className="relative">
            <input
              id="auth-password"
              type={showPassword ? 'text' : 'password'}
              dir="ltr"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full min-h-[46px] pr-3.5 pl-11 rounded-xl bg-[#0B0B0D] border border-white/12 focus:border-[#FF6A13] focus:outline-none text-sm text-white placeholder:text-white/30 transition-colors"
            />
            <button
              type="button"
              aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
              onClick={() => setShowPassword((prev) => !prev)}
              className="absolute inset-y-0 left-0 w-10 flex items-center justify-center text-white/50 hover:text-white transition-colors"
            >
              {showPassword ? (
                <EyeOff className="w-4 h-4" />
              ) : (
                <Eye className="w-4 h-4" />
              )}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={authLoading}
          className="w-full min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-sm sm:text-base transition-colors disabled:opacity-60"
        >
          {authLoading ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>جارٍ تسجيل الدخول...</span>
            </>
          ) : (
            <span>تسجيل الدخول</span>
          )}
        </button>
      </form>

      <div className="flex items-center gap-3 text-[11px] text-white/35">
        <span className="h-px flex-1 bg-white/10" />
        <span>أو</span>
        <span className="h-px flex-1 bg-white/10" />
      </div>

      <div className="space-y-2.5">
        <button
          type="button"
          disabled={authLoading}
          onClick={onGoogleClick}
          className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-white/90 font-bold text-sm transition-colors disabled:opacity-60"
        >
          <span>{googleLabel}</span>
        </button>

        {user && (
          <button
            type="button"
            disabled={authLoading}
            onClick={onSignOut}
            className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl bg-white/[0.04] hover:bg-white/[0.09] text-white/80 font-bold text-sm transition-colors disabled:opacity-60"
          >
            <LogOut className="w-4 h-4" />
            <span>تسجيل الخروج</span>
          </button>
        )}

        <button
          type="button"
          onClick={onBackHome}
          className="w-full min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2 rounded-xl border border-white/10 hover:border-white/25 text-white/70 hover:text-white font-bold text-sm transition-colors"
        >
          <ArrowRight className="w-4 h-4 text-[#FF6A13]" />
          <span>العودة للموقع</span>
        </button>
      </div>
    </div>
  );
}
