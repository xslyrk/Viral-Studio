import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';

export function RorFlyStepCardElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 17, stiffness: 140 } });
  const fillProg = spring({ frame: Math.max(0, frame - 6), fps, config: { damping: 20, stiffness: 70 } });

  const accent = props.accentColor || palette[3] || '#D6453A';
  const ink = palette[2] || '#1E1E1E';
  const surface = palette[1] || '#FFFFFF';
  const trackBg = palette[0] || '#FAF6F0';
  const targetNum = Number(props.targetAmount) || 1.0;
  const currentNum = (targetNum * fillProg).toFixed(1);
  const unit = props.unit || 'oz';

  return (
    <div
      style={{
        width: '100%',
        padding: '34px 38px',
        borderRadius: 24,
        backgroundColor: surface,
        border: `3.5px solid ${ink}`,
        boxShadow: `8px 8px 0px ${ink}`,
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
        textAlign: 'left',
        transform: `translateY(${(1 - enter) * 28}px)`,
        opacity: enter
      }}
    >
      <div style={{ fontSize: 22, fontWeight: 800, letterSpacing: '0.08em', color: accent }}>
        {props.stepLabel || 'STEP 2 OF 6'}
      </div>

      <div
        style={{
          fontSize: 64,
          fontWeight: 900,
          lineHeight: 1.0,
          color: accent,
          WebkitTextStroke: `5px ${ink}`,
          paintOrder: 'stroke fill',
          textShadow: `3px 4px 0px ${ink}`
        }}
      >
        {props.measureHeadline || '10 G'}
      </div>

      <div style={{ fontSize: 42, fontWeight: 900, color: ink, letterSpacing: '-0.02em' }}>
        {props.concept || 'BIOPÉPTIDOS'}
      </div>

      {props.detail && (
        <div style={{ fontSize: 26, fontWeight: 600, color: `${ink}BF`, marginBottom: 8 }}>
          {props.detail}
        </div>
      )}

      {/* Ink-bordered animated progress meter */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 4 }}>
        <div
          style={{
            flex: 1,
            height: 22,
            borderRadius: 999,
            border: `2.5px solid ${ink}`,
            backgroundColor: trackBg,
            overflow: 'hidden',
            padding: 2
          }}
        >
          <div
            style={{
              width: `${Math.round(fillProg * 100)}%`,
              height: '100%',
              borderRadius: 999,
              backgroundColor: accent
            }}
          />
        </div>
        <span style={{ fontSize: 24, fontWeight: 800, color: ink, fontVariantNumeric: 'tabular-nums' }}>
          {currentNum} / {targetNum.toFixed(1)} {unit}
        </span>
      </div>
    </div>
  );
}
