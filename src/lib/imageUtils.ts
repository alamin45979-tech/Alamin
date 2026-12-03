/**
 * Reads an image File selected from device storage, resizes it cleanly inside a square/proportional
 * bounding box, and returns a compact base64 data URL safe for Firestore document storage.
 */
export async function compressImageFileToDataUrl(
  file: File,
  options: { maxDimension?: number; maxChars?: number } = {}
): Promise<string> {
  const maxDimension = options.maxDimension ?? 256;
  const maxChars = options.maxChars ?? 105000;

  if (!file.type.startsWith('image/')) {
    throw new Error('Please choose a valid image file (JPG, PNG, or WebP).');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Unable to read the selected image file.'));
      }
    };
    reader.onerror = () => reject(new Error('Failed to read image from device storage.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Selected file could not be decoded as an image.'));
    image.src = rawDataUrl;
  });

  const naturalWidth = img.naturalWidth || img.width || maxDimension;
  const naturalHeight = img.naturalHeight || img.height || maxDimension;

  let targetMax = maxDimension;
  let quality = 0.84;

  for (let attempt = 0; attempt < 5; attempt += 1) {
    const scale = Math.min(1, targetMax / Math.max(naturalWidth, naturalHeight));
    const width = Math.max(1, Math.round(naturalWidth * scale));
    const height = Math.max(1, Math.round(naturalHeight * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('Image processing is unavailable in this browser.');
    }

    // Fill white background behind transparent PNGs so JPEG/WebP compression stays clean
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    const webpUrl = canvas.toDataURL('image/webp', quality);
    const candidate = webpUrl.startsWith('data:image/webp')
      ? webpUrl
      : canvas.toDataURL('image/jpeg', quality);

    if (candidate.length <= maxChars) {
      return candidate;
    }

    quality = Math.max(0.45, quality - 0.12);
    targetMax = Math.max(128, Math.round(targetMax * 0.8));
  }

  throw new Error('Selected photo is too large even after compression. Please pick a smaller image.');
}
