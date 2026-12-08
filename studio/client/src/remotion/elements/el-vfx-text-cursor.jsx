import React from 'react';
import { useCurrentFrame, useVideoConfig, interpolate } from 'remotion';

export function VfxTextCursorElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const quote = String(props.quote || 'No necesitas más cremas si la señal empieza adentro.');
  const charsPerSec = Math.min(35, Math.max(6, Number(props.speedCharsPerSec) || 18));
  const accent = props.accentColor || palette[3] || '#FF3B6F';
  const chromatic = props.chromaticColor || palette[4] || '#00D4FF';
  const textColor = palette[2] || '#F5F5F7';

  const revealFloat = (frame / fps) * charsPerSec;
  const revealedCount = Math.min(quote.length, Math.max(0, Math.floor(revealFloat)));
  const doneTyping = revealedCount >= quote.length;
  const cursorBlink = Math.sin((frame / fps) * Math.PI * 3) > 0 ? 1 : 0.2;
  const shimmerProgress = doneTyping
    ? interpolate(frame - Math.ceil((quote.length / charsPerSec) * fps), [2, 20], [-20, 120], {
        extrapolateLeft: 'clamp',
        extrapolateRight: 'clamp'
      })
    : -30;

  const sec = Math.floor(frame / fps);
  const remF = frame % fps;
  const timecode = `00:${String(sec).padStart(2, '0')}:${String(remF).padStart(2, '0')}`;

  return (
    <div
      style={{
        width: '100%',
        padding: '48px 44px',
        borderRadius: 36,
        backgroundColor: 'rgba(6, 7, 10, 0.88)',
        border: `1.5px solid ${accent}40`,
        boxShadow: `0 30px 90px rgba(0,0,0,0.65), 0 0 60px ${accent}18`,
        position: 'relative',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        gap: 28
      }}
    >
      {/* Directional light streak flares */}
      <div
        style={{
          position: 'absolute',
          top: -60,
          left: `${Math.min(85, (revealedCount / Math.max(1, quote.length)) * 80)}%`,
          width: 240,
          height: 460,
          transform: 'rotate(28deg)',
          background: `linear-gradient(90deg, transparent, ${accent}22, ${chromatic}16, transparent)`,
          pointerEvents: 'none'
        }}
      />

      {/* Top technical frame caption */}
      <div
        style={{
          fontSize: 22,
          fontWeight: 700,
          letterSpacing: '0.18em',
          color: textColor,
          opacity: 0.52,
          fontFamily: 'monospace'
        }}
      >
        {props.frameLabel || 'FRAME 01 · APERTURA'}
      </div>

      {/* Character-by-character quote with binary chromatic ghost */}
      <div
        style={{
          fontSize: 58,
          fontWeight: 800,
          lineHeight: 1.22,
          letterSpacing: '-0.02em',
          color: textColor,
          position: 'relative',
          minHeight: 190
        }}
      >
        {quote.split('').map((ch, idx) => {
          if (idx > revealedCount) return null;
          const framesSinceChar = (revealFloat - idx) * (fps / charsPerSec);
          const chromaStrength = Math.max(0, 1 - framesSinceChar / 6);
          return (
            <span
              key={idx}
              style={{
                color: textColor,
                textShadow:
                  chromaStrength > 0.05
                    ? `${3 * chromaStrength}px 0 ${accent}, ${-3 * chromaStrength}px 0 ${chromatic}`
                    : 'none'
              }}
            >
              {ch}
            </span>
          );
        })}
        <span
          style={{
            display: 'inline-block',
            width: 18,
            height: 54,
            marginLeft: 6,
            verticalAlign: 'text-bottom',
            backgroundColor: accent,
            boxShadow: `0 0 28px ${accent}, -28px 0 36px ${accent}66`,
            opacity: doneTyping ? cursorBlink : 1,
            borderRadius: 3
          }}
        />
      </div>

      {/* Shimmer sweep when typing completes */}
      {doneTyping && shimmerProgress > -15 && shimmerProgress < 115 && (
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(105deg, transparent ${shimmerProgress - 14}%, rgba(255,255,255,0.16) ${shimmerProgress}%, transparent ${shimmerProgress + 14}%)`,
            pointerEvents: 'none'
          }}
        />
      )}

      {/* Bottom subtitle + live timecode */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
        <span style={{ fontSize: 28, fontWeight: 500, color: textColor, opacity: 0.65 }}>
          {props.subtitle || 'Mecanismo real'}
        </span>
        <span style={{ fontSize: 22, fontFamily: 'monospace', color: chromatic, opacity: 0.85 }}>
          {timecode}
        </span>
      </div>
    </div>
  );
}
