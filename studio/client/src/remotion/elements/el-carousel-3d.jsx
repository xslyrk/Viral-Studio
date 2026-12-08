import React from 'react';
import { Img, useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { getSpringConfig, resolveMediaUrl } from '../utils';

/**
 * Carrusel Curvo 3D con Reflejo en Piso (inspirado en twoclipping-000267).
 */
export function Carousel3dElement({
  props,
  fallbackImageUrl,
  palette,
  mediaBaseUrl,
  motionPreset,
  durationInFrames = 90
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrance = spring({ frame, fps, config: getSpringConfig(motionPreset) });

  const surface = palette[1] || '#141418';
  const textColor = palette[2] || '#FFFFFF';
  const accent = props.accentColor || palette[3] || '#10B981';
  const imgSrc = resolveMediaUrl(props.cardImageUrl || fallbackImageUrl || '', mediaBaseUrl);

  const items = [
    props.item1Label || 'Dosis 1',
    props.item2Label || 'Hidratación',
    props.item3Label || 'Firmeza',
    props.item4Label || 'Elasticidad',
    props.item5Label || 'Resultados'
  ];

  const speed = Number(props.orbitSpeed) || 1;
  const baseProgress = (frame / Math.max(30, durationInFrames)) * speed;
  const activeCount = Math.min(items.length, Math.max(1, Math.round(interpolate(entrance, [0, 1], [1, items.length]))));

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
      {/* Encabezado contador */}
      <div style={{ textAlign: 'center', opacity: entrance }}>
        <div style={{ fontSize: 22, fontWeight: 700, letterSpacing: '0.1em', color: accent, textTransform: 'uppercase' }}>
          {props.counterLabel || `VALIDANDO ${activeCount} / ${items.length}`}
        </div>
        <div style={{ fontSize: 44, fontWeight: 900, color: textColor, marginTop: 6 }}>
          {props.headline || 'Evidencia real en cada toma'}
        </div>
      </div>

      {/* Escenario 3D curvo + reflejo inferior */}
      <div
        style={{
          position: 'relative',
          width: '100%',
          height: 540,
          perspective: 1100,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {items.map((label, idx) => {
          const offset = idx - items.length / 2 + 0.5;
          const phaseShift = Math.sin(baseProgress * Math.PI * 2) * 0.55;
          const angleDeg = (offset - phaseShift) * 26;
          const rad = (angleDeg * Math.PI) / 180;
          const tx = Math.sin(rad) * 390;
          const tz = (Math.cos(rad) - 1) * 290;
          const cardOpacity = Math.max(0.28, 1 - Math.abs(angleDeg) / 78) * entrance;
          const isFocus = Math.abs(angleDeg) < 16;

          return (
            <div
              key={idx}
              style={{
                position: 'absolute',
                width: 240,
                height: 390,
                transform: `translateX(${tx.toFixed(1)}px) translateZ(${tz.toFixed(1)}px) rotateY(${(-angleDeg * 0.72).toFixed(1)}deg)`,
                opacity: cardOpacity,
                zIndex: isFocus ? 10 : Math.round(10 - Math.abs(angleDeg) / 10)
              }}
            >
              {/* Tarjeta principal */}
              <div
                style={{
                  width: '100%',
                  height: '100%',
                  borderRadius: 28,
                  backgroundColor: surface,
                  border: isFocus ? `3px solid ${accent}` : `1.5px solid ${textColor}24`,
                  boxShadow: isFocus ? `0 26px 64px ${accent}38` : '0 14px 34px rgba(0,0,0,0.35)',
                  padding: 18,
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  overflow: 'hidden'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: 18, fontWeight: 800, color: accent }}>0{idx + 1}</span>
                  <span
                    style={{
                      width: 10,
                      height: 10,
                      borderRadius: '50%',
                      backgroundColor: isFocus ? accent : `${textColor}30`
                    }}
                  />
                </div>

                <div
                  style={{
                    flex: 1,
                    margin: '12px 0',
                    borderRadius: 18,
                    backgroundColor: `${accent}14`,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    overflow: 'hidden',
                    padding: 10
                  }}
                >
                  {imgSrc ? (
                    <Img src={imgSrc} style={{ width: '100%', height: '100%', objectFit: 'contain' }} />
                  ) : (
                    <span style={{ fontSize: 56, fontWeight: 900, color: accent, opacity: 0.7 }}>
                      {idx + 1}
                    </span>
                  )}
                </div>

                <div style={{ fontSize: 25, fontWeight: 800, color: textColor, textAlign: 'center' }}>
                  {label}
                </div>
              </div>

              {/* Reflejo inferior en suelo */}
              <div
                style={{
                  position: 'absolute',
                  top: '104%',
                  left: 0,
                  right: 0,
                  height: 95,
                  borderRadius: 24,
                  background: `linear-gradient(180deg, ${isFocus ? accent : surface}35 0%, transparent 100%)`,
                  transform: 'scaleY(-1)',
                  opacity: 0.45,
                  pointerEvents: 'none'
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
