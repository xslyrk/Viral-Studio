// Auto-generated Remotion Scene Template via rea-video (VIDEO.md)
// Slug: ajith-io-208546
// Layout: editorial-doc | Motion: editorial-smooth
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from 'remotion';

export const SCENE_CONFIG_ajith_io_208546 = {
  "slug": "ajith-io-208546",
  "title": "Live Editorial Document",
  "layoutVariant": "editorial-doc",
  "motionPreset": "editorial-smooth",
  "palette": [
    "#F9FAFB",
    "#FFFFFF",
    "#111827",
    "#3B82F6",
    "#6B7280"
  ],
  "defaultElements": [
    "el-question-box",
    "el-highlight-headline",
    "el-tiktok-captions"
  ]
};

export const Scene_ajith_io_208546 = ({ scene, renderElement, palette = ["#F9FAFB","#FFFFFF","#111827","#3B82F6","#6B7280"] }) => {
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
