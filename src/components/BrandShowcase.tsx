import { IMAGES } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { sanitizeImageUrl } from '../types/store';
import { Reveal } from './Reveal';
import { SafeImage } from './SafeImage';

export function BrandShowcase() {
  const { storeSections, siteConfig } = useStore();
  const sec = storeSections.showcase;
  const imgSrc = sanitizeImageUrl(sec.imageUrl, IMAGES.ogShowcase);

  return (
    <section
      aria-label={`عرض منتجات ${siteConfig.brandName}`}
      className="py-10 sm:py-14 bg-[#0B0B0D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal direction="zoom">
          <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#141417]">
            <SafeImage
              src={imgSrc}
              alt={`تشكيلة ${siteConfig.brandName}: ${sec.titlePrefix}`}
              loading="lazy"
              className="w-full aspect-[16/9] max-h-[460px] object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/75 via-transparent to-transparent"
            />
            {sec.titlePrefix && (
              <div className="absolute bottom-4 right-4 left-4 sm:bottom-6 sm:right-6 flex items-end justify-between gap-4">
                <div>
                  <p className="text-lg sm:text-2xl font-extrabold text-white">
                    {sec.titlePrefix}
                  </p>
                </div>
              </div>
            )}
          </div>
        </Reveal>
      </div>
    </section>
  );
}

