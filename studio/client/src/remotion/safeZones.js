export const ASPECT_RATIO_MAP = {
  '9:16': { id: '9:16', width: 1080, height: 1920, orientation: 'portrait', label: '9:16 Vertical' },
  '4:5': { id: '4:5', width: 1080, height: 1350, orientation: 'portrait', label: '4:5 Portrait' },
  '1:1': { id: '1:1', width: 1080, height: 1080, orientation: 'square', label: '1:1 Cuadrado' },
  '16:9': { id: '16:9', width: 1920, height: 1080, orientation: 'landscape', label: '16:9 Horizontal' }
};

export function resolveAspectRatioInfo(aspectRatio = '9:16') {
  return ASPECT_RATIO_MAP[aspectRatio] || ASPECT_RATIO_MAP['9:16'];
}

/**
 * Returns safe-zone pixel insets for the active composition dimensions so
 * captions, headlines, motion graphics, and PiP overlays never collide with
 * Reels / TikTok / Shorts UI chrome (top bar, right Like/Comment/Share rail, bottom caption bar).
 */
export function getSafeZoneInsets(width = 1080, height = 1920) {
  if (height > width * 1.4) {
    // 9:16 Vertical (1080x1920) — TikTok / IG Reels / YT Shorts
    return {
      top: 210,
      bottom: 380,
      left: 64,
      right: 170,
      mode: 'social-9-16',
      aspectLabel: '9:16',
      isPortrait: true,
      isLandscape: false
    };
  }
  if (height > width) {
    // 4:5 Portrait (1080x1350) — IG Feed / Meta Ads
    return {
      top: 110,
      bottom: 175,
      left: 64,
      right: 64,
      mode: 'social-4-5',
      aspectLabel: '4:5',
      isPortrait: true,
      isLandscape: false
    };
  }
  if (width > height * 1.2) {
    // 16:9 Horizontal (1920x1080) — YouTube / VSL
    return {
      top: 88,
      bottom: 135,
      left: 110,
      right: 110,
      mode: 'video-16-9',
      aspectLabel: '16:9',
      isPortrait: false,
      isLandscape: true
    };
  }
  // 1:1 Square (1080x1080)
  return {
    top: 90,
    bottom: 115,
    left: 64,
    right: 64,
    mode: 'social-1-1',
    aspectLabel: '1:1',
    isPortrait: false,
    isLandscape: false
  };
}
