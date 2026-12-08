import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';

export function SplitComparisonElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const leftSpring = spring({ frame, fps, config: { damping: 16, stiffness: 150 } });
  const rightSpring = spring({ frame: Math.max(0, frame - 8), fps, config: { damping: 16, stiffness: 150 } });
  const surface = palette[1] || '#131924';
  const textColor = palette[2] || '#FFFFFF';
  const goodColor = '#10B981';
  const badColor = palette[4] || '#FF5A4E';

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 26 }}>
      <div
        style={{
          padding: '34px 40px',
          borderRadius: 32,
          backgroundColor: `${surface}F0`,
          border: `2px solid ${badColor}70`,
          transform: `translateX(${(1 - leftSpring) * -50}px)`,
          opacity: leftSpring
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 900, color: badColor, marginBottom: 12 }}>
          {props.leftLabel || '✗ LO COMÚN'}
        </div>
        <div style={{ fontSize: 38, fontWeight: 700, color: textColor, lineHeight: 1.3 }}>
          {props.leftText || 'Soluciones superficiales'}
        </div>
      </div>

      <div
        style={{
          padding: '34px 40px',
          borderRadius: 32,
          backgroundColor: `${surface}F0`,
          border: `2px solid ${goodColor}80`,
          transform: `translateX(${(1 - rightSpring) * 50}px)`,
          opacity: rightSpring
        }}
      >
        <div style={{ fontSize: 28, fontWeight: 900, color: goodColor, marginBottom: 12 }}>
          {props.rightLabel || '✓ MÉTODO REAL'}
        </div>
        <div style={{ fontSize: 38, fontWeight: 700, color: textColor, lineHeight: 1.3 }}>
          {props.rightText || 'Absorción y señal celular'}
        </div>
      </div>
    </div>
  );
}
