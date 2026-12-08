import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';

export function AnimatedBarsElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = spring({ frame, fps, config: { damping: 18, stiffness: 100 } });
  const surface = palette[1] || '#131924';
  const textColor = palette[2] || '#FFFFFF';
  const accent = palette[3] || '#FBBF24';
  const alertColor = palette[4] || '#FF5A4E';
  const v1 = Math.min(100, Math.max(5, Number(props.bar1Value) || 22));
  const v2 = Math.min(100, Math.max(5, Number(props.bar2Value) || 88));

  return (
    <div
      style={{
        width: '100%',
        padding: '38px 42px',
        borderRadius: 36,
        backgroundColor: `${surface}EE`,
        border: `2px solid ${accent}40`,
        display: 'flex',
        flexDirection: 'column',
        gap: 24
      }}
    >
      {props.title && <div style={{ fontSize: 36, fontWeight: 900, color: textColor }}>{props.title}</div>}

      {[
        { label: props.bar1Label || 'Tradicional', val: v1, color: alertColor },
        { label: props.bar2Label || 'Optimizado', val: v2, color: accent }
      ].map((b, i) => (
        <div key={i} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 30, fontWeight: 700, color: textColor }}>
            <span>{b.label}</span>
            <span style={{ color: b.color, fontVariantNumeric: 'tabular-nums' }}>
              {Math.round(b.val * p)}%
            </span>
          </div>
          <div style={{ width: '100%', height: 28, borderRadius: 999, backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' }}>
            <div
              style={{
                width: `${Math.round(b.val * p)}%`,
                height: '100%',
                backgroundColor: b.color,
                borderRadius: 999
              }}
            />
          </div>
        </div>
      ))}
    </div>
  );
}
