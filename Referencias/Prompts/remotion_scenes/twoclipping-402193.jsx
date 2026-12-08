// Auto-generated Remotion Scene Template via rea-video (VIDEO.md)
// Slug: twoclipping-402193
// Layout: ui-morph | Motion: spring-liquid
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from 'remotion';

export const SCENE_CONFIG_twoclipping_402193 = {
  "slug": "twoclipping-402193",
  "title": "Liquid Glass UI Morph",
  "layoutVariant": "ui-morph",
  "motionPreset": "spring-liquid",
  "palette": [
    "#EAE8E3",
    "#141416",
    "#FFFFFF",
    "#FF6B35",
    "#7C3AED"
  ],
  "defaultElements": [
    "el-segmented-progress",
    "el-top-badge",
    "el-spring-pop-text",
    "el-tiktok-captions"
  ]
};

export const Scene_twoclipping_402193 = ({ scene, renderElement, palette = ["#EAE8E3","#141416","#FFFFFF","#FF6B35","#7C3AED"] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrance = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette[0] || '#080B10',
        color: palette[2] || '#FFFFFF',
        transform: `scale(${0.97 + 0.03 * entrance})`
      }}
    >
      {(scene.elements || []).filter((el) => el.enabled !== false).map((el) => renderElement(el))}
    </AbsoluteFill>
  );
};
