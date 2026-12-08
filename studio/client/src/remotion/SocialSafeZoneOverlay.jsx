import React from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { getSafeZoneInsets } from './safeZones.js';

/**
 * Preview-only Social Media Safe Zone visual guide.
 * Never rendered in final MP4 exports (`showSafeZoneGuide: false` in remotionService).
 */
export function SocialSafeZoneOverlay() {
  const { width, height } = useVideoConfig();
  const insets = getSafeZoneInsets(width, height);
  const isVerticalSocial = insets.mode === 'social-9-16';

  return (
    <AbsoluteFill style={{ pointerEvents: 'none', zIndex: 90 }}>
      {/* Top Danger Zone (Reels / TikTok Header & Camera Controls) */}
      <div
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: insets.top,
          background: 'linear-gradient(180deg, rgba(239,68,68,0.22) 0%, rgba(239,68,68,0.06) 100%)',
          borderBottom: '1px dashed rgba(248,113,113,0.45)',
          display: 'flex',
          alignItems: 'flex-end',
          justifyContent: 'center',
          paddingBottom: 10
        }}
      >
        <span
          style={{
            fontSize: Math.max(18, Math.round(width * 0.017)),
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: 'rgba(254,202,202,0.85)',
            backgroundColor: 'rgba(127,29,29,0.55)',
            padding: '4px 12px',
            borderRadius: 999
          }}
        >
          ZONA UI SUPERIOR ({insets.top}px)
        </span>
      </div>

      {/* Bottom Danger Zone (Caption, Audio Ticker, Username & Nav) */}
      <div
        style={{
          position: 'absolute',
          bottom: 0,
          left: 0,
          right: 0,
          height: insets.bottom,
          background: 'linear-gradient(0deg, rgba(239,68,68,0.26) 0%, rgba(239,68,68,0.07) 100%)',
          borderTop: '1px dashed rgba(248,113,113,0.45)',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'flex-start',
          paddingTop: 14,
          paddingLeft: insets.left,
          paddingRight: insets.right
        }}
      >
        <span
          style={{
            alignSelf: 'flex-start',
            fontSize: Math.max(18, Math.round(width * 0.017)),
            fontWeight: 700,
            letterSpacing: '0.08em',
            color: 'rgba(254,202,202,0.88)',
            backgroundColor: 'rgba(127,29,29,0.55)',
            padding: '4px 12px',
            borderRadius: 999
          }}
        >
          ZONA CAPTIONS / DESCRIPCIÓN RRSS ({insets.bottom}px)
        </span>

        {isVerticalSocial && (
          <div style={{ marginTop: 26, display: 'flex', flexDirection: 'column', gap: 12, opacity: 0.45 }}>
            <div style={{ width: '42%', height: 22, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.4)' }} />
            <div style={{ width: '74%', height: 18, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.28)' }} />
            <div style={{ width: '58%', height: 18, borderRadius: 8, backgroundColor: 'rgba(255,255,255,0.2)' }} />
          </div>
        )}
      </div>

      {/* Right Action Rail (9:16 Reels / TikTok Like, Comment, Share, Audio) */}
      {isVerticalSocial && (
        <div
          style={{
            position: 'absolute',
            top: insets.top,
            bottom: insets.bottom,
            right: 0,
            width: insets.right,
            backgroundColor: 'rgba(239,68,68,0.12)',
            borderLeft: '1px dashed rgba(248,113,113,0.45)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            alignItems: 'center',
            gap: 34,
            paddingBottom: 34
          }}
        >
          {['♥', '💬', '🔖', '↗', '🎵'].map((sym, idx) => (
            <div
              key={idx}
              style={{
                width: 64,
                height: 64,
                borderRadius: 999,
                backgroundColor: 'rgba(0,0,0,0.4)',
                border: '1px solid rgba(255,255,255,0.3)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: 28,
                color: 'rgba(255,255,255,0.72)'
              }}
            >
              {sym}
            </div>
          ))}
        </div>
      )}

      {/* Safe Zone Framing Box */}
      <div
        style={{
          position: 'absolute',
          top: insets.top,
          bottom: insets.bottom,
          left: insets.left,
          right: insets.right,
          border: '2px dashed rgba(52,211,153,0.65)',
          borderRadius: 24,
          boxShadow: 'inset 0 0 0 1px rgba(16,185,129,0.2)'
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 12,
            left: 14,
            fontSize: Math.max(16, Math.round(width * 0.015)),
            fontWeight: 800,
            letterSpacing: '0.08em',
            color: 'rgba(167,243,208,0.92)',
            backgroundColor: 'rgba(6,78,59,0.65)',
            padding: '4px 12px',
            borderRadius: 999,
            border: '1px solid rgba(52,211,153,0.45)'
          }}
        >
          ZONA SEGURA {insets.aspectLabel}
        </div>
      </div>
    </AbsoluteFill>
  );
}
