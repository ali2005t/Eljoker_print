import { useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import { ShieldAlert, Terminal } from 'lucide-react';
import { AuthLoginForm } from './AuthLoginForm';
import { BrandLogo } from './BrandLogo';

export type LoginScreenVariant = 'developer' | 'admin';

interface DeveloperLoginScreenProps {
  user: User | null;
  isDeveloper: boolean;
  authLoading: boolean;
  authError: string;
  authSuccess: string;
  brandName?: string;
  variant?: LoginScreenVariant;
  onEmailSubmit: (email: string, password: string) => Promise<void>;
  onGoogleClick: () => Promise<void>;
  onResetPassword: (email: string) => Promise<boolean>;
  onResendVerification: () => Promise<boolean>;
  onRefreshVerification: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onBackHome: () => void;
}

function WelcomeCartoon({
  variant = 'developer',
  busy = false,
  hasError = false,
}: {
  variant?: LoginScreenVariant;
  busy?: boolean;
  hasError?: boolean;
}) {
  const isAdmin = variant === 'admin';
  const [poked, setPoked] = useState(false);
  const [pokeSeq, setPokeSeq] = useState(0);
  const pokeTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pokeTimerRef.current !== null) {
        window.clearTimeout(pokeTimerRef.current);
      }
    };
  }, []);

  const handlePoke = () => {
    if (!isAdmin) return;
    if (pokeTimerRef.current !== null) {
      window.clearTimeout(pokeTimerRef.current);
    }
    setPoked(true);
    setPokeSeq((prev) => prev + 1);
    pokeTimerRef.current = window.setTimeout(() => {
      setPoked(false);
      pokeTimerRef.current = null;
    }, 2950);
  };

  const isPoked = isAdmin && poked;
  const accentColor = isPoked ? '#EF4444' : hasError ? '#FB7185' : '#FF6A13';

  return (
    <div
      className={`relative mx-auto w-full max-w-[390px] select-none ${
        isAdmin ? 'cursor-pointer transition-transform active:scale-[0.98]' : ''
      }`}
      onClick={isAdmin ? handlePoke : undefined}
      onKeyDown={
        isAdmin
          ? (e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                handlePoke();
              }
            }
          : undefined
      }
      role={isAdmin ? 'button' : undefined}
      tabIndex={isAdmin ? 0 : undefined}
      aria-label={isAdmin ? 'شخصية محمد بيه — اضغط للتفاعل' : undefined}
      aria-hidden={!isAdmin ? true : undefined}
    >
      <svg
        key={isPoked ? `poked-${pokeSeq}` : 'idle'}
        viewBox="0 0 400 285"
        className={`w-full h-auto drop-shadow-[0_20px_42px_rgba(255,106,19,0.20)] ${
          isPoked ? 'mb-poked-stage' : ''
        }`}
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <radialGradient id={`floorGlow-${variant}`} cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.34" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0" />
          </radialGradient>
          <linearGradient id={`hoodieGrad-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FF8336" />
            <stop offset="100%" stopColor="#C94B06" />
          </linearGradient>
          <linearGradient id={`deskGrad-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#262833" />
            <stop offset="100%" stopColor="#14161D" />
          </linearGradient>
          <linearGradient id={`laptopLid-${variant}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#2B2F3D" />
            <stop offset="100%" stopColor="#171923" />
          </linearGradient>
          <linearGradient id={`screenGlow-${variant}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={accentColor} stopOpacity="0.38" />
            <stop offset="100%" stopColor={accentColor} stopOpacity="0.06" />
          </linearGradient>
        </defs>

        {/* Soft ambient floor glow */}
        <ellipse cx="200" cy="248" rx="165" ry="20" fill={`url(#floorGlow-${variant})`} />
        <ellipse cx="200" cy="246" rx="132" ry="8" fill="#000000" fillOpacity="0.52" />

        {/* Subtle glowing halo behind character */}
        <circle
          cx="200"
          cy="142"
          r="92"
          fill="none"
          stroke={accentColor}
          strokeOpacity="0.16"
          strokeWidth="1.5"
          strokeDasharray="6 8"
          className="dev-hi-orbit"
        />

        {/* Floating decorative chips tailored to role */}
        {isAdmin ? (
          <>
            {/* Order receipt check chip */}
            <g className="dev-hi-float-a">
              <rect
                x="48"
                y="88"
                width="44"
                height="32"
                rx="10"
                fill="#171922"
                stroke="#FF6A13"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
              <rect x="57" y="96" width="16" height="3" rx="1.5" fill="#FDBA74" />
              <rect x="57" y="102" width="11" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.45" />
              <rect x="57" y="108" width="18" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.35" />
              <circle cx="81" cy="109" r="5" fill="#22C55E" fillOpacity="0.9" />
              <path
                d="M78.5 109 L80.3 111 L83.8 107.2"
                fill="none"
                stroke="#FFFFFF"
                strokeWidth="1.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </g>

            {/* Sales bars chip */}
            <g className="dev-hi-float-b">
              <rect
                x="306"
                y="106"
                width="42"
                height="30"
                rx="9"
                fill="#171922"
                stroke="#FDBA74"
                strokeOpacity="0.42"
                strokeWidth="1.5"
              />
              <rect x="315" y="121" width="5" height="9" rx="2" fill="#FF8A3D" />
              <rect x="324" y="116" width="5" height="14" rx="2" fill="#FBBF24" />
              <rect x="333" y="112" width="5" height="18" rx="2" fill="#34D399" />
            </g>
          </>
        ) : (
          <>
            <g className="dev-hi-float-a">
              <rect
                x="48"
                y="88"
                width="46"
                height="30"
                rx="10"
                fill="#171922"
                stroke="#FF6A13"
                strokeOpacity="0.45"
                strokeWidth="1.5"
              />
              <text
                x="71"
                y="108"
                textAnchor="middle"
                fill="#FF9A56"
                fontSize="14"
                fontWeight="800"
                fontFamily="ui-monospace, monospace"
              >
                &lt;/&gt;
              </text>
            </g>

            <g className="dev-hi-float-b">
              <rect
                x="306"
                y="106"
                width="42"
                height="28"
                rx="9"
                fill="#171922"
                stroke="#FDBA74"
                strokeOpacity="0.4"
                strokeWidth="1.5"
              />
              <text
                x="327"
                y="125"
                textAnchor="middle"
                fill="#FDE68A"
                fontSize="14"
                fontWeight="800"
                fontFamily="ui-monospace, monospace"
              >
                {'{ }'}
              </text>
            </g>
          </>
        )}

        {/* Small floating diamonds / sparks */}
        <path
          d="M96 64 L100 56 L104 64 L100 72 Z"
          fill="#FDE047"
          fillOpacity="0.85"
          className="dev-hi-spark-a"
        />
        <path
          d="M312 68 L315 62 L318 68 L315 74 Z"
          fill="#FF8A3D"
          fillOpacity="0.9"
          className="dev-hi-spark-b"
        />
        <circle
          cx="78"
          cy="154"
          r="3.5"
          fill="#38BDF8"
          fillOpacity="0.7"
          className="dev-hi-spark-b"
        />
        <circle
          cx="342"
          cy="168"
          r="3"
          fill="#FF6A13"
          fillOpacity="0.8"
          className="dev-hi-spark-a"
        />

        {/* Comic speech bubble */}
        {isPoked ? (
          <g className="mb-bubble-alert">
            <rect
              x="192"
              y="16"
              width="196"
              height="44"
              rx="18"
              fill="#DC2626"
              stroke="#FEF2F2"
              strokeWidth="2.2"
            />
            <path
              d="M238 59 L226 74 L250 59 Z"
              fill="#DC2626"
              stroke="#FEF2F2"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M235 55 L254 55 L248 63 L234 61 Z" fill="#DC2626" />
            <text
              x="290"
              y="44"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="15"
              fontWeight="800"
              fontFamily="Cairo, sans-serif"
            >
              إيدك من على محمد بيه!
            </text>
          </g>
        ) : (
          <g className="dev-hi-bubble">
            <rect
              x="232"
              y="24"
              width="108"
              height="40"
              rx="16"
              fill="#FF6A13"
              stroke="#FFF7ED"
              strokeWidth="2"
            />
            <path
              d="M254 63 L244 76 L266 63 Z"
              fill="#FF6A13"
              stroke="#FFF7ED"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <path d="M252 60 L269 60 L264 66 L251 64 Z" fill="#FF6A13" />
            <text
              x="286"
              y="49"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="16"
              fontWeight="800"
              fontFamily="Cairo, sans-serif"
            >
              {isAdmin ? 'منوّر!' : 'يا هلا!'}
            </text>
          </g>
        )}

        {/* Character group (behind desk) */}
        {isAdmin ? (
          <g className={isPoked ? '' : 'dev-hi-char'}>
            {/* Right Arm: either friendly waving OR pulling out comic toy pop-blaster! */}
            {isPoked ? (
              <g className="mb-blaster-arm">
                {/* Tailored navy arm extended out aiming right */}
                <path
                  d="M236 164 L286 154"
                  fill="none"
                  stroke="#111C30"
                  strokeWidth="17"
                  strokeLinecap="round"
                />
                <rect
                  x="278"
                  y="145"
                  width="8"
                  height="18"
                  rx="2.5"
                  transform="rotate(-10 282 154)"
                  fill="#F8FAFC"
                  stroke="#CBD5E1"
                  strokeWidth="1"
                />
                {/* Silver watch glinting */}
                <rect
                  x="274"
                  y="146"
                  width="5"
                  height="16"
                  rx="2"
                  transform="rotate(-10 276 154)"
                  fill="#94A3B8"
                />
                {/* Hand gripping cartoon toy blaster handle */}
                <circle cx="290" cy="153" r="8" fill="#EBC29F" stroke="#C9966E" strokeWidth="1.4" />
                {/* Playful Oversized Comic Toy Pop-Blaster (Nerf/Cartoon Style) */}
                <g transform="translate(288, 128) rotate(-8)">
                  {/* Handle */}
                  <rect x="0" y="18" width="11" height="22" rx="4" transform="rotate(14 5 26)" fill="#0F172A" stroke="#475569" strokeWidth="1.5" />
                  {/* Main colorful cartoon body */}
                  <rect x="-4" y="4" width="44" height="19" rx="7" fill="#FF6A13" stroke="#FFF7ED" strokeWidth="1.8" />
                  {/* Top comic sight rail */}
                  <rect x="6" y="-1" width="22" height="6" rx="3" fill="#FBBF24" stroke="#78350F" strokeWidth="1.2" />
                  {/* Yellow barrel ring + wide cartoon nozzle */}
                  <rect x="34" y="2" width="12" height="23" rx="5" fill="#FDE047" stroke="#EF4444" strokeWidth="2" />
                  {/* Side accent stripes */}
                  <rect x="10" y="10" width="14" height="5" rx="2.5" fill="#1E293B" />
                  <circle cx="29" cy="13" r="3" fill="#FEF08A" />
                </g>
                {/* Comic Starburst Flash at muzzle */}
                <g className="mb-pop-burst">
                  <path
                    d="M342 126 L348 110 L355 124 L372 117 L361 131 L375 141 L357 141 L356 157 L347 143 L331 149 L341 136 L328 126 Z"
                    fill="#FDE047"
                    stroke="#EF4444"
                    strokeWidth="2"
                  />
                </g>
                {/* Flying Cartoon Foam Suction Dart */}
                <g className="mb-dart-fly">
                  <rect x="342" y="131" width="22" height="7" rx="3.5" fill="#38BDF8" stroke="#FFFFFF" strokeWidth="1.2" />
                  <rect x="360" y="129.5" width="7" height="10" rx="3" fill="#FF6A13" />
                </g>
                {/* Comic "بُوم!" Burst Text */}
                <g className="mb-bang-pop">
                  <rect
                    x="326"
                    y="82"
                    width="64"
                    height="30"
                    rx="15"
                    fill="#EF4444"
                    stroke="#FEF08A"
                    strokeWidth="2.2"
                  />
                  <text
                    x="358"
                    y="102"
                    textAnchor="middle"
                    fill="#FFFFFF"
                    fontSize="14"
                    fontWeight="800"
                    fontFamily="Cairo, sans-serif"
                  >
                    بُوم!
                  </text>
                </g>
              </g>
            ) : (
              <g className="dev-hi-wave">
                <path
                  d="M236 164 C264 156, 278 134, 282 108"
                  fill="none"
                  stroke="#111C30"
                  strokeWidth="17"
                  strokeLinecap="round"
                />
                {/* Subtle sleeve edge highlight */}
                <path
                  d="M238 161 C261 153, 273 135, 278 114"
                  fill="none"
                  stroke="#334B72"
                  strokeOpacity="0.45"
                  strokeWidth="3.5"
                  strokeLinecap="round"
                />
                {/* Crisp white shirt cuff */}
                <rect
                  x="271"
                  y="113"
                  width="20"
                  height="6.5"
                  rx="2.5"
                  transform="rotate(14 281 116)"
                  fill="#F8FAFC"
                  stroke="#CBD5E1"
                  strokeWidth="1"
                />
                {/* Silver Wristwatch band + dial + glint */}
                <rect
                  x="273"
                  y="107"
                  width="16"
                  height="5"
                  rx="2"
                  transform="rotate(14 281 109)"
                  fill="#94A3B8"
                  stroke="#475569"
                  strokeWidth="0.8"
                />
                <circle
                  cx="281"
                  cy="109"
                  r="4.5"
                  fill="#0F172A"
                  stroke="#E2E8F0"
                  strokeWidth="1.6"
                />
                <path
                  d="M286 102 L287.6 105.4 L291 107 L287.6 108.6 L286 112 L284.4 108.6 L281 107 L284.4 105.4 Z"
                  fill="#FFFFFF"
                  className="dev-hi-watch-glint"
                />
                {/* Friendly waving palm (tanned skin tone) */}
                <g transform="translate(284, 96) rotate(12)">
                  <rect
                    x="-9"
                    y="-10"
                    width="18"
                    height="19"
                    rx="8"
                    fill="#EBC29F"
                    stroke="#C9966E"
                    strokeWidth="1.4"
                  />
                  <rect x="-8" y="-18" width="4.2" height="10" rx="2.1" fill="#EBC29F" stroke="#C9966E" strokeWidth="1" />
                  <rect x="-2.2" y="-21" width="4.4" height="13" rx="2.2" fill="#EBC29F" stroke="#C9966E" strokeWidth="1" />
                  <rect x="3.8" y="-18" width="4.2" height="10" rx="2.1" fill="#EBC29F" stroke="#C9966E" strokeWidth="1" />
                  <rect x="-15" y="-4" width="9" height="4.5" rx="2.2" transform="rotate(-24 -10 -2)" fill="#EBC29F" stroke="#C9966E" strokeWidth="1" />
                </g>
              </g>
            )}

            {/* Left Arm resting on desk / toward laptop */}
            <path
              d="M164 166 C136 176, 134 198, 154 206"
              fill="none"
              stroke="#111C30"
              strokeWidth="17"
              strokeLinecap="round"
            />
            {/* White cuff edge */}
            <rect
              x="146"
              y="198"
              width="12"
              height="6"
              rx="2.5"
              transform="rotate(24 152 201)"
              fill="#F8FAFC"
            />
            <circle cx="156" cy="206" r="8.5" fill="#EBC29F" stroke="#C9966E" strokeWidth="1.4" />

            {/* Tailored Dark Navy Suit Jacket Torso */}
            <path
              d="M153 166 C153 151, 168 144, 184 143 L216 143 C232 144, 247 151, 247 166 L248 220 L152 220 Z"
              fill="#111C30"
              stroke="#2A3E63"
              strokeWidth="1.8"
            />
            {/* Crisp White Open-Collar Shirt (center V) */}
            <polygon
              points="183,143 217,143 200,206"
              fill="#F8FAFC"
              stroke="#E2E8F0"
              strokeWidth="1"
            />
            {/* Open shirt neckline showing skin V */}
            <polygon points="191,142 209,142 200,164" fill="#EBC29F" />
            {/* Left & Right white shirt collar flaps */}
            <path d="M189 142 L180 156 L195 162 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" strokeLinejoin="round" />
            <path d="M211 142 L220 156 L205 162 Z" fill="#FFFFFF" stroke="#CBD5E1" strokeWidth="1" strokeLinejoin="round" />
            {/* Shirt placket button */}
            <circle cx="200" cy="176" r="1.4" fill="#94A3B8" />
            <circle cx="200" cy="188" r="1.4" fill="#94A3B8" />

            {/* Sharp Suit Jacket Lapels */}
            <path
              d="M183 143 L167 161 L179 169 L200 206 L186 154 Z"
              fill="#0B1322"
              stroke="#334B72"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            <path
              d="M217 143 L233 161 L221 169 L200 206 L214 154 Z"
              fill="#0B1322"
              stroke="#334B72"
              strokeWidth="1.3"
              strokeLinejoin="round"
            />
            {/* Subtle Orange Pocket Square matching Eljoker Print brand! */}
            <path
              d="M222 178 L227 171 L232 176 L236 172 L236 178 Z"
              fill="#FF6A13"
            />
            <line x1="220" y1="178" x2="238" y2="178" stroke="#334B72" strokeWidth="1.8" strokeLinecap="round" />

            {/* Neck with subtle jaw shadow */}
            <rect x="189" y="131" width="22" height="20" rx="8" fill="#DCAC84" />
            <ellipse cx="200" cy="138" rx="13" ry="5" fill="#C9966E" fillOpacity="0.45" />

            {/* Sculpted Face (slightly more defined oval jawline like the photo) */}
            <path
              d="M164 102 C164 72, 236 72, 236 102 C236 126, 220 142, 200 142 C180 142, 164 126, 164 102 Z"
              fill="#EBC29F"
              stroke="#C9966E"
              strokeWidth="1.8"
            />
            {/* Ears */}
            <ellipse cx="163" cy="108" rx="5.5" ry="7.5" fill="#EBC29F" stroke="#C9966E" strokeWidth="1.4" />
            <ellipse cx="237" cy="108" rx="5.5" ry="7.5" fill="#EBC29F" stroke="#C9966E" strokeWidth="1.4" />

            {/* Short faded sides + stylish wavy swept-up dark hair */}
            <path
              d="M163 102 L163 88 C163 72, 174 61, 192 59 C205 56, 222 59, 231 69 C237 76, 237 89, 237 102 L233 98 C231 85, 225 78, 214 76 C201 74, 184 74, 173 82 C168 86, 166 92, 163 102 Z"
              fill="#111827"
            />
            {/* Top volume waves */}
            <path
              d="M170 76 C173 61, 189 55, 202 60 C212 53, 226 58, 231 71 C222 65, 211 66, 202 69 C192 64, 179 67, 170 76 Z"
              fill="#1E293B"
            />
            {/* Subtle highlight sheen on hair curls */}
            <path
              d="M180 68 Q194 61 207 66"
              fill="none"
              stroke="#475569"
              strokeOpacity="0.65"
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <path
              d="M210 64 Q219 62 225 67"
              fill="none"
              stroke="#475569"
              strokeOpacity="0.55"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Eyebrows peeking above Clubmaster browline (furrow fiercely when poked!) */}
            {isPoked ? (
              <>
                <path d="M174 87 L193 94" fill="none" stroke="#111827" strokeWidth="3.2" strokeLinecap="round" />
                <path d="M226 87 L207 94" fill="none" stroke="#111827" strokeWidth="3.2" strokeLinecap="round" />
              </>
            ) : (
              <>
                <path d="M174 92 Q183 89 192 92" fill="none" stroke="#111827" strokeWidth="2.6" strokeLinecap="round" />
                <path d="M208 92 Q217 89 226 92" fill="none" stroke="#111827" strokeWidth="2.6" strokeLinecap="round" />
              </>
            )}

            {/* Iconic Dark Clubmaster / Browline Sunglasses */}
            <g>
              <clipPath id="mohamedLensClip">
                <path d="M172 98 L195 98 L193 111 C192 115, 175 115, 173 110 Z M205 98 L228 98 L227 110 C225 115, 208 115, 207 111 Z" />
              </clipPath>
              {/* Dark tinted lenses */}
              <path
                d="M172 98 L195 98 L193 111 C192 115, 175 115, 173 110 Z"
                fill="#0B0F19"
                stroke="#94A3B8"
                strokeWidth="1.2"
              />
              <path
                d="M205 98 L228 98 L227 110 C225 115, 208 115, 207 111 Z"
                fill="#0B0F19"
                stroke="#94A3B8"
                strokeWidth="1.2"
              />
              {/* Animated sleek sheen sweep across sunglasses */}
              <g clipPath="url(#mohamedLensClip)">
                <rect
                  x="170"
                  y="94"
                  width="9"
                  height="26"
                  fill="#FFFFFF"
                  className="dev-hi-lens-glint"
                />
                <rect
                  x="204"
                  y="94"
                  width="9"
                  height="26"
                  fill="#FFFFFF"
                  className="dev-hi-lens-glint"
                />
              </g>
              {/* Bold dark browline top frames */}
              <path
                d="M168 97 Q183 93 196 97 L196 101 Q183 98 169 101 Z"
                fill="#090D16"
              />
              <path
                d="M204 97 Q217 93 232 97 L231 101 Q217 98 204 101 Z"
                fill="#090D16"
              />
              {/* Gold/silver bridge + corner rivets */}
              <path d="M196 99 Q200 96 204 99" fill="none" stroke="#CBD5E1" strokeWidth="2.2" strokeLinecap="round" />
              <line x1="164" y1="103" x2="170" y2="99" stroke="#090D16" strokeWidth="2.4" strokeLinecap="round" />
              <line x1="230" y1="99" x2="236" y2="103" stroke="#090D16" strokeWidth="2.4" strokeLinecap="round" />
              <circle cx="171.5" cy="98.5" r="1" fill="#E2E8F0" />
              <circle cx="228.5" cy="98.5" r="1" fill="#E2E8F0" />
            </g>

            {/* Subtle nose */}
            <path
              d="M200 107 L198 117 Q200 119 203 117"
              fill="none"
              stroke="#C9966E"
              strokeWidth="1.8"
              strokeLinecap="round"
            />

            {/* Light trimmed mustache + sculpted chin goatee (matches photo!) */}
            <path
              d="M189 124 Q195 121 200 123.5 Q205 121 211 124"
              fill="none"
              stroke="#1F2937"
              strokeOpacity="0.88"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <path
              d="M190 135 Q200 142 210 135 Q206 138 200 138 Q194 138 190 135 Z"
              fill="#1F2937"
              fillOpacity="0.85"
            />
            {/* Soft jawline stubble contour */}
            <path
              d="M175 127 Q185 140 200 141 Q215 140 225 127"
              fill="none"
              stroke="#1F2937"
              strokeOpacity="0.22"
              strokeWidth="3.5"
              strokeLinecap="round"
            />

            {/* Relaxed confident smile OR cheeky fierce grin when poked */}
            {isPoked ? (
              <path
                d="M190 131 Q200 127 211 130"
                fill="none"
                stroke="#7C2D12"
                strokeWidth="2.4"
                strokeLinecap="round"
              />
            ) : (
              <path
                d="M191 128.5 Q200 134 209 128.5"
                fill="none"
                stroke="#7C2D12"
                strokeWidth="2.2"
                strokeLinecap="round"
              />
            )}
          </g>
        ) : (
          <g className="dev-hi-char">
            {/* Waving Right Hand */}
            <g className="dev-hi-wave">
              <path
                d="M236 164 C264 156, 278 134, 282 108"
                fill="none"
                stroke="#EA580C"
                strokeWidth="15"
                strokeLinecap="round"
              />
              <path
                d="M236 164 C264 156, 278 134, 282 108"
                fill="none"
                stroke="#FF8A3D"
                strokeOpacity="0.45"
                strokeWidth="4"
                strokeLinecap="round"
              />
              <g transform="translate(282, 102) rotate(12)">
                <rect
                  x="-9"
                  y="-11"
                  width="18"
                  height="20"
                  rx="8"
                  fill="#FDE6C4"
                  stroke="#E5B98A"
                  strokeWidth="1.6"
                />
                <rect x="-8" y="-19" width="4.2" height="10" rx="2.1" fill="#FDE6C4" stroke="#E5B98A" strokeWidth="1" />
                <rect x="-2.2" y="-22" width="4.4" height="13" rx="2.2" fill="#FDE6C4" stroke="#E5B98A" strokeWidth="1" />
                <rect x="3.8" y="-19" width="4.2" height="10" rx="2.1" fill="#FDE6C4" stroke="#E5B98A" strokeWidth="1" />
                <rect x="-15" y="-5" width="9" height="4.5" rx="2.2" transform="rotate(-24 -10 -3)" fill="#FDE6C4" stroke="#E5B98A" strokeWidth="1" />
              </g>
            </g>

            {/* Left Arm resting toward laptop */}
            <path
              d="M164 166 C138 176, 134 198, 154 206"
              fill="none"
              stroke="#EA580C"
              strokeWidth="15"
              strokeLinecap="round"
            />
            <circle cx="156" cy="206" r="8.5" fill="#FDE6C4" stroke="#E5B98A" strokeWidth="1.4" />

            {/* Hoodie Torso */}
            <rect
              x="160"
              y="146"
              width="80"
              height="72"
              rx="28"
              fill={`url(#hoodieGrad-${variant})`}
              stroke="#FFF7ED"
              strokeOpacity="0.22"
              strokeWidth="1.6"
            />
            <path
              d="M178 148 Q200 166 222 148"
              fill="#C94B06"
              stroke="#9A3412"
              strokeWidth="2"
              strokeLinecap="round"
            />
            <line x1="192" y1="162" x2="190" y2="184" stroke="#FFF7ED" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
            <line x1="208" y1="162" x2="210" y2="182" stroke="#FFF7ED" strokeOpacity="0.8" strokeWidth="2.5" strokeLinecap="round" />
            <circle cx="190" cy="185" r="2.2" fill="#FFF7ED" />
            <circle cx="210" cy="183" r="2.2" fill="#FFF7ED" />

            {/* Neck */}
            <rect x="190" y="132" width="20" height="20" rx="8" fill="#F4D3A8" />

            {/* Head */}
            <circle
              cx="200"
              cy="104"
              r="39"
              fill="#FDE6C4"
              stroke="#E5B98A"
              strokeWidth="2"
            />
            <circle cx="161" cy="106" r="7" fill="#FDE6C4" stroke="#E5B98A" strokeWidth="1.6" />
            <circle cx="239" cy="106" r="7" fill="#FDE6C4" stroke="#E5B98A" strokeWidth="1.6" />

            {/* Hair */}
            <path
              d="M161 98 C162 56, 238 56, 239 98 C224 81, 176 81, 161 98 Z"
              fill="#1E293B"
            />
            {/* Signature Orange Headband */}
            <path
              d="M162 93 Q200 81 238 93"
              fill="none"
              stroke="#FF6A13"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <path
              d="M174 87 Q200 80 226 87"
              fill="none"
              stroke="#FDBA74"
              strokeOpacity="0.55"
              strokeWidth="2"
              strokeLinecap="round"
            />

            {/* Friendly Raised Eyebrows */}
            <path d="M176 99 Q184 94 192 98" fill="none" stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round" />
            <path d="M208 98 Q216 94 224 99" fill="none" stroke="#1E293B" strokeWidth="3.2" strokeLinecap="round" />

            {/* Blinking Eyes */}
            <g className="dev-hi-eyes">
              <circle cx="184" cy="110" r="4.8" fill="#1E293B" />
              <circle cx="185.6" cy="108.4" r="1.6" fill="#FFFFFF" />
              <circle cx="216" cy="110" r="4.8" fill="#1E293B" />
              <circle cx="217.6" cy="108.4" r="1.6" fill="#FFFFFF" />
            </g>

            {/* Round Engineer Glasses */}
            <circle
              cx="184"
              cy="110"
              r="11.5"
              fill="#38BDF8"
              fillOpacity="0.10"
              stroke="#0F172A"
              strokeWidth="2.8"
            />
            <circle
              cx="216"
              cy="110"
              r="11.5"
              fill="#38BDF8"
              fillOpacity="0.10"
              stroke="#0F172A"
              strokeWidth="2.8"
            />
            <line x1="195.5" y1="110" x2="204.5" y2="110" stroke="#0F172A" strokeWidth="2.6" />
            <line x1="163" y1="106" x2="172.5" y2="108" stroke="#0F172A" strokeWidth="2.4" />
            <line x1="227.5" y1="108" x2="237" y2="106" stroke="#0F172A" strokeWidth="2.4" />
            <path d="M178 105 L182 103" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round" />
            <path d="M210 105 L214 103" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="1.6" strokeLinecap="round" />

            {/* Warm rosy cheeks */}
            <ellipse cx="172" cy="121" rx="5.5" ry="3" fill="#FB7185" fillOpacity="0.34" />
            <ellipse cx="228" cy="121" rx="5.5" ry="3" fill="#FB7185" fillOpacity="0.34" />

            {/* Big Warm Welcoming Smile */}
            <path
              d="M187 124 Q200 137 213 124"
              fill="#FFFFFF"
              fillOpacity="0.92"
              stroke="#7C2D12"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d="M190 126.5 Q200 131 210 126.5"
              fill="none"
              stroke="#FDBA74"
              strokeOpacity="0.65"
              strokeWidth="1.4"
            />
          </g>
        )}

        {/* Upward screen glow beam */}
        <polygon
          points="126,184 224,184 240,224 110,224"
          fill={`url(#screenGlow-${variant})`}
          className={busy ? 'dev-hi-screen-busy' : 'dev-hi-screen-glow'}
        />

        {/* Desk Surface */}
        <rect
          x="56"
          y="222"
          width="288"
          height="16"
          rx="8"
          fill={`url(#deskGrad-${variant})`}
          stroke="#FFFFFF"
          strokeOpacity="0.10"
          strokeWidth="1.5"
        />
        <rect x="74" y="238" width="252" height="6" rx="3" fill="#0B0C10" />

        {/* Sleek Laptop */}
        <g>
          <rect
            x="118"
            y="214"
            width="126"
            height="9"
            rx="4"
            fill="#374151"
            stroke="#6B7280"
            strokeOpacity="0.4"
            strokeWidth="1"
          />
          <rect
            x="130"
            y="168"
            width="102"
            height="50"
            rx="8"
            fill={`url(#laptopLid-${variant})`}
            stroke={accentColor}
            strokeOpacity="0.55"
            strokeWidth="1.8"
          />
          <rect x="138" y="172" width="86" height="3" rx="1.5" fill="#FFFFFF" fillOpacity="0.1" />
          <path
            d="M181 183 L189 193 L181 203 L173 193 Z"
            fill={accentColor}
            className={busy ? 'dev-hi-screen-busy' : 'dev-hi-screen-glow'}
          />
          <circle cx="181" cy="193" r="3" fill="#FFF7ED" />
        </g>

        {/* Warm Steaming Coffee Mug */}
        <g>
          <path
            d="M286 190 C282 183, 290 177, 286 168"
            fill="none"
            stroke="#E5E7EB"
            strokeOpacity="0.48"
            strokeWidth="2.4"
            strokeLinecap="round"
            className="dev-hi-steam-1"
          />
          <path
            d="M295 190 C299 182, 291 176, 295 167"
            fill="none"
            stroke="#E5E7EB"
            strokeOpacity="0.4"
            strokeWidth="2.2"
            strokeLinecap="round"
            className="dev-hi-steam-2"
          />
          <path
            d="M304 202 C313 202, 313 216, 304 216"
            fill="none"
            stroke="#FF8A3D"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <rect
            x="277"
            y="196"
            width="28"
            height="27"
            rx="6"
            fill="#1F2937"
            stroke="#FF6A13"
            strokeOpacity="0.65"
            strokeWidth="1.6"
          />
          <rect x="282" y="205" width="18" height="4" rx="2" fill="#FF6A13" fillOpacity="0.75" />
          <ellipse cx="291" cy="197" rx="12" ry="2.8" fill="#451A03" />
        </g>
      </svg>
    </div>
  );
}

export function DeveloperLoginScreen({
  user,
  isDeveloper,
  authLoading,
  authError,
  authSuccess,
  brandName,
  variant = 'developer',
  onEmailSubmit,
  onGoogleClick,
  onResetPassword,
  onResendVerification,
  onRefreshVerification,
  onSignOut,
  onBackHome,
}: DeveloperLoginScreenProps) {
  const isAdmin = variant === 'admin';

  return (
    <div className="min-h-screen bg-[#070709] text-white relative overflow-hidden flex items-center justify-center px-4 py-8 sm:py-12">
      {/* Ambient glows & subtle blueprint grid */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 right-1/4 w-[520px] h-[360px] rounded-full bg-[#FF6A13]/[0.11] blur-[140px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 left-1/4 w-[440px] h-[320px] rounded-full bg-amber-500/[0.06] blur-[130px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 intro-grid-bg opacity-[0.055]"
      />

      <div className="relative w-full max-w-5xl grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* Welcome Stage with Animated Cartoon Character */}
        <section className="lg:col-span-6 text-center lg:text-right space-y-4 dev-hi-stage">
          <div className="flex items-center justify-center lg:justify-start gap-2 text-xs font-semibold text-white/55">
            {isAdmin ? (
              <span className="text-[#FF8A3D] font-bold">
                {brandName || 'الجوكر برنت'}
              </span>
            ) : (
              <>
                <span className="text-[#FF8A3D] font-bold">
                  ASAS Software Solutions
                </span>
                {brandName && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>{brandName}</span>
                  </>
                )}
              </>
            )}
          </div>

          <div className="space-y-2">
            {isAdmin ? (
              <>
                <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-white leading-tight">
                  أهلا بيك <span className="text-[#FF6A13]">يا محمد بيه</span>
                </h1>
                <p className="text-base sm:text-lg font-bold text-white/80">
                  نورت متجرك — الطلبات والمبيعات جاهزة قدّامك
                </p>
              </>
            ) : (
              <>
                <h1 className="text-3xl sm:text-4xl lg:text-[2.6rem] font-extrabold text-white leading-tight">
                  يا هلا <span className="text-[#FF6A13]">يا بشمهندس</span>
                </h1>
                <p className="text-base sm:text-lg font-bold text-white/80">
                  نورت شركتك — كل التحكم في النظام بين إيديك
                </p>
              </>
            )}
          </div>

          <WelcomeCartoon
            variant={variant}
            busy={authLoading}
            hasError={Boolean(authError)}
          />

          <p className="text-xs text-white/45 max-w-sm mx-auto lg:mx-0 leading-relaxed">
            {isAdmin
              ? 'لوحة الإدارة الخاصة لمتابعة الطلبات وتحديث المنتجات والأسعار وطرق الدفع.'
              : 'بوابة مطور خاصة ومستقلة لإدارة حالة الموقع، الاشتراكات، الإعلانات، وصلاحيات الفريق.'}
          </p>
        </section>

        {/* Login Form Panel */}
        <section className="lg:col-span-6 w-full max-w-md mx-auto lg:max-w-none dev-hi-form">
          <div className="rounded-3xl bg-[#111114]/95 border border-white/10 p-6 sm:p-9 space-y-6 shadow-[0_24px_80px_-24px_rgba(0,0,0,0.85)]">
            <div className="flex items-center gap-3.5 text-right">
              {isAdmin ? (
                <div className="shrink-0">
                  <BrandLogo size={52} />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-2xl bg-[#0B0B0D] border border-[#FF6A13]/40 flex items-center justify-center shrink-0">
                  <Terminal className="w-6 h-6 text-[#FF6A13]" />
                </div>
              )}
              <div className="min-w-0">
                <h2 className="text-xl sm:text-2xl font-extrabold text-white">
                  {isAdmin ? 'تسجيل دخول الإدارة' : 'تسجيل دخول المطور'}
                </h2>
                <p className="mt-0.5 text-xs text-white/55">
                  سجّل دخولك بالبريد الإلكتروني وكلمة المرور أو بحساب جوجل
                </p>
              </div>
            </div>

            {user && user.emailVerified && !isDeveloper && (
              <div className="p-4 rounded-xl bg-rose-500/12 border border-rose-500/35 text-right space-y-1.5">
                <div className="flex items-center gap-2 text-rose-300 font-bold text-sm">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>
                    {isAdmin ? 'حساب غير مصرّح له' : 'غير مصرّح لك بالدخول'}
                  </span>
                </div>
                <p className="text-xs text-white/75 leading-relaxed">
                  الحساب{' '}
                  <span dir="ltr" className="font-bold text-white">
                    {user.email}
                  </span>{' '}
                  {isAdmin
                    ? 'ليس له صلاحية الدخول للوحة التحكم. يرجى تسجيل الدخول بحساب الإدارة المعتمد.'
                    : 'لا يملك صلاحية المطور.'}
                </p>
              </div>
            )}

            <AuthLoginForm
              user={user}
              authLoading={authLoading}
              authError={authError}
              authSuccess={authSuccess}
              googleLabel={
                isAdmin ? 'الدخول بحساب جوجل' : 'الدخول بحساب جوجل للمطور'
              }
              onEmailSubmit={onEmailSubmit}
              onGoogleClick={onGoogleClick}
              onResetPassword={onResetPassword}
              onResendVerification={onResendVerification}
              onRefreshVerification={onRefreshVerification}
              onSignOut={onSignOut}
              onBackHome={onBackHome}
            />

            {isAdmin && (
              <p
                dir="ltr"
                className="pt-3 border-t border-white/[0.07] text-center text-[11px] font-semibold text-white/45 tracking-wide"
              >
                Powered by{' '}
                <span className="text-[#FF8A3D] font-extrabold">
                  ASAS Software Solutions
                </span>
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
