interface BrandLogoProps {
  className?: string;
  size?: number;
  animated?: boolean;
  tone?: 'orange' | 'white';
}

export function BrandLogo({
  className = '',
  size = 40,
  animated = false,
  tone = 'orange',
}: BrandLogoProps) {
  const src =
    tone === 'white'
      ? '/assets/joker-mark-white.png'
      : '/assets/joker-mark-orange.png';

  return (
    <span
      style={{ width: size, height: size }}
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${
        animated ? 'footer-fill-paint' : ''
      } ${className}`}
    >
      <img
        src={src}
        alt="شعار الجوكر برنت"
        draggable={false}
        className="w-full h-full object-contain drop-shadow-[0_2px_10px_rgba(255,106,19,0.28)]"
      />
    </span>
  );
}
