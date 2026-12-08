import React from 'react';
import { Img, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { getSpringConfig, resolveMediaUrl } from '../utils';

export function ClipRevealMaskElement({ props, fallbackImageUrl, palette, mediaBaseUrl, motionPreset }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: Math.max(0, frame - 3), fps, config: getSpringConfig(motionPreset) });
  const subSpring = spring({ frame: Math.max(0, frame - 9), fps, config: getSpringConfig(motionPreset) });

  // Blur-before-move choreography: backdrop settles before crisp reveal
  const blurPx = interpolate(frame, [0, 8], [8, 0], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const pctHidden = Math.round((1 - s) * 100);
  const dir = props.direction || 'bottom';
  const clipPath =
    dir === 'left'
      ? `inset(0 ${pctHidden}% 0 0)`
      : dir === 'center'
      ? `inset(${Math.round(pctHidden / 2)}% 0 ${Math.round(pctHidden / 2)}% 0)`
      : `inset(${pctHidden}% 0 0 0)`;

  const imgSrc = resolveMediaUrl(props.imageUrl || fallbackImageUrl || '', mediaBaseUrl);
  const surface = palette[1] || '#131924';
  const textColor = palette[2] || '#FFFFFF';
  const accent = props.accentColor || palette[3] || '#38BDF8';

  return (
    <div
      style={{
        width: '100%',
        padding: '38px 40px',
        borderRadius: 36,
        backgroundColor: `${surface}F2`,
        border: `2px solid ${accent}50`,
        clipPath,
        filter: `blur(${blurPx.toFixed(1)}px)`,
        display: 'flex',
        flexDirection: 'column',
        gap: 20,
        boxShadow: `0 24px 70px ${accent}22`
      }}
    >
      <div
        style={{
          fontSize: 24,
          fontWeight: 800,
          letterSpacing: '0.12em',
          color: accent,
          textTransform: 'uppercase'
        }}
      >
        {props.kicker || 'REVELACIÓN CLAVE'}
      </div>

      {imgSrc && (
        <Img
          src={imgSrc}
          style={{
            width: '100%',
            height: 360,
            objectFit: 'contain',
            borderRadius: 24,
            backgroundColor: 'rgba(0,0,0,0.22)'
          }}
        />
      )}

      <div
        style={{
          fontSize: 52,
          fontWeight: 900,
          lineHeight: 1.15,
          color: textColor,
          transform: `translateY(${(1 - subSpring) * 18}px)`,
          opacity: subSpring
        }}
      >
        {props.headline || 'Biopéptidos que sí cruzan la barrera'}
      </div>
    </div>
  );
}
