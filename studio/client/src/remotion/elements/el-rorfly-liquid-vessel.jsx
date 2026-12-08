import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';

export function RorFlyLiquidVesselElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const fillProg = spring({ frame: Math.max(0, frame - 4), fps, config: { damping: 20, stiffness: 55 } });
  const pourAlpha = interpolate(frame, [0, 8, 55, 70], [0, 1, 1, 0], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });

  const accent = props.accentColor || palette[3] || '#D6453A';
  const secondaryLiquid = props.baseLiquidColor || '#CFE6EE';
  const ink = palette[2] || '#1E1E1E';
  const surface = palette[1] || '#FFFFFF';
  const kickerColor = props.kickerColor || palette[3] || accent;
  const fillPct = Math.min(0.86, Math.max(0.18, (Number(props.fillPercent) || 68) / 100)) * fillProg;

  const liquidHeight = Math.round(250 * fillPct);
  const liquidTopY = 300 - liquidHeight;
  const waveOffset = Math.sin(frame / 5) * 6;

  return (
    <div
      style={{
        width: '100%',
        padding: '24px 32px',
        borderRadius: 28,
        backgroundColor: surface,
        border: `2.5px solid ${ink}`,
        boxShadow: `5px 5px 0px ${ink}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 24
      }}
    >
      <svg width="375" height="330" viewBox="0 0 375 330" style={{ flexShrink: 0, overflow: 'visible' }}>
        {/* Pour stream from top-left */}
        <path
          d={`M 20 12 Q 115 45 128 ${Math.max(85, liquidTopY)}`}
          fill="none"
          stroke={accent}
          strokeWidth="12"
          strokeLinecap="round"
          opacity={pourAlpha}
        />
        <path
          d={`M 20 12 Q 115 45 128 ${Math.max(85, liquidTopY)}`}
          fill="none"
          stroke={ink}
          strokeWidth="2.5"
          strokeLinecap="round"
          opacity={pourAlpha}
        />

        {/* Glass silhouette */}
        <defs>
          <clipPath id="vessel-clip">
            <polygon points="62,55 238,55 218,302 82,302" />
          </clipPath>
        </defs>

        <g clipPath="url(#vessel-clip)">
          <rect x="60" y="55" width="180" height="250" fill={secondaryLiquid} opacity="0.45" />
          {/* Animated liquid level + sinusoidal wave */}
          <path
            d={`M 55 ${liquidTopY} Q 150 ${liquidTopY + waveOffset} 245 ${liquidTopY} L 245 315 L 55 315 Z`}
            fill={accent}
            opacity="0.88"
          />
          {/* Floating ice/crystal blocks inside */}
          <rect x="102" y="210" width="44" height="44" rx="10" fill="#FFFFFF" fillOpacity="0.6" stroke={ink} strokeWidth="2.2" transform="rotate(-12 124 232)" />
          <rect x="152" y="220" width="42" height="42" rx="10" fill="#FFFFFF" fillOpacity="0.55" stroke={ink} strokeWidth="2.2" transform="rotate(16 173 241)" />
        </g>

        {/* Glass outline */}
        <polygon points="62,55 238,55 218,302 82,302" fill="none" stroke={ink} strokeWidth="4" strokeLinejoin="round" />
        <ellipse cx="150" cy="55" rx="88" ry="12" fill="none" stroke={ink} strokeWidth="3.5" />

        {/* Technical side measurement mark */}
        <line x1="234" y1={liquidTopY} x2="258" y2={liquidTopY} stroke={ink} strokeWidth="2.5" strokeDasharray="5 4" />
        <text x="264" y={liquidTopY + 7} fontSize="20" fontWeight="800" fill={kickerColor}>
          {props.levelMark || '1 dose'}
        </text>
      </svg>

      <div style={{ flex: 1, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ fontSize: 22, fontWeight: 800, color: kickerColor, letterSpacing: '0.08em' }}>
          {props.kicker || 'PROCESO EN CAPAS'}
        </span>
        <div style={{ fontSize: 42, fontWeight: 900, color: ink, lineHeight: 1.12 }}>
          {props.label || 'Absorción progresiva'}
        </div>
        <div style={{ fontSize: 28, fontWeight: 600, color: `${ink}BF`, lineHeight: 1.35 }}>
          {props.caption || 'Cada paso suma sobre el anterior sin cortes bruscos.'}
        </div>
      </div>
    </div>
  );
}
