export const MAX_IMAGE_DATA_CHARS = 200000;

export function isJpgOrPngFile(file: File): 'image/jpeg' | 'image/png' | null {
  if (file.type === 'image/png' || /\.png$/i.test(file.name)) return 'image/png';
  if (file.type === 'image/jpeg' || /\.jpe?g$/i.test(file.name)) return 'image/jpeg';
  return null;
}

export function isValidImageInput(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.length > MAX_IMAGE_DATA_CHARS) return false;
  if (/^data:image\/(png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(trimmed)) return true;
  return /^https?:\/\/.+/i.test(trimmed);
}

export async function resizeJpgOrPngToDataUrl(file: File): Promise<string> {
  const mime = isJpgOrPngFile(file);
  if (!mime) {
    throw new Error('Please choose a JPG or PNG image file.');
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result ?? ''));
    reader.onerror = () => reject(new Error('Could not read the selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Selected file is not a valid JPG or PNG image.'));
    el.src = dataUrl;
  });

  const maxDim = 256;
  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const width = Math.max(1, Math.round(img.width * scale));
  const height = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas is unavailable in this browser.');
  ctx.drawImage(img, 0, 0, width, height);

  if (mime === 'image/png') {
    const pngUrl = canvas.toDataURL('image/png');
    if (pngUrl.length <= MAX_IMAGE_DATA_CHARS) {
      return pngUrl;
    }
    const smallScale = Math.min(1, 160 / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * smallScale));
    canvas.height = Math.max(1, Math.round(img.height * smallScale));
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const smallerPng = canvas.toDataURL('image/png');
    if (smallerPng.length <= MAX_IMAGE_DATA_CHARS) {
      return smallerPng;
    }
  }

  const jpgUrl = canvas.toDataURL('image/jpeg', 0.82);
  if (jpgUrl.length > MAX_IMAGE_DATA_CHARS) {
    return canvas.toDataURL('image/jpeg', 0.6);
  }
  return jpgUrl;
}
