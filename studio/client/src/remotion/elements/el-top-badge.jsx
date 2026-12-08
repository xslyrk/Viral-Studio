import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';
import { isLightHexColor } from '../utils';

export function TopBadgeElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 180 } });
  const accent = props.accentColor || palette[3] || '#38BDF8';
  const isLight = isLightHexColor(palette?.[0]);

  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'center',
        marginBottom: 24,
        transform: `scale(${0.85 + 0.15 * pop})`,
        opacity: pop
      }}
    >
      <div
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 14,
          padding: '14px 32px',
          borderRadius: 9999,
          backgroundColor: isLight ? '#FFFFFF' : `${accent}22`,
          border: `2px solid ${isLight ? accent : `${accent}66`}`,
          boxShadow: isLight ? '0 8px 20px rgba(16,40,140,0.08)' : 'none',
          color: accent,
          fontSize: 28,
          fontWeight: 800,
          letterSpacing: '0.06em',
          textTransform: 'uppercase'
        }}
      >
        <span
          style={{
            width: 14,
            height: 14,
            borderRadius: '50%',
            backgroundColor: accent
          }}
        />
        <span>{props.label || 'DATO CLAVE'}</span>
      </div>
    </div>
  );
}
