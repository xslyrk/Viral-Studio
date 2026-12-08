import fs from 'fs';
import path from 'path';
import { WORKSPACE_ROOT } from '../utils/env.js';
import {
  getObjectiveBlueprint,
  getViralFormats,
  getNarrativeStructures,
  buildDefaultScenesForBlueprint,
  recommendDurationForVideo,
  INDUSTRY_TOPIC_CATALOG
} from './formatsService.js';
import {
  buildRemotionCompositionState,
  generateRemotionProjectCode
} from './remotionTemplateService.js';
import {
  upsertSceneVisualEpisode,
  syncVideoSocialOutcomeToEpisodes
} from './learningMemoryService.js';
import {
  resolveAspectRatioDimensions,
  normalizeAvatarProfile,
  normalizeAvatarMediaAsset,
  createSeedAvatarsForBrand
} from './avatarService.js';

const PROJECTS_DIR = path.resolve(WORKSPACE_ROOT, 'projects');

if (!fs.existsSync(PROJECTS_DIR)) {
  fs.mkdirSync(PROJECTS_DIR, { recursive: true });
}

export function sanitizeProjectName(name) {
  return String(name || 'Marca')
    .replace(/[<>:"/\\|?*]+/g, '-')
    .trim();
}

export function getProjectFolderPath(projectId) {
  const inProjects = path.join(PROJECTS_DIR, projectId);
  if (fs.existsSync(inProjects)) return inProjects;

  const inRoot = path.join(WORKSPACE_ROOT, projectId);
  if (fs.existsSync(inRoot)) return inRoot;

  return inProjects;
}

export function getActiveVideoFolderPath(projectId, explicitVideoId = null) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  let videoId = explicitVideoId;

  if (!videoId && fs.existsSync(projectJsonPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8'));
      videoId = raw.activeVideoId || raw.videos?.[0]?.id || null;
    } catch {}
  }

  if (videoId) {
    const videoDir = path.join(projectDir, 'videos', sanitizeProjectName(videoId));
    fs.mkdirSync(videoDir, { recursive: true });
    return videoDir;
  }

  return projectDir;
}

export function createDefaultStageModels() {
  return {
    '1': { model: 'Gemini 4 Orchestrator', reasoning: 'High' },
    '2': { model: 'Gemini 4 Orchestrator', reasoning: 'High' },
    '3': { model: 'Gemini 4 Hydrogen', reasoning: 'Medium' },
    '4': { model: 'Gemini 4 Hydrogen', reasoning: 'Medium' },
    '5': { model: 'Gemini 4 Hydrogen', reasoning: 'Medium' },
    '6': { model: 'Gemini 4 Orchestrator', reasoning: 'High' },
    '7': { model: 'Gemini 4 Hydrogen', reasoning: 'Medium' }
  };
}

export function createEmptyChatThreads() {
  return {
    message: [{ id: 'thread-1', title: 'Chat 1', messages: [], tokenCount: 0 }],
    radar: [{ id: 'thread-1', title: 'Chat 1', messages: [], tokenCount: 0 }],
    niches: [{ id: 'thread-1', title: 'Chat 1', messages: [], tokenCount: 0 }],
    audiences: [{ id: 'thread-1', title: 'Chat 1', messages: [], tokenCount: 0 }],
    pains: [{ id: 'thread-1', title: 'Chat 1', messages: [], tokenCount: 0 }],
    rules: [{ id: 'thread-1', title: 'Chat 1', messages: [], tokenCount: 0 }]
  };
}

export function normalizeContentRadar(radar = {}) {
  const defaultIndustry = INDUSTRY_TOPIC_CATALOG[0] || {
    id: 'wellness-health',
    name: 'Bienestar, Salud Integral y Vida Saludable',
    activeTopics: [],
    notRecommendedTopics: []
  };
  const matchedIndustry =
    INDUSTRY_TOPIC_CATALOG.find((ind) => ind.id === radar?.industryId) || defaultIndustry;

  const mix = radar?.objectiveMix || {};
  const src = radar?.sources || {};
  const defaultPubmedQueries = [
    'hydrolyzed collagen peptides skin elasticity randomized trial',
    'sleep architecture circadian rhythm metabolism adults',
    'gut microbiota intestinal barrier inflammation nutrition',
    'bioavailability peptides joint mobility recovery'
  ];
  const defaultRssUrls = [
    'https://www.fitnessrevolucionario.com/feed/',
    'https://www.vitonica.com/index.xml',
    'https://psicologiaymente.com/rss.xml'
  ];

  return {
    industryId: radar?.industryId || matchedIndustry.id,
    industryName: radar?.industryName || matchedIndustry.name,
    activeTopics: Array.isArray(radar?.activeTopics)
      ? radar.activeTopics.map((s) => String(s || '').trim()).filter(Boolean)
      : [...matchedIndustry.activeTopics],
    notRecommendedTopics: Array.isArray(radar?.notRecommendedTopics)
      ? radar.notRecommendedTopics.map((s) => String(s || '').trim()).filter(Boolean)
      : [...matchedIndustry.notRecommendedTopics],
    objectiveMix: {
      presetId: mix.presetId || 'zero-account',
      awareness: Math.max(0, Math.min(100, Number(mix.awareness ?? 80))),
      interaction: Math.max(0, Math.min(100, Number(mix.interaction ?? 0))),
      authority: Math.max(0, Math.min(100, Number(mix.authority ?? 20))),
      conversion: Math.max(0, Math.min(100, Number(mix.conversion ?? 0)))
    },
    weeklyCadence: Math.max(1, Math.min(30, Math.round(Number(radar?.weeklyCadence) || 7))),
    targetDurationMode: radar?.targetDurationMode === 'fixed' ? 'fixed' : 'adaptive',
    targetDurationSeconds: Math.max(10, Math.min(180, Math.round(Number(radar?.targetDurationSeconds) || 30))),
    sources: {
      enablePubmed: src.enablePubmed !== false,
      enableRss: src.enableRss !== false,
      enableYoutube: src.enableYoutube !== false,
      pubmedQueries:
        Array.isArray(src.pubmedQueries) && src.pubmedQueries.length > 0
          ? src.pubmedQueries.map((s) => String(s || '').trim()).filter(Boolean)
          : defaultPubmedQueries,
      rssUrls:
        Array.isArray(src.rssUrls) && src.rssUrls.length > 0
          ? src.rssUrls.map((s) => String(s || '').trim()).filter(Boolean)
          : defaultRssUrls,
      youtubeUrls: Array.isArray(src.youtubeUrls)
        ? src.youtubeUrls.map((s) => String(s || '').trim()).filter(Boolean)
        : []
    }
  };
}

export function normalizeVideoPerformance(raw = {}) {
  return {
    rating: ['winner', 'solid', 'low', 'unrated'].includes(raw?.rating) ? raw.rating : 'unrated',
    reelUrl: String(raw?.reelUrl || '').trim(),
    igMediaId: String(raw?.igMediaId || '').trim(),
    views: Math.max(0, Number(raw?.views) || 0),
    reach: Math.max(0, Number(raw?.reach) || 0),
    likes: Math.max(0, Number(raw?.likes) || 0),
    comments: Math.max(0, Number(raw?.comments) || 0),
    saves: Math.max(0, Number(raw?.saves) || 0),
    shares: Math.max(0, Number(raw?.shares) || 0),
    avgWatchTimeSec: Math.max(0, Number(raw?.avgWatchTimeSec) || 0),
    retentionPct: Math.max(0, Math.min(100, Number(raw?.retentionPct) || 0)),
    highlights: Array.isArray(raw?.highlights) ? raw.highlights.map((s) => String(s || '').trim()).filter(Boolean) : [],
    notes: String(raw?.notes || '').trim(),
    lastSyncedAt: raw?.lastSyncedAt || null,
    syncSource: raw?.syncSource || null
  };
}

export function normalizeBrandMessage(msg = {}) {
  return {
    why: msg.why || '',
    coreMessage: msg.coreMessage || '',
    mission: msg.mission || '',
    vision: msg.vision || '',
    values: Array.isArray(msg.values) ? msg.values : [],
    voicePersonality: msg.voicePersonality || '',
    commonEnemy: msg.commonEnemy || '',
    pillars: Array.isArray(msg.pillars) ? msg.pillars : []
  };
}

function deepClone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function ensureDoraVelizMigration() {
  const oldColagenoDir = path.join(PROJECTS_DIR, 'Colágeno');
  const doraVelizDir = path.join(PROJECTS_DIR, 'Dora Véliz');
  const migratedMarker = path.join(oldColagenoDir, '.migrated_to_dora_veliz');

  if (!fs.existsSync(oldColagenoDir) || fs.existsSync(doraVelizDir) || fs.existsSync(migratedMarker)) {
    return;
  }

  const oldProjectJsonPath = path.join(oldColagenoDir, 'project.json');
  if (!fs.existsSync(oldProjectJsonPath)) return;

  try {
    const oldData = JSON.parse(fs.readFileSync(oldProjectJsonPath, 'utf-8'));
    const oldBrand = oldData.brandStrategy || {};

    const videoId = 'vid-colageno-grid-1pct';
    const prodId = 'prod-colageno-renova';
    const servId = 'serv-asesoria-rutina';
    const videoDir = path.join(doraVelizDir, 'videos', videoId);

    fs.mkdirSync(path.join(doraVelizDir, 'assets', 'brand'), { recursive: true });
    fs.mkdirSync(path.join(doraVelizDir, 'assets', 'products', prodId), { recursive: true });
    fs.mkdirSync(path.join(doraVelizDir, 'assets', 'services', servId), { recursive: true });
    fs.mkdirSync(path.join(doraVelizDir, 'referencias'), { recursive: true });
    fs.mkdirSync(videoDir, { recursive: true });

    // Copy all existing Colágeno production files into videos/vid-colageno-grid-1pct/
    const entries = fs.readdirSync(oldColagenoDir, { withFileTypes: true });
    for (const entry of entries) {
      if (entry.name === 'project.json') continue;
      const srcPath = path.join(oldColagenoDir, entry.name);
      const destPath = path.join(videoDir, entry.name);
      fs.cpSync(srcPath, destPath, { recursive: true });
    }

    const now = new Date().toISOString();
    const doraBrandMessage = normalizeBrandMessage({
      why: 'Creemos que las personas merecen soluciones transparentes, reales y basadas en evidencia para cuidar su salud y belleza desde adentro, sin perder tiempo ni dinero en parches superficiales ni promesas vacías.',
      coreMessage: 'El verdadero bienestar y la firmeza empiezan desde adentro con hábitos cotidianos simples y activos que tu cuerpo sí puede asimilar.',
      mission: 'Acercar fórmulas y rutinas de bienestar con respaldo real a través de educación clara, honesta y aplicable al día a día.',
      vision: 'Ser la referencia de confianza en cuidado integral Inside-Out, donde cada persona entienda qué usa, por qué funciona y cómo sostenerlo en su vida cotidiana.',
      values: ['Transparencia', 'Criterio basado en evidencia', 'Cercanía real', 'Constancia cotidiana', 'Cero promesas milagrosas'],
      voicePersonality: 'Cercana, clara, educativa y empática; explica conceptos técnicos con ejemplos cotidianos y sin lenguaje agresivo ni de televentas.',
      commonEnemy: 'Las soluciones cosméticas superficiales, las fórmulas de relleno sin biodisponibilidad y el marketing sensacionalista que promete milagros en días.',
      pillars: [
        'Educación simple con ejemplos cotidianos',
        'Absorción y mecanismo real antes que hype',
        'Constancia y rutina sostenible',
        'Cumplimiento transparente (cero promesas médicas milagrosas)'
      ]
    });

    const productItem = {
      id: prodId,
      name: oldBrand.productName || 'Colágeno RENÖVA+',
      description:
        oldBrand.productDescription ||
        'Colágeno hidrolizado potenciado con biopéptidos bioasimilables de máxima absorción (tipo 1 y 3) para regeneración de piel, articulaciones, uñas y cabello.',
      uniqueMechanism:
        'Biopéptidos de colágeno hidrolizado tipo 1 y 3 bioasimilables que actúan como señal celular para estimular la síntesis propia de colágeno desde adentro.',
      benefits: [
        'Firmeza e hidratación de la piel',
        'Cuidado de cabello y uñas',
        'Soporte articular cotidiano',
        'Fácil disolución en tu rutina diaria'
      ],
      targetPains: [
        'Piel menos firme, pérdida de elasticidad y arrugas prematuras',
        'Gasto en cremas superficiales sin cambio profundo',
        'Cabello fino y uñas quebradizas'
      ],
      rules: deepClone(oldBrand.rules || { include: [], avoid: [] }),
      assets: [],
      createdAt: oldData.createdAt || now,
      updatedAt: now
    };

    const serviceItem = {
      id: servId,
      name: 'Asesoría de Bienestar & Rutina Inside-Out',
      description:
        'Acompañamiento personalizado para ordenar hábitos diarios de nutrición celular, descanso y cuidado integral de la piel.',
      uniqueMechanism:
        'Diagnóstico sencillo de rutina actual + protocolo práctico de 3 pasos sin rutinas imposibles.',
      benefits: [
        'Plan adaptado a tu ritmo real',
        'Evita compras innecesarias de suplementos',
        'Seguimiento cercano y sostenible'
      ],
      targetPains: [
        'Confusión por consejos contradictorios en redes',
        'Abandono de rutinas por falta de claridad'
      ],
      rules: {
        include: ['Tono cercano y educativo', 'Enfoque práctico en hábitos sostenibles'],
        avoid: ['No dar diagnósticos médicos ni reemplazar consultas clínicas']
      },
      assets: [],
      createdAt: now,
      updatedAt: now
    };

    const oldScript = deepClone(oldData.script || {});
    if (fs.existsSync(path.join(videoDir, 'audio', 'locucion.mp3'))) {
      oldScript.audioUrl = `/media/${encodeURIComponent('Dora Véliz')}/videos/${encodeURIComponent(videoId)}/audio/locucion.mp3?t=${Date.now()}`;
    }

    const oldQaRender = deepClone(oldData.qaRender || {});
    const existingMp4 = fs.existsSync(path.join(videoDir, 'renders', 'Colageno_final.mp4'))
      ? 'Colageno_final.mp4'
      : fs.existsSync(path.join(videoDir, 'renders', `${videoId}_final.mp4`))
      ? `${videoId}_final.mp4`
      : null;
    if (existingMp4) {
      oldQaRender.finalVideoPath = `videos/${videoId}/renders/${existingMp4}`;
      oldQaRender.finalVideoUrl = `/media/${encodeURIComponent('Dora Véliz')}/videos/${encodeURIComponent(videoId)}/renders/${encodeURIComponent(existingMp4)}`;
    }

    const videoBrandStrategy = {
      productName: productItem.name,
      productDescription: productItem.description,
      uniqueMechanism: productItem.uniqueMechanism,
      brandMessage: deepClone(doraBrandMessage),
      niches: deepClone(oldBrand.niches || []),
      audiences: deepClone(oldBrand.audiences || []),
      rules: deepClone(oldBrand.rules || { include: [], avoid: [] }),
      chatThreads: deepClone(oldBrand.chatThreads || createEmptyChatThreads())
    };

    const migratedVideo = {
      id: videoId,
      title: 'Colágeno RENÖVA+ — Grid 1% (Desde los 25)',
      objective: 'conversion',
      targetType: 'product',
      targetId: prodId,
      narrativeStructureId: '3.3',
      createdAt: oldData.createdAt || now,
      updatedAt: oldData.updatedAt || now,
      currentStage: oldData.currentStage || 3,
      stageModels: oldData.stageModels || createDefaultStageModels(),
      brandStrategy: videoBrandStrategy,
      references: oldData.references || [],
      script: oldScript,
      format: oldData.format || { id: '2.1', name: 'Pantalla dividida' },
      visualStyle: oldData.visualStyle || {},
      assetsInventory: oldData.assetsInventory || {
        creativePrompt: '',
        autonomousFeatures: { realSfx: true, earshot: true, autoBackgrounds: true },
        uploadedAssets: [],
        selectedSfx: []
      },
      composition: oldData.composition || {
        engine: 'remotion',
        storyboardScenes: [],
        remotionCode: ''
      },
      qaRender: oldQaRender
    };

    const newProject = {
      id: 'Dora Véliz',
      name: 'Dora Véliz',
      schemaVersion: 2,
      createdAt: oldData.createdAt || now,
      updatedAt: now,
      brandCore: {
        brandName: 'Dora Véliz',
        brandDescription:
          'Marca personal y comercial enfocada en bienestar, salud integral y cuidado desde adentro (Inside-Out).',
        brandMessage: doraBrandMessage,
        niches: deepClone(oldBrand.niches || []),
        audiences: deepClone(oldBrand.audiences || []),
        rules: deepClone(oldBrand.rules || { include: [], avoid: [] }),
        assets: []
      },
      brandTemplates: [],
      catalog: {
        products: [productItem],
        services: [serviceItem]
      },
      videos: [migratedVideo],
      activeVideoId: videoId
    };

    fs.writeFileSync(path.join(doraVelizDir, 'project.json'), JSON.stringify(newProject, null, 2), 'utf-8');

    // Clean up legacy Colágeno directory safely (mark if Windows locks a file)
    try {
      fs.rmSync(oldColagenoDir, { recursive: true, force: true });
    } catch (rmErr) {
      console.warn('Could not delete old Colágeno folder cleanly, marking as migrated:', rmErr.message);
      fs.writeFileSync(migratedMarker, `Migrated to Dora Véliz at ${now}`, 'utf-8');
    }
  } catch (err) {
    console.error('Migration Colágeno -> Dora Véliz failed:', err);
  }
}

// Run migration at module load
ensureDoraVelizMigration();

export function buildBaseBrandStrategy(project, targetType = 'content', targetId = null) {
  const core = project.brandCore || {};
  const products = project.catalog?.products || [];
  const services = project.catalog?.services || [];

  let catalogItem = null;
  if (targetType === 'product' && targetId) {
    catalogItem = products.find((p) => p.id === targetId) || null;
  } else if (targetType === 'service' && targetId) {
    catalogItem = services.find((s) => s.id === targetId) || null;
  }

  const baseRules = deepClone(core.rules || { include: [], avoid: [] });
  if (catalogItem?.rules) {
    baseRules.include = Array.from(new Set([...(baseRules.include || []), ...(catalogItem.rules.include || [])]));
    baseRules.avoid = Array.from(new Set([...(baseRules.avoid || []), ...(catalogItem.rules.avoid || [])]));
  }

  return {
    productName: catalogItem?.name || core.brandName || project.name || '',
    productDescription: catalogItem?.description || core.brandDescription || '',
    uniqueMechanism: catalogItem?.uniqueMechanism || '',
    brandMessage: normalizeBrandMessage(core.brandMessage),
    contentRadar: normalizeContentRadar(core.contentRadar),
    niches: deepClone(core.niches || []),
    audiences: deepClone(core.audiences || []),
    rules: baseRules
  };
}

export function createDefaultBrandProjectJson(name) {
  const now = new Date().toISOString();
  const safeName = String(name || 'Nueva Marca').trim();
  const id = sanitizeProjectName(safeName);

  const brandCore = {
    brandName: safeName,
    brandDescription: '',
    brandMessage: normalizeBrandMessage({
      why: '',
      coreMessage: '',
      mission: '',
      vision: '',
      values: [],
      voicePersonality: '',
      commonEnemy: '',
      pillars: []
    }),
    contentRadar: normalizeContentRadar({}),
    niches: [
      { id: 'niche-1', name: 'Nicho Principal', selected: true }
    ],
    audiences: [
      {
        id: 'aud-1',
        name: 'Audiencia Ideal Principal',
        nicheId: 'niche-1',
        selected: true,
        pains: [
          { id: 'p-1', text: 'Frustración por probar alternativas sin ver cambios reales', selected: true }
        ]
      }
    ],
    rules: {
      include: [],
      avoid: []
    },
    defaultVoice: 'Roger',
    defaultVoiceId: '',
    assets: [],
    avatars: [],
    avatarMedia: []
  };

  return {
    id,
    name: safeName,
    schemaVersion: 2,
    createdAt: now,
    updatedAt: now,
    brandCore,
    brandTemplates: [],
    catalog: {
      products: [],
      services: []
    },
    videos: [],
    activeVideoId: null,
    autopilotQueue: [],
    discoveredTopics: []
  };
}

/**
 * Legacy-compatible helper: if a project JSON was created under schema v1, upgrade in-memory & disk cleanly.
 */
function ensureSchemaV2(data) {
  if (data.schemaVersion >= 2 && data.brandCore && data.catalog && Array.isArray(data.videos)) {
    data.brandCore.contentRadar = normalizeContentRadar(data.brandCore.contentRadar);
    if (!Array.isArray(data.brandCore.avatars)) {
      data.brandCore.avatars = createSeedAvatarsForBrand(data.brandCore.brandName || data.name || data.id);
    } else {
      data.brandCore.avatars = data.brandCore.avatars.map((a, idx) => normalizeAvatarProfile(a, idx));
    }
    if (!Array.isArray(data.brandCore.avatarMedia)) {
      data.brandCore.avatarMedia = [];
    } else {
      data.brandCore.avatarMedia = data.brandCore.avatarMedia.map((m) => normalizeAvatarMediaAsset(m));
    }
    if (!Array.isArray(data.autopilotQueue)) data.autopilotQueue = [];
    if (!Array.isArray(data.discoveredTopics)) data.discoveredTopics = [];
    data.videos = data.videos.map((v) => ({
      ...v,
      productionMode: ['avatar-only', 'motion-only', 'hybrid'].includes(v?.productionMode)
        ? v.productionMode
        : 'motion-only',
      aspectRatio: ['9:16', '4:5', '1:1', '16:9'].includes(v?.aspectRatio) ? v.aspectRatio : '9:16',
      avatarId: v?.avatarId || '',
      performance: normalizeVideoPerformance(v.performance)
    }));
    return data;
  }

  const now = new Date().toISOString();
  const oldBrand = data.brandStrategy || {};
  const videoId = `vid-${Date.now()}`;

  const brandCore = {
    brandName: data.name || data.id || 'Marca',
    brandDescription: oldBrand.productDescription || '',
    brandMessage: normalizeBrandMessage(oldBrand.brandMessage || {}),
    contentRadar: normalizeContentRadar(oldBrand.contentRadar || {}),
    niches: deepClone(oldBrand.niches || []),
    audiences: deepClone(oldBrand.audiences || []),
    rules: deepClone(oldBrand.rules || { include: [], avoid: [] }),
    assets: []
  };

  const firstVideo = {
    id: videoId,
    title: data.script?.title || `${data.name} — Video 1`,
    objective: 'awareness',
    targetType: 'content',
    targetId: null,
    narrativeStructureId: '3.3',
    createdAt: data.createdAt || now,
    updatedAt: data.updatedAt || now,
    currentStage: data.currentStage || 1,
    stageModels: data.stageModels || createDefaultStageModels(),
    brandStrategy: {
      productName: oldBrand.productName || data.name,
      productDescription: oldBrand.productDescription || '',
      uniqueMechanism: '',
      brandMessage: deepClone(brandCore.brandMessage),
      contentRadar: deepClone(brandCore.contentRadar),
      niches: deepClone(brandCore.niches),
      audiences: deepClone(brandCore.audiences),
      rules: deepClone(brandCore.rules),
      chatThreads: deepClone(oldBrand.chatThreads || createEmptyChatThreads())
    },
    references: data.references || [],
    script: data.script || { title: data.name, scenes: [] },
    format: data.format || { id: '2.1', name: 'Pantalla dividida' },
    visualStyle: data.visualStyle || {},
    assetsInventory: data.assetsInventory || {
      creativePrompt: '',
      autonomousFeatures: { realSfx: true, earshot: true, autoBackgrounds: true },
      uploadedAssets: [],
      selectedSfx: []
    },
    composition: data.composition || {
      engine: 'remotion',
      storyboardScenes: [],
      remotionCode: ''
    },
    qaRender: data.qaRender || {
      lintStatus: 'pending',
      lintOutput: '',
      earshotStatus: 'pending',
      earshotOutput: '',
      renderStatus: 'idle',
      renderProgress: 0,
      finalVideoPath: '',
      renderOutput: ''
    }
  };

  return {
    id: data.id || sanitizeProjectName(data.name),
    name: data.name || data.id,
    schemaVersion: 2,
    createdAt: data.createdAt || now,
    updatedAt: now,
    brandCore,
    brandTemplates: [],
    catalog: {
      products: [],
      services: []
    },
    videos: [firstVideo],
    activeVideoId: videoId,
    autopilotQueue: [],
    discoveredTopics: []
  };
}

/**
 * Hydrates root-level stage fields (`brandStrategy`, `script`, `format`, etc.) from the active video
 * so Stage 1..7 components work seamlessly while keeping Brand Core & Catalog intact.
 */
export function hydrateProjectForResponse(rawProject) {
  const project = ensureSchemaV2(rawProject);
  const videos = project.videos || [];
  const activeVideo =
    videos.find((v) => v.id === project.activeVideoId) ||
    videos[0] ||
    null;

  if (activeVideo && project.activeVideoId !== activeVideo.id) {
    project.activeVideoId = activeVideo.id;
  }

  const baseStrategy = buildBaseBrandStrategy(
    project,
    activeVideo?.targetType || 'content',
    activeVideo?.targetId || null
  );

  // Collect inherited assets from brandCore + target product/service
  const brandAssets = (project.brandCore?.assets || []).map((a) => ({
    ...a,
    scope: 'brand',
    scopeLabel: `Marca (${project.name})`
  }));

  let targetAssets = [];
  let activeCatalogItem = null;
  if (activeVideo?.targetType === 'product' && activeVideo?.targetId) {
    activeCatalogItem = (project.catalog?.products || []).find((p) => p.id === activeVideo.targetId) || null;
    targetAssets = (activeCatalogItem?.assets || []).map((a) => ({
      ...a,
      scope: 'product',
      scopeLabel: `Producto: ${activeCatalogItem?.name || ''}`
    }));
  } else if (activeVideo?.targetType === 'service' && activeVideo?.targetId) {
    activeCatalogItem = (project.catalog?.services || []).find((s) => s.id === activeVideo.targetId) || null;
    targetAssets = (activeCatalogItem?.assets || []).map((a) => ({
      ...a,
      scope: 'service',
      scopeLabel: `Servicio: ${activeCatalogItem?.name || ''}`
    }));
  }

  const fallbackBrandStrategy = {
    ...deepClone(baseStrategy),
    chatThreads: createEmptyChatThreads()
  };

  const activeVideoBrand = activeVideo?.brandStrategy
    ? {
        ...fallbackBrandStrategy,
        ...activeVideo.brandStrategy,
        brandMessage: normalizeBrandMessage(activeVideo.brandStrategy.brandMessage || fallbackBrandStrategy.brandMessage),
        contentRadar: normalizeContentRadar(activeVideo.brandStrategy.contentRadar || fallbackBrandStrategy.contentRadar),
        chatThreads: {
          ...createEmptyChatThreads(),
          ...(activeVideo.brandStrategy.chatThreads || {})
        }
      }
    : fallbackBrandStrategy;

  const activeAssetsInv = activeVideo?.assetsInventory || {
    creativePrompt: 'Estilo minimalista oscuro, tecnología de punta, clics mecánicos secos y whooshes limpios',
    autonomousFeatures: { realSfx: true, earshot: true, autoBackgrounds: true },
    uploadedAssets: [],
    selectedSfx: []
  };

  const hydratedDraft = {
    ...project,
    autopilotQueue: Array.isArray(project.autopilotQueue) ? project.autopilotQueue : [],
    discoveredTopics: Array.isArray(project.discoveredTopics) ? project.discoveredTopics : [],
    currentStage: activeVideo?.currentStage || 1,
    productionMode: activeVideo?.productionMode || 'motion-only',
    aspectRatio: activeVideo?.aspectRatio || '9:16',
    avatarId: activeVideo?.avatarId || '',
    stageModels: activeVideo?.stageModels || createDefaultStageModels(),
    brandStrategy: activeVideoBrand,
    baseBrandStrategy: baseStrategy,
    activeCatalogItem,
    activeVideo,
    references: activeVideo?.references || [],
    script: activeVideo?.script || {
      title: activeVideo?.title || project.name,
      angle: '',
      promise: '',
      hookWarning: false,
      wordsPerSecond: 2.5,
      totalDuration: 20,
      voice: project.brandCore?.defaultVoice || 'Roger',
      audioUrl: '',
      scenes: []
    },
    format: activeVideo?.format || { id: '2.1', name: 'Pantalla dividida' },
    visualStyle: activeVideo?.visualStyle || {},
    assetsInventory: {
      ...activeAssetsInv,
      inheritedAssets: [...brandAssets, ...targetAssets]
    },
    composition: activeVideo?.composition || {
      engine: 'remotion',
      storyboardScenes: [],
      remotionCode: '',
      compositionChatMessages: []
    },
    qaRender: activeVideo?.qaRender || {
      lintStatus: 'pending',
      lintOutput: '',
      earshotStatus: 'pending',
      earshotOutput: '',
      renderStatus: 'idle',
      renderProgress: 0,
      finalVideoPath: '',
      finalVideoUrl: '',
      renderOutput: ''
    },
    sourceMeta: activeVideo?.sourceMeta ? deepClone(activeVideo.sourceMeta) : null,
    performance: normalizeVideoPerformance(activeVideo?.performance)
  };

  const hasApprovedVoiceOrCompositionStage =
    Boolean(hydratedDraft.script?.audioUrl) || Number(hydratedDraft.currentStage || 1) >= 6;

  const arDims = resolveAspectRatioDimensions(hydratedDraft.aspectRatio);
  const remotionScenes = buildRemotionCompositionState(hydratedDraft);
  hydratedDraft.composition = {
    ...hydratedDraft.composition,
    engine: 'remotion',
    fps: hydratedDraft.composition?.fps || 30,
    aspectRatio: arDims.aspectRatio,
    width: arDims.width,
    height: arDims.height,
    compositionChatMessages: Array.isArray(hydratedDraft.composition?.compositionChatMessages)
      ? hydratedDraft.composition.compositionChatMessages
      : [],
    storyboardScenes: remotionScenes
  };
  if (!hydratedDraft.composition.remotionCode && hasApprovedVoiceOrCompositionStage) {
    hydratedDraft.composition.remotionCode = generateRemotionProjectCode(hydratedDraft);
  }

  return hydratedDraft;
}

export function listProjects() {
  const projects = [];

  if (fs.existsSync(PROJECTS_DIR)) {
    const entries = fs.readdirSync(PROJECTS_DIR, { withFileTypes: true });
    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      if (fs.existsSync(path.join(PROJECTS_DIR, entry.name, '.migrated_to_dora_veliz'))) continue;

      const projFile = path.join(PROJECTS_DIR, entry.name, 'project.json');
      if (fs.existsSync(projFile)) {
        try {
          const data = JSON.parse(fs.readFileSync(projFile, 'utf-8'));
          projects.push(hydrateProjectForResponse(data));
        } catch {}
      }
    }
  }

  // Sort Dora Véliz first, then most recently updated
  projects.sort((a, b) => {
    if (a.id === 'Dora Véliz') return -1;
    if (b.id === 'Dora Véliz') return 1;
    return new Date(b.updatedAt || 0) - new Date(a.updatedAt || 0);
  });

  return projects;
}

export function initProject(name) {
  const id = sanitizeProjectName(name);
  const projectDir = path.join(PROJECTS_DIR, id);

  const subdirs = [
    'referencias',
    path.join('assets', 'brand'),
    path.join('assets', 'products'),
    path.join('assets', 'services'),
    'videos'
  ];
  for (const dir of subdirs) {
    fs.mkdirSync(path.join(projectDir, dir), { recursive: true });
  }

  const projectJsonPath = path.join(projectDir, 'project.json');
  let data;
  if (fs.existsSync(projectJsonPath)) {
    try {
      data = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
    } catch {
      data = createDefaultBrandProjectJson(name);
    }
  } else {
    data = createDefaultBrandProjectJson(name);
  }

  data.updatedAt = new Date().toISOString();
  fs.writeFileSync(projectJsonPath, JSON.stringify(data, null, 2), 'utf-8');
  return hydrateProjectForResponse(data);
}

export function getProject(projectId) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');

  if (!fs.existsSync(projectJsonPath)) {
    if (fs.existsSync(projectDir)) {
      return initProject(projectId);
    }
    throw new Error(`Project not found: ${projectId}`);
  }

  const raw = JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8'));
  const v2 = ensureSchemaV2(raw);
  const hydrated = hydrateProjectForResponse(v2);

  // Persist Remotion composition upgrade onto active video only once voice exists or Stage >= 6
  const activeVidIdx = v2.videos.findIndex((v) => v.id === v2.activeVideoId);
  const readyForRemotionCode =
    Boolean(hydrated.script?.audioUrl) || Number(hydrated.currentStage || 1) >= 6;
  const needsRemotionUpgrade =
    activeVidIdx >= 0 &&
    (v2.videos[activeVidIdx].composition?.engine !== 'remotion' ||
      (readyForRemotionCode && !v2.videos[activeVidIdx].composition?.remotionCode));

  if (raw.schemaVersion !== v2.schemaVersion || needsRemotionUpgrade) {
    if (activeVidIdx >= 0) {
      v2.videos[activeVidIdx].composition = hydrated.composition;
    }
    fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  }
  return hydrated;
}

function writeGuionMarkdownForVideo(videoDir, videoObj) {
  if (!videoObj?.script || !Array.isArray(videoObj.script.scenes)) return;
  const guionDir = path.join(videoDir, 'guion');
  fs.mkdirSync(guionDir, { recursive: true });
  const guionMdPath = path.join(guionDir, 'guion.md');
  const guionContent = `# Guión Viral: ${videoObj.title || 'Video'}
**Objetivo:** ${videoObj.objective || 'awareness'}
**Voz:** ${videoObj.script.voice || 'Roger'}
**Duración Total:** ${videoObj.script.totalDuration || 20}s
**Palabras por segundo:** ${videoObj.script.wordsPerSecond || 2.5} wps

---

${videoObj.script.scenes
  .map(
    (s) => `### ${s.name || 'Escena'} (${s.timeRange || ''})
- **Visual:** ${s.visual || ''}
- **Locución:** "${s.voiceover || ''}"
- **SFX:** ${s.sfx || ''}
`
  )
  .join('\n')}
`;
  fs.writeFileSync(guionMdPath, guionContent, 'utf-8');
}

export function saveProject(projectId, incomingData) {
  const projectDir = getProjectFolderPath(projectId);
  if (!fs.existsSync(projectDir)) {
    fs.mkdirSync(projectDir, { recursive: true });
  }

  const projectJsonPath = path.join(projectDir, 'project.json');
  const existingRaw = fs.existsSync(projectJsonPath)
    ? ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')))
    : createDefaultBrandProjectJson(incomingData.name || projectId);

  const now = new Date().toISOString();
  const nextVideos = Array.isArray(incomingData.videos)
    ? deepClone(incomingData.videos)
    : deepClone(existingRaw.videos || []);

  const activeVidId = incomingData.activeVideoId || existingRaw.activeVideoId || nextVideos[0]?.id || null;
  const activeVidIdx = activeVidId ? nextVideos.findIndex((v) => v.id === activeVidId) : -1;

  if (activeVidIdx >= 0) {
    const prevVid = nextVideos[activeVidIdx];
    // Strip transient computed inheritedAssets before persisting
    const incomingAssetsInv = incomingData.assetsInventory
      ? {
          creativePrompt: incomingData.assetsInventory.creativePrompt ?? prevVid.assetsInventory?.creativePrompt ?? '',
          autonomousFeatures:
            incomingData.assetsInventory.autonomousFeatures ??
            prevVid.assetsInventory?.autonomousFeatures ?? { realSfx: true, earshot: true, autoBackgrounds: true },
          uploadedAssets: incomingData.assetsInventory.uploadedAssets ?? prevVid.assetsInventory?.uploadedAssets ?? [],
          selectedSfx: incomingData.assetsInventory.selectedSfx ?? prevVid.assetsInventory?.selectedSfx ?? []
        }
      : prevVid.assetsInventory;

    nextVideos[activeVidIdx] = {
      ...prevVid,
      updatedAt: now,
      currentStage: incomingData.currentStage ?? prevVid.currentStage ?? 1,
      productionMode: incomingData.productionMode ?? prevVid.productionMode ?? 'motion-only',
      aspectRatio: incomingData.aspectRatio ?? prevVid.aspectRatio ?? '9:16',
      avatarId: incomingData.avatarId ?? prevVid.avatarId ?? '',
      stageModels: incomingData.stageModels ?? prevVid.stageModels ?? createDefaultStageModels(),
      brandStrategy: incomingData.brandStrategy ? deepClone(incomingData.brandStrategy) : prevVid.brandStrategy,
      references: incomingData.references ?? prevVid.references ?? [],
      script: incomingData.script ? deepClone(incomingData.script) : prevVid.script,
      format: incomingData.format ? deepClone(incomingData.format) : prevVid.format,
      visualStyle: incomingData.visualStyle ? deepClone(incomingData.visualStyle) : prevVid.visualStyle,
      assetsInventory: incomingAssetsInv,
      composition: incomingData.composition ? deepClone(incomingData.composition) : prevVid.composition,
      qaRender: incomingData.qaRender ? deepClone(incomingData.qaRender) : prevVid.qaRender,
      sourceMeta: incomingData.sourceMeta !== undefined ? incomingData.sourceMeta : (prevVid.sourceMeta || null),
      performance: incomingData.performance
        ? normalizeVideoPerformance(incomingData.performance)
        : normalizeVideoPerformance(prevVid.performance)
    };

    const videoDir = path.join(projectDir, 'videos', sanitizeProjectName(activeVidId));
    writeGuionMarkdownForVideo(videoDir, nextVideos[activeVidIdx]);
  }

  const persisted = {
    id: existingRaw.id || projectId,
    name: incomingData.name || existingRaw.name || projectId,
    schemaVersion: 2,
    createdAt: existingRaw.createdAt || now,
    updatedAt: now,
    brandCore: incomingData.brandCore ? deepClone(incomingData.brandCore) : existingRaw.brandCore,
    brandTemplates: Array.isArray(incomingData.brandTemplates)
      ? deepClone(incomingData.brandTemplates)
      : existingRaw.brandTemplates || [],
    catalog: incomingData.catalog ? deepClone(incomingData.catalog) : existingRaw.catalog,
    videos: nextVideos,
    activeVideoId: activeVidId,
    autopilotQueue: Array.isArray(incomingData.autopilotQueue)
      ? deepClone(incomingData.autopilotQueue)
      : Array.isArray(existingRaw.autopilotQueue)
      ? existingRaw.autopilotQueue
      : [],
    discoveredTopics: Array.isArray(incomingData.discoveredTopics)
      ? deepClone(incomingData.discoveredTopics)
      : Array.isArray(existingRaw.discoveredTopics)
      ? existingRaw.discoveredTopics
      : []
  };

  fs.writeFileSync(projectJsonPath, JSON.stringify(persisted, null, 2), 'utf-8');
  return hydrateProjectForResponse(persisted);
}

export function createVideoForProject(
  projectId,
  {
    title,
    objective = 'awareness',
    targetType = 'content',
    targetId = null,
    narrativeStructureId = null,
    formatId = null,
    templateId = null,
    targetDuration = null,
    sourceMeta = null,
    productionMode = 'motion-only',
    aspectRatio = '9:16',
    avatarId = ''
  }
) {
  const project = getProject(projectId);
  const bp = getObjectiveBlueprint(objective);
  const structId = narrativeStructureId || bp.defaultStructureId;
  const chosenFormatId = formatId || bp.defaultFormatId;

  const formats = getViralFormats();
  const chosenFormat = formats.find((f) => f.id === chosenFormatId) || formats[0] || {
    id: '2.1',
    title: 'Pantalla dividida',
    summary: '',
    whyItWorks: '',
    category: 'Retención Visual'
  };

  let baseStrategy = buildBaseBrandStrategy(project, targetType, targetId);
  if (templateId) {
    const tpl = (project.brandTemplates || []).find((t) => t.id === templateId);
    if (tpl?.brandStrategy) {
      baseStrategy = {
        ...baseStrategy,
        ...deepClone(tpl.brandStrategy),
        brandMessage: normalizeBrandMessage(tpl.brandStrategy.brandMessage)
      };
    }
  }

  const products = project.catalog?.products || [];
  const services = project.catalog?.services || [];
  const targetObj =
    targetType === 'product'
      ? products.find((p) => p.id === targetId)
      : targetType === 'service'
      ? services.find((s) => s.id === targetId)
      : null;

  const subjectName = targetObj?.name || baseStrategy.productName || project.name;
  const activeNiche = (baseStrategy.niches || []).find((n) => n.selected) || baseStrategy.niches?.[0];
  const activeAudiences = (baseStrategy.audiences || []).filter(
    (a) => (!activeNiche?.id || a.nicheId === activeNiche.id) && a.selected
  );
  const mainPain =
    targetObj?.targetPains?.[0] ||
    activeAudiences.flatMap((a) => (a.pains || []).filter((p) => p.selected).map((p) => p.text))[0] ||
    '';

  const explicitTarget =
    targetDuration !== null &&
    targetDuration !== undefined &&
    targetDuration !== '' &&
    String(targetDuration).toLowerCase() !== 'auto' &&
    Number(targetDuration) > 0
      ? Number(targetDuration)
      : baseStrategy.contentRadar?.targetDurationMode === 'fixed'
      ? baseStrategy.contentRadar?.targetDurationSeconds
      : null;

  const durationInfo = recommendDurationForVideo({
    objective: bp.id,
    formatId: chosenFormatId,
    sourceType: sourceMeta?.sourceType || '',
    sourceSummary: sourceMeta?.sourceSummary || '',
    preferredDuration: explicitTarget
  });

  const scenes = buildDefaultScenesForBlueprint({
    objective,
    narrativeStructureId: structId,
    formatId: chosenFormatId,
    subjectName,
    uniqueMechanism: targetObj?.uniqueMechanism || baseStrategy.uniqueMechanism,
    mainPain,
    commonEnemy: baseStrategy.brandMessage?.commonEnemy,
    coreMessage: baseStrategy.brandMessage?.coreMessage,
    targetDuration: durationInfo.targetDurationSeconds
  });

  const totalDuration = scenes.reduce((sum, s) => sum + (Number(s.durationSeconds) || 4), 0);
  const totalWords = scenes.reduce(
    (sum, s) => sum + (s.voiceover || '').trim().split(/\s+/).filter(Boolean).length,
    0
  );

  const now = new Date().toISOString();
  const vidId = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const cleanTitle = (title || '').trim() || `${subjectName} — ${bp.name}`;

  const structures = getNarrativeStructures();
  const chosenStruct = structures.find((s) => s.id === structId);
  const arDims = resolveAspectRatioDimensions(aspectRatio);
  const resolvedProdMode = ['avatar-only', 'motion-only', 'hybrid'].includes(productionMode)
    ? productionMode
    : 'motion-only';
  const chosenAvatar = (project.brandCore?.avatars || []).find((a) => a.id === avatarId) || null;
  const resolvedVoice = chosenAvatar?.defaultVoice || project.brandCore?.defaultVoice || 'Roger';

  const newVideo = {
    id: vidId,
    title: cleanTitle,
    objective: bp.id,
    targetType,
    targetId: targetObj?.id || null,
    narrativeStructureId: structId,
    appliedBrandTemplateId: templateId || null,
    productionMode: resolvedProdMode,
    aspectRatio: arDims.aspectRatio,
    avatarId: chosenAvatar?.id || avatarId || '',
    createdAt: now,
    updatedAt: now,
    currentStage: 1,
    stageModels: createDefaultStageModels(),
    brandStrategy: {
      ...deepClone(baseStrategy),
      chatThreads: createEmptyChatThreads()
    },
    references: [],
    script: {
      title: cleanTitle,
      narrativeStructureId: structId,
      narrativeStructureName: chosenStruct?.title || structId,
      angle: `${bp.name}: ${subjectName} — ${baseStrategy.brandMessage?.coreMessage || 'Ángulo de alto impacto'}`,
      promise: bp.description,
      hookWarning: false,
      wordsPerSecond: totalDuration > 0 ? Number((totalWords / totalDuration).toFixed(2)) : 2.5,
      totalDuration,
      voice: resolvedVoice,
      audioUrl: '',
      scenes,
      durationPinned: false,
      sectionAlternatives: {},
      chatMessages: [],
      angleChatMessages: []
    },
    format: {
      id: chosenFormat.id,
      name: chosenFormat.title,
      description: chosenFormat.summary,
      whyItWorks: chosenFormat.whyItWorks,
      category: chosenFormat.category
    },
    visualStyle: {
      selectedPromptId: 'twoclipping-402193',
      category: bp.recommendedTemplateCategories?.[0] || 'motion',
      prompt: 'Motion UI limpio y determinista sincronizado con GSAP.',
      palette: ['#000000', '#0A84FF', '#18181C', '#FFFFFF'],
      typography: 'Inter + JetBrains Mono',
      motionStyle: 'Deterministic GSAP Spring Physics'
    },
    assetsInventory: {
      creativePrompt: `${bp.toneGuidance} — ${bp.ctaGuidance}`,
      autonomousFeatures: { realSfx: true, earshot: true, autoBackgrounds: true },
      uploadedAssets: [],
      selectedSfx: []
    },
    composition: {
      engine: 'remotion',
      fps: 30,
      aspectRatio: arDims.aspectRatio,
      width: arDims.width,
      height: arDims.height,
      storyboardScenes: scenes.map((s, sIdx) => {
        const defaultMode =
          resolvedProdMode === 'avatar-only'
            ? 'avatar-full'
            : resolvedProdMode === 'hybrid'
            ? sIdx === 0 || sIdx === scenes.length - 1
              ? 'avatar-full'
              : sIdx === 1
              ? 'split-screen'
              : 'avatar-center-surround'
            : 'motion-full';
        return {
          id: s.id,
          label: s.name,
          duration: s.durationSeconds,
          text: s.voiceover,
          asset: '',
          thumbnail: '',
          notes: s.visual,
          sfx: s.sfx || 'uisfx/zen/snap.mp3',
          sceneTemplateSlug: 'twoclipping-402193',
          ...(resolvedProdMode === 'avatar-only' ? { elements: [], elementsExplicitEmpty: true } : {}),
          hybridConfig: {
            mode: defaultMode,
            avatarId: chosenAvatar?.id || avatarId || ''
          }
        };
      }),
      remotionCode: ''
    },
    qaRender: {
      lintStatus: 'pending',
      lintOutput: '',
      earshotStatus: 'pending',
      earshotOutput: '',
      renderStatus: 'idle',
      renderProgress: 0,
      finalVideoPath: '',
      finalVideoUrl: '',
      renderOutput: ''
    },
    sourceMeta: sourceMeta ? deepClone(sourceMeta) : null,
    performance: normalizeVideoPerformance({})
  };

  const projectDir = getProjectFolderPath(projectId);
  const videoDir = path.join(projectDir, 'videos', vidId);
  for (const sub of ['referencias', 'assets', 'audio', 'guion', 'renders']) {
    fs.mkdirSync(path.join(videoDir, sub), { recursive: true });
  }
  writeGuionMarkdownForVideo(videoDir, newVideo);

  const projectJsonPath = path.join(projectDir, 'project.json');
  const raw = JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8'));
  const v2 = ensureSchemaV2(raw);
  v2.videos.unshift(newVideo);
  v2.activeVideoId = vidId;
  v2.updatedAt = now;

  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  return hydrateProjectForResponse(v2);
}

export function selectVideoForProject(projectId, videoId) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(projectJsonPath)) {
    throw new Error(`Project not found: ${projectId}`);
  }
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  const exists = v2.videos.some((v) => v.id === videoId);
  if (!exists) {
    throw new Error(`Video not found: ${videoId}`);
  }
  v2.activeVideoId = videoId;
  v2.updatedAt = new Date().toISOString();
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  return hydrateProjectForResponse(v2);
}

export function deleteVideoFromProject(projectId, videoId) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(projectJsonPath)) {
    throw new Error(`Project not found: ${projectId}`);
  }
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  v2.videos = v2.videos.filter((v) => v.id !== videoId);
  if (v2.activeVideoId === videoId) {
    v2.activeVideoId = v2.videos[0]?.id || null;
  }
  v2.updatedAt = new Date().toISOString();
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');

  const videoDir = path.join(projectDir, 'videos', sanitizeProjectName(videoId));
  if (fs.existsSync(videoDir)) {
    try {
      fs.rmSync(videoDir, { recursive: true, force: true });
    } catch {}
  }

  return hydrateProjectForResponse(v2);
}

export function suggestPerformanceRating(perf = {}, allVideos = [], excludeVideoId = null) {
  const views = Number(perf?.views) || 0;
  const likes = Number(perf?.likes) || 0;
  const saves = Number(perf?.saves) || 0;
  const shares = Number(perf?.shares) || 0;
  const retention = Number(perf?.retentionPct) || 0;
  if (views <= 0 && likes <= 0 && saves <= 0) return 'unrated';

  const peers = (allVideos || []).filter(
    (v) => v.id !== excludeVideoId && (Number(v.performance?.views) || 0) > 0
  );
  if (peers.length > 0 && views > 0) {
    const avgViews = peers.reduce((s, v) => s + (Number(v.performance?.views) || 0), 0) / peers.length;
    const engagementRate = (likes + saves * 2 + shares * 2) / views;
    if (views >= avgViews * 1.25 || engagementRate >= 0.08 || retention >= 65) return 'winner';
    if (views < avgViews * 0.55 && engagementRate < 0.03) return 'low';
    return 'solid';
  }

  // Fallback baseline for accounts starting from 0
  const engagementRate = views > 0 ? (likes + saves * 2 + shares * 2) / views : 0;
  if (views >= 5000 || engagementRate >= 0.07 || retention >= 60 || saves >= 50) return 'winner';
  if (views > 0 && views < 400 && engagementRate < 0.025) return 'low';
  return 'solid';
}

export function updateVideoPerformance(projectId, videoId, perfPatch = {}) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(projectJsonPath)) {
    throw new Error(`Project not found: ${projectId}`);
  }
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  const vidIdx = (v2.videos || []).findIndex((v) => v.id === videoId);
  if (vidIdx < 0) {
    throw new Error(`Video not found: ${videoId}`);
  }

  const prevPerf = normalizeVideoPerformance(v2.videos[vidIdx].performance);
  const nextRaw = {
    ...prevPerf,
    ...perfPatch,
    lastSyncedAt: new Date().toISOString()
  };
  const normalized = normalizeVideoPerformance(nextRaw);

  if (
    (!perfPatch.rating || perfPatch.rating === 'auto') &&
    (normalized.views > 0 || normalized.likes > 0 || normalized.saves > 0)
  ) {
    normalized.rating = suggestPerformanceRating(normalized, v2.videos, videoId);
  }

  v2.videos[vidIdx] = {
    ...v2.videos[vidIdx],
    performance: normalized,
    updatedAt: new Date().toISOString()
  };
  v2.updatedAt = new Date().toISOString();

  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  syncVideoSocialOutcomeToEpisodes(v2.id || projectId, v2.videos[vidIdx]);
  return hydrateProjectForResponse(v2);
}

/**
 * Capa 1 + Capa 2: Guarda o modifica la calificación (1-5★) y nota visual de una escena.
 * Actualizar las estrellas en la misma escena reemplaza el episodio previo sin duplicar votos.
 */
export function rateCompositionScene(projectId, sceneId, { stars = null, note = undefined, fixApplied = '' } = {}) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(projectJsonPath)) {
    throw new Error(`Project not found: ${projectId}`);
  }

  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  const activeVidIdx = v2.videos.findIndex((v) => v.id === v2.activeVideoId);
  if (activeVidIdx < 0) {
    throw new Error('No hay un video activo para calificar.');
  }

  const hydrated = hydrateProjectForResponse(v2);
  const scenes = buildRemotionCompositionState(hydrated);
  const targetIdx = scenes.findIndex((sc) => sc.id === sceneId);
  if (targetIdx < 0) {
    throw new Error(`Escena no encontrada: ${sceneId}`);
  }

  const parsedStars = stars === null || stars === undefined ? null : Math.max(1, Math.min(5, Math.round(Number(stars))));
  const now = new Date().toISOString();

  const updatedScenes = scenes.map((sc, idx) =>
    idx === targetIdx
      ? {
          ...sc,
          visualRating: parsedStars !== null ? parsedStars : sc.visualRating ?? null,
          visualRatingNote: note !== undefined ? String(note) : sc.visualRatingNote || '',
          ratedAt: now
        }
      : sc
  );

  const ratedScene = updatedScenes[targetIdx];
  v2.videos[activeVidIdx] = {
    ...v2.videos[activeVidIdx],
    composition: {
      ...(v2.videos[activeVidIdx].composition || {}),
      engine: 'remotion',
      fps: hydrated.composition?.fps || 30,
      width: hydrated.composition?.width || 1080,
      height: hydrated.composition?.height || 1920,
      storyboardScenes: updatedScenes
    },
    updatedAt: now
  };
  v2.updatedAt = now;
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');

  const elementIds = (Array.isArray(ratedScene.elements) ? ratedScene.elements : [])
    .filter((el) => el.enabled !== false)
    .map((el) => el.elementId || el.baseElementId)
    .filter(Boolean);

  const { episode, memory } = upsertSceneVisualEpisode({
    brandId: v2.id || projectId,
    videoId: v2.videos[activeVidIdx].id,
    videoTitle: v2.videos[activeVidIdx].title || '',
    sceneId: ratedScene.id,
    sceneLabel: ratedScene.label,
    role: ratedScene.role || 'development',
    sceneTemplateSlug: ratedScene.sceneTemplateSlug || 'custom-data-grid-renova',
    layoutVariant: ratedScene.layoutVariant || '',
    elementIds,
    stars: ratedScene.visualRating,
    note: ratedScene.visualRatingNote,
    fixApplied
  });

  return {
    project: hydrateProjectForResponse(v2),
    scene: ratedScene,
    episode,
    learningMemory: memory
  };
}

export function appendCompositionChatMessages(projectId, messagesToAdd = []) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(projectJsonPath)) {
    throw new Error(`Project not found: ${projectId}`);
  }
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  const activeVidIdx = v2.videos.findIndex((v) => v.id === v2.activeVideoId);
  if (activeVidIdx < 0) return hydrateProjectForResponse(v2);

  const prevChat = Array.isArray(v2.videos[activeVidIdx].composition?.compositionChatMessages)
    ? v2.videos[activeVidIdx].composition.compositionChatMessages
    : [];
  const nextChat = [...prevChat, ...messagesToAdd].slice(-40);

  v2.videos[activeVidIdx] = {
    ...v2.videos[activeVidIdx],
    composition: {
      ...(v2.videos[activeVidIdx].composition || {}),
      compositionChatMessages: nextChat
    },
    updatedAt: new Date().toISOString()
  };
  v2.updatedAt = new Date().toISOString();
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  return hydrateProjectForResponse(v2);
}

export function saveBrandTemplateFromVideo(projectId, { name, brandStrategy }) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  const now = new Date().toISOString();

  const cleanStrategy = {
    productName: brandStrategy.productName || '',
    productDescription: brandStrategy.productDescription || '',
    uniqueMechanism: brandStrategy.uniqueMechanism || '',
    brandMessage: normalizeBrandMessage(brandStrategy.brandMessage),
    contentRadar: normalizeContentRadar(brandStrategy.contentRadar),
    niches: deepClone(brandStrategy.niches || []),
    audiences: deepClone(brandStrategy.audiences || []),
    rules: deepClone(brandStrategy.rules || { include: [], avoid: [] })
  };

  const template = {
    id: `tpl-${Date.now()}`,
    name: (name || '').trim() || `Plantilla ${v2.brandTemplates.length + 1}`,
    createdAt: now,
    brandStrategy: cleanStrategy
  };

  v2.brandTemplates = [template, ...(v2.brandTemplates || [])];
  v2.updatedAt = now;
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');

  return {
    template,
    project: hydrateProjectForResponse(v2)
  };
}

export function replaceBrandBaseFromVideo(projectId, { brandStrategy, targetType = 'content', targetId = null }) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  const now = new Date().toISOString();

  v2.brandCore = {
    ...(v2.brandCore || {}),
    brandName: targetType === 'content' ? brandStrategy.productName || v2.brandCore?.brandName || v2.name : v2.brandCore?.brandName || v2.name,
    brandDescription: targetType === 'content' ? brandStrategy.productDescription ?? v2.brandCore?.brandDescription ?? '' : v2.brandCore?.brandDescription || '',
    brandMessage: normalizeBrandMessage(brandStrategy.brandMessage),
    contentRadar: normalizeContentRadar(brandStrategy.contentRadar || v2.brandCore?.contentRadar),
    niches: deepClone(brandStrategy.niches || []),
    audiences: deepClone(brandStrategy.audiences || []),
    rules: deepClone(brandStrategy.rules || { include: [], avoid: [] })
  };

  if ((targetType === 'product' || targetType === 'service') && targetId) {
    const listKey = targetType === 'product' ? 'products' : 'services';
    const list = v2.catalog?.[listKey] || [];
    const idx = list.findIndex((item) => item.id === targetId);
    if (idx >= 0) {
      list[idx] = {
        ...list[idx],
        name: brandStrategy.productName || list[idx].name,
        description: brandStrategy.productDescription ?? list[idx].description,
        uniqueMechanism: brandStrategy.uniqueMechanism ?? list[idx].uniqueMechanism,
        rules: deepClone(brandStrategy.rules || list[idx].rules || { include: [], avoid: [] }),
        updatedAt: now
      };
    }
  }

  v2.updatedAt = now;
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  return hydrateProjectForResponse(v2);
}

export function updateBrandCore(projectId, brandCoreUpdates) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  const now = new Date().toISOString();

  v2.brandCore = {
    ...(v2.brandCore || {}),
    ...brandCoreUpdates,
    brandMessage: normalizeBrandMessage(brandCoreUpdates.brandMessage || v2.brandCore?.brandMessage),
    contentRadar: normalizeContentRadar(brandCoreUpdates.contentRadar || v2.brandCore?.contentRadar)
  };
  if (brandCoreUpdates.brandName) {
    v2.name = brandCoreUpdates.brandName;
  }
  v2.updatedAt = now;
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  return hydrateProjectForResponse(v2);
}

export function upsertCatalogItem(projectId, type, itemData) {
  const listKey = type === 'services' || type === 'service' ? 'services' : 'products';
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  const now = new Date().toISOString();

  v2.catalog = v2.catalog || { products: [], services: [] };
  v2.catalog[listKey] = v2.catalog[listKey] || [];

  const prefix = listKey === 'services' ? 'serv' : 'prod';
  const itemId = itemData.id || `${prefix}-${Date.now()}`;
  const existingIdx = v2.catalog[listKey].findIndex((i) => i.id === itemId);

  const normalizedItem = {
    id: itemId,
    name: (itemData.name || '').trim() || (listKey === 'services' ? 'Nuevo Servicio' : 'Nuevo Producto'),
    description: itemData.description || '',
    uniqueMechanism: itemData.uniqueMechanism || '',
    benefits: Array.isArray(itemData.benefits) ? itemData.benefits : [],
    targetPains: Array.isArray(itemData.targetPains) ? itemData.targetPains : [],
    rules: itemData.rules || { include: [], avoid: [] },
    assets: Array.isArray(itemData.assets) ? itemData.assets : existingIdx >= 0 ? v2.catalog[listKey][existingIdx].assets || [] : [],
    createdAt: existingIdx >= 0 ? v2.catalog[listKey][existingIdx].createdAt : now,
    updatedAt: now
  };

  if (existingIdx >= 0) {
    v2.catalog[listKey][existingIdx] = normalizedItem;
  } else {
    v2.catalog[listKey].push(normalizedItem);
  }

  fs.mkdirSync(path.join(projectDir, 'assets', listKey, sanitizeProjectName(itemId)), { recursive: true });
  v2.updatedAt = now;
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');

  return {
    item: normalizedItem,
    project: hydrateProjectForResponse(v2)
  };
}

export function deleteCatalogItem(projectId, type, itemId) {
  const listKey = type === 'services' || type === 'service' ? 'services' : 'products';
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  v2.catalog = v2.catalog || { products: [], services: [] };
  v2.catalog[listKey] = (v2.catalog[listKey] || []).filter((i) => i.id !== itemId);
  v2.updatedAt = new Date().toISOString();
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  return hydrateProjectForResponse(v2);
}

export function attachUploadedAssetToScope(projectId, { scope = 'video', targetId = null, assetData, extra = {} }) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  const now = new Date().toISOString();

  if (scope === 'brand') {
    v2.brandCore = v2.brandCore || {};
    v2.brandCore.assets = [...(v2.brandCore.assets || []), assetData];
  } else if (scope === 'avatar') {
    v2.brandCore = v2.brandCore || {};
    const mediaEntry = normalizeAvatarMediaAsset({
      ...assetData,
      avatarId: extra.avatarId || targetId || '',
      variantId: extra.variantId || '',
      productId: extra.productId || '',
      sceneType: extra.sceneType || 'B-Roll Cotidiano',
      shotType: extra.shotType || 'b-roll',
      aspectRatio: extra.aspectRatio || '9:16',
      isCutoutReady: Boolean(extra.isCutoutReady),
      reusableInBrand: extra.reusableInBrand !== false
    });
    v2.brandCore.avatarMedia = [mediaEntry, ...(v2.brandCore.avatarMedia || [])];
  } else if ((scope === 'product' || scope === 'service') && targetId) {
    const listKey = scope === 'product' ? 'products' : 'services';
    const list = v2.catalog?.[listKey] || [];
    const idx = list.findIndex((i) => i.id === targetId);
    if (idx >= 0) {
      list[idx].assets = [...(list[idx].assets || []), assetData];
      list[idx].updatedAt = now;
    }
  } else {
    const activeVidIdx = v2.videos.findIndex((v) => v.id === v2.activeVideoId);
    if (activeVidIdx >= 0) {
      v2.videos[activeVidIdx].assetsInventory = v2.videos[activeVidIdx].assetsInventory || { uploadedAssets: [] };
      v2.videos[activeVidIdx].assetsInventory.uploadedAssets = [
        ...(v2.videos[activeVidIdx].assetsInventory.uploadedAssets || []),
        assetData
      ];
    }
  }

  v2.updatedAt = now;
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  return hydrateProjectForResponse(v2);
}

export function upsertAvatarInProject(projectId, avatarData = {}) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(projectJsonPath)) {
    throw new Error(`Project not found: ${projectId}`);
  }
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  const now = new Date().toISOString();

  const existingList = Array.isArray(v2.brandCore?.avatars) ? v2.brandCore.avatars : [];
  const targetId = String(avatarData.id || '').trim() || `av-${Date.now()}`;
  const existingIdx = existingList.findIndex((a) => a.id === targetId);
  const baseCreated = existingIdx >= 0 ? existingList[existingIdx].createdAt : now;

  const normalized = normalizeAvatarProfile(
    {
      ...(existingIdx >= 0 ? existingList[existingIdx] : {}),
      ...avatarData,
      id: targetId,
      createdAt: baseCreated,
      updatedAt: now
    },
    existingIdx >= 0 ? existingIdx : existingList.length
  );

  if (existingIdx >= 0) {
    existingList[existingIdx] = normalized;
  } else {
    existingList.unshift(normalized);
  }
  v2.brandCore.avatars = existingList;
  v2.updatedAt = now;

  fs.mkdirSync(path.join(projectDir, 'assets', 'avatars', sanitizeProjectName(targetId)), { recursive: true });
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');

  return {
    avatar: normalized,
    project: hydrateProjectForResponse(v2)
  };
}

export function deleteAvatarFromProject(projectId, avatarId) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(projectJsonPath)) {
    throw new Error(`Project not found: ${projectId}`);
  }
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  v2.brandCore.avatars = (v2.brandCore.avatars || []).filter((a) => a.id !== avatarId);
  v2.updatedAt = new Date().toISOString();
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  return hydrateProjectForResponse(v2);
}

export function upsertAvatarMediaInProject(projectId, mediaData = {}) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(projectJsonPath)) {
    throw new Error(`Project not found: ${projectId}`);
  }
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  const list = Array.isArray(v2.brandCore?.avatarMedia) ? v2.brandCore.avatarMedia : [];
  const normalized = normalizeAvatarMediaAsset(mediaData);
  const idx = list.findIndex((m) => m.id === normalized.id);
  if (idx >= 0) {
    list[idx] = { ...list[idx], ...normalized };
  } else {
    list.unshift(normalized);
  }
  v2.brandCore.avatarMedia = list;
  v2.updatedAt = new Date().toISOString();
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  return {
    media: normalized,
    project: hydrateProjectForResponse(v2)
  };
}

export function deleteAvatarMediaFromProject(projectId, mediaId) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(projectJsonPath)) {
    throw new Error(`Project not found: ${projectId}`);
  }
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  v2.brandCore.avatarMedia = (v2.brandCore.avatarMedia || []).filter((m) => m.id !== mediaId);
  v2.updatedAt = new Date().toISOString();
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  return hydrateProjectForResponse(v2);
}

export function updateActiveVideoProductionSettings(
  projectId,
  { productionMode, aspectRatio, avatarId, syncSceneModes = false } = {}
) {
  const projectDir = getProjectFolderPath(projectId);
  const projectJsonPath = path.join(projectDir, 'project.json');
  if (!fs.existsSync(projectJsonPath)) {
    throw new Error(`Project not found: ${projectId}`);
  }
  const v2 = ensureSchemaV2(JSON.parse(fs.readFileSync(projectJsonPath, 'utf-8')));
  const activeVidIdx = v2.videos.findIndex((v) => v.id === v2.activeVideoId);
  if (activeVidIdx < 0) {
    throw new Error('No hay un video activo para actualizar.');
  }

  const now = new Date().toISOString();
  const prevVid = v2.videos[activeVidIdx];
  const nextProdMode = ['avatar-only', 'motion-only', 'hybrid'].includes(productionMode)
    ? productionMode
    : prevVid.productionMode || 'motion-only';
  const arDims = resolveAspectRatioDimensions(aspectRatio || prevVid.aspectRatio || '9:16');
  const nextAvatarId = avatarId !== undefined ? String(avatarId || '').trim() : prevVid.avatarId || '';

  const chosenAvatar = (v2.brandCore?.avatars || []).find((a) => a.id === nextAvatarId);
  const nextScript = { ...(prevVid.script || {}) };
  if (chosenAvatar?.defaultVoice && !nextScript.audioUrl) {
    nextScript.voice = chosenAvatar.defaultVoice;
  }

  let nextScenes = prevVid.composition?.storyboardScenes || [];
  if (syncSceneModes && Array.isArray(nextScenes) && nextScenes.length > 0) {
    nextScenes = nextScenes.map((sc, idx) => {
      if (nextProdMode === 'avatar-only') {
        return {
          ...sc,
          hybridConfig: { ...(sc.hybridConfig || {}), mode: 'avatar-full', avatarId: nextAvatarId }
        };
      }
      if (nextProdMode === 'motion-only') {
        return {
          ...sc,
          hybridConfig: { ...(sc.hybridConfig || {}), mode: 'motion-full' }
        };
      }
      const fallbackMode =
        idx === 0 || idx === nextScenes.length - 1
          ? 'avatar-full'
          : idx === 1
          ? 'split-screen'
          : 'avatar-center-surround';
      return {
        ...sc,
        hybridConfig: {
          ...(sc.hybridConfig || {}),
          mode: sc.hybridConfig?.mode && sc.hybridConfig.mode !== 'motion-full' ? sc.hybridConfig.mode : fallbackMode,
          avatarId: nextAvatarId || sc.hybridConfig?.avatarId || ''
        }
      };
    });
  }

  v2.videos[activeVidIdx] = {
    ...prevVid,
    productionMode: nextProdMode,
    aspectRatio: arDims.aspectRatio,
    avatarId: nextAvatarId,
    script: nextScript,
    composition: {
      ...(prevVid.composition || {}),
      engine: 'remotion',
      fps: prevVid.composition?.fps || 30,
      aspectRatio: arDims.aspectRatio,
      width: arDims.width,
      height: arDims.height,
      storyboardScenes: nextScenes
    },
    updatedAt: now
  };
  v2.updatedAt = now;
  fs.writeFileSync(projectJsonPath, JSON.stringify(v2, null, 2), 'utf-8');
  return hydrateProjectForResponse(v2);
}
