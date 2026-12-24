import { useEffect, useRef, useState } from 'react';
import {
  ArrowUpLeft,
  Check,
  Clock,
  Copy,
  ExternalLink,
  MapPin,
  Moon,
  Sun,
  Truck,
} from 'lucide-react';
import { GOOGLE_MAPS_EMBED_URL } from '../data/catalog';
import { useStore } from '../context/StoreContext';
import { buildDynamicWhatsAppUrl } from '../types/store';
import { FacebookIcon } from './FacebookIcon';
import { Reveal } from './Reveal';
import { WhatsAppIcon } from './WhatsAppIcon';

const GREETING_BUBBLES = [
  'أهلًا بيك! محتاج مساعدة؟',
  'نورّتنا! ابعتلنا على واتساب',
  'جاهزين ننفّذ فكرتك!',
];

function ContactCartoonMascot({
  pokeCount,
  onPoke,
}: {
  pokeCount: number;
  onPoke: () => void;
}) {
  const bubbleText = GREETING_BUBBLES[pokeCount % GREETING_BUBBLES.length];

  return (
    <button
      type="button"
      onClick={onPoke}
      aria-label="شخصية خدمة العملاء — اضغط للتحية"
      className="group relative flex flex-col items-center justify-center focus:outline-none cursor-pointer select-none mx-auto"
    >
      {/* Floating Speech Bubble */}
      <div className="ct-bubble-float relative mb-2 px-4 py-1.5 rounded-2xl bg-[#1C1C22] border border-[#FF6A13]/45 shadow-[0_10px_28px_-10px_rgba(255,106,19,0.55)]">
        <span className="text-xs sm:text-[13px] font-extrabold text-white whitespace-nowrap">
          {bubbleText}
        </span>
        <span
          aria-hidden="true"
          className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 w-3 h-3 rotate-45 bg-[#1C1C22] border-r border-b border-[#FF6A13]/45"
        />
      </div>

      {/* Cute Animated Support Mascot SVG */}
      <div
        key={pokeCount}
        className={pokeCount > 0 ? 'ct-poke-bounce' : ''}
      >
        <svg
          viewBox="0 0 210 190"
          className="w-[180px] h-[162px] sm:w-[210px] sm:h-[190px] overflow-visible drop-shadow-[0_16px_30px_rgba(255,106,19,0.22)]"
          aria-hidden="true"
        >
          {/* Ambient radial halo behind character */}
          <defs>
            <radialGradient id="ctHalo" cx="50%" cy="48%" r="50%">
              <stop offset="0%" stopColor="#FF6A13" stopOpacity="0.28" />
              <stop offset="70%" stopColor="#FF6A13" stopOpacity="0.06" />
              <stop offset="100%" stopColor="#FF6A13" stopOpacity="0" />
            </radialGradient>
            <linearGradient id="ctHoodie" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#FF7E2E" />
              <stop offset="100%" stopColor="#E65708" />
            </linearGradient>
          </defs>

          <circle cx="105" cy="96" r="80" fill="url(#ctHalo)" />
          <circle
            cx="105"
            cy="96"
            r="68"
            fill="none"
            stroke="#FF6A13"
            strokeOpacity="0.16"
            strokeWidth="1.4"
            strokeDasharray="6 8"
          />

          {/* Floating WhatsApp Bubble Icon (left) */}
          <g className="ct-float-a">
            <rect
              x="16"
              y="46"
              width="38"
              height="30"
              rx="10"
              fill="#25D366"
              stroke="#0B0B0D"
              strokeWidth="2"
            />
            <path d="M26 75 L22 83 L33 75 Z" fill="#25D366" />
            <circle cx="28" cy="61" r="2.7" fill="#FFFFFF" />
            <circle cx="35.5" cy="61" r="2.7" fill="#FFFFFF" />
            <circle cx="43" cy="61" r="2.7" fill="#FFFFFF" />
          </g>

          {/* Floating Map Pin / Sparkle (right) */}
          <g className="ct-float-b">
            <circle
              cx="176"
              cy="44"
              r="14"
              fill="#1E1E24"
              stroke="#FF6A13"
              strokeOpacity="0.55"
              strokeWidth="1.8"
            />
            <path
              d="M176 35 C171.8 35 168.5 38.2 168.5 42.3 C168.5 47.4 176 54 176 54 C176 54 183.5 47.4 183.5 42.3 C183.5 38.2 180.2 35 176 35 Z"
              fill="#FF6A13"
            />
            <circle cx="176" cy="42" r="2.6" fill="#0B0B0D" />
          </g>

          {/* Tiny floating sparkle stars */}
          <path
            d="M168 96 L170 90 L172 96 L178 98 L172 100 L170 106 L168 100 L162 98 Z"
            fill="#FDE047"
            opacity="0.85"
            className="ct-float-a"
          />
          <circle
            cx="36"
            cy="112"
            r="3.2"
            fill="#FF8A3D"
            opacity="0.7"
            className="ct-float-b"
          />

          {/* Soft floor shadow */}
          <ellipse
            cx="105"
            cy="176"
            rx="46"
            ry="7"
            fill="#000000"
            opacity="0.45"
          />

          {/* Character Body Group (gentle idle bob) */}
          <g className="ot-char-bob">
            {/* Waving Left Arm (viewer's right) */}
            <g className="ot-wave-hand">
              <path
                d="M135 124 Q154 114 159 94"
                fill="none"
                stroke="#FF6A13"
                strokeWidth="13"
                strokeLinecap="round"
              />
              {/* Orange sleeve cuff */}
              <circle cx="159" cy="94" r="6.5" fill="#C2410C" />
              {/* Friendly waving hand */}
              <circle
                cx="162"
                cy="86"
                r="8.5"
                fill="#FDBA74"
                stroke="#9A3412"
                strokeWidth="1.4"
              />
              <path
                d="M158 83 L156 76 M162 81 L162 74 M166 83 L169 76"
                stroke="#FDBA74"
                strokeWidth="3.2"
                strokeLinecap="round"
              />
            </g>

            {/* Right Arm holding Smartphone (viewer's left) */}
            <path
              d="M75 125 Q59 138 66 150 L74 146"
              fill="none"
              stroke="#E65708"
              strokeWidth="13"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {/* Smartphone */}
            <g transform="rotate(-14 66 136)">
              <rect
                x="56"
                y="122"
                width="19"
                height="30"
                rx="4"
                fill="#0F172A"
                stroke="#CBD5E1"
                strokeWidth="1.8"
              />
              <rect x="59" y="126" width="13" height="20" rx="2" fill="#1E293B" />
              {/* Green chat bubble inside phone screen */}
              <rect x="61" y="130" width="9" height="6" rx="2" fill="#25D366" />
              <rect x="61" y="138" width="7" height="3" rx="1.5" fill="#94A3B8" />
            </g>
            <circle
              cx="69"
              cy="146"
              r="6.2"
              fill="#FDBA74"
              stroke="#9A3412"
              strokeWidth="1.2"
            />

            {/* Hoodie Torso */}
            <rect
              x="71"
              y="112"
              width="68"
              height="60"
              rx="22"
              fill="url(#ctHoodie)"
              stroke="#7C2D12"
              strokeWidth="1.8"
            />
            {/* Hoodie Collar & Strings */}
            <path
              d="M84 114 Q105 128 126 114"
              fill="none"
              stroke="#FFEDD5"
              strokeWidth="3.5"
              strokeLinecap="round"
              opacity="0.85"
            />
            <line
              x1="96"
              y1="122"
              x2="96"
              y2="138"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.85"
            />
            <line
              x1="114"
              y1="122"
              x2="114"
              y2="135"
              stroke="#FFFFFF"
              strokeWidth="2.4"
              strokeLinecap="round"
              opacity="0.85"
            />
            {/* Minimalist diamond logo emblem on chest */}
            <polygon
              points="105,140 112,147 105,154 98,147"
              fill="#FFFFFF"
              opacity="0.92"
            />

            {/* Neck */}
            <rect x="96" y="96" width="18" height="20" rx="7" fill="#FDBA74" />

            {/* Ears */}
            <circle
              cx="70"
              cy="76"
              r="8.5"
              fill="#FDBA74"
              stroke="#9A3412"
              strokeWidth="1.4"
            />
            <circle
              cx="140"
              cy="76"
              r="8.5"
              fill="#FDBA74"
              stroke="#9A3412"
              strokeWidth="1.4"
            />

            {/* Head */}
            <ellipse
              cx="105"
              cy="75"
              rx="35"
              ry="33"
              fill="#FDBA74"
              stroke="#9A3412"
              strokeWidth="1.8"
            />

            {/* Soft Rosy Cheeks */}
            <ellipse cx="83" cy="83" rx="6.5" ry="3.5" fill="#FB7185" opacity="0.45" />
            <ellipse cx="127" cy="83" rx="6.5" ry="3.5" fill="#FB7185" opacity="0.45" />

            {/* Blinking Expressive Eyes */}
            <g className="ot-eyes">
              <ellipse cx="92" cy="74" rx="4.2" ry="5.2" fill="#0F172A" />
              <circle cx="93.5" cy="72" r="1.6" fill="#FFFFFF" />
              <ellipse cx="118" cy="74" rx="4.2" ry="5.2" fill="#0F172A" />
              <circle cx="119.5" cy="72" r="1.6" fill="#FFFFFF" />
            </g>

            {/* Warm Smile */}
            <path
              d="M95 86 Q105 97 115 86"
              fill="none"
              stroke="#7C2D12"
              strokeWidth="3"
              strokeLinecap="round"
            />

            {/* Brand Orange Cap */}
            <path
              d="M68 62 C68 38 142 38 142 62 Z"
              fill="#FF6A13"
              stroke="#7C2D12"
              strokeWidth="1.8"
            />
            <path
              d="M64 60 Q105 52 146 60 Q138 66 64 64 Z"
              fill="#C2410C"
            />
            {/* Cap white patch */}
            <polygon
              points="105,45 110,51 105,57 100,51"
              fill="#FFFFFF"
              opacity="0.92"
            />

            {/* Support Headset Band + Ear Cups + Mic */}
            <path
              d="M66 74 C60 28 150 28 144 74"
              fill="none"
              stroke="#1E293B"
              strokeWidth="5.5"
              strokeLinecap="round"
            />
            <rect
              x="60"
              y="66"
              width="12"
              height="22"
              rx="6"
              fill="#1E293B"
              stroke="#FF6A13"
              strokeWidth="1.8"
            />
            <rect
              x="138"
              y="66"
              width="12"
              height="22"
              rx="6"
              fill="#1E293B"
              stroke="#FF6A13"
              strokeWidth="1.8"
            />
            {/* Mic boom + glowing green online tip */}
            <path
              d="M66 86 Q72 99 91 96"
              fill="none"
              stroke="#334155"
              strokeWidth="3.2"
              strokeLinecap="round"
            />
            <circle
              cx="93"
              cy="96"
              r="3.8"
              fill="#25D366"
              stroke="#0B0B0D"
              strokeWidth="1"
              className="ct-headset-led"
            />
          </g>
        </svg>
      </div>
    </button>
  );
}

export function Contact() {
  const { siteConfig } = useStore();
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const [shouldLoadMap, setShouldLoadMap] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pokeCount, setPokeCount] = useState(0);
  const [darkMap, setDarkMap] = useState(true);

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
      className="relative py-16 sm:py-20 lg:py-24 bg-[#0B0B0D] overflow-hidden"
    >
      {/* Subtle Ambient Background Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-12 right-1/4 w-[420px] h-[420px] rounded-full bg-[#FF6A13]/[0.06] blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-10 w-[340px] h-[340px] rounded-full bg-[#25D366]/[0.05] blur-[110px]"
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6 lg:space-y-8">
        {/* Top Mascot Feature Card */}
        <Reveal>
          <div className="relative rounded-3xl border border-white/[0.09] bg-gradient-to-l from-[#1B120C] via-[#141418] to-[#111514] p-6 sm:p-8 lg:p-10 overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 intro-grid-bg opacity-[0.06]"
            />

            <div className="relative grid grid-cols-1 md:grid-cols-12 gap-6 lg:gap-8 items-center">
              {/* Mascot Column */}
              <div className="md:col-span-5 lg:col-span-4 flex justify-center md:order-2">
                <ContactCartoonMascot
                  pokeCount={pokeCount}
                  onPoke={() => setPokeCount((c) => c + 1)}
                />
              </div>

              {/* Copy & Primary Action Column */}
              <div className="md:col-span-7 lg:col-span-8 space-y-5 text-center md:text-right md:order-1">
                <div className="inline-flex items-center gap-2 text-xs font-extrabold text-[#FF8A3D]">
                  <span aria-hidden="true" className="w-5 h-0.5 rounded-full bg-[#FF6A13]" />
                  <span>تواصل معنا</span>
                </div>

                <h2 className="text-3xl sm:text-4xl lg:text-5xl font-black text-white leading-[1.2]">
                  خلّينا نساعدك في{' '}
                  <span className="text-[#FF6A13]">طلبك بسهولة</span>
                </h2>

                <p className="text-sm sm:text-base text-white/70 leading-relaxed max-w-xl mx-auto md:mx-0">
                  عايز تسأل عن سعر كمية، مقاس معين، أو تجهّز تصميم جديد من الصفر؟ كلّمنا على واتساب أو زورنا في الفرع وهنرد عليك في أسرع وقت.
                </p>

                <div className="flex flex-wrap items-center justify-center md:justify-start gap-3 pt-1">
                  <a
                    href={contactWhatsAppUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[50px] inline-flex items-center justify-center gap-2.5 px-7 py-3 rounded-2xl bg-[#25D366] hover:bg-[#1FB858] text-[#052311] font-black text-sm transition-colors shadow-[0_14px_28px_-12px_rgba(37,211,102,0.55)] whitespace-nowrap"
                  >
                    <WhatsAppIcon className="w-5 h-5 shrink-0" />
                    <span>راسلنا على واتساب الآن</span>
                  </a>

                  <a
                    href={siteConfig.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[50px] inline-flex items-center justify-center gap-2 px-6 py-3 rounded-2xl bg-[#0B0B0D]/80 border border-white/15 hover:border-[#FF6A13] text-white hover:text-[#FF8A3D] font-bold text-sm transition-colors whitespace-nowrap"
                  >
                    <MapPin className="w-4 h-4 text-[#FF6A13]" />
                    <span>الاتجاهات على الخريطة</span>
                  </a>
                </div>

                {/* Quick chill trust strip */}
                <div className="pt-2 flex flex-wrap items-center justify-center md:justify-start gap-x-6 gap-y-2 text-xs font-semibold text-white/55">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-[#FF6A13]" />
                    <span>رد سريع على الرسائل</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5 text-[#FF6A13]" />
                    <span>توصيل لجميع محافظات مصر</span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </Reveal>

        {/* Bottom Contact Cards + Interactive Map */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
          <Reveal className="lg:col-span-5">
            <div className="h-full flex flex-col gap-4">
              {/* WhatsApp Card */}
              <div className="flex-1 rounded-2xl bg-[#141417] border border-white/[0.08] hover:border-[#25D366]/45 p-5 sm:p-6 transition-colors flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-[#25D366]/15 border border-[#25D366]/35 text-[#25D366] flex items-center justify-center shrink-0">
                      <WhatsAppIcon className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-white/55">
                        واتساب واتصال مباشر
                      </p>
                      <a
                        href={contactWhatsAppUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        dir="ltr"
                        className="text-xl sm:text-2xl font-black text-white hover:text-[#25D366] transition-colors tabular-nums tracking-wide"
                      >
                        {siteConfig.whatsappLocal}
                      </a>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCopyNumber}
                    aria-label="نسخ رقم الواتساب"
                    className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#0B0B0D] border border-white/12 hover:border-[#FF6A13] text-xs font-bold text-white/85 hover:text-white transition-colors shrink-0"
                  >
                    {copied ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-[#25D366]" />
                        <span>اتنسخ!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>نسخ</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Address Card */}
              <div className="flex-1 rounded-2xl bg-[#141417] border border-white/[0.08] hover:border-[#FF6A13]/45 p-5 sm:p-6 transition-colors flex items-start gap-3">
                <div className="w-11 h-11 rounded-2xl bg-[#FF6A13]/15 border border-[#FF6A13]/35 text-[#FF6A13] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" aria-hidden="true" />
                </div>
                <div className="space-y-1.5 min-w-0 flex-1">
                  <p className="text-xs font-bold text-white/55">
                    عنوان الفرع
                  </p>
                  <p className="text-sm sm:text-base font-bold text-white/90 leading-relaxed">
                    {siteConfig.address}
                  </p>
                  <a
                    href={siteConfig.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs font-extrabold text-[#FF8A3D] hover:text-[#FF6A13] pt-0.5"
                  >
                    <span>افتح الموقع في خرائط جوجل</span>
                    <ArrowUpLeft className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Facebook Card */}
              <a
                href={siteConfig.facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="group rounded-2xl bg-[#141417] border border-white/[0.08] hover:border-[#1877F2]/50 p-5 sm:p-6 transition-colors flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-11 rounded-2xl bg-[#1877F2]/15 border border-[#1877F2]/35 text-[#3B82F6] flex items-center justify-center shrink-0">
                    <FacebookIcon className="w-5 h-5" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-white/55">
                      تابعنا على فيسبوك
                    </p>
                    <p
                      dir="ltr"
                      className="text-sm sm:text-base font-extrabold text-white group-hover:text-[#60A5FA] transition-colors truncate text-right"
                    >
                      ELjokerPrintAdvertising
                    </p>
                  </div>
                </div>
                <ExternalLink className="w-4 h-4 text-white/40 group-hover:text-[#60A5FA] transition-colors shrink-0" />
              </a>
            </div>
          </Reveal>

          {/* Interactive Google Map Card */}
          <Reveal delayMs={80} className="lg:col-span-7">
            <div
              ref={mapContainerRef}
              className="group h-full min-h-[360px] sm:min-h-[410px] rounded-3xl overflow-hidden bg-[#141417] border border-white/[0.1] hover:border-[#FF6A13]/45 transition-colors relative flex flex-col"
            >
              {/* Sleek Top Header Bar matching dark UI */}
              <div className="relative z-10 px-4 sm:px-5 py-3 bg-[#141417] border-b border-white/[0.08] flex items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <span className="relative flex h-2.5 w-2.5 shrink-0">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#FF6A13] opacity-70" />
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#FF6A13]" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs sm:text-sm font-extrabold text-white truncate">
                      موقع {siteConfig.brandName}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setDarkMap((prev) => !prev)}
                    aria-label={darkMap ? 'تحويل الخريطة للوضع الفاتح' : 'تحويل الخريطة للوضع الداكن'}
                    title={darkMap ? 'خريطة فاتحة' : 'خريطة داكنة'}
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#0B0B0D] border border-white/12 hover:border-[#FF6A13]/60 text-[11px] font-bold text-white/80 hover:text-white transition-colors"
                  >
                    {darkMap ? (
                      <>
                        <Sun className="w-3.5 h-3.5 text-amber-300" />
                        <span className="hidden sm:inline">فاتح</span>
                      </>
                    ) : (
                      <>
                        <Moon className="w-3.5 h-3.5 text-[#FF8A3D]" />
                        <span className="hidden sm:inline">داكن</span>
                      </>
                    )}
                  </button>

                  <a
                    href={siteConfig.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="min-h-[34px] inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-[11px] font-extrabold transition-colors whitespace-nowrap"
                  >
                    <span>الاتجاهات</span>
                    <ArrowUpLeft className="w-3.5 h-3.5" />
                  </a>
                </div>
              </div>

              {/* Map Viewport */}
              <div className="relative flex-1 min-h-[300px] sm:min-h-[340px] flex items-center justify-center bg-[#0F0F13]">
                {shouldLoadMap ? (
                  <>
                    <iframe
                      title={`موقع ${siteConfig.brandName} على خرائط جوجل`}
                      src={GOOGLE_MAPS_EMBED_URL}
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                      allowFullScreen
                      className={`w-full h-full min-h-[300px] sm:min-h-[340px] border-0 transition-all duration-300 ${
                        darkMap
                          ? '[filter:invert(92%)_hue-rotate(180deg)_brightness(92%)_contrast(96%)_saturate(80%)]'
                          : ''
                      }`}
                    />
                    {/* Subtle Brand Center Overlay Pin (purely decorative, pointer-events-none) */}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 shadow-[inset_0_0_40px_rgba(11,11,13,0.45)]"
                    />
                  </>
                ) : (
                  <div className="p-6 text-center flex flex-col items-center gap-4">
                    <div className="w-14 h-14 rounded-2xl bg-[#141417] border border-white/10 flex items-center justify-center">
                      <MapPin className="w-7 h-7 text-[#FF6A13]" />
                    </div>
                    <p className="text-sm text-white/70">
                      خريطة موقع {siteConfig.brandName} ستُحمَّل عند الوصول لهذا القسم
                    </p>
                    <button
                      type="button"
                      onClick={() => setShouldLoadMap(true)}
                      className="min-h-[42px] px-5 py-2 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white text-sm font-bold transition-colors"
                    >
                      عرض الخريطة الآن
                    </button>
                  </div>
                )}
              </div>
            </div>
          </Reveal>
        </div>
      </div>
    </section>
  );
}
