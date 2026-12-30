import { SHARED_PROFILE_LIMITS } from './profile-rules';

const ACCEPTED_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const MAX_SOURCE_BYTES = 10 * 1024 * 1024;
const DEFAULT_MAX_DIMENSION = 720;

export const IMAGE_ACCEPT_ATTR = ACCEPTED_TYPES.join(',');

/**
 * Validates and downscales a selected image file into an optimized data URL suitable for
 * mock previews and form state before real object-storage upload APIs exist.
 */
export async function fileToOptimizedDataUrl(
  file: File,
  options: { maxDimension?: number; quality?: number } = {}
): Promise<string> {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    throw new Error('Choose a PNG, JPG, WebP, or GIF image.');
  }
  if (file.size > MAX_SOURCE_BYTES) {
    throw new Error('Please choose an image smaller than 10 MB.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.readAsDataURL(file);
  });

  if (!rawDataUrl) throw new Error('Could not read the selected image.');

  if (file.type === 'image/gif' && rawDataUrl.length <= SHARED_PROFILE_LIMITS.avatarDataUrlMax) {
    return rawDataUrl;
  }

  const maxDimension = options.maxDimension ?? DEFAULT_MAX_DIMENSION;
  const quality = options.quality ?? 0.86;

  return new Promise<string>((resolve, reject) => {
    const img = new window.Image();
    img.onload = () => {
      const scale = Math.min(1, maxDimension / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawDataUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', quality));
    };
    img.onerror = () => reject(new Error('The selected file could not be decoded as an image.'));
    img.src = rawDataUrl;
  });
}
