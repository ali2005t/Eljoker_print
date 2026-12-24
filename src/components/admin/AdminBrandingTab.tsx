import { Palette } from 'lucide-react';
import { HeroTextEditorCard } from '../HeroTextEditorCard';
import { StoreBrandingAndSectionsCard } from '../StoreBrandingAndSectionsCard';

interface AdminBrandingTabProps {
  onNotify: (msg: string, isError?: boolean) => void;
}

export function AdminBrandingTab({ onNotify }: AdminBrandingTabProps) {
  return (
    <div className="space-y-6">
      <div className="rounded-2xl bg-[#141417] border border-white/[0.08] p-4 sm:p-5 flex items-start gap-3">
        <div className="w-10 h-10 rounded-xl bg-[#FF6A13]/15 border border-[#FF6A13]/35 flex items-center justify-center shrink-0">
          <Palette className="w-5 h-5 text-[#FF6A13]" />
        </div>
        <div className="space-y-1">
          <h2 className="text-sm sm:text-base font-extrabold text-white">
            كل إعدادات الهوية والواجهة في مكان واحد
          </h2>
          <p className="text-xs sm:text-sm text-white/60 leading-relaxed">
            من هنا تغيّر <strong className="text-white/85">اسم المتجر</strong>، وصور وأقسام الصفحة الرئيسية، ونصوص أول شاشة (العنوان والوصف والأزرار) — بدون ما تختلط مع أكواد الخصم أو الطلبات.
          </p>
        </div>
      </div>

      <StoreBrandingAndSectionsCard
        onNotify={onNotify}
        showBrandEditor={true}
        defaultExpanded={true}
      />

      <HeroTextEditorCard onNotify={onNotify} defaultExpanded={true} />
    </div>
  );
}
