import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';

export function HighlightHeadlineElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame, fps, config: { damping: 16, stiffness: 140 } });
  const textColor = palette[2] || '#FFFFFF';
  const accent = props.accentColor || palette[3] || '#FBBF24';
  const headline = String(props.headline || 'El detalle que cambia todo');
  const highlightWord = String(props.highlightWord || '').trim();
  const fontSize = Number(props.fontSize) || 72;

  let parts = [headline];
  if (highlightWord && headline.toLowerCase().includes(highlightWord.toLowerCase())) {
    const idx = headline.toLowerCase().indexOf(highlightWord.toLowerCase());
    parts = [
      headline.slice(0, idx),
      headline.slice(idx, idx + highlightWord.length),
      headline.slice(idx + highlightWord.length)
    ];
  }

  return (
    <div
      style={{
        textAlign: 'center',
        fontSize,
        fontWeight: 900,
        lineHeight: 1.12,
        letterSpacing: '-0.03em',
        color: textColor,
        padding: '0 24px',
        transform: `translateY(${(1 - s) * 32}px)`,
        opacity: s
      }}
    >
      {parts.length === 3 ? (
        <>
          <span>{parts[0]}</span>
          <span
            style={{
              display: 'inline-block',
              padding: '2px 18px',
              margin: '0 4px',
              borderRadius: 18,
              backgroundColor: accent,
              color: '#09090B'
            }}
          >
            {parts[1]}
          </span>
          <span>{parts[2]}</span>
        </>
      ) : (
        headline
      )}
    </div>
  );
}
