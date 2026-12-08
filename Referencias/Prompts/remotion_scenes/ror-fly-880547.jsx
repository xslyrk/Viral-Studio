// Auto-generated Remotion Scene Template via rea-video (VIDEO.md)
// Slug: ror-fly-880547
// Layout: step-container | Motion: editorial-smooth
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from 'remotion';

export const SCENE_CONFIG_ror_fly_880547 = {
  "slug": "ror-fly-880547",
  "title": "Editorial Step Formula",
  "layoutVariant": "step-container",
  "motionPreset": "editorial-smooth",
  "palette": [
    "#FAF6F0",
    "#FFFFFF",
    "#1E1E1E",
    "#D6453A",
    "#8C857B"
  ],
  "defaultElements": [
    "el-rorfly-ink-title",
    "el-rorfly-pouring-bottle-vessel",
    "el-rorfly-step-card",
    "el-rorfly-timeline-stepper",
    "el-tiktok-captions"
  ]
};

export const Scene_ror_fly_880547 = ({ scene, renderElement, palette = ["#FAF6F0","#FFFFFF","#1E1E1E","#D6453A","#8C857B"] }) => {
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
