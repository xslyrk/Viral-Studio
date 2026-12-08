import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';

export function RorFlyTimelineStepperElement({ props, palette, durationInFrames = 90 }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const steps = String(props.stepsText || 'PREPARAR,MEDIR,MEZCLAR,ACTIVAR,CONSTANCIA')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 6);
  const accent = props.accentColor || palette[3] || '#D6453A';
  const ink = palette[2] || '#1E1E1E';
  const surface = palette[1] || '#FFFFFF';
  const railBg = `${ink}24`;
  const animEnd = Math.max(45, Math.round(durationInFrames * 0.72));
  const progress = interpolate(frame, [0, animEnd], [0, Math.max(0, steps.length - 1)], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });

  return (
    <div
      style={{
        width: '100%',
        padding: '24px 22px',
        borderRadius: 24,
        backgroundColor: surface,
        border: `2.5px solid ${ink}25`,
        display: 'flex',
        flexDirection: 'column',
        gap: 14
      }}
    >
      <div style={{ position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0 18px' }}>
        {/* Connecting base rail */}
        <div
          style={{
            position: 'absolute',
            left: 38,
            right: 38,
            top: '50%',
            height: 4,
            backgroundColor: railBg,
            transform: 'translateY(-50%)',
            zIndex: 0
          }}
        >
          <div
            style={{
              width: `${steps.length > 1 ? Math.round((progress / (steps.length - 1)) * 100) : 100}%`,
              height: '100%',
              backgroundColor: accent
            }}
          />
        </div>

        {steps.map((label, idx) => {
          const isCompleted = progress >= idx + 0.5;
          const isCurrent = Math.round(progress) === idx && !isCompleted;
          const pop = spring({
            frame: Math.max(0, frame - idx * 8),
            fps,
            config: { damping: 14, stiffness: 190 }
          });

          return (
            <div
              key={idx}
              style={{
                position: 'relative',
                zIndex: 2,
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 10,
                transform: `scale(${0.85 + 0.15 * pop})`
              }}
            >
              <div
                style={{
                  width: 56,
                  height: 56,
                  borderRadius: '50%',
                  backgroundColor: isCompleted ? accent : '#FFFFFF',
                  border: `3px solid ${isCompleted || isCurrent ? ink : `${ink}44`}`,
                  color: isCompleted ? '#FFFFFF' : isCurrent ? ink : `${ink}99`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: 26,
                  fontWeight: 900,
                  boxShadow: isCurrent ? `0 0 0 6px ${accent}30` : 'none'
                }}
              >
                {isCompleted ? '✓' : idx + 1}
              </div>
            </div>
          );
        })}
      </div>

      <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 6px' }}>
        {steps.map((label, idx) => {
          const active = progress >= idx - 0.3;
          return (
            <span
              key={idx}
              style={{
                flex: 1,
                textAlign: 'center',
                fontSize: 20,
                fontWeight: active ? 900 : 700,
                color: active ? accent : `${ink}99`,
                letterSpacing: '0.03em'
              }}
            >
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
