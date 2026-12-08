import React from 'react';
import { useCurrentFrame, useVideoConfig } from 'remotion';
import { getSafeZoneInsets } from '../safeZones.js';
import { isLightHexColor } from '../utils';

export function TiktokCaptionsElement({ props, sceneText, durationInFrames, palette }) {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const insets = getSafeZoneInsets(width, height);
  const words = String(sceneText || '').trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return null;

  const progress = Math.min(0.999, Math.max(0, frame / Math.max(1, durationInFrames)));
  const activeIdx = Math.floor(progress * words.length);
  const windowSize = 8;
  const chunkIndex = Math.floor(activeIdx / windowSize);
  const visibleWords = words.slice(chunkIndex * windowSize, (chunkIndex + 1) * windowSize);
  const chunkStartWord = chunkIndex * windowSize;

  const isLight = isLightHexColor(palette?.[0]);
  const highlightColor = props.highlightColor || palette[4] || '#FF6B2C';
  const textColor = props.textColor || palette[2] || '#FFFFFF';
  const scaleFactor = Math.min(1, width / 1080, height / 1350);
  const baseFont = Number(props.fontSize) || 52;
  const fontSize = Math.max(26, Math.round(baseFont * (insets.isLandscape ? 0.92 : Math.max(0.78, scaleFactor))));
  const highlights = String(props.highlightWords || '')
    .toLowerCase()
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

  const posStyle =
    props.position === 'bottom'
      ? { bottom: insets.bottom + 18, top: 'auto' }
      : props.position === 'center'
      ? { top: '50%', transform: 'translateY(-50%)' }
      : { top: insets.top + 18 };

  return (
    <div
      style={{
        position: 'absolute',
        left: insets.left,
        right: insets.right,
        ...posStyle,
        display: 'flex',
        flexWrap: 'wrap',
        justifyContent: 'center',
        alignItems: 'center',
        gap: '10px 14px',
        zIndex: 45
      }}
    >
      {visibleWords.map((word, i) => {
        const globalIdx = chunkStartWord + i;
        const isCurrent = globalIdx === activeIdx;
        const isManualHighlight = highlights.some((h) => word.toLowerCase().includes(h));
        const active = isCurrent || isManualHighlight;
        return (
          <span
            key={globalIdx}
            style={{
              fontSize,
              fontWeight: 900,
              lineHeight: 1.18,
              color: active ? '#FFFFFF' : textColor,
              backgroundColor: active
                ? highlightColor
                : isLight
                ? 'rgba(255,255,255,0.92)'
                : 'rgba(0,0,0,0.35)',
              border: isLight
                ? `1.5px solid ${active ? highlightColor : `${textColor}22`}`
                : 'none',
              padding: active ? '6px 18px' : '6px 10px',
              borderRadius: 16,
              textShadow: isLight ? 'none' : '0 4px 16px rgba(0,0,0,0.65)',
              boxShadow: isLight
                ? active
                  ? `0 8px 22px ${highlightColor}44`
                  : '0 6px 18px rgba(16,40,140,0.08)'
                : 'none',
              transform: isCurrent ? 'scale(1.06)' : 'scale(1)'
            }}
          >
            {word}
          </span>
        );
      })}
    </div>
  );
}
