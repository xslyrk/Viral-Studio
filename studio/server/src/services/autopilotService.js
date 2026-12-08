import fs from 'fs';
import path from 'path';
import { runCommand } from '../utils/env.js';
import {
  getObjectiveBlueprint,
  getNarrativeStructures,
  getViralFormats,
  buildDefaultScenesForBlueprint,
  recommendDurationForVideo,
  computeScaledSceneDurations
} from './formatsService.js';
import {
  getProject,
  saveProject,
  createVideoForProject,
  normalizeContentRadar,
  updateVideoPerformance,
  suggestPerformanceRating,
  getProjectFolderPath,
  sanitizeProjectName
} from './projectService.js';
import {
  buildRemotionCompositionState,
  generateRemotionProjectCode
} from './remotionTemplateService.js';
import { runOrchestratedPrompt, buildBrandPerformanceMemory } from './aiService.js';

const STOP_WORDS = new Set([
  'para', 'sobre', 'entre', 'como', 'desde', 'hasta', 'donde', 'cuando', 'porque',
  'todo', 'toda', 'todos', 'todas', 'esta', 'este', 'estos', 'estas', 'unos', 'unas',
  'con', 'sin', 'por', 'que', 'los', 'las', 'del', 'una', 'uno', 'mas', 'más',
  'vida', 'salud', 'diario', 'diaria', 'diarios', 'diarias', 'practico', 'practica',
  'the', 'and', 'for', 'with', 'from', 'that', 'this', 'into', 'real', 'base'
]);

const CURATED_RADAR_FINDINGS = [
  {
    id: 'curated-sleep-light',
    sourceType: 'pubmed',
    sourceTitle: 'Morning daylight exposure and circadian sleep efficiency in adults',
    sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/',
    sourceSummary: 'Exponerse a luz natural en los primeros 30 minutos tras despertar adelanta el pico de melatonina nocturna y mejora la latencia y profundidad del sueño sin suplementos.',
    topicHints: ['sueño', 'descanso', 'energía', 'hábitos', 'estrés', 'circadiano'],
    factHook: 'Si duermes 8 horas pero sigues cansado, el error ocurre en tus primeros 20 minutos del día.',
    painAngle: 'Despertar con pesadez y depender de café toda la mañana por no sincronizar el reloj circadiano.',
    mechanismNote: 'La luz solar directa en la retina dispara una señal de cortisol saludable al despertar que programa la melatonina 14 horas después.'
  },
  {
    id: 'curated-collagen-peptides',
    sourceType: 'pubmed',
    sourceTitle: 'Bioavailability and dermal elasticity of low-molecular-weight hydrolyzed collagen peptides',
    sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/',
    sourceSummary: 'Ensayos aleatorizados muestran que los péptidos bioactivos de bajo peso molecular cruzan la barrera intestinal intactos y actúan como señal celular para fibroblastos.',
    topicHints: ['piel', 'colágeno', 'firmeza', 'inside-out', 'biodisponibilidad', 'etiquetas'],
    factHook: 'La mayoría de las cremas no llegan donde nace la firmeza de tu piel.',
    painAngle: 'Invertir en cosmética superficial mientras la estructura interna sigue perdiendo densidad cada año.',
    mechanismNote: 'Los biopéptidos hidrolizados de bajo peso molecular se absorben por vía digestiva y envían señal interna para sostener elasticidad e hidratación.'
  },
  {
    id: 'curated-gut-barrier',
    sourceType: 'pubmed',
    sourceTitle: 'Dietary polyphenols, fermented fiber and intestinal barrier integrity',
    sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/',
    sourceSummary: 'La diversidad de fibra prebiótica y compuestos bioactivos reduce marcadores cotidianos de inflamación abdominal y mejora la asimilación de micronutrientes.',
    topicHints: ['digestiva', 'microbiota', 'inflamación', 'absorción', 'nutrición', 'etiquetas'],
    factHook: 'No eres lo que comes: eres lo que tu intestino logra absorber de verdad.',
    painAngle: 'Sentir inflamación abdominal y pesadez incluso intentando comer sano o tomar suplementos.',
    mechanismNote: 'Sin una barrera digestiva cuidada ni fórmulas limpias sin rellenos agresivos, gran parte de los nutrientes pasan de largo.'
  },
  {
    id: 'curated-labels-bioavailability',
    sourceType: 'rss',
    sourceTitle: 'Cómo leer etiquetas ocultas: rellenos baratos vs. formas bioasimilables',
    sourceUrl: 'https://www.fitnessrevolucionario.com/',
    sourceSummary: 'Guía práctica para identificar maltodextrina, óxidos de baja absorción y dosis subóptimas disfrazadas en productos comerciales de bienestar.',
    topicHints: ['etiquetas', 'biodisponibilidad', 'mitos', 'suplementación', 'energía', 'nutrición'],
    factHook: 'El 80% de la etiqueta frontal es marketing; la verdad está en los 3 primeros ingredientes.',
    painAngle: 'Comprar productos populares que prometen mucho pero usan formas químicas con mínima absorción.',
    mechanismNote: 'Revisar la forma química exacta y evitar rellenos innecesarios multiplica la eficacia real de cualquier hábito diario.'
  },
  {
    id: 'curated-joint-longevity',
    sourceType: 'pubmed',
    sourceTitle: 'Mechanical loading and targeted peptide nutrition for tendon and joint resilience',
    sourceUrl: 'https://pubmed.ncbi.nlm.nih.gov/',
    sourceSummary: 'Combinar movimiento de fuerza moderada con aporte constante de aminoácidos clave favorece la matriz extracelular en rodillas y tendones activos.',
    topicHints: ['articulaciones', 'movilidad', 'longevidad', 'energía', 'colágeno', 'hábitos'],
    factHook: 'Dejar de moverte cuando sientes rigidez empeora el desgaste articular.',
    painAngle: 'Sentir rigidez matutina o miedo a perder movilidad activa con el paso de los años.',
    mechanismNote: 'El cartílago necesita estímulo mecánico suave más nutrientes estructurales constantes para mantener su hidratación y soporte.'
  },
  {
    id: 'curated-glucose-energy',
    sourceType: 'rss',
    sourceTitle: 'Por qué el desayuno dulce dispara la fatiga de las 3 de la tarde',
    sourceUrl: 'https://www.vitonica.com/',
    sourceSummary: 'Cambiar el orden de los alimentos (fibra y proteína antes que azúcares simples) aplana la curva de glucosa posprandial y estabiliza el enfoque mental.',
    topicHints: ['energía', 'fatiga', 'nutrición', 'mitos', 'hábitos', 'celular'],
    factHook: 'Ese bajón de sueño a media tarde no es falta de café, es una montaña rusa de glucosa.',
    painAngle: 'Vivir con picos de ansiedad y caídas bruscas de energía durante la jornada laboral.',
    mechanismNote: 'Priorizar proteína y fibra al inicio de cada comida estabiliza la energía celular sin necesidad de dietas restrictivas.'
  },
  {
    id: 'curated-stress-sigh',
    sourceType: 'rss',
    sourceTitle: 'El suspiro fisiológico y las pausas activas de 90 segundos contra el estrés urbano',
    sourceUrl: 'https://psicologiaymente.com/',
    sourceSummary: 'Dos inhalaciones nasales seguidas de una exhalación larga activan el nervio vago y reducen la activación simpática en menos de un minuto.',
    topicHints: ['estrés', 'hábitos', 'descanso', 'sueño', 'longevidad', 'mental'],
    factHook: 'Tu cuerpo tiene un botón mecánico para bajar el estrés en menos de 60 segundos.',
    painAngle: 'Llegar al final del día con tensión acumulada y mente acelerada sin poder desconectar.',
    mechanismNote: 'Alargar la exhalación frente a la inhalación envía una señal directa al sistema nervioso autónomo para desacelerar el pulso.'
  }
];

function normalizeText(str = '') {
  return String(str || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function tokenizeTopic(topic = '') {
  return normalizeText(topic)
    .split(' ')
    .filter((w) => w.length >= 4 && !STOP_WORDS.has(w));
}

function stripHtmlTags(raw = '') {
  return String(raw || '')
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractXmlTag(block = '', tag = '') {
  const re = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const m = block.match(re);
  return m ? stripHtmlTags(m[1]) : '';
}

function formatMMSS(sec = 0) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function resolvePreferredDurationOverride(options = {}, contentRadar = {}) {
  const optDur = options?.targetDurationSeconds;
  if (optDur !== undefined && optDur !== null && optDur !== '') {
    if (String(optDur).toLowerCase() === 'auto' || Number(optDur) <= 0) {
      return null;
    }
    return Number(optDur);
  }
  if (contentRadar?.targetDurationMode === 'fixed' && Number(contentRadar?.targetDurationSeconds) > 0) {
    return Number(contentRadar.targetDurationSeconds);
  }
  return null;
}

function hydrateScenesMetrics(rawScenes, durations) {
  let cursor = 0;
  return rawScenes.map((sc, idx) => {
    const dur = Math.max(2, Number(durations[idx] ?? sc.durationSeconds) || 4);
    const start = cursor;
    cursor += dur;
    const text = String(sc.voiceover || '').trim();
    const wordsCount = text.split(/\s+/).filter(Boolean).length;
    const wps = dur > 0 ? Number((wordsCount / dur).toFixed(1)) : 2.5;
    return {
      id: sc.id || `scene-${idx + 1}`,
      sectionType: sc.sectionType || ['hook', 'problem', 'solution', 'cta'][idx] || 'custom',
      name: sc.name || `Escena ${idx + 1}`,
      timeRange: `${formatMMSS(start)} - ${formatMMSS(cursor)}`,
      durationSeconds: dur,
      visual: sc.visual || 'Composición modular Remotion',
      voiceover: text,
      sfx: sc.sfx || (idx === 0 ? 'uisfx/zen/snap.mp3' : idx === 1 ? 'uisfx/zen/warning.mp3' : idx === 2 ? 'uisfx/zen/success.mp3' : 'uisfx/zen/purchase.mp3'),
      wordsCount,
      wps
    };
  });
}

/**
 * Fetches recent scientific paper metadata from NCBI PubMed E-utilities API.
 */
export async function fetchPubMedFindings(queries = [], limit = 6) {
  const cleanQueries = (Array.isArray(queries) ? queries : [queries])
    .map((q) => String(q || '').trim())
    .filter(Boolean)
    .slice(0, 4);

  if (cleanQueries.length === 0) return [];

  const results = [];
  const seenIds = new Set();

  for (const term of cleanQueries) {
    if (results.length >= limit) break;
    try {
      const searchUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esearch.fcgi?db=pubmed&retmode=json&sort=relevance&retmax=3&term=${encodeURIComponent(term)}`;
      const sRes = await fetch(searchUrl, { signal: AbortSignal.timeout(6500) });
      if (!sRes.ok) continue;
      const sJson = await sRes.json();
      const idList = (sJson?.esearchresult?.idlist || []).filter((id) => !seenIds.has(id));
      if (idList.length === 0) continue;

      const sumUrl = `https://eutils.ncbi.nlm.nih.gov/entrez/eutils/esummary.fcgi?db=pubmed&retmode=json&id=${encodeURIComponent(idList.join(','))}`;
      const sumRes = await fetch(sumUrl, { signal: AbortSignal.timeout(6500) });
      if (!sumRes.ok) continue;
      const sumJson = await sumRes.json();
      const docMap = sumJson?.result || {};

      for (const uid of idList) {
        if (results.length >= limit) break;
        const doc = docMap[uid];
        if (!doc || !doc.title) continue;
        seenIds.add(uid);
        results.push({
          id: `pubmed-${uid}`,
          sourceType: 'pubmed',
          sourceTitle: stripHtmlTags(doc.title),
          sourceUrl: `https://pubmed.ncbi.nlm.nih.gov/${uid}/`,
          sourceSummary: `Estudio indexado en PubMed (${doc.source || 'Revista científica'}, ${doc.pubdate || 'reciente'}) sobre "${term}".`,
          topicHints: tokenizeTopic(term)
        });
      }
    } catch {
      // Offline or rate-limited gracefully falls back
    }
  }

  return results;
}

/**
 * Fetches and parses RSS/Atom feeds with short timeout.
 */
export async function fetchRssFindings(rssUrls = [], limit = 6) {
  const cleanUrls = (Array.isArray(rssUrls) ? rssUrls : [rssUrls])
    .map((u) => String(u || '').trim())
    .filter((u) => /^https?:\/\//i.test(u))
    .slice(0, 5);

  if (cleanUrls.length === 0) return [];

  const results = [];
  const seenLinks = new Set();

  for (const url of cleanUrls) {
    if (results.length >= limit) break;
    try {
      const res = await fetch(url, {
        headers: { 'User-Agent': 'ViralStudio-Autopilot/1.0' },
        signal: AbortSignal.timeout(6000)
      });
      if (!res.ok) continue;
      const xml = await res.text();
      if (!xml) continue;

      const itemBlocks = xml.match(/<(item|entry)\b[\s\S]*?<\/\1>/gi) || [];
      for (const blk of itemBlocks.slice(0, 4)) {
        if (results.length >= limit) break;
        const title = extractXmlTag(blk, 'title');
        let link = extractXmlTag(blk, 'link');
        if (!link) {
          const hrefMatch = blk.match(/<link[^>]+href=["']([^"']+)["']/i);
          link = hrefMatch ? hrefMatch[1] : url;
        }
        const desc =
          extractXmlTag(blk, 'description') ||
          extractXmlTag(blk, 'summary') ||
          extractXmlTag(blk, 'content') ||
          title;

        if (!title || seenLinks.has(link)) continue;
        seenLinks.add(link);
        results.push({
          id: `rss-${Buffer.from(link).toString('base64').slice(0, 12)}`,
          sourceType: 'rss',
          sourceTitle: title,
          sourceUrl: link,
          sourceSummary: desc.slice(0, 320),
          topicHints: tokenizeTopic(`${title} ${desc.slice(0, 180)}`)
        });
      }
    } catch {
      // Skip failing/blocked RSS feed cleanly
    }
  }

  return results;
}

/**
 * Extracts video metadata & transcript/chapter hints from a YouTube URL using yt-dlp without downloading media.
 */
export async function fetchYoutubeTranscriptFinding(youtubeUrl) {
  const cleanUrl = String(youtubeUrl || '').trim();
  if (!/^https?:\/\//i.test(cleanUrl)) return null;

  try {
    const safeArg = cleanUrl.replace(/"/g, '');
    const res = await runCommand(
      'yt-dlp',
      ['--dump-single-json', '--skip-download', '--no-warnings', `"${safeArg}"`],
      { allowNonZero: true, timeout: 14000 }
    );
    if (!res.stdout) return null;
    const jsonLine = res.stdout.trim().split('\n').reverse().find((l) => l.trim().startsWith('{'));
    if (!jsonLine) return null;
    const meta = JSON.parse(jsonLine);

    const title = meta.title || 'Video de referencia en YouTube';
    const desc = stripHtmlTags(meta.description || '').slice(0, 360);
    const chapterTitles = Array.isArray(meta.chapters)
      ? meta.chapters.map((c) => c.title).filter(Boolean).slice(0, 5).join(' | ')
      : '';
    const summaryParts = [
      meta.uploader ? `Canal: ${meta.uploader}.` : '',
      chapterTitles ? `Temas clave: ${chapterTitles}.` : '',
      desc || title
    ].filter(Boolean);

    return {
      id: `yt-${meta.id || Date.now()}`,
      sourceType: 'youtube',
      sourceTitle: title,
      sourceUrl: meta.webpage_url || cleanUrl,
      sourceSummary: summaryParts.join(' ').slice(0, 420),
      topicHints: tokenizeTopic(`${title} ${chapterTitles} ${desc.slice(0, 180)}`)
    };
  } catch {
    return null;
  }
}

/**
 * Filters candidate findings against notRecommendedTopics (omitting without hard-blocking user manual topics)
 * and maps each kept finding to its best matching topic from activeTopics.
 */
export function filterFindingsByRadar(findings = [], contentRadar = {}) {
  const activeTopics = Array.isArray(contentRadar?.activeTopics) && contentRadar.activeTopics.length > 0
    ? contentRadar.activeTopics
    : ['Bienestar integral y hábitos diarios'];
  const notRecTopics = Array.isArray(contentRadar?.notRecommendedTopics)
    ? contentRadar.notRecommendedTopics
    : [];

  const notRecTokens = notRecTopics.flatMap((t) => tokenizeTopic(t));
  const activeTokenSets = activeTopics.map((topic) => ({
    topic,
    tokens: tokenizeTopic(topic)
  }));

  const filtered = [];
  for (const item of findings) {
    if (!item || !item.sourceTitle) continue;
    const blob = normalizeText(`${item.sourceTitle} ${item.sourceSummary || ''} ${(item.topicHints || []).join(' ')}`);

    // Skip if it strongly touches any topic in the user's "No Recomendados" column
    const hitsNotRec = notRecTokens.some((tok) => tok.length >= 5 && blob.includes(tok));
    if (hitsNotRec) continue;

    let bestTopic = activeTopics[0];
    let bestScore = 0;

    for (const entry of activeTokenSets) {
      let score = 0;
      for (const tok of entry.tokens) {
        if (blob.includes(tok)) score += 2;
      }
      if (score > bestScore) {
        bestScore = score;
        bestTopic = entry.topic;
      }
    }

    // Also inspect English/Spanish cross-keywords for PubMed abstracts
    if (bestScore === 0) {
      const crossMap = [
        { en: /\b(sleep|circadian|melatonin|insomnia)\b/i, es: /sueño|descanso/i },
        { en: /\b(collagen|skin|dermal|elasticity|wrinkle)\b/i, es: /piel|colágeno|firmeza/i },
        { en: /\b(gut|microbiota|intestinal|probiotic|inflammation)\b/i, es: /digest|microbiota|inflam/i },
        { en: /\b(joint|tendon|cartilage|mobility|osteo)\b/i, es: /articul|movilidad|longevidad/i },
        { en: /\b(glucose|energy|mitochond|fatigue|metabolic)\b/i, es: /energía|fatiga|celular/i },
        { en: /\b(stress|cortisol|anxiety|vagus|breath)\b/i, es: /estrés|hábitos|mental/i },
        { en: /\b(bioavailability|peptide|absorption|label)\b/i, es: /etiquetas|biodisponibilidad|mito/i }
      ];
      for (const pair of crossMap) {
        if (pair.en.test(blob)) {
          const matchedActive = activeTopics.find((t) => pair.es.test(t));
          if (matchedActive) {
            bestTopic = matchedActive;
            bestScore = 2;
            break;
          }
        }
      }
    }

    filtered.push({
      ...item,
      matchedTopic: bestTopic,
      relevanceScore: bestScore + (item.isCurated ? 0 : 1)
    });
  }

  return filtered.sort((a, b) => b.relevanceScore - a.relevanceScore);
}

/**
 * Distributes `count` slots across the 4 objectives according to `objectiveMix` percentages
 * and assigns catalog items only when objective is `conversion` (or product-focused `authority`).
 */
export function buildBatchSlotPlan(count = 5, objectiveMix = {}, catalog = {}) {
  const safeCount = Math.max(1, Math.min(14, Math.round(Number(count) || 5)));
  const keys = ['awareness', 'interaction', 'authority', 'conversion'];
  const rawWeights = keys.map((k) => Math.max(0, Number(objectiveMix?.[k] ?? 0)));
  const totalWeight = rawWeights.reduce((a, b) => a + b, 0);

  const normalizedWeights =
    totalWeight > 0 ? rawWeights.map((w) => (w / totalWeight) * safeCount) : [safeCount * 0.8, 0, safeCount * 0.2, 0];

  const counts = normalizedWeights.map((v) => Math.floor(v));
  let remainder = safeCount - counts.reduce((a, b) => a + b, 0);
  const remaindersOrder = normalizedWeights
    .map((v, idx) => ({ idx, frac: v - counts[idx] }))
    .sort((a, b) => b.frac - a.frac);

  for (let i = 0; i < remainder; i++) {
    counts[remaindersOrder[i % remaindersOrder.length].idx] += 1;
  }

  const catalogTargets = [
    ...(catalog?.products || []).map((p) => ({ targetType: 'product', targetId: p.id, targetName: p.name, item: p })),
    ...(catalog?.services || []).map((s) => ({ targetType: 'service', targetId: s.id, targetName: s.name, item: s }))
  ];

  // Interleave slots cleanly instead of grouping all of one objective together
  const slots = [];
  const remainingByKey = {};
  keys.forEach((k, idx) => {
    remainingByKey[k] = counts[idx];
  });

  let catalogCursor = 0;
  while (slots.length < safeCount) {
    let addedInRound = false;
    for (const objId of keys) {
      if (remainingByKey[objId] > 0 && slots.length < safeCount) {
        remainingByKey[objId] -= 1;
        let targetType = 'content';
        let targetId = null;
        let targetName = null;
        let targetItem = null;

        if (objId === 'conversion' && catalogTargets.length > 0) {
          const picked = catalogTargets[catalogCursor % catalogTargets.length];
          catalogCursor += 1;
          targetType = picked.targetType;
          targetId = picked.targetId;
          targetName = picked.targetName;
          targetItem = picked.item;
        }

        slots.push({
          slotIndex: slots.length,
          objective: objId,
          targetType,
          targetId,
          targetName,
          targetItem
        });
        addedInRound = true;
      }
    }
    if (!addedInRound) break;
  }

  return slots;
}

function buildOfflineProposalForSlot({ slot, finding, project, preferredDuration = null }) {
  const brandName = project?.brandCore?.brandName || project?.name || 'Dora Véliz';
  const bp = getObjectiveBlueprint(slot.objective);
  const durationInfo = recommendDurationForVideo({
    objective: slot.objective,
    formatId: bp.defaultFormatId,
    sourceType: finding.sourceType,
    sourceSummary: finding.sourceSummary,
    preferredDuration
  });
  const durations = computeScaledSceneDurations(durationInfo.targetDurationSeconds);
  const matchedTopic = finding.matchedTopic || 'Bienestar integral';
  const isNoSell = slot.objective === 'awareness' || slot.objective === 'interaction';
  const subject = slot.targetName || brandName;

  const hookText =
    finding.factHook ||
    (slot.objective === 'interaction'
      ? `¿A ti también te pasa este mito sobre ${matchedTopic.toLowerCase()}?`
      : `Lo mejor que puedes cambiar hoy en tu ${matchedTopic.toLowerCase()}.`);

  const problemText =
    finding.painAngle ||
    (isNoSell
      ? `Casi todos repiten consejos sueltos sobre ${matchedTopic.toLowerCase()}, pero el problema es que ignoran cómo reacciona el cuerpo en el día a día.`
      : `Seguir gastando en parches superficiales sin absorción real mantiene intacto el desgaste en tu rutina diaria.`);

  const mechanismText =
    finding.mechanismNote ||
    (slot.targetItem?.uniqueMechanism
      ? `Por eso, cuando activas ${slot.targetItem.uniqueMechanism.toLowerCase()} en tu rutina diaria con ${subject}, tu cuerpo sí puede aprovecharlo desde adentro.`
      : `Por eso la evidencia detrás de "${finding.sourceTitle.slice(0, 65)}" muestra que pequeños hábitos concretos superan cualquier promesa rápida.`);

  const ctaMap = {
    awareness: `Envíale este video a quien siempre cae en esto y guárdalo para aplicarlo mañana.`,
    interaction: `Cuéntame en 2 palabras abajo: ¿ya lo aplicabas o recién te enteras? Te leo.`,
    authority: `Comenta la palabra GUÍA abajo y te paso el protocolo completo basado en evidencia.`,
    conversion: `De esto que te mostré, si pides ${subject} hoy desde el botón de abajo sumas el beneficio de bienvenida.`
  };

  const titleByObj = {
    awareness: `${matchedTopic}: Mito vs. Evidencia (${brandName})`,
    interaction: `Debate abierto: ${matchedTopic}`,
    authority: `Evidencia real en ${matchedTopic}`,
    conversion: `${subject} — Solución Práctica (${matchedTopic})`
  };

  const rawScenes = [
    {
      id: 'scene-1',
      sectionType: 'hook',
      name: 'Gancho Disruptivo (Hook <= 3s)',
      visual: 'Titular corto (3-5 palabras) distinto al audio + píldora superior de tema',
      voiceover: hookText,
      sfx: 'uisfx/zen/snap.mp3'
    },
    {
      id: 'scene-2',
      sectionType: 'problem',
      name: 'Agitación del Problema / Pero...',
      visual: 'Split-screen contrastando el error habitual frente al criterio real',
      voiceover: problemText,
      sfx: 'uisfx/zen/warning.mp3'
    },
    {
      id: 'scene-3',
      sectionType: 'solution',
      name: 'Mecanismo / Por eso...',
      visual: isNoSell ? 'Tarjeta editorial con dato clave y hábito aplicable' : `Showcase de ${subject} + beneficios clave`,
      voiceover: mechanismText,
      sfx: 'uisfx/zen/success.mp3'
    },
    {
      id: 'scene-4',
      sectionType: 'cta',
      name: 'Cierre y Llamado a la Acción',
      visual: slot.objective === 'conversion' ? 'Tarjeta CTA oficial con botón' : 'Notificación / cajita de interacción limpia',
      voiceover: ctaMap[slot.objective] || ctaMap.awareness,
      sfx: 'uisfx/zen/purchase.mp3'
    }
  ];

  const scenes = hydrateScenesMetrics(rawScenes, durations);

  return {
    id: `prop-${Date.now()}-${slot.slotIndex}`,
    createdAt: new Date().toISOString(),
    status: 'pending',
    createdVideoId: null,
    title: titleByObj[slot.objective] || `${matchedTopic} — ${bp.name}`,
    objective: slot.objective,
    objectiveName: bp.name,
    targetType: slot.targetType,
    targetId: slot.targetId,
    targetName: slot.targetName,
    matchedTopic,
    sourceType: finding.sourceType || 'curated',
    sourceTitle: finding.sourceTitle,
    sourceUrl: finding.sourceUrl || '',
    sourceSummary: finding.sourceSummary || '',
    narrativeStructureId: bp.defaultStructureId || '3.3',
    formatId: bp.defaultFormatId || '2.1',
    targetDurationSeconds: durationInfo.targetDurationSeconds,
    durationRangeLabel: durationInfo.label,
    angle: `${bp.name} (${matchedTopic}): ${hookText}`,
    hook: hookText,
    scenes
  };
}

async function refineProposalsWithGemini({ slotsWithFindings, project, contentRadar, preferredDuration = null, model, reasoning }) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  if (!apiKey || slotsWithFindings.length === 0) return null;

  const brandName = project?.brandCore?.brandName || project?.name || 'Dora Véliz';
  const msg = project?.brandCore?.brandMessage || project?.brandStrategy?.brandMessage || {};
  const rules = project?.brandCore?.rules || project?.brandStrategy?.rules || { include: [], avoid: [] };
  const perfMemory = buildBrandPerformanceMemory(project);

  const itemsSpec = slotsWithFindings.map(({ slot, finding }) => {
    const bp = getObjectiveBlueprint(slot.objective);
    const durInfo = recommendDurationForVideo({
      objective: slot.objective,
      formatId: bp.defaultFormatId,
      sourceType: finding.sourceType,
      sourceSummary: finding.sourceSummary,
      preferredDuration
    });
    const dur = durInfo.targetDurationSeconds;
    return {
      slotIndex: slot.slotIndex,
      objective: slot.objective,
      targetType: slot.targetType,
      subject: slot.targetName || brandName,
      uniqueMechanism: slot.targetItem?.uniqueMechanism || '',
      matchedTopic: finding.matchedTopic,
      sourceType: finding.sourceType,
      sourceTitle: finding.sourceTitle,
      sourceSummary: finding.sourceSummary,
      targetDurationSeconds: dur,
      targetWordsTotal: Math.round(dur * 2.5),
      sceneDurationsSec: computeScaledSceneDurations(dur),
      durationRangeLabel: durInfo.label,
      copywritingAuthors: (bp.copywritingAuthors || []).join(' + '),
      copywritingDirectives: bp.copywritingDirectives,
      hookTemplates: bp.hookTemplates,
      ctaGuidance: bp.ctaGuidance
    };
  });

  const prompt = `Eres Guionista Jefe y Estratega de Retención para "${brandName}".
Rubro general: ${contentRadar.industryName}.
Esencia de marca:
- El Por Qué: ${msg.why || 'Soluciones transparentes basadas en evidencia.'}
- Mensaje Central: ${msg.coreMessage || ''}
- Personalidad / Voz: ${msg.voicePersonality || 'Cercana, educativa, clara, cero televentas.'}
- Enemigo Común: ${msg.commonEnemy || 'Soluciones superficiales y promesas vacías.'}

APRENDIZAJE HISTÓRICO DE RENDIMIENTO EN REDES (PRIORIZA LO QUE FUNCIONA Y EVITA LO QUE FALLÓ):
${perfMemory.promptBlock}

REGLAS OBLIGATORIAS DEL SISTEMA DE COPYWRITING:
- Incluir: ${(rules.include || []).join(' | ') || 'Lenguaje cotidiano y claro'}
- PROHIBIDO (Políticas Meta / Marca): ${(rules.avoid || []).join(' | ') || 'Cero promesas médicas curativas o milagrosas'}
- FILTRO ANTI-VENDEDOR (@mati.boxx): PROHIBIDO abrir con "Mira lo que te traigo", "Nueva promo", "Hola a todos" o tono de televentas. Usa la perspectiva del amigo/asesor honesto.
- ESPAÑOL NEUTRO LATINOAMERICANO: Redacta siempre en tuteo estándar (tú, tienes, haces, sientes, miras, guarda, envía). ESTRICTAMENTE PROHIBIDO el voseo argentino/rioplatense (vos, podés, mirá, sentís, mandale, guardalo).
- SECUENCIA NEUROBIOLÓGICA Y ESPECIFICIDAD SIN CATEGORÍAS VAGAS (Jürgen Klarić + Hermanos Heath): Escena 1 al Cerebro Reptil (<= 3s, 7–9 palabras, ahorro de energía/protección), Escena 2 al Límbico (dolor sensorial cotidiano con hora o número concreto), Escena 3 al Córtex (dato o fuente médica verificable si aplica + solución con ejemplos concretos de supermercado/rutina, NUNCA categorías genéricas como "hojas verdes" o "vitaminas" sin nombrar alimentos exactos), seguido justo antes del CTA por un Puente de Ganancia Visible ("De esta forma mantendrás..., ayudando a prevenir...").
- CONECTORES DE RETENCIÓN (Kallaway): Prohibido unir frases con "Y además...". Usa micro-giros "Pero el problema es que...", "Por eso...", "Lo curioso es que...".
- CTA ANCLADO A USO REAL: En Awareness, conecta el guardado con una situación cotidiana real (ej. "Guarda esta guía para tu próxima ida al súper y envíasela a quien...").
- REGLA POR OBJETIVO Y DURACIÓN ADAPTATIVA:
  * Cada ítem en la lista trae su propio "targetDurationSeconds", "targetWordsTotal" (~2.5 pal/seg), "sceneDurationsSec" [s1, s2, s3, s4] y sus "copywritingDirectives" específicas (Jonah Berger + Brendan Kane para Awareness 0% venta, Vanessa Van Edwards para Interacción 0% venta, Eugene Schwartz + Klarić para Autoridad y Conversión). Respeta exactamente la duración y reglas de cada slot.
  * Escena 1 (hook): máximo 7 a 9 palabras (<= 3s) + en "visual" indica el texto corto en pantalla (3–5 palabras distinto al audio).

Genera ${itemsSpec.length} guiones distintos en español natural hablado a partir de estas semillas reales:
${JSON.stringify(itemsSpec, null, 2)}

Devuelve ÚNICAMENTE un JSON array válido con un objeto por cada slotIndex:
[
  {
    "slotIndex": 0,
    "title": "Título breve del video",
    "angle": "Ángulo psicológico y código reptil/social en 1 frase",
    "hook": "Frase de gancho <= 9 palabras",
    "scenes": [
      { "id": "scene-1", "sectionType": "hook", "name": "Gancho (Hook <= 3s)", "visual": "...", "voiceover": "..." },
      { "id": "scene-2", "sectionType": "problem", "name": "Agitación / Mito (Pero...)", "visual": "...", "voiceover": "..." },
      { "id": "scene-3", "sectionType": "solution", "name": "Mecanismo / Evidencia (Por eso...)", "visual": "...", "voiceover": "..." },
      { "id": "scene-4", "sectionType": "cta", "name": "Cierre y CTA", "visual": "...", "voiceover": "..." }
    ]
  }
]`;

  try {
    const raw = await runOrchestratedPrompt({
      prompt,
      model: model || 'Gemini 4 Orchestrator',
      reasoning: reasoning || 'High',
      orchestrationGoal: `Generar lote de ${itemsSpec.length} guiones virales con duración adaptativa y copywriting por objetivo.`,
      expectJson: true
    });
    if (!raw) return null;
    const clean = raw.replace(/```json/g, '').replace(/```/g, '').trim();
    const parsed = JSON.parse(clean);
    return Array.isArray(parsed) ? parsed : null;
  } catch (err) {
    console.warn('Autopilot Gemini refinement fallback:', err.message);
    return null;
  }
}

async function gatherRadarFindings(contentRadar, options = {}) {
  const srcCfg = {
    ...contentRadar.sources,
    ...(options.sources || {})
  };
  const customQuery = String(options.customQuery || '').trim();
  const customYoutubeUrl = String(options.customYoutubeUrl || '').trim();

  const queries = customQuery
    ? [customQuery, ...(srcCfg.pubmedQueries || []).slice(0, 2)]
    : srcCfg.pubmedQueries || [];

  const ytUrls = [
    ...(customYoutubeUrl ? [customYoutubeUrl] : []),
    ...(srcCfg.youtubeUrls || [])
  ].filter((u) => /^https?:\/\//i.test(u));

  const [pubmedRes, rssRes, ...ytRes] = await Promise.all([
    srcCfg.enablePubmed !== false ? fetchPubMedFindings(queries, 6) : Promise.resolve([]),
    srcCfg.enableRss !== false ? fetchRssFindings(srcCfg.rssUrls || [], 6) : Promise.resolve([]),
    ...(srcCfg.enableYoutube !== false ? ytUrls.slice(0, 2).map((u) => fetchYoutubeTranscriptFinding(u)) : [])
  ]);

  const ytFindings = ytRes.filter(Boolean);
  const curatedPool = CURATED_RADAR_FINDINGS.map((c) => ({ ...c, isCurated: true }));
  const rawFindings = [...ytFindings, ...pubmedRes, ...rssRes, ...curatedPool];

  let filteredFindings = filterFindingsByRadar(rawFindings, contentRadar);
  if (filteredFindings.length === 0) {
    filteredFindings = filterFindingsByRadar(curatedPool, contentRadar);
  }
  if (filteredFindings.length === 0) {
    filteredFindings = curatedPool.map((c) => ({
      ...c,
      matchedTopic: contentRadar.activeTopics[0] || 'Bienestar integral'
    }));
  }

  return {
    filteredFindings,
    sourcesUsed: {
      pubmed: pubmedRes.length,
      rss: rssRes.length,
      youtube: ytFindings.length,
      curatedFallback: curatedPool.length
    }
  };
}

/**
 * Step 1 of Transparent Autopilot: scans configured sources and returns candidate topics/sources
 * (`project.discoveredTopics`) so the user can review source + link before generating scripts.
 */
export async function discoverRadarTopics(projectId, options = {}) {
  const project = getProject(projectId);
  const contentRadar = normalizeContentRadar(project.brandCore?.contentRadar || project.brandStrategy?.contentRadar || {});

  const { filteredFindings, sourcesUsed } = await gatherRadarFindings(contentRadar, options);
  const mix = contentRadar.objectiveMix || { awareness: 80, interaction: 0, authority: 20, conversion: 0 };
  const dominantObj =
    ['awareness', 'authority', 'interaction', 'conversion'].sort((a, b) => (mix[b] || 0) - (mix[a] || 0))[0] ||
    'awareness';

  const now = new Date().toISOString();
  const candidateTopics = filteredFindings.slice(0, 12).map((item, idx) => {
    const recObjective =
      item.sourceType === 'pubmed' && (mix.authority || 0) > 0 && idx % 3 === 1
        ? 'authority'
        : dominantObj;
    const durInfo = recommendDurationForVideo({
      objective: recObjective,
      sourceType: item.sourceType,
      sourceSummary: item.sourceSummary
    });

    return {
      id: item.id || `topic-${Date.now()}-${idx}`,
      sourceType: item.sourceType || 'curated',
      sourceTitle: item.sourceTitle,
      sourceUrl: item.sourceUrl || '',
      sourceSummary: item.sourceSummary || '',
      matchedTopic: item.matchedTopic || contentRadar.activeTopics[0] || 'Bienestar integral',
      relevanceScore: item.relevanceScore || 1,
      suggestedHook:
        item.factHook || `¿Sabías qué dice la evidencia reciente sobre ${(item.matchedTopic || 'bienestar').toLowerCase()}?`,
      suggestedAngle: item.painAngle || (item.sourceSummary || item.sourceTitle).slice(0, 150),
      mechanismNote: item.mechanismNote || '',
      recommendedObjective: recObjective,
      recommendedDurationSeconds: durInfo.targetDurationSeconds,
      durationRangeLabel: durInfo.label,
      durationRationale: durInfo.rationale,
      discoveredAt: now
    };
  });

  const existing = Array.isArray(project.discoveredTopics) ? project.discoveredTopics : [];
  const seenTitles = new Set(candidateTopics.map((c) => normalizeText(c.sourceTitle)));
  const mergedTopics = [
    ...candidateTopics,
    ...existing.filter((e) => !seenTitles.has(normalizeText(e.sourceTitle)))
  ].slice(0, 24);

  const savedProject = saveProject(projectId, {
    ...project,
    discoveredTopics: mergedTopics
  });

  return {
    discoveredTopics: candidateTopics,
    sourcesUsed,
    project: savedProject
  };
}

function mergeAiProposalWithBase(baseProp, aiMatch) {
  if (!aiMatch || !Array.isArray(aiMatch.scenes) || aiMatch.scenes.length < 3) {
    return baseProp;
  }
  const durations = computeScaledSceneDurations(baseProp.targetDurationSeconds);
  const normalizedScenes = hydrateScenesMetrics(
    aiMatch.scenes.slice(0, 4).map((sc, sIdx) => ({
      id: sc.id || `scene-${sIdx + 1}`,
      sectionType: sc.sectionType || ['hook', 'problem', 'solution', 'cta'][sIdx] || 'custom',
      name: sc.name || baseProp.scenes[sIdx]?.name || `Escena ${sIdx + 1}`,
      visual: sc.visual || baseProp.scenes[sIdx]?.visual || '',
      voiceover: sc.voiceover || baseProp.scenes[sIdx]?.voiceover || ''
    })),
    durations
  );
  return {
    ...baseProp,
    title: (aiMatch.title || baseProp.title).trim(),
    angle: (aiMatch.angle || baseProp.angle).trim(),
    hook: (aiMatch.hook || normalizedScenes[0]?.voiceover || baseProp.hook).trim(),
    scenes: normalizedScenes
  };
}

/**
 * Step 2 of Transparent Autopilot: generates a complete script proposal (Source + 4-scene script)
 * from a specific discovered topic/source without blind batch creation.
 */
export async function proposeScriptFromDiscoveredTopic(projectId, options = {}) {
  const project = getProject(projectId);
  const contentRadar = normalizeContentRadar(project.brandCore?.contentRadar || project.brandStrategy?.contentRadar || {});

  const discoveredList = Array.isArray(project.discoveredTopics) ? project.discoveredTopics : [];
  const rawFinding =
    options.finding ||
    discoveredList.find((d) => d.id === options.findingId) ||
    discoveredList[0];

  if (!rawFinding || !rawFinding.sourceTitle) {
    throw new Error('Selecciona o descubre primero una fuente/tema del radar.');
  }

  const preferredDuration = resolvePreferredDurationOverride(options, contentRadar);
  const chosenObjective = ['awareness', 'interaction', 'authority', 'conversion'].includes(options.objective)
    ? options.objective
    : rawFinding.recommendedObjective || 'awareness';

  const catalogTargets = [
    ...(project.catalog?.products || []).map((p) => ({ targetType: 'product', targetId: p.id, targetName: p.name, item: p })),
    ...(project.catalog?.services || []).map((s) => ({ targetType: 'service', targetId: s.id, targetName: s.name, item: s }))
  ];
  const pickedCatalog = chosenObjective === 'conversion' && catalogTargets.length > 0 ? catalogTargets[0] : null;

  const slot = {
    slotIndex: 0,
    objective: chosenObjective,
    targetType: pickedCatalog ? pickedCatalog.targetType : 'content',
    targetId: pickedCatalog ? pickedCatalog.targetId : null,
    targetName: pickedCatalog ? pickedCatalog.targetName : null,
    targetItem: pickedCatalog ? pickedCatalog.item : null
  };

  const findingObj = {
    ...rawFinding,
    factHook: rawFinding.suggestedHook || rawFinding.factHook,
    painAngle: rawFinding.suggestedAngle || rawFinding.painAngle
  };

  const slotsWithFindings = [{ slot, finding: findingObj }];
  const aiRefined = await refineProposalsWithGemini({
    slotsWithFindings,
    project,
    contentRadar,
    preferredDuration,
    model: options.model,
    reasoning: options.reasoning
  });

  const baseProp = buildOfflineProposalForSlot({
    slot,
    finding: findingObj,
    project,
    preferredDuration
  });

  const aiMatch = Array.isArray(aiRefined) ? aiRefined[0] : null;
  const proposal = mergeAiProposalWithBase(baseProp, aiMatch);

  const existingQueue = Array.isArray(project.autopilotQueue) ? project.autopilotQueue : [];
  const nextQueue = [proposal, ...existingQueue].slice(0, 40);
  const savedProject = saveProject(projectId, {
    ...project,
    autopilotQueue: nextQueue
  });

  return {
    proposal,
    project: savedProject
  };
}

/**
 * Scans configured sources (PubMed, RSS, YouTube yt-dlp + curated backup),
 * filters against activeTopics vs notRecommendedTopics, builds a batch matching objectiveMix
 * and adaptive targetDurationSeconds by objective/complexity, and appends proposals to `project.autopilotQueue`.
 */
export async function scanAndProposeBatch(projectId, options = {}) {
  const project = getProject(projectId);
  const contentRadar = normalizeContentRadar(project.brandCore?.contentRadar || project.brandStrategy?.contentRadar || {});

  const count = Math.max(1, Math.min(14, Math.round(Number(options.count) || 1)));
  const preferredDuration = resolvePreferredDurationOverride(options, contentRadar);
  const forcedObj = ['awareness', 'interaction', 'authority', 'conversion'].includes(options.forcedObjective)
    ? options.forcedObjective
    : null;
  const effectiveMix = forcedObj
    ? {
        awareness: forcedObj === 'awareness' ? 100 : 0,
        interaction: forcedObj === 'interaction' ? 100 : 0,
        authority: forcedObj === 'authority' ? 100 : 0,
        conversion: forcedObj === 'conversion' ? 100 : 0
      }
    : contentRadar.objectiveMix;

  const { filteredFindings, sourcesUsed } = await gatherRadarFindings(contentRadar, options);

  const slots = buildBatchSlotPlan(count, effectiveMix, project.catalog);
  const slotsWithFindings = slots.map((slot, idx) => ({
    slot,
    finding: filteredFindings[idx % filteredFindings.length]
  }));

  const aiRefined = await refineProposalsWithGemini({
    slotsWithFindings,
    project,
    contentRadar,
    preferredDuration,
    model: options.model,
    reasoning: options.reasoning
  });

  const proposals = slotsWithFindings.map(({ slot, finding }) => {
    const baseProp = buildOfflineProposalForSlot({
      slot,
      finding,
      project,
      preferredDuration
    });

    const aiMatch = Array.isArray(aiRefined)
      ? aiRefined.find((item) => Number(item.slotIndex) === slot.slotIndex) || aiRefined[slot.slotIndex]
      : null;

    return mergeAiProposalWithBase(baseProp, aiMatch);
  });

  const existingQueue = Array.isArray(project.autopilotQueue) ? project.autopilotQueue : [];
  const nextQueue = [...proposals, ...existingQueue].slice(0, 40);

  const savedProject = saveProject(projectId, {
    ...project,
    autopilotQueue: nextQueue
  });

  return {
    proposals,
    sourcesUsed: {
      pubmed: sourcesUsed.pubmed,
      rss: sourcesUsed.rss,
      youtube: sourcesUsed.youtube,
      curatedFallback: Math.max(0, proposals.length - (sourcesUsed.pubmed + sourcesUsed.rss + sourcesUsed.youtube))
    },
    project: savedProject
  };
}

/**
 * Converts pending Autopilot queue proposals into actual videos inside `project.videos`
 * with full scripts, Remotion storyboard scenes (respecting objective rules) and guion.md.
 */
export function materializeAutopilotProposals(projectId, { proposalIds = [] } = {}) {
  let project = getProject(projectId);
  const queue = Array.isArray(project.autopilotQueue) ? project.autopilotQueue : [];

  const targetProposals =
    Array.isArray(proposalIds) && proposalIds.length > 0
      ? queue.filter((p) => proposalIds.includes(p.id) && p.status !== 'created')
      : queue.filter((p) => p.status !== 'created');

  if (targetProposals.length === 0) {
    return {
      createdVideos: [],
      project
    };
  }

  const structures = getNarrativeStructures();
  const formats = getViralFormats();
  const createdVideos = [];
  const createdMap = new Map();

  for (const prop of targetProposals) {
    const bp = getObjectiveBlueprint(prop.objective || 'awareness');
    const structId = prop.narrativeStructureId || bp.defaultStructureId || '3.3';
    const formatId = prop.formatId || bp.defaultFormatId || '2.1';
    const chosenStruct = structures.find((s) => s.id === structId);
    const chosenFormat = formats.find((f) => f.id === formatId) || formats[0];

    const sourceMeta = {
      sourceType: prop.sourceType || 'curated',
      sourceTitle: prop.sourceTitle || '',
      sourceUrl: prop.sourceUrl || '',
      sourceSummary: prop.sourceSummary || '',
      matchedTopic: prop.matchedTopic || ''
    };

    const updatedAfterCreate = createVideoForProject(projectId, {
      title: prop.title,
      objective: bp.id,
      targetType: prop.targetType || 'content',
      targetId: prop.targetId || null,
      narrativeStructureId: structId,
      formatId,
      targetDuration: prop.targetDurationSeconds || 40,
      sourceMeta
    });

    const createdVidId = updatedAfterCreate.activeVideoId;
    const totalDuration = prop.scenes.reduce((s, sc) => s + (Number(sc.durationSeconds) || 4), 0);
    const totalWords = prop.scenes.reduce(
      (s, sc) => s + (sc.voiceover || '').trim().split(/\s+/).filter(Boolean).length,
      0
    );

    const nextScript = {
      ...(updatedAfterCreate.script || {}),
      title: prop.title,
      narrativeStructureId: structId,
      narrativeStructureName: chosenStruct?.title || structId,
      angle: prop.angle || updatedAfterCreate.script?.angle || '',
      promise: prop.sourceSummary || bp.description,
      hooks: [prop.hook].filter(Boolean),
      hookWarning: (prop.scenes[0]?.durationSeconds || 3) > 3,
      wordsPerSecond: totalDuration > 0 ? Number((totalWords / totalDuration).toFixed(2)) : 2.5,
      totalDuration,
      scenes: prop.scenes
    };

    const draftForComposition = {
      ...updatedAfterCreate,
      script: nextScript,
      composition: {
        ...(updatedAfterCreate.composition || {}),
        storyboardScenes: [],
        remotionCode: ''
      }
    };
    const storyboardScenes = buildRemotionCompositionState(draftForComposition);
    draftForComposition.composition.storyboardScenes = storyboardScenes;
    // Do not pre-compile remotionCode before voiceover approval & Whisper timestamps

    const hydratedSaved = saveProject(projectId, {
      ...updatedAfterCreate,
      script: nextScript,
      format: chosenFormat
        ? {
            id: chosenFormat.id,
            name: chosenFormat.title,
            description: chosenFormat.summary,
            whyItWorks: chosenFormat.whyItWorks,
            category: chosenFormat.category
          }
        : updatedAfterCreate.format,
      composition: draftForComposition.composition
    });

    createdMap.set(prop.id, createdVidId);
    const finalVid = (hydratedSaved.videos || []).find((v) => v.id === createdVidId);
    if (finalVid) createdVideos.push(finalVid);
    project = hydratedSaved;
  }

  // Update autopilotQueue statuses cleanly
  const latestProj = getProject(projectId);
  const updatedQueue = (latestProj.autopilotQueue || []).map((item) => {
    if (createdMap.has(item.id)) {
      return {
        ...item,
        status: 'created',
        createdVideoId: createdMap.get(item.id)
      };
    }
    return item;
  });

  const finalProject = saveProject(projectId, {
    ...latestProj,
    autopilotQueue: updatedQueue
  });

  return {
    createdVideos,
    project: finalProject
  };
}

/**
 * Deletes a single proposal, clears created proposals, or clears the entire Autopilot queue.
 */
export function deleteAutopilotProposal(projectId, proposalId) {
  const project = getProject(projectId);
  const queue = Array.isArray(project.autopilotQueue) ? project.autopilotQueue : [];

  let nextQueue;
  if (proposalId === 'all') {
    nextQueue = [];
  } else if (proposalId === 'clear-created') {
    nextQueue = queue.filter((p) => p.status !== 'created');
  } else {
    nextQueue = queue.filter((p) => p.id !== proposalId);
  }

  const saved = saveProject(projectId, {
    ...project,
    autopilotQueue: nextQueue
  });
  return { project: saved };
}

/**
 * Extracts public metrics (views, likes, comments, duration) from a published Reel/Short/TikTok URL
 * using yt-dlp without needing a Meta Developer App, and saves to `video.performance`.
 */
export async function fetchReelMetricsWithYtDlp(projectId, videoId, { reelUrl } = {}) {
  const project = getProject(projectId);
  const video = (project.videos || []).find((v) => v.id === videoId);
  if (!video) {
    throw new Error(`Video no encontrado: ${videoId}`);
  }

  const cleanUrl = String(reelUrl || video?.performance?.reelUrl || '').trim();
  if (!/^https?:\/\//i.test(cleanUrl)) {
    throw new Error('Pega primero un link válido del Reel o video publicado (https://...).');
  }

  const safeArg = cleanUrl.replace(/"/g, '');
  let meta = null;
  let lastError = '';

  const attempts = [
    ['--dump-single-json', '--skip-download', '--no-warnings', `"${safeArg}"`],
    ['--cookies-from-browser', 'chrome', '--dump-single-json', '--skip-download', '--no-warnings', `"${safeArg}"`]
  ];

  for (const args of attempts) {
    try {
      const res = await runCommand('yt-dlp', args, { allowNonZero: true, timeout: 18000 });
      const jsonLine = (res.stdout || '').trim().split('\n').reverse().find((l) => l.trim().startsWith('{'));
      if (jsonLine) {
        meta = JSON.parse(jsonLine);
        break;
      }
      lastError = res.stderr || lastError;
    } catch (err) {
      lastError = err.message;
    }
  }

  if (!meta) {
    throw new Error(
      `No se pudieron extraer métricas de ese enlace con yt-dlp. Verifica que el Reel sea público o que Chrome tenga sesión abierta.${lastError ? ` (${lastError.slice(0, 140)})` : ''}`
    );
  }

  const views = Math.max(0, Number(meta.view_count) || 0);
  const likes = Math.max(0, Number(meta.like_count) || 0);
  const comments = Math.max(0, Number(meta.comment_count) || 0);

  const patch = {
    reelUrl: meta.webpage_url || cleanUrl,
    views,
    likes,
    comments,
    syncSource: 'yt-dlp',
    rating: 'auto'
  };

  const updatedProject = updateVideoPerformance(projectId, videoId, patch);
  const updatedVideo = (updatedProject.videos || []).find((v) => v.id === videoId);

  return {
    extracted: {
      views,
      likes,
      comments,
      duration: meta.duration || 0,
      uploader: meta.uploader || meta.channel || '',
      title: meta.title || ''
    },
    performance: updatedVideo?.performance || patch,
    project: updatedProject
  };
}

/**
 * Syncs Instagram Business/Creator Reels insights via official Instagram Graph API (`v21.0`).
 * Requires INSTAGRAM_ACCESS_TOKEN and INSTAGRAM_BUSINESS_ID in .env.local or passed explicitly.
 */
export async function syncInstagramAccountMetrics(projectId, options = {}) {
  const token = String(options.accessToken || process.env.INSTAGRAM_ACCESS_TOKEN || '').trim();
  const igBusinessId = String(options.igBusinessId || process.env.INSTAGRAM_BUSINESS_ID || '').trim();

  if (!token || !igBusinessId) {
    throw new Error(
      'Falta configurar INSTAGRAM_ACCESS_TOKEN e INSTAGRAM_BUSINESS_ID en Configuración -> Llaves API, o usa el extractor directo por link de Reel (yt-dlp).'
    );
  }

  const project = getProject(projectId);
  const mediaUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(igBusinessId)}/media?fields=id,caption,permalink,timestamp,like_count,comments_count,media_type,media_product_type&limit=25&access_token=${encodeURIComponent(token)}`;

  const mRes = await fetch(mediaUrl, { signal: AbortSignal.timeout(10000) });
  const mJson = await mRes.json();
  if (!mRes.ok || mJson.error) {
    throw new Error(mJson?.error?.message || `Error ${mRes.status} consultando Instagram Graph API.`);
  }

  const mediaItems = Array.isArray(mJson.data) ? mJson.data : [];
  const reels = [];

  for (const item of mediaItems) {
    let insights = {};
    try {
      const iUrl = `https://graph.facebook.com/v21.0/${encodeURIComponent(item.id)}/insights?metric=plays,reach,saved,shares,ig_reels_avg_watch_time&access_token=${encodeURIComponent(token)}`;
      const iRes = await fetch(iUrl, { signal: AbortSignal.timeout(6000) });
      if (iRes.ok) {
        const iJson = await iRes.json();
        for (const m of iJson.data || []) {
          const val = m?.values?.[0]?.value;
          if (val !== undefined) insights[m.name] = Number(val) || 0;
        }
      }
    } catch {
      // Partial metrics fallback if insights metric is unsupported for an older post
    }

    const avgWatchMs = insights.ig_reels_avg_watch_time || 0;
    const avgWatchSec = avgWatchMs > 120 ? Number((avgWatchMs / 1000).toFixed(1)) : Number(avgWatchMs.toFixed(1));

    reels.push({
      igMediaId: item.id,
      permalink: item.permalink || '',
      caption: (item.caption || '').slice(0, 180),
      timestamp: item.timestamp || '',
      mediaProductType: item.media_product_type || item.media_type || 'REELS',
      views: insights.plays || insights.reach || 0,
      reach: insights.reach || 0,
      likes: Number(item.like_count) || 0,
      comments: Number(item.comments_count) || 0,
      saves: insights.saved || 0,
      shares: insights.shares || 0,
      avgWatchTimeSec: avgWatchSec
    });
  }

  let matchedCount = 0;
  let updatedProject = project;
  const videos = project.videos || [];

  for (const vid of videos) {
    const perf = vid.performance || {};
    const vidTitleNorm = normalizeText(vid.title || '');
    const match = reels.find((r) => {
      if (perf.igMediaId && perf.igMediaId === r.igMediaId) return true;
      if (perf.reelUrl && r.permalink && perf.reelUrl.includes(r.permalink.replace(/\/$/, ''))) return true;
      const capNorm = normalizeText(r.caption || '');
      return vidTitleNorm.length >= 6 && capNorm.includes(vidTitleNorm.slice(0, 24));
    });

    if (match) {
      const targetDur = Number(vid.script?.totalDuration) || 40;
      const retentionPct =
        match.avgWatchTimeSec > 0 && targetDur > 0
          ? Math.min(100, Math.round((match.avgWatchTimeSec / targetDur) * 100))
          : Number(perf.retentionPct) || 0;

      updatedProject = updateVideoPerformance(projectId, vid.id, {
        igMediaId: match.igMediaId,
        reelUrl: match.permalink || perf.reelUrl,
        views: match.views || perf.views,
        reach: match.reach || perf.reach,
        likes: match.likes,
        comments: match.comments,
        saves: match.saves,
        shares: match.shares,
        avgWatchTimeSec: match.avgWatchTimeSec,
        retentionPct,
        rating: 'auto',
        syncSource: 'instagram-graph'
      });
      matchedCount += 1;
    }
  }

  return {
    matchedCount,
    recentReels: reels,
    project: updatedProject
  };
}
