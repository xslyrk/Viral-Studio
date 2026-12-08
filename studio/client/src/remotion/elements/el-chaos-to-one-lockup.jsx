import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { getSpringConfig } from '../utils';

/**
 * Caos de Dolores → 1 Solución Limpia (inspirado en 0xfemyn-137833).
 */
export function ChaosToOneLockupElement({
  props,
  palette,
  motionPreset,
  durationInFrames = 90
}) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cfg = getSpringConfig(motionPreset);

  const switchFrame = Math.max(24, Math.round(durationInFrames * 0.46));
  const isPhaseTwo = frame >= switchFrame;

  const phase1Spring = spring({ frame, fps, config: cfg });
  const phase2Spring = spring({ frame: Math.max(0, frame - switchFrame), fps, config: cfg });

  const problemColor = props.problemColor || '#EF4444';
  const accent = props.accentColor || palette[3] || '#F97316';
  const textColor = palette[2] || '#FFFFFF';
  const surface = palette[1] || '#18181B';

  const rawTags = String(
    props.chaosTags ||
      'Piel opaca, Cero firmeza, Rutina larga, Cremas caras, Poca absorción, Falta constancia'
  )
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)
    .slice(0, 6);

  const pillPositions = [
    { top: -70, left: 20, rot: -6 },
    { top: -80, right: 20, rot: 5 },
    { top: 18, left: -10, rot: -4 },
    { top: 24, right: -10, rot: 7 },
    { bottom: -58, left: 30, rot: 4 },
    { bottom: -64, right: 30, rot: -5 }
  ];

  const driftY = Math.sin(frame / 10) * 6;

  if (!isPhaseTwo) {
    const fadeOut = interpolate(frame, [switchFrame - 8, switchFrame], [1, 0], {
      extrapolateLeft: 'clamp',
      extrapolateRight: 'clamp'
    });

    return (
      <div
        style={{
          position: 'relative',
          width: '100%',
          minHeight: 430,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: phase1Spring * fadeOut,
          transform: `scale(${0.92 + 0.08 * phase1Spring})`
        }}
      >
        {/* Nube de píldoras de dolor / fricción */}
        {rawTags.map((tag, i) => {
          const pos = pillPositions[i % pillPositions.length];
          return (
            <div
              key={i}
              style={{
                position: 'absolute',
                ...pos,
                padding: '10px 18px',
                borderRadius: 14,
                backgroundColor: surface,
                border: `1.5px solid ${problemColor}55`,
                color: textColor,
                fontSize: 22,
                fontWeight: 700,
                transform: `rotate(${pos.rot}deg) translateY(${i % 2 === 0 ? driftY : -driftY}px)`,
                boxShadow: '0 10px 28px rgba(0,0,0,0.28)',
                opacity: 0.92
              }}
            >
              • {tag}
            </div>
          );
        })}

        {/* Cifra problema central */}
        <div style={{ textAlign: 'center', zIndex: 2, padding: '20px 32px' }}>
          <div
            style={{
              fontSize: 142,
              fontWeight: 900,
              lineHeight: 0.92,
              color: problemColor,
              fontVariantNumeric: 'tabular-nums'
            }}
          >
            {props.problemNumber || '12'}
          </div>
          <div style={{ fontSize: 38, fontWeight: 800, color: textColor, marginTop: 12 }}>
            {props.problemLabel || 'pasos que complican tu rutina'}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      style={{
        width: '100%',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 24,
        opacity: phase2Spring,
        transform: `translateY(${(1 - phase2Spring) * 28}px)`
      }}
    >
      <div
        style={{
          fontSize: 22,
          fontWeight: 800,
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          color: accent
        }}
      >
        PASOS NECESARIOS: 1
      </div>

      <div style={{ fontSize: 66, fontWeight: 900, color: textColor, textAlign: 'center', lineHeight: 1.08 }}>
        {props.solutionTitle || 'Una sola rutina.'}
      </div>

      {/* Cápsula única simplificada */}
      <div
        style={{
          width: '92%',
          padding: '22px 28px',
          borderRadius: 24,
          backgroundColor: surface,
          border: `3px solid ${accent}`,
          boxShadow: `0 20px 60px ${accent}35`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <div
            style={{
              width: 52,
              height: 52,
              borderRadius: 14,
              backgroundColor: accent,
              color: '#FFFFFF',
              fontSize: 28,
              fontWeight: 900,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center'
            }}
          >
            1
          </div>
          <span style={{ fontSize: 32, fontWeight: 800, color: textColor }}>
            {props.solutionPill || '1 dosis bioactiva al día'}
          </span>
        </div>

        <div
          style={{
            padding: '10px 20px',
            borderRadius: 14,
            backgroundColor: accent,
            color: '#FFFFFF',
            fontSize: 22,
            fontWeight: 800,
            flexShrink: 0
          }}
        >
          {props.solutionCta || 'LISTO'}
        </div>
      </div>
    </div>
  );
}
