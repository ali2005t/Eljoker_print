import {
  AlertTriangle,
  CheckCircle2,
  ExternalLink,
  Megaphone,
  ShieldAlert,
  X,
} from 'lucide-react';
import type { DevMessageRecord, DevMessageTone } from '../types/store';

interface DeveloperMessageModalProps {
  message: DevMessageRecord;
  onClose: () => void;
  previewLabel?: string;
}

const TONE_META: Record<
  DevMessageTone,
  {
    border: string;
    glow: string;
    iconBg: string;
    iconColor: string;
    label: string;
    buttonBg: string;
    Icon: typeof Megaphone;
  }
> = {
  info: {
    border: 'border-[#FF6A13]/45',
    glow: 'bg-[#FF6A13]/15',
    iconBg: 'bg-[#FF6A13]/15 border-[#FF6A13]/35',
    iconColor: 'text-[#FF8A3D]',
    label: 'رسالة من المطور',
    buttonBg: 'bg-[#FF6A13] hover:bg-[#E55A0A]',
    Icon: Megaphone,
  },
  success: {
    border: 'border-emerald-500/45',
    glow: 'bg-emerald-500/15',
    iconBg: 'bg-emerald-500/15 border-emerald-500/35',
    iconColor: 'text-emerald-300',
    label: 'تحديث جديد من المطور',
    buttonBg: 'bg-emerald-600 hover:bg-emerald-500',
    Icon: CheckCircle2,
  },
  warning: {
    border: 'border-amber-500/45',
    glow: 'bg-amber-500/15',
    iconBg: 'bg-amber-500/15 border-amber-500/35',
    iconColor: 'text-amber-300',
    label: 'تنبيه مهم من المطور',
    buttonBg: 'bg-amber-600 hover:bg-amber-500',
    Icon: AlertTriangle,
  },
  urgent: {
    border: 'border-rose-500/55',
    glow: 'bg-rose-500/20',
    iconBg: 'bg-rose-500/15 border-rose-500/40',
    iconColor: 'text-rose-300',
    label: 'رسالة عاجلة من المطور',
    buttonBg: 'bg-rose-600 hover:bg-rose-500',
    Icon: ShieldAlert,
  },
};

function isSafeActionUrl(raw: string): boolean {
  const url = raw.trim();
  return (
    url.startsWith('/') ||
    url.startsWith('https://') ||
    url.startsWith('http://')
  );
}

export function DeveloperMessageModal({
  message,
  onClose,
  previewLabel,
}: DeveloperMessageModalProps) {
  const tone = TONE_META[message.tone] ?? TONE_META.info;
  const Icon = tone.Icon;
  const cleanUrl = (message.buttonUrl || '').trim();
  const hasActionButton =
    Boolean((message.buttonLabel || '').trim()) && isSafeActionUrl(cleanUrl);
  const isExternal =
    cleanUrl.startsWith('https://') || cleanUrl.startsWith('http://');

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="dev-message-modal-title"
      className="fixed inset-0 z-[120] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className={`relative w-full max-w-md rounded-3xl bg-[#121216] border ${tone.border} p-6 sm:p-7 text-center shadow-[0_28px_90px_-18px_rgba(0,0,0,0.92)] overflow-hidden hero-enter`}
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-16 left-1/2 -translate-x-1/2 w-64 h-40 rounded-full ${tone.glow} blur-[70px]`}
        />

        <button
          type="button"
          onClick={onClose}
          aria-label="إغلاق الرسالة"
          className="absolute top-4 left-4 w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.14] text-white/70 hover:text-white flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="relative space-y-4">
          <div className="flex flex-col items-center gap-2.5">
            {previewLabel && (
              <p className="text-[11px] font-bold text-white/50">
                {previewLabel}
              </p>
            )}
            <div
              className={`w-14 h-14 rounded-2xl border flex items-center justify-center ${tone.iconBg}`}
            >
              <Icon className={`w-7 h-7 ${tone.iconColor}`} />
            </div>
            <div className="space-y-1">
              <p className={`text-xs font-bold ${tone.iconColor}`}>
                {tone.label}
              </p>
              <h2
                id="dev-message-modal-title"
                className="text-xl sm:text-2xl font-extrabold text-white leading-snug"
              >
                {message.title || 'رسالة من المطور'}
              </h2>
            </div>
          </div>

          <div className="rounded-2xl bg-[#0B0B0D]/90 border border-white/[0.08] px-4 py-4 text-sm sm:text-[15px] text-white/85 leading-relaxed whitespace-pre-line text-right max-h-[45vh] overflow-y-auto">
            {message.body}
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            {hasActionButton && (
              <a
                href={cleanUrl}
                target={isExternal ? '_blank' : undefined}
                rel={isExternal ? 'noopener noreferrer' : undefined}
                onClick={onClose}
                className={`flex-1 min-h-[46px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl ${tone.buttonBg} text-white font-bold text-sm transition-colors`}
              >
                <span>{message.buttonLabel.trim()}</span>
                {isExternal && <ExternalLink className="w-4 h-4 shrink-0" />}
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className={`${
                hasActionButton
                  ? 'sm:w-auto px-6 bg-white/[0.07] hover:bg-white/[0.14] text-white/90'
                  : 'w-full px-6 bg-[#FF6A13] hover:bg-[#E55A0A] text-white'
              } min-h-[46px] rounded-xl font-bold text-sm transition-colors`}
            >
              فهمت، إغلاق
            </button>
          </div>

          <p
            dir="ltr"
            className="text-[11px] font-semibold text-white/35 tracking-wide pt-1"
          >
            ASAS Software Solutions
          </p>
        </div>
      </div>
    </div>
  );
}
