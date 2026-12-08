import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { getSpringConfig, isLightHexColor } from '../utils';

/**
 * Comparativa Editorial 2 Bloques "Mito vs Forma Correcta" (inspirado en henkvaness-975279).
 */
export function MythVsTruthCardsElement({ props, palette, motionPreset }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const cfg = getSpringConfig(motionPreset);

  const leftSpring = spring({ frame, fps, config: cfg });
  const highlightPct = interpolate(frame, [6, 20], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  const connectorPct = interpolate(frame, [16, 26], [0, 100], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });
  const rightSpring = spring({ frame: Math.max(0, frame - 20), fps, config: cfg });
  const outcomeSpring = spring({ frame: Math.max(0, frame - 28), fps, config: cfg });

  const isLight = isLightHexColor(palette?.[0]);
  const surface = palette[1] || '#FFFFFF';
  const textColor = palette[2] || '#181715';
  const wrongColor = props.wrongColor || '#DC2626';
  const rightColor = props.rightColor || palette[3] || '#16A34A';

  const wrongText = String(props.wrongText || 'Tomar suplementos al azar sin verificar su absorción diaria.');
  const wrongHighlight = String(props.wrongHighlight || 'sin verificar su absorción').trim();
  const splitIdx = wrongHighlight ? wrongText.toLowerCase().indexOf(wrongHighlight.toLowerCase()) : -1;

  const renderWrongWithMarker = () => {
    if (splitIdx < 0) return wrongText;
    const before = wrongText.slice(0, splitIdx);
    const hit = wrongText.slice(splitIdx, splitIdx + wrongHighlight.length);
    const after = wrongText.slice(splitIdx + wrongHighlight.length);
    return (
      <>
        {before}
        <span
          style={{
            position: 'relative',
            display: 'inline-block',
            padding: '2px 10px',
            borderRadius: 8,
            background: `linear-gradient(90deg, ${wrongColor}CC ${Math.round(highlightPct)}%, transparent ${Math.round(highlightPct)}%)`,
            color: highlightPct > 35 ? '#FFFFFF' : isLight ? textColor : '#F8FAFC'
          }}
        >
          {hit}
        </span>
        {after}
      </>
    );
  };

  return (
    <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 18 }}>
      {props.chapterKicker && (
        <div
          style={{
            fontSize: 22,
            fontWeight: 800,
            letterSpacing: '0.12em',
            textTransform: 'uppercase',
            color: textColor,
            opacity: 0.72,
            textAlign: 'left'
          }}
        >
          {props.chapterKicker}
        </div>
      )}

      {/* Bloque 1: Error / Mito común */}
      <div
        style={{
          padding: '28px 34px',
          borderRadius: 24,
          backgroundColor: isLight ? surface : '#141416',
          border: isLight ? `2.5px solid ${wrongColor}` : `2px solid ${wrongColor}65`,
          boxShadow: isLight ? '0 16px 38px rgba(16,40,140,0.10)' : '0 20px 50px rgba(0,0,0,0.22)',
          transform: `translateY(${(1 - leftSpring) * 26}px)`,
          opacity: leftSpring,
          textAlign: 'left'
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 21,
            fontWeight: 800,
            letterSpacing: '0.09em',
            textTransform: 'uppercase',
            color: wrongColor,
            marginBottom: 10
          }}
        >
          <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: wrongColor }} />
          <span>{props.wrongLabel || 'LO QUE SE HACE MAL'}</span>
        </div>

        <div style={{ fontSize: 36, fontWeight: 700, lineHeight: 1.32, color: isLight ? textColor : '#F8FAFC' }}>
          {renderWrongWithMarker()}
        </div>

        {props.wrongOutcome && (
          <div
            style={{
              marginTop: 14,
              padding: '12px 18px',
              borderRadius: 14,
              backgroundColor: isLight ? `${wrongColor}12` : 'rgba(255,255,255,0.06)',
              fontSize: 26,
              fontWeight: 500,
              color: isLight ? textColor : '#D4D4D8'
            }}
          >
            "{props.wrongOutcome}"
          </div>
        )}
      </div>

      {/* Conector causal animado */}
      <div style={{ display: 'flex', justifyContent: 'center', height: 28, alignItems: 'center' }}>
        <div
          style={{
            width: 4,
            height: `${Math.round((connectorPct / 100) * 28)}px`,
            borderRadius: 4,
            background: `linear-gradient(180deg, ${wrongColor}, ${rightColor})`
          }}
        />
      </div>

      {/* Bloque 2: Forma Correcta */}
      <div
        style={{
          padding: '30px 34px',
          borderRadius: 26,
          backgroundColor: isLight ? textColor : surface,
          border: isLight ? `3px solid ${rightColor}` : `2.5px solid ${rightColor}`,
          boxShadow: isLight ? '0 22px 54px rgba(16,40,140,0.22)' : `0 22px 56px ${rightColor}22`,
          transform: `translateY(${(1 - rightSpring) * 26}px)`,
          opacity: rightSpring,
          textAlign: 'left'
        }}
      >
        <div
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 10,
            fontSize: 21,
            fontWeight: 800,
            letterSpacing: '0.09em',
            textTransform: 'uppercase',
            color: rightColor,
            marginBottom: 10
          }}
        >
          <span style={{ width: 12, height: 12, borderRadius: '50%', backgroundColor: rightColor }} />
          <span>{props.rightLabel || 'HAZ ESTO EN SU LUGAR'}</span>
        </div>

        <div style={{ fontSize: 38, fontWeight: 800, lineHeight: 1.28, color: isLight ? '#FFFFFF' : textColor }}>
          {props.rightText || 'Prioriza péptidos bioactivos con vitamina C para absorción real.'}
        </div>

        {props.rightOutcome && (
          <div
            style={{
              marginTop: 14,
              padding: '14px 18px',
              borderRadius: 14,
              border: isLight ? `1.5px dashed ${rightColor}` : `1.5px dashed ${rightColor}70`,
              backgroundColor: isLight ? 'rgba(255,255,255,0.10)' : `${rightColor}12`,
              fontSize: 27,
              fontWeight: 600,
              color: isLight ? palette[0] || '#EAF6AD' : textColor,
              opacity: outcomeSpring,
              transform: `translateY(${(1 - outcomeSpring) * 10}px)`
            }}
          >
            {props.rightOutcome}
          </div>
        )}
      </div>
    </div>
  );
}
