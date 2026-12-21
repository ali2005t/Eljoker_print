import { useState } from 'react';
import { ArrowUpLeft, Stamp, Truck } from 'lucide-react';
import {
  STAMP_PROFESSIONS,
  STAMP_TYPES,
  buildWhatsAppUrl,
} from '../data/catalog';
import { Reveal } from './Reveal';
import { SafeImage } from './SafeImage';
import { WhatsAppIcon } from './WhatsAppIcon';

export function Stamps() {
  const [selectedStampIdx, setSelectedStampIdx] = useState(0);
  const [selectedProfession, setSelectedProfession] = useState<string>(
    STAMP_PROFESSIONS[0]
  );

  const activeStamp = STAMP_TYPES[selectedStampIdx] ?? STAMP_TYPES[0];

  const customStampUrl = buildWhatsAppUrl(
    `السلام عليكم، أريد تصميم ${activeStamp.title} مخصوص لتخصص: ${selectedProfession}. سأرسل البيانات الآن.`
  );

  return (
    <section
      id="stamps"
      className="py-16 sm:py-20 lg:py-24 bg-[#0B0B0D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-stretch">
          <Reveal direction="left" className="lg:col-span-5 order-2 lg:order-1">
            <div className="relative h-full rounded-2xl overflow-hidden border border-white/10 bg-[#141417]">
              <div
                key={activeStamp.id}
                className="w-full h-full variant-fade-in"
              >
                <SafeImage
                  src={activeStamp.image}
                  alt={activeStamp.title}
                  loading="lazy"
                  className="w-full h-full min-h-[300px] lg:min-h-[420px] object-cover"
                />
              </div>
              <div className="pointer-events-none absolute top-3 right-3 px-3 py-1.5 rounded-lg bg-[#0B0B0D]/85 backdrop-blur-sm border border-[#FF6A13]/45 text-right">
                <p className="text-xs font-extrabold text-[#FF6A13]">
                  {activeStamp.title}
                </p>
                <p className="text-[11px] text-white/80 mt-0.5">
                  تخصص: {selectedProfession}
                </p>
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={80} className="lg:col-span-7 order-1 lg:order-2 flex flex-col justify-center">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              <span className="text-[#FF6A13]">الأختام</span>
            </h2>
            <p className="mt-3 text-xl sm:text-2xl font-extrabold text-white leading-snug">
              ابعتلنا البيانات وسيب الباقي علينا
            </p>
            <p className="mt-2.5 text-sm sm:text-base text-white/70 flex items-center gap-2">
              <Truck
                className="w-4 h-4 text-[#FF6A13] shrink-0"
                aria-hidden="true"
              />
              <span>توصيل لجميع المحافظات بأسعار خاصة للكميات.</span>
            </p>

            <div className="mt-7 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              {STAMP_TYPES.map((stamp, idx) => {
                const isActive = idx === selectedStampIdx;
                return (
                  <button
                    key={stamp.id}
                    type="button"
                    onClick={() => setSelectedStampIdx(idx)}
                    aria-pressed={isActive}
                    className={`card-interactive group p-3 rounded-xl text-right border flex items-center gap-3.5 ${
                      isActive
                        ? 'bg-[#1A1A20] border-[#FF6A13] ring-1 ring-[#FF6A13]/60'
                        : 'bg-[#141417] border-white/[0.08]'
                    }`}
                  >
                    <div className="w-16 h-16 rounded-lg overflow-hidden bg-[#0B0B0D] shrink-0 border border-white/10">
                      <SafeImage
                        src={stamp.image}
                        alt={stamp.title}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <Stamp
                            className="w-4 h-4 text-[#FF6A13] shrink-0"
                            aria-hidden="true"
                          />
                          <h3 className="text-base font-extrabold text-white truncate">
                            {stamp.title}
                          </h3>
                        </div>
                        <ArrowUpLeft
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isActive
                              ? 'text-[#FF6A13]'
                              : 'text-white/35 group-hover:text-[#FF6A13]'
                          }`}
                          aria-hidden="true"
                        />
                      </div>
                      <p className="mt-1 text-xs text-white/60 leading-snug line-clamp-2">
                        {stamp.subtitle}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="mt-7 pt-6 border-t border-white/10">
              <p className="text-sm font-bold text-white mb-3">
                تصميم مخصوص حسب التخصص:
              </p>
              <div
                role="group"
                aria-label="اختيار التخصص للختم"
                className="flex flex-wrap gap-2"
              >
                {STAMP_PROFESSIONS.map((profession) => {
                  const isActive = selectedProfession === profession;
                  return (
                    <button
                      key={profession}
                      type="button"
                      onClick={() => setSelectedProfession(profession)}
                      className={`min-h-[40px] px-4 py-1.5 rounded-lg text-sm font-bold transition-colors whitespace-nowrap ${
                        isActive
                          ? 'bg-[#FF6A13] text-white'
                          : 'bg-[#141417] text-white/80 border border-white/10 hover:border-[#FF6A13]/60 hover:text-white'
                      }`}
                    >
                      {profession}
                    </button>
                  );
                })}
              </div>

              <div className="mt-5">
                <a
                  href={customStampUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2.5 px-6 py-2.5 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-sm sm:text-base transition-colors whitespace-nowrap"
                >
                  <WhatsAppIcon className="w-5 h-5 shrink-0" />
                  <span>
                    اطلب {activeStamp.title} ({selectedProfession}) عبر واتساب
                  </span>
                </a>
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
