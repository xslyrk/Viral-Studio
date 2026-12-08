import React from 'react';
import { Img, useCurrentFrame, useVideoConfig, spring } from 'remotion';
import { resolveMediaUrl } from '../utils';

export function ProductShowcaseElement({ props, fallbackImageUrl, palette, mediaBaseUrl }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const enter = spring({ frame, fps, config: { damping: 15, stiffness: 130 } });
  const floatY = Math.sin(frame / 18) * 10;
  const imgSrc = resolveMediaUrl(props.imageUrl || fallbackImageUrl || '', mediaBaseUrl);
  const surface = palette[1] || '#131924';
  const textColor = palette[2] || '#FFFFFF';
  const accent = palette[3] || '#FBBF24';

  return (
    <div
      style={{
        width: '100%',
        padding: '38px 42px',
        borderRadius: 40,
        backgroundColor: `${surface}EE`,
        border: `2px solid ${accent}55`,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: 22,
        transform: `translateY(${(1 - enter) * 40 + floatY}px)`,
        opacity: enter,
        boxShadow: `0 25px 70px ${accent}25`
      }}
    >
      {props.badge && (
        <span
          style={{
            padding: '10px 24px',
            borderRadius: 999,
            backgroundColor: `${accent}25`,
            color: accent,
            fontSize: 24,
            fontWeight: 800,
            letterSpacing: '0.08em'
          }}
        >
          {props.badge}
        </span>
      )}

      {imgSrc ? (
        <Img
          src={imgSrc}
          style={{
            width: 420,
            height: 420,
            objectFit: 'contain',
            borderRadius: 28
          }}
        />
      ) : (
        <div
          style={{
            width: 340,
            height: 340,
            borderRadius: 36,
            background: `linear-gradient(135deg, ${accent}33, ${accent}11)`,
            border: `2px dashed ${accent}80`,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: textColor,
            padding: 24,
            textAlign: 'center'
          }}
        >
          <div style={{ fontSize: 36, fontWeight: 900, color: accent }}>PRODUCTO</div>
          <div style={{ fontSize: 24, opacity: 0.75, marginTop: 10 }}>
            Sube la foto en la Ficha del Producto para verla aquí
          </div>
        </div>
      )}

      <div style={{ textAlign: 'center' }}>
        <div style={{ fontSize: 48, fontWeight: 900, color: textColor }}>
          {props.productTitle || 'Producto'}
        </div>
        {props.caption && (
          <div style={{ fontSize: 30, color: textColor, opacity: 0.72, marginTop: 8 }}>
            {props.caption}
          </div>
        )}
      </div>
    </div>
  );
}
