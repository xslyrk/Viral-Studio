export function getSpringConfig(motionPreset = 'precision-curves') {
  switch (motionPreset) {
    case 'editorial-smooth':
      return { damping: 24, stiffness: 105, mass: 1 };
    case 'precision-curves':
      return { damping: 24, stiffness: 165, mass: 0.9 };
    case 'kinetic-beat':
      return { damping: 12, stiffness: 240, mass: 0.85 };
    case 'snappy-contrast':
      return { damping: 18, stiffness: 205, mass: 0.9 };
    case 'spring-liquid':
    default:
      return { damping: 14, stiffness: 150, mass: 0.95 };
  }
}

export function resolveSfxUrl(sfxPath = '', sfxBaseUrl = '/api/sfx/audio') {
  if (!sfxPath) return '';
  if (sfxPath.startsWith('http://') || sfxPath.startsWith('https://') || sfxPath.startsWith('/')) {
    return sfxPath;
  }
  if (/^library\//i.test(sfxPath)) {
    const rel = sfxPath.replace(/^library\//i, '').split('/').map(encodeURIComponent).join('/');
    return `${sfxBaseUrl}/library/${rel}`;
  }
  if (/^ext\//i.test(sfxPath)) {
    const parts = sfxPath.replace(/^ext\//i, '').split('/');
    if (parts.length >= 2) {
      return `${sfxBaseUrl}/ext/${encodeURIComponent(parts[0])}/${encodeURIComponent(parts.slice(1).join('/'))}`;
    }
  }
  const parts = sfxPath.replace(/^uisfx\//i, '').split('/');
  if (parts.length >= 2) {
    const pack = encodeURIComponent(parts[0]);
    const file = encodeURIComponent(parts.slice(1).join('/'));
    return `${sfxBaseUrl}/${pack}/${file}`;
  }
  return '';
}

export function resolveMediaUrl(url = '', mediaBaseUrl = '') {
  if (!url) return '';
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) {
    return url;
  }
  if (mediaBaseUrl && url.startsWith('/')) {
    return `${mediaBaseUrl}${url}`;
  }
  return url;
}

export function isLightHexColor(hex = '') {
  const clean = String(hex || '').trim().replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return lum > 0.62;
}
