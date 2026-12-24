import { useEffect, useState } from 'react';
import { Clock, Headphones, Wrench } from 'lucide-react';
import {
  buildDynamicWhatsAppUrl,
  parseMaintenanceEndMs,
  type SiteConfig,
} from '../types/store';
import { BrandLogo } from './BrandLogo';
import { WhatsAppIcon } from './WhatsAppIcon';

interface MaintenanceScreenProps {
  config: SiteConfig;
  isSubscriptionLocked?: boolean;
  endsAt?: string;
  customMessage?: string;
  customReturnNote?: string;
  onExpire?: () => void;
}

function ServerDownCartoon() {
  return (
    <div
      className="relative mx-auto w-full max-w-[360px] select-none"
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 360 230"
        className="w-full h-auto drop-shadow-[0_18px_36px_rgba(255,106,19,0.22)]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id="floorGlow" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FF6A13" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#FF6A13" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="serverBody" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#2B2E3A" />
            <stop offset="100%" stopColor="#161820" />
          </linearGradient>
          <linearGradient id="screenGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3B0D18" />
            <stop offset="100%" stopColor="#1B060B" />
          </linearGradient>
          <linearGradient id="hoodieGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF7E2E" />
            <stop offset="100%" stopColor="#C94B06" />
          </linearGradient>
        </defs>

        {/* Ground Shadow & Glow */}
        <ellipse cx="180" cy="208" rx="145" ry="16" fill="url(#floorGlow)" />
        <ellipse cx="112" cy="205" rx="54" ry="8" fill="#000000" fillOpacity="0.55" />
        <ellipse cx="238" cy="205" rx="40" ry="7" fill="#000000" fillOpacity="0.5" />

        {/* Rising Smoke Puffs from Broken Server */}
        <g className="srv404-smoke-1">
          <circle cx="96" cy="70" r="10" fill="#9CA3AF" fillOpacity="0.35" />
          <circle cx="106" cy="64" r="7" fill="#D1D5DB" fillOpacity="0.3" />
        </g>
        <g className="srv404-smoke-2">
          <circle cx="118" cy="66" r="12" fill="#9CA3AF" fillOpacity="0.3" />
          <circle cx="128" cy="58" r="8" fill="#D1D5DB" fillOpacity="0.28" />
        </g>
        <g className="srv404-smoke-3">
          <circle cx="88" cy="62" r="9" fill="#9CA3AF" fillOpacity="0.32" />
        </g>

        {/* Cartoon Server Rack (Left) */}
        <g className="srv404-server">
          {/* Server Feet */}
          <rect x="74" y="196" width="16" height="8" rx="3" fill="#0E1015" />
          <rect x="134" y="196" width="16" height="8" rx="3" fill="#0E1015" />

          {/* Main Server Tower */}
          <rect
            x="64"
            y="74"
            width="96"
            height="126"
            rx="12"
            fill="url(#serverBody)"
            stroke="#4B5563"
            strokeWidth="2.5"
          />
          {/* Top Metallic Bevel */}
          <rect x="70" y="79" width="84" height="6" rx="3" fill="#FFFFFF" fillOpacity="0.08" />

          {/* Cracked Error Screen */}
          <rect
            x="76"
            y="92"
            width="72"
            height="48"
            rx="7"
            fill="url(#screenGrad)"
            stroke="#FB7185"
            strokeWidth="1.8"
          />
          {/* Sad X_X face on server screen */}
          <path d="M92 106 L101 115 M101 106 L92 115" stroke="#FDA4AF" strokeWidth="3" strokeLinecap="round" />
          <path d="M123 106 L132 115 M132 106 L123 115" stroke="#FDA4AF" strokeWidth="3" strokeLinecap="round" />
          <path d="M98 131 Q112 121 126 131" fill="none" stroke="#FDA4AF" strokeWidth="3" strokeLinecap="round" />
          {/* Crack line across screen */}
          <path d="M142 93 L129 108 L135 113 L124 127" fill="none" stroke="#FFFFFF" strokeOpacity="0.55" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />

          {/* Server Vents */}
          <rect x="78" y="152" width="44" height="5" rx="2.5" fill="#0B0D12" />
          <rect x="78" y="163" width="44" height="5" rx="2.5" fill="#0B0D12" />
          <rect x="78" y="174" width="44" height="5" rx="2.5" fill="#0B0D12" />
          <rect x="78" y="185" width="28" height="5" rx="2.5" fill="#0B0D12" />

          {/* Blinking Alert LEDs */}
          <circle cx="136" cy="155" r="4.5" fill="#FB7185" className="srv404-led-a" />
          <circle cx="136" cy="171" r="4.5" fill="#FBBF24" className="srv404-led-b" />
          <circle cx="136" cy="186" r="3.5" fill="#EF4444" className="srv404-led-a" />

          {/* Dangling broken cable */}
          <path
            d="M64 166 C42 168, 36 188, 52 198"
            fill="none"
            stroke="#FF6A13"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="54" cy="199" r="3.5" fill="#FDE047" />
        </g>

        {/* Impact Sparks on Server Top-Right */}
        <g className="srv404-spark">
          <path
            d="M158 76 L163 62 L169 75 L182 70 L173 82 L185 90 L170 91 L168 104 L161 92 L147 96 L156 84 L145 75 Z"
            fill="#FDE047"
            stroke="#FF6A13"
            strokeWidth="1.6"
          />
        </g>

        {/* Comic Pop Bubble */}
        <g className="srv404-bonk">
          <rect
            x="128"
            y="28"
            width="64"
            height="28"
            rx="14"
            fill="#FF6A13"
            stroke="#FFF7ED"
            strokeWidth="2"
          />
          <text
            x="160"
            y="47"
            textAnchor="middle"
            fill="#FFFFFF"
            fontSize="13"
            fontWeight="800"
            fontFamily="Cairo, sans-serif"
          >
            طَخّ!
          </text>
        </g>

        {/* Cartoon Character (Right) hitting server & crying */}
        <g className="srv404-char">
          {/* Legs & Shoes */}
          <rect x="220" y="176" width="13" height="24" rx="6" fill="#1F2937" />
          <rect x="242" y="176" width="13" height="24" rx="6" fill="#1F2937" />
          <ellipse cx="223" cy="201" rx="12" ry="6" fill="#E5E7EB" />
          <ellipse cx="250" cy="201" rx="12" ry="6" fill="#E5E7EB" />

          {/* Hoodie Body */}
          <rect
            x="212"
            y="128"
            width="50"
            height="54"
            rx="18"
            fill="url(#hoodieGrad)"
            stroke="#FFF7ED"
            strokeOpacity="0.22"
            strokeWidth="1.5"
          />
          {/* Hoodie pocket line */}
          <path d="M222 162 Q237 168 252 162" fill="none" stroke="#9A3412" strokeWidth="2" strokeLinecap="round" />

          {/* Right/Back arm clutching head in frustration */}
          <path
            d="M256 142 C272 132, 274 114, 260 105"
            fill="none"
            stroke="#EA580C"
            strokeWidth="12"
            strokeLinecap="round"
          />
          <circle cx="259" cy="104" r="7.5" fill="#FDE6C4" />

          {/* Head */}
          <circle
            cx="236"
            cy="98"
            r="30"
            fill="#FDE6C4"
            stroke="#E5B98A"
            strokeWidth="2"
          />

          {/* Hair / Cap */}
          <path
            d="M207 91 C209 62, 263 62, 266 91 C254 80, 218 80, 207 91 Z"
            fill="#1E293B"
          />
          {/* Funny Orange Headband */}
          <path
            d="M207 87 Q236 78 265 87"
            fill="none"
            stroke="#FF6A13"
            strokeWidth="6"
            strokeLinecap="round"
          />

          {/* Angry/Sad Slanted Eyebrows */}
          <path d="M217 95 L228 91" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          <path d="M255 95 L244 91" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />

          {/* Crying Squinted Eyes (>_< / T_T) */}
          <path d="M217 101 Q223 107 229 101" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />
          <path d="M243 101 Q249 107 255 101" fill="none" stroke="#1E293B" strokeWidth="3" strokeLinecap="round" />

          {/* Rosy cheeks */}
          <ellipse cx="215" cy="109" rx="5" ry="3" fill="#FB7185" fillOpacity="0.45" />
          <ellipse cx="257" cy="109" rx="5" ry="3" fill="#FB7185" fillOpacity="0.45" />

          {/* Open Wailing Crying Mouth */}
          <path
            d="M225 117 Q236 110 247 117 Q244 126 236 126 Q228 126 225 117 Z"
            fill="#7F1D1D"
            stroke="#450A0A"
            strokeWidth="1.5"
          />
          <ellipse cx="236" cy="122" rx="6" ry="2.8" fill="#FB7185" />

          {/* Animated Flying Comic Teardrops! */}
          <g className="srv404-tear-l">
            <path d="M218 103 C212 100, 206 108, 211 113 C216 116, 222 109, 218 103 Z" fill="#38BDF8" />
          </g>
          <g className="srv404-tear-l2">
            <circle cx="214" cy="106" r="3.5" fill="#7DD3FC" />
          </g>
          <g className="srv404-tear-r">
            <path d="M254 103 C260 100, 266 108, 261 113 C256 116, 250 109, 254 103 Z" fill="#38BDF8" />
          </g>
          <g className="srv404-tear-r2">
            <circle cx="258" cy="106" r="3.5" fill="#7DD3FC" />
          </g>

          {/* Animated Swinging Arm + Cartoon Rubber Mallet */}
          <g className="srv404-arm">
            <path
              d="M214 148 L184 126"
              stroke="#EA580C"
              strokeWidth="12"
              strokeLinecap="round"
            />
            {/* Mallet Handle */}
            <rect
              x="166"
              y="74"
              width="7"
              height="60"
              rx="3.5"
              transform="rotate(-24 170 104)"
              fill="#D97706"
              stroke="#78350F"
              strokeWidth="1.5"
            />
            {/* Hand gripping handle */}
            <circle cx="182" cy="124" r="8" fill="#FDE6C4" stroke="#E5B98A" strokeWidth="1.5" />
            {/* Oversized Mallet Head */}
            <g transform="rotate(-24 162 78)">
              <rect
                x="136"
                y="62"
                width="48"
                height="28"
                rx="9"
                fill="#EF4444"
                stroke="#FEE2E2"
                strokeWidth="2"
              />
              <rect x="136" y="65" width="9" height="22" rx="4" fill="#FBBF24" />
              <rect x="175" y="65" width="9" height="22" rx="4" fill="#FBBF24" />
            </g>
          </g>
        </g>
      </svg>
    </div>
  );
}

export function MaintenanceScreen({
  config,
  isSubscriptionLocked = false,
  endsAt = '',
  customMessage,
  customReturnNote,
  onExpire,
}: MaintenanceScreenProps) {
  const targetMs = parseMaintenanceEndMs(endsAt);
  const [remainingMs, setRemainingMs] = useState<number | null>(() =>
    targetMs !== null ? Math.max(0, targetMs - Date.now()) : null
  );

  useEffect(() => {
    if (targetMs === null) {
      setRemainingMs(null);
      return;
    }
    const tick = () => {
      const diff = Math.max(0, targetMs - Date.now());
      setRemainingMs(diff);
      if (diff === 0 && onExpire) {
        onExpire();
      }
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [targetMs, onExpire]);

  const formattedReturnTime =
    targetMs !== null
      ? new Intl.DateTimeFormat('ar-EG', {
          dateStyle: 'full',
          timeStyle: 'short',
        }).format(new Date(targetMs))
      : '';

  const countdownParts =
    remainingMs !== null && remainingMs > 0
      ? (() => {
          const totalSec = Math.floor(remainingMs / 1000);
          const days = Math.floor(totalSec / 86400);
          const hours = Math.floor((totalSec % 86400) / 3600);
          const minutes = Math.floor((totalSec % 3600) / 60);
          const seconds = totalSec % 60;
          return { days, hours, minutes, seconds };
        })()
      : null;

  const displayMessage = (customMessage ?? config.maintenanceMessage).trim();
  const displayReturnNote = (customReturnNote ?? config.maintenanceReturnNote).trim();

  const waUrl = buildDynamicWhatsAppUrl(
    config.whatsappLocal,
    `السلام عليكم، أستفسر عن ${config.brandName}.`
  );
  const supportPhone = config.supportWhatsApp?.trim() || '01032630429';
  const supportWaUrl = buildDynamicWhatsAppUrl(
    supportPhone,
    `السلام عليكم فريق ASAS، أرغب في تجديد اشتراك / دعم فني لموقع ${config.brandName}.`
  );

  if (isSubscriptionLocked) {
    return (
      <div className="min-h-screen bg-[#09090C] text-white flex flex-col items-center justify-center px-4 py-10 relative overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-[620px] h-[360px] rounded-full bg-[#FF6A13]/[0.11] blur-[140px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute bottom-10 right-1/4 w-[320px] h-[220px] rounded-full bg-rose-600/[0.08] blur-[120px]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 intro-grid-bg opacity-[0.06]"
        />

        <div className="relative w-full max-w-xl rounded-3xl bg-[#121216]/95 border border-white/10 p-6 sm:p-9 text-center space-y-5 shadow-[0_24px_80px_-20px_rgba(0,0,0,0.85)]">
          {/* Floating Big 404 */}
          <div className="srv404-float flex flex-col items-center gap-1">
            <p
              dir="ltr"
              className="text-6xl sm:text-7xl font-black tracking-tighter leading-none text-transparent bg-clip-text bg-gradient-to-b from-[#FF8A3D] via-[#FF6A13] to-rose-500 drop-shadow-[0_6px_26px_rgba(255,106,19,0.45)]"
            >
              404
            </p>
            <p
              dir="ltr"
              className="text-[11px] font-extrabold tracking-[0.26em] text-rose-300/85 uppercase"
            >
              Server Temporarily Down
            </p>
          </div>

          {/* Animated Cartoon Mascot Hitting Server & Crying */}
          <ServerDownCartoon />

          <div className="space-y-2">
            <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-snug">
              أوبس! السيرفر وقع يا صديقي
            </h1>
            <p className="text-sm sm:text-base text-white/70 leading-relaxed max-w-md mx-auto">
              الموقع <span className="text-white font-bold">{config.brandName}</span> متوقف مؤقتًا حاليًا للصيانة والتجديد. بنرجعهولك تاني في أسرع وقت!
            </p>
          </div>

          <div className="pt-1 flex flex-col sm:flex-row items-center justify-center gap-3">
            {supportPhone && (
              <a
                href={supportWaUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#FF6A13] hover:bg-[#E55A0A] text-white font-bold text-sm transition-colors shadow-[0_10px_28px_-10px_rgba(255,106,19,0.75)]"
              >
                <Headphones className="w-4 h-4 shrink-0" />
                <span>{config.supportLabel || 'دعم فني — ASAS'}</span>
              </a>
            )}
            {config.whatsappLocal && (
              <a
                href={waUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/45 text-[#4ADE80] font-bold text-sm transition-colors"
              >
                <WhatsAppIcon className="w-4 h-4 shrink-0" />
                <span>تواصل على واتساب</span>
              </a>
            )}
          </div>

          {config.domain && (
            <p dir="ltr" className="text-[11px] text-white/35 pt-1">
              {config.domain}
            </p>
          )}

          <p dir="ltr" className="text-[11px] font-semibold text-white/40 tracking-wide">
            Powered by{' '}
            <span className="text-[#FF8A3D] font-extrabold">
              ASAS Software Solutions
            </span>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-white flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-[560px] h-[340px] rounded-full bg-[#FF6A13]/[0.09] blur-[130px]"
      />

      <div className="relative w-full max-w-lg rounded-2xl bg-[#141417] border border-white/10 p-7 sm:p-10 text-center space-y-6">
        <div className="flex flex-col items-center gap-3">
          <div className="select-none">
            <BrandLogo size={68} />
          </div>
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#FF8A3D]">
            <Wrench className="w-4 h-4" />
            <span>وضع الصيانة والتحديث</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-snug">
            {config.brandName}
          </h1>
        </div>

        <div className="space-y-2.5 text-sm sm:text-base text-white/75 leading-relaxed">
          <p>{displayMessage}</p>
          {displayReturnNote && (
            <p className="text-xs sm:text-sm text-white/55">
              {displayReturnNote}
            </p>
          )}
        </div>

        {countdownParts && (
          <div className="rounded-2xl bg-[#0B0B0D]/90 border border-[#FF6A13]/30 p-4 space-y-3">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#FF8A3D]">
              <Clock className="w-3.5 h-3.5" />
              <span>الوقت المتبقي للعودة التلقائية</span>
            </div>
            <div
              dir="ltr"
              className="grid grid-cols-4 gap-2 text-center"
            >
              {[
                { label: 'يوم', val: countdownParts.days },
                { label: 'ساعة', val: countdownParts.hours },
                { label: 'دقيقة', val: countdownParts.minutes },
                { label: 'ثانية', val: countdownParts.seconds },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl bg-[#141417] border border-white/[0.08] py-2.5 px-1"
                >
                  <p className="text-xl sm:text-2xl font-black text-white tabular-nums leading-none">
                    {String(item.val).padStart(2, '0')}
                  </p>
                  <p className="mt-1 text-[10px] font-bold text-white/50">
                    {item.label}
                  </p>
                </div>
              ))}
            </div>
            {formattedReturnTime && (
              <p className="text-[11px] font-semibold text-white/55">
                موعد العودة المتوقع: <span className="text-white/85">{formattedReturnTime}</span>
              </p>
            )}
          </div>
        )}

        <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
          {config.whatsappLocal && (
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-7 py-2.5 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/45 text-[#4ADE80] font-bold text-sm transition-colors"
            >
              <WhatsAppIcon className="w-5 h-5 shrink-0" />
              <span>تواصل معنا على واتساب</span>
            </a>
          )}
        </div>

        {config.domain && (
          <p dir="ltr" className="text-[11px] text-white/35 pt-2">
            {config.domain}
          </p>
        )}

        <p dir="ltr" className="text-[11px] font-semibold text-white/40 tracking-wide pt-1">
          Powered by{' '}
          <span className="text-[#FF8A3D] font-extrabold">
            ASAS Software Solutions
          </span>
        </p>
      </div>
    </div>
  );
}
