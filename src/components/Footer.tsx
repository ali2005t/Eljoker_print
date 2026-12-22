import { useRef } from 'react';
import { ArrowUp, ExternalLink, MapPin } from 'lucide-react';
import { NAV_LINKS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { buildDynamicWhatsAppUrl } from '../types/store';
import { FacebookIcon } from './FacebookIcon';
import { FooterCalligraphyMotion } from './FooterCalligraphyMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

interface FooterProps {
  onNavigateHome?: (sectionId?: string) => void;
  onNavigateTrack?: () => void;
  onNavigateAdmin?: () => void;
  onOpenDev?: () => void;
}

export function Footer({
  onNavigateHome,
  onNavigateTrack,
  onNavigateAdmin,
  onOpenDev,
}: FooterProps) {
  const { siteConfig } = useStore();
  const year = new Date().getFullYear();
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  const handleCopyrightTap = () => {
    if (!onOpenDev) return;
    tapCountRef.current += 1;
    if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      onOpenDev();
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 2500);
  };

  const handleLinkClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (onNavigateHome) {
      e.preventDefault();
      const sectionId = href === '#top' ? undefined : href.replace('#', '');
      onNavigateHome(sectionId);
    }
  };

  const scrollToTop = () => {
    if (onNavigateHome) {
      onNavigateHome();
      return;
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const footerWhatsAppUrl = buildDynamicWhatsAppUrl(
    siteConfig.whatsappLocal,
    `السلام عليكم، أريد التواصل مع ${siteConfig.brandName}.`
  );

  return (
    <footer className="relative bg-gradient-to-b from-[#0E0E12] via-[#0A0A0D] to-[#070709] overflow-hidden">
      {/* Top highlight blur beam matching the Header */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative w-full h-px"
      >
        <div className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#FF6A13]/65 to-transparent" />
        <div className="absolute left-1/2 -translate-x-1/2 -top-[4px] h-[10px] w-[72%] max-w-4xl rounded-full bg-gradient-to-r from-transparent via-[#FF6A13]/40 to-transparent blur-[10px]" />
      </div>

      {/* Subtle architectural background glow & fine print grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 intro-grid-bg opacity-[0.07]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-[10%] w-[460px] h-[300px] rounded-full bg-[#FF6A13]/[0.08] blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-[8%] w-[360px] h-[220px] rounded-full bg-[#FF6A13]/[0.05] blur-[110px]"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-14 pb-10 sm:pt-20 sm:pb-12">
        {/* Luxury Top Showcase Row: Animated Calligraphy + Direct Order Band */}
        <div className="pb-12 sm:pb-14 border-b border-white/[0.08] grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-5 flex flex-col items-center lg:items-start">
            <FooterCalligraphyMotion
              onClickHome={() =>
                onNavigateHome
                  ? onNavigateHome()
                  : window.scrollTo({ top: 0, behavior: 'smooth' })
              }
            />
          </div>

          <div className="lg:col-span-7 text-center lg:text-right flex flex-col items-center lg:items-start">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-[1.25] max-w-xl">
              جاهز تبدأ طلبك مع{' '}
              <span className="text-[#FF6A13]">الجوكر برنت</span>؟
            </h2>
            <p className="mt-4 text-base sm:text-lg text-white/65 leading-[1.8] max-w-xl">
              ابعتلنا تفاصيل الطباعة أو دروع التكريم أو الأختام أو الكميات
              المطلوبة على واتساب وهنجهزلك كل التفاصيل فورًا.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center lg:justify-start gap-3.5">
              <a
                href={footerWhatsAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-7 py-2.5 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-sm sm:text-base transition-all duration-200 hover:-translate-y-0.5 shadow-[0_12px_30px_-10px_rgba(255,106,19,0.75)] whitespace-nowrap"
              >
                <WhatsAppIcon className="w-5 h-5 shrink-0" />
                <span>تواصل عبر واتساب</span>
              </a>

              <a
                href={siteConfig.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-2.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.08] border border-white/15 hover:border-[#1877F2]/70 text-white font-bold text-sm sm:text-base transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
              >
                <FacebookIcon className="w-4 h-4 text-[#1877F2] shrink-0" />
                <span>صفحة الفيسبوك</span>
              </a>
            </div>
          </div>
        </div>

        {/* Refined 4-Column Details Grid */}
        <div className="py-10 sm:py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-10">
          {/* Brand & Location */}
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <span className="w-1.5 h-4 rounded-full bg-[#FF6A13]" aria-hidden="true" />
              <span>العنوان والفرع</span>
            </h3>
            <p className="mt-4 flex items-start gap-2 text-sm text-white/65 leading-relaxed">
              <MapPin
                className="w-4 h-4 text-[#FF6A13] shrink-0 mt-1"
                aria-hidden="true"
              />
              <span>{siteConfig.address}</span>
            </p>
            <a
              href={siteConfig.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-[#FF6A13] hover:text-[#FF8A3D] transition-colors"
            >
              <span>افتح الموقع على الخريطة</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </a>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <span className="w-1.5 h-4 rounded-full bg-[#FF6A13]" aria-hidden="true" />
              <span>روابط سريعة</span>
            </h3>
            <ul className="mt-4 space-y-2.5">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a
                    href={link.href}
                    onClick={(e) => handleLinkClick(e, link.href)}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-white/65 hover:text-white transition-colors group"
                  >
                    <span
                      aria-hidden="true"
                      className="w-0 group-hover:w-2 h-[2px] rounded-full bg-[#FF6A13] transition-all duration-200"
                    />
                    <span>{link.label}</span>
                  </a>
                </li>
              ))}
              {siteConfig.featureOrderTracking !== false && (
                <li>
                  <a
                    href="#/track"
                    onClick={(e) => {
                      if (onNavigateTrack) {
                        e.preventDefault();
                        onNavigateTrack();
                      }
                    }}
                    className="inline-flex items-center gap-2 text-sm font-semibold text-[#FF8A3D] hover:text-white transition-colors group"
                  >
                    <span
                      aria-hidden="true"
                      className="w-0 group-hover:w-2 h-[2px] rounded-full bg-[#FF6A13] transition-all duration-200"
                    />
                    <span>تتبع الطلب</span>
                  </a>
                </li>
              )}
            </ul>
          </div>

          {/* Direct WhatsApp */}
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <span className="w-1.5 h-4 rounded-full bg-[#FF6A13]" aria-hidden="true" />
              <span>رقم الواتساب</span>
            </h3>
            <a
              href={footerWhatsAppUrl}
              target="_blank"
              rel="noopener noreferrer"
              dir="ltr"
              className="mt-4 inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#25D366]/65 text-base font-extrabold text-white hover:text-[#25D366] transition-all duration-200 tabular-nums"
            >
              <WhatsAppIcon className="w-4 h-4 text-[#25D366] shrink-0" />
              <span>{siteConfig.whatsappLocal}</span>
            </a>
            <p className="mt-3 text-xs text-white/50 leading-relaxed">
              توصيل وشحن لجميع محافظات مصر مع أسعار خاصة للكميات.
            </p>
          </div>

          {/* Verified Social */}
          <div>
            <h3 className="text-base font-extrabold text-white flex items-center gap-2">
              <span className="w-1.5 h-4 rounded-full bg-[#FF6A13]" aria-hidden="true" />
              <span>حسابات التواصل</span>
            </h3>
            <a
              href={siteConfig.facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 hover:border-[#1877F2]/70 text-sm font-bold text-white/90 hover:text-white transition-all duration-200 group"
            >
              <FacebookIcon className="w-4 h-4 text-[#1877F2] shrink-0" />
              <span>تابعنا على فيسبوك</span>
            </a>
            <p
              dir="ltr"
              className="mt-3 text-xs font-semibold text-white/45 tracking-wide"
            >
              {siteConfig.domain}
            </p>
          </div>
        </div>

        {/* Bottom Copyright Bar */}
        <div className="pt-6 border-t border-white/[0.08] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-white/50">
          <div className="flex flex-col sm:flex-row items-center gap-2 sm:gap-3 text-center sm:text-right">
            <p
              onClick={handleCopyrightTap}
              className="font-semibold select-none cursor-default"
            >
              © {year} <span className="text-white/80">{siteConfig.brandName}</span>. جميع الحقوق محفوظة.
            </p>
            <span className="hidden sm:inline text-white/20" aria-hidden="true">·</span>
            <p dir="ltr" className="text-[11px] font-semibold text-white/45 tracking-wide">
              Powered by{' '}
              <span className="text-[#FF8A3D] font-extrabold">
                ASAS Software Solutions
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-4">
            <a
              href="#/admin"
              onClick={(e) => {
                if (onNavigateAdmin) {
                  e.preventDefault();
                  onNavigateAdmin();
                }
              }}
              className="text-white/40 hover:text-[#FF6A13] font-semibold transition-colors"
            >
              لوحة التحكم
            </a>
            <span className="text-white/20" aria-hidden="true">·</span>
            <span>توصيل لجميع محافظات مصر</span>
            <button
              type="button"
              onClick={scrollToTop}
              aria-label="الرجوع لأعلى الصفحة"
              className="w-9 h-9 rounded-lg bg-white/[0.04] hover:bg-[#FF6A13] border border-white/12 hover:border-[#FF6A13] text-white/75 hover:text-white inline-flex items-center justify-center transition-all duration-200"
            >
              <ArrowUp className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
