export function safeExternalUrl(url, fallback = '') {
  if (!url) return fallback;
  const trimmed = url.trim();
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return parsed.toString();
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export function safeImageSrc(src, fallback = '/logo.jpeg') {
  if (!src) return fallback;
  const trimmed = src.trim();
  if (trimmed.startsWith('/')) return trimmed;
  return safeExternalUrl(trimmed, fallback);
}

export function validateUploadFile(file, maxMb = 8) {
  const allowed = ['image/jpeg', 'image/png', 'image/webp'];
  if (!allowed.includes(file.type)) {
    throw new Error('Yalnızca JPG, PNG veya WEBP görseller yüklenebilir.');
  }
  if (file.size > maxMb * 1024 * 1024) {
    throw new Error(`Dosya boyutu ${maxMb} MB sınırını aşıyor.`);
  }
}
