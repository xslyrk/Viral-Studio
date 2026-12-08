import React from 'react';
import {
  AbsoluteFill,
  Sequence,
  Audio,
  Img,
  Video,
  OffthreadVideo,
  useCurrentFrame,
  useVideoConfig,
  interpolate,
  spring,
  getRemotionEnvironment
} from 'remotion';
import { resolveMediaUrl, resolveSfxUrl, getSpringConfig } from './utils';
import { SceneBackground } from './layouts/SceneBackground.jsx';
import { ELEMENT_REGISTRY, resolveElementComponent } from './categories/registry.js';
import { getSafeZoneInsets } from './safeZones.js';
import { SocialSafeZoneOverlay } from './SocialSafeZoneOverlay.jsx';

const HighlightHeadlineFallback = ELEMENT_REGISTRY['el-highlight-headline'];
const SegmentedProgressElement = ELEMENT_REGISTRY['el-segmented-progress'];
const TiktokCaptionsElement = ELEMENT_REGISTRY['el-tiktok-captions'];

function AvatarMediaLayer({
  hybridConfig = {},
  mediaBaseUrl = '',
  palette = [],
  sceneLabel = '',
  durationInFrames = 90,
  style = {},
  compactFallback = false
}) {
  const frame = useCurrentFrame();
  const resolvedUrl = resolveMediaUrl(hybridConfig.mediaUrl || '', mediaBaseUrl);
  const mediaType = hybridConfig.mediaType === 'video' ? 'video' : 'image';
  const kenBurns = hybridConfig.kenBurns || 'zoom-in';
  const objectPosition = hybridConfig.objectPosition || 'center 28%';
  const muteClipAudio = hybridConfig.muteClipAudio !== false;

  const progress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames)));

  let kbTransform = 'scale(1)';
  if (mediaType === 'image') {
    if (kenBurns === 'zoom-in') {
      const s = interpolate(progress, [0, 1], [1.0, 1.09]);
      kbTransform = `scale(${s.toFixed(4)})`;
    } else if (kenBurns === 'zoom-out') {
      const s = interpolate(progress, [0, 1], [1.1, 1.0]);
      kbTransform = `scale(${s.toFixed(4)})`;
    } else if (kenBurns === 'pan-up') {
      const y = interpolate(progress, [0, 1], [18, -18]);
      kbTransform = `scale(1.08) translateY(${y.toFixed(1)}px)`;
    } else if (kenBurns === 'subtle-float') {
      const s = interpolate(progress, [0, 0.5, 1], [1.02, 1.06, 1.02]);
      kbTransform = `scale(${s.toFixed(4)})`;
    }
  }

  const VideoComponent = getRemotionEnvironment().isRendering ? OffthreadVideo : Video;
  const accent = palette[3] || '#38BDF8';
  const bg = palette[0] || '#090D16';
  const surface = palette[1] || '#141B29';

  if (!resolvedUrl) {
    return (
      <div
        style={{
          width: '100%',
          height: '100%',
          background: `radial-gradient(circle at 50% 30%, ${accent}24, ${surface} 55%, ${bg} 100%)`,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: compactFallback ? 16 : 48,
          textAlign: 'center',
          color: '#FFFFFF',
          ...style
        }}
      >
        <div
          style={{
            width: compactFallback ? 58 : 140,
            height: compactFallback ? 58 : 140,
            borderRadius: '9999px',
            border: `2px dashed ${accent}80`,
            backgroundColor: `${accent}18`,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            marginBottom: compactFallback ? 10 : 22,
            fontSize: compactFallback ? 24 : 52
          }}
        >
          👤
        </div>
        <div
          style={{
            fontSize: compactFallback ? 16 : 30,
            fontWeight: 800,
            letterSpacing: '0.04em',
            color: '#FFFFFF'
          }}
        >
          {hybridConfig.avatarId ? `AVATAR • ${hybridConfig.avatarId.replace(/^av-/, '').toUpperCase()}` : 'ZONA AVATAR UGC'}
        </div>
        {!compactFallback && (
          <div
            style={{
              marginTop: 10,
              fontSize: 22,
              color: 'rgba(255,255,255,0.68)',
              maxWidth: 620,
              lineHeight: 1.35
            }}
          >
            {sceneLabel ? `${sceneLabel} · ` : ''}Asigna una imagen o clip desde Banco de Medios o genérala con Nano Banana Pro
          </div>
        )}
        <div
          style={{
            marginTop: compactFallback ? 8 : 16,
            padding: compactFallback ? '4px 10px' : '6px 16px',
            borderRadius: 999,
            backgroundColor: 'rgba(0,0,0,0.45)',
            border: `1px solid ${accent}45`,
            fontSize: compactFallback ? 12 : 18,
            fontWeight: 700,
            color: accent
          }}
        >
          {hybridConfig.shotType === 'talking-head' ? 'Plano: Hablando a cámara' : 'Plano: B-Roll / Acción'}
        </div>
      </div>
    );
  }

  return (
    <div style={{ width: '100%', height: '100%', overflow: 'hidden', backgroundColor: '#05070B', ...style }}>
      {mediaType === 'video' ? (
        <VideoComponent
          src={resolvedUrl}
          muted={muteClipAudio}
          volume={muteClipAudio ? 0 : 1}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition
          }}
        />
      ) : (
        <Img
          src={resolvedUrl}
          style={{
            width: '100%',
            height: '100%',
            objectFit: 'cover',
            objectPosition,
            transform: kbTransform
          }}
        />
      )}
    </div>
  );
}

function renderElementsList({
  bodyElements,
  palette,
  productImageUrl,
  mediaBaseUrl,
  sceneMotionPreset,
  durationInFrames
}) {
  return bodyElements.map((el) => {
    const ElementComp = resolveElementComponent(el);
    if (!ElementComp) return null;
    const elPalette = Array.isArray(el.palette) && el.palette.length >= 4 ? el.palette : palette;
    return (
      <ElementComp
        key={el.instanceId}
        props={el.props || {}}
        palette={elPalette}
        fallbackImageUrl={productImageUrl}
        mediaBaseUrl={mediaBaseUrl}
        motionPreset={sceneMotionPreset}
        durationInFrames={durationInFrames}
      />
    );
  });
}

function SceneRenderer({
  scene,
  sceneIdx,
  totalScenes,
  durationInFrames,
  productImageUrl,
  mediaBaseUrl,
  sfxBaseUrl
}) {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const insets = getSafeZoneInsets(width, height);
  const sceneProgress = Math.min(1, Math.max(0, frame / Math.max(1, durationInFrames)));
  const palette =
    Array.isArray(scene.palette) && scene.palette.length >= 4
      ? scene.palette
      : ['#080B10', '#131924', '#FFFFFF', '#FBBF24', '#FF5A4E'];

  const hybridConfig = scene.hybridConfig || { mode: 'motion-full' };
  const sceneMode = hybridConfig.mode || 'motion-full';

  const elements = (scene.elements || []).filter((el) => el.enabled !== false);
  const progressEl = elements.find((el) => (el.baseElementId || el.elementId) === 'el-segmented-progress');
  const captionsEl = elements.find((el) => (el.baseElementId || el.elementId) === 'el-tiktok-captions');
  const bodyElements = elements.filter((el) => {
    const id = el.baseElementId || el.elementId;
    return id !== 'el-segmented-progress' && id !== 'el-tiktok-captions';
  });

  const sfxUrl = resolveSfxUrl(scene.sfx, sfxBaseUrl);
  const resolvedTotalScenes = Number(scene.demoTotalScenes) || totalScenes;
  const resolvedSceneIdx = Number.isInteger(scene.demoSceneIdx) ? scene.demoSceneIdx : sceneIdx;
  const sceneMotionPreset = scene.motionPreset || 'precision-curves';
  const sceneFontFamily = scene.fontFamily || 'Inter, -apple-system, BlinkMacSystemFont, sans-serif';

  const safeWidth = Math.max(300, width - insets.left - insets.right);
  const safeHeight = Math.max(300, height - insets.top - insets.bottom);
  const bodyScale = Math.min(1, safeWidth / 920, safeHeight / 1120);

  const captionTopOffset = captionsEl && captionsEl.props?.position === 'top' ? 145 : 0;
  const captionBottomOffset = captionsEl && captionsEl.props?.position === 'bottom' ? 150 : 0;

  const renderSharedOverlays = () => (
    <>
      {progressEl && SegmentedProgressElement && (
        <SegmentedProgressElement
          props={progressEl.props || {}}
          totalScenes={resolvedTotalScenes}
          currentSceneIdx={resolvedSceneIdx}
          sceneProgress={sceneProgress}
          palette={palette}
        />
      )}
      {captionsEl && TiktokCaptionsElement && (
        <TiktokCaptionsElement
          props={captionsEl.props || {}}
          sceneText={scene.text}
          durationInFrames={durationInFrames}
          palette={palette}
        />
      )}
    </>
  );

  // MODE 1: AVATAR-FULL (100% Avatar — ZERO forced motion graphics)
  if (sceneMode === 'avatar-full') {
    return (
      <AbsoluteFill style={{ fontFamily: sceneFontFamily }}>
        <AvatarMediaLayer
          hybridConfig={hybridConfig}
          mediaBaseUrl={mediaBaseUrl}
          palette={palette}
          sceneLabel={scene.label}
          durationInFrames={durationInFrames}
        />

        {hybridConfig.showScrim !== false && (
          <div
            style={{
              position: 'absolute',
              inset: 0,
              background:
                'linear-gradient(180deg, rgba(0,0,0,0.42) 0%, rgba(0,0,0,0.02) 26%, rgba(0,0,0,0.02) 70%, rgba(0,0,0,0.52) 100%)',
              pointerEvents: 'none'
            }}
          />
        )}

        {hybridConfig.avatarBadgeText && (
          <div
            style={{
              position: 'absolute',
              top: insets.top + (progressEl ? 28 : 0),
              left: insets.left,
              padding: '8px 18px',
              borderRadius: 999,
              backgroundColor: 'rgba(0,0,0,0.55)',
              border: `1.5px solid ${palette[3] || '#38BDF8'}88`,
              color: '#FFFFFF',
              fontSize: 22,
              fontWeight: 700,
              zIndex: 35,
              backdropFilter: 'blur(8px)'
            }}
          >
            {hybridConfig.avatarBadgeText}
          </div>
        )}

        {sfxUrl && <Audio src={sfxUrl} volume={0.45} />}
        {renderSharedOverlays()}

        {bodyElements.length > 0 && (
          <div
            style={{
              position: 'absolute',
              top: insets.top + captionTopOffset,
              bottom: insets.bottom + captionBottomOffset,
              left: insets.left,
              right: insets.right,
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'flex-end',
              alignItems: 'center',
              zIndex: 30,
              pointerEvents: 'none'
            }}
          >
            <div
              style={{
                width: 900,
                transform: `scale(${Math.min(0.95, bodyScale)})`,
                transformOrigin: 'bottom center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 22
              }}
            >
              {renderElementsList({
                bodyElements,
                palette,
                productImageUrl,
                mediaBaseUrl,
                sceneMotionPreset,
                durationInFrames
              })}
            </div>
          </div>
        )}
      </AbsoluteFill>
    );
  }

  // MODE 2: SPLIT-SCREEN (50/50, 60/40, 40/60 — portrait top/bottom, landscape left/right)
  if (sceneMode === 'split-screen') {
    const splitCfg = hybridConfig.splitConfig || {};
    const ratioStr = splitCfg.ratio || '50-50';
    const [aPctRaw, bPctRaw] = ratioStr.split('-').map((n) => Number(n) || 50);
    const totalPct = aPctRaw + bPctRaw || 100;
    const avatarPct = (aPctRaw / totalPct) * 100;
    const motionPct = 100 - avatarPct;

    const isHorizontalSplit =
      insets.isLandscape || splitCfg.avatarPosition === 'left' || splitCfg.avatarPosition === 'right';
    const avatarFirst = splitCfg.avatarPosition !== 'bottom' && splitCfg.avatarPosition !== 'right';

    const motionZonePxW = isHorizontalSplit ? (width * motionPct) / 100 - 80 : safeWidth;
    const motionZonePxH = isHorizontalSplit ? safeHeight : (height * motionPct) / 100 - 110;
    const motionScale = Math.min(0.92, motionZonePxW / 900, motionZonePxH / 760);

    const avatarBlock = (
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          ...(isHorizontalSplit
            ? { width: `${avatarPct}%`, height: '100%' }
            : { width: '100%', height: `${avatarPct}%` })
        }}
      >
        <AvatarMediaLayer
          hybridConfig={hybridConfig}
          mediaBaseUrl={mediaBaseUrl}
          palette={palette}
          sceneLabel={scene.label}
          durationInFrames={durationInFrames}
        />
        {hybridConfig.avatarBadgeText && (
          <div
            style={{
              position: 'absolute',
              top: avatarFirst ? insets.top * 0.65 : 22,
              left: insets.left,
              padding: '6px 14px',
              borderRadius: 999,
              backgroundColor: 'rgba(0,0,0,0.6)',
              border: `1px solid ${palette[3] || '#FBBF24'}75`,
              color: '#FFFFFF',
              fontSize: 20,
              fontWeight: 700,
              zIndex: 15
            }}
          >
            {hybridConfig.avatarBadgeText}
          </div>
        )}
      </div>
    );

    const motionBlock = (
      <div
        style={{
          position: 'relative',
          overflow: 'hidden',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          ...(isHorizontalSplit
            ? { width: `${motionPct}%`, height: '100%' }
            : { width: '100%', height: `${motionPct}%` })
        }}
      >
        <SceneBackground layoutVariant={scene.layoutVariant || 'ui-morph'} palette={palette} />
        <div
          style={{
            position: 'relative',
            zIndex: 20,
            paddingTop: !avatarFirst ? Math.round(insets.top * 0.45) : 16,
            paddingBottom: avatarFirst ? Math.round(insets.bottom * 0.45) : 16,
            paddingLeft: isHorizontalSplit ? 36 : insets.left * 0.6,
            paddingRight: isHorizontalSplit ? 36 : Math.max(40, insets.right * 0.55),
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center'
          }}
        >
          <div
            style={{
              width: 880,
              transform: `scale(${Math.max(0.42, motionScale)})`,
              transformOrigin: 'center center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 20
            }}
          >
            {bodyElements.length > 0 ? (
              renderElementsList({
                bodyElements,
                palette,
                productImageUrl,
                mediaBaseUrl,
                sceneMotionPreset,
                durationInFrames
              })
            ) : (
              HighlightHeadlineFallback && (
                <HighlightHeadlineFallback
                  props={{ headline: scene.text || scene.label, highlightWord: '' }}
                  palette={palette}
                />
              )
            )}
          </div>
        </div>
      </div>
    );

    const dividerPosPct = avatarFirst ? avatarPct : motionPct;
    const accentColor = palette[3] || '#FBBF24';

    return (
      <AbsoluteFill style={{ fontFamily: sceneFontFamily }}>
        <div
          style={{
            width: '100%',
            height: '100%',
            display: 'flex',
            flexDirection: isHorizontalSplit ? 'row' : 'column'
          }}
        >
          {avatarFirst ? (
            <>
              {avatarBlock}
              {motionBlock}
            </>
          ) : (
            <>
              {motionBlock}
              {avatarBlock}
            </>
          )}
        </div>

        {/* Clean / Glow / Badge Divider */}
        <div
          style={{
            position: 'absolute',
            ...(isHorizontalSplit
              ? {
                  left: `${dividerPosPct}%`,
                  top: 0,
                  bottom: 0,
                  width: 4,
                  transform: 'translateX(-50%)'
                }
              : {
                  top: `${dividerPosPct}%`,
                  left: 0,
                  right: 0,
                  height: 4,
                  transform: 'translateY(-50%)'
                }),
            backgroundColor: splitCfg.dividerStyle === 'clean' ? 'rgba(255,255,255,0.45)' : accentColor,
            boxShadow: splitCfg.dividerStyle === 'glow' ? `0 0 24px ${accentColor}` : 'none',
            zIndex: 32
          }}
        />

        {splitCfg.dividerStyle === 'badge' && (
          <div
            style={{
              position: 'absolute',
              ...(isHorizontalSplit
                ? { left: `${dividerPosPct}%`, top: '50%' }
                : { top: `${dividerPosPct}%`, left: '50%' }),
              transform: 'translate(-50%, -50%)',
              padding: '6px 18px',
              borderRadius: 999,
              backgroundColor: palette[0] || '#080B10',
              border: `2px solid ${accentColor}`,
              color: '#FFFFFF',
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: '0.06em',
              zIndex: 36
            }}
          >
            {splitCfg.dividerLabel || 'VS / MECANISMO'}
          </div>
        )}

        {sfxUrl && <Audio src={sfxUrl} volume={0.45} />}
        {renderSharedOverlays()}
      </AbsoluteFill>
    );
  }

  // MODE 3: GREEN-SCREEN (Avatar cutout over Motion Graphics background)
  if (sceneMode === 'green-screen') {
    const gsCfg = hybridConfig.greenScreenConfig || {};
    const gsScale = Number(gsCfg.scale) || 0.92;
    const anchor = gsCfg.anchor || 'bottom-center';
    const gsSpring = spring({
      frame,
      fps,
      config: getSpringConfig(sceneMotionPreset)
    });

    const avatarW = Math.round(Math.min(width * 0.62, 660) * gsScale);
    const avatarH = Math.round(Math.min(height * 0.52, 860) * gsScale);
    const anchorStyle =
      anchor === 'bottom-left'
        ? { left: insets.left, transform: `translateY(${(1 - gsSpring) * 40}px)` }
        : anchor === 'bottom-right'
        ? { right: insets.right, transform: `translateY(${(1 - gsSpring) * 40}px)` }
        : { left: '50%', transform: `translateX(-50%) translateY(${(1 - gsSpring) * 40}px)` };

    return (
      <AbsoluteFill style={{ fontFamily: sceneFontFamily }}>
        <SceneBackground layoutVariant={scene.layoutVariant || 'ui-morph'} palette={palette} />

        {/* Motion Graphics in Safe Upper/Side Area */}
        <div
          style={{
            position: 'absolute',
            top: insets.top + captionTopOffset,
            bottom: Math.round(insets.bottom + avatarH * 0.55),
            left: insets.left,
            right: insets.right,
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 18
          }}
        >
          <div
            style={{
              width: 900,
              transform: `scale(${Math.min(0.84, bodyScale)})`,
              transformOrigin: 'top center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 18
            }}
          >
            {renderElementsList({
              bodyElements,
              palette,
              productImageUrl,
              mediaBaseUrl,
              sceneMotionPreset,
              durationInFrames
            })}
          </div>
        </div>

        {/* Cutout / Chroma Avatar Foreground inside Safe Zone */}
        <div
          style={{
            position: 'absolute',
            bottom: Math.round(insets.bottom * 0.65),
            width: avatarW,
            height: avatarH,
            borderRadius: 34,
            overflow: 'hidden',
            zIndex: 28,
            opacity: gsSpring,
            filter: gsCfg.dropShadow !== false ? 'drop-shadow(0 20px 38px rgba(0,0,0,0.65))' : 'none',
            border: hybridConfig.mediaUrl ? `2px solid ${palette[3] || '#38BDF8'}50` : 'none',
            ...anchorStyle
          }}
        >
          <AvatarMediaLayer
            hybridConfig={hybridConfig}
            mediaBaseUrl={mediaBaseUrl}
            palette={palette}
            sceneLabel={scene.label}
            durationInFrames={durationInFrames}
            compactFallback
          />
        </div>

        {sfxUrl && <Audio src={sfxUrl} volume={0.45} />}
        {renderSharedOverlays()}
      </AbsoluteFill>
    );
  }

  // MODE 4: AVATAR-CENTER-SURROUND (Centered Avatar + Motion Graphics in Free Spaces Around Face)
  if (sceneMode === 'avatar-center-surround') {
    const surround = hybridConfig.surroundLayout || { topSlot: true, sideCallouts: true, bottomDock: true };
    const slotSpring = spring({ frame, fps, config: getSpringConfig(sceneMotionPreset) });

    // Assign elements into up to 4 non-overlapping surround anchor slots inside Social Safe Zone
    const slotAssignments = [];
    bodyElements.forEach((el, idx) => {
      const id = el.baseElementId || el.elementId;
      if (bodyElements.length === 1) {
        if (id === 'el-cta-store-card' || id === 'el-product-showcase' || id === 'el-notification-pill') {
          slotAssignments.push({ el, slot: 'bottom' });
        } else {
          slotAssignments.push({ el, slot: 'top' });
        }
        return;
      }
      const cycle = ['top', 'bottom', 'left', 'right'];
      const preferred = cycle[idx % cycle.length];
      if (preferred === 'top' && !surround.topSlot) {
        slotAssignments.push({ el, slot: 'bottom' });
      } else if ((preferred === 'left' || preferred === 'right') && !surround.sideCallouts) {
        slotAssignments.push({ el, slot: idx % 2 === 0 ? 'top' : 'bottom' });
      } else if (preferred === 'bottom' && !surround.bottomDock) {
        slotAssignments.push({ el, slot: 'top' });
      } else {
        slotAssignments.push({ el, slot: preferred });
      }
    });

    const topEls = slotAssignments.filter((x) => x.slot === 'top').map((x) => x.el);
    const bottomEls = slotAssignments.filter((x) => x.slot === 'bottom').map((x) => x.el);
    const leftEls = slotAssignments.filter((x) => x.slot === 'left').map((x) => x.el);
    const rightEls = slotAssignments.filter((x) => x.slot === 'right').map((x) => x.el);

    return (
      <AbsoluteFill style={{ fontFamily: sceneFontFamily }}>
        {/* Centered Avatar Stage */}
        <AvatarMediaLayer
          hybridConfig={{ ...hybridConfig, objectPosition: hybridConfig.objectPosition || 'center 25%' }}
          mediaBaseUrl={mediaBaseUrl}
          palette={palette}
          sceneLabel={scene.label}
          durationInFrames={durationInFrames}
        />

        {/* Subtle Peripheral Scrim preserving clear central face */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background:
              'radial-gradient(ellipse 68% 48% at 50% 44%, rgba(0,0,0,0) 35%, rgba(0,0,0,0.48) 100%)',
            pointerEvents: 'none',
            zIndex: 12
          }}
        />

        {sfxUrl && <Audio src={sfxUrl} volume={0.45} />}
        {renderSharedOverlays()}

        {/* Top Surround Anchor */}
        {topEls.length > 0 && (
          <div
            style={{
              position: 'absolute',
              top: insets.top + captionTopOffset + 12,
              left: insets.left,
              right: insets.right,
              display: 'flex',
              justifyContent: 'center',
              zIndex: 28,
              opacity: slotSpring,
              transform: `translateY(${(1 - slotSpring) * -20}px)`
            }}
          >
            <div
              style={{
                width: 880,
                transform: `scale(${Math.min(0.76, bodyScale * 0.84)})`,
                transformOrigin: 'top center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 14
              }}
            >
              {renderElementsList({
                bodyElements: topEls,
                palette,
                productImageUrl,
                mediaBaseUrl,
                sceneMotionPreset,
                durationInFrames
              })}
            </div>
          </div>
        )}

        {/* Bottom Dock Surround Anchor */}
        {bottomEls.length > 0 && (
          <div
            style={{
              position: 'absolute',
              bottom: insets.bottom + captionBottomOffset + 12,
              left: insets.left,
              right: insets.right,
              display: 'flex',
              justifyContent: 'center',
              zIndex: 28,
              opacity: slotSpring,
              transform: `translateY(${(1 - slotSpring) * 20}px)`
            }}
          >
            <div
              style={{
                width: 880,
                transform: `scale(${Math.min(0.78, bodyScale * 0.86)})`,
                transformOrigin: 'bottom center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                gap: 14
              }}
            >
              {renderElementsList({
                bodyElements: bottomEls,
                palette,
                productImageUrl,
                mediaBaseUrl,
                sceneMotionPreset,
                durationInFrames
              })}
            </div>
          </div>
        )}

        {/* Left Free-Space Callout Anchor */}
        {leftEls.length > 0 && (
          <div
            style={{
              position: 'absolute',
              left: insets.left,
              top: '44%',
              transform: 'translateY(-50%)',
              width: Math.round(safeWidth * 0.38),
              zIndex: 28,
              opacity: slotSpring
            }}
          >
            <div
              style={{
                width: 720,
                transform: `scale(${Math.min(0.52, (safeWidth * 0.38) / 720)})`,
                transformOrigin: 'left center',
                display: 'flex',
                flexDirection: 'column',
                gap: 14
              }}
            >
              {renderElementsList({
                bodyElements: leftEls,
                palette,
                productImageUrl,
                mediaBaseUrl,
                sceneMotionPreset,
                durationInFrames
              })}
            </div>
          </div>
        )}

        {/* Right Free-Space Callout Anchor (strictly left of social action rail) */}
        {rightEls.length > 0 && (
          <div
            style={{
              position: 'absolute',
              right: insets.right,
              top: '44%',
              transform: 'translateY(-50%)',
              width: Math.round(safeWidth * 0.38),
              zIndex: 28,
              opacity: slotSpring
            }}
          >
            <div
              style={{
                width: 720,
                transform: `scale(${Math.min(0.52, (safeWidth * 0.38) / 720)})`,
                transformOrigin: 'right center',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'flex-end',
                gap: 14
              }}
            >
              {renderElementsList({
                bodyElements: rightEls,
                palette,
                productImageUrl,
                mediaBaseUrl,
                sceneMotionPreset,
                durationInFrames
              })}
            </div>
          </div>
        )}
      </AbsoluteFill>
    );
  }

  // MODE 5: PIP (Motion Graphics Full-Screen + Floating Avatar Card/Circle inside Safe Zone)
  if (sceneMode === 'pip') {
    const pip = hybridConfig.pipConfig || {};
    const pipSpring = spring({ frame, fps, config: getSpringConfig(sceneMotionPreset) });
    const sizeKey = pip.size || 'md';
    const baseDim = sizeKey === 'sm' ? 210 : sizeKey === 'lg' ? 320 : 260;
    const pipW = pip.shape === 'vertical-pill' ? Math.round(baseDim * 0.78) : baseDim;
    const pipH =
      pip.shape === 'circle'
        ? baseDim
        : pip.shape === 'vertical-pill'
        ? Math.round(baseDim * 1.38)
        : Math.round(baseDim * 1.15);
    const borderRadius = pip.shape === 'circle' ? 9999 : pip.shape === 'vertical-pill' ? 999 : 30;

    const pos = pip.position || 'bottom-right';
    const pipPosStyle = {
      ...(pos.includes('bottom') ? { bottom: insets.bottom + 14 } : { top: insets.top + 14 }),
      ...(pos.includes('right') ? { right: insets.right + 14 } : { left: insets.left + 14 })
    };
    const accent = palette[3] || '#38BDF8';

    return (
      <AbsoluteFill style={{ fontFamily: sceneFontFamily }}>
        <SceneBackground layoutVariant={scene.layoutVariant || 'ui-morph'} palette={palette} />
        {sfxUrl && <Audio src={sfxUrl} volume={0.45} />}
        {renderSharedOverlays()}

        {/* Motion Graphics Container Inside Safe Zone */}
        <div
          style={{
            position: 'absolute',
            top: insets.top + captionTopOffset,
            bottom: insets.bottom + captionBottomOffset,
            left: insets.left,
            right: insets.right,
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            alignItems: 'center',
            zIndex: 20
          }}
        >
          <div
            style={{
              width: 900,
              transform: `scale(${bodyScale})`,
              transformOrigin: 'center center',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 24
            }}
          >
            {bodyElements.length > 0 ? (
              renderElementsList({
                bodyElements,
                palette,
                productImageUrl,
                mediaBaseUrl,
                sceneMotionPreset,
                durationInFrames
              })
            ) : (
              HighlightHeadlineFallback && (
                <HighlightHeadlineFallback
                  props={{ headline: scene.text || scene.label, highlightWord: '' }}
                  palette={palette}
                />
              )
            )}
          </div>
        </div>

        {/* Floating PiP Avatar inside Social Safe Bounds */}
        <div
          style={{
            position: 'absolute',
            ...pipPosStyle,
            width: pipW,
            height: pipH,
            borderRadius,
            overflow: 'hidden',
            border: `4px solid ${pip.borderGlow !== false ? accent : 'rgba(255,255,255,0.4)'}`,
            boxShadow:
              pip.borderGlow !== false
                ? `0 18px 44px rgba(0,0,0,0.65), 0 0 28px ${accent}55`
                : '0 18px 44px rgba(0,0,0,0.6)',
            transform: `scale(${pipSpring})`,
            transformOrigin: 'center center',
            zIndex: 38
          }}
        >
          <AvatarMediaLayer
            hybridConfig={hybridConfig}
            mediaBaseUrl={mediaBaseUrl}
            palette={palette}
            sceneLabel={scene.label}
            durationInFrames={durationInFrames}
            compactFallback
          />
        </div>
      </AbsoluteFill>
    );
  }

  // MODE 6 (DEFAULT): MOTION-FULL (100% Motion Graphics respecting Safe Zone Insets)
  return (
    <AbsoluteFill style={{ fontFamily: sceneFontFamily }}>
      <SceneBackground layoutVariant={scene.layoutVariant || 'ui-morph'} palette={palette} />
      {sfxUrl && <Audio src={sfxUrl} volume={0.45} />}
      {renderSharedOverlays()}

      {/* Modular Scene Body Elements (Social Safe-Zone Centered) */}
      <div
        style={{
          position: 'absolute',
          top: insets.top + captionTopOffset,
          bottom: insets.bottom + captionBottomOffset,
          left: insets.left,
          right: insets.right,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 20
        }}
      >
        <div
          style={{
            width: 900,
            transform: `scale(${bodyScale})`,
            transformOrigin: 'center center',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: 24
          }}
        >
          {bodyElements.length === 0 ? (
            scene.hideFallbackHeadline ? (
              <div
                style={{
                  width: '100%',
                  height: 460,
                  borderRadius: 40,
                  border: `2px dashed ${palette[3] || '#38BDF8'}35`,
                  backgroundColor: `${palette[1] || '#131924'}44`,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 12,
                  color: palette[2] || '#FFFFFF',
                  opacity: 0.42
                }}
              >
                <div style={{ fontSize: 28, fontWeight: 800, letterSpacing: '0.08em' }}>
                  ZONA SEGURA {insets.aspectLabel}
                </div>
                <div style={{ fontSize: 24, fontWeight: 500 }}>
                  Vista previa de elemento en escena
                </div>
              </div>
            ) : (
              HighlightHeadlineFallback && (
                <HighlightHeadlineFallback
                  props={{ headline: scene.text || scene.label, highlightWord: '' }}
                  palette={palette}
                />
              )
            )
          ) : (
            renderElementsList({
              bodyElements,
              palette,
              productImageUrl,
              mediaBaseUrl,
              sceneMotionPreset,
              durationInFrames
            })
          )}
        </div>
      </div>
    </AbsoluteFill>
  );
}

export const ViralComposition = ({
  scenes = [],
  audioUrl = '',
  productImageUrl = '',
  mediaBaseUrl = '',
  sfxBaseUrl = '/api/sfx/audio',
  showSafeZoneGuide = false
}) => {
  const { fps } = useVideoConfig();
  const resolvedAudio = resolveMediaUrl(audioUrl, mediaBaseUrl);

  let cursorFrames = 0;

  return (
    <AbsoluteFill style={{ backgroundColor: '#080B10' }}>
      {/* Main ElevenLabs Voiceover Track */}
      {resolvedAudio && <Audio src={resolvedAudio} volume={1.0} />}

      {scenes.map((scene, idx) => {
        const durFrames = Math.max(15, Math.round((Number(scene.duration) || 3) * fps));
        const fromFrame = cursorFrames;
        cursorFrames += durFrames;

        return (
          <Sequence key={scene.id || idx} from={fromFrame} durationInFrames={durFrames}>
            <SceneRenderer
              scene={scene}
              sceneIdx={idx}
              totalScenes={scenes.length}
              durationInFrames={durFrames}
              productImageUrl={productImageUrl}
              mediaBaseUrl={mediaBaseUrl}
              sfxBaseUrl={sfxBaseUrl}
            />
          </Sequence>
        );
      })}

      {/* Preview-Only Social Safe Zone Visual Guide */}
      {showSafeZoneGuide && <SocialSafeZoneOverlay />}
    </AbsoluteFill>
  );
};
