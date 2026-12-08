// Auto-generated Remotion Scene Template via rea-video (VIDEO.md)
// Slug: heyiammallik-293397
// Layout: split-contrast | Motion: snappy-contrast
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from 'remotion';

export const SCENE_CONFIG_heyiammallik_293397 = {
  "slug": "heyiammallik-293397",
  "title": "heyiammallik-293397",
  "layoutVariant": "split-contrast",
  "motionPreset": "snappy-contrast",
  "palette": [
    "#050814",
    "#0F172A",
    "#F8FAFC",
    "#38BDF8",
    "#A855F7"
  ],
  "defaultElements": [
    "el-segmented-progress",
    "el-split-comparison",
    "el-tiktok-captions"
  ]
};

export const Scene_heyiammallik_293397 = ({ scene, renderElement, palette = ["#050814","#0F172A","#F8FAFC","#38BDF8","#A855F7"] }) => {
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
