/** Comprime una imagen en el navegador hasta caber en maxBytes (base64). */
export async function compressImage(file: File, maxBytes = 170_000): Promise<string> {
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No se pudo procesar la imagen");
  const attempts: [number, number][] = [
    [1280, 0.82],
    [1024, 0.8],
    [896, 0.75],
    [768, 0.7],
    [640, 0.65],
    [512, 0.6],
    [400, 0.55],
  ];
  let out = "";
  for (const [maxDim, quality] of attempts) {
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    out = canvas.toDataURL("image/jpeg", quality);
    if (out.length <= maxBytes) break;
  }
  bitmap.close();
  return out;
}
