import { useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, Loader2, Trash2 } from 'lucide-react';
import {
  compressOrderImage,
  type CompressedImageResult,
} from '../lib/imageUpload';

interface OrderImageUploadProps {
  id: string;
  label: string;
  hint: string;
  value: CompressedImageResult | null;
  preserveTransparency?: boolean;
  onChange: (next: CompressedImageResult | null) => void;
  onError?: (msg: string) => void;
}

export function OrderImageUpload({
  id,
  label,
  hint,
  value,
  preserveTransparency = false,
  onChange,
  onError,
}: OrderImageUploadProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [processing, setProcessing] = useState(false);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProcessing(true);
    try {
      const compressed = await compressOrderImage(file, {
        preserveTransparency,
      });
      onChange(compressed);
      onError?.('');
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : 'تعذّر رفع الصورة، جرّب صورة أخرى.';
      onError?.(msg);
    } finally {
      setProcessing(false);
      if (inputRef.current) {
        inputRef.current.value = '';
      }
    }
  };

  return (
    <div className="space-y-1.5">
      <label
        htmlFor={id}
        className="block text-xs font-bold text-white/80"
      >
        {label}
      </label>

      <input
        ref={inputRef}
        id={id}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={handleFileChange}
        className="sr-only"
      />

      {value ? (
        <div className="flex items-center gap-3 p-2.5 rounded-xl bg-[#0B0B0D] border border-[#FF6A13]/45">
          <img
            src={value.dataUrl}
            alt={value.fileName}
            className="w-16 h-16 rounded-lg object-cover border border-white/10 bg-black/40 shrink-0"
          />
          <div className="min-w-0 flex-1 space-y-0.5">
            <p className="text-xs font-bold text-white truncate">
              {value.fileName}
            </p>
            <p className="text-[11px] text-emerald-400 font-semibold tabular-nums">
              جاهزة للإرسال ({value.approxKb} KB)
            </p>
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="text-[11px] font-bold text-[#FF8A3D] hover:text-white transition-colors"
            >
              تغيير الصورة
            </button>
          </div>
          <button
            type="button"
            onClick={() => onChange(null)}
            aria-label={`حذف ${label}`}
            className="w-9 h-9 rounded-lg hover:bg-rose-500/15 text-rose-300/80 hover:text-rose-200 flex items-center justify-center shrink-0 transition-colors"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={processing}
          onClick={() => inputRef.current?.click()}
          className="w-full min-h-[76px] px-4 py-3 rounded-xl bg-[#0B0B0D] border border-dashed border-white/20 hover:border-[#FF6A13]/70 hover:bg-[#FF6A13]/[0.04] transition-all flex items-center justify-center gap-3 text-right group disabled:opacity-60"
        >
          {processing ? (
            <>
              <Loader2 className="w-5 h-5 text-[#FF6A13] animate-spin shrink-0" />
              <span className="text-xs font-bold text-white/75">
                جاري تجهيز وضغط الصورة...
              </span>
            </>
          ) : (
            <>
              <div className="w-10 h-10 rounded-lg bg-[#141417] border border-white/10 group-hover:border-[#FF6A13]/50 flex items-center justify-center shrink-0 transition-colors">
                <ImagePlus className="w-5 h-5 text-[#FF6A13]" />
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-bold text-white/90 group-hover:text-white">
                  اضغط لرفع صورة من جهازك
                </p>
                <p className="text-[11px] text-white/50 truncate">{hint}</p>
              </div>
            </>
          )}
        </button>
      )}
    </div>
  );
}
