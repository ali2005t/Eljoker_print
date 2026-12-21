import { useEffect, useState } from 'react';

export function ScrollProgress() {
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const update = () => {
      const scrollTop = window.scrollY;
      const docHeight =
        document.documentElement.scrollHeight - window.innerHeight;
      if (docHeight <= 0) {
        setProgress(0);
        return;
      }
      setProgress(Math.min(1, Math.max(0, scrollTop / docHeight)));
    };

    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update, { passive: true });
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="fixed top-0 inset-x-0 z-[60] h-[2px] pointer-events-none bg-transparent"
    >
      <div
        className="h-full bg-gradient-to-l from-[#FF8C42] via-[#FF6A13] to-[#FF6A13] origin-right will-change-transform shadow-[0_0_14px_rgba(255,106,19,0.9)]"
        style={{ transform: `scaleX(${progress})` }}
      />
    </div>
  );
}
