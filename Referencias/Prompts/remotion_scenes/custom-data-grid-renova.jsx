// Auto-generated Remotion Scene Template via rea-video (VIDEO.md)
// Slug: custom-data-grid-renova
// Layout: data-grid | Motion: precision-curves
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from 'remotion';

export const SCENE_CONFIG_custom_data_grid_renova = {
  "slug": "custom-data-grid-renova",
  "title": "Data Grid Matrix & Kinetic Subtitles",
  "layoutVariant": "data-grid",
  "motionPreset": "precision-curves",
  "palette": [
    "#080B10",
    "#131924",
    "#FFFFFF",
    "#FBBF24",
    "#FF5A4E"
  ],
  "defaultElements": [
    "el-segmented-progress",
    "el-tiktok-captions",
    "el-data-grid"
  ]
};

export const Scene_custom_data_grid_renova = ({ scene, renderElement, palette = ["#080B10","#131924","#FFFFFF","#FBBF24","#FF5A4E"] }) => {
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
