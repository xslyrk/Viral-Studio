// Auto-generated Remotion Scene Template via rea-video (VIDEO.md)
// Slug: moritzkremb-466494
// Layout: editorial-cards | Motion: editorial-smooth
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from 'remotion';

export const SCENE_CONFIG_moritzkremb_466494 = {
  "slug": "moritzkremb-466494",
  "title": "Light Floating Value Cards",
  "layoutVariant": "editorial-cards",
  "motionPreset": "editorial-smooth",
  "palette": [
    "#F8FAFC",
    "#FFFFFF",
    "#0F172A",
    "#3B82F6",
    "#64748B"
  ],
  "defaultElements": [
    "el-highlight-headline",
    "el-product-showcase",
    "el-benefits-checklist"
  ]
};

export const Scene_moritzkremb_466494 = ({ scene, renderElement, palette = ["#F8FAFC","#FFFFFF","#0F172A","#3B82F6","#64748B"] }) => {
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
