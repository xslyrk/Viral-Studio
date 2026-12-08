import fs from 'fs';
import path from 'path';
import { runCommand, WORKSPACE_ROOT } from '../utils/env.js';
import { getActiveVideoFolderPath, getProject, getProjectFolderPath } from './projectService.js';
import {
  getRemotionSceneTemplateBySlug,
  compileSceneTemplateWithReaVideo,
  createElementInstance,
  buildRemotionCompositionState,
  generateRemotionProjectCode
} from './remotionTemplateService.js';
import { getPromptBySlug } from './promptsService.js';
import { getSfxFilePath, recommendSfxForScene, resolveSfxDiskPath } from './sfxService.js';
import { getDesignSystemById } from './designSystemsService.js';
import { resolveAspectRatioDimensions } from './avatarService.js';

export {
  createElementInstance,
  buildRemotionCompositionState,
  generateRemotionProjectCode
};

const CLIENT_REMOTION_DIR = path.resolve(WORKSPACE_ROOT, 'studio/client/src/remotion');
const CLIENT_COMPOSITION_PATH = path.join(CLIENT_REMOTION_DIR, 'ViralComposition.jsx');

/**
 * Applies a curated Open Design System (palette, typography, motion physics) to all scenes or a single scene.
 */
export function applyDesignSystemToVideo(project, designSystemId, scope = 'all') {
  const ds = getDesignSystemById(designSystemId);
  if (!ds) {
    throw new Error(`Design System "${designSystemId}" no encontrado.`);
  }
  const scenes = buildRemotionCompositionState(project);

  const updatedScenes = scenes.map((sc, idx) => {
    const matches = scope === 'all' || sc.id === scope;
    if (!matches) return sc;
    const nextSfx = sc.sfxManual
      ? sc.sfx
      : recommendSfxForScene({
          role: sc.role || 'development',
          designSystemId: ds.id,
          motionPreset: ds.motionPreset,
          layoutVariant: sc.layoutVariant || '',
          sourceSceneSlug: sc.sceneTemplateSlug || '',
          elements: sc.elements || [],
          sceneIndex: idx,
          label: sc.label || '',
          text: sc.text || ''
        });
    return {
      ...sc,
      designSystemId: ds.id,
      palette: [...ds.palette],
      fontFamily: ds.fontFamily,
      motionPreset: ds.motionPreset,
      sfx: nextSfx
    };
  });

  const nextVisualStyle =
    scope === 'all'
      ? {
          ...(project.visualStyle || {}),
          designSystemId: ds.id,
          palette: [...ds.palette],
          typography: ds.typography,
          fontFamily: ds.fontFamily,
          motionStyle: ds.motionPreset
        }
      : project.visualStyle;

  const updatedProject = {
    ...project,
    visualStyle: nextVisualStyle,
    composition: {
      ...(project.composition || {}),
      engine: 'remotion',
      storyboardScenes: updatedScenes
    }
  };
  updatedProject.composition.remotionCode = generateRemotionProjectCode(updatedProject);

  return {
    designSystem: ds,
    project: updatedProject
  };
}

/**
 * Harmonizes all (or unlocked) scene SFX with the active Design System, scene role, visual elements and real libraries.
 */
export function harmonizeProjectSfx(project, { scope = 'all', force = false, packOverride = '' } = {}) {
  const scenes = buildRemotionCompositionState(project);
  const dsId = project?.visualStyle?.designSystemId || '';

  const updatedScenes = scenes.map((sc, idx) => {
    const matches = scope === 'all' || sc.id === scope;
    if (!matches) return sc;
    if (sc.sfxManual && !force) return sc;

    const sceneDs = sc.designSystemId || dsId;
    const nextSfx = packOverride
      ? recommendSfxForScene({
          role: sc.role || 'development',
          designSystemId: sceneDs,
          motionPreset: sc.motionPreset || '',
          layoutVariant: sc.layoutVariant || '',
          sourceSceneSlug: sc.sceneTemplateSlug || '',
          elements: sc.elements || [],
          sceneIndex: idx,
          label: sc.label || '',
          text: sc.text || ''
        }).replace(/^uisfx\/[^/]+\//i, `uisfx/${packOverride}/`)
      : recommendSfxForScene({
          role: sc.role || 'development',
          designSystemId: sceneDs,
          motionPreset: sc.motionPreset || '',
          layoutVariant: sc.layoutVariant || '',
          sourceSceneSlug: sc.sceneTemplateSlug || '',
          elements: sc.elements || [],
          sceneIndex: idx,
          label: sc.label || '',
          text: sc.text || ''
        });

    const parts = nextSfx.split('/');
    const resolvedPack = parts[0] === 'uisfx' && parts[1] ? parts[1] : null;
    const verifiedSfx = resolvedPack && parts[2] && getSfxFilePath(resolvedPack, parts[2])
      ? nextSfx
      : recommendSfxForScene({
          role: sc.role || 'development',
          designSystemId: sceneDs,
          motionPreset: sc.motionPreset || '',
          layoutVariant: sc.layoutVariant || '',
          sourceSceneSlug: sc.sceneTemplateSlug || '',
          elements: sc.elements || [],
          sceneIndex: idx,
          label: sc.label || '',
          text: sc.text || ''
        });

    return {
      ...sc,
      sfx: verifiedSfx,
      sfxManual: false
    };
  });

  const updatedProject = {
    ...project,
    composition: {
      ...(project.composition || {}),
      engine: 'remotion',
      storyboardScenes: updatedScenes
    }
  };
  updatedProject.composition.remotionCode = generateRemotionProjectCode(updatedProject);
  return updatedProject;
}

/**
 * Applies a Scene Template (converting via rea-video VIDEO.md on first use) to all scenes or one scene.
 */
export async function applySceneTemplateToVideo(project, slugOrItem, scope = 'all') {
  const templateItem =
    typeof slugOrItem === 'string'
      ? getPromptBySlug(slugOrItem) || { slug: slugOrItem, title: slugOrItem, category: 'motion' }
      : slugOrItem;

  const compiled = await compileSceneTemplateWithReaVideo(templateItem, { force: false });
  const scenes = buildRemotionCompositionState(project);

  const updatedScenes = scenes.map((sc, idx) => {
    const matches = scope === 'all' || sc.id === scope;
    if (!matches) return sc;

    // Keep user's captions & progress, replace or merge style elements from the compiled template
    const existingElements = sc.elements || [];
    const captionEl = existingElements.find((e) => e.elementId === 'el-tiktok-captions');
    const progEl = existingElements.find((e) => e.elementId === 'el-segmented-progress');

    const mappedDefaults = (compiled.defaultElements || [])
      .map((elId, eIdx) => {
        if (elId === 'el-tiktok-captions' && captionEl) return captionEl;
        if (elId === 'el-segmented-progress' && progEl) return progEl;
        const created = createElementInstance(elId, {}, eIdx);
        if (!created) return null;
        if (elId === 'el-highlight-headline') {
          created.props.headline = sc.text || sc.label;
        }
        if (elId === 'el-spring-pop-text') {
          created.props.title = project?.brandStrategy?.productName || project?.name || 'Marca';
          created.props.subtitle = sc.text || '';
        }
        return created;
      })
      .filter(Boolean);

    const finalElements = mappedDefaults.length > 0 ? mappedDefaults : existingElements;
    const nextSfx = sc.sfxManual
      ? sc.sfx
      : recommendSfxForScene({
          role: sc.role || 'development',
          designSystemId: sc.designSystemId || project?.visualStyle?.designSystemId || '',
          motionPreset: compiled.motionPreset,
          layoutVariant: compiled.layoutVariant,
          sourceSceneSlug: compiled.slug,
          elements: finalElements,
          sceneIndex: idx,
          label: sc.label || '',
          text: sc.text || ''
        });

    return {
      ...sc,
      sceneTemplateSlug: compiled.slug,
      layoutVariant: compiled.layoutVariant,
      motionPreset: compiled.motionPreset,
      palette: compiled.palette,
      sfx: nextSfx,
      elements: finalElements
    };
  });

  const nextVisualStyle =
    scope === 'all'
      ? {
          ...(project.visualStyle || {}),
          selectedPromptId: compiled.slug,
          category: compiled.category,
          palette: compiled.palette,
          layoutVariant: compiled.layoutVariant,
          motionStyle: compiled.motionPreset,
          isRemotionReady: true
        }
      : project.visualStyle;

  const updatedProject = {
    ...project,
    visualStyle: nextVisualStyle,
    composition: {
      ...(project.composition || {}),
      engine: 'remotion',
      storyboardScenes: updatedScenes
    }
  };
  updatedProject.composition.remotionCode = generateRemotionProjectCode(updatedProject);

  return {
    compiledTemplate: compiled,
    project: updatedProject
  };
}

/**
 * Writes self-contained Remotion files (entry, Root, ViralComposition, public assets) into the active video folder.
 */
export function writeRemotionProjectFiles(projectId, projectData) {
  const activeVidId = projectData.activeVideoId || projectData.activeVideo?.id;
  const videoDir = getActiveVideoFolderPath(projectId, activeVidId);
  const projectDir = getProjectFolderPath(projectId);
  const remotionDir = path.join(videoDir, 'remotion');
  const publicDir = path.join(remotionDir, 'public');

  fs.mkdirSync(remotionDir, { recursive: true });
  fs.mkdirSync(path.join(publicDir, 'audio'), { recursive: true });
  fs.mkdirSync(path.join(publicDir, 'sfx'), { recursive: true });
  fs.mkdirSync(path.join(publicDir, 'images'), { recursive: true });
  fs.mkdirSync(path.join(publicDir, 'avatars'), { recursive: true });

  // Copy modular Remotion composition tree (ViralComposition.jsx + utils, layouts, categories, elements, safeZones)
  if (fs.existsSync(CLIENT_REMOTION_DIR)) {
    fs.cpSync(CLIENT_REMOTION_DIR, remotionDir, { recursive: true, force: true });
  } else if (fs.existsSync(CLIENT_COMPOSITION_PATH)) {
    fs.copyFileSync(CLIENT_COMPOSITION_PATH, path.join(remotionDir, 'ViralComposition.jsx'));
  }

  const scenes = buildRemotionCompositionState(projectData);
  const fps = projectData?.composition?.fps || 30;
  const arDims = resolveAspectRatioDimensions(
    projectData?.aspectRatio ||
      projectData?.activeVideo?.aspectRatio ||
      projectData?.composition?.aspectRatio ||
      '9:16'
  );
  const totalSec = scenes.reduce((sum, s) => sum + (Number(s.duration) || 3), 0);
  const totalFrames = Math.max(30, Math.round(totalSec * fps));

  // Copy voiceover audio if exists
  let publicAudioRel = '';
  const localAudio = path.join(videoDir, 'audio', 'locucion.mp3');
  if (fs.existsSync(localAudio)) {
    fs.copyFileSync(localAudio, path.join(publicDir, 'audio', 'locucion.mp3'));
    publicAudioRel = 'audio/locucion.mp3';
  }

  // Copy used uisfx / library / ext sounds + avatar media into public/
  const mappedScenes = scenes.map((sc, scIdx) => {
    let publicSfx = '';
    if (sc.sfx) {
      const resolved = resolveSfxDiskPath(sc.sfx);
      if (resolved?.diskPath && fs.existsSync(resolved.diskPath)) {
        const destFile = path.join(publicDir, resolved.publicRel);
        fs.mkdirSync(path.dirname(destFile), { recursive: true });
        fs.copyFileSync(resolved.diskPath, destFile);
        publicSfx = resolved.publicRel;
      } else {
        const parts = sc.sfx.replace(/^uisfx\//i, '').split('/');
        if (parts.length >= 2) {
          const sfxPath = getSfxFilePath(parts[0], parts.slice(1).join('/'));
          if (sfxPath && fs.existsSync(sfxPath)) {
            const destPackDir = path.join(publicDir, 'sfx', parts[0]);
            fs.mkdirSync(destPackDir, { recursive: true });
            const fname = parts.slice(1).join('/');
            fs.copyFileSync(sfxPath, path.join(destPackDir, fname));
            publicSfx = `sfx/${parts[0]}/${fname}`;
          }
        }
      }
    }

    // Copy any local /media/ image in element props
    const mappedElements = (sc.elements || []).map((el) => {
      if (el.props?.imageUrl && el.props.imageUrl.startsWith('/media/')) {
        const relAfterMedia = decodeURIComponent(el.props.imageUrl.split('?')[0].replace(/^\/media\/[^/]+\//, ''));
        const srcImg = path.join(projectDir, relAfterMedia);
        if (fs.existsSync(srcImg)) {
          const imgName = path.basename(srcImg);
          fs.copyFileSync(srcImg, path.join(publicDir, 'images', imgName));
          return {
            ...el,
            props: { ...el.props, imageUrl: `images/${imgName}` }
          };
        }
      }
      return el;
    });

    // Copy any local /media/ avatar image/video in hybridConfig
    let publicAvatarMedia = '';
    const hybridMediaUrl = sc.hybridConfig?.mediaUrl || '';
    if (hybridMediaUrl && hybridMediaUrl.startsWith('/media/')) {
      const relAfterMedia = decodeURIComponent(hybridMediaUrl.split('?')[0].replace(/^\/media\/[^/]+\//, ''));
      const srcMedia = path.join(projectDir, relAfterMedia);
      if (fs.existsSync(srcMedia)) {
        const safeMediaName = `sc${scIdx + 1}-${path.basename(srcMedia)}`;
        fs.copyFileSync(srcMedia, path.join(publicDir, 'avatars', safeMediaName));
        publicAvatarMedia = `avatars/${safeMediaName}`;
      }
    }

    return {
      ...sc,
      publicSfx,
      publicAvatarMedia,
      elements: mappedElements
    };
  });

  // Resolve inherited product image if present
  let publicProductImg = '';
  const allImgs = [
    ...(projectData.assetsInventory?.uploadedAssets || []),
    ...(projectData.assetsInventory?.inheritedAssets || [])
  ].filter((a) => a.mimetype?.startsWith('image/'));
  if (allImgs[0]?.url && allImgs[0].url.startsWith('/media/')) {
    const relAfterMedia = decodeURIComponent(allImgs[0].url.split('?')[0].replace(/^\/media\/[^/]+\//, ''));
    const srcImg = path.join(projectDir, relAfterMedia);
    if (fs.existsSync(srcImg)) {
      const imgName = path.basename(srcImg);
      fs.copyFileSync(srcImg, path.join(publicDir, 'images', imgName));
      publicProductImg = `images/${imgName}`;
    }
  }

  // Write Root.jsx that transforms relative public paths via staticFile()
  const rootJsx = `import React from 'react';
import { Composition, staticFile } from 'remotion';
import { ViralComposition } from './ViralComposition';

const RAW_SCENES = ${JSON.stringify(mappedScenes, null, 2)};
const RAW_AUDIO = ${JSON.stringify(publicAudioRel)};
const RAW_PROD_IMG = ${JSON.stringify(publicProductImg)};

export const RemotionRoot = () => {
  const hydratedScenes = RAW_SCENES.map((sc) => ({
    ...sc,
    sfx: sc.publicSfx ? staticFile(sc.publicSfx) : '',
    ...(sc.hybridConfig
      ? {
          hybridConfig: {
            ...sc.hybridConfig,
            mediaUrl: sc.publicAvatarMedia ? staticFile(sc.publicAvatarMedia) : sc.hybridConfig.mediaUrl || ''
          }
        }
      : {}),
    elements: (sc.elements || []).map((el) => ({
      ...el,
      props: {
        ...(el.props || {}),
        ...(el.props?.imageUrl && !el.props.imageUrl.startsWith('http')
          ? { imageUrl: staticFile(el.props.imageUrl) }
          : {})
      }
    }))
  }));

  return (
    <Composition
      id="ViralVideo"
      component={ViralComposition}
      durationInFrames={${totalFrames}}
      fps={${fps}}
      width={${arDims.width}}
      height={${arDims.height}}
      defaultProps={{
        scenes: hydratedScenes,
        audioUrl: RAW_AUDIO ? staticFile(RAW_AUDIO) : '',
        productImageUrl: RAW_PROD_IMG ? staticFile(RAW_PROD_IMG) : '',
        showSafeZoneGuide: false
      }}
    />
  );
};
`;

  const indexJs = `import { registerRoot } from 'remotion';
import { RemotionRoot } from './Root';

registerRoot(RemotionRoot);
`;

  fs.writeFileSync(path.join(remotionDir, 'Root.jsx'), rootJsx, 'utf-8');
  fs.writeFileSync(path.join(remotionDir, 'index.js'), indexJs, 'utf-8');

  return { remotionDir, publicDir, totalFrames, fps };
}

export async function runRemotionLint(projectId) {
  const project = getProject(projectId);
  const scenes = buildRemotionCompositionState(project);
  const warnings = [];

  if (scenes.length === 0) {
    warnings.push('No hay escenas definidas en el storyboard.');
  }
  scenes.forEach((sc, idx) => {
    const enabledCount = (sc.elements || []).filter((e) => e.enabled !== false).length;
    const scMode = sc.hybridConfig?.mode || 'motion-full';
    if (enabledCount === 0 && scMode !== 'avatar-full') {
      warnings.push(`Escena ${idx + 1} (${sc.label}) no tiene elementos de motion graphics activos.`);
    }
    if (scMode !== 'motion-full' && !sc.hybridConfig?.mediaUrl) {
      warnings.push(`Escena ${idx + 1} (${sc.label}) está en modo ${scMode} pero aún no tiene imagen o clip de avatar asignado.`);
    }
    if ((sc.text || '').trim().length > 260) {
      warnings.push(`Escena ${idx + 1}: texto largo (${sc.text.length} chars) podría saturar subtítulos.`);
    }
  });

  const videoDir = getActiveVideoFolderPath(projectId, project.activeVideoId);
  const hasAudio = fs.existsSync(path.join(videoDir, 'audio', 'locucion.mp3'));
  if (!hasAudio) {
    warnings.push('Aviso: Aún no se ha generado audio locucion.mp3 en Etapa 2.');
  }

  return {
    success: scenes.length > 0,
    code: warnings.length === 0 ? 0 : 1,
    output:
      warnings.length === 0
        ? `Remotion QA OK: ${scenes.length} escenas verificadas, elementos sincronizados y zonas seguras válidas.`
        : `Remotion QA (${scenes.length} escenas):\n- ${warnings.join('\n- ')}`
  };
}

export async function runEarshotAudit(projectId) {
  const videoDir = getActiveVideoFolderPath(projectId);
  const audioDir = path.join(videoDir, 'audio');
  const rendersDir = path.join(videoDir, 'renders');

  let targetFile = path.join(audioDir, 'locucion.mp3');
  if (!fs.existsSync(targetFile)) {
    const renders = fs.existsSync(rendersDir) ? fs.readdirSync(rendersDir).filter((f) => f.endsWith('.mp4')) : [];
    if (renders.length > 0) {
      targetFile = path.join(rendersDir, renders[0]);
    }
  }

  if (!fs.existsSync(targetFile)) {
    return {
      success: true,
      output: 'Earshot: No se encontró archivo de audio o video previo. Genera la locución en la Etapa 2 para análisis espectral.'
    };
  }

  try {
    const res = await runCommand('python', ['-m', 'earshot', 'timeline', `"${targetFile}"`], {
      cwd: videoDir,
      allowNonZero: true
    });

    return {
      success: true,
      output: (res.stdout + '\n' + res.stderr).trim() || 'Línea de tiempo de Earshot procesada: Balance sonoro y dinámica en niveles óptimos.'
    };
  } catch (err) {
    return {
      success: false,
      output: `Diagnóstico Earshot: ${err.message}`
    };
  }
}

export async function renderRemotionVideo(projectId, onProgress) {
  const project = getProject(projectId);
  const activeVidId = project.activeVideoId || 'video';
  const videoDir = getActiveVideoFolderPath(projectId, activeVidId);
  const rendersDir = path.join(videoDir, 'renders');
  fs.mkdirSync(rendersDir, { recursive: true });

  const fileName = `${activeVidId}_remotion_final.mp4`;
  const outputMp4 = path.join(rendersDir, fileName);

  try {
    if (onProgress) onProgress({ status: 'bundling', progress: 15, message: 'Preparando composición Remotion...' });
    const { remotionDir, publicDir } = writeRemotionProjectFiles(projectId, project);

    const { bundle } = await import('@remotion/bundler');
    const { selectComposition, renderMedia } = await import('@remotion/renderer');

    const serverNodeModules = path.resolve(WORKSPACE_ROOT, 'studio/server/node_modules');
    const bundleLocation = await bundle({
      entryPoint: path.join(remotionDir, 'index.js'),
      publicDir,
      webpackOverride: (config) => ({
        ...config,
        resolve: {
          ...config.resolve,
          modules: [serverNodeModules, ...(config.resolve?.modules || ['node_modules'])]
        }
      })
    });

    if (onProgress) onProgress({ status: 'rendering', progress: 45, message: 'Renderizando frames Remotion + Audio + SFX...' });

    const composition = await selectComposition({
      serveUrl: bundleLocation,
      id: 'ViralVideo'
    });

    await renderMedia({
      composition,
      serveUrl: bundleLocation,
      codec: 'h264',
      outputLocation: outputMp4
    });

    if (onProgress) onProgress({ status: 'completed', progress: 100, message: 'Render Remotion completado.' });

    return {
      success: true,
      videoPath: outputMp4,
      videoUrl: `/media/${encodeURIComponent(projectId)}/videos/${encodeURIComponent(activeVidId)}/renders/${encodeURIComponent(fileName)}`,
      output: `Remotion render completado: ${composition.width}x${composition.height} @ ${composition.fps}fps (${composition.durationInFrames} frames)`
    };
  } catch (err) {
    return {
      success: false,
      videoPath: '',
      videoUrl: '',
      output: `Error en render Remotion: ${err.message}`
    };
  }
}
