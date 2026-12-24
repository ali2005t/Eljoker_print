import { useEffect, useState } from 'react';
import { IMAGES } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { sanitizeImageUrl, splitBrandName } from '../types/store';
import { BrandLogo } from './BrandLogo';

interface IntroMotionProps {
  onFinish?: () => void;
  forcePlayKey?: number;
}

const FLOATING_DIAMONDS = [
  { right: '14%', bottom: '12%', size: 10, delay: '0.2s', duration: '3.4s' },
  { right: '24%', bottom: '6%', size: 6, delay: '0.5s', duration: '3.8s' },
  { right: '32%', bottom: '18%', size: 8, delay: '0.9s', duration: '3.1s' },
  { left: '16%', bottom: '10%', size: 11, delay: '0.35s', duration: '3.6s' },
  { left: '26%', bottom: '20%', size: 7, delay: '0.75s', duration: '3.2s' },
  { left: '10%', bottom: '26%', size: 6, delay: '1.1s', duration: '3.5s' },
  { right: '8%', bottom: '30%', size: 7, delay: '0.6s', duration: '3.9s' },
  { left: '34%', bottom: '8%', size: 9, delay: '0.45s', duration: '3.3s' },
] as const;

export function IntroMotion({ onFinish, forcePlayKey = 0 }: IntroMotionProps) {
  const { siteConfig, storeSections } = useStore();
  const introSec = storeSections.intro;
  const introImg = sanitizeImageUrl(introSec.imageUrl, IMAGES.jokerSuitIntro);
  const brandParts = splitBrandName(siteConfig.brandName);
  const [phase, setPhase] = useState<'playing' | 'exiting' | 'done'>('playing');
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced && forcePlayKey === 0) {
      setPhase('done');
      onFinish?.();
      return;
    }

    setPhase('playing');
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const exitTimer = window.setTimeout(() => {
      setPhase('exiting');
    }, 3200);

    const doneTimer = window.setTimeout(() => {
      document.body.style.overflow = prevOverflow;
      setPhase('done');
      onFinish?.();
    }, 3900);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [forcePlayKey, onFinish]);

  if (phase === 'done') return null;

  const handleSkip = () => {
    setPhase('exiting');
    window.setTimeout(() => {
      document.body.style.overflow = '';
      setPhase('done');
      onFinish?.();
    }, 380);
  };

  return (
    <div
      aria-label={`مقدمة ${siteConfig.brandName}`}
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-end bg-[#0B0B0D] overflow-hidden select-none intro-overlay ${
        phase === 'exiting' ? 'intro-overlay-exit' : ''
      }`}
    >
      {/* Layer 1: Generated Joker-in-a-suit visual with cinematic Ken Burns motion */}
      {!imgFailed && (
        <div
          aria-hidden="true"
          className="absolute inset-0 overflow-hidden bg-[#0B0B0D]"
        >
          <img
            src={introImg}
            alt={`مقدمة ${siteConfig.brandName}`}
            loading="eager"
            decoding="sync"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center sm:object-top intro-joker-camera"
          />
        </div>
      )}

      {/* Layer 2: Cinematic vignette and orange atmosphere */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_40%,rgba(255,106,19,0.16)_0%,rgba(11,11,13,0.45)_52%,rgba(11,11,13,0.92)_100%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/80 to-transparent"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[28%] bg-gradient-to-b from-[#0B0B0D]/85 to-transparent"
      />

      {/* Layer 3: Precision print-registration rotating rings */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-[38%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] h-[340px] sm:w-[460px] sm:h-[460px]"
      >
        <div className="w-full h-full rounded-full border border-[#FF6A13]/25 intro-ring-outer" />
        <div className="absolute inset-6 rounded-full border border-dashed border-white/15 intro-ring-inner" />
      </div>

      {/* Layer 4: Diagonal orange flare sweep */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -inset-y-1/2 -inset-x-1/2 bg-gradient-to-r from-transparent via-[#FF6A13]/25 to-transparent intro-diagonal-sweep"
      />

      {/* Layer 5: Floating diamond sparks */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {FLOATING_DIAMONDS.map((spark, index) => (
          <span
            key={index}
            style={{
              width: spark.size,
              height: spark.size,
              bottom: spark.bottom,
              left: 'left' in spark ? spark.left : undefined,
              right: 'right' in spark ? spark.right : undefined,
              animationDelay: spark.delay,
              animationDuration: spark.duration,
            }}
            className="absolute block rotate-45 bg-[#FF6A13] shadow-[0_0_12px_rgba(255,106,19,0.8)] intro-diamond-spark"
          />
        ))}
      </div>

      {/* Layer 6: Opening split shutter doors with orange laser seam */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-1/2 bg-[#0B0B0D] z-30 border-b border-[#FF6A13]/80 intro-shutter-top"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 h-1/2 bg-[#0B0B0D] z-30 border-t border-[#FF6A13]/80 intro-shutter-bottom"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-1/2 -translate-y-1/2 h-[3px] z-40 bg-gradient-to-r from-transparent via-[#FF6A13] to-transparent shadow-[0_0_24px_rgba(255,106,19,0.95)] intro-center-seam"
      />

      {/* Layer 7: Kinetic Brand Reveal lockup */}
      <div className="relative z-20 flex flex-col items-center text-center px-6 pb-14 sm:pb-16">
        <div className="flex items-center gap-3.5 intro-lockup-reveal">
          <BrandLogo size={62} />
          <h2 className="text-4xl sm:text-6xl font-extrabold text-white tracking-tight drop-shadow-[0_6px_28px_rgba(0,0,0,0.85)]">
            {brandParts.first && <>{brandParts.first} </>}
            <span className="text-[#FF6A13]">{brandParts.accent}</span>
          </h2>
        </div>

        <p className="mt-3 text-sm sm:text-base font-bold text-white/85 intro-subtitle-reveal">
          {introSec.titlePrefix || 'دروع تكريم · أختام · فيستات أمن صناعي · طباعة شركات'}
        </p>

        <div className="mt-5 w-52 sm:w-64 h-[3px] rounded-full bg-white/15 overflow-hidden">
          <div className="h-full bg-[#FF6A13] rounded-full shadow-[0_0_12px_rgba(255,106,19,0.9)] intro-progress-cinematic" />
        </div>

        <p
          dir="ltr"
          className="mt-2.5 text-xs font-semibold tracking-[0.26em] text-white/60 uppercase intro-domain-reveal"
        >
          {siteConfig.domain || 'eljoker_print.online'}
        </p>
      </div>

      {/* Skip control */}
      <button
        type="button"
        onClick={handleSkip}
        className="fixed bottom-5 left-5 z-50 min-h-[40px] px-4 py-1.5 rounded-lg border border-white/20 bg-[#0B0B0D]/75 backdrop-blur-sm hover:border-[#FF6A13] text-xs font-bold text-white/85 hover:text-white transition-colors"
      >
        تخطي المقدمة
      </button>
    </div>
  );
}
