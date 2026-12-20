export interface CropAreaPixels {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Resize and compress an uploaded image file directly to a lightweight Data URL.
 */
export function compressImageFile(
  file: File,
  maxWidth = 1280,
  quality = 0.78
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxWidth) {
          height = Math.round((height * maxWidth) / width);
          width = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas tidak tersedia'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const keepAlpha = file.type === 'image/png' || file.type === 'image/webp';
        resolve(
          keepAlpha
            ? canvas.toDataURL('image/png')
            : canvas.toDataURL('image/jpeg', quality)
        );
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

/**
 * Crop and resize an image from an object URL / Data URL using pixel coordinates.
 */
export function getCroppedDataUrl(
  imageSrc: string,
  pixelCrop: CropAreaPixels,
  options: {
    maxWidth?: number;
    maxHeight?: number;
    preserveTransparency?: boolean;
    quality?: number;
  } = {}
): Promise<string> {
  const {
    maxWidth = 900,
    maxHeight = 900,
    preserveTransparency = false,
    quality = 0.82,
  } = options;

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onerror = () => reject(new Error('Gagal memuat gambar untuk crop'));
    img.onload = () => {
      let targetW = Math.max(1, Math.round(pixelCrop.width));
      let targetH = Math.max(1, Math.round(pixelCrop.height));

      const scale = Math.min(1, maxWidth / targetW, maxHeight / targetH);
      targetW = Math.max(1, Math.round(targetW * scale));
      targetH = Math.max(1, Math.round(targetH * scale));

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        reject(new Error('Canvas tidak tersedia'));
        return;
      }

      if (!preserveTransparency) {
        ctx.fillStyle = '#000000';
        ctx.fillRect(0, 0, targetW, targetH);
      }

      ctx.drawImage(
        img,
        pixelCrop.x,
        pixelCrop.y,
        pixelCrop.width,
        pixelCrop.height,
        0,
        0,
        targetW,
        targetH
      );

      resolve(
        preserveTransparency
          ? canvas.toDataURL('image/png')
          : canvas.toDataURL('image/jpeg', quality)
      );
    };
    img.src = imageSrc;
  });
}
