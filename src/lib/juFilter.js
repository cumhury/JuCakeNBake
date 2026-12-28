export async function applyJuFilterAndCompress(file, maxWidth = 1200) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, maxWidth / bitmap.width);
  const width = Math.round(bitmap.width * scale);
  const height = Math.round(bitmap.height * scale);

  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');

  // 1. Sıcak, yumuşak, az doygun "Ju" tonu
  ctx.filter = 'contrast(0.94) saturate(0.76) brightness(1.04) sepia(0.14)';
  ctx.drawImage(bitmap, 0, 0, width, height);

  // 2. Krem + hafif bordo/adaçayı vinyet dengesi
  ctx.filter = 'none';
  const grad = ctx.createRadialGradient(
    width * 0.5,
    height * 0.5,
    width * 0.18,
    width * 0.5,
    height * 0.5,
    width * 0.72
  );
  grad.addColorStop(0, 'rgba(247, 243, 238, 0.04)');
  grad.addColorStop(1, 'rgba(94, 44, 39, 0.10)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, width, height);

  return new Promise((resolve) => {
    canvas.toBlob((blob) => resolve(blob), 'image/jpeg', 0.84);
  });
}
