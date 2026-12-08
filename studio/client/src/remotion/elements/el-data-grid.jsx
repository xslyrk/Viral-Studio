import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';

export function DataGridElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const rows = Math.min(10, Math.max(2, Number(props.rows) || 5));
  const cols = Math.min(12, Math.max(4, Number(props.cols) || 10));
  const total = rows * cols;
  const litTarget = Math.min(total, Math.max(1, Number(props.litCount) || 32));
  const litColor = props.litColor || palette[3] || '#FBBF24';
  const alertColor = props.alertColor || palette[4] || '#FF5A4E';
  const surface = palette[1] || '#131924';
  const textColor = palette[2] || '#FFFFFF';

  const progress = spring({ frame, fps, config: { damping: 18, stiffness: 80 } });
  const visibleLit = Math.round(litTarget * progress);

  return (
    <div
      style={{
        width: '100%',
        padding: '38px 40px',
        borderRadius: 36,
        backgroundColor: `${surface}F2`,
        border: `2px solid ${litColor}40`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 24
      }}
    >
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: `repeat(${cols}, 1fr)`,
          gap: 12,
          width: '100%'
        }}
      >
        {Array.from({ length: total }).map((_, idx) => {
          const isLit = idx < visibleLit;
          const isOffZone = idx >= litTarget;
          return (
            <div
              key={idx}
              style={{
                aspectRatio: '1 / 1',
                borderRadius: 10,
                backgroundColor: isLit
                  ? litColor
                  : isOffZone
                  ? `${alertColor}35`
                  : 'rgba(255,255,255,0.08)',
                border: isOffZone ? `1.5px solid ${alertColor}70` : '1px solid rgba(255,255,255,0.1)',
                boxShadow: isLit ? `0 0 14px ${litColor}55` : 'none'
              }}
            />
          );
        })}
      </div>

      {props.caption && (
        <div
          style={{
            fontSize: 30,
            fontWeight: 700,
            color: textColor,
            opacity: 0.85,
            fontFamily: 'monospace'
          }}
        >
          {props.caption}
        </div>
      )}
    </div>
  );
}
