// Auto-generated Remotion Scene Template via rea-video (VIDEO.md)
// Slug: anabology-491441
// Layout: collage-manifesto | Motion: kinetic-beat
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from 'remotion';

export const SCENE_CONFIG_anabology_491441 = {
  "slug": "anabology-491441",
  "title": "Manifesto Collage & Kinetic Beat",
  "layoutVariant": "collage-manifesto",
  "motionPreset": "kinetic-beat",
  "palette": [
    "#E6EAE4",
    "#18181B",
    "#111111",
    "#F59E0B",
    "#D946EF"
  ],
  "defaultElements": [
    "el-top-badge",
    "el-highlight-headline",
    "el-tiktok-captions"
  ]
};

export const Scene_anabology_491441 = ({ scene, renderElement, palette = ["#E6EAE4","#18181B","#111111","#F59E0B","#D946EF"] }) => {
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
