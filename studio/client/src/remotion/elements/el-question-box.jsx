import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';

export function QuestionBoxElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 14, stiffness: 160 } });
  const accent = palette[3] || '#3B82F6';

  return (
    <div
      style={{
        width: '100%',
        borderRadius: 34,
        overflow: 'hidden',
        boxShadow: '0 24px 60px rgba(0,0,0,0.45)',
        transform: `scale(${0.86 + 0.14 * s})`,
        opacity: s
      }}
    >
      <div
        style={{
          backgroundColor: accent,
          color: '#09090B',
          padding: '22px 34px',
          fontSize: 28,
          fontWeight: 900,
          textAlign: 'center'
        }}
      >
        {props.headerText || 'Duda de la comunidad'}
      </div>
      <div
        style={{
          backgroundColor: '#FFFFFF',
          color: '#111827',
          padding: '42px 38px',
          fontSize: 44,
          fontWeight: 800,
          lineHeight: 1.25,
          textAlign: 'center'
        }}
      >
        {props.questionText || '¿En qué momento del día conviene tomarlo?'}
      </div>
    </div>
  );
}
