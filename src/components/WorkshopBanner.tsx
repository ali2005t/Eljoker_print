import { IMAGES, buildWhatsAppUrl } from '../data/catalog';
import { Reveal } from './Reveal';
import { SafeImage } from './SafeImage';
import { WhatsAppIcon } from './WhatsAppIcon';

export function WorkshopBanner() {
  const url = buildWhatsAppUrl(
    'السلام عليكم، أريد الاستفسار عن الحفر بالليزر والطباعة المخصوصة من الجوكر برنت.'
  );

  return (
    <section className="relative overflow-hidden bg-[#0B0B0D]">
      <div className="relative min-h-[280px] sm:min-h-[340px] flex items-center">
        <SafeImage
          src={IMAGES.workshopDivider}
          alt="ماكينة حفر ليزر دقيقة تجهز دروع التكريم والمطبوعات في الجوكر برنت"
          loading="lazy"
          className="absolute inset-0 w-full h-full object-cover object-center"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-l from-[#0B0B0D]/92 via-[#0B0B0D]/72 to-[#0B0B0D]/45"
        />
        <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16 w-full">
          <Reveal direction="right" className="max-w-xl">
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white leading-snug">
              دقة حفر وطباعة{' '}
              <span className="text-[#FF6A13]">بثبات واضح</span>
            </h2>
            <p className="mt-3 text-sm sm:text-base text-white/80 leading-relaxed">
              من دروع الكريستال والنحاس والأكريليك لحد الأختام والفيستات
              والمطبوعات الورقية والقماش، كل قطعة بتطلع متشطبة جاهزة للتسليم.
            </p>
            <div className="mt-6">
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[46px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-sm transition-colors whitespace-nowrap"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>احجز طلبك الآن</span>
              </a>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
