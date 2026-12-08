import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';

export function RorFlyInkTitleElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const pop = spring({ frame, fps, config: { damping: 14, stiffness: 170 } });
  const accent = props.accentColor || palette[3] || '#D6453A';
  const ink = props.inkColor || palette[2] || '#1E1E1E';
  const subParts = String(props.subtitle || 'desde adentro · constante · medible')
    .split('·')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div
      style={{
        width: '100%',
        textAlign: 'center',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 14,
        transform: `translateY(${(1 - pop) * -22}px) scale(${0.9 + 0.1 * pop})`,
        opacity: pop
      }}
    >
      <div
        style={{
          fontSize: Number(props.fontSize) || 88,
          fontWeight: 900,
          letterSpacing: '0.02em',
          lineHeight: 1.04,
          color: accent,
          WebkitTextStroke: `5px ${ink}`,
          paintOrder: 'stroke fill',
          textShadow: `4px 5px 0px ${ink}`
        }}
      >
        {props.title || 'FÓRMULA PURA'}
      </div>

      {subParts.length > 0 && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexWrap: 'wrap',
            gap: 14,
            fontSize: 30,
            fontWeight: 700,
            color: palette[2] || '#5C554E',
            opacity: 0.8
          }}
        >
          {subParts.map((part, idx) => (
            <React.Fragment key={idx}>
              {idx > 0 && <span style={{ opacity: 0.55 }}>·</span>}
              <span>{part}</span>
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}
