import { ArrowDownLeft } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { buildDynamicWhatsAppUrl } from '../types/store';
import { HeroLogoMotion } from './HeroLogoMotion';
import { WhatsAppIcon } from './WhatsAppIcon';

interface HeroProps {
  heroReady?: boolean;
}

export function Hero({ heroReady = true }: HeroProps) {
  const { heroContent, siteConfig } = useStore();

  const heroWhatsAppUrl = buildDynamicWhatsAppUrl(
    siteConfig.whatsappLocal,
    heroContent.whatsappMessage ||
      'السلام عليكم، أريد الاستفسار عن الطباعة ودروع التكريم من الجوكر برنت.'
  );

  return (
    <section
      id="top"
      className="relative pt-28 pb-16 sm:pt-32 sm:pb-20 lg:pt-36 lg:pb-24 bg-[#0B0B0D] overflow-hidden"
    >
      {/* Subtle geometric print grid aura */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 intro-grid-bg opacity-[0.14]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-12 left-1/4 w-[520px] h-[360px] rounded-full bg-[#FF6A13]/[0.09] blur-[125px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-[#0B0B0D] to-transparent"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-center">
          <div className="lg:col-span-6 text-right">
            <h1 className="hero-enter text-[clamp(2rem,4.5vw,3.5rem)] leading-[1.22] font-extrabold text-white tracking-normal max-w-xl">
              {heroContent.titlePrefix && <>{heroContent.titlePrefix} </>}
              {heroContent.titleHighlight && (
                <span className="text-[#FF6A13]">
                  {heroContent.titleHighlight}
                </span>
              )}
              {heroContent.titleSuffix && <> {heroContent.titleSuffix}</>}
            </h1>

            {heroContent.subtitle && (
              <p className="hero-enter hero-enter-delay-1 mt-6 text-base sm:text-lg leading-[1.85] text-white/75 max-w-xl">
                {heroContent.subtitle}
              </p>
            )}

            <div className="hero-enter hero-enter-delay-2 mt-8 flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5">
              {heroContent.primaryCtaLabel && (
                <a
                  href={heroWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[50px] inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-base transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_10px_28px_-8px_rgba(255,106,19,0.55)] whitespace-nowrap"
                >
                  <WhatsAppIcon className="w-5 h-5 shrink-0" />
                  <span>{heroContent.primaryCtaLabel}</span>
                </a>
              )}

              {heroContent.secondaryCtaLabel && (
                <a
                  href="#products"
                  className="min-h-[50px] inline-flex items-center justify-center gap-2 px-7 py-3 rounded-lg border border-white/25 hover:border-[#FF6A13] text-white hover:text-[#FF6A13] font-bold text-base transition-all duration-200 hover:-translate-y-0.5 whitespace-nowrap"
                >
                  <span>{heroContent.secondaryCtaLabel}</span>
                  <ArrowDownLeft className="w-4 h-4 shrink-0" />
                </a>
              )}
            </div>
          </div>

          <div className="lg:col-span-6 hero-enter hero-enter-delay-1">
            <HeroLogoMotion startTrigger={heroReady} />
          </div>
        </div>
      </div>
    </section>
  );
}

