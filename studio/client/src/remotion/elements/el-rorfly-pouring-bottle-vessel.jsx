import React from 'react';
import { useCurrentFrame, useVideoConfig, spring, interpolate } from 'remotion';
import { resolveMediaUrl } from '../utils';

function quadBezierPoint(p0, p1, p2, t) {
  const mt = 1 - t;
  return [
    mt * mt * p0[0] + 2 * mt * t * p1[0] + t * t * p2[0],
    mt * mt * p0[1] + 2 * mt * t * p1[1] + t * t * p2[1]
  ];
}

function subQuadBezier(p0, p1, p2, tA, tB) {
  const s0 = quadBezierPoint(p0, p1, p2, tA);
  const s2 = quadBezierPoint(p0, p1, p2, tB);
  const w0 = (1 - tA) * (1 - tB);
  const w1 = (1 - tA) * tB + tA * (1 - tB);
  const w2 = tA * tB;
  const s1 = [
    w0 * p0[0] + w1 * p1[0] + w2 * p2[0],
    w0 * p0[1] + w1 * p1[1] + w2 * p2[1]
  ];
  return [s0, s1, s2];
}

export function RorFlyPouringBottleVesselElement({ props, palette, durationInFrames = 90, mediaBaseUrl = '' }) {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const totalCycle = Math.max(60, Math.min(durationInFrames, 120));
  const norm = Math.min(1, frame / totalCycle);

  // Phases:
  // 0.00 -> 0.14 : Entrance upright (bottle + glass)
  // 0.14 -> 0.28 : Bottle moves near rim & tilts 0deg -> 114deg
  // 0.24 -> 0.72 : Active pour stream; bottle empties (startBottle -> endBottle), vessel fills (startVessel -> endVessel)
  // 0.72 -> 0.86 : Stream cuts cleanly downward, bottle returns vertical 114deg -> 0deg at rest corner
  // 0.86 -> 1.00 : Reading hold + lateral measurement mark settled

  const enterSpr = spring({ frame, fps, config: { damping: 18, stiffness: 120 } });

  const tiltIn = interpolate(norm, [0.12, 0.26], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const tiltOut = interpolate(norm, [0.74, 0.88], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const tiltAmount = Math.max(0, tiltIn - tiltOut); // 0 -> 1 -> 0 smooth
  const tiltDeg = tiltAmount * 114;

  const transferProg = interpolate(norm, [0.24, 0.72], [0, 1], {
    extrapolateLeft: 'clamp',
    extrapolateRight: 'clamp'
  });

  const streamHeadT = interpolate(norm, [0.22, 0.29], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const streamTailT = interpolate(norm, [0.71, 0.78], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const isStreaming = streamHeadT > 0.02 && streamTailT < 0.98;

  const bottleStartPct = Math.min(98, Math.max(30, Number(props.startBottleLevel ?? 90))) / 100;
  const bottleEndPct = Math.min(bottleStartPct - 0.1, Math.max(5, Number(props.endBottleLevel ?? 25))) / 100;
  const currentBottlePct = interpolate(transferProg, [0, 1], [bottleStartPct, bottleEndPct]);

  const vesselStartPct = Math.min(60, Math.max(5, Number(props.startVesselLevel ?? 18))) / 100;
  const vesselEndPct = Math.min(92, Math.max(vesselStartPct + 0.1, Number(props.endVesselLevel ?? 78))) / 100;
  const currentVesselPct = interpolate(transferProg, [0, 1], [vesselStartPct, vesselEndPct]);

  const accent = props.liquidColor || palette[3] || '#D6453A';
  const glassTint = props.baseLiquidColor || '#CFE6EE';
  const ink = palette[2] || '#1E1E1E';
  const surface = palette[1] || '#FFFFFF';
  const bgTint = palette[0] || '#FAF6F0';
  const kickerColor = props.kickerColor || palette[3] || accent;
  const bottleImgSrc = resolveMediaUrl(props.bottleImageUrl || '', mediaBaseUrl);

  // Bottle center motion: resting upright (64, 152) -> pouring pose above left rim (100, 102)
  const bottleX = interpolate(tiltAmount, [0, 1], [66, 102]);
  const bottleY = interpolate(tiltAmount, [0, 1], [156, 104]) + (1 - enterSpr) * -36;

  // Spout local coordinates relative to bottle center = (0, -76)
  const rad = (tiltDeg * Math.PI) / 180;
  const spoutX = bottleX + 76 * Math.sin(rad);
  const spoutY = bottleY - 76 * Math.cos(rad);

  // Glass receptor coordinates in SVG space (460 x 390)
  const glassTopY = 148;
  const glassBottomY = 362;
  const glassInnerH = glassBottomY - glassTopY;
  const liquidTopY = glassBottomY - Math.round(glassInnerH * currentVesselPct);
  const waveAmp = isStreaming ? 6 : 2.5 * Math.max(0, 1 - Math.max(0, norm - 0.78) * 5);
  const waveOffset = Math.sin(frame / 4.2) * waveAmp;
  const splashScale = isStreaming ? 0.75 + 0.35 * Math.abs(Math.sin(frame / 2.5)) : 0;

  // Stream curve from spout to rising liquid inside glass (x = 276)
  const p0 = [spoutX, spoutY];
  const p1 = [spoutX + 74, Math.min(liquidTopY - 10, spoutY + 14)];
  const p2 = [276, Math.max(glassTopY + 14, liquidTopY + 3)];
  const [s0, s1, s2] = subQuadBezier(p0, p1, p2, streamTailT, streamHeadT);
  const streamPath = `M ${s0[0].toFixed(1)} ${s0[1].toFixed(1)} Q ${s1[0].toFixed(1)} ${s1[1].toFixed(1)} ${s2[0].toFixed(1)} ${s2[1].toFixed(1)}`;

  // Gravity-compensated liquid level inside rotated bottle (bottle height approx [-54, +62])
  const bottleBottomLocal = 62;
  const bottleLiquidSpan = 104;
  const bottleLiquidTopWorldOffset = bottleBottomLocal - bottleLiquidSpan * currentBottlePct;

  const markAlpha = interpolate(norm, [0.68, 0.84], [0, 1], { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' });
  const showCubes = String(props.showIceCubes || 'si').toLowerCase() !== 'no';

  return (
    <div
      style={{
        width: '100%',
        padding: '22px 26px',
        borderRadius: 28,
        backgroundColor: surface,
        border: `2.5px solid ${ink}`,
        boxShadow: `5px 5px 0px ${ink}`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 20,
        opacity: enterSpr
      }}
    >
      <svg width="450" height="390" viewBox="0 0 460 390" style={{ flexShrink: 0, overflow: 'visible' }}>
        <defs>
          <clipPath id="rf-pour-vessel-clip">
            <polygon points="186,148 368,148 346,362 208,362" />
          </clipPath>
          <clipPath id="rf-bottle-body-clip">
            <path d="M -11 -72 L 11 -72 L 13 -48 C 28 -36 32 -18 32 6 L 32 56 C 32 63 26 67 19 67 L -19 67 C -26 67 -32 63 -32 56 L -32 6 C -32 -18 -28 -36 -13 -48 Z" />
          </clipPath>
          <clipPath id="rf-custom-bottle-clip">
            <rect x="-46" y="-82" width="92" height="164" rx="18" />
          </clipPath>
        </defs>

        {/* Glass Receptor (Background Tint + Rising Liquid + Ice + Outline) */}
        <g clipPath="url(#rf-pour-vessel-clip)">
          <rect x="184" y="148" width="186" height="220" fill={glassTint} opacity="0.42" />
          <path
            d={`M 180 ${liquidTopY} Q 277 ${liquidTopY + waveOffset} 374 ${liquidTopY} L 374 374 L 180 374 Z`}
            fill={accent}
            opacity="0.88"
          />
          {showCubes && (
            <g transform={`translate(0, ${Math.round(Math.sin(frame / 7) * 2.5 - currentVesselPct * 12)})`}>
              <rect
                x="224"
                y="272"
                width="42"
                height="42"
                rx="9"
                fill="#FFFFFF"
                fillOpacity="0.62"
                stroke={ink}
                strokeWidth="2.2"
                transform="rotate(-14 245 293)"
              />
              <rect
                x="274"
                y="280"
                width="40"
                height="40"
                rx="9"
                fill="#FFFFFF"
                fillOpacity="0.56"
                stroke={ink}
                strokeWidth="2.2"
                transform="rotate(17 294 300)"
              />
            </g>
          )}
        </g>

        {/* Curved Pouring Stream from Bottle Mouth into Vessel */}
        {isStreaming && (
          <g>
            <path d={streamPath} fill="none" stroke={ink} strokeWidth="14" strokeLinecap="round" />
            <path d={streamPath} fill="none" stroke={accent} strokeWidth="8.5" strokeLinecap="round" />
            <path
              d={streamPath}
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeDasharray="10 14"
              strokeDashoffset={-frame * 5}
              opacity="0.7"
            />
            <ellipse
              cx={p2[0]}
              cy={p2[1]}
              rx={12 * splashScale}
              ry={4.5 * splashScale}
              fill="none"
              stroke={accent}
              strokeWidth="2.5"
              opacity={0.75}
            />
          </g>
        )}

        {/* Vessel Rim & Ink Frame */}
        <polygon
          points="186,148 368,148 346,362 208,362"
          fill="none"
          stroke={ink}
          strokeWidth="3.8"
          strokeLinejoin="round"
        />
        <ellipse cx="277" cy="148" rx="91" ry="12" fill="none" stroke={ink} strokeWidth="3.4" />

        {/* Technical Level Marker on Right of Glass */}
        <g opacity={markAlpha}>
          <line
            x1="364"
            y1={liquidTopY}
            x2="394"
            y2={liquidTopY}
            stroke={ink}
            strokeWidth="2.5"
            strokeDasharray="5 4"
          />
          <text x="400" y={liquidTopY + 7} fontSize="22" fontWeight="900" fill={accent}>
            {props.unitLabel || '30 ml'}
          </text>
        </g>

        {/* Emitter Actor: Product Photo OR Sketched Ink Bottle (Tilts, Drains, Returns Upright) */}
        <g transform={`translate(${bottleX}, ${bottleY}) rotate(${tiltDeg})`}>
          {bottleImgSrc ? (
            <g>
              <g clipPath="url(#rf-custom-bottle-clip)">
                <rect x="-46" y="-82" width="92" height="164" rx="18" fill="#FFFFFF" opacity="0.92" />
                <image
                  href={bottleImgSrc}
                  x="-44"
                  y="-80"
                  width="88"
                  height="160"
                  preserveAspectRatio="xMidYMid meet"
                />
              </g>
              <rect
                x="-46"
                y="-82"
                width="92"
                height="164"
                rx="18"
                fill="none"
                stroke={ink}
                strokeWidth="3"
              />
            </g>
          ) : (
            <g>
              {/* Glass/Ink Bottle Silhouette */}
              <g clipPath="url(#rf-bottle-body-clip)">
                <rect x="-40" y="-80" width="80" height="156" fill={glassTint} fillOpacity="0.45" />
                {/* Gravity-aligned draining liquid inside bottle */}
                <g transform={`rotate(${-tiltDeg})`}>
                  <rect
                    x="-110"
                    y={bottleLiquidTopWorldOffset}
                    width="220"
                    height="220"
                    fill={accent}
                    fillOpacity="0.88"
                  />
                </g>
              </g>
              <path
                d="M -11 -72 L 11 -72 L 13 -48 C 28 -36 32 -18 32 6 L 32 56 C 32 63 26 67 19 67 L -19 67 C -26 67 -32 63 -32 56 L -32 6 C -32 -18 -28 -36 -13 -48 Z"
                fill="none"
                stroke={ink}
                strokeWidth="3.2"
                strokeLinejoin="round"
              />
              {/* Bottle Mouth Rim */}
              <rect x="-14" y="-76" width="28" height="7" rx="3" fill={surface} stroke={ink} strokeWidth="2.8" />
              {/* Bottle Front Label */}
              <rect x="-24" y="-12" width="48" height="44" rx="5" fill="#FFFFFF" stroke={ink} strokeWidth="2.2" />
              <text
                x="0"
                y="6"
                textAnchor="middle"
                fontSize="10.5"
                fontWeight="900"
                fill={ink}
                style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
              >
                {String(props.bottleLabel || 'ACTIVO').slice(0, 9)}
              </text>
              <text
                x="0"
                y="21"
                textAnchor="middle"
                fontSize="9"
                fontWeight="700"
                fill={`${ink}BF`}
                style={{ fontFamily: 'Inter, system-ui, sans-serif' }}
              >
                {String(props.bottleSublabel || '30 ml').slice(0, 10)}
              </text>
            </g>
          )}
        </g>

        {/* Compact Bottle Drain Gauge Pill (helps show emptying even with opaque custom product image) */}
        <g transform="translate(16, 266)">
          <rect x="0" y="0" width="118" height="44" rx="12" fill="#FFFFFF" stroke={ink} strokeWidth="2.2" />
          <text x="10" y="16" fontSize="10.5" fontWeight="800" fill={`${ink}BF`}>
            ENVASE: {Math.round(currentBottlePct * 100)}%
          </text>
          <rect x="10" y="24" width="98" height="10" rx="5" fill={`${bgTint}88`} stroke={ink} strokeWidth="1.4" />
          <rect
            x="11"
            y="25"
            width={Math.max(4, Math.round(96 * currentBottlePct))}
            height="8"
            rx="4"
            fill={accent}
          />
        </g>
      </svg>

      {/* Right Explanatory Copy */}
      <div style={{ flex: 1, textAlign: 'left', display: 'flex', flexDirection: 'column', gap: 10 }}>
        <span style={{ fontSize: 21, fontWeight: 800, color: kickerColor, letterSpacing: '0.08em' }}>
          {props.kicker || 'DOSIS EXACTA'}
        </span>
        <div style={{ fontSize: 40, fontWeight: 900, color: ink, lineHeight: 1.1 }}>
          {props.label || 'Absorción paso a paso'}
        </div>
        <div style={{ fontSize: 26, fontWeight: 600, color: `${ink}BF`, lineHeight: 1.35 }}>
          {props.caption || 'La botella se inclina, se vacía y llena el recipiente medido.'}
        </div>
      </div>
    </div>
  );
}
