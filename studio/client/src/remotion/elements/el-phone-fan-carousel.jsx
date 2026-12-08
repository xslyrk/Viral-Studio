import React from 'react';
import { Img, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { getSpringConfig, resolveMediaUrl } from '../utils';

/**
 * Abanico Vertical 9:16 con Cifra Hero y 3 Tarjetas Etiquetadas (inspirado en redpersongpt-284430).
 */
export function PhoneFanCarouselElement({ props, fallbackImageUrl, palette, mediaBaseUrl, motionPreset }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cfg = getSpringConfig(motionPreset);

  const headerSpring = spring({ frame, fps, config: cfg });
  const fanSpring = spring({ frame: Math.max(0, frame - 8), fps, config: cfg });

  const targetCount = Number(props.heroNumber) || 63;
  const startCount = Math.max(1, Math.round(targetCount * 0.72));
  const displayCount = Math.round(
    interpolate(frame, [0, 22], [startCount, targetCount], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp'
    })
  );

  const surface = palette[1] || '#FFFFFF';
  const textColor = palette[2] || '#111111';
  const accent = props.accentColor || palette[3] || '#B95043';

  const cards = [
    {
      tag: props.card1Tag || 'Antes',
      title: props.card1Title || 'Desgaste invisible',
      img: resolveMediaUrl(props.card1Image || fallbackImageUrl || '', mediaBaseUrl),
      rot: -10 * fanSpring,
      tx: -230 * fanSpring,
      ty: 28 * fanSpring,
      scale: 0.88,
      z: 1
    },
    {
      tag: props.card2Tag || 'Mecanismo',
      title: props.card2Title || 'Absorción celular',
      img: resolveMediaUrl(props.card2Image || fallbackImageUrl || '', mediaBaseUrl),
      rot: 0,
      tx: 0,
      ty: 0,
      scale: 1.04,
      z: 3
    },
    {
      tag: props.card3Tag || 'Resultado',
      title: props.card3Title || 'Firmeza visible',
      img: resolveMediaUrl(props.card3Image || fallbackImageUrl || '', mediaBaseUrl),
      rot: 10 * fanSpring,
      tx: 230 * fanSpring,
      ty: 28 * fanSpring,
      scale: 0.88,
      z: 2
    }
  ];

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 36 }}>
      {/* Lockup superior: Cifra + Titular */}
      <div
        style={{
          textAlign: 'center',
          transform: `translateY(${(1 - headerSpring) * 20}px)`,
          opacity: headerSpring
        }}
      >
        <div
          style={{
            fontSize: 106,
            fontWeight: 900,
            lineHeight: 0.95,
            fontVariantNumeric: 'tabular-nums',
            color: accent
          }}
        >
          {displayCount}
        </div>
        <div style={{ fontSize: 44, fontWeight: 900, color: textColor, marginTop: 8, lineHeight: 1.12 }}>
          {props.headline || 'Tu fórmula en cada escena.'}
        </div>
        {props.heroLabel && (
          <div style={{ fontSize: 24, fontWeight: 600, color: textColor, opacity: 0.68, marginTop: 8 }}>
            {props.heroLabel}
          </div>
        )}
      </div>

      {/* Abanico de 3 pantallas/tarjetas 9:16 con píldoras flotantes */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 620,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {cards.map((c, idx) => (
          <div
            key={idx}
            style={{
              position: 'absolute',
              width: 310,
              height: 510,
              borderRadius: 34,
              backgroundColor: surface,
              border: idx === 1 ? `3px solid ${accent}` : `2px solid ${textColor}22`,
              boxShadow: idx === 1 ? '0 30px 70px rgba(0,0,0,0.35)' : '0 18px 40px rgba(0,0,0,0.2)',
              transform: `translate(${c.tx}px, ${c.ty}px) rotate(${c.rot}deg) scale(${c.scale * (0.8 + 0.2 * fanSpring)})`,
              opacity: fanSpring,
              zIndex: c.z,
              display: 'flex',
              flexDirection: 'column',
              overflow: 'visible',
              padding: 16
            }}
          >
            {/* Píldora flotante sobre la tarjeta */}
            <div
              style={{
                position: 'absolute',
                top: -22,
                left: '50%',
                transform: 'translateX(-50%)',
                padding: '7px 16px',
                borderRadius: 999,
                backgroundColor: '#FFFFFF',
                color: '#111111',
                fontSize: 20,
                fontWeight: 800,
                whiteSpace: 'nowrap',
                boxShadow: '0 8px 20px rgba(0,0,0,0.18)',
                display: 'inline-flex',
                alignItems: 'center',
                gap: 8
              }}
            >
              <span style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: accent }} />
              <span>{c.tag}</span>
            </div>

            {/* Cuerpo visual de tarjeta / producto */}
            <div
              style={{
                flex: 1,
                borderRadius: 22,
                backgroundColor: `${accent}14`,
                overflow: 'hidden',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: 14
              }}
            >
              {c.img ? (
                <Img src={c.img} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
              ) : (
                <div
                  style={{
                    width: 96,
                    height: 96,
                    borderRadius: 24,
                    backgroundColor: `${accent}28`,
                    border: `2px solid ${accent}60`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: 38,
                    fontWeight: 900,
                    color: accent
                  }}
                >
                  0{idx + 1}
                </div>
              )}
            </div>

            <div
              style={{
                marginTop: 14,
                fontSize: 25,
                fontWeight: 800,
                color: textColor,
                textAlign: 'center',
                lineHeight: 1.2
              }}
            >
              {c.title}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
