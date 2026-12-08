import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';

export function StatCounterElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame, fps, config: { damping: 20, stiffness: 90 } });
  const target = Number(props.targetValue) || 80;
  const val = Math.round(target * p);
  const accent = palette[3] || '#FBBF24';
  const textColor = palette[2] || '#FFFFFF';

  return (
    <div style={{ textAlign: 'center', padding: '24px 0' }}>
      <div
        style={{
          fontSize: 136,
          fontWeight: 900,
          lineHeight: 1,
          color: accent,
          fontVariantNumeric: 'tabular-nums',
          letterSpacing: '-0.04em'
        }}
      >
        {props.prefix || ''}
        {val}
        {props.suffix || ''}
      </div>
      {props.label && (
        <div style={{ fontSize: 36, fontWeight: 700, color: textColor, opacity: 0.85, marginTop: 16 }}>
          {props.label}
        </div>
      )}
    </div>
  );
}
