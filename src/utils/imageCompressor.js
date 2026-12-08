/**
 * EventHub Client-Side Image Compressor & 200KB Size Guard
 * Compresses images (banners, college ID cards, avatars, receipts) to <= 200 KB
 * before transmitting to server/Cloudinary, and rejects any image that still exceeds maxKB.
 */

export const MAX_IMAGE_UPLOAD_KB = 200;

export async function compressImage(file, options = {}) {
  if (!file || !file.type || !file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    return file;
  }

  const {
    targetMinKB = 50,
    targetMaxKB = MAX_IMAGE_UPLOAD_KB,
    maxWidth = 1280,
    maxHeight = 1280,
    mimeType = 'image/jpeg',
  } = options;

  const originalSizeKB = file.size / 1024;
  if (originalSizeKB <= targetMaxKB) {
    return file;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = async () => {
        try {
          let { width, height } = img;

          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.max(1, Math.round(width * ratio));
            height = Math.max(1, Math.round(height * ratio));
          }

          const canvas = document.createElement('canvas');
          const renderAtScale = async (scaleFactor, quality) => {
            const w = Math.max(1, Math.round(width * scaleFactor));
            const h = Math.max(1, Math.round(height * scaleFactor));
            canvas.width = w;
            canvas.height = h;
            const ctx = canvas.getContext('2d');
            if (!ctx) return null;
            if (mimeType === 'image/jpeg') {
              ctx.fillStyle = '#FFFFFF';
              ctx.fillRect(0, 0, w, h);
            }
            ctx.drawImage(img, 0, 0, w, h);
            return new Promise((res) => canvas.toBlob(res, mimeType, quality));
          };

          let bestBlob = null;
          let scale = 1;

          // Step 1: Try quality adjustments, then downscale dimensions if still over targetMaxKB
          for (let pass = 0; pass < 3; pass++) {
            let low = 0.28;
            let high = 0.88;
            let quality = 0.72;

            for (let step = 0; step < 5; step++) {
              const blob = await renderAtScale(scale, quality);
              if (!blob) break;
              const sizeKB = blob.size / 1024;
              if (!bestBlob || blob.size < bestBlob.size || (sizeKB <= targetMaxKB && sizeKB >= targetMinKB)) {
                bestBlob = blob;
              }
              if (sizeKB <= targetMaxKB && sizeKB >= targetMinKB) {
                break;
              }
              if (sizeKB > targetMaxKB) {
                high = quality;
                quality = (low + high) / 2;
              } else {
                low = quality;
                quality = (low + high) / 2;
              }
            }

            if (bestBlob && bestBlob.size / 1024 <= targetMaxKB) {
              break;
            }
            scale *= 0.72;
          }

          if (!bestBlob) {
            return resolve(file);
          }

          const originalName = file.name || 'image.jpg';
          const newName = originalName.replace(/\.[^/.]+$/, '') + (mimeType === 'image/jpeg' ? '.jpg' : '.webp');
          const compressedFile = new File([bestBlob], newName, {
            type: mimeType,
            lastModified: Date.now(),
          });

          resolve(compressedFile);
        } catch (err) {
          console.warn('Image compression fallback:', err);
          resolve(file);
        }
      };
      img.onerror = () => resolve(file);
      img.src = e.target.result;
    };
    reader.onerror = () => resolve(file);
    reader.readAsDataURL(file);
  });
}

/**
 * Compresses an image file and enforces the strict maxKB cap (default 200KB).
 * Throws a user-friendly Error if the image cannot fit within maxKB.
 */
export async function prepareConstrainedImage(file, options = {}) {
  const maxKB = options.maxKB || options.targetMaxKB || MAX_IMAGE_UPLOAD_KB;
  if (!file) throw new Error('No file selected.');

  if (file.type === 'image/svg+xml') {
    throw new Error('SVG images are not supported. Upload JPG, PNG, or WEBP under 200KB.');
  }

  let processed = file;
  if (file.type && file.type.startsWith('image/')) {
    processed = await compressImage(file, { ...options, targetMaxKB: maxKB });
  }

  if (processed.type && processed.type.startsWith('image/') && processed.size > maxKB * 1024) {
    throw new Error(`Image size must not exceed ${maxKB}KB. Please choose a smaller image.`);
  }

  return processed;
}
