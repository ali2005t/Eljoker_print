import { useEffect, useState } from 'react';
import { SITE_DOMAIN } from '../data/catalog';

interface HeroLogoMotionProps {
  startTrigger?: boolean;
}

const AMBIENT_SPARKS = [
  { x: '16%', y: '72%', size: 6, delay: '0s', duration: '3.8s' },
  { x: '82%', y: '68%', size: 7, delay: '0.7s', duration: '4.2s' },
  { x: '24%', y: '26%', size: 5, delay: '1.3s', duration: '3.6s' },
  { x: '76%', y: '24%', size: 5, delay: '0.4s', duration: '4.4s' },
  { x: '50%', y: '10%', size: 6, delay: '1.1s', duration: '3.9s' },
  { x: '62%', y: '82%', size: 4, delay: '1.8s', duration: '4.1s' },
] as const;

export function HeroLogoMotion({ startTrigger = true }: HeroLogoMotionProps) {
  const [cycleKey, setCycleKey] = useState(0);
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  useEffect(() => {
    if (!startTrigger) return;
    setCycleKey((k) => k + 1);

    const timer = window.setInterval(() => {
      setCycleKey((k) => k + 1);
    }, 6400);

    return () => window.clearInterval(timer);
  }, [startTrigger]);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({ x: -py * 10, y: px * 10 });
  };

  const handleMouseLeave = () => {
    setTilt({ x: 0, y: 0 });
  };

  return (
    <div
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      aria-label="شعار الجوكر برنت المتحرك"
      style={{ perspective: '900px' }}
      className="relative w-full min-h-[320px] sm:min-h-[390px] lg:min-h-[430px] flex flex-col items-center justify-center select-none overflow-visible"
    >
      {/* Pure open-air volumetric orange glow directly on #0B0B0D */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute w-[320px] h-[320px] sm:w-[440px] sm:h-[440px] rounded-full bg-[radial-gradient(circle,rgba(255,106,19,0.28)_0%,rgba(255,106,19,0.08)_42%,transparent_72%)] blur-2xl asm-live-glow"
      />

      {/* Tilted 3D orbital halo rings (no card, no box!) */}
      <div
        aria-hidden="true"
        style={{ transform: 'rotateX(68deg) rotateZ(-16deg)' }}
        className="pointer-events-none absolute w-[300px] h-[300px] sm:w-[410px] sm:h-[410px] rounded-full border border-[#FF6A13]/40 asm-live-orbit"
      >
        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-[#FF6A13] shadow-[0_0_16px_rgba(255,106,19,0.95)]" />
        <span className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 rotate-45 bg-white shadow-[0_0_10px_rgba(255,255,255,0.8)]" />
      </div>

      <div
        aria-hidden="true"
        style={{ transform: 'rotateX(62deg) rotateZ(24deg)' }}
        className="pointer-events-none absolute w-[250px] h-[250px] sm:w-[340px] sm:h-[340px] rounded-full border border-dashed border-white/25 asm-ring-reverse-slow"
      />

      {/* Floating ambient diamond embers */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        {AMBIENT_SPARKS.map((spark, i) => (
          <span
            key={i}
            style={{
              left: spark.x,
              top: spark.y,
              width: spark.size,
              height: spark.size,
              animationDelay: spark.delay,
              animationDuration: spark.duration,
            }}
            className="absolute block rotate-45 bg-[#FF6A13]/85 shadow-[0_0_12px_rgba(255,106,19,0.9)] asm-ember-float"
          />
        ))}
      </div>

      {/* Borderless auto-drawing real Arabic calligraphy brand mark */}
      <div
        key={cycleKey}
        style={{
          transform: `perspective(1000px) rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
          transition: 'transform 220ms cubic-bezier(0.16, 1, 0.3, 1)',
        }}
        className="relative z-10 flex flex-col items-center justify-center"
      >
        {/* Expanding open-space shockwave pulse */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-[40%] left-1/2 w-52 h-52 rounded-full border border-[#FF6A13]/70 asm-shockwave"
        />

        <div className="asm-live-float">
          <div className="relative w-[245px] sm:w-[300px] lg:w-[330px] aspect-square">
            {/* Faint base outline for constant crisp presence */}
            <img
              src="/assets/joker-mark-outline.png"
              alt=""
              aria-hidden="true"
              draggable={false}
              className="pointer-events-none absolute inset-0 w-full h-full object-contain opacity-25"
            />

            {/* Right-to-left glowing laser outline trace */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 footer-draw-outline"
            >
              <img
                src="/assets/joker-mark-outline.png"
                alt=""
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_0_14px_rgba(255,106,19,0.9)]"
              />
            </div>

            {/* Clean flat-vector gradient fill painting inside the outline */}
            <div className="absolute inset-0 footer-fill-paint">
              <img
                src="/assets/joker-mark-orange.png"
                alt="شعار الجوكر برنت بالخط العربي"
                draggable={false}
                className="w-full h-full object-contain drop-shadow-[0_18px_42px_rgba(255,106,19,0.34)]"
              />
            </div>

            {/* Masked diagonal metallic sheen sweeping across the mark */}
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
              <div className="absolute -inset-y-8 -inset-x-12 bg-gradient-to-l from-transparent via-white/55 to-transparent footer-foil-sheen" />
            </div>

            {/* Travelling vertical orange drafting laser beam */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-y-2 w-[2px] rounded-full bg-gradient-to-b from-transparent via-[#FF9B59] to-transparent shadow-[0_0_18px_4px_rgba(255,106,19,0.88)] footer-laser-pen"
            />
          </div>
        </div>

        {/* Free-floating wordmark & domain */}
        <div className="mt-4 w-44 h-[2px] rounded-full bg-gradient-to-r from-transparent via-[#FF6A13] to-transparent asm-underline" />
        <p
          dir="ltr"
          className="mt-2.5 text-xs font-bold tracking-[0.32em] text-white/60 uppercase asm-domain"
        >
          {SITE_DOMAIN}
        </p>
      </div>
    </div>
  );
}
