import { IMAGES } from '../data/catalog';
import { Reveal } from './Reveal';
import { SafeImage } from './SafeImage';

export function BrandShowcase() {
  return (
    <section
      aria-label="عرض منتجات الجوكر برنت"
      className="py-10 sm:py-14 bg-[#0B0B0D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal direction="zoom">
          <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#141417]">
            <SafeImage
              src={IMAGES.ogShowcase}
              alt="تشكيلة الجوكر برنت: دروع تكريم كريستال وخشب، أختام رسمية، ومطبوعات شركات"
              loading="lazy"
              className="w-full aspect-[16/9] max-h-[460px] object-cover"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#0B0B0D]/75 via-transparent to-transparent"
            />
            <div className="absolute bottom-4 right-4 left-4 sm:bottom-6 sm:right-6 flex items-end justify-between gap-4">
              <div>
                <p className="text-lg sm:text-2xl font-extrabold text-white">
                  دروع · أختام · فيستات · طباعة شركات
                </p>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
