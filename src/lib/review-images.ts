const MAX_IMAGES = 3;
const MAX_BYTES = 1_200_000;

/** Read image files as compressed JPEG data URLs for review upload. */
export async function filesToReviewDataUrls(files: FileList | File[]): Promise<string[]> {
  const list = Array.from(files).filter((f) => f.type.startsWith("image/")).slice(0, MAX_IMAGES);
  const out: string[] = [];
  for (const file of list) {
    const dataUrl = await compressImageFile(file);
    if (dataUrl) out.push(dataUrl);
  }
  return out;
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ""));
    reader.onerror = () => reject(new Error("Could not read image"));
    reader.readAsDataURL(file);
  });
}

async function compressImageFile(file: File): Promise<string | null> {
  const raw = await readAsDataUrl(file);
  if (!raw.startsWith("data:image/")) return null;
  if (file.size <= MAX_BYTES && /^data:image\/(jpeg|jpg|png|webp)/i.test(raw)) {
    // Still downscale large dimensions for upload speed.
  }

  const img = await loadImage(raw);
  const maxEdge = 1400;
  const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return raw.slice(0, MAX_BYTES * 1.4);
  ctx.drawImage(img, 0, 0, w, h);

  let quality = 0.82;
  let result = canvas.toDataURL("image/jpeg", quality);
  while (result.length > MAX_BYTES * 1.37 && quality > 0.45) {
    quality -= 0.1;
    result = canvas.toDataURL("image/jpeg", quality);
  }
  return result;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Invalid image"));
    img.src = src;
  });
}
