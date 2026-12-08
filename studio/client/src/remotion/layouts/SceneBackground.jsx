import React from 'react';
import { AbsoluteFill, useCurrentFrame } from 'remotion';
import { isLightHexColor } from '../utils';

export function SceneBackground({ layoutVariant = 'ui-morph', palette = [] }) {
  const frame = useCurrentFrame();
  const bg = palette[0] || '#080B10';
  const surface = palette[1] || '#131924';
  const ink = palette[2] || '#1E1E1E';
  const accent1 = palette[3] || '#FBBF24';
  const accent2 = palette[4] || '#FF5A4E';
  const isLight = isLightHexColor(bg);
  const drift = Math.sin(frame / 30) * 18;

  return (
    <AbsoluteFill style={{ backgroundColor: bg, overflow: 'hidden' }}>
      {/* Ambient Radial Glow */}
      <div
        style={{
          position: 'absolute',
          top: -180 + drift,
          left: -120,
          width: 780,
          height: 780,
          borderRadius: '9999px',
          background: `radial-gradient(circle, ${accent1}${isLight ? '14' : '24'} 0%, transparent 70%)`,
          filter: 'blur(40px)'
        }}
      />
      <div
        style={{
          position: 'absolute',
          bottom: -200 - drift,
          right: -140,
          width: 820,
          height: 820,
          borderRadius: '9999px',
          background: `radial-gradient(circle, ${accent2}${isLight ? '10' : '20'} 0%, transparent 70%)`,
          filter: 'blur(50px)'
        }}
      />

      {/* Technical Grid / Editorial Pattern */}
      {(layoutVariant === 'data-grid' || layoutVariant === 'flow-nodes' || layoutVariant === 'showcase-3d') && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            backgroundImage: `linear-gradient(to right, ${accent1}10 1px, transparent 1px), linear-gradient(to bottom, ${accent1}10 1px, transparent 1px)`,
            backgroundSize: '72px 72px',
            opacity: 0.55
          }}
        />
      )}

      {layoutVariant === 'step-container' && (
        <div
          style={{
            position: 'absolute',
            inset: 44,
            borderRadius: 42,
            border: `3px solid ${isLight ? `${ink}22` : `${ink}26`}`,
            backgroundColor: isLight ? `${surface}38` : `${surface}40`
          }}
        />
      )}

      {layoutVariant === 'collage-manifesto' && (
        <div
          style={{
            position: 'absolute',
            top: 220,
            right: -60,
            width: 340,
            height: 76,
            backgroundColor: accent1,
            transform: 'rotate(14deg)',
            opacity: 0.22
          }}
        />
      )}

      {layoutVariant === 'split-contrast' && (
        <div
          style={{
            position: 'absolute',
            top: '50%',
            left: 60,
            right: 60,
            height: 2,
            background: `linear-gradient(90deg, transparent, ${accent1}50, transparent)`
          }}
        />
      )}
    </AbsoluteFill>
  );
}
