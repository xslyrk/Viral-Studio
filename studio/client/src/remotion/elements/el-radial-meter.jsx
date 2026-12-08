import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';
import { getSpringConfig } from '../utils';

export function RadialMeterElement({ props, palette, motionPreset }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const progress = spring({ frame, fps, config: getSpringConfig(motionPreset) });
  const target = Math.min(100, Math.max(1, Number(props.percent) || 87));
  const currentPct = Math.round(target * progress);
  const accent = props.accentColor || palette[3] || '#10B981';
  const textColor = palette[2] || '#FFFFFF';
  const surface = palette[1] || '#131924';

  const r = 135;
  const circ = 2 * Math.PI * r;
  const dashOffset = circ * (1 - currentPct / 100);

  return (
    <div
      style={{
        width: '100%',
        padding: '40px 36px',
        borderRadius: 36,
        backgroundColor: `${surface}EC`,
        border: `2px solid ${accent}45`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 20,
        textAlign: 'center'
      }}
    >
      <div style={{ position: 'relative', width: 320, height: 320, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <svg width="320" height="320" viewBox="0 0 320 320" style={{ transform: 'rotate(-90deg)' }}>
          <circle cx="160" cy="160" r={r} fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="24" />
          <circle
            cx="160"
            cy="160"
            r={r}
            fill="none"
            stroke={accent}
            strokeWidth="24"
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={dashOffset}
          />
        </svg>
        <div
          style={{
            position: 'absolute',
            fontSize: 82,
            fontWeight: 900,
            color: textColor,
            fontVariantNumeric: 'tabular-nums'
          }}
        >
          {currentPct}%
        </div>
      </div>

      <div style={{ fontSize: 42, fontWeight: 900, color: textColor }}>
        {props.label || 'Tasa de absorción'}
      </div>
      {props.sublabel && (
        <div style={{ fontSize: 28, fontWeight: 500, color: textColor, opacity: 0.72 }}>
          {props.sublabel}
        </div>
      )}
    </div>
  );
}
