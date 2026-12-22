export interface CompressedImageResult {
  dataUrl: string;
  fileName: string;
  approxKb: number;
}

const MAX_INPUT_BYTES = 12 * 1024 * 1024; // 12 MB raw input cap
export const MAX_IMAGE_DATA_URL_LEN = 310_000; // safely below 320,000 rule limit

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
]);

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('تعذّر قراءة ملف الصورة.'));
      }
    };
    reader.onerror = () => reject(new Error('تعذّر قراءة ملف الصورة.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('ملف الصورة غير صالح أو تالف.'));
    img.src = src;
  });
}

function sanitizeFileName(name: string): string {
  const cleaned = name.replace(/[\r\n\t]+/g, ' ').trim();
  return (cleaned || 'image.jpg').slice(0, 110);
}

/**
 * Resizes and compresses an uploaded image client-side so it fits safely
 * inside a Firestore order document (well under the 1 MiB document cap).
 * Uses WebP when preserveTransparency is true (for logos), otherwise JPEG.
 */
export async function compressOrderImage(
  file: File,
  options: { preserveTransparency?: boolean; maxDim?: number } = {}
): Promise<CompressedImageResult> {
  if (!ALLOWED_TYPES.has(file.type.toLowerCase())) {
    throw new Error('يرجى اختيار صورة بصيغة JPG أو PNG أو WebP فقط.');
  }
  if (file.size > MAX_INPUT_BYTES) {
    throw new Error('حجم الصورة كبير جدًا (الحد الأقصى 12 ميجابايت).');
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('تعذّر معالجة الصورة في هذا المتصفح.');
  }

  const isTransparentCandidate =
    Boolean(options.preserveTransparency) &&
    (file.type === 'image/png' || file.type === 'image/webp');

  const baseMaxDim = options.maxDim ?? 1200;
  const attempts: { dim: number; quality: number; mime: string }[] =
    isTransparentCandidate
      ? [
          { dim: baseMaxDim, quality: 0.85, mime: 'image/webp' },
          { dim: 960, quality: 0.78, mime: 'image/webp' },
          { dim: 760, quality: 0.7, mime: 'image/webp' },
          { dim: 620, quality: 0.62, mime: 'image/webp' },
          { dim: 640, quality: 0.72, mime: 'image/jpeg' },
        ]
      : [
          { dim: baseMaxDim, quality: 0.8, mime: 'image/jpeg' },
          { dim: 1000, quality: 0.72, mime: 'image/jpeg' },
          { dim: 820, quality: 0.66, mime: 'image/jpeg' },
          { dim: 640, quality: 0.58, mime: 'image/jpeg' },
        ];

  let bestUrl = '';
  for (const step of attempts) {
    const scale = Math.min(1, step.dim / Math.max(img.width, img.height, 1));
    const width = Math.max(1, Math.round(img.width * scale));
    const height = Math.max(1, Math.round(img.height * scale));
    canvas.width = width;
    canvas.height = height;

    ctx.clearRect(0, 0, width, height);
    if (step.mime === 'image/jpeg') {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, width, height);
    }
    ctx.drawImage(img, 0, 0, width, height);

    const out = canvas.toDataURL(step.mime, step.quality);
    if (
      (out.startsWith('data:image/jpeg;base64,') ||
        out.startsWith('data:image/webp;base64,') ||
        out.startsWith('data:image/png;base64,')) &&
      out.length <= MAX_IMAGE_DATA_URL_LEN
    ) {
      bestUrl = out;
      break;
    }
  }

  if (!bestUrl) {
    throw new Error('تعذّر ضغط الصورة للحجم المناسب، جرّب صورة أصغر قليلًا.');
  }

  return {
    dataUrl: bestUrl,
    fileName: sanitizeFileName(file.name),
    approxKb: Math.max(1, Math.round((bestUrl.length * 0.75) / 1024)),
  };
}
