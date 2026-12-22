import { useRef } from 'react';
import { Wrench } from 'lucide-react';
import {
  buildDynamicWhatsAppUrl,
  type SiteConfig,
} from '../types/store';
import { BrandLogo } from './BrandLogo';
import { WhatsAppIcon } from './WhatsAppIcon';

interface MaintenanceScreenProps {
  config: SiteConfig;
  isSubscriptionLocked?: boolean;
  onOpenDev?: () => void;
}

export function MaintenanceScreen({
  config,
  isSubscriptionLocked = false,
  onOpenDev,
}: MaintenanceScreenProps) {
  const tapCountRef = useRef(0);
  const tapTimerRef = useRef<number | null>(null);

  const handleLogoTap = () => {
    if (!onOpenDev) return;
    tapCountRef.current += 1;
    if (tapTimerRef.current) window.clearTimeout(tapTimerRef.current);
    if (tapCountRef.current >= 5) {
      tapCountRef.current = 0;
      onOpenDev();
      return;
    }
    tapTimerRef.current = window.setTimeout(() => {
      tapCountRef.current = 0;
    }, 2500);
  };

  const waUrl = buildDynamicWhatsAppUrl(
    config.whatsappLocal,
    `السلام عليكم، أستفسر عن ${config.brandName}.`
  );

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-white flex flex-col items-center justify-center px-4 py-12 relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/4 left-1/2 -translate-x-1/2 w-[560px] h-[340px] rounded-full bg-[#FF6A13]/[0.09] blur-[130px]"
      />

      <div className="relative w-full max-w-lg rounded-2xl bg-[#141417] border border-white/10 p-7 sm:p-10 text-center space-y-6">
        <div className="flex flex-col items-center gap-3">
          <div onClick={handleLogoTap} className="select-none cursor-default">
            <BrandLogo size={68} />
          </div>
          <div className="inline-flex items-center gap-2 text-xs font-bold text-[#FF8A3D]">
            <Wrench className="w-4 h-4" />
            <span>
              {isSubscriptionLocked
                ? 'الموقع متوقف مؤقتًا'
                : 'وضع الصيانة والتحديث'}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-white leading-snug">
            {config.brandName}
          </h1>
        </div>

        <div className="space-y-2.5 text-sm sm:text-base text-white/75 leading-relaxed">
          <p>
            {isSubscriptionLocked
              ? 'تم إيقاف الموقع مؤقتًا لإجراء تحديثات إدارية وتجديد الخدمة. للاستفسارات العاجلة يرجى التواصل معنا عبر واتساب.'
              : config.maintenanceMessage}
          </p>
          {config.maintenanceReturnNote && !isSubscriptionLocked && (
            <p className="text-xs sm:text-sm text-white/55">
              {config.maintenanceReturnNote}
            </p>
          )}
        </div>

        {config.whatsappLocal && (
          <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full sm:w-auto min-h-[48px] inline-flex items-center justify-center gap-2.5 px-7 py-2.5 rounded-xl bg-[#25D366]/15 hover:bg-[#25D366]/25 border border-[#25D366]/45 text-[#4ADE80] font-bold text-sm transition-colors"
            >
              <WhatsAppIcon className="w-5 h-5 shrink-0" />
              <span>تواصل معنا على واتساب</span>
            </a>
          </div>
        )}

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
