import fs from 'fs';
import path from 'path';
import { WORKSPACE_ROOT } from '../utils/env.js';
import { getStudioSettings } from './settingsService.js';
import { getStyleBlueprints } from './styleBlueprintService.js';
import { getRemotionSceneTemplates } from './remotionTemplateService.js';

const OPUS_JSON_PATH = path.resolve(
  WORKSPACE_ROOT,
  'Referencias/Prompts/Opus-Videos/data/videos.json'
);
const PERSONALES_DIR = path.resolve(
  WORKSPACE_ROOT,
  'Referencias/Prompts/Personales'
);

// Ensure Personales directory exists
if (!fs.existsSync(PERSONALES_DIR)) {
  fs.mkdirSync(PERSONALES_DIR, { recursive: true });
}

let cachedPrompts = null;

export function loadOpusPrompts() {
  if (cachedPrompts) return cachedPrompts;

  if (fs.existsSync(OPUS_JSON_PATH)) {
    try {
      cachedPrompts = JSON.parse(fs.readFileSync(OPUS_JSON_PATH, 'utf-8'));
      return cachedPrompts;
    } catch (err) {
      console.error('Error parsing Opus videos.json:', err);
    }
  }
  return [];
}

export function listPersonalPrompts() {
  const list = [];
  if (fs.existsSync(PERSONALES_DIR)) {
    const files = fs.readdirSync(PERSONALES_DIR);
    for (const file of files) {
      if (file.endsWith('.md')) {
        const fullPath = path.join(PERSONALES_DIR, file);
        const content = fs.readFileSync(fullPath, 'utf-8');
        const firstLine = content.split('\n')[0].replace(/^#\s*/, '').trim();
        list.push({
          slug: `personal-${file.replace(/\.md$/, '')}`,
          filename: file,
          author: 'Personal',
          category: 'personal',
          title: firstLine || file,
          prompt: content,
          isPersonal: true
        });
      }
    }
  }
  return list;
}

export function savePersonalPrompt(name, content) {
  const safeName = name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const filePath = path.join(PERSONALES_DIR, `${safeName}.md`);
  fs.writeFileSync(filePath, content, 'utf-8');
  return {
    slug: `personal-${safeName}`,
    filename: `${safeName}.md`,
    author: 'Personal',
    category: 'personal',
    title: name,
    prompt: content,
    isPersonal: true
  };
}

export function listExtractedReferencePrompts() {
  const remotionMap = getRemotionSceneTemplates();
  const list = [];
  for (const cfg of Object.values(remotionMap)) {
    if (cfg && cfg.source === 'reference_video_rea') {
      list.push({
        slug: cfg.slug,
        title: cfg.title || cfg.slug,
        author: cfg.sourceAuthor || 'Referencia Video',
        category: cfg.category || 'motion',
        tech_tags: ['remotion', 'rea-video', ...(cfg.techTags || [])],
        prompt: cfg.contextSituation || cfg.title || cfg.slug,
        poster_url: cfg.posterUrl || '',
        palette: cfg.palette || [],
        typography: cfg.typography || '',
        motion_style: cfg.motionStyle || '',
        context_situation: cfg.contextSituation || '',
        timeRange: cfg.timeRange || null,
        sourceVideo: cfg.sourceVideo || '',
        isExtractedScene: true,
        isPersonal: false
      });
    }
  }
  return list;
}

export function getPromptBySlug(slug) {
  if (!slug) return null;
  const all = [...listExtractedReferencePrompts(), ...listPersonalPrompts(), ...loadOpusPrompts()];
  const found = all.find(item => item.slug === slug) || null;
  if (!found) return null;
  const remotionMap = getRemotionSceneTemplates();
  return {
    ...found,
    is_remotion_ready: Boolean(remotionMap[found.slug]),
    remotion_config: remotionMap[found.slug] || null
  };
}

export function queryPrompts({ query = '', category = '', tag = '', hasRemake = '', limit = 30, page = 1 } = {}) {
  const opus = loadOpusPrompts();
  const personal = listPersonalPrompts();
  const extractedRefs = listExtractedReferencePrompts();
  const all = [...extractedRefs, ...personal, ...opus];
  const settings = getStudioSettings();
  const favorites = new Set(settings.favoritePrompts || []);
  const blueprints = getStyleBlueprints();
  const remotionMap = getRemotionSceneTemplates();

  const q = query.toLowerCase().trim();
  const cat = category.toLowerCase().trim();
  const t = tag.toLowerCase().trim();
  const onlyRemake = String(hasRemake).toLowerCase() === 'true';

  // Compute ordered category counts before category filtering (respecting search/tag/demo filters if desired, or global counts)
  const categoryCounts = {
    all: all.length,
    remotion: all.filter(item => Boolean(remotionMap[item.slug])).length,
    favorites: all.filter(item => favorites.has(item.slug)).length,
    personal: personal.length,
    motion: 0,
    explainer: 0,
    '3d': 0,
    interactive: 0
  };
  for (const item of all) {
    const c = (item.category || '').toLowerCase();
    if (c && c !== 'personal') {
      categoryCounts[c] = (categoryCounts[c] || 0) + 1;
    }
  }

  const filtered = all.filter(item => {
    if (cat && cat !== 'all') {
      if (cat === 'favorites') {
        if (!favorites.has(item.slug)) return false;
      } else if (cat === 'remotion') {
        if (!remotionMap[item.slug]) return false;
      } else if ((item.category || '').toLowerCase() !== cat) {
        return false;
      }
    }
    if (onlyRemake && !(item.has_remake || item.skillry_url)) {
      return false;
    }
    if (t) {
      const tags = (item.tech_tags || []).map(x => x.toLowerCase());
      if (!tags.includes(t)) return false;
    }
    if (q) {
      const bp = blueprints[item.slug];
      const matchText = `${item.slug || ''} ${item.author || ''} ${item.prompt || ''} ${bp?.style_prompt || ''} ${bp?.context_situation || ''} ${(bp?.recommendedRoles || []).join(' ')} ${item.title || ''} ${(item.tech_tags || []).join(' ')}`.toLowerCase();
      if (!matchText.includes(q)) return false;
    }
    return true;
  });

  const safeLimit = Math.max(1, Number(limit) || 30);
  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const safePage = Math.min(Math.max(1, Number(page) || 1), totalPages);
  const start = (safePage - 1) * safeLimit;
  const items = filtered.slice(start, start + safeLimit);

  // Extract available categories & tags
  const categories = Array.from(new Set(all.map(x => x.category).filter(Boolean)));
  const tags = Array.from(new Set(all.flatMap(x => x.tech_tags || []).filter(Boolean)));

  return {
    total,
    page: safePage,
    limit: safeLimit,
    totalPages,
    categories,
    categoryCounts,
    tags,
    favorites: Array.from(favorites),
    items: items.map(p => {
      const bp = blueprints[p.slug] || null;
      const remotionCfg = remotionMap[p.slug] || null;
      const activeStylePrompt = bp?.style_prompt || '';
      const displayPrompt = activeStylePrompt || p.prompt;
      return {
        slug: p.slug,
        title: p.title || p.slug,
        author: p.author,
        author_url: p.author_url || '',
        post_url: p.post_url || '',
        category: p.category,
        tech_tags: p.tech_tags || [],
        prompt: displayPrompt,
        original_prompt: p.prompt,
        style_prompt: activeStylePrompt,
        is_style_optimized: Boolean(bp || p.isExtractedScene),
        recommended_roles: bp?.recommendedRoles || [],
        frame_coverage: bp?.frameCoverage || null,
        is_remotion_ready: Boolean(remotionCfg),
        isExtractedScene: Boolean(p.isExtractedScene),
        timeRange: p.timeRange || remotionCfg?.timeRange || null,
        sourceVideo: p.sourceVideo || remotionCfg?.sourceVideo || '',
        remotion_config: remotionCfg,
        context_situation: bp?.context_situation || p.context_situation || '',
        palette: bp?.palette || p.palette || [],
        typography: bp?.typography || p.typography || '',
        layout_structure: bp?.layout_structure || '',
        motion_style: bp?.motion_style || p.motion_style || '',
        prompt_partial: Boolean(p.prompt_partial),
        poster_url: p.poster_url || '',
        preview_url: p.isPersonal || p.isExtractedScene ? p.poster_url || '' : `https://media.skillry.dev/opus-5-5/${p.slug}/preview.webp`,
        video_url:
          p.isPersonal || p.isExtractedScene || !p.poster_url || !p.poster_url.endsWith('.webp')
            ? ''
            : p.poster_url.replace(/\.webp$/, '.mp4'),
        skillry_url: p.skillry_url || '',
        has_remake: Boolean(p.has_remake),
        added: p.added || '',
        isPersonal: Boolean(p.isPersonal),
        isFavorite: favorites.has(p.slug),
        snippet: (displayPrompt || '').slice(0, 180) + ((displayPrompt || '').length > 180 ? '...' : '')
      };
    })
  };
}
