import fs from 'fs';
import path from 'path';
import { WORKSPACE_ROOT } from '../utils/env.js';

const MEMORY_PATH = path.join(WORKSPACE_ROOT, 'Referencias', 'Prompts', 'learning_memory.json');
const EXPORT_MD_PATH = path.join(WORKSPACE_ROOT, 'Referencias', 'APRENDIZAJES.md');

export const LEARNING_PHASES = [
  { id: '01_marca', label: '01 · Marca y Tema' },
  { id: '02_guion', label: '02 · Guion y Retención' },
  { id: '03_voz', label: '03 · Locución y Ritmo' },
  { id: '04_visual', label: '04 · Escenas y Visuales' },
  { id: '05_sfx_render', label: '05 · SFX y Render' },
  { id: '06_redes', label: '06 · Redes Sociales' }
];

const VALID_PHASE_IDS = new Set(LEARNING_PHASES.map((p) => p.id));

function createSeedRulesByPhase() {
  const now = new Date().toISOString();
  return {
    '01_marca': [
      {
        id: 'seed-marca-1',
        phase: '01_marca',
        text: 'Antes de redactar o elegir fuentes, alinear la idea con el nicho activo, el dolor principal y el mecanismo único de la marca.',
        source: 'seed',
        approved: true,
        createdAt: now,
        updatedAt: now
      }
    ],
    '02_guion': [
      {
        id: 'seed-guion-1',
        phase: '02_guion',
        text: 'Escribir siempre en español neutro latinoamericano (tuteo estándar: tú, tienes, haces, guarda). Prohibido usar voseo argentino.',
        source: 'seed',
        approved: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: 'seed-guion-2',
        phase: '02_guion',
        text: 'Nunca usar categorías genéricas ("hojas verdes", "vitaminas"); nombrar ejemplos cotidianos concretos + Puente de Ganancia Visible ("De esta forma...") antes del CTA.',
        source: 'seed',
        approved: true,
        createdAt: now,
        updatedAt: now
      }
    ],
    '03_voz': [
      {
        id: 'seed-voz-1',
        phase: '03_voz',
        text: 'Aprobar el guion y generar primero la locución real con ElevenLabs + timestamps de Whisper antes de compilar escenas o código Remotion.',
        source: 'seed',
        approved: true,
        createdAt: now,
        updatedAt: now
      }
    ],
    '04_visual': [
      {
        id: 'seed-visual-1',
        phase: '04_visual',
        text: 'Elegir plantillas por rol narrativo e impacto visual, no por color; la paleta clara u oscura se adapta dinámicamente vía Design System.',
        source: 'seed',
        approved: true,
        createdAt: now,
        updatedAt: now
      },
      {
        id: 'seed-visual-2',
        phase: '04_visual',
        text: 'Respetar legibilidad y tiempo de lectura en cada tarjeta (~2.5 palabras/s sincronizadas con la voz, evitando saturar una escena).',
        source: 'seed',
        approved: true,
        createdAt: now,
        updatedAt: now
      }
    ],
    '05_sfx_render': [
      {
        id: 'seed-sfx-1',
        phase: '05_sfx_render',
        text: 'Usar únicamente SFX reales de Real SFX/uisfx en cortes importantes sin tapar la locución ni duplicar sonidos sintetizados.',
        source: 'seed',
        approved: true,
        createdAt: now,
        updatedAt: now
      }
    ],
    '06_redes': [
      {
        id: 'seed-redes-1',
        phase: '06_redes',
        text: 'Cruzar retención, guardados y compartidos de Instagram con las plantillas visuales usadas para reforzar los pares (Plantilla × Rol) que más retienen.',
        source: 'seed',
        approved: true,
        createdAt: now,
        updatedAt: now
      }
    ]
  };
}

function normalizeRule(rule = {}, fallbackPhase = '04_visual') {
  const phase = VALID_PHASE_IDS.has(rule.phase) ? rule.phase : fallbackPhase;
  const now = new Date().toISOString();
  const evidenceIds = Array.isArray(rule.evidenceEpisodeIds)
    ? [...new Set(rule.evidenceEpisodeIds.map((id) => String(id).trim()).filter(Boolean))]
    : [];
  return {
    id: rule.id || `rule-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    phase,
    text: String(rule.text || '').trim(),
    source: rule.source || 'manual',
    approved: rule.approved !== false,
    brandId: rule.brandId ? String(rule.brandId).trim() : null,
    role: rule.role ? String(rule.role).trim().toLowerCase() : null,
    evidenceEpisodeIds: evidenceIds,
    consolidatedAt: rule.consolidatedAt || null,
    createdAt: rule.createdAt || now,
    updatedAt: rule.updatedAt || now
  };
}

function normalizeEpisode(ep = {}) {
  const brandId = String(ep.brandId || 'default').trim();
  const videoId = String(ep.videoId || 'default').trim();
  const sceneId = String(ep.sceneId || 'scene-1').trim();
  const starsNum = Number(ep.stars);
  const validStars = Number.isFinite(starsNum) && starsNum >= 1 && starsNum <= 5 ? Math.round(starsNum) : null;

  return {
    id: ep.id || `${brandId}::${videoId}::${sceneId}`,
    brandId,
    videoId,
    videoTitle: String(ep.videoTitle || '').trim(),
    sceneId,
    sceneLabel: String(ep.sceneLabel || sceneId).trim(),
    role: String(ep.role || 'development').trim().toLowerCase(),
    sceneTemplateSlug: String(ep.sceneTemplateSlug || 'custom-data-grid-renova').trim(),
    layoutVariant: String(ep.layoutVariant || '').trim(),
    elementIds: Array.isArray(ep.elementIds) ? [...new Set(ep.elementIds.filter(Boolean))] : [],
    stars: validStars,
    note: String(ep.note || '').trim(),
    fixApplied: ep.fixApplied ? String(ep.fixApplied).trim() : '',
    socialMetrics: ep.socialMetrics
      ? {
          rating: ep.socialMetrics.rating || 'unrated',
          views: Number(ep.socialMetrics.views) || 0,
          retentionPct: Number(ep.socialMetrics.retentionPct) || 0,
          saves: Number(ep.socialMetrics.saves) || 0,
          shares: Number(ep.socialMetrics.shares) || 0
        }
      : null,
    updatedAt: ep.updatedAt || new Date().toISOString()
  };
}

function ensureMemoryShape(raw) {
  const seed = createSeedRulesByPhase();
  const rulesByPhase = {};
  for (const ph of LEARNING_PHASES) {
    const incomingList = Array.isArray(raw?.rulesByPhase?.[ph.id]) ? raw.rulesByPhase[ph.id] : null;
    rulesByPhase[ph.id] = incomingList
      ? incomingList.map((r) => normalizeRule(r, ph.id)).filter((r) => r.text)
      : seed[ph.id];
  }

  const rawEpisodes = Array.isArray(raw?.episodes) ? raw.episodes : [];
  const episodeMap = new Map();
  for (const ep of rawEpisodes) {
    const normalized = normalizeEpisode(ep);
    episodeMap.set(normalized.id, normalized);
  }

  return {
    version: 1,
    updatedAt: raw?.updatedAt || new Date().toISOString(),
    lastConsolidatedAt: raw?.lastConsolidatedAt || null,
    episodes: Array.from(episodeMap.values()),
    rulesByPhase
  };
}

export function getLearningMemory() {
  fs.mkdirSync(path.dirname(MEMORY_PATH), { recursive: true });
  if (!fs.existsSync(MEMORY_PATH)) {
    const initial = ensureMemoryShape({});
    fs.writeFileSync(MEMORY_PATH, JSON.stringify(initial, null, 2), 'utf-8');
    return initial;
  }
  try {
    const raw = JSON.parse(fs.readFileSync(MEMORY_PATH, 'utf-8'));
    return ensureMemoryShape(raw);
  } catch {
    const fallback = ensureMemoryShape({});
    fs.writeFileSync(MEMORY_PATH, JSON.stringify(fallback, null, 2), 'utf-8');
    return fallback;
  }
}

export function saveLearningMemory(data) {
  fs.mkdirSync(path.dirname(MEMORY_PATH), { recursive: true });
  const normalized = ensureMemoryShape(data);
  normalized.updatedAt = new Date().toISOString();
  fs.writeFileSync(MEMORY_PATH, JSON.stringify(normalized, null, 2), 'utf-8');
  return normalized;
}

/**
 * Capa 2: Registra o ACTUALIZA (sin duplicar votos) la evaluación de una escena específica.
 * Si el usuario corrige sus estrellas (ej. de 2★ a 4★), reemplaza el episodio existente
 * identificado por `${brandId}::${videoId}::${sceneId}`.
 */
export function upsertSceneVisualEpisode({
  brandId,
  videoId,
  videoTitle = '',
  sceneId,
  sceneLabel = '',
  role = 'development',
  sceneTemplateSlug = 'custom-data-grid-renova',
  layoutVariant = '',
  elementIds = [],
  stars = null,
  note = '',
  fixApplied = ''
}) {
  if (!brandId || !videoId || !sceneId) {
    throw new Error('Se requiere brandId, videoId y sceneId para registrar el episodio visual.');
  }
  const memory = getLearningMemory();
  const key = `${String(brandId).trim()}::${String(videoId).trim()}::${String(sceneId).trim()}`;
  const idx = memory.episodes.findIndex((e) => e.id === key);
  const existing = idx >= 0 ? memory.episodes[idx] : {};

  const updated = normalizeEpisode({
    ...existing,
    id: key,
    brandId,
    videoId,
    videoTitle: videoTitle || existing.videoTitle || '',
    sceneId,
    sceneLabel: sceneLabel || existing.sceneLabel || sceneId,
    role: role || existing.role || 'development',
    sceneTemplateSlug: sceneTemplateSlug || existing.sceneTemplateSlug || 'custom-data-grid-renova',
    layoutVariant: layoutVariant || existing.layoutVariant || '',
    elementIds: Array.isArray(elementIds) && elementIds.length > 0 ? elementIds : existing.elementIds || [],
    stars: stars !== undefined && stars !== null ? stars : existing.stars,
    note: note !== undefined ? note : existing.note || '',
    fixApplied: fixApplied ? fixApplied : existing.fixApplied || '',
    socialMetrics: existing.socialMetrics || null,
    updatedAt: new Date().toISOString()
  });

  if (idx >= 0) {
    memory.episodes[idx] = updated;
  } else {
    memory.episodes.push(updated);
  }

  const saved = saveLearningMemory(memory);
  return { episode: updated, memory: saved };
}

/**
 * Capa 2: Sincroniza el rendimiento en redes sociales de un video publicado
 * con todos los episodios visuales de sus escenas (para correlacionar plantilla × rol con retención).
 */
export function syncVideoSocialOutcomeToEpisodes(brandId, video) {
  if (!brandId || !video?.id) return getLearningMemory();
  const memory = getLearningMemory();
  const perf = video.performance || {};
  const scenes = Array.isArray(video.composition?.storyboardScenes) ? video.composition.storyboardScenes : [];
  const socialMetrics = {
    rating: perf.rating || 'unrated',
    views: Number(perf.views) || 0,
    retentionPct: Number(perf.retentionPct) || 0,
    saves: Number(perf.saves) || 0,
    shares: Number(perf.shares) || 0
  };

  let touched = false;
  // Si el video tiene escenas compuestas y métricas/calificación relevante, asegura episodio base
  if (scenes.length > 0 && (socialMetrics.rating !== 'unrated' || socialMetrics.views > 0)) {
    for (let i = 0; i < scenes.length; i += 1) {
      const sc = scenes[i];
      const scId = sc.id || `scene-${i + 1}`;
      const key = `${String(brandId).trim()}::${String(video.id).trim()}::${String(scId).trim()}`;
      const idx = memory.episodes.findIndex((e) => e.id === key);
      const elementIds = (Array.isArray(sc.elements) ? sc.elements : [])
        .filter((el) => el.enabled !== false)
        .map((el) => el.elementId || el.baseElementId)
        .filter(Boolean);

      if (idx >= 0) {
        memory.episodes[idx] = {
          ...memory.episodes[idx],
          videoTitle: video.title || memory.episodes[idx].videoTitle,
          role: sc.role || memory.episodes[idx].role,
          sceneTemplateSlug: sc.sceneTemplateSlug || memory.episodes[idx].sceneTemplateSlug,
          elementIds: elementIds.length > 0 ? elementIds : memory.episodes[idx].elementIds,
          socialMetrics,
          updatedAt: new Date().toISOString()
        };
        touched = true;
      } else {
        memory.episodes.push(
          normalizeEpisode({
            id: key,
            brandId,
            videoId: video.id,
            videoTitle: video.title || '',
            sceneId: scId,
            sceneLabel: sc.label || scId,
            role: sc.role || inferRoleByIndex(i, scenes.length, sc.label),
            sceneTemplateSlug: sc.sceneTemplateSlug || 'custom-data-grid-renova',
            layoutVariant: sc.layoutVariant || '',
            elementIds,
            stars: sc.visualRating ?? null,
            note: sc.visualRatingNote || '',
            socialMetrics
          })
        );
        touched = true;
      }
    }
  } else {
    // Al menos actualiza episodios ya existentes de ese video
    memory.episodes = memory.episodes.map((ep) => {
      if (ep.brandId === brandId && ep.videoId === video.id) {
        touched = true;
        return { ...ep, socialMetrics, updatedAt: new Date().toISOString() };
      }
      return ep;
    });
  }

  return touched ? saveLearningMemory(memory) : memory;
}

function inferRoleByIndex(index, total, label = '') {
  const lower = String(label || '').toLowerCase();
  if (index === 0 || lower.includes('gancho') || lower.includes('hook')) return 'hook';
  if (index === total - 1 || lower.includes('cta') || lower.includes('cierre')) return 'cta';
  if (lower.includes('dato') || lower.includes('estad') || lower.includes('mecan') || lower.includes('ciencia')) {
    return 'proof';
  }
  if (lower.includes('error') || lower.includes('mito') || lower.includes('problem')) return 'conflict';
  return 'development';
}

export function getTemplateRoleStats({ brandId = null } = {}) {
  const memory = getLearningMemory();
  const buckets = new Map();

  for (const ep of memory.episodes) {
    if (brandId && ep.brandId !== brandId) continue;
    const slug = ep.sceneTemplateSlug || 'custom-data-grid-renova';
    const role = ep.role || 'development';
    const bKey = `${slug}::${role}`;
    if (!buckets.has(bKey)) {
      buckets.set(bKey, {
        key: bKey,
        sceneTemplateSlug: slug,
        role,
        count: 0,
        ratedCount: 0,
        starsSum: 0,
        lowRatingsCount: 0,
        fixesCount: 0,
        socialSamples: 0,
        retentionSum: 0,
        savesSum: 0,
        viewsSum: 0,
        winnersCount: 0,
        lastUpdatedAt: ep.updatedAt
      });
    }
    const b = buckets.get(bKey);
    b.count += 1;
    if (ep.stars !== null && ep.stars !== undefined) {
      b.ratedCount += 1;
      b.starsSum += ep.stars;
      if (ep.stars <= 2) b.lowRatingsCount += 1;
    }
    if (ep.fixApplied) b.fixesCount += 1;
    if (ep.socialMetrics && (ep.socialMetrics.views > 0 || ep.socialMetrics.retentionPct > 0 || ep.socialMetrics.rating !== 'unrated')) {
      b.socialSamples += 1;
      b.retentionSum += Number(ep.socialMetrics.retentionPct) || 0;
      b.savesSum += Number(ep.socialMetrics.saves) || 0;
      b.viewsSum += Number(ep.socialMetrics.views) || 0;
      if (ep.socialMetrics.rating === 'winner') b.winnersCount += 1;
    }
    if (ep.updatedAt > b.lastUpdatedAt) b.lastUpdatedAt = ep.updatedAt;
  }

  return Array.from(buckets.values())
    .map((b) => {
      const avgStars = b.ratedCount > 0 ? Number((b.starsSum / b.ratedCount).toFixed(2)) : null;
      const avgRetentionPct = b.socialSamples > 0 ? Number((b.retentionSum / b.socialSamples).toFixed(1)) : 0;
      const avgSaves = b.socialSamples > 0 ? Math.round(b.savesSum / b.socialSamples) : 0;
      const avgViews = b.socialSamples > 0 ? Math.round(b.viewsSum / b.socialSamples) : 0;
      const starScore = avgStars !== null ? avgStars * 20 : 60;
      const retentionBonus = avgRetentionPct * 0.6 + b.winnersCount * 12;
      const compositeScore = Number((starScore + retentionBonus - b.lowRatingsCount * 8).toFixed(1));
      return {
        key: b.key,
        sceneTemplateSlug: b.sceneTemplateSlug,
        role: b.role,
        count: b.count,
        ratedCount: b.ratedCount,
        avgStars,
        lowRatingsCount: b.lowRatingsCount,
        fixesCount: b.fixesCount,
        avgRetentionPct,
        avgSaves,
        avgViews,
        winnersCount: b.winnersCount,
        compositeScore,
        lastUpdatedAt: b.lastUpdatedAt
      };
    })
    .sort((a, b) => b.compositeScore - a.compositeScore || b.ratedCount - a.ratedCount);
}

export function addPhaseRule({
  phase = '04_visual',
  text,
  source = 'manual',
  approved = true,
  evidenceEpisodeIds = [],
  brandId = null,
  role = null
}) {
  const cleanText = String(text || '').trim();
  if (!cleanText) throw new Error('El texto de la regla no puede estar vacío.');
  const targetPhase = VALID_PHASE_IDS.has(phase) ? phase : '04_visual';
  const memory = getLearningMemory();

  // Evitar duplicados exactos ignorando mayúsculas/espacios, pero anexar nueva evidencia (provenance)
  const list = memory.rulesByPhase[targetPhase] || [];
  const dupIdx = list.findIndex((r) => r.text.toLowerCase() === cleanText.toLowerCase());
  if (dupIdx >= 0) {
    const existing = list[dupIdx];
    const mergedEvidence = [...new Set([...(existing.evidenceEpisodeIds || []), ...(evidenceEpisodeIds || [])])];
    if (mergedEvidence.length !== (existing.evidenceEpisodeIds || []).length) {
      list[dupIdx] = normalizeRule(
        { ...existing, evidenceEpisodeIds: mergedEvidence, updatedAt: new Date().toISOString() },
        targetPhase
      );
      const saved = saveLearningMemory(memory);
      return { rule: list[dupIdx], memory: saved };
    }
    return { rule: existing, memory };
  }

  const rule = normalizeRule(
    {
      phase: targetPhase,
      text: cleanText,
      source,
      approved,
      evidenceEpisodeIds,
      brandId,
      role
    },
    targetPhase
  );
  memory.rulesByPhase[targetPhase] = [...list, rule];
  const saved = saveLearningMemory(memory);
  return { rule, memory: saved };
}

/**
 * Aplica resultados de Auto-Consolidación (estilo AutoDream MIRIX-2.0):
 * crea reglas pendientes con provenance (evidenceEpisodeIds) y fusiona duplicados si corresponde.
 */
export function applyConsolidationBatch({ newRules = [], mergeGroups = [] } = {}) {
  const memory = getLearningMemory();
  const now = new Date().toISOString();
  const added = [];
  let mergedCount = 0;

  for (const mg of mergeGroups || []) {
    const list = memory.rulesByPhase[mg.phase];
    if (!Array.isArray(list) || !mg.keepRuleId || !Array.isArray(mg.removeRuleIds) || mg.removeRuleIds.length === 0) {
      continue;
    }
    const keepIdx = list.findIndex((r) => r.id === mg.keepRuleId);
    if (keepIdx < 0) continue;
    const removeSet = new Set(mg.removeRuleIds.filter((id) => id && id !== mg.keepRuleId));
    const removedRules = list.filter((r) => removeSet.has(r.id));
    if (removedRules.length === 0) continue;

    const combinedEvidence = [
      ...(list[keepIdx].evidenceEpisodeIds || []),
      ...removedRules.flatMap((r) => r.evidenceEpisodeIds || [])
    ];
    list[keepIdx] = normalizeRule(
      {
        ...list[keepIdx],
        text: mg.mergedText ? String(mg.mergedText).trim() : list[keepIdx].text,
        evidenceEpisodeIds: combinedEvidence,
        consolidatedAt: now,
        updatedAt: now
      },
      mg.phase
    );
    memory.rulesByPhase[mg.phase] = list.filter((r) => !removeSet.has(r.id));
    mergedCount += removedRules.length;
  }

  for (const nr of newRules || []) {
    const cleanText = String(nr.text || '').trim();
    if (!cleanText) continue;
    const targetPhase = VALID_PHASE_IDS.has(nr.phase) ? nr.phase : '04_visual';
    const list = memory.rulesByPhase[targetPhase] || [];
    const exists = list.find((r) => r.text.toLowerCase() === cleanText.toLowerCase());
    if (exists) continue;
    const created = normalizeRule(
      {
        phase: targetPhase,
        text: cleanText,
        source: nr.source || 'autodream',
        approved: nr.approved === true,
        brandId: nr.brandId || null,
        role: nr.role || null,
        evidenceEpisodeIds: Array.isArray(nr.evidenceEpisodeIds) ? nr.evidenceEpisodeIds : [],
        consolidatedAt: now
      },
      targetPhase
    );
    memory.rulesByPhase[targetPhase] = [...list, created];
    added.push(created);
  }

  memory.lastConsolidatedAt = now;
  const saved = saveLearningMemory(memory);
  return { added, mergedCount, memory: saved };
}

export function updatePhaseRule(ruleId, patch = {}) {
  const memory = getLearningMemory();
  let updatedRule = null;
  let oldPhase = null;

  for (const ph of LEARNING_PHASES) {
    const list = memory.rulesByPhase[ph.id] || [];
    const idx = list.findIndex((r) => r.id === ruleId);
    if (idx >= 0) {
      oldPhase = ph.id;
      const current = list[idx];
      const nextPhase = patch.phase && VALID_PHASE_IDS.has(patch.phase) ? patch.phase : ph.id;
      updatedRule = normalizeRule(
        {
          ...current,
          ...patch,
          phase: nextPhase,
          updatedAt: new Date().toISOString()
        },
        nextPhase
      );
      if (nextPhase !== oldPhase) {
        memory.rulesByPhase[oldPhase] = list.filter((r) => r.id !== ruleId);
        memory.rulesByPhase[nextPhase] = [...(memory.rulesByPhase[nextPhase] || []), updatedRule];
      } else {
        list[idx] = updatedRule;
      }
      break;
    }
  }

  if (!updatedRule) throw new Error(`Regla no encontrada: ${ruleId}`);
  const saved = saveLearningMemory(memory);
  return { rule: updatedRule, memory: saved };
}

export function deletePhaseRule(ruleId) {
  const memory = getLearningMemory();
  let removed = false;
  for (const ph of LEARNING_PHASES) {
    const before = memory.rulesByPhase[ph.id] || [];
    const after = before.filter((r) => r.id !== ruleId);
    if (after.length !== before.length) {
      memory.rulesByPhase[ph.id] = after;
      removed = true;
    }
  }
  if (!removed) throw new Error(`Regla no encontrada: ${ruleId}`);
  return saveLearningMemory(memory);
}

/**
 * Capa 3 + Resumen Capa 2 con Explicit Budgeted Retrieval (estilo MIRIX-2.0):
 * prioriza reglas por coincidencia con (brandId, role, provenance) y respeta un presupuesto fijo de caracteres.
 */
export function getPromptMemoryBlock(phase = '04_visual', brandId = null, options = {}) {
  const { role = null, objective = null, maxChars = 1400 } = options || {};
  const memory = getLearningMemory();
  const targetPhase = VALID_PHASE_IDS.has(phase) ? phase : '04_visual';
  const normalizedRole = role ? String(role).trim().toLowerCase() : null;
  const normalizedObj = objective ? String(objective).trim().toLowerCase() : null;

  const approvedRules = (memory.rulesByPhase[targetPhase] || [])
    .filter((r) => r.approved !== false)
    .map((r) => {
      let relevance = 0;
      if (brandId && r.brandId === brandId) relevance += 3;
      if (normalizedRole && r.role === normalizedRole) relevance += 2;
      if (normalizedObj && r.text.toLowerCase().includes(normalizedObj)) relevance += 1;
      if (Array.isArray(r.evidenceEpisodeIds) && r.evidenceEpisodeIds.length > 0) relevance += 1;
      return { r, relevance };
    })
    .sort((a, b) => b.relevance - a.relevance || (b.r.updatedAt || '').localeCompare(a.r.updatedAt || ''))
    .map((item) => item.r);

  const lines = [];
  let charCount = 0;
  const pushWithBudget = (line) => {
    if (charCount + line.length + 1 > maxChars) return false;
    lines.push(line);
    charCount += line.length + 1;
    return true;
  };

  if (approvedRules.length > 0) {
    pushWithBudget(`REGLAS CONSOLIDADAS (${targetPhase}):`);
    for (const r of approvedRules.slice(0, 7)) {
      const provTag =
        Array.isArray(r.evidenceEpisodeIds) && r.evidenceEpisodeIds.length > 0
          ? ` [${r.evidenceEpisodeIds.length} ep.]`
          : '';
      if (!pushWithBudget(`- ${r.text}${provTag}`)) break;
    }
  }

  if (targetPhase === '04_visual' || targetPhase === '06_redes') {
    const stats = getTemplateRoleStats({ brandId });
    const globalStats = stats.length > 0 ? stats : getTemplateRoleStats();
    const rated = globalStats
      .filter((s) => s.avgStars !== null || s.avgRetentionPct > 0)
      .sort((a, b) => {
        const aBoost = normalizedRole && a.role === normalizedRole ? 50 : 0;
        const bBoost = normalizedRole && b.role === normalizedRole ? 50 : 0;
        return b.compositeScore + bBoost - (a.compositeScore + aBoost);
      });
    if (rated.length > 0 && pushWithBudget('HISTORIAL REAL (PLANTILLA × ROL, SIN FILTRO DE COLOR):')) {
      for (const s of rated.slice(0, 6)) {
        const starPart = s.avgStars !== null ? `${s.avgStars}★ (${s.ratedCount} eval.)` : 'sin ★';
        const igPart = s.avgRetentionPct > 0 ? `, ${s.avgRetentionPct}% retención` : '';
        if (!pushWithBudget(`- ${s.sceneTemplateSlug} en rol "${s.role}": ${starPart}${igPart}`)) break;
      }
    }
  }

  return lines.join('\n');
}

export function exportLearningMemoryMarkdown() {
  const memory = getLearningMemory();
  const stats = getTemplateRoleStats();
  const lines = [
    '# Cerebro IA — Aprendizajes Consolidados del Estudio',
    `> Actualizado: ${memory.updatedAt}`,
    '',
    '## Capa 3: Reglas Consolidadas por Fase',
    ''
  ];

  for (const ph of LEARNING_PHASES) {
    const rules = memory.rulesByPhase[ph.id] || [];
    lines.push(`### ${ph.label}`);
    if (rules.length === 0) {
      lines.push('- *(Sin reglas registradas aún)*');
    } else {
      for (const r of rules) {
        const status = r.approved ? '✅' : '⏳ (pendiente)';
        const prov =
          Array.isArray(r.evidenceEpisodeIds) && r.evidenceEpisodeIds.length > 0
            ? ` *(${r.evidenceEpisodeIds.length} ep. respaldo)*`
            : '';
        lines.push(`- ${status} ${r.text}${prov}`);
      }
    }
    lines.push('');
  }

  lines.push('## Capa 2: Rendimiento por Par (Plantilla × Rol)');
  lines.push('');
  if (stats.length === 0) {
    lines.push('*(Aún no hay evaluaciones de escenas o métricas vinculadas)*');
  } else {
    lines.push('| Plantilla | Rol | Promedio ★ | Eval. | Retención IG | Guardados | Score |');
    lines.push('|---|---|---:|---:|---:|---:|---:|');
    for (const s of stats) {
      lines.push(
        `| \`${s.sceneTemplateSlug}\` | ${s.role} | ${s.avgStars !== null ? `${s.avgStars}★` : '—'} | ${s.ratedCount} | ${s.avgRetentionPct ? `${s.avgRetentionPct}%` : '—'} | ${s.avgSaves || '—'} | ${s.compositeScore} |`
      );
    }
  }

  lines.push('');
  lines.push('## Últimos Episodios Visuales (Capa 2)');
  lines.push('');
  const recentEpisodes = [...memory.episodes].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '')).slice(0, 20);
  if (recentEpisodes.length === 0) {
    lines.push('*(Sin episodios aún)*');
  } else {
    for (const ep of recentEpisodes) {
      lines.push(
        `- **${ep.brandId}** / ${ep.sceneLabel} (\`${ep.sceneTemplateSlug}\`, rol: \`${ep.role}\`) → ${
          ep.stars ? `${ep.stars}★` : 'sin ★'
        }${ep.note ? ` · Nota: "${ep.note}"` : ''}${ep.fixApplied ? ` · Corrección: ${ep.fixApplied}` : ''}`
      );
    }
  }

  const markdown = lines.join('\n');
  fs.mkdirSync(path.dirname(EXPORT_MD_PATH), { recursive: true });
  fs.writeFileSync(EXPORT_MD_PATH, markdown, 'utf-8');
  return {
    path: EXPORT_MD_PATH,
    relativePath: 'Referencias/APRENDIZAJES.md',
    markdown
  };
}
