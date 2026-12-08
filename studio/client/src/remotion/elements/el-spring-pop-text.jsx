import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';

export function SpringPopTextElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 13, stiffness: 150 } });
  const surface = palette[1] || '#131924';
  const textColor = palette[2] || '#FFFFFF';
  const accent = palette[3] || '#0A84FF';

  return (
    <div
      style={{
        width: '100%',
        padding: '44px 48px',
        borderRadius: 36,
        backgroundColor: `${surface}E8`,
        border: `2px solid ${accent}45`,
        boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
        textAlign: 'center',
        transform: `scale(${0.88 + 0.12 * s})`,
        opacity: s
      }}
    >
      {props.kicker && (
        <div
          style={{
            fontSize: 26,
            fontWeight: 800,
            letterSpacing: '0.1em',
            color: accent,
            marginBottom: 16
          }}
        >
          {props.kicker}
        </div>
      )}
      <div
        style={{
          fontSize: 58,
          fontWeight: 900,
          lineHeight: 1.12,
          color: textColor,
          marginBottom: 18
        }}
      >
        {props.title || 'Actúa desde adentro'}
      </div>
      {props.subtitle && (
        <div
          style={{
            fontSize: 34,
            fontWeight: 500,
            lineHeight: 1.35,
            color: textColor,
            opacity: 0.78
          }}
        >
          {props.subtitle}
        </div>
      )}
    </div>
  );
}
