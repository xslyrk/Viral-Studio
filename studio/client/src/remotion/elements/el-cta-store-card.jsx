import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';

export function CtaStoreCardElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardSpring = spring({ frame, fps, config: { damping: 16, stiffness: 130 } });
  const clickProgress = interpolate(frame, [20, 32, 38], [0, 1, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const btnScale = 1 - 0.06 * clickProgress;
  const cursorX = interpolate(frame, [10, 26], [220, 40], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const cursorY = interpolate(frame, [10, 26], [160, 24], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });

  const surface = palette[1] || '#131924';
  const textColor = palette[2] || '#FFFFFF';
  const accent = props.accentColor || palette[3] || '#FBBF24';

  return (
    <div
      style={{
        width: '100%',
        padding: '44px 40px',
        borderRadius: 38,
        backgroundColor: `${surface}F5`,
        border: `2.5px solid ${accent}80`,
        boxShadow: `0 28px 80px ${accent}30`,
        textAlign: 'center',
        position: 'relative',
        transform: `translateY(${(1 - cardSpring) * 45}px)`,
        opacity: cardSpring
      }}
    >
      <div style={{ fontSize: 24, fontWeight: 800, letterSpacing: '0.1em', color: accent, marginBottom: 14 }}>
        {props.brandLabel || 'TIENDA OFICIAL'}
      </div>
      <div style={{ fontSize: 50, fontWeight: 900, color: textColor, marginBottom: 30 }}>
        {props.productTitle || 'Producto'}
      </div>
      <div
        style={{
          position: 'relative',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          width: '100%',
          height: 112,
          borderRadius: 28,
          backgroundColor: accent,
          color: '#09090B',
          fontSize: 38,
          fontWeight: 900,
          transform: `scale(${btnScale})`
        }}
      >
        <span>{props.buttonText || 'Ver en tienda online'}</span>
        {/* Animated Vector Cursor */}
        <svg
          width="54"
          height="54"
          viewBox="0 0 24 24"
          style={{
            position: 'absolute',
            right: '24%',
            bottom: -14,
            transform: `translate(${cursorX}px, ${cursorY}px) scale(${1 - 0.15 * clickProgress})`,
            filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.5))'
          }}
        >
          <path
            d="M5 3L19 12L12 14L9 21L5 3Z"
            fill="#FFFFFF"
            stroke="#09090B"
            strokeWidth="1.8"
          />
        </svg>
      </div>
    </div>
  );
}
