import { MAX_IMAGE_DATA_URL_LENGTH } from '../types';

export type ImagePreset = 'cover' | 'portrait' | 'logo' | 'banner' | 'news';

export interface ProcessedImage {
  dataUrl: string;
  sizeKB: number;
  width: number;
  height: number;
}

const PRESET_CONFIG: Record<
  ImagePreset,
  { maxWidth: number; maxHeight: number; preserveAlpha: boolean; initialQuality: number }
> = {
  cover: { maxWidth: 480, maxHeight: 720, preserveAlpha: false, initialQuality: 0.8 },
  portrait: { maxWidth: 420, maxHeight: 420, preserveAlpha: false, initialQuality: 0.8 },
  logo: { maxWidth: 512, maxHeight: 512, preserveAlpha: true, initialQuality: 0.88 },
  banner: { maxWidth: 1200, maxHeight: 500, preserveAlpha: false, initialQuality: 0.76 },
  news: { maxWidth: 720, maxHeight: 460, preserveAlpha: false, initialQuality: 0.76 },
};

const ALLOWED_INPUT_TYPES = new Set([
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/avif',
  'image/bmp',
  'image/heic',
  'image/heif',
]);

function loadImageFromFile(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ছবিটি পড়া যায়নি। অনুগ্রহ করে JPG, PNG বা WebP ছবি নির্বাচন করুন।'));
    };
    img.src = objectUrl;
  });
}

function renderCanvas(
  img: HTMLImageElement,
  width: number,
  height: number,
  fillWhiteBackground: boolean,
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('আপনার ব্রাউজারে ছবি প্রক্রিয়া করা সম্ভব হয়নি।');
  }
  if (fillWhiteBackground) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function estimateBytes(dataUrl: string): number {
  const base64Idx = dataUrl.indexOf(',');
  if (base64Idx === -1) return dataUrl.length;
  return Math.round(((dataUrl.length - base64Idx - 1) * 3) / 4);
}

/**
 * Compresses and resizes a user-selected image file into a safe raster data URL
 * (WebP/JPEG/PNG) that fits within Firestore document limits.
 */
export async function processImageFile(
  file: File,
  preset: ImagePreset,
): Promise<ProcessedImage> {
  const mime = (file.type || '').toLowerCase();
  if (mime === 'image/svg+xml' || file.name.toLowerCase().endsWith('.svg')) {
    throw new Error('নিরাপত্তার কারণে SVG ফাইল নেওয়া যাবে না। অনুগ্রহ করে JPG, PNG বা WebP ছবি নিন।');
  }
  if (mime && !mime.startsWith('image/') && !ALLOWED_INPUT_TYPES.has(mime)) {
    throw new Error('অনুগ্রহ করে একটি ছবির ফাইল (JPG, PNG বা WebP) নির্বাচন করুন।');
  }
  if (file.size > 15 * 1024 * 1024) {
    throw new Error('ছবির আকার ১৫ MB-এর বেশি। অনুগ্রহ করে অপেক্ষাকৃত ছোট ছবি নির্বাচন করুন।');
  }

  const config = PRESET_CONFIG[preset];
  const img = await loadImageFromFile(file);
  const srcW = img.naturalWidth || img.width;
  const srcH = img.naturalHeight || img.height;
  if (!srcW || !srcH) {
    throw new Error('ছবির মাপ সঠিক নয়। অন্য একটি ছবি নির্বাচন করুন।');
  }

  const fitRatio = Math.min(1, config.maxWidth / srcW, config.maxHeight / srcH);
  let width = Math.max(1, Math.round(srcW * fitRatio));
  let height = Math.max(1, Math.round(srcH * fitRatio));

  const tryEncode = (canvas: HTMLCanvasElement, mimeType: string, quality: number): string => {
    const out = canvas.toDataURL(mimeType, quality);
    if (!/^data:image\/(webp|jpeg|png);base64,/.test(out)) {
      return canvas.toDataURL('image/jpeg', quality);
    }
    return out;
  };

  // Prefer WebP for best quality/size ratio; fall back to PNG (logo) or JPEG
  const candidates: Array<{ mime: string; whiteBg: boolean }> = config.preserveAlpha
    ? [
        { mime: 'image/webp', whiteBg: false },
        { mime: 'image/png', whiteBg: false },
        { mime: 'image/jpeg', whiteBg: true },
      ]
    : [
        { mime: 'image/webp', whiteBg: true },
        { mime: 'image/jpeg', whiteBg: true },
      ];

  for (let scaleStep = 0; scaleStep < 5; scaleStep += 1) {
    for (const candidate of candidates) {
      const canvas = renderCanvas(img, width, height, candidate.whiteBg);
      const qualities =
        candidate.mime === 'image/png'
          ? [1]
          : [config.initialQuality, 0.68, 0.56, 0.44];

      for (const quality of qualities) {
        const dataUrl = tryEncode(canvas, candidate.mime, quality);
        if (dataUrl.length <= MAX_IMAGE_DATA_URL_LENGTH) {
          return {
            dataUrl,
            sizeKB: Math.max(1, Math.round(estimateBytes(dataUrl) / 1024)),
            width,
            height,
          };
        }
      }
    }

    // Shrink dimensions by 20% and retry
    width = Math.max(120, Math.round(width * 0.8));
    height = Math.max(120, Math.round(height * 0.8));
  }

  throw new Error('ছবিটি অনেক বড় বা জটিল হওয়ায় ছোট করা যায়নি। অন্য একটি ছবি চেষ্টা করুন।');
}
