import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { NAV_LINKS } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { buildDynamicWhatsAppUrl, splitBrandName } from '../types/store';
import { BrandLogo } from './BrandLogo';
import { WhatsAppIcon } from './WhatsAppIcon';

interface HeaderProps {
  onNavigateHome?: (sectionId?: string) => void;
  onNavigateTrack?: () => void;
  isProductPage?: boolean;
  isTrackPage?: boolean;
}

export function Header({
  onNavigateHome,
  onNavigateTrack,
  isProductPage = false,
  isTrackPage = false,
}: HeaderProps) {
  const { siteConfig } = useStore();
  const [scrolled, setScrolled] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [activeHref, setActiveHref] = useState<string>(
    isTrackPage ? '#track' : isProductPage ? '#products' : '#top'
  );

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 24);
      if (!isProductPage && window.scrollY < 180) {
        setActiveHref('#top');
      }
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [isProductPage]);

  useEffect(() => {
    if (isTrackPage) {
      setActiveHref('#track');
      return;
    }
    if (isProductPage) {
      setActiveHref('#products');
      return;
    }

    if (typeof IntersectionObserver === 'undefined') return;
    const sectionIds = NAV_LINKS.map((l) => l.href.replace('#', '')).filter(
      (id) => id !== 'top'
    );
    const sections = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => Boolean(el));

    if (!sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (window.scrollY < 180) {
          setActiveHref('#top');
          return;
        }
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setActiveHref(`#${entry.target.id}`);
          }
        }
      },
      { rootMargin: '-32% 0px -56% 0px', threshold: 0 }
    );

    for (const section of sections) observer.observe(section);
    return () => observer.disconnect();
  }, [isProductPage]);

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    href: string
  ) => {
    if (onNavigateHome) {
      e.preventDefault();
      const sectionId = href === '#top' ? undefined : href.replace('#', '');
      onNavigateHome(sectionId);
      setMenuOpen(false);
      return;
    }
    setMenuOpen(false);
  };

  const headerCtaUrl = buildDynamicWhatsAppUrl(
    siteConfig.whatsappLocal,
    `السلام عليكم، أريد الاستفسار عن منتجات ${siteConfig.brandName}.`
  );

  return (
    <header
      className={`fixed top-0 inset-x-0 z-50 transition-all duration-300 ${
        scrolled
          ? 'bg-[#0B0B0D]/80 backdrop-blur-2xl backdrop-saturate-150 shadow-[0_14px_38px_-14px_rgba(0,0,0,0.85)]'
          : 'bg-[#0B0B0D]/55 backdrop-blur-xl backdrop-saturate-[1.25]'
      }`}
    >
      {/* Top specular inner highlight hairline */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-white/15 to-transparent"
      />

      <div
        className={`max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr] gap-4 lg:gap-6 transition-all duration-300 ${
          scrolled ? 'h-[64px]' : 'h-[76px]'
        }`}
      >
        {/* Brand (right side in RTL) */}
        <a
          href="/"
          onClick={(e) => handleNavClick(e, '#top')}
          className="md:justify-self-start inline-flex items-center gap-2.5 shrink-0 whitespace-nowrap group leading-none"
        >
          <BrandLogo
            size={scrolled ? 36 : 42}
            className="transition-all duration-300 group-hover:scale-105 shrink-0"
          />
          <span
            className={`font-extrabold text-white tracking-tight leading-none transition-all duration-300 ${
              scrolled ? 'text-[18px] sm:text-[20px]' : 'text-[20px] sm:text-[22px]'
            }`}
          >
            {(() => {
              const { first, accent } = splitBrandName(siteConfig.brandName);
              return (
                <>
                  {first && <>{first} </>}
                  <span className="text-[#FF6A13]">{accent}</span>
                </>
              );
            })()}
          </span>
        </a>

        {/* Centered Navigation */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex md:justify-self-center items-center gap-1 lg:gap-2"
        >
          {NAV_LINKS.map((link) => {
            const isActive = activeHref === link.href;
            return (
              <a
                key={link.href}
                href={link.href}
                onClick={(e) => handleNavClick(e, link.href)}
                className={`relative h-10 px-2.5 lg:px-4 inline-flex items-center justify-center rounded-lg text-[13.5px] lg:text-[14px] font-bold leading-none whitespace-nowrap shrink-0 transition-all duration-200 group ${
                  isActive
                    ? 'text-white bg-white/[0.05]'
                    : 'text-white/75 hover:text-white hover:bg-white/[0.03]'
                }`}
              >
                <span className="relative z-10">{link.label}</span>

                {/* Sharp orange highlight line */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-[3px] inset-x-3 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#FF6A13] to-transparent transition-all duration-200 ${
                    isActive
                      ? 'opacity-100 scale-x-100'
                      : 'opacity-0 scale-x-50 group-hover:opacity-80 group-hover:scale-x-90'
                  }`}
                />
                {/* Blurred glow halo under highlight line */}
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute bottom-0 inset-x-2 h-[8px] rounded-full bg-[#FF6A13]/55 blur-[6px] transition-all duration-200 ${
                    isActive
                      ? 'opacity-100'
                      : 'opacity-0 group-hover:opacity-60'
                  }`}
                />
              </a>
            );
          })}
        </nav>

        {/* Actions (left side in RTL) */}
        <div className="md:justify-self-end flex items-center gap-2 shrink-0">
          {siteConfig.featureOrderTracking !== false && (
            <a
              href="/track"
              onClick={(e) => {
                if (onNavigateTrack) {
                  e.preventDefault();
                  onNavigateTrack();
                }
              }}
              className={`hidden sm:inline-flex items-center justify-center rounded-lg border font-bold leading-none whitespace-nowrap shrink-0 transition-all duration-200 ${
                isTrackPage
                  ? 'border-[#FF6A13] bg-[#FF6A13]/15 text-[#FF8A3D]'
                  : 'border-white/15 bg-white/[0.04] hover:border-[#FF6A13]/70 text-white/85 hover:text-white'
              } ${scrolled ? 'h-9 px-3.5 text-[12.5px]' : 'h-10 px-4 text-[13px]'}`}
            >
              تتبع الطلب
            </a>
          )}

          <a
            href={headerCtaUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`hidden sm:inline-flex items-center justify-center gap-2 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold leading-none whitespace-nowrap shrink-0 transition-all duration-200 shadow-[0_6px_22px_-8px_rgba(255,106,19,0.75)] hover:shadow-[0_10px_28px_-6px_rgba(255,106,19,0.85)] ${
              scrolled ? 'h-9 px-4 text-[13px]' : 'h-10 px-5 text-[14px]'
            }`}
          >
            <WhatsAppIcon className="w-4 h-4 shrink-0" />
            <span>اطلب على واتساب</span>
          </a>

          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-label={menuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
            aria-expanded={menuOpen}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-lg bg-white/[0.06] backdrop-blur-md border border-white/12 text-white hover:border-[#FF6A13]/60 transition-colors"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Bottom highlight blur beam */}
      <div
        aria-hidden="true"
        className="pointer-events-none relative w-full h-px overflow-visible"
      >
        <div
          className={`absolute inset-x-0 bottom-0 h-px transition-opacity duration-300 ${
            scrolled
              ? 'bg-gradient-to-r from-white/5 via-[#FF6A13]/65 to-white/5 opacity-100'
              : 'bg-gradient-to-r from-transparent via-white/18 to-transparent opacity-80'
          }`}
        />
        <div
          className={`absolute left-1/2 -translate-x-1/2 -bottom-[4px] h-[9px] w-[72%] max-w-4xl rounded-full bg-gradient-to-r from-transparent via-[#FF6A13]/45 to-transparent blur-[8px] transition-opacity duration-300 ${
            scrolled ? 'opacity-100' : 'opacity-45'
          }`}
        />
      </div>

      {/* Mobile Dropdown Menu */}
      {menuOpen && (
        <div className="md:hidden bg-[#0B0B0D]/92 backdrop-blur-2xl backdrop-saturate-150 border-b border-white/10 shadow-[0_20px_40px_-10px_rgba(0,0,0,0.9)]">
          <nav
            aria-label="قائمة الجوال"
            className="max-w-7xl mx-auto px-4 py-4 flex flex-col gap-1.5"
          >
            {NAV_LINKS.map((link) => {
              const isActive = activeHref === link.href;
              return (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={(e) => handleNavClick(e, link.href)}
                  className={`relative h-12 flex items-center px-4 rounded-lg text-[15px] font-bold transition-colors ${
                    isActive
                      ? 'text-white bg-white/[0.06]'
                      : 'text-white/80 hover:text-white hover:bg-white/[0.04]'
                  }`}
                >
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute right-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[#FF6A13] shadow-[0_0_12px_rgba(255,106,19,0.85)]"
                    />
                  )}
                  <span>{link.label}</span>
                </a>
              );
            })}
            {siteConfig.featureOrderTracking !== false && (
              <a
                href="/track"
                onClick={(e) => {
                  if (onNavigateTrack) {
                    e.preventDefault();
                    onNavigateTrack();
                  }
                  setMenuOpen(false);
                }}
                className={`mt-1 h-12 flex items-center px-4 rounded-lg text-[15px] font-bold border transition-colors ${
                  isTrackPage
                    ? 'border-[#FF6A13] bg-[#FF6A13]/15 text-[#FF8A3D]'
                    : 'border-white/10 bg-white/[0.04] text-white/90 hover:border-[#FF6A13]/60'
                }`}
              >
                تتبع الطلب
              </a>
            )}
            <a
              href={headerCtaUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMenuOpen(false)}
              className="mt-2 h-12 inline-flex items-center justify-center gap-2 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-[14px] transition-colors shadow-[0_8px_24px_-8px_rgba(255,106,19,0.75)]"
            >
              <WhatsAppIcon className="w-4 h-4 shrink-0" />
              <span>اطلب على واتساب</span>
            </a>
          </nav>
        </div>
      )}
    </header>
  );
}
