/**
 * EventHub Client-Side Lightweight Image Compressor
 * Compresses images (banners, college ID cards, avatars) to ~100–200 KB
 * before transmitting to server/Cloudinary to save storage, bandwidth & speed up loads.
 */

export async function compressImage(file, options = {}) {
  // If not a standard image file (e.g. PDF documents or SVGs), return as-is
  if (!file || !file.type || !file.type.startsWith('image/') || file.type === 'image/svg+xml') {
    return file;
  }

  const {
    targetMinKB = 80,
    targetMaxKB = 200,
    maxWidth = 1280,
    maxHeight = 1280,
    mimeType = 'image/jpeg',
  } = options;

  const originalSizeKB = file.size / 1024;
  // If already under target max size and not an oversized raw image, return
  if (originalSizeKB <= targetMaxKB && originalSizeKB >= targetMinKB) {
    return file;
  }

  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = async () => {
        try {
          let { width, height } = img;

          // Scale down dimensions if exceeding max limits
          if (width > maxWidth || height > maxHeight) {
            const ratio = Math.min(maxWidth / width, maxHeight / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }

          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            return resolve(file);
          }

          // Fill white background for transparent PNGs converted to JPEG
          if (mimeType === 'image/jpeg') {
            ctx.fillStyle = '#FFFFFF';
            ctx.fillRect(0, 0, width, height);
          }

          ctx.drawImage(img, 0, 0, width, height);

          // Iterative binary-step quality search to target ~100-200 KB
          const toBlobAsync = (quality) =>
            new Promise((res) => canvas.toBlob(res, mimeType, quality));

          let low = 0.35;
          let high = 0.92;
          let bestBlob = null;
          let quality = 0.8;

          for (let step = 0; step < 4; step++) {
            const blob = await toBlobAsync(quality);
            if (!blob) break;
            const sizeKB = blob.size / 1024;
            bestBlob = blob;

            if (sizeKB <= targetMaxKB && sizeKB >= targetMinKB) {
              break;
            } else if (sizeKB > targetMaxKB) {
              high = quality;
              quality = (low + high) / 2;
            } else {
              low = quality;
              quality = (low + high) / 2;
            }
          }

          if (!bestBlob) {
            return resolve(file);
          }

          // Create standard File drop-in replacement with clean extension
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
