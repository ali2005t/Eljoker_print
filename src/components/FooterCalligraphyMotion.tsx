import { useEffect, useRef, useState } from 'react';
import { SITE_DOMAIN } from '../data/catalog';

interface FooterCalligraphyMotionProps {
  onClickHome?: () => void;
}

const CALLIGRAPHY_SPARKS = [
  { left: '12%', top: '26%', size: 5, delay: '0.2s', duration: '3.6s' },
  { left: '88%', top: '22%', size: 6, delay: '0.9s', duration: '4.1s' },
  { left: '8%', top: '72%', size: 4, delay: '1.5s', duration: '3.9s' },
  { left: '91%', top: '68%', size: 5, delay: '0.6s', duration: '4.3s' },
  { left: '50%', top: '6%', size: 5, delay: '1.2s', duration: '3.7s' },
] as const;

export function FooterCalligraphyMotion({
  onClickHome,
}: FooterCalligraphyMotionProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [inView, setInView] = useState(false);
  const [cycle, setCycle] = useState(0);

  useEffect(() => {
    const node = containerRef.current;
    if (!node) return;

    if (typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.some((e) => e.isIntersecting);
        if (visible) {
          setInView(true);
        }
      },
      { threshold: 0.15, rootMargin: '60px 0px' }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!inView) return;
    setCycle((c) => c + 1);

    const timer = window.setInterval(() => {
      setCycle((c) => c + 1);
    }, 6800);

    return () => window.clearInterval(timer);
  }, [inView]);

  return (
    <div
      ref={containerRef}
      className="relative flex flex-col items-center lg:items-start select-none"
    >
      <a
        href="#top"
        onClick={(e) => {
          if (onClickHome) {
            e.preventDefault();
            onClickHome();
          }
        }}
        aria-label="العودة لأعلى الصفحة - الجوكر برنت"
        className="group relative inline-flex flex-col items-center focus:outline-none"
      >
        {/* Free-floating volumetric orange backlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 -m-6 rounded-full bg-[radial-gradient(circle,rgba(255,106,19,0.24)_0%,rgba(255,106,19,0.06)_45%,transparent_72%)] blur-2xl asm-live-glow"
        />

        {/* Delicate floating diamond embers */}
        <div aria-hidden="true" className="pointer-events-none absolute -inset-4">
          {CALLIGRAPHY_SPARKS.map((spark, i) => (
            <span
              key={i}
              style={{
                left: spark.left,
                top: spark.top,
                width: spark.size,
                height: spark.size,
                animationDelay: spark.delay,
                animationDuration: spark.duration,
              }}
              className="absolute block rotate-45 bg-[#FF8A3D]/85 shadow-[0_0_10px_rgba(255,106,19,0.9)] asm-ember-float"
            />
          ))}
        </div>

        {/* Animated draw-on real Arabic calligraphy canvas */}
        <div
          key={cycle}
          className="relative w-[225px] sm:w-[265px] lg:w-[285px] aspect-square transition-transform duration-300 group-hover:scale-[1.03]"
        >
          {/* Base watermark outline so the calligraphy silhouette is always legible */}
          <img
            src="/assets/joker-mark-outline.png"
            alt=""
            aria-hidden="true"
            draggable={false}
            className="pointer-events-none absolute inset-0 w-full h-full object-contain opacity-30"
          />

          {/* Stage 1: Glowing laser outline draws on right-to-left (Arabic writing direction) */}
          {inView && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 footer-draw-outline"
            >
              <img
                src="/assets/joker-mark-outline.png"
                alt=""
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_0_12px_rgba(255,106,19,0.9)]"
              />
            </div>
          )}

          {/* Stage 2: Clean flat-vector gradient calligraphy paints in smoothly */}
          <div className={inView ? 'absolute inset-0 footer-fill-paint' : 'absolute inset-0'}>
            <img
              src="/assets/joker-mark-orange.png"
              alt="شعار الجوكر برنت بالخط العربي"
              draggable={false}
              className="w-full h-full object-contain drop-shadow-[0_14px_32px_rgba(255,106,19,0.32)]"
            />
          </div>

          {/* Stage 3: Specular metallic foil sheen masked strictly to the real calligraphy silhouette */}
          {inView && (
            <div
              aria-hidden="true"
              style={{
                WebkitMaskImage: 'url(/assets/joker-mark-orange.png)',
                maskImage: 'url(/assets/joker-mark-orange.png)',
                WebkitMaskSize: 'contain',
                maskSize: 'contain',
                WebkitMaskRepeat: 'no-repeat',
                maskRepeat: 'no-repeat',
                WebkitMaskPosition: 'center',
                maskPosition: 'center',
              }}
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              <div className="absolute -inset-y-6 -inset-x-10 bg-gradient-to-l from-transparent via-white/55 to-transparent footer-foil-sheen" />
            </div>
          )}

          {/* Travelling vertical orange drafting laser beam during draw-on */}
          {inView && (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-y-2 w-[2px] rounded-full bg-gradient-to-b from-transparent via-[#FF9B59] to-transparent shadow-[0_0_16px_4px_rgba(255,106,19,0.85)] footer-laser-pen"
            />
          )}
        </div>

        {/* Minimal wordmark underline synced below the calligraphy */}
        <div className="mt-3 flex flex-col items-center">
          <span
            dir="ltr"
            className="text-[11px] font-bold tracking-[0.32em] text-white/50 group-hover:text-[#FF6A13] transition-colors uppercase"
          >
            {SITE_DOMAIN}
          </span>
        </div>
      </a>
    </div>
  );
}
