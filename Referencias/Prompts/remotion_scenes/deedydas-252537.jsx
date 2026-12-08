// Auto-generated Remotion Scene Template via rea-video (VIDEO.md)
// Slug: deedydas-252537
// Layout: split-contrast | Motion: snappy-contrast
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from 'remotion';

export const SCENE_CONFIG_deedydas_252537 = {
  "slug": "deedydas-252537",
  "title": "High-Contrast Split Comparison",
  "layoutVariant": "split-contrast",
  "motionPreset": "snappy-contrast",
  "palette": [
    "#FFFFFF",
    "#F4F4F5",
    "#09090B",
    "#2563EB",
    "#10B981"
  ],
  "defaultElements": [
    "el-split-comparison",
    "el-animated-bars",
    "el-tiktok-captions"
  ]
};

export const Scene_deedydas_252537 = ({ scene, renderElement, palette = ["#FFFFFF","#F4F4F5","#09090B","#2563EB","#10B981"] }) => {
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
