import fs from 'fs';
import path from 'path';
import { WORKSPACE_ROOT } from '../utils/env.js';

const UISFX_ROOT = path.resolve(
  WORKSPACE_ROOT,
  '.agents/skills/real-sfx/vendor/node_modules/uisfx/sounds'
);
const REAL_SFX_DIR = path.resolve(WORKSPACE_ROOT, 'Referencias/SFX');
const REAL_SFX_SKILL_INDEX = path.resolve(
  WORKSPACE_ROOT,
  '.agents/skills/real-sfx/library_index.json'
);

const AUDIO_EXT_RE = /\.(mp3|wav|ogg|m4a|aac|flac)$/i;

/**
 * Taxonomía unificada de estéticas sonoras (sin mezclar packs chiptune 8-bit con audio limpio de estudio/orgánico).
 */
export const PACK_PROFILES = {
  studio: {
    name: 'studio',
    label: 'Estudio & Broadcast',
    aestheticCategory: 'Limpio & Studio',
    character: 'Transientes nítidos de estudio sin color retro',
    isRetro8Bit: false,
    priority: 1
  },
  organic: {
    name: 'organic',
    label: 'Orgánico & Cálido',
    aestheticCategory: 'Editorial & Orgánico',
    character: 'Foley sutil, madera, papel y gotas cálidas',
    isRetro8Bit: false,
    priority: 2
  },
  soft: {
    name: 'soft',
    label: 'Suave & Humano',
    aestheticCategory: 'Editorial & Orgánico',
    character: 'Toques amortiguados ideales para salud, bienestar y piel',
    isRetro8Bit: false,
    priority: 3
  },
  minimal: {
    name: 'minimal',
    label: 'Minimalista & Apple UI',
    aestheticCategory: 'Limpio & Studio',
    character: 'Micro-pulsos limpios, discretos y modernos',
    isRetro8Bit: false,
    priority: 4
  },
  glass: {
    name: 'glass',
    label: 'Cristal & Lujo',
    aestheticCategory: 'Cinematográfico & Cristal',
    character: 'Resonancias vítreas claras y brillos elegantes',
    isRetro8Bit: false,
    priority: 5
  },
  cinematic: {
    name: 'cinematic',
    label: 'Cinematográfico & Impacto',
    aestheticCategory: 'Cinematográfico & Cristal',
    character: 'Impactos profundos, cuerpo y peso dramático',
    isRetro8Bit: false,
    priority: 6
  },
  dreamy: {
    name: 'dreamy',
    label: 'Etéreo & Atmosférico',
    aestheticCategory: 'Cinematográfico & Cristal',
    character: 'Tonos armónicos suaves y transiciones envolventes',
    isRetro8Bit: false,
    priority: 7
  },
  mechanical: {
    name: 'mechanical',
    label: 'Táctil & Mecánico',
    aestheticCategory: 'Táctil & Mecánico',
    character: 'Clicks físicos de precisión, switches y mecanismos',
    isRetro8Bit: false,
    priority: 8
  },
  rubber: {
    name: 'rubber',
    label: 'Pop Elástico & Dinámico',
    aestheticCategory: 'Energético & Pop',
    character: 'Rebotes elásticos modernos sin timbre chiptune',
    isRetro8Bit: false,
    priority: 9
  },
  scifi: {
    name: 'scifi',
    label: 'Tech & Futurista',
    aestheticCategory: 'Táctil & Mecánico',
    character: 'Pulsos digitales precisos de interfaz avanzada',
    isRetro8Bit: false,
    priority: 10
  },
  zen: {
    name: 'zen',
    label: 'Zen (Estilo 8-Bit)',
    aestheticCategory: 'Retro / 8-bit',
    character: 'Timbre sintetizado retro 8-bit — usar solo si buscas estética chiptune',
    isRetro8Bit: true,
    priority: 98
  },
  arcade: {
    name: 'arcade',
    label: 'Arcade (Retro Game)',
    aestheticCategory: 'Retro / 8-bit',
    character: 'Efectos arcade clásicos 8-bit/16-bit de videojuego',
    isRetro8Bit: true,
    priority: 99
  }
};

export const INTENT_TAXONOMY = [
  { id: 'hook_impact', label: 'Gancho / Apertura' },
  { id: 'transition_swipe', label: 'Transición / Corte' },
  { id: 'data_reveal', label: 'Datos / Conteo' },
  { id: 'formula_progress', label: 'Proceso / Foley / Líquido' },
  { id: 'success_proof', label: 'Prueba / Logro / Chime' },
  { id: 'alert_friction', label: 'Alerta / Mito / Dolor' },
  { id: 'interaction_ui', label: 'Interacción UI / Social' },
  { id: 'cta_conversion', label: 'CTA / Compra / Cierre' }
];

export const DESIGN_SYSTEM_SOUND_PROFILES = {
  'warm-editorial': { primary: 'organic', secondary: 'soft', aestheticCategory: 'Editorial & Orgánico' },
  editorial: { primary: 'organic', secondary: 'soft', aestheticCategory: 'Editorial & Orgánico' },
  apple: { primary: 'minimal', secondary: 'studio', aestheticCategory: 'Limpio & Studio' },
  'atelier-zero': { primary: 'minimal', secondary: 'soft', aestheticCategory: 'Limpio & Studio' },
  luxury: { primary: 'glass', secondary: 'cinematic', aestheticCategory: 'Cinematográfico & Cristal' },
  glassmorphism: { primary: 'glass', secondary: 'dreamy', aestheticCategory: 'Cinematográfico & Cristal' },
  'linear-app': { primary: 'studio', secondary: 'mechanical', aestheticCategory: 'Limpio & Studio' },
  stripe: { primary: 'studio', secondary: 'minimal', aestheticCategory: 'Limpio & Studio' },
  notion: { primary: 'mechanical', secondary: 'minimal', aestheticCategory: 'Táctil & Mecánico' },
  bold: { primary: 'cinematic', secondary: 'studio', aestheticCategory: 'Cinematográfico & Cristal' },
  nike: { primary: 'cinematic', secondary: 'mechanical', aestheticCategory: 'Cinematográfico & Cristal' },
  duolingo: { primary: 'rubber', secondary: 'soft', aestheticCategory: 'Energético & Pop' }
};

let cachedSounds = null;
let cachedPacks = null;
let cachedRealCount = 0;

function inferSoundIntent(nameOrTags = '') {
  const s = nameOrTags.toLowerCase();
  if (/(^|[\s_-])(start|wake|open|focus|expand|hit|sub_drop|subdrop|riser|whoosh|impact)/.test(s)) {
    return 'hook_impact';
  }
  if (/(^|[\s_-])(swipe|forward|skip-next|skip-previous|back|collapse|reorder|transition)/.test(s)) {
    return 'transition_swipe';
  }
  if (/(^|[\s_-])(typing|progress-step|scanning|info|checkpoint|seek|data|click|tick)/.test(s)) {
    return 'data_reveal';
  }
  if (/(^|[\s_-])(connect|drop|drag-start|release|hover|water|foley|paper|pour|liquid)/.test(s)) {
    return 'formula_progress';
  }
  if (/(^|[\s_-])(success|complete|check|achievement|reward|badge|streak|bonus|level-up|chime)/.test(s)) {
    return 'success_proof';
  }
  if (/(^|[\s_-])(warning|error|blocked|invalid-drop|cancel|delete|uncheck|deselect|glitch)/.test(s)) {
    return 'alert_friction';
  }
  if (/(^|[\s_-])(purchase|checkout|add-to-cart|coupon|unlock|coin|cart)/.test(s)) {
    return 'cta_conversion';
  }
  return 'interaction_ui';
}

function getIntentLabel(intentId) {
  return INTENT_TAXONOMY.find((i) => i.id === intentId)?.label || 'Interacción UI / Social';
}

function inferLibraryAesthetic(categoryName = '', roles = []) {
  const text = `${categoryName} ${roles.join(' ')}`.toLowerCase();
  if (/organic|foley|water|paper|wood|natur|warm/.test(text)) return 'Editorial & Orgánico';
  if (/cinematic|hit|sub_drop|riser|whoosh|impact|design|glass|chime/.test(text)) return 'Cinematográfico & Cristal';
  if (/click|typing|mechanical|camera|switch|scifi|glitch/.test(text)) return 'Táctil & Mecánico';
  if (/pop|cartoon|meme|rubber/.test(text)) return 'Energético & Pop';
  if (/8bit|retro|arcade/.test(text)) return 'Retro / 8-bit';
  return 'Grabación Real (SFX)';
}

function resolveAvailableFile(pack, cueFile, fallbackPack = 'studio') {
  const candidates = [
    path.join(UISFX_ROOT, pack, cueFile),
    path.join(UISFX_ROOT, fallbackPack, cueFile),
    path.join(UISFX_ROOT, 'studio', cueFile)
  ];
  for (let i = 0; i < candidates.length; i += 1) {
    if (fs.existsSync(candidates[i])) {
      const chosenPack = i === 0 ? pack : i === 1 ? fallbackPack : 'studio';
      return `uisfx/${chosenPack}/${cueFile}`;
    }
  }
  return `uisfx/studio/open.mp3`;
}

function collectWorkspaceLibraryFiles() {
  const entries = [];
  if (!fs.existsSync(REAL_SFX_DIR)) return entries;

  const walk = (dir, topCategory = '') => {
    const items = fs.readdirSync(dir, { withFileTypes: true });
    for (const item of items) {
      const fullPath = path.join(dir, item.name);
      if (item.isDirectory()) {
        walk(fullPath, topCategory || item.name);
      } else if (item.isFile() && AUDIO_EXT_RE.test(item.name)) {
        const relFromLib = path.relative(REAL_SFX_DIR, fullPath).split(path.sep).join('/');
        const category = topCategory || 'general';
        const baseName = item.name.replace(AUDIO_EXT_RE, '');
        const intent = inferSoundIntent(`${category} ${baseName}`);
        const aestheticCategory = inferLibraryAesthetic(category, [baseName]);
        entries.push({
          id: `lib/${relFromLib}`,
          name: baseName,
          filename: item.name,
          pack: `lib-${category}`,
          packLabel: `Librería Real: ${category}`,
          aestheticCategory,
          character: 'Grabación real en Referencias/SFX',
          isRetro8Bit: false,
          sourceType: 'real-library',
          intent,
          intentLabel: getIntentLabel(intent),
          relPath: `library/${relFromLib}`,
          previewUrl: `/api/sfx/audio/library/${relFromLib.split('/').map(encodeURIComponent).join('/')}`,
          absPath: fullPath
        });
      }
    }
  };
  walk(REAL_SFX_DIR);
  return entries;
}

function collectSkillLibraryIndexEntries() {
  const entries = [];
  if (!fs.existsSync(REAL_SFX_SKILL_INDEX)) return entries;
  try {
    const raw = JSON.parse(fs.readFileSync(REAL_SFX_SKILL_INDEX, 'utf8'));
    const list = Array.isArray(raw?.entries) ? raw.entries : [];
    for (const item of list) {
      if (!item?.path || !fs.existsSync(item.path)) continue;
      const roles = Array.isArray(item.roles) ? item.roles : [];
      const packName = item.library ? `ext-${item.library}` : 'ext-real';
      const baseName = path.basename(item.path, path.extname(item.path));
      const intent = inferSoundIntent(`${roles.join(' ')} ${baseName}`);
      const aestheticCategory = inferLibraryAesthetic(item.category || packName, roles);
      const encodedId = Buffer.from(item.path, 'utf8').toString('base64url');
      entries.push({
        id: `ext/${encodedId}`,
        name: baseName,
        filename: path.basename(item.path),
        pack: packName,
        packLabel: `Librería Externa (${item.library || 'real-sfx'})`,
        aestheticCategory,
        character: `Roles: ${roles.join(', ') || 'audio real'}`,
        isRetro8Bit: false,
        sourceType: 'real-library',
        intent,
        intentLabel: getIntentLabel(intent),
        durationSec: item.active_dur || item.dur || null,
        relPath: `ext/${encodedId}/${path.basename(item.path)}`,
        previewUrl: `/api/sfx/audio/ext/${encodedId}/${encodeURIComponent(path.basename(item.path))}`,
        absPath: item.path
      });
    }
  } catch {
    // Ignore malformed external index
  }
  return entries;
}

/**
 * Indexes all SFX packs (`uisfx` + `Referencias/SFX` + `real-sfx/library_index.json`) with aesthetic and intent metadata.
 */
export function indexSfxLibrary(forceRefresh = false) {
  if (cachedSounds && !forceRefresh) {
    return { sounds: cachedSounds, packs: cachedPacks, realLibraryCount: cachedRealCount };
  }

  const sounds = [];
  const packMap = new Map();

  // 1. Index real recorded libraries first (Referencias/SFX and real-sfx library_index.json)
  const realEntries = [...collectWorkspaceLibraryFiles(), ...collectSkillLibraryIndexEntries()];
  cachedRealCount = realEntries.length;

  for (const entry of realEntries) {
    sounds.push(entry);
    if (!packMap.has(entry.pack)) {
      packMap.set(entry.pack, {
        name: entry.pack,
        label: entry.packLabel,
        aestheticCategory: entry.aestheticCategory,
        character: entry.character,
        isRetro8Bit: false,
        sourceType: 'real-library',
        priority: 0,
        count: 0
      });
    }
    packMap.get(entry.pack).count += 1;
  }

  // 2. Index the 12 uisfx packs with rich aesthetic & narrative intent classification
  if (fs.existsSync(UISFX_ROOT)) {
    const dirs = fs.readdirSync(UISFX_ROOT, { withFileTypes: true });
    for (const dir of dirs) {
      if (!dir.isDirectory()) continue;
      const packName = dir.name;
      const profile = PACK_PROFILES[packName] || {
        name: packName,
        label: packName,
        aestheticCategory: 'Limpio & Studio',
        character: 'Pack UI integrado',
        isRetro8Bit: false,
        priority: 50
      };

      const packDir = path.join(UISFX_ROOT, packName);
      const files = fs
        .readdirSync(packDir)
        .filter((f) => AUDIO_EXT_RE.test(f));

      packMap.set(packName, {
        name: packName,
        label: profile.label,
        aestheticCategory: profile.aestheticCategory,
        character: profile.character,
        isRetro8Bit: profile.isRetro8Bit,
        sourceType: 'uisfx',
        priority: profile.priority,
        count: files.length
      });

      for (const file of files) {
        const baseName = file.replace(AUDIO_EXT_RE, '');
        const intent = inferSoundIntent(baseName);
        sounds.push({
          id: `${packName}/${baseName}`,
          name: baseName,
          filename: file,
          pack: packName,
          packLabel: profile.label,
          aestheticCategory: profile.aestheticCategory,
          character: profile.character,
          isRetro8Bit: profile.isRetro8Bit,
          sourceType: 'uisfx',
          intent,
          intentLabel: getIntentLabel(intent),
          relPath: `uisfx/${packName}/${file}`,
          previewUrl: `/api/sfx/audio/${encodeURIComponent(packName)}/${encodeURIComponent(file)}`
        });
      }
    }
  }

  const packs = Array.from(packMap.values()).sort(
    (a, b) => (a.priority ?? 50) - (b.priority ?? 50) || a.name.localeCompare(b.name)
  );

  cachedSounds = sounds;
  cachedPacks = packs;
  return { sounds, packs, realLibraryCount: cachedRealCount };
}

export function searchSfx({
  query = '',
  pack = '',
  aesthetic = '',
  intent = '',
  sourceType = '',
  exclude8bit = false,
  limit = 180
} = {}) {
  const { sounds, packs, realLibraryCount } = indexSfxLibrary();
  let filtered = sounds;

  if (exclude8bit === true || exclude8bit === 'true') {
    filtered = filtered.filter((s) => !s.isRetro8Bit);
  }
  if (sourceType && sourceType !== 'all') {
    filtered = filtered.filter((s) => s.sourceType === sourceType);
  }
  if (pack && pack !== 'all') {
    filtered = filtered.filter((s) => s.pack === pack);
  }
  if (aesthetic && aesthetic !== 'all') {
    filtered = filtered.filter((s) => s.aestheticCategory === aesthetic);
  }
  if (intent && intent !== 'all') {
    filtered = filtered.filter((s) => s.intent === intent);
  }
  if (query && query.trim()) {
    const q = query.trim().toLowerCase();
    filtered = filtered.filter(
      (s) =>
        s.name.toLowerCase().includes(q) ||
        s.packLabel.toLowerCase().includes(q) ||
        s.aestheticCategory.toLowerCase().includes(q) ||
        s.intentLabel.toLowerCase().includes(q) ||
        s.relPath.toLowerCase().includes(q)
    );
  }

  const aestheticCategories = Array.from(
    new Set(packs.map((p) => p.aestheticCategory))
  );

  return {
    total: sounds.length,
    filteredTotal: filtered.length,
    realLibraryCount,
    packs,
    aestheticCategories,
    intents: INTENT_TAXONOMY,
    designSystemProfiles: DESIGN_SYSTEM_SOUND_PROFILES,
    items: filtered.slice(0, Math.max(1, Number(limit) || 180))
  };
}

/**
 * Resolves filesystem path safely for uisfx/<pack>/<file>, library/<subpath>, or ext/<b64>/<file>.
 */
export function getSfxFilePath(packOrSource, filename) {
  if (!packOrSource || !filename) return null;

  if (packOrSource === 'library') {
    const cleanRel = filename.replace(/\\/g, '/').replace(/^\/+/, '');
    const resolved = path.resolve(REAL_SFX_DIR, cleanRel);
    if (!resolved.startsWith(REAL_SFX_DIR + path.sep)) return null;
    return fs.existsSync(resolved) ? resolved : null;
  }

  if (packOrSource === 'ext') {
    const slashIdx = filename.indexOf('/');
    const encoded = slashIdx >= 0 ? filename.slice(0, slashIdx) : filename;
    try {
      const targetPath = Buffer.from(encoded, 'base64url').toString('utf8');
      const { sounds } = indexSfxLibrary();
      const allowed = sounds.some((s) => s.sourceType === 'real-library' && s.absPath === targetPath);
      if (allowed && fs.existsSync(targetPath)) return targetPath;
    } catch {
      return null;
    }
    return null;
  }

  const cleanPack = path.basename(packOrSource);
  const cleanFile = path.basename(filename);
  const resolved = path.resolve(UISFX_ROOT, cleanPack, cleanFile);
  if (!resolved.startsWith(UISFX_ROOT + path.sep)) return null;
  return fs.existsSync(resolved) ? resolved : null;
}

/**
 * Resolves any stored sc.sfx string ('uisfx/...', 'library/...', 'ext/...') into an absolute disk path.
 */
export function resolveSfxDiskPath(sfxRef = '') {
  if (!sfxRef || typeof sfxRef !== 'string') return null;
  const trimmed = sfxRef.trim();
  if (/^library\//i.test(trimmed)) {
    const rel = trimmed.replace(/^library\//i, '');
    return {
      sourceType: 'real-library',
      publicRel: `sfx/library/${rel}`,
      diskPath: getSfxFilePath('library', rel)
    };
  }
  if (/^ext\//i.test(trimmed)) {
    const rest = trimmed.replace(/^ext\//i, '');
    const diskPath = getSfxFilePath('ext', rest);
    const fname = diskPath ? path.basename(diskPath) : 'effect.mp3';
    return {
      sourceType: 'real-library',
      publicRel: `sfx/ext/${fname}`,
      diskPath
    };
  }
  const parts = trimmed.replace(/^uisfx\//i, '').split('/');
  if (parts.length >= 2) {
    const pack = parts[0];
    const fname = parts.slice(1).join('/');
    return {
      sourceType: 'uisfx',
      publicRel: `sfx/${pack}/${fname}`,
      diskPath: getSfxFilePath(pack, fname)
    };
  }
  return null;
}

export function isLegacyOrGenericSfx(sfxPath = '') {
  if (!sfxPath || !sfxPath.trim()) return true;
  return /^uisfx\/(zen|arcade)\//i.test(sfxPath.trim());
}

/**
 * Recommends a non-8-bit default SFX for an Element Template based on its functional role and optional Design System.
 */
export function recommendSfxForElement(elementId = '', options = {}) {
  const { designSystemId = '', packOverride = '' } = options;
  const dsProfile = DESIGN_SYSTEM_SOUND_PROFILES[designSystemId] || null;
  const basePack = packOverride || dsProfile?.primary || null;

  const silent = new Set(['el-tiktok-captions', 'el-top-badge', 'el-segmented-progress', 'el-animated-bars']);
  if (silent.has(elementId)) return '';

  const elementMap = {
    'el-highlight-headline': { pack: 'cinematic', file: 'open.mp3' },
    'el-spring-pop-text': { pack: 'studio', file: 'focus.mp3' },
    'el-vfx-text-cursor': { pack: 'mechanical', file: 'typing.mp3' },
    'el-product-showcase': { pack: 'glass', file: 'reward.mp3' },
    'el-split-comparison': { pack: 'studio', file: 'swipe.mp3' },
    'el-benefits-checklist': { pack: 'soft', file: 'check.mp3' },
    'el-clip-reveal-mask': { pack: 'organic', file: 'expand.mp3' },
    'el-social-proof-card': { pack: 'minimal', file: 'notification.mp3' },
    'el-carousel-3d': { pack: 'glass', file: 'forward.mp3' },
    'el-data-grid': { pack: 'mechanical', file: 'progress-step.mp3' },
    'el-stat-counter': { pack: 'studio', file: 'checkpoint.mp3' },
    'el-editorial-rule-callout': { pack: 'organic', file: 'open.mp3' },
    'el-radial-meter': { pack: 'minimal', file: 'complete.mp3' },
    'el-myth-vs-truth-cards': { pack: 'studio', file: 'warning.mp3' },
    'el-question-box': { pack: 'soft', file: 'mention.mp3' },
    'el-cta-store-card': { pack: 'glass', file: 'purchase.mp3' },
    'el-notification-pill': { pack: 'minimal', file: 'notification.mp3' },
    'el-rorfly-ink-title': { pack: 'organic', file: 'start.mp3' },
    'el-rorfly-step-card': { pack: 'organic', file: 'progress-step.mp3' },
    'el-rorfly-timeline-stepper': { pack: 'organic', file: 'checkpoint.mp3' },
    'el-rorfly-liquid-vessel': { pack: 'organic', file: 'drop.mp3' },
    'el-rorfly-pouring-bottle-vessel': { pack: 'organic', file: 'connect.mp3' },
    'el-phone-fan-carousel': { pack: 'minimal', file: 'swipe.mp3' },
    'el-chaos-to-one-lockup': { pack: 'cinematic', file: 'collapse.mp3' }
  };

  const rule = elementMap[elementId] || { pack: 'studio', file: 'select.mp3' };
  const targetPack = basePack || rule.pack;
  const targetCue = rule.fallbackFile && !fs.existsSync(path.join(UISFX_ROOT, targetPack, rule.file))
    ? rule.fallbackFile
    : rule.file;

  return resolveAvailableFile(targetPack, targetCue, rule.pack);
}

/**
 * Recommends a cohesive SFX for a scene considering Design System, visual template, elements, role and sceneIndex.
 * Prioritizes real recorded libraries (`Referencias/SFX`) when available for the scene's intent,
 * and otherwise selects curated non-8-bit aesthetic cues from `studio`, `organic`, `soft`, `glass`, `minimal`, `cinematic`, `mechanical`.
 */
export function recommendSfxForScene({
  role = 'development',
  designSystemId = '',
  motionPreset = '',
  layoutVariant = '',
  sourceSceneSlug = '',
  elements = [],
  sceneIndex = 0,
  label = '',
  text = ''
} = {}) {
  const dsProfile = DESIGN_SYSTEM_SOUND_PROFILES[designSystemId] || null;
  let primaryPack = dsProfile?.primary || 'studio';
  let secondaryPack = dsProfile?.secondary || 'organic';

  if (!dsProfile) {
    const slugHint = `${sourceSceneSlug} ${layoutVariant} ${motionPreset}`.toLowerCase();
    if (/ror-fly|editorial|warm|organic|cream|ink/.test(slugHint)) {
      primaryPack = 'organic';
      secondaryPack = 'soft';
    } else if (/glass|luxury|gold|crystal/.test(slugHint)) {
      primaryPack = 'glass';
      secondaryPack = 'cinematic';
    } else if (/kinetic|nike|bold|hero/.test(slugHint)) {
      primaryPack = 'cinematic';
      secondaryPack = 'studio';
    } else if (/apple|minimal|atelier/.test(slugHint)) {
      primaryPack = 'minimal';
      secondaryPack = 'studio';
    }
  }

  const elementIds = (elements || []).map((e) => e.baseElementId || e.elementId || '');
  const blob = `${label} ${text}`.toLowerCase();

  // Check if user has added real recorded SFX in Referencias/SFX matching this scene intent
  const { sounds } = indexSfxLibrary();
  const realLibSounds = sounds.filter((s) => s.sourceType === 'real-library');

  // Determine exact narrative intent + varied cue choices per role & visual actors
  let intent = 'interaction_ui';
  let cueCandidates = ['select.mp3', 'focus.mp3', 'expand.mp3'];
  let preferredPack = primaryPack;

  if (elementIds.includes('el-rorfly-pouring-bottle-vessel') || elementIds.includes('el-rorfly-liquid-vessel')) {
    intent = 'formula_progress';
    preferredPack = dsProfile ? primaryPack : 'organic';
    cueCandidates = ['drop.mp3', 'connect.mp3', 'release.mp3'];
  } else if (elementIds.includes('el-cta-store-card') || role === 'cta') {
    intent = 'cta_conversion';
    preferredPack = primaryPack === 'cinematic' ? 'glass' : secondaryPack;
    cueCandidates = ['complete.mp3', 'unlock.mp3', 'purchase.mp3', 'success.mp3'];
  } else if (role === 'hook' || sceneIndex === 0) {
    intent = 'hook_impact';
    cueCandidates = ['open.mp3', 'focus.mp3', 'start.mp3'];
  } else if (
    role === 'conflict' ||
    elementIds.includes('el-myth-vs-truth-cards') ||
    elementIds.includes('el-chaos-to-one-lockup') ||
    /(mito|error|dolor|problema|superficie|mal|oxid)/.test(blob)
  ) {
    intent = 'alert_friction';
    cueCandidates = ['warning.mp3', 'collapse.mp3', 'cancel.mp3'];
  } else if (
    elementIds.includes('el-data-grid') ||
    elementIds.includes('el-stat-counter') ||
    elementIds.includes('el-animated-bars') ||
    elementIds.includes('el-radial-meter') ||
    role === 'proof'
  ) {
    intent = 'data_reveal';
    preferredPack = primaryPack === 'organic' ? 'soft' : 'mechanical';
    cueCandidates = ['progress-step.mp3', 'checkpoint.mp3', 'info.mp3'];
  } else if (
    elementIds.includes('el-carousel-3d') ||
    elementIds.includes('el-phone-fan-carousel') ||
    elementIds.includes('el-split-comparison')
  ) {
    intent = 'transition_swipe';
    preferredPack = secondaryPack;
    cueCandidates = ['swipe.mp3', 'forward.mp3', 'skip-next.mp3'];
  } else if (elementIds.includes('el-notification-pill') || elementIds.includes('el-social-proof-card')) {
    intent = 'interaction_ui';
    preferredPack = 'minimal';
    cueCandidates = ['notification.mp3', 'mention.mp3', 'receive.mp3'];
  } else if (role === 'payoff' || elementIds.includes('el-product-showcase') || elementIds.includes('el-benefits-checklist')) {
    intent = 'success_proof';
    preferredPack = secondaryPack;
    cueCandidates = ['success.mp3', 'check.mp3', 'reward.mp3'];
  }

  // Prefer real recorded library match when user populated Referencias/SFX/
  if (realLibSounds.length > 0) {
    const intentMatches = realLibSounds.filter((s) => s.intent === intent);
    if (intentMatches.length > 0) {
      return intentMatches[sceneIndex % intentMatches.length].relPath;
    }
  }

  const chosenCue = cueCandidates[sceneIndex % cueCandidates.length];
  return resolveAvailableFile(preferredPack, chosenCue, secondaryPack);
}
