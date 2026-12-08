import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';
import { getSpringConfig, isLightHexColor } from '../utils';

export function NotificationPillElement({ props, palette, motionPreset }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: getSpringConfig(motionPreset) });
  const isLight = isLightHexColor(palette?.[0]);
  const surface = palette[1] || '#131924';
  const textColor = palette[2] || '#FFFFFF';
  const accent = props.accentColor || palette[3] || '#38BDF8';

  return (
    <div
      style={{
        width: '100%',
        padding: '28px 34px',
        borderRadius: 34,
        backgroundColor: isLight ? surface : `${surface}F2`,
        border: isLight ? `2.5px solid ${textColor}24` : `1.5px solid ${accent}55`,
        boxShadow: isLight
          ? '0 20px 48px rgba(16,40,140,0.14)'
          : `0 22px 60px rgba(0,0,0,0.45), 0 0 32px ${accent}20`,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        transform: `translateY(${(1 - s) * -36}px) scale(${0.92 + 0.08 * s})`,
        opacity: s
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <span
            style={{
              width: 18,
              height: 18,
              borderRadius: 6,
              backgroundColor: accent,
              display: 'inline-block'
            }}
          />
          <span style={{ fontSize: 22, fontWeight: 800, letterSpacing: '0.08em', color: accent }}>
            {props.appLabel || 'RECORDATORIO'}
          </span>
        </div>
        <span style={{ fontSize: 22, color: textColor, opacity: 0.55 }}>
          {props.timeLabel || 'ahora'}
        </span>
      </div>
      <div style={{ fontSize: 38, fontWeight: 800, color: textColor, lineHeight: 1.2 }}>
        {props.title || 'Tu rutina diaria lista'}
      </div>
      {props.message && (
        <div style={{ fontSize: 30, fontWeight: 500, color: textColor, opacity: 0.78, lineHeight: 1.35 }}>
          {props.message}
        </div>
      )}
    </div>
  );
}
