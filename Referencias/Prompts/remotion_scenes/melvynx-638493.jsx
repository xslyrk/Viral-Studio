// Auto-generated Remotion Scene Template via rea-video (VIDEO.md)
// Slug: melvynx-638493
// Layout: flow-nodes | Motion: spring-liquid
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from 'remotion';

export const SCENE_CONFIG_melvynx_638493 = {
  "slug": "melvynx-638493",
  "title": "Dark Flow Nodes & Stats",
  "layoutVariant": "flow-nodes",
  "motionPreset": "spring-liquid",
  "palette": [
    "#09090B",
    "#18181B",
    "#F4F4F5",
    "#F97316",
    "#38BDF8"
  ],
  "defaultElements": [
    "el-top-badge",
    "el-stat-counter",
    "el-tiktok-captions"
  ]
};

export const Scene_melvynx_638493 = ({ scene, renderElement, palette = ["#09090B","#18181B","#F4F4F5","#F97316","#38BDF8"] }) => {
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
