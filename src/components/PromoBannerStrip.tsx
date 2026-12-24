import { useState } from 'react';
import {
  ArrowUpLeft,
  CalendarClock,
  Check,
  Copy,
  Percent,
  Tag,
  X,
} from 'lucide-react';
import {
  LAST_COUPON_STORAGE_KEY,
  isPromoExpired,
  sanitizePromoUrl,
  type PromoBannerRecord,
  type PromoBannerTone,
} from '../types/store';
import { SafeImage } from './SafeImage';

const TOP_TONE_STYLES: Record<PromoBannerTone, string> = {
  orange: 'bg-gradient-to-l from-[#FF6A13] via-[#F25D0A] to-[#D94D00] text-white',
  emerald: 'bg-gradient-to-l from-emerald-600 to-emerald-700 text-white',
  rose: 'bg-gradient-to-l from-rose-600 to-rose-700 text-white',
  sky: 'bg-gradient-to-l from-sky-600 to-blue-700 text-white',
  gold: 'bg-gradient-to-l from-[#D49526] via-[#B87A1E] to-[#8C5A10] text-white',
};

const CARD_TONE_STYLES: Record<
  PromoBannerTone,
  {
    wrapper: string;
    glow: string;
    badge: string;
    discountBox: string;
    cta: string;
    accentText: string;
  }
> = {
  orange: {
    wrapper: 'from-[#1F120A] via-[#141417] to-[#0E0E11] border-[#FF6A13]/45',
    glow: 'bg-[#FF6A13]/20',
    badge: 'bg-[#FF6A13]/20 border-[#FF6A13]/50 text-[#FF8A3D]',
    discountBox: 'bg-[#FF6A13] text-white shadow-[0_14px_30px_-10px_rgba(255,106,19,0.7)]',
    cta: 'bg-[#FF6A13] hover:bg-[#E55A0A] text-white',
    accentText: 'text-[#FF8A3D]',
  },
  emerald: {
    wrapper: 'from-[#0A1F16] via-[#121614] to-[#0E0E11] border-emerald-500/45',
    glow: 'bg-emerald-500/20',
    badge: 'bg-emerald-500/15 border-emerald-400/45 text-emerald-300',
    discountBox: 'bg-emerald-600 text-white shadow-[0_14px_30px_-10px_rgba(16,185,129,0.65)]',
    cta: 'bg-emerald-600 hover:bg-emerald-500 text-white',
    accentText: 'text-emerald-300',
  },
  rose: {
    wrapper: 'from-[#220B12] via-[#161214] to-[#0E0E11] border-rose-500/45',
    glow: 'bg-rose-500/20',
    badge: 'bg-rose-500/15 border-rose-400/45 text-rose-300',
    discountBox: 'bg-rose-600 text-white shadow-[0_14px_30px_-10px_rgba(244,63,94,0.65)]',
    cta: 'bg-rose-600 hover:bg-rose-500 text-white',
    accentText: 'text-rose-300',
  },
  sky: {
    wrapper: 'from-[#0A1926] via-[#111519] to-[#0E0E11] border-sky-500/45',
    glow: 'bg-sky-500/20',
    badge: 'bg-sky-500/15 border-sky-400/45 text-sky-300',
    discountBox: 'bg-sky-600 text-white shadow-[0_14px_30px_-10px_rgba(14,165,233,0.65)]',
    cta: 'bg-sky-600 hover:bg-sky-500 text-white',
    accentText: 'text-sky-300',
  },
  gold: {
    wrapper: 'from-[#22190A] via-[#161410] to-[#0E0E11] border-amber-400/45',
    glow: 'bg-amber-400/20',
    badge: 'bg-amber-500/15 border-amber-400/45 text-amber-200',
    discountBox: 'bg-gradient-to-br from-[#E2A836] to-[#B87A1E] text-[#110C04] shadow-[0_14px_30px_-10px_rgba(212,149,38,0.65)]',
    cta: 'bg-amber-500 hover:bg-amber-400 text-[#110C04]',
    accentText: 'text-amber-300',
  },
};

function formatArabicDate(isoDate: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(isoDate)) return '';
  const [y, m, d] = isoDate.split('-').map(Number);
  try {
    return new Intl.DateTimeFormat('ar-EG', { dateStyle: 'medium' }).format(
      new Date(y, m - 1, d)
    );
  } catch {
    return isoDate;
  }
}

interface PromoBannerStripProps {
  banners: PromoBannerRecord[];
  placement: 'top' | 'hero';
  onInternalNavigate?: (url: string) => void;
  previewMode?: boolean;
}

export function PromoBannerCard({
  banner,
  onInternalNavigate,
  previewMode = false,
}: {
  banner: PromoBannerRecord;
  onInternalNavigate?: (url: string) => void;
  previewMode?: boolean;
}) {
  const [copied, setCopied] = useState(false);
  const style = CARD_TONE_STYLES[banner.tone] || CARD_TONE_STYLES.orange;
  const safeUrl = sanitizePromoUrl(banner.ctaUrl);
  const isExternal = safeUrl.startsWith('http://') || safeUrl.startsWith('https://');
  const hasImage = Boolean(banner.imageUrl?.trim());
  const expiryLabel = formatArabicDate(banner.expiresAt);

  const handleCopyCoupon = async () => {
    if (!banner.couponCode) return;
    try {
      window.sessionStorage.setItem(LAST_COUPON_STORAGE_KEY, banner.couponCode);
    } catch {
      // Ignore storage failures
    }
    try {
      await navigator.clipboard.writeText(banner.couponCode);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border bg-gradient-to-l ${style.wrapper} ${
        hasImage ? 'grid grid-cols-1 lg:grid-cols-12 items-stretch' : 'p-5 sm:p-7'
      }`}
    >
      {/* Ambient glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-16 -right-16 w-64 h-64 rounded-full blur-[90px] ${style.glow}`}
      />

      {/* Content */}
      <div
        className={`relative z-10 flex flex-col justify-center ${
          hasImage ? 'lg:col-span-8 p-5 sm:p-7' : ''
        }`}
      >
        <div className="flex flex-wrap items-center gap-2.5">
          {banner.badgeText && (
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg border text-xs font-extrabold ${style.badge}`}
            >
              <Tag className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{banner.badgeText}</span>
            </span>
          )}
          {banner.discountPercent > 0 && (
            <span
              className={`inline-flex items-center gap-1 px-3 py-1 rounded-lg text-xs sm:text-sm font-extrabold tabular-nums ${style.discountBox}`}
            >
              <span>خصم {banner.discountPercent}</span>
              <Percent className="w-3.5 h-3.5" aria-hidden="true" />
            </span>
          )}
          {expiryLabel && (
            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-white/60">
              <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
              <span>ساري حتى {expiryLabel}</span>
            </span>
          )}
        </div>

        <h3 className="mt-3 text-xl sm:text-2xl lg:text-3xl font-extrabold text-white leading-snug">
          {banner.title || 'عنوان الإعلان أو العرض'}
        </h3>

        {banner.description && (
          <p className="mt-2 text-sm sm:text-base text-white/75 leading-relaxed max-w-2xl">
            {banner.description}
          </p>
        )}

        <div className="mt-5 flex flex-wrap items-center gap-3">
          {banner.couponCode && (
            <button
              type="button"
              onClick={handleCopyCoupon}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#0B0B0D]/80 border border-dashed border-white/30 hover:border-white/60 text-xs sm:text-sm font-extrabold text-white transition-colors"
            >
              <span className="text-white/55 font-semibold">كود الخصم:</span>
              <span dir="ltr" className={`tracking-wider ${style.accentText}`}>
                {banner.couponCode}
              </span>
              {copied ? (
                <Check className="w-4 h-4 text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5 text-white/65" />
              )}
            </button>
          )}

          {banner.ctaLabel && safeUrl && !previewMode && (
            isExternal ? (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-extrabold transition-colors ${style.cta}`}
              >
                <span>{banner.ctaLabel}</span>
                <ArrowUpLeft className="w-4 h-4" aria-hidden="true" />
              </a>
            ) : (
              <a
                href={safeUrl}
                onClick={(e) => {
                  if (onInternalNavigate) {
                    e.preventDefault();
                    onInternalNavigate(safeUrl);
                  }
                }}
                className={`min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-extrabold transition-colors ${style.cta}`}
              >
                <span>{banner.ctaLabel}</span>
                <ArrowUpLeft className="w-4 h-4" aria-hidden="true" />
              </a>
            )
          )}

          {banner.ctaLabel && (previewMode || !safeUrl) && (
            <span
              className={`min-h-[42px] inline-flex items-center gap-2 px-5 py-2 rounded-xl text-sm font-extrabold ${style.cta}`}
            >
              <span>{banner.ctaLabel}</span>
              <ArrowUpLeft className="w-4 h-4" aria-hidden="true" />
            </span>
          )}
        </div>
      </div>

      {/* Optional Banner Image */}
      {hasImage && (
        <div className="relative lg:col-span-4 min-h-[190px] lg:min-h-[220px] overflow-hidden border-t lg:border-t-0 lg:border-r border-white/10">
          <SafeImage
            src={banner.imageUrl}
            alt={banner.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/60 via-transparent to-transparent"
          />
        </div>
      )}
    </div>
  );
}

export function PromoBannerStrip({
  banners,
  placement,
  onInternalNavigate,
}: PromoBannerStripProps) {
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [copiedId, setCopiedId] = useState('');

  const activeBanners = banners.filter((b) => {
    if (!b.active) return false;
    if (isPromoExpired(b.expiresAt)) return false;
    if (b.placement !== 'both' && b.placement !== placement) return false;
    if (placement === 'top' && dismissedIds.includes(b.id)) return false;
    return true;
  });

  if (activeBanners.length === 0) return null;

  if (placement === 'top') {
    const primary = activeBanners[0];
    const safeUrl = sanitizePromoUrl(primary.ctaUrl);
    const isExternal = safeUrl.startsWith('http://') || safeUrl.startsWith('https://');
    const barClass = TOP_TONE_STYLES[primary.tone] || TOP_TONE_STYLES.orange;

    const handleCopy = async () => {
      if (!primary.couponCode) return;
      try {
        window.sessionStorage.setItem(LAST_COUPON_STORAGE_KEY, primary.couponCode);
      } catch {
        // ignore storage failures
      }
      try {
        await navigator.clipboard.writeText(primary.couponCode);
        setCopiedId(primary.id);
        window.setTimeout(() => setCopiedId(''), 1800);
      } catch {
        // ignore
      }
    };

    return (
      <div className={`relative z-40 mt-[76px] px-4 py-2 ${barClass}`}>
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1.5 text-center text-xs sm:text-sm font-extrabold pl-7">
          {primary.discountPercent > 0 && (
            <span className="px-2 py-0.5 rounded-md bg-black/25 tabular-nums">
              خصم {primary.discountPercent}%
            </span>
          )}
          <span>{primary.title}</span>
          {primary.couponCode && (
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/25 hover:bg-black/35 text-[11px] font-extrabold transition-colors"
              dir="ltr"
            >
              <span>{primary.couponCode}</span>
              {copiedId === primary.id ? (
                <Check className="w-3 h-3" />
              ) : (
                <Copy className="w-3 h-3" />
              )}
            </button>
          )}
          {primary.ctaLabel && safeUrl && (
            isExternal ? (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-4 hover:opacity-90 whitespace-nowrap"
              >
                {primary.ctaLabel}
              </a>
            ) : (
              <a
                href={safeUrl}
                onClick={(e) => {
                  if (onInternalNavigate) {
                    e.preventDefault();
                    onInternalNavigate(safeUrl);
                  }
                }}
                className="underline underline-offset-4 hover:opacity-90 whitespace-nowrap"
              >
                {primary.ctaLabel}
              </a>
            )
          )}
        </div>
        <button
          type="button"
          onClick={() => setDismissedIds((prev) => [...prev, primary.id])}
          aria-label="إخفاء الشريط"
          className="absolute left-2 top-1/2 -translate-y-1/2 w-7 h-7 rounded-md hover:bg-black/20 flex items-center justify-center transition-colors"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  return (
    <section
      aria-label="الإعلانات والعروض والخصومات"
      className="pt-10 sm:pt-14 pb-2 bg-[#0B0B0D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
        {activeBanners.map((banner) => (
          <PromoBannerCard
            key={banner.id}
            banner={banner}
            onInternalNavigate={onInternalNavigate}
          />
        ))}
      </div>
    </section>
  );
}
