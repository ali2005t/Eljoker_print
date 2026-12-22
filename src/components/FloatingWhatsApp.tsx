import { useStore } from '../context/StoreContext';
import { buildDynamicWhatsAppUrl } from '../types/store';
import { WhatsAppIcon } from './WhatsAppIcon';

export function FloatingWhatsApp() {
  const { siteConfig } = useStore();
  const url = buildDynamicWhatsAppUrl(
    siteConfig.whatsappLocal,
    `السلام عليكم، أريد الاستفسار من ${siteConfig.brandName}.`
  );

  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل عبر واتساب"
      title="تواصل عبر واتساب"
      className="fixed bottom-5 left-5 z-40 w-[54px] h-[54px] rounded-full bg-[#25D366] hover:bg-[#1EBE5D] text-white shadow-[0_8px_24px_rgba(37,211,102,0.35)] flex items-center justify-center transition-transform duration-200 hover:scale-105 active:scale-95"
    >
      <WhatsAppIcon className="w-7 h-7" />
    </a>
  );
}
