import React from 'react';
import { useVideoConfig } from 'remotion';
import { getSafeZoneInsets } from '../safeZones.js';
import { isLightHexColor } from '../utils';

export function SegmentedProgressElement({ props, totalScenes, currentSceneIdx, sceneProgress, palette }) {
  const { width, height: compHeight } = useVideoConfig();
  const insets = getSafeZoneInsets(width, compHeight);
  const accent = props.accentColor || palette[3] || '#FBBF24';
  const height = Number(props.height) || 8;
  const segments = Math.max(1, totalScenes);
  const isLight = isLightHexColor(palette?.[0]);
  const trackBg = isLight ? `${palette?.[2] || '#10288C'}24` : 'rgba(255,255,255,0.16)';

  return (
    <div
      style={{
        position: 'absolute',
        top: Math.max(32, insets.top - 48),
        left: insets.left,
        right: Math.min(insets.right, 96),
        display: 'flex',
        gap: 10,
        zIndex: 50
      }}
    >
      {Array.from({ length: segments }).map((_, idx) => {
        const fill = idx < currentSceneIdx ? 1 : idx === currentSceneIdx ? sceneProgress : 0;
        return (
          <div
            key={idx}
            style={{
              flex: 1,
              height,
              borderRadius: 999,
              backgroundColor: trackBg,
              overflow: 'hidden'
            }}
          >
            <div
              style={{
                width: `${Math.round(fill * 100)}%`,
                height: '100%',
                backgroundColor: accent,
                borderRadius: 999
              }}
            />
          </div>
        );
      })}
    </div>
  );
}
