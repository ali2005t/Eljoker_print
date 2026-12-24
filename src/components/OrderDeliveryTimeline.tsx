import {
  Check,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Home,
  Printer,
  Truck,
  XCircle,
} from 'lucide-react';
import type { OrderStatus } from '../types/store';

interface DeliveryStage {
  key: Exclude<OrderStatus, 'cancelled'>;
  label: string;
  shortDesc: string;
  bubbleText: string;
  headline: string;
  helperText: string;
  progressPercent: number;
  icon: typeof Clock;
}

const DELIVERY_STAGES: DeliveryStage[] = [
  {
    key: 'new',
    label: 'طلب جديد',
    shortDesc: 'استلمنا طلبك بنجاح',
    bubbleText: 'وصل طلبك!',
    headline: 'طلبك وصلنا وهنبدأ فيه حالًا',
    helperText: 'تم تسجيل الطلب في النظام وجاهز للمراجعة من فريق العمل.',
    progressPercent: 12,
    icon: Clock,
  },
  {
    key: 'reviewing',
    label: 'قيد المراجعة',
    shortDesc: 'بنراجع البيانات والتصميم',
    bubbleText: 'بنراجع الطلب',
    headline: 'فريقنا بيراجع تفاصيل طلبك الآن',
    helperText: 'بنتأكد من المقاسات والألوان وتفاصيل الدفع قبل بدء التنفيذ.',
    progressPercent: 34,
    icon: ClipboardCheck,
  },
  {
    key: 'in_production',
    label: 'جاري التنفيذ',
    shortDesc: 'بيتم الطباعة والتجهيز',
    bubbleText: 'بنجهّز بإتقان!',
    headline: 'طلبك دلوقتي في مرحلة الطباعة والتجهيز',
    helperText: 'بننفّذ طلبك بأعلى جودة وبعدها هيتم التغليف بعناية للشحن.',
    progressPercent: 58,
    icon: Printer,
  },
  {
    key: 'shipped',
    label: 'تم الشحن',
    shortDesc: 'المندوب في طريقه إليك',
    bubbleText: 'في الطريق ليك!',
    headline: 'المندوب استلم الطلب وفي طريقه لعنوانك',
    helperText: 'خلّي موبايلك قريب منك، المندوب هيتواصل معاك قبل الوصول.',
    progressPercent: 80,
    icon: Truck,
  },
  {
    key: 'completed',
    label: 'تم التسليم',
    shortDesc: 'وصل بالسلامة',
    bubbleText: 'ألف مبروك وصل!',
    headline: 'تم تسليم طلبك بنجاح — شكرًا لثقتك!',
    helperText: 'نتمنى يعجبك الشغل، ونورّتنا دايمًا في طلباتك الجاية.',
    progressPercent: 100,
    icon: CheckCircle2,
  },
];

// Position along the RTL horizontal track (distance from RIGHT edge in %)
const STAGE_RIGHT_POSITIONS = [10, 30, 50, 70, 90];

function CourierMascot({
  stage,
}: {
  stage: Exclude<OrderStatus, 'cancelled'>;
}) {
  const isCompleted = stage === 'completed';
  const isShipped = stage === 'shipped';
  const isReviewing = stage === 'reviewing';
  const isProduction = stage === 'in_production';
  const isNew = stage === 'new';

  if (isShipped) {
    // Riding an orange delivery scooter moving left (toward delivery pin)
    return (
      <svg
        viewBox="0 0 118 82"
        className="w-[96px] h-[66px] sm:w-[112px] sm:h-[78px] drop-shadow-[0_10px_18px_rgba(255,106,19,0.45)] overflow-visible"
        aria-hidden="true"
      >
        {/* Speed lines behind scooter (right side) */}
        <g className="ot-speed-line-1">
          <line x1="88" y1="36" x2="108" y2="36" stroke="#FF8A3D" strokeWidth="2.4" strokeLinecap="round" />
        </g>
        <g className="ot-speed-line-2">
          <line x1="92" y1="48" x2="112" y2="48" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" strokeOpacity="0.65" />
        </g>

        {/* Exhaust puffs */}
        <circle cx="90" cy="60" r="4.5" fill="#94A3B8" className="ot-puff-1" />
        <circle cx="92" cy="56" r="3.5" fill="#CBD5E1" className="ot-puff-2" />

        <g className="ot-scooter-bounce">
          {/* Parcel box strapped on back rack */}
          <rect x="66" y="31" width="22" height="19" rx="3" fill="#D99B52" stroke="#8F5E24" strokeWidth="1.6" />
          <line x1="77" y1="31" x2="77" y2="50" stroke="#FFE1B3" strokeWidth="2.4" />
          <line x1="66" y1="40" x2="88" y2="40" stroke="#A66D28" strokeWidth="1.3" />
          {/* Tiny orange brand tape */}
          <rect x="74" y="31" width="6" height="5" fill="#FF6A13" />

          {/* Scooter headlight beam (left) */}
          <polygon points="22,42 2,34 2,52" fill="#FDE047" opacity="0.2" />

          {/* Scooter body */}
          <path
            d="M28 58 L38 40 L48 40 L52 52 L72 52 L78 58 Z"
            fill="#FF6A13"
            stroke="#FFFFFF"
            strokeWidth="1.4"
            strokeLinejoin="round"
          />
          {/* Handlebar + Headlight */}
          <path d="M36 40 L31 32 L38 30" fill="none" stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
          <circle cx="29" cy="42" r="3.6" fill="#FEF08A" stroke="#CA8A04" strokeWidth="1.2" />

          {/* Seat */}
          <rect x="50" y="45" width="18" height="6" rx="3" fill="#1E293B" />

          {/* Deck / Chassis */}
          <path d="M24 62 Q52 52 80 62" fill="none" stroke="#18181B" strokeWidth="6" strokeLinecap="round" />

          {/* Wheels */}
          <g className="ot-wheel-spin">
            <circle cx="28" cy="64" r="10.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="2.4" />
            <circle cx="28" cy="64" r="4" fill="#FF6A13" />
            <line x1="28" y1="54" x2="28" y2="74" stroke="#94A3B8" strokeWidth="1.2" />
            <line x1="18" y1="64" x2="38" y2="64" stroke="#94A3B8" strokeWidth="1.2" />
          </g>
          <g className="ot-wheel-spin">
            <circle cx="76" cy="64" r="10.5" fill="#0F172A" stroke="#E2E8F0" strokeWidth="2.4" />
            <circle cx="76" cy="64" r="4" fill="#FF6A13" />
            <line x1="76" y1="54" x2="76" y2="74" stroke="#94A3B8" strokeWidth="1.2" />
            <line x1="66" y1="64" x2="86" y2="64" stroke="#94A3B8" strokeWidth="1.2" />
          </g>

          {/* Cute Courier Rider */}
          {/* Legs */}
          <path d="M55 46 L45 56" stroke="#1E3A8A" strokeWidth="6.5" strokeLinecap="round" />
          {/* Torso */}
          <rect x="49" y="25" width="16" height="22" rx="6" fill="#FF6A13" stroke="#7C2D12" strokeWidth="1.2" />
          {/* Reflective stripe */}
          <rect x="50" y="36" width="14" height="3" rx="1" fill="#FEF08A" />
          {/* Arm reaching to handlebar */}
          <path d="M50 32 L36 33" stroke="#FBBF98" strokeWidth="4.5" strokeLinecap="round" />
          {/* Head */}
          <circle cx="54" cy="18" r="10.5" fill="#FBD3B4" stroke="#C28E6E" strokeWidth="1.1" />
          {/* Face (facing left!) */}
          <g className="ot-eyes">
            <circle cx="49.5" cy="17.5" r="1.5" fill="#18181B" />
            <circle cx="54.2" cy="17.5" r="1.5" fill="#18181B" />
          </g>
          {/* Cheek + Smile */}
          <circle cx="48" cy="21" r="1.7" fill="#FB7185" opacity="0.5" />
          <path d="M47 22.5 Q50.5 25.5 53.5 22.5" fill="none" stroke="#18181B" strokeWidth="1.4" strokeLinecap="round" />
          {/* Courier Cap (facing left) */}
          <path d="M43.5 16 Q54 3 64.5 16 Z" fill="#FF6A13" stroke="#FFFFFF" strokeWidth="1.1" />
          <path d="M45 16 L37 17.5" stroke="#FF6A13" strokeWidth="3.6" strokeLinecap="round" />
          <circle cx="54" cy="11" r="1.8" fill="#FFFFFF" />
        </g>
      </svg>
    );
  }

  // Standing / Celebrating / Inspecting / Preparing Courier Character
  return (
    <svg
      viewBox="0 0 96 86"
      className={`w-[78px] h-[70px] sm:w-[92px] sm:h-[82px] drop-shadow-[0_10px_18px_rgba(0,0,0,0.5)] overflow-visible ${
        isCompleted ? 'ot-celebrate' : 'ot-char-bob'
      }`}
      aria-hidden="true"
    >
      {/* Celebration confetti when delivered */}
      {isCompleted && (
        <>
          <rect x="14" y="16" width="5" height="5" rx="1" fill="#10B981" className="ot-confetti-1" />
          <circle cx="78" cy="14" r="3.2" fill="#FF6A13" className="ot-confetti-2" />
          <polygon points="24,6 28,12 20,12" fill="#FACC15" className="ot-confetti-3" />
          <circle cx="12" cy="36" r="2.6" fill="#38BDF8" className="ot-confetti-2" />
          <rect x="80" y="34" width="5" height="5" rx="1" fill="#F472B6" className="ot-confetti-1" />
        </>
      )}

      {/* Production sparkles */}
      {isProduction && (
        <>
          <path d="M16 24 L18 29 L23 31 L18 33 L16 38 L14 33 L9 31 L14 29 Z" fill="#FACC15" className="ot-confetti-1" />
          <path d="M78 18 L79.5 21.5 L83 23 L79.5 24.5 L78 28 L76.5 24.5 L73 23 L76.5 21.5 Z" fill="#FF8A3D" className="ot-confetti-2" />
        </>
      )}

      {/* Tiny shadow beneath shoes */}
      <ellipse cx="48" cy="79" rx="18" ry="4" fill="#000000" opacity="0.4" />

      {/* Shoes */}
      <ellipse cx="41" cy="76" rx="6.5" ry="3.5" fill="#1E293B" />
      <ellipse cx="55" cy="76" rx="6.5" ry="3.5" fill="#1E293B" />

      {/* Legs */}
      <rect x="38" y="61" width="7" height="14" rx="3.2" fill="#1E3A8A" />
      <rect x="51" y="61" width="7" height="14" rx="3.2" fill="#1E3A8A" />

      {/* Torso (orange print-shop vest over dark shirt) */}
      <rect x="35" y="38" width="26" height="26" rx="8" fill={isCompleted ? '#10B981' : '#FF6A13'} stroke="#FFFFFF" strokeWidth="1.2" />
      {/* Vest stripe */}
      <rect x="36" y="51" width="24" height="3.2" fill="#FEF08A" opacity="0.95" />
      {/* Cute emblem dot on chest */}
      <circle cx="48" cy="45" r="2.6" fill="#FFFFFF" opacity="0.9" />

      {/* Arms by stage */}
      {isCompleted ? (
        <>
          <path d="M36 42 L22 28" stroke="#FBBF98" strokeWidth="5.2" strokeLinecap="round" />
          <path d="M60 42 L74 28" stroke="#FBBF98" strokeWidth="5.2" strokeLinecap="round" />
        </>
      ) : isNew ? (
        <>
          {/* Waving arm */}
          <g className="ot-wave-hand">
            <path d="M36 42 L20 30" stroke="#FBBF98" strokeWidth="5.2" strokeLinecap="round" />
            <circle cx="19" cy="29" r="3.4" fill="#FBD3B4" />
          </g>
          {/* Holding tiny receipt */}
          <path d="M60 45 L72 48" stroke="#FBBF98" strokeWidth="5" strokeLinecap="round" />
          <rect x="68" y="39" width="12" height="15" rx="2" fill="#FFFFFF" stroke="#94A3B8" strokeWidth="1" />
          <line x1="71" y1="44" x2="77" y2="44" stroke="#FF6A13" strokeWidth="1.5" strokeLinecap="round" />
          <line x1="71" y1="48" x2="77" y2="48" stroke="#94A3B8" strokeWidth="1.3" strokeLinecap="round" />
        </>
      ) : isReviewing ? (
        <>
          <path d="M60 44 L71 48" stroke="#FBBF98" strokeWidth="5" strokeLinecap="round" />
          {/* Clipboard */}
          <rect x="64" y="42" width="14" height="18" rx="2.5" fill="#F8FAFC" stroke="#475569" strokeWidth="1.2" />
          <rect x="67" y="40" width="8" height="3.5" rx="1" fill="#FF6A13" />
          <line x1="67" y1="49" x2="75" y2="49" stroke="#10B981" strokeWidth="1.6" strokeLinecap="round" />
          <line x1="67" y1="54" x2="74" y2="54" stroke="#94A3B8" strokeWidth="1.4" strokeLinecap="round" />
          {/* Scanning magnifying glass */}
          <g className="ot-magnify">
            <path d="M36 44 L24 41" stroke="#FBBF98" strokeWidth="5" strokeLinecap="round" />
            <circle cx="21" cy="36" r="6" fill="#BAE6FD" fillOpacity="0.45" stroke="#38BDF8" strokeWidth="2.2" />
            <line x1="25.5" y1="40.5" x2="29" y2="44" stroke="#7C2D12" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        </>
      ) : (
        <>
          {/* Holding a freshly printed parcel box in front */}
          <path d="M35 45 L28 52" stroke="#FBBF98" strokeWidth="4.8" strokeLinecap="round" />
          <path d="M61 45 L68 52" stroke="#FBBF98" strokeWidth="4.8" strokeLinecap="round" />
          <rect x="26" y="46" width="44" height="22" rx="3.5" fill="#D99B52" stroke="#7C4D17" strokeWidth="1.6" />
          <line x1="48" y1="46" x2="48" y2="68" stroke="#FFE1B3" strokeWidth="3.2" />
          <rect x="44" y="46" width="8" height="6" fill="#FF6A13" />
        </>
      )}

      {/* Head */}
      <circle cx="48" cy="24" r="14" fill="#FBD3B4" stroke="#C28E6E" strokeWidth="1.2" />

      {/* Eyes */}
      <g className="ot-eyes">
        <circle cx="43" cy="24" r="1.9" fill="#18181B" />
        <circle cx="53" cy="24" r="1.9" fill="#18181B" />
        <circle cx="42.4" cy="23.3" r="0.6" fill="#FFFFFF" />
        <circle cx="52.4" cy="23.3" r="0.6" fill="#FFFFFF" />
      </g>

      {/* Cute cheeks & big smile */}
      <circle cx="39" cy="27.5" r="2.2" fill="#FB7185" opacity="0.45" />
      <circle cx="57" cy="27.5" r="2.2" fill="#FB7185" opacity="0.45" />
      <path
        d={isCompleted ? 'M42 29 Q48 35.5 54 29' : 'M43 29.5 Q48 33.5 53 29.5'}
        fill="none"
        stroke="#18181B"
        strokeWidth="1.8"
        strokeLinecap="round"
      />

      {/* Cap */}
      <path
        d="M34 19 Q48 4 62 19 Z"
        fill={isCompleted ? '#10B981' : '#FF6A13'}
        stroke="#FFFFFF"
        strokeWidth="1.2"
      />
      <path
        d="M34 19 L28 21"
        stroke={isCompleted ? '#10B981' : '#FF6A13'}
        strokeWidth="4.2"
        strokeLinecap="round"
      />
      <circle cx="48" cy="13.5" r="2.2" fill="#FFFFFF" />
      {/* Tiny safety goggles on cap during production */}
      {isProduction && (
        <>
          <rect x="37.5" y="13" width="9" height="6" rx="2.5" fill="#0EA5E9" stroke="#E2E8F0" strokeWidth="1.3" />
          <rect x="49.5" y="13" width="9" height="6" rx="2.5" fill="#0EA5E9" stroke="#E2E8F0" strokeWidth="1.3" />
          <line x1="46.5" y1="16" x2="49.5" y2="16" stroke="#E2E8F0" strokeWidth="1.4" />
        </>
      )}
    </svg>
  );
}

interface OrderDeliveryTimelineProps {
  status: OrderStatus;
}

export function OrderDeliveryTimeline({ status }: OrderDeliveryTimelineProps) {
  if (status === 'cancelled') {
    return (
      <div className="p-5 rounded-2xl bg-rose-500/10 border border-rose-500/35 flex flex-col sm:flex-row items-center gap-4 text-center sm:text-right">
        <div className="w-12 h-12 rounded-2xl bg-rose-500/20 border border-rose-500/40 flex items-center justify-center shrink-0">
          <XCircle className="w-6 h-6 text-rose-300" />
        </div>
        <div>
          <p className="text-sm sm:text-base font-extrabold text-rose-200">
            تم إلغاء هذا الطلب
          </p>
          <p className="mt-0.5 text-xs sm:text-sm text-rose-200/75">
            لو عندك أي استفسار أو حابب تعيد الطلب من جديد، تواصل معانا مباشرة على واتساب.
          </p>
        </div>
      </div>
    );
  }

  const activeIdx = Math.max(
    0,
    DELIVERY_STAGES.findIndex((s) => s.key === status)
  );
  const currentStage = DELIVERY_STAGES[activeIdx];
  const courierRightPercent = STAGE_RIGHT_POSITIONS[activeIdx];
  const progressFillPercent =
    activeIdx === 0
      ? 10
      : activeIdx === DELIVERY_STAGES.length - 1
        ? 100
        : STAGE_RIGHT_POSITIONS[activeIdx];

  const isCompleted = status === 'completed';

  return (
    <div className="rounded-2xl bg-[#0B0B0D] border border-white/[0.08] overflow-hidden">
      {/* Live stage headline bar */}
      <div
        className={`px-4 sm:px-6 py-3.5 border-b border-white/[0.07] flex flex-wrap items-center justify-between gap-3 ${
          isCompleted
            ? 'bg-emerald-500/10'
            : 'bg-gradient-to-l from-[#FF6A13]/14 via-[#FF6A13]/[0.04] to-transparent'
        }`}
      >
        <div className="flex items-start gap-2.5">
          <span className="relative mt-1.5 flex h-2.5 w-2.5 shrink-0">
            {!isCompleted && (
              <span className="ot-beacon-ring absolute inline-flex h-full w-full rounded-full bg-[#FF6A13]" />
            )}
            <span
              className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                isCompleted ? 'bg-emerald-400' : 'bg-[#FF6A13]'
              }`}
            />
          </span>
          <div>
            <p className="text-sm sm:text-base font-extrabold text-white leading-snug">
              {currentStage.headline}
            </p>
            <p className="text-xs text-white/60 mt-0.5 leading-relaxed">
              {currentStage.helperText}
            </p>
          </div>
        </div>

        <span
          className={`px-3 py-1 rounded-lg border text-xs font-extrabold tabular-nums shrink-0 ${
            isCompleted
              ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
              : 'bg-[#FF6A13]/15 border-[#FF6A13]/45 text-[#FF8A3D]'
          }`}
        >
          التقدّم {currentStage.progressPercent}%
        </span>
      </div>

      {/* DESKTOP / TABLET: Animated Horizontal RTL Delivery Road */}
      <div className="hidden sm:block px-5 pt-[136px] pb-7 relative overflow-hidden">
        {/* Soft horizon glow */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute -top-10 left-1/2 -translate-x-1/2 w-[480px] h-36 rounded-full blur-[70px] ${
            isCompleted ? 'bg-emerald-500/15' : 'bg-[#FF6A13]/12'
          }`}
        />

        {/* Road lane container */}
        <div className="relative">
          {/* Moving Cartoon Courier Positioned Above Current Stage */}
          <div
            className="absolute -top-[86px] z-20 transition-all duration-700 ease-out pointer-events-none"
            style={{
              right: `${courierRightPercent}%`,
              transform: 'translateX(50%)',
            }}
          >
            {/* Comic Speech Bubble */}
            <div
              className={`ot-bubble absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap px-2.5 py-1 rounded-lg text-[11px] font-extrabold shadow-lg border ${
                isCompleted
                  ? 'bg-emerald-500 text-[#041D13] border-emerald-300'
                  : 'bg-[#FF6A13] text-white border-[#FFAA70]'
              }`}
            >
              {currentStage.bubbleText}
            </div>
            <CourierMascot stage={currentStage.key} />
          </div>

          {/* Destination home icon at the far left end while en route */}
          {!isCompleted && (
            <div
              aria-hidden="true"
              className="absolute left-1 -top-9 w-7 h-7 rounded-lg flex items-center justify-center border bg-white/[0.04] border-white/10 text-white/40"
            >
              <Home className="w-3.5 h-3.5" />
            </div>
          )}

          {/* Road track bar */}
          <div className="relative h-5 rounded-full bg-[#19191E] border border-white/10 overflow-hidden shadow-inner">
            {/* Dashed road markings */}
            <div
              aria-hidden="true"
              className={`absolute inset-x-0 top-1/2 -translate-y-1/2 h-[2px] ${
                isCompleted ? 'opacity-20' : 'ot-road-dash'
              }`}
            />
            {/* Progress fill from RIGHT to LEFT */}
            <div
              className={`absolute inset-y-0 right-0 rounded-full transition-all duration-700 ease-out ${
                isCompleted
                  ? 'bg-gradient-to-l from-emerald-600 via-emerald-500 to-emerald-400 shadow-[0_0_20px_rgba(16,185,129,0.55)]'
                  : 'bg-gradient-to-l from-emerald-500/90 via-[#FF6A13] to-[#FF9B54] shadow-[0_0_20px_rgba(255,106,19,0.55)]'
              }`}
              style={{ width: `${progressFillPercent}%` }}
            />
          </div>

          {/* 5 Milestone Station Nodes + Labels */}
          <div className="relative grid grid-cols-5 -mt-[26px] z-10">
            {DELIVERY_STAGES.map((stage, idx) => {
              const Icon = stage.icon;
              const isDone = idx < activeIdx || (isCompleted && idx === activeIdx);
              const isCurrent = idx === activeIdx && !isCompleted;

              return (
                <div
                  key={stage.key}
                  className="flex flex-col items-center text-center px-1.5"
                >
                  {/* Pin Circle */}
                  <div className="relative flex items-center justify-center w-8 h-8">
                    {isCurrent && (
                      <span
                        aria-hidden="true"
                        className="ot-beacon-ring absolute inset-0 rounded-full bg-[#FF6A13]"
                      />
                    )}
                    <div
                      className={`relative w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all duration-300 ${
                        isCurrent
                          ? 'bg-[#FF6A13] border-white text-white scale-110 shadow-[0_0_16px_rgba(255,106,19,0.8)]'
                          : isDone
                            ? 'bg-emerald-500 border-[#0B0B0D] text-[#051F14]'
                            : 'bg-[#141417] border-white/20 text-white/35'
                      }`}
                    >
                      {isDone ? (
                        <Check className="w-4 h-4 stroke-[3]" />
                      ) : (
                        <Icon className="w-3.5 h-3.5" />
                      )}
                    </div>
                  </div>

                  {/* Label + desc */}
                  <p
                    className={`mt-3 text-xs sm:text-[13px] font-extrabold transition-colors ${
                      isCurrent
                        ? 'text-[#FF8A3D]'
                        : isDone
                          ? 'text-emerald-300'
                          : 'text-white/45'
                    }`}
                  >
                    {stage.label}
                  </p>
                  <p
                    className={`mt-0.5 text-[11px] leading-snug ${
                      isCurrent
                        ? 'text-white/80'
                        : isDone
                          ? 'text-white/55'
                          : 'text-white/30'
                    }`}
                  >
                    {stage.shortDesc}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* MOBILE: Animated Stage Showcase + Vertical Timeline */}
      <div className="sm:hidden p-4 space-y-5">
        {/* Highlighted Courier Card */}
        <div className="relative pt-7 pb-3 px-4 rounded-2xl bg-[#141417] border border-white/10 flex flex-col items-center text-center overflow-hidden">
          <div
            aria-hidden="true"
            className={`pointer-events-none absolute inset-x-0 top-0 h-24 blur-2xl ${
              isCompleted ? 'bg-emerald-500/15' : 'bg-[#FF6A13]/15'
            }`}
          />
          <div
            className={`relative z-10 mb-1 px-3 py-1 rounded-lg text-[11px] font-extrabold border ${
              isCompleted
                ? 'bg-emerald-500 text-[#041D13] border-emerald-300'
                : 'bg-[#FF6A13] text-white border-[#FFAA70]'
            }`}
          >
            {currentStage.bubbleText}
          </div>
          <div className="relative z-10">
            <CourierMascot stage={currentStage.key} />
          </div>
          {/* Mini road bar under mobile courier */}
          <div className="mt-2 w-full h-2.5 rounded-full bg-[#0B0B0D] border border-white/10 overflow-hidden relative">
            <div
              className={`absolute inset-y-0 right-0 rounded-full transition-all duration-700 ${
                isCompleted
                  ? 'bg-emerald-500'
                  : 'bg-gradient-to-l from-emerald-500 to-[#FF6A13]'
              }`}
              style={{ width: `${currentStage.progressPercent}%` }}
            />
          </div>
        </div>

        {/* Vertical Steps */}
        <div className="relative pr-5 space-y-3">
          <div
            aria-hidden="true"
            className="absolute right-[13px] top-2 bottom-2 w-0.5 bg-white/10"
          />
          {DELIVERY_STAGES.map((stage, idx) => {
            const Icon = stage.icon;
            const isDone = idx < activeIdx || (isCompleted && idx === activeIdx);
            const isCurrent = idx === activeIdx && !isCompleted;

            return (
              <div
                key={stage.key}
                className="relative flex items-start gap-3"
              >
                <div
                  className={`absolute -right-[20px] top-0.5 w-7 h-7 rounded-full border-2 flex items-center justify-center ${
                    isCurrent
                      ? 'bg-[#FF6A13] border-white text-white shadow-[0_0_12px_rgba(255,106,19,0.75)]'
                      : isDone
                        ? 'bg-emerald-500 border-[#0B0B0D] text-[#051F14]'
                        : 'bg-[#141417] border-white/20 text-white/35'
                  }`}
                >
                  {isDone ? (
                    <Check className="w-3.5 h-3.5 stroke-[3]" />
                  ) : (
                    <Icon className="w-3.5 h-3.5" />
                  )}
                </div>
                <div
                  className={`flex-1 rounded-xl px-3.5 py-2.5 border ${
                    isCurrent
                      ? 'bg-[#FF6A13]/12 border-[#FF6A13]/45'
                      : isDone
                        ? 'bg-emerald-500/[0.06] border-emerald-500/25'
                        : 'bg-[#141417]/60 border-white/[0.06]'
                  }`}
                >
                  <p
                    className={`text-sm font-extrabold ${
                      isCurrent
                        ? 'text-[#FF8A3D]'
                        : isDone
                          ? 'text-emerald-300'
                          : 'text-white/45'
                    }`}
                  >
                    {stage.label}
                  </p>
                  <p className="text-xs text-white/55 mt-0.5">
                    {stage.shortDesc}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
