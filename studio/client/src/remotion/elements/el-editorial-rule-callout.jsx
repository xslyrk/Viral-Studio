import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { getSpringConfig } from '../utils';

export function EditorialRuleCalloutElement({ props, palette, motionPreset }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const ruleProgress = interpolate(frame, [0, 14], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  const textSpring = spring({ frame: Math.max(0, frame - 4), fps, config: getSpringConfig(motionPreset) });

  const surface = palette[1] || '#FFFDF8';
  const textColor = palette[2] || '#201914';
  const accent = props.accentColor || palette[3] || '#9B5B32';

  return (
    <div
      style={{
        width: '100%',
        padding: '44px 46px',
        borderRadius: 28,
        backgroundColor: surface,
        border: `1.5px solid ${accent}45`,
        boxShadow: '0 24px 60px rgba(0,0,0,0.16)',
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        textAlign: 'left'
      }}
    >
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 16 }}>
        <span
          style={{
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: '0.12em',
            color: accent,
            textTransform: 'uppercase'
          }}
        >
          {props.kicker || 'EVIDENCIA CLÍNICA'}
        </span>
        <span
          style={{
            fontSize: 44,
            fontWeight: 900,
            fontVariantNumeric: 'tabular-nums',
            color: accent,
            opacity: 0.85
          }}
        >
          {props.chapterNumber || '01'}
        </span>
      </div>

      {/* Animated editorial horizontal rule */}
      <div style={{ width: '100%', height: 3, backgroundColor: `${accent}25`, borderRadius: 4, overflow: 'hidden' }}>
        <div
          style={{
            width: `${Math.round(ruleProgress)}%`,
            height: '100%',
            backgroundColor: accent
          }}
        />
      </div>

      {/* Stable reading-hold headline & body */}
      <div style={{ transform: `translateY(${(1 - textSpring) * 16}px)`, opacity: textSpring }}>
        <div
          style={{
            fontSize: 50,
            fontWeight: 800,
            lineHeight: 1.16,
            color: textColor,
            marginBottom: 14
          }}
        >
          {props.headline || 'La constancia supera al exceso'}
        </div>
        <div
          style={{
            fontSize: 33,
            fontWeight: 500,
            lineHeight: 1.42,
            color: textColor,
            opacity: 0.78
          }}
        >
          {props.body || 'Una dosis diaria sostenida activa tus propias células sin picos vacíos.'}
        </div>
      </div>
    </div>
  );
}
