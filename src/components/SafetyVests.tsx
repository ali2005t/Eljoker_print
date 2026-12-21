import { CheckCircle2 } from 'lucide-react';
import { IMAGES, VEST_HIGHLIGHTS, buildWhatsAppUrl } from '../data/catalog';
import { Reveal } from './Reveal';
import { SafeImage } from './SafeImage';
import { WhatsAppIcon } from './WhatsAppIcon';

export function SafetyVests() {
  const quoteUrl = buildWhatsAppUrl(
    'السلام عليكم، أريد طلب عرض سعر لفيستات أمن صناعي مطبوعة وتجهيز شركة/مصنع.'
  );

  return (
    <section
      id="vests"
      className="py-16 sm:py-20 lg:py-24 bg-[#0B0B0D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <Reveal direction="right" className="lg:col-span-6 flex flex-col justify-center">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-[1.28]">
              جهّز شركتك أو مصنعك{' '}
              <span className="text-[#FF6A13]">بالكامل</span>
            </h2>
            <p className="mt-4 text-base sm:text-lg text-white/75 leading-relaxed">
              فيستات أمن صناعي مطبوعة ومجهزة للعمال والمشرفين والمهندسين، مع
              طباعة لوجو شركتك بوضوح وثبات عالي في اللون.
            </p>

            <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 gap-4">
              {VEST_HIGHLIGHTS.map((item) => (
                <div
                  key={item.title}
                  className="p-4 rounded-xl bg-[#141417] border border-white/[0.08]"
                >
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2
                      className="w-5 h-5 text-[#FF6A13] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <div>
                      <h3 className="text-base font-extrabold text-white leading-snug">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-white/65 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap items-center gap-4">
              <a
                href={quoteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[50px] inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-base transition-colors whitespace-nowrap"
              >
                <WhatsAppIcon className="w-5 h-5 shrink-0" />
                <span>اطلب عرض سعر</span>
              </a>
            </div>
          </Reveal>

          <Reveal delayMs={80} className="lg:col-span-6">
            <div className="h-full rounded-2xl overflow-hidden border border-white/10 bg-[#141417]">
              <SafeImage
                src={IMAGES.safetyVests}
                alt="فيستات أمن صناعي عاكسة للعمال والمشرفين والمهندسين جاهزة لطباعة اللوجو"
                loading="lazy"
                className="w-full h-full min-h-[300px] lg:min-h-[420px] object-cover"
              />
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
