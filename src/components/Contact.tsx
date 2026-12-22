import { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, MapPin } from 'lucide-react';
import { GOOGLE_MAPS_EMBED_URL } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { buildDynamicWhatsAppUrl } from '../types/store';
import { FacebookIcon } from './FacebookIcon';
import { Reveal } from './Reveal';
import { WhatsAppIcon } from './WhatsAppIcon';

export function Contact() {
  const { siteConfig } = useStore();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoadMap, setShouldLoadMap] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const node = mapContainerRef.current;
    if (!node || shouldLoadMap) return;

    if (typeof IntersectionObserver === 'undefined') {
      setShouldLoadMap(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldLoadMap(true);
          observer.disconnect();
        }
      },
      { rootMargin: '120px 0px', threshold: 0.05 }
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [shouldLoadMap]);

  const handleCopyNumber = async () => {
    try {
      await navigator.clipboard.writeText(siteConfig.whatsappLocal);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const contactWhatsAppUrl = buildDynamicWhatsAppUrl(
    siteConfig.whatsappLocal,
    `السلام عليكم، أريد التواصل مع ${siteConfig.brandName}.`
  );

  return (
    <section
      id="contact"
      className="py-16 sm:py-20 lg:py-24 bg-[#0B0B0D]"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <Reveal>
          <div className="max-w-2xl mb-10 sm:mb-12">
            <h2 className="text-3xl sm:text-4xl font-extrabold text-white leading-tight">
              تواصل <span className="text-[#FF6A13]">معنا</span>
            </h2>
          </div>
        </Reveal>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-stretch">
          <Reveal className="lg:col-span-5">
            <div className="h-full p-6 sm:p-8 rounded-2xl bg-[#141417] border border-white/[0.08] flex flex-col justify-between gap-8">
              <div className="space-y-6">
                <div>
                  <p className="text-sm font-semibold text-white/60">
                    رقم واتساب
                  </p>
                  <div className="mt-2 flex items-center justify-between gap-3 flex-wrap">
                    <a
                      href={contactWhatsAppUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      dir="ltr"
                      className="text-2xl sm:text-3xl font-extrabold text-white hover:text-[#FF6A13] transition-colors tabular-nums tracking-wide"
                    >
                      {siteConfig.whatsappLocal}
                    </a>
                    <button
                      type="button"
                      onClick={handleCopyNumber}
                      aria-label="نسخ رقم الواتساب"
                      className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0B0B0D] border border-white/15 hover:border-[#FF6A13] text-xs font-bold text-white/85 hover:text-white transition-colors"
                    >
                      {copied ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-[#25D366]" />
                          <span>تم النسخ</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>نسخ الرقم</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                <div className="pt-6 border-t border-white/10">
                  <p className="text-sm font-semibold text-white/60">
                    الموقع على الخريطة
                  </p>
                  <div className="mt-2 flex items-start gap-2.5 text-white/90">
                    <MapPin
                      className="w-5 h-5 text-[#FF6A13] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <p className="text-base leading-relaxed font-semibold">
                      {siteConfig.address}
                    </p>
                  </div>
                </div>

                <div className="pt-6 border-t border-white/10">
                  <p className="text-sm font-semibold text-white/60">
                    صفحة فيسبوك الرسمية
                  </p>
                  <a
                    href={siteConfig.facebookUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="mt-2.5 inline-flex items-center gap-2.5 text-base font-bold text-white hover:text-[#FF6A13] transition-colors group"
                  >
                    <span className="w-9 h-9 rounded-lg bg-[#0B0B0D] border border-white/15 group-hover:border-[#1877F2] text-[#1877F2] flex items-center justify-center transition-colors shrink-0">
                      <FacebookIcon className="w-4 h-4" />
                    </span>
                    <span dir="ltr" className="text-sm sm:text-base">
                      ELjokerPrintAdvertising
                    </span>
                    <ExternalLink className="w-3.5 h-3.5 text-white/45 group-hover:text-[#FF6A13] transition-colors" />
                  </a>
                </div>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <a
                  href={contactWhatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-sm transition-colors whitespace-nowrap"
                >
                  <WhatsAppIcon className="w-4 h-4 shrink-0" />
                  <span>راسلنا على واتساب</span>
                </a>
                <a
                  href={siteConfig.mapsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[48px] inline-flex items-center justify-center gap-2 px-5 py-3 rounded-lg border border-white/25 hover:border-[#FF6A13] text-white hover:text-[#FF6A13] font-bold text-sm transition-colors whitespace-nowrap"
                >
                  <ExternalLink className="w-4 h-4 shrink-0" />
                  <span>افتح الخريطة</span>
                </a>
              </div>
            </div>
          </Reveal>

          <Reveal delayMs={80} className="lg:col-span-7">
            <div
              ref={mapContainerRef}
              className="h-full min-h-[340px] sm:min-h-[380px] rounded-2xl overflow-hidden bg-[#141417] border border-white/[0.08] relative flex items-center justify-center"
            >
              {shouldLoadMap ? (
                <iframe
                  title="موقع الجوكر برنت على خرائط جوجل"
                  src={GOOGLE_MAPS_EMBED_URL}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  allowFullScreen
                  className="w-full h-full min-h-[340px] sm:min-h-[380px] border-0"
                />
              ) : (
                <div className="p-6 text-center flex flex-col items-center gap-4">
                  <div className="w-12 h-12 rounded-xl bg-[#0B0B0D] border border-white/10 flex items-center justify-center">
                    <MapPin className="w-6 h-6 text-[#FF6A13]" />
                  </div>
                  <p className="text-sm text-white/70">
                    خريطة موقع الجوكر برنت ستُحمَّل عند الوصول لهذا القسم
                  </p>
                  <button
                    type="button"
                    onClick={() => setShouldLoadMap(true)}
                    className="min-h-[42px] px-5 py-2 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors"
                  >
                    عرض الخريطة الآن
                  </button>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
