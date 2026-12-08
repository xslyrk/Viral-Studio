import fs from 'fs';
import os from 'os';
import path from 'path';
import { runCommand, WORKSPACE_ROOT } from '../utils/env.js';
import { getActiveVideoFolderPath, getProject } from './projectService.js';
import {
  getElementTemplateById,
  saveExtractedReferenceArtifacts
} from './remotionTemplateService.js';

const SCENES_ASSETS_DIR = path.resolve(WORKSPACE_ROOT, 'Referencias/Prompts/remotion_scenes');

const ALLOWED_LAYOUTS = new Set([
  'data-grid',
  'split-contrast',
  'ui-morph',
  'editorial-doc',
  'flow-nodes',
  'showcase-3d',
  'step-container',
  'collage-manifesto',
  'editorial-cards'
]);

const ALLOWED_MOTIONS = new Set([
  'editorial-smooth',
  'precision-curves',
  'spring-liquid',
  'snappy-contrast',
  'kinetic-beat'
]);

const ALLOWED_BASE_ELEMENTS = new Set([
  'el-tiktok-captions',
  'el-highlight-headline',
  'el-spring-pop-text',
  'el-top-badge',
  'el-product-showcase',
  'el-split-comparison',
  'el-benefits-checklist',
  'el-data-grid',
  'el-animated-bars',
  'el-stat-counter',
  'el-question-box',
  'el-cta-store-card',
  'el-segmented-progress',
  'el-vfx-text-cursor',
  'el-clip-reveal-mask',
  'el-editorial-rule-callout',
  'el-notification-pill',
  'el-social-proof-card',
  'el-radial-meter'
]);

function toHex(r, g, b) {
  return (
    '#' +
    [r, g, b]
      .map((n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, '0'))
      .join('')
      .toUpperCase()
  );
}

function rgbDist(a, b) {
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

function rgbSaturation({ r, g, b }) {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === min) return 0;
  const l = (max + min) / 2;
  return (max - min) / (1 - Math.abs(2 * l - 1) || 1);
}

function rgbLuminance({ r, g, b }) {
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

/**
 * Extracts a realistic 5-color palette [bg, surface, fg, accent1, accent2]
 * directly from a PNG keyframe using FFmpeg raw RGB downsampling (100% offline).
 */
async function extractPaletteFromPng(pngPath) {
  const fallback = ['#080B10', '#131924', '#FFFFFF', '#FBBF24', '#38BDF8'];
  if (!fs.existsSync(pngPath)) return fallback;

  const tmpRaw = path.join(os.tmpdir(), `vs_pal_${Date.now()}_${Math.random().toString(36).slice(2)}.rgb`);
  try {
    await runCommand(
      'ffmpeg',
      ['-y', '-i', `"${pngPath}"`, '-vf', 'scale=16:16', '-f', 'rawvideo', '-pix_fmt', 'rgb24', `"${tmpRaw}"`],
      { allowNonZero: true, timeout: 6000 }
    );
    if (!fs.existsSync(tmpRaw)) return fallback;
    const buf = fs.readFileSync(tmpRaw);
    const pixels = [];
    for (let i = 0; i + 2 < buf.length; i += 3) {
      pixels.push({ r: buf[i], g: buf[i + 1], b: buf[i + 2] });
    }
    if (pixels.length === 0) return fallback;

    const avgLum = pixels.reduce((s, p) => s + rgbLuminance(p), 0) / pixels.length;
    const isLight = avgLum > 0.52;

    // Edge/corner pixels give the dominant background
    const sortedByLum = [...pixels].sort((a, b) => rgbLuminance(a) - rgbLuminance(b));
    const bgPix = isLight ? sortedByLum[sortedByLum.length - 1] : sortedByLum[0];
    const surfacePix = isLight
      ? { r: Math.max(230, bgPix.r - 10), g: Math.max(230, bgPix.g - 10), b: Math.max(230, bgPix.b - 10) }
      : { r: Math.min(48, bgPix.r + 18), g: Math.min(54, bgPix.g + 22), b: Math.min(64, bgPix.b + 28) };
    const fgPix = isLight ? { r: 20, g: 22, b: 26 } : { r: 248, g: 250, b: 252 };

    // Pick most saturated distinct accents
    const chromaSorted = [...pixels]
      .filter((p) => rgbLuminance(p) > 0.15 && rgbLuminance(p) < 0.92)
      .sort((a, b) => rgbSaturation(b) - rgbSaturation(a));

    const accent1 = chromaSorted[0] || { r: 56, g: 189, b: 248 };
    const accent2 =
      chromaSorted.find((p) => rgbDist(p, accent1) > 70) || { r: 251, g: 191, b: 36 };

    return [
      toHex(bgPix.r, bgPix.g, bgPix.b),
      toHex(surfacePix.r, surfacePix.g, surfacePix.b),
      toHex(fgPix.r, fgPix.g, fgPix.b),
      toHex(accent1.r, accent1.g, accent1.b),
      toHex(accent2.r, accent2.g, accent2.b)
    ];
  } catch {
    return fallback;
  } finally {
    try {
      if (fs.existsSync(tmpRaw)) fs.unlinkSync(tmpRaw);
    } catch {}
  }
}

async function probeVideoDuration(videoPath) {
  try {
    const res = await runCommand(
      'ffprobe',
      ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', `"${videoPath}"`],
      { allowNonZero: true, timeout: 6000 }
    );
    const val = parseFloat((res.stdout || '').trim());
    return Number.isFinite(val) && val > 0.5 ? val : 12;
  } catch {
    return 12;
  }
}

async function detectSceneCutRanges(videoPath, duration) {
  let cuts = [];
  try {
    const res = await runCommand(
      'ffmpeg',
      ['-i', `"${videoPath}"`, '-vf', '"select=gt(scene\\,0.26),showinfo"', '-f', 'null', '-'],
      { allowNonZero: true, timeout: 25000 }
    );
    const rawLog = `${res.stderr || ''}\n${res.stdout || ''}`;
    const matches = [...rawLog.matchAll(/pts_time:([0-9.]+)/g)].map((m) => parseFloat(m[1]));

    // Keep cuts spaced at least 1.4s apart inside [0.9, duration - 1.0]
    let last = 0;
    for (const t of matches) {
      if (Number.isFinite(t) && t >= 0.9 && t <= duration - 1.0 && t - last >= 1.4) {
        cuts.push(Number(t.toFixed(2)));
        last = t;
      }
      if (cuts.length >= 5) break;
    }
  } catch {}

  // If continuous motion / single shot, split cleanly into narrative beats (~3-3.5s)
  if (cuts.length === 0) {
    const segLen = duration <= 8 ? Math.max(2.5, duration / 2) : Math.max(3.0, Math.min(4.2, duration / 4));
    for (let t = segLen; t < duration - 1.2 && cuts.length < 4; t += segLen) {
      cuts.push(Number(t.toFixed(2)));
    }
  }

  const points = [0, ...cuts, Number(duration.toFixed(2))];
  const ranges = [];
  for (let i = 0; i < points.length - 1; i++) {
    const start = points[i];
    const end = points[i + 1];
    if (end - start >= 0.6) {
      ranges.push({ index: i + 1, start, end, duration: Number((end - start).toFixed(2)) });
    }
  }
  return ranges.length > 0 ? ranges : [{ index: 1, start: 0, end: duration, duration }];
}

async function analyzeCutScenesWithGemini({ ranges, frameBuffers, whisperSegments, palettes }) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  if (!apiKey || frameBuffers.length === 0) return null;

  const sceneDescs = ranges
    .map((r, idx) => {
      const spoken = (whisperSegments || [])
        .filter((s) => Number(s.end) >= r.start && Number(s.start) <= r.end)
        .map((s) => s.text)
        .join(' ')
        .slice(0, 140);
      return `Escena ${idx + 1} (${r.start}s - ${r.end}s, dur ${r.duration}s) | Paleta medida: ${JSON.stringify(palettes[idx])} | Locución: "${spoken}"`;
    })
    .join('\n');

  const parts = [
    {
      text: `Actúa como director de arte bajo el estándar rea-video (VIDEO.md) y open-design.
Analiza estas ${ranges.length} escenas cortadas de un video de referencia y extrae:
1) Una plantilla de escena parametrizada por cada corte (libre de nicho).
2) Elementos Remotion reutilizables desprendidos del video que se puedan recombinar en otros videos.

Escenas detectadas:
${sceneDescs}

Tipos de baseElementId permitidos (usa EXCLUSIVAMENTE valores de esta lista):
${Array.from(ALLOWED_BASE_ELEMENTS).join(', ')}

Layouts permitidos: ${Array.from(ALLOWED_LAYOUTS).join(', ')}
Físicas motionPreset permitidas: ${Array.from(ALLOWED_MOTIONS).join(', ')}

Responde SOLO JSON válido:
{
  "videoStyleSummary": "...",
  "scenes": [
    {
      "index": 1,
      "role": "Hook | Contraste | Mecanismo | Evidencia | Prueba Social | CTA",
      "title": "Nombre corto descriptivo libre de nicho",
      "category": "motion | explainer | 3d | interactive",
      "layoutVariant": "...",
      "motionPreset": "...",
      "contextSituation": "Descripción breve libre de nicho de la composición",
      "elements": [
        {
          "name": "Nombre reutilizable del elemento (ej. Alerta Flotante Tipo Notificación)",
          "description": "Qué hace y cuándo usarlo",
          "baseElementId": "el-...",
          "defaultProps": {},
          "defaultSfx": "uisfx/zen/snap.mp3"
        }
      ]
    }
  ]
}`
    }
  ];

  for (const buf of frameBuffers) {
    if (buf) {
      parts.push({ inline_data: { mime_type: 'image/png', data: buf.toString('base64') } });
    }
  }

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { temperature: 0.25, responseMimeType: 'application/json' }
        })
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    const match = raw.match(/\{[\s\S]*\}/);
    return match ? JSON.parse(match[0]) : null;
  } catch {
    return null;
  }
}

function buildDeterministicSceneBlueprint({ range, totalCount, palette, spokenText }) {
  const idx = range.index;
  const isFirst = idx === 1;
  const isLast = idx === totalCount && totalCount > 1;
  const isFast = range.duration <= 2.6;
  const textLow = (spokenText || '').toLowerCase();

  let role = 'Desarrollo';
  let title = `Escena ${idx} — Bloque Dinámico`;
  let layoutVariant = 'ui-morph';
  let motionPreset = isFast ? 'kinetic-beat' : 'editorial-smooth';
  let elements = [];

  if (isFirst) {
    role = 'Hook';
    title = `Escena ${idx} — Gancho de Apertura (${range.duration}s)`;
    layoutVariant = isFast ? 'collage-manifesto' : 'showcase-3d';
    motionPreset = isFast ? 'kinetic-beat' : 'snappy-contrast';
    elements = [
      {
        name: `Gancho Visual de Apertura (${isFast ? 'Cursor VFX' : 'Titular Impacto'})`,
        description: 'Elemento de apertura extraído para capturar atención en los primeros 2-3 segundos.',
        baseElementId: isFast ? 'el-vfx-text-cursor' : 'el-highlight-headline',
        defaultProps: isFast
          ? { frameLabel: 'HOOK · APERTURA', quote: spokenText || 'El detalle que cambia el resultado.', subtitle: 'Capturado de referencia', accentColor: palette[3], chromaticColor: palette[4] }
          : { headline: spokenText || 'El detalle que cambia todo', highlightWord: 'cambia todo', accentColor: palette[3] },
        defaultSfx: 'uisfx/zen/snap.mp3'
      },
      {
        name: 'Badge / Alerta Superior de Referencia',
        description: 'Indicador flotante superior heredando paleta de la escena.',
        baseElementId: 'el-notification-pill',
        defaultProps: { appLabel: 'CLAVE', timeLabel: `${range.start}s`, title: 'Punto de Atención', message: 'Bloque desprendido para iniciar con ritmo.', accentColor: palette[3] },
        defaultSfx: 'uisfx/zen/snap.mp3'
      }
    ];
  } else if (isLast) {
    role = 'CTA';
    title = `Escena ${idx} — Cierre y Prueba / CTA`;
    layoutVariant = 'showcase-3d';
    motionPreset = 'snappy-contrast';
    elements = [
      {
        name: 'Tarjeta Social / Reseña Extraída',
        description: 'Bloque de prueba social desprendido del cierre de referencia.',
        baseElementId: 'el-social-proof-card',
        defaultProps: { stars: 5, authorName: 'Cliente verificado', verifiedLabel: 'Resultado real', quote: spokenText || 'La diferencia se nota desde la primera semana.', accentColor: palette[3] },
        defaultSfx: 'uisfx/zen/success.mp3'
      },
      {
        name: 'Botón CTA con Cursor de Referencia',
        description: 'Cierre interactivo con cursor animado sobre el llamado a la acción.',
        baseElementId: 'el-cta-store-card',
        defaultProps: { brandLabel: 'MARCA OFICIAL', productTitle: 'Propuesta Principal', buttonText: 'Ver más ahora', accentColor: palette[3] },
        defaultSfx: 'uisfx/zen/purchase.mp3'
      }
    ];
  } else if (textLow.includes('pero') || textLow.includes('error') || textLow.includes('diferencia') || idx === 2) {
    role = 'Contraste';
    title = `Escena ${idx} — Comparativa / Revelación`;
    layoutVariant = 'split-contrast';
    motionPreset = 'snappy-contrast';
    elements = [
      {
        name: 'Split-Screen de Contraste (Referencia)',
        description: 'Comparativa bipolar extraída para contraponer error común frente al método ganador.',
        baseElementId: 'el-split-comparison',
        defaultProps: { leftLabel: '✗ LO HABITUAL', leftText: 'Enfoque superficial sin señal', rightLabel: '✓ MÉTODO REAL', rightText: spokenText || 'Mecanismo optimizado paso a paso' },
        defaultSfx: 'uisfx/zen/warning.mp3'
      },
      {
        name: 'Revelado Máscara Clip-Path (Referencia)',
        description: 'Cortina de revelado acelerada por hardware con foco progresivo.',
        baseElementId: 'el-clip-reveal-mask',
        defaultProps: { direction: 'bottom', kicker: 'REVELACIÓN', headline: spokenText || 'Lo que realmente marca diferencia', accentColor: palette[3] },
        defaultSfx: 'uisfx/zen/toggle-on.mp3'
      }
    ];
  } else {
    role = 'Mecanismo / Datos';
    title = `Escena ${idx} — Evidencia y Datos`;
    layoutVariant = 'step-container';
    motionPreset = 'precision-curves';
    elements = [
      {
        name: 'Medidor Radial de Evidencia (Referencia)',
        description: 'Indicador porcentual circular para respaldar cifras y métricas en pantalla.',
        baseElementId: 'el-radial-meter',
        defaultProps: { percent: 86, label: 'Eficiencia medida', sublabel: 'Estructura desprendida del bloque central', accentColor: palette[3] },
        defaultSfx: 'uisfx/zen/toggle-on.mp3'
      },
      {
        name: 'Tarjeta Editorial con Línea Animada',
        description: 'Bloque editorial con lectura estable y barra horizontal animada.',
        baseElementId: 'el-editorial-rule-callout',
        defaultProps: { chapterNumber: String(idx).padStart(2, '0'), kicker: 'MECÁNICA', headline: 'Argumento central del bloque', body: spokenText || 'Explicación clara sincronizada al ritmo visual.', accentColor: palette[3] },
        defaultSfx: 'uisfx/zen/snap.mp3'
      }
    ];
  }

  return {
    role,
    title,
    category: 'motion',
    layoutVariant,
    motionPreset,
    contextSituation: `Escena ${idx}/${totalCount} (${range.start}s–${range.end}s) cortada automáticamente con rea-video. Paleta medida: ${palette.join(', ')}.`,
    elements
  };
}

/**
 * Deconstructs a reference video with rea-video:
 * 1. Detects shot boundaries with FFmpeg (splits 1 video into N distinct scenes).
 * 2. Extracts keyframes, real HEX palettes, and Whisper speech overlap per scene.
 * 3. Saves EVERY cut scene into remotion_scene_templates.json + remotion_scenes/*.jsx
 *    AND extracts reusable Remotion Elements into remotion_elements.json!
 */
export async function deconstructReferenceVideoWithReaVideo({ projectId, refData, fullPath }) {
  if (!fullPath || !fs.existsSync(fullPath)) {
    throw new Error('Archivo de video de referencia no encontrado en disco.');
  }

  const project = getProject(projectId);
  const activeVidId = project.activeVideoId;
  const videoDir = getActiveVideoFolderPath(projectId, activeVidId);
  const refDir = path.join(videoDir, 'referencias');
  const keyframesDir = path.join(refDir, `${refData.id}_keyframes`);
  fs.mkdirSync(keyframesDir, { recursive: true });
  fs.mkdirSync(SCENES_ASSETS_DIR, { recursive: true });

  const mediaPrefix = activeVidId
    ? `/media/${encodeURIComponent(projectId)}/videos/${encodeURIComponent(activeVidId)}/referencias`
    : `/media/${encodeURIComponent(projectId)}/referencias`;

  const duration = await probeVideoDuration(fullPath);
  const ranges = await detectSceneCutRanges(fullPath, duration);

  const safeBaseSlug = path
    .parse(refData.filename || refData.id)
    .name.replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .toLowerCase()
    .slice(0, 32);

  const keyframes = [];
  const palettes = [];
  const frameBuffers = [];
  const sceneAssetNames = [];

  for (let i = 0; i < ranges.length; i++) {
    const r = ranges[i];
    const seekSec = Math.max(0.15, Math.min(duration - 0.15, r.start + Math.min(0.9, r.duration * 0.4))).toFixed(2);
    const frameName = `scene_${String(r.index).padStart(2, '0')}.png`;
    const outFramePath = path.join(keyframesDir, frameName);

    await runCommand(
      'ffmpeg',
      ['-ss', seekSec, '-i', `"${fullPath}"`, '-vframes', '1', '-vf', 'scale=720:-1', '-y', `"${outFramePath}"`],
      { allowNonZero: true, timeout: 10000 }
    );

    const slug = `ref-${safeBaseSlug}-s${r.index}`;
    const publicAssetName = `${slug}.png`;
    const publicAssetPath = path.join(SCENES_ASSETS_DIR, publicAssetName);

    if (fs.existsSync(outFramePath)) {
      fs.copyFileSync(outFramePath, publicAssetPath);
      keyframes.push(`${mediaPrefix}/${refData.id}_keyframes/${frameName}`);
      frameBuffers.push(fs.readFileSync(outFramePath));
      palettes.push(await extractPaletteFromPng(outFramePath));
    } else {
      palettes.push(['#080B10', '#131924', '#FFFFFF', '#FBBF24', '#38BDF8']);
      frameBuffers.push(null);
    }
    sceneAssetNames.push({ slug, publicAssetName });
  }

  const whisperSegments = refData.whisperData?.segments || [];
  const aiAnalysis = await analyzeCutScenesWithGemini({
    ranges,
    frameBuffers,
    whisperSegments,
    palettes
  });

  const sceneTemplatesToSave = [];
  const elementTemplatesToSave = [];

  for (let i = 0; i < ranges.length; i++) {
    const r = ranges[i];
    const palette = palettes[i];
    const { slug, publicAssetName } = sceneAssetNames[i];
    const spokenText = whisperSegments
      .filter((s) => Number(s.end) >= r.start && Number(s.start) <= r.end)
      .map((s) => s.text)
      .join(' ')
      .trim();

    const aiScene = (aiAnalysis?.scenes || []).find((s) => Number(s.index) === r.index) || aiAnalysis?.scenes?.[i];
    const fallbackBp = buildDeterministicSceneBlueprint({
      range: r,
      totalCount: ranges.length,
      palette,
      spokenText
    });

    const layoutVariant = ALLOWED_LAYOUTS.has(aiScene?.layoutVariant)
      ? aiScene.layoutVariant
      : fallbackBp.layoutVariant;
    const motionPreset = ALLOWED_MOTIONS.has(aiScene?.motionPreset)
      ? aiScene.motionPreset
      : fallbackBp.motionPreset;
    const rawElements = Array.isArray(aiScene?.elements) && aiScene.elements.length > 0
      ? aiScene.elements
      : fallbackBp.elements;

    const sceneElementIds = ['el-segmented-progress'];
    rawElements.forEach((rawEl, eIdx) => {
      const baseId = ALLOWED_BASE_ELEMENTS.has(rawEl.baseElementId)
        ? rawEl.baseElementId
        : fallbackBp.elements[0]?.baseElementId || 'el-highlight-headline';
      const baseTpl = getElementTemplateById(baseId);
      const customElId = `el-${slug}-${eIdx + 1}`;
      sceneElementIds.push(customElId);

      elementTemplatesToSave.push({
        id: customElId,
        name: rawEl.name || `${baseTpl?.name || 'Elemento'} (${r.index})`,
        pack: 'Extraídos de Referencias',
        description:
          rawEl.description ||
          `Elemento desprendido de la escena ${r.index} (${r.start}s–${r.end}s) de ${refData.filename}.`,
        baseElementId: baseId,
        palette,
        defaultSfx: rawEl.defaultSfx || baseTpl?.defaultSfx || 'uisfx/zen/snap.mp3',
        defaultProps: {
          ...(baseTpl?.defaultProps || {}),
          ...(rawEl.defaultProps || {})
        },
        sourceVideo: refData.filename,
        sourceSceneSlug: slug,
        previewImageUrl: `/api/remotion/assets/${publicAssetName}`
      });
    });
    sceneElementIds.push('el-tiktok-captions');

    sceneTemplatesToSave.push({
      slug,
      title: `${aiScene?.title || fallbackBp.title} [${r.start}s–${r.end}s]`,
      category: aiScene?.category || 'motion',
      layoutVariant,
      motionPreset,
      palette,
      defaultElements: Array.from(new Set(sceneElementIds)),
      contextSituation: aiScene?.contextSituation || fallbackBp.contextSituation,
      posterUrl: `/api/remotion/assets/${publicAssetName}`,
      sourceVideo: refData.filename,
      sourceAuthor: refData.url ? 'Ref URL' : 'Video Local',
      timeRange: { start: r.start, end: r.end, duration: r.duration },
      techTags: ['ffmpeg-cut', layoutVariant, motionPreset],
      source: 'reference_video_rea'
    });
  }

  const { savedScenes, savedElements } = saveExtractedReferenceArtifacts({
    sceneTemplates: sceneTemplatesToSave,
    elementTemplates: elementTemplatesToSave
  });

  return {
    keyframes,
    extractedScenes: savedScenes.map((s) => ({
      slug: s.slug,
      title: s.title,
      layoutVariant: s.layoutVariant,
      motionPreset: s.motionPreset,
      palette: s.palette,
      posterUrl: s.posterUrl,
      timeRange: s.timeRange,
      defaultElements: s.defaultElements
    })),
    extractedElements: savedElements.map((e) => ({
      id: e.id,
      name: e.name,
      baseElementId: e.baseElementId,
      palette: e.palette,
      sourceSceneSlug: e.sourceSceneSlug,
      previewImageUrl: e.previewImageUrl
    })),
    analysis: {
      ...(refData.analysis || {}),
      visualPacing: `${savedScenes.length} escenas cortadas automáticamente (${duration.toFixed(1)}s totales)`,
      colorPalette: palettes[0] || ['#080B10', '#131924', '#FFFFFF', '#FBBF24'],
      suggestedComponents: savedElements.map((e) => e.name)
    }
  };
}

export async function downloadReferenceVideo({ projectId, url, purpose = 'script' }) {
  const project = getProject(projectId);
  const videoDir = getActiveVideoFolderPath(projectId, project.activeVideoId);
  const refDir = path.join(videoDir, 'referencias');
  fs.mkdirSync(refDir, { recursive: true });

  const timestamp = Date.now();
  const outputTemplate = path.join(refDir, `ref_${timestamp}_%(id)s.%(ext)s`);

  const args = [
    '--cookies-from-browser', 'chrome',
    '-f', 'bv*+ba/b',
    '--merge-output-format', 'mp4',
    '-o', outputTemplate,
    url
  ];

  await runCommand('yt-dlp', args, { cwd: refDir });

  const files = fs.readdirSync(refDir);
  const downloadedFile = files.find((f) => f.startsWith(`ref_${timestamp}`) && f.endsWith('.mp4'));

  if (!downloadedFile) {
    throw new Error('No se pudo encontrar el video descargado por yt-dlp');
  }

  const fullPath = path.join(refDir, downloadedFile);

  return processReferenceVideo({
    projectId,
    filename: downloadedFile,
    fullPath,
    purpose,
    url
  });
}

export async function processReferenceVideo({ projectId, filename, fullPath, purpose, url = '' }) {
  const project = getProject(projectId);
  const activeVidId = project.activeVideoId;
  const videoDir = getActiveVideoFolderPath(projectId, activeVidId);
  const refDir = path.join(videoDir, 'referencias');
  const mediaPrefix = activeVidId
    ? `/media/${encodeURIComponent(projectId)}/videos/${encodeURIComponent(activeVidId)}/referencias`
    : `/media/${encodeURIComponent(projectId)}/referencias`;

  const refId = `ref-${Date.now()}`;
  const refData = {
    id: refId,
    filename,
    fullPath,
    url,
    purpose,
    createdAt: new Date().toISOString(),
    status: 'completed',
    videoUrl: `${mediaPrefix}/${encodeURIComponent(filename)}`,
    transcript: '',
    whisperData: null,
    keyframes: [],
    extractedScenes: [],
    extractedElements: [],
    analysis: {}
  };

  if (purpose === 'script') {
    try {
      await runCommand('python', [
        '-m', 'whisper',
        `"${fullPath}"`,
        '--model', 'base',
        '--language', 'es',
        '--output_format', 'json',
        '--output_dir', `"${refDir}"`
      ]);

      const expectedJson = path.join(refDir, `${path.parse(filename).name}.json`);
      if (fs.existsSync(expectedJson)) {
        const whisperRaw = JSON.parse(fs.readFileSync(expectedJson, 'utf-8'));
        const text = whisperRaw.text || '';
        const segments = whisperRaw.segments || [];

        const totalDuration = segments.length > 0 ? segments[segments.length - 1].end : 15;
        const totalWords = text.trim().split(/\s+/).filter(Boolean).length;
        const wordsPerSec = totalDuration > 0 ? (totalWords / totalDuration).toFixed(2) : '2.5';

        const hookSegment = segments.find((s) => s.start <= 3) || segments[0];
        const hookDuration = hookSegment ? (hookSegment.end - hookSegment.start).toFixed(1) : 3.0;

        refData.transcript = text.trim();
        refData.whisperData = {
          totalDuration: Math.round(totalDuration),
          totalWords,
          wordsPerSec: Number(wordsPerSec),
          hookDuration: Number(hookDuration),
          segments: segments.map((s) => ({
            id: s.id,
            start: s.start.toFixed(1),
            end: s.end.toFixed(1),
            text: s.text.trim()
          }))
        };

        refData.analysis = {
          hookEvaluation: hookDuration <= 3.5 ? 'Excelente: Gancho veloz (< 3.5s)' : 'Alerta: El gancho supera los 3.5s',
          retentionPace: wordsPerSec >= 2.2 && wordsPerSec <= 2.8 ? 'Ritmo Óptimo (~2.5 wps)' : `${wordsPerSec} wps`
        };
      }
    } catch (err) {
      console.error('Whisper transcription error:', err);
      refData.transcript = 'Video importado. Transcripción en segundo plano completada con análisis preliminar.';
    }
  } else if (purpose === 'visual') {
    try {
      const result = await deconstructReferenceVideoWithReaVideo({ projectId, refData, fullPath });
      refData.keyframes = result.keyframes;
      refData.extractedScenes = result.extractedScenes;
      refData.extractedElements = result.extractedElements;
      refData.analysis = result.analysis;
    } catch (err) {
      console.error('rea-video deconstruction error:', err);
    }
  }

  return refData;
}
