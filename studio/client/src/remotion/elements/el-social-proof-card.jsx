import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';
import { getSpringConfig } from '../utils';

export function SocialProofCardElement({ props, palette, motionPreset }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cardSpring = spring({ frame, fps, config: getSpringConfig(motionPreset) });
  const surface = palette[1] || '#131924';
  const textColor = palette[2] || '#FFFFFF';
  const accent = props.accentColor || palette[3] || '#FBBF24';
  const stars = Math.min(5, Math.max(1, Number(props.stars) || 5));

  return (
    <div
      style={{
        width: '100%',
        padding: '38px 42px',
        borderRadius: 34,
        backgroundColor: `${surface}F0`,
        border: `1.5px solid ${accent}45`,
        boxShadow: '0 24px 64px rgba(0,0,0,0.45)',
        display: 'flex',
        flexDirection: 'column',
        gap: 18,
        transform: `translateY(${(1 - cardSpring) * 30}px)`,
        opacity: cardSpring
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
        <div style={{ display: 'flex', gap: 8 }}>
          {Array.from({ length: stars }).map((_, idx) => {
            const st = spring({ frame: Math.max(0, frame - idx * 3), fps, config: { damping: 14, stiffness: 200 } });
            return (
              <span
                key={idx}
                style={{
                  fontSize: 38,
                  color: accent,
                  transform: `scale(${st})`,
                  display: 'inline-block'
                }}
              >
                ★
              </span>
            );
          })}
        </div>
        <span
          style={{
            padding: '8px 18px',
            borderRadius: 999,
            backgroundColor: '#10B98122',
            color: '#10B981',
            fontSize: 22,
            fontWeight: 800
          }}
        >
          ✓ {props.verifiedLabel || 'Compra verificada'}
        </span>
      </div>

      <div style={{ fontSize: 38, fontWeight: 700, color: textColor, lineHeight: 1.35 }}>
        “{props.quote || 'Noté mi piel mucho más hidratada y firme desde el primer mes.'}”
      </div>

      <div style={{ fontSize: 26, fontWeight: 600, color: textColor, opacity: 0.65 }}>
        — {props.authorName || 'Camila R.'}
      </div>
    </div>
  );
}
