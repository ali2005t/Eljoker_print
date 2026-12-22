import {
  type ProductItem,
  type ProductOptionVariant,
  WHATSAPP_NUMBER_LOCAL,
} from '../data/catalog';
import { BrandLogo } from './BrandLogo';
import { SafeImage } from './SafeImage';

interface ProductVisualProps {
  product: ProductItem;
  selectedVariant?: ProductOptionVariant;
  selectedQty?: string;
  className?: string;
  loading?: 'lazy' | 'eager';
  large?: boolean;
  hideBrandStamp?: boolean;
}

const BILLBOARD_THEME_CLASS: Record<'orange' | 'dark' | 'gold', string> = {
  orange: 'from-[#FF6A13] via-[#F25D0A] to-[#D94D00]',
  dark: 'from-[#222229] via-[#141418] to-[#0B0B0D] border border-[#FF6A13]/40',
  gold: 'from-[#B87A1E] via-[#D49526] to-[#8C5A10]',
};

export function ProductVisual({
  product,
  selectedVariant,
  selectedQty,
  className = '',
  loading = 'lazy',
  large = false,
  hideBrandStamp = false,
}: ProductVisualProps) {
  if (product.useBillboardMockup) {
    const theme = selectedVariant?.billboardTheme ?? 'orange';
    const subtitle =
      selectedVariant?.billboardSubtitle ?? 'طباعة · إعلان · هدايا';

    return (
      <div
        className={`relative overflow-hidden bg-gradient-to-b from-[#1A1A20] via-[#121216] to-[#0B0B0D] flex items-center justify-center ${className}`}
      >
        <div
          aria-hidden="true"
          className={`absolute inset-0 transition-opacity duration-500 ${
            theme === 'gold'
              ? 'bg-[radial-gradient(circle_at_50%_40%,rgba(212,149,38,0.24)_0%,transparent_65%)]'
              : theme === 'dark'
                ? 'bg-[radial-gradient(circle_at_50%_40%,rgba(255,255,255,0.1)_0%,transparent_65%)]'
                : 'bg-[radial-gradient(circle_at_50%_40%,rgba(255,106,19,0.22)_0%,transparent_65%)]'
          }`}
        />

        <div className="relative z-10 w-[88%] flex flex-col items-center transition-transform duration-500">
          <div className="w-full rounded-xl p-1.5 bg-[#0B0B0D] border border-[#FF6A13]/70 shadow-[0_16px_40px_-10px_rgba(255,106,19,0.35)]">
            <div
              className={`rounded-lg bg-gradient-to-l ${BILLBOARD_THEME_CLASS[theme]} transition-all duration-500 p-3 sm:p-4 flex items-center justify-between gap-3`}
            >
              <div className="text-right flex-1 min-w-0">
                <p
                  className={`font-extrabold text-white leading-tight truncate ${
                    large ? 'text-2xl sm:text-4xl' : 'text-lg sm:text-xl'
                  }`}
                >
                  الجوكر برنت
                </p>
                <p
                  className={`text-white/95 font-bold mt-0.5 truncate ${
                    large ? 'text-sm sm:text-base' : 'text-[10px] sm:text-xs'
                  }`}
                >
                  {subtitle}
                </p>
                <div
                  dir="ltr"
                  className={`mt-2 inline-block px-2.5 py-0.5 rounded bg-[#0B0B0D] text-white font-extrabold tabular-nums tracking-wider ${
                    large ? 'text-sm sm:text-lg' : 'text-[10px] sm:text-xs'
                  }`}
                >
                  {WHATSAPP_NUMBER_LOCAL}
                </div>
              </div>

              <div className="shrink-0 flex items-center justify-center">
                <BrandLogo
                  size={large ? 76 : 48}
                  tone={theme === 'dark' ? 'orange' : 'white'}
                />
              </div>
            </div>
          </div>

          <div
            aria-hidden="true"
            className={`bg-gradient-to-b from-[#2A2A32] to-[#111114] border-x border-white/10 ${
              large ? 'w-5 h-10 sm:h-14' : 'w-3 h-5'
            }`}
          />
          <div
            aria-hidden="true"
            className={`rounded-full bg-[#24242B] border border-white/10 ${
              large ? 'w-24 h-2' : 'w-14 h-1.5'
            }`}
          />
        </div>

        {large && selectedVariant && (
          <div className="pointer-events-none absolute top-3 right-3 max-w-[84%] px-3 py-1.5 rounded-lg bg-[#0B0B0D]/85 backdrop-blur-sm border border-[#FF6A13]/45 text-right">
            <p className="text-xs font-extrabold text-[#FF6A13] flex items-center gap-1.5">
              {selectedVariant.colorHex && (
                <span
                  aria-hidden="true"
                  className="w-3 h-3 rounded-full border border-white/50 shrink-0"
                  style={{ backgroundColor: selectedVariant.colorHex }}
                />
              )}
              <span>{selectedVariant.label}</span>
            </p>
            {selectedVariant.note && (
              <p className="text-[11px] text-white/75 mt-0.5">
                {selectedVariant.note}
              </p>
            )}
          </div>
        )}
        {large && selectedQty && (
          <div className="pointer-events-none absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-md bg-[#0B0B0D]/85 backdrop-blur-sm border border-white/15 text-[11px] font-bold text-white/95">
            {selectedQty}
          </div>
        )}
      </div>
    );
  }

  const activeImage = selectedVariant?.image ?? product.image;
  const hasVariantZoom = Boolean(
    selectedVariant &&
      (selectedVariant.origin ||
        selectedVariant.scale ||
        selectedVariant.filter)
  );

  const imageStyle: React.CSSProperties | undefined = hasVariantZoom
    ? {
        transformOrigin: selectedVariant?.origin ?? '50% 50%',
        transform: `scale(${selectedVariant?.scale ?? 1})`,
        filter: selectedVariant?.filter ?? 'none',
        transition:
          'transform 520ms cubic-bezier(0.16, 1, 0.3, 1), filter 380ms ease',
        willChange: 'transform, filter',
      }
    : undefined;

  return (
    <div className={`relative overflow-hidden bg-[#0E0E11] ${className}`}>
      <div
        key={`${activeImage}-${selectedVariant?.label ?? 'base'}`}
        className="w-full h-full variant-fade-in"
        style={imageStyle}
      >
        <SafeImage
          src={activeImage}
          alt={
            selectedVariant
              ? `${product.name} - ${selectedVariant.label}`
              : `${product.name} - الجوكر برنت`
          }
          loading={loading}
          className={`w-full h-full object-cover ${
            hasVariantZoom ? 'object-center' : product.imagePosition
          } ${
            !hasVariantZoom
              ? 'transition-transform duration-300 group-hover:scale-105'
              : ''
          }`}
        />
      </div>

      {/* Measured dark edge scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/80 via-transparent to-[#0B0B0D]/25"
      />

      {/* Live selected option preview caption (only on large ProductPage preview) */}
      {large && selectedVariant && (
        <div className="pointer-events-none absolute top-3 right-3 max-w-[82%] px-3 py-1.5 rounded-lg bg-[#0B0B0D]/85 backdrop-blur-sm border border-[#FF6A13]/45 text-right">
          <p className="text-xs font-extrabold text-[#FF6A13] flex items-center gap-1.5">
            {selectedVariant.colorHex && (
              <span
                aria-hidden="true"
                className="w-3.5 h-3.5 rounded-full border border-white/60 shrink-0 shadow-sm"
                style={{ backgroundColor: selectedVariant.colorHex }}
              />
            )}
            <span>{selectedVariant.label}</span>
          </p>
          {selectedVariant.note && (
            <p className="text-[11px] text-white/80 mt-0.5 leading-snug">
              {selectedVariant.note}
            </p>
          )}
        </div>
      )}

      {/* Live selected quantity badge (only on large ProductPage preview) */}
      {large && selectedQty && (
        <div className="pointer-events-none absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded-md bg-[#0B0B0D]/85 backdrop-blur-sm border border-white/15 text-[11px] font-bold text-white/95">
          {selectedQty}
        </div>
      )}

      {/* Crisp authentic brand corner stamp */}
      {!hideBrandStamp && (
        <div className="pointer-events-none absolute bottom-2.5 right-2.5 inline-flex items-center gap-1.5 px-2 py-1 rounded-md bg-[#0B0B0D]/80 backdrop-blur-sm border border-white/10">
          <BrandLogo size={large ? 26 : 20} />
          <span
            className={`font-extrabold text-white/95 leading-none ${
              large ? 'text-xs' : 'text-[10px]'
            }`}
          >
            الجوكر برنت
          </span>
        </div>
      )}
    </div>
  );
}
