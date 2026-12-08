import React from 'react';
import { useCurrentFrame, useVideoConfig, spring } from 'remotion';
import { isLightHexColor } from '../utils';

export function BenefitsChecklistElement({ props, palette }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isLight = isLightHexColor(palette?.[0]);
  const surface = palette[1] || '#131924';
  const textColor = palette[2] || '#FFFFFF';
  const accent = palette[3] || '#FBBF24';
  const items = String(props.itemsText || '')
    .split('\n')
    .map((s) => s.trim())
    .filter(Boolean);

  return (
    <div
      style={{
        width: '100%',
        padding: '38px 42px',
        borderRadius: 36,
        backgroundColor: isLight ? surface : `${surface}EC`,
        border: isLight ? `2.5px solid ${textColor}24` : `2px solid ${accent}45`,
        boxShadow: isLight ? '0 20px 50px rgba(16,40,140,0.12)' : 'none',
        display: 'flex',
        flexDirection: 'column',
        gap: 22
      }}
    >
      {props.title && (
        <div style={{ fontSize: 36, fontWeight: 900, color: accent }}>
          {props.title}
        </div>
      )}
      {items.map((item, idx) => {
        const s = spring({ frame: Math.max(0, frame - idx * 7), fps, config: { damping: 15, stiffness: 160 } });
        return (
          <div
            key={idx}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 20,
              padding: '20px 24px',
              borderRadius: 22,
              backgroundColor: isLight ? `${palette[0]}66` : 'rgba(255,255,255,0.05)',
              border: isLight ? `1.5px solid ${textColor}18` : 'none',
              transform: `translateY(${(1 - s) * 24}px)`,
              opacity: s
            }}
          >
            <div
              style={{
                width: 44,
                height: 44,
                borderRadius: '50%',
                backgroundColor: isLight ? props.checkBgColor || '#B6DB00' : accent,
                color: isLight ? props.checkIconColor || textColor : '#09090B',
                border: isLight ? `2px solid ${textColor}` : 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 28,
                fontWeight: 900,
                flexShrink: 0
              }}
            >
              ✓
            </div>
            <div style={{ fontSize: 34, fontWeight: 700, color: textColor, lineHeight: 1.25 }}>
              {item}
            </div>
          </div>
        );
      })}
    </div>
  );
}
