import express from 'express';
import cors from 'cors';
import path from 'path';
import fs from 'fs';
import multer from 'multer';
import { fileURLToPath } from 'url';

import {
  WORKSPACE_ROOT,
  checkSystemTools,
  saveEnvKey,
  runCommand
} from './utils/env.js';

import {
  listProjects,
  initProject,
  getProject,
  saveProject,
  getProjectFolderPath,
  getActiveVideoFolderPath,
  sanitizeProjectName,
  createVideoForProject,
  selectVideoForProject,
  deleteVideoFromProject,
  saveBrandTemplateFromVideo,
  replaceBrandBaseFromVideo,
  updateBrandCore,
  upsertCatalogItem,
  deleteCatalogItem,
  attachUploadedAssetToScope,
  updateVideoPerformance,
  rateCompositionScene,
  appendCompositionChatMessages,
  upsertAvatarInProject,
  deleteAvatarFromProject,
  upsertAvatarMediaInProject,
  deleteAvatarMediaFromProject,
  updateActiveVideoProductionSettings
} from './services/projectService.js';

import {
  ASPECT_RATIOS,
  PRODUCTION_MODES,
  SCENE_MODES,
  SHOT_TYPES,
  SCENE_PROMPT_PRESETS,
  resolveAspectRatioDimensions,
  evaluateVideoAvatarReadiness,
  buildAgnosticScenePrompt,
  generatePromptsForActiveScript,
  generateImageWithNanoBanana,
  getVideoProviderStatus
} from './services/avatarService.js';

import { getLibraryBundle } from './services/formatsService.js';
import { queryPrompts, savePersonalPrompt, getPromptBySlug } from './services/promptsService.js';
import { optimizeTemplateStyle } from './services/styleBlueprintService.js';
import {
  getElementTemplates,
  getRemotionSceneTemplates,
  compileSceneTemplateWithReaVideo,
  detectElementsForSceneTemplate,
  importSelectedElementsFromSceneTemplate
} from './services/remotionTemplateService.js';
import {
  buildRemotionCompositionState,
  generateRemotionProjectCode,
  applySceneTemplateToVideo,
  applyDesignSystemToVideo,
  harmonizeProjectSfx,
  writeRemotionProjectFiles,
  runRemotionLint,
  runEarshotAudit,
  renderRemotionVideo
} from './services/remotionService.js';
import { getDesignSystems } from './services/designSystemsService.js';
import {
  getStudioSettings,
  updateStudioSettings,
  toggleFavoritePrompt,
  savePromptTemplate,
  deletePromptTemplate
} from './services/settingsService.js';
import { indexSfxLibrary, searchSfx, getSfxFilePath } from './services/sfxService.js';
import { downloadReferenceVideo, processReferenceVideo, deconstructReferenceVideoWithReaVideo } from './services/videoService.js';
import {
  scanAndProposeBatch,
  discoverRadarTopics,
  proposeScriptFromDiscoveredTopic,
  materializeAutopilotProposals,
  deleteAutopilotProposal,
  fetchReelMetricsWithYtDlp,
  syncInstagramAccountMetrics
} from './services/autopilotService.js';
import {
  generateResearchAngle,
  optimizeScript,
  chatWithTopicCopilot,
  synthesizeTopicFromChat,
  compactTopicChat,
  generateSectionAlternative,
  chatWithScriptCopilot,
  summarizeScriptForDuration,
  buildBrandPerformanceMemory,
  chatWithVisualCopilot,
  consolidateLearningMemoryWithAI
} from './services/aiService.js';
import {
  LEARNING_PHASES,
  getLearningMemory,
  getTemplateRoleStats,
  addPhaseRule,
  updatePhaseRule,
  deletePhaseRule,
  exportLearningMemoryMarkdown,
  syncVideoSocialOutcomeToEpisodes
} from './services/learningMemoryService.js';

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Multer storage for uploads (supports brand, product, service, video & references scopes)
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const projectId = req.params.id || 'default';
    const projectDir = getProjectFolderPath(projectId);
    const isRef = req.baseUrl.includes('references') || req.originalUrl.includes('/references/');

    let dest;
    if (isRef) {
      const videoDir = getActiveVideoFolderPath(projectId);
      dest = path.join(videoDir, 'referencias');
    } else {
      const scope = req.query.scope || req.body?.scope || 'video';
      const targetId = req.query.targetId || req.body?.targetId || '';
      if (scope === 'brand') {
        dest = path.join(projectDir, 'assets', 'brand');
      } else if (scope === 'avatar') {
        dest = path.join(projectDir, 'assets', 'avatars', sanitizeProjectName(targetId || 'general'));
      } else if (scope === 'product' && targetId) {
        dest = path.join(projectDir, 'assets', 'products', sanitizeProjectName(targetId));
      } else if (scope === 'service' && targetId) {
        dest = path.join(projectDir, 'assets', 'services', sanitizeProjectName(targetId));
      } else {
        const videoDir = getActiveVideoFolderPath(projectId);
        dest = path.join(videoDir, 'assets');
      }
    }

    fs.mkdirSync(dest, { recursive: true });
    cb(null, dest);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});
const upload = multer({ storage });

// Serve extracted Remotion scene thumbnails/assets globally
app.use('/api/remotion/assets', express.static(path.resolve(WORKSPACE_ROOT, 'Referencias/Prompts/remotion_scenes')));

// Serve project media files securely
app.use('/media/:projectId', (req, res, next) => {
  const projectDir = getProjectFolderPath(req.params.projectId);
  if (fs.existsSync(projectDir)) {
    express.static(projectDir)(req, res, next);
  } else {
    res.status(404).send('Project directory not found');
  }
});

// Serve built frontend assets if dist exists
const CLIENT_DIST_PATH = path.resolve(WORKSPACE_ROOT, 'studio/client/dist');
if (fs.existsSync(CLIENT_DIST_PATH)) {
  app.use(express.static(CLIENT_DIST_PATH));
}

/* -------------------------------------------------------------
   PROJECTS
------------------------------------------------------------- */
app.get('/api/projects', (req, res) => {
  try {
    const list = listProjects();
    res.json({ success: true, projects: list });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects', (req, res) => {
  try {
    const { name } = req.body;
    if (!name) return res.status(400).json({ success: false, error: 'Name is required' });
    const project = initProject(name);
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/projects/:id', (req, res) => {
  try {
    const project = getProject(req.params.id);
    res.json({ success: true, project });
  } catch (err) {
    res.status(404).json({ success: false, error: err.message });
  }
});

app.put('/api/projects/:id', (req, res) => {
  try {
    const project = saveProject(req.params.id, req.body);
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   BRAND CORE, TEMPLATES, CATALOG (PRODUCTS/SERVICES) & VIDEOS
------------------------------------------------------------- */
app.put('/api/projects/:id/brand/core', (req, res) => {
  try {
    const project = updateBrandCore(req.params.id, req.body);
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/brand/template', (req, res) => {
  try {
    const { name, brandStrategy } = req.body;
    const result = saveBrandTemplateFromVideo(req.params.id, { name, brandStrategy });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/brand/replace-base', (req, res) => {
  try {
    const { brandStrategy, targetType, targetId } = req.body;
    const project = replaceBrandBaseFromVideo(req.params.id, { brandStrategy, targetType, targetId });
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/catalog/:type', (req, res) => {
  try {
    const result = upsertCatalogItem(req.params.id, req.params.type, req.body);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/projects/:id/catalog/:type/:itemId', (req, res) => {
  try {
    const project = deleteCatalogItem(req.params.id, req.params.type, req.params.itemId);
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/videos', (req, res) => {
  try {
    const project = createVideoForProject(req.params.id, req.body || {});
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/videos/:videoId/select', (req, res) => {
  try {
    const project = selectVideoForProject(req.params.id, req.params.videoId);
    res.json({ success: true, project });
  } catch (err) {
    res.status(404).json({ success: false, error: err.message });
  }
});

app.delete('/api/projects/:id/videos/:videoId', (req, res) => {
  try {
    const project = deleteVideoFromProject(req.params.id, req.params.videoId);
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   AUTOPILOT CONTENT FACTORY (PUBMED + RSS + YOUTUBE -> BATCH) & PERFORMANCE
------------------------------------------------------------- */
app.post('/api/projects/:id/autopilot/discover', async (req, res) => {
  try {
    const result = await discoverRadarTopics(req.params.id, req.body || {});
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/autopilot/propose-from-source', async (req, res) => {
  try {
    const result = await proposeScriptFromDiscoveredTopic(req.params.id, req.body || {});
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/autopilot/scan', async (req, res) => {
  try {
    const result = await scanAndProposeBatch(req.params.id, req.body || {});
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/autopilot/materialize', (req, res) => {
  try {
    const { proposalIds = [] } = req.body || {};
    const result = materializeAutopilotProposals(req.params.id, { proposalIds });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/projects/:id/autopilot/queue/:proposalId', (req, res) => {
  try {
    const result = deleteAutopilotProposal(req.params.id, req.params.proposalId);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/projects/:id/performance-memory', (req, res) => {
  try {
    const project = getProject(req.params.id);
    res.json({ success: true, performanceMemory: buildBrandPerformanceMemory(project) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.put('/api/projects/:id/videos/:videoId/performance', (req, res) => {
  try {
    const project = updateVideoPerformance(req.params.id, req.params.videoId, req.body || {});
    res.json({
      success: true,
      project,
      performanceMemory: buildBrandPerformanceMemory(project)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/videos/:videoId/fetch-reel-metrics', async (req, res) => {
  try {
    const result = await fetchReelMetricsWithYtDlp(req.params.id, req.params.videoId, req.body || {});
    if (result.video) {
      syncVideoSocialOutcomeToEpisodes(result.project?.id || req.params.id, result.video);
    }
    res.json({
      success: true,
      ...result,
      performanceMemory: buildBrandPerformanceMemory(result.project)
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/instagram/sync', async (req, res) => {
  try {
    const result = await syncInstagramAccountMetrics(req.params.id, req.body || {});
    for (const vid of result.project?.videos || []) {
      if ((vid.performance?.views || 0) > 0 || vid.performance?.rating !== 'unrated') {
        syncVideoSocialOutcomeToEpisodes(result.project?.id || req.params.id, vid);
      }
    }
    res.json({
      success: true,
      ...result,
      performanceMemory: buildBrandPerformanceMemory(result.project)
    });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   LEARNING MEMORY (3-LAYER AI BRAIN)
------------------------------------------------------------- */
app.get('/api/learning-memory', (req, res) => {
  try {
    const brandId = req.query.brandId || null;
    const memory = getLearningMemory();
    const templateRoleStats = getTemplateRoleStats({ brandId });
    res.json({
      success: true,
      phases: LEARNING_PHASES,
      memory,
      templateRoleStats
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/learning-memory/rules', (req, res) => {
  try {
    const { phase, text, source, approved, evidenceEpisodeIds, brandId, role } = req.body || {};
    const result = addPhaseRule({ phase, text, source, approved, evidenceEpisodeIds, brandId, role });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.post('/api/learning-memory/consolidate', async (req, res) => {
  try {
    const { brandId = null, model, reasoning } = req.body || {};
    const result = await consolidateLearningMemoryWithAI({ brandId, model, reasoning });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.put('/api/learning-memory/rules/:ruleId', (req, res) => {
  try {
    const result = updatePhaseRule(req.params.ruleId, req.body || {});
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.delete('/api/learning-memory/rules/:ruleId', (req, res) => {
  try {
    const memory = deletePhaseRule(req.params.ruleId);
    res.json({ success: true, memory });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.post('/api/learning-memory/export-md', (req, res) => {
  try {
    const exported = exportLearningMemoryMarkdown();
    res.json({ success: true, ...exported });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   STAGE 1: BRAND STRATEGY & COPILOT CHAT PER TOPIC
------------------------------------------------------------- */
app.post('/api/projects/:id/copilot/chat', async (req, res) => {
  try {
    const { topic, message, userMessage, threadHistory, activeNicheId, model, reasoning } = req.body;
    const project = getProject(req.params.id);
    const response = await chatWithTopicCopilot({
      topic,
      message: message || userMessage || '',
      threadHistory,
      project,
      activeNicheId,
      model,
      reasoning
    });
    res.json({ success: true, response, reply: response?.content || '' });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/copilot/synthesize', async (req, res) => {
  try {
    const { topic, threadHistory, activeNicheId, model } = req.body;
    const project = getProject(req.params.id);
    const synthesis = await synthesizeTopicFromChat({
      topic,
      threadHistory,
      project,
      activeNicheId,
      model
    });
    res.json({ success: true, synthesis });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/copilot/compact', async (req, res) => {
  try {
    const { topic, threadHistory, model } = req.body;
    const result = await compactTopicChat({
      topic,
      threadHistory,
      model
    });
    res.json({ success: true, result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   TRANSVERSAL: REFERENCES (YT-DLP / LOCAL & WHISPER / FFMPEG)
------------------------------------------------------------- */
app.post('/api/projects/:id/references/import-link', async (req, res) => {
  try {
    const { url, purpose } = req.body;
    if (!url) return res.status(400).json({ success: false, error: 'URL is required' });

    const refData = await downloadReferenceVideo({
      projectId: req.params.id,
      url,
      purpose: purpose || 'script'
    });

    // Update project state
    const project = getProject(req.params.id);
    project.references = project.references || [];
    project.references.push(refData);
    saveProject(req.params.id, project);

    res.json({ success: true, reference: refData });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/references/upload', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded' });
    const purpose = req.body.purpose || 'script';

    const refData = await processReferenceVideo({
      projectId: req.params.id,
      filename: req.file.filename,
      fullPath: req.file.path,
      purpose
    });

    const project = getProject(req.params.id);
    project.references = project.references || [];
    project.references.push(refData);
    saveProject(req.params.id, project);

    res.json({ success: true, reference: refData });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/references/:refId/deconstruct', async (req, res) => {
  try {
    const project = getProject(req.params.id);
    const refs = project.references || [];
    const idx = refs.findIndex((r) => r.id === req.params.refId);
    if (idx === -1) {
      return res.status(404).json({ success: false, error: 'Referencia no encontrada' });
    }
    const refItem = refs[idx];
    const videoDir = getActiveVideoFolderPath(req.params.id, project.activeVideoId);
    const candidatePath =
      refItem.fullPath && fs.existsSync(refItem.fullPath)
        ? refItem.fullPath
        : path.join(videoDir, 'referencias', refItem.filename);

    const result = await deconstructReferenceVideoWithReaVideo({
      projectId: req.params.id,
      refData: refItem,
      fullPath: candidatePath
    });

    const updatedRef = {
      ...refItem,
      keyframes: result.keyframes,
      extractedScenes: result.extractedScenes,
      extractedElements: result.extractedElements,
      analysis: result.analysis
    };
    project.references[idx] = updatedRef;
    const saved = saveProject(req.params.id, project);

    res.json({
      success: true,
      reference: updatedRef,
      extractedScenes: result.extractedScenes,
      extractedElements: result.extractedElements,
      project: saved
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   STAGE 2: SCRIPT & ELEVENLABS VOICEOVER
------------------------------------------------------------- */
app.post('/api/projects/:id/script/optimize', async (req, res) => {
  try {
    const { scenes, targetDuration, voice, angle, promise, activeNiche, activePains, rules, chatHistory, model, reasoning } = req.body;
    const project = getProject(req.params.id);

    const optimizedScenes = await optimizeScript({
      scenes,
      targetDuration: targetDuration || project.script?.totalDuration || project.brandStrategy?.contentRadar?.targetDurationSeconds || 40,
      voice,
      angle: angle || project.script?.angle,
      promise: promise || project.script?.promise,
      objective: project.activeVideo?.objective || 'awareness',
      brandMessage: project.brandStrategy?.brandMessage,
      contentRadar: project.brandStrategy?.contentRadar || project.brandCore?.contentRadar || {},
      activeNiche: activeNiche || project.brandStrategy?.niches?.find(n => n.selected)?.name,
      activePains: activePains || project.brandStrategy?.audiences?.flatMap(a => a.pains?.filter(p => p.selected)?.map(p => p.text) || []),
      rules: rules || project.brandStrategy?.rules,
      chatHistory: chatHistory || project.script?.chatMessages || [],
      project,
      performanceMemory: buildBrandPerformanceMemory(project),
      model,
      reasoning
    });
    res.json({ success: true, scenes: optimizedScenes });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/script/alternative', async (req, res) => {
  try {
    const { sectionType, sectionName, currentText, existingAlternatives, script, chatHistory, model, reasoning } = req.body;
    const project = getProject(req.params.id);
    const alternative = await generateSectionAlternative({
      project,
      sectionType,
      sectionName,
      currentText,
      existingAlternatives,
      script: script || project.script,
      chatHistory: chatHistory || project.script?.chatMessages || [],
      model,
      reasoning
    });
    res.json({ success: true, alternative });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/script/chat', async (req, res) => {
  try {
    const { message, threadHistory, selectedSection, script, model, reasoning } = req.body;
    const project = getProject(req.params.id);
    const response = await chatWithScriptCopilot({
      project,
      message,
      threadHistory,
      selectedSection,
      script: script || project.script,
      model,
      reasoning
    });
    res.json({ success: true, response });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/script/summarize', async (req, res) => {
  try {
    const { scenes, targetDuration, angle, chatHistory, model, reasoning } = req.body;
    const project = getProject(req.params.id);
    const summarizedScenes = await summarizeScriptForDuration({
      project,
      scenes: scenes || project.script?.scenes || [],
      targetDuration,
      angle: angle || project.script?.angle,
      chatHistory: chatHistory || project.script?.chatMessages || [],
      model,
      reasoning
    });
    res.json({ success: true, scenes: summarizedScenes });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

let cachedVoices = null;
let cachedVoicesAt = 0;

app.get('/api/voiceover/voices', async (req, res) => {
  const defaultVoices = [
    { voice_id: '6Gr4AVmTax1pMJO0lHRK', name: 'Catalina - Chilean Spanish', accent: 'chilean', category: 'cloned', use_case: 'Español natural y cercano' },
    { voice_id: 'CwhRBWXzGAHq8TQ4Fs17', name: 'Roger - Laid-Back, Casual, Resonant', accent: 'american', category: 'premade', use_case: 'Casual y dinámico' },
    { voice_id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah - Mature, Reassuring, Confident', accent: 'american', category: 'premade', use_case: 'Madura, cálida y confiable' },
    { voice_id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam - Dominant, Firm', accent: 'american', category: 'premade', use_case: 'Narración profunda y firme' },
    { voice_id: 'hpp4J3VqNfWAUOO0d1Us', name: 'Bella - Professional, Bright, Warm', accent: 'american', category: 'premade', use_case: 'Profesional, clara y cálida' },
    { voice_id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George - Warm, Captivating Storyteller', accent: 'british', category: 'premade', use_case: 'Narrativa envolvente' }
  ];

  const forceRefresh = req.query.refresh === 'true';
  const apiKey = (process.env.ELEVENLABS_API_KEY || '').trim();
  const cacheFresh = cachedVoices && Date.now() - cachedVoicesAt < 5 * 60 * 1000;

  if (!forceRefresh && cacheFresh) {
    return res.json({ success: true, source: 'elevenlabs-cache', voices: cachedVoices });
  }

  if (apiKey) {
    try {
      const response = await fetch('https://api.elevenlabs.io/v1/voices', {
        headers: { 'xi-api-key': apiKey },
        signal: AbortSignal.timeout(8000)
      });
      if (response.ok) {
        const data = await response.json();
        const rawVoices = Array.isArray(data?.voices) ? data.voices : [];
        if (rawVoices.length > 0) {
          const mapped = rawVoices
            .map((v) => {
              const labels = v.labels || {};
              return {
                voice_id: v.voice_id,
                name: v.name,
                accent: labels.accent || '',
                category: v.category || 'premade',
                use_case: labels.description || labels['use case'] || labels.use_case || '',
                preview_url: v.preview_url || ''
              };
            })
            .sort((a, b) => {
              const aCustom = a.category !== 'premade' || /spanish|chile|latam|latin|mexico|colombia/i.test(`${a.name} ${a.accent}`);
              const bCustom = b.category !== 'premade' || /spanish|chile|latam|latin|mexico|colombia/i.test(`${b.name} ${b.accent}`);
              if (aCustom !== bCustom) return aCustom ? -1 : 1;
              return a.name.localeCompare(b.name);
            });
          cachedVoices = mapped;
          cachedVoicesAt = Date.now();
          return res.json({ success: true, source: 'elevenlabs', voices: mapped });
        }
      }
    } catch (err) {
      console.warn('ElevenLabs /v1/voices fallback:', err.message);
    }
  }

  res.json({ success: true, source: 'fallback', voices: cachedVoices || defaultVoices });
});

app.post('/api/projects/:id/voiceover/generate', async (req, res) => {
  try {
    const existingProject = getProject(req.params.id);
    const voice = (req.body?.voice || existingProject?.brandCore?.defaultVoice || 'Roger').trim();
    const text = String(req.body?.text || '').trim();
    if (!text) {
      return res.status(400).json({ success: false, error: 'El texto del guión está vacío.' });
    }

    const projectDir = getProjectFolderPath(req.params.id);
    const videoDir = getActiveVideoFolderPath(req.params.id);
    const audioDir = path.join(videoDir, 'audio');
    fs.mkdirSync(audioDir, { recursive: true });

    const outputMp3 = path.join(audioDir, 'locucion.mp3');
    const scriptTextFile = path.join(audioDir, 'guion_locucion.txt');
    const scriptPath = path.resolve(WORKSPACE_ROOT, 'scripts/generar_locucion.py');

    if (!fs.existsSync(scriptPath)) {
      throw new Error('Script scripts/generar_locucion.py no encontrado.');
    }

    fs.writeFileSync(scriptTextFile, text, 'utf-8');

    // Run python scripts/generar_locucion.py --archivo-guion "..." --salida "..." --voz "..."
    const cmdResult = await runCommand('python', [
      `"${scriptPath}"`,
      '--archivo-guion', `"${scriptTextFile}"`,
      '--salida', `"${outputMp3}"`,
      '--voz', `"${voice}"`
    ], { allowNonZero: true });

    const exists = fs.existsSync(outputMp3);
    const relAudioPath = path.relative(projectDir, outputMp3).split(path.sep).map(encodeURIComponent).join('/');
    const audioUrl = `/media/${encodeURIComponent(req.params.id)}/${relAudioPath}?t=${Date.now()}`;

    // Update project state (and compile remotionCode once real voice audio exists)
    const project = getProject(req.params.id);
    project.script.audioUrl = exists ? audioUrl : (project.script.audioUrl || '');
    project.script.voice = voice;
    if (exists) {
      project.composition = {
        ...(project.composition || {}),
        engine: 'remotion',
        remotionCode: generateRemotionProjectCode(project)
      };
    }
    saveProject(req.params.id, project);

    const rawOutput = `${cmdResult.stdout || ''}\n${cmdResult.stderr || ''}`.trim();
    const isPaidLibraryError = /paid_plan_required|Free users cannot use library voices/i.test(rawOutput);

    res.json({
      success: exists,
      audioUrl: exists ? audioUrl : '',
      output: rawOutput,
      message: exists
        ? 'Locución generada con éxito'
        : isPaidLibraryError
        ? 'ElevenLabs bloqueó esta voz vía API (plan gratuito no permite voces de la librería comunitaria por API; puedes generar el MP3 desde la web de ElevenLabs o usar una voz premade como Sarah/Bella/Roger).'
        : 'No se pudo generar la locución. Revisa tu API Key o conexión de ElevenLabs.'
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   STAGE 3: FORMATS, NARRATIVE STRUCTURES & OBJECTIVE BLUEPRINTS
------------------------------------------------------------- */
app.get('/api/formats', (req, res) => {
  try {
    const bundle = getLibraryBundle();
    res.json({ success: true, ...bundle });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   STAGE 4: VISUAL STYLE & PROMPTS
------------------------------------------------------------- */
app.get('/api/prompts', (req, res) => {
  try {
    const { q, category, tag, hasRemake, limit, page } = req.query;
    const result = queryPrompts({
      query: q,
      category,
      tag,
      hasRemake,
      limit: Number(limit) || 30,
      page: Number(page) || 1
    });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/prompts/favorites/toggle', (req, res) => {
  try {
    const { slug } = req.body;
    if (!slug) {
      return res.status(400).json({ success: false, error: 'Prompt slug is required' });
    }
    const result = toggleFavoritePrompt(slug);
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/prompts/personal', (req, res) => {
  try {
    const { name, content } = req.body;
    if (!name || !content) {
      return res.status(400).json({ success: false, error: 'Name and content are required' });
    }
    const saved = savePersonalPrompt(name, content);
    res.json({ success: true, prompt: saved });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/prompts/:slug/optimize', async (req, res) => {
  try {
    const item = getPromptBySlug(req.params.slug);
    if (!item) {
      return res.status(404).json({ success: false, error: 'Plantilla no encontrada' });
    }
    const { force = true, section = 'all' } = req.body || {};
    const blueprint = await optimizeTemplateStyle(item, { force: Boolean(force), section });
    res.json({ success: true, blueprint });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   REMOTION DUAL TEMPLATES (ELEMENTS + REA-VIDEO SCENE TEMPLATES)
------------------------------------------------------------- */
app.get('/api/remotion/elements', (req, res) => {
  try {
    res.json({ success: true, elements: getElementTemplates() });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/remotion/scene-templates', (req, res) => {
  try {
    res.json({ success: true, sceneTemplates: getRemotionSceneTemplates() });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/remotion/design-systems', (req, res) => {
  try {
    res.json({ success: true, designSystems: getDesignSystems() });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/remotion/apply-design-system', (req, res) => {
  try {
    const { designSystemId, scope = 'all' } = req.body || {};
    if (!designSystemId) {
      return res.status(400).json({ success: false, error: 'designSystemId is required' });
    }
    const project = getProject(req.params.id);
    const result = applyDesignSystemToVideo(project, designSystemId, scope);
    const saved = saveProject(req.params.id, result.project);
    writeRemotionProjectFiles(req.params.id, saved);
    res.json({
      success: true,
      designSystem: result.designSystem,
      project: saved
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/remotion/scene-templates/:slug/compile', async (req, res) => {
  try {
    const item = getPromptBySlug(req.params.slug) || {
      slug: req.params.slug,
      title: req.params.slug,
      category: 'motion'
    };
    const { force = false } = req.body || {};
    const compiled = await compileSceneTemplateWithReaVideo(item, { force: Boolean(force) });
    res.json({ success: true, sceneTemplate: compiled });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get('/api/remotion/scene-templates/:slug/detected-elements', async (req, res) => {
  try {
    const item = getPromptBySlug(req.params.slug) || {
      slug: req.params.slug,
      title: req.params.slug,
      category: 'motion'
    };
    const detection = await detectElementsForSceneTemplate(item);
    res.json({ success: true, ...detection });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/remotion/scene-templates/:slug/import-elements', (req, res) => {
  try {
    const item = getPromptBySlug(req.params.slug) || {
      slug: req.params.slug,
      title: req.params.slug,
      category: 'motion'
    };
    const { elements = [] } = req.body || {};
    if (!Array.isArray(elements) || elements.length === 0) {
      return res.status(400).json({ success: false, error: 'Selecciona al menos un elemento para importar.' });
    }
    const importResult = importSelectedElementsFromSceneTemplate(item, elements);
    res.json({
      success: true,
      ...importResult,
      allElements: getElementTemplates()
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/remotion/apply-scene-template', async (req, res) => {
  try {
    const { slug, scope = 'all' } = req.body || {};
    if (!slug) {
      return res.status(400).json({ success: false, error: 'Scene template slug is required' });
    }
    const project = getProject(req.params.id);
    const result = await applySceneTemplateToVideo(project, slug, scope);
    const saved = saveProject(req.params.id, result.project);
    writeRemotionProjectFiles(req.params.id, saved);
    res.json({
      success: true,
      compiledTemplate: result.compiledTemplate,
      project: saved
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   STAGE 5: ASSETS & REAL SFX
------------------------------------------------------------- */
app.get('/api/sfx', (req, res) => {
  try {
    const { q, pack, aesthetic, intent, sourceType, exclude8bit, limit } = req.query;
    const result = searchSfx({ query: q, pack, aesthetic, intent, sourceType, exclude8bit, limit });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/sfx/reindex', (req, res) => {
  try {
    const indexed = indexSfxLibrary(true);
    res.json({
      success: true,
      total: indexed.sounds.length,
      realLibraryCount: indexed.realLibraryCount,
      packs: indexed.packs
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.get(/^\/api\/sfx\/audio\/library\/(.+)$/, (req, res) => {
  try {
    const relPath = decodeURIComponent(req.params[0] || '');
    const filePath = getSfxFilePath('library', relPath);
    if (filePath) {
      res.sendFile(filePath);
    } else {
      res.status(404).send('SFX file not found');
    }
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.get('/api/sfx/audio/ext/:id/:file', (req, res) => {
  try {
    const filePath = getSfxFilePath('ext', `${req.params.id}/${req.params.file}`);
    if (filePath) {
      res.sendFile(filePath);
    } else {
      res.status(404).send('SFX file not found');
    }
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.get('/api/sfx/audio/:pack/:file', (req, res) => {
  try {
    const { pack, file } = req.params;
    const filePath = getSfxFilePath(pack, file);
    if (filePath) {
      res.sendFile(filePath);
    } else {
      res.status(404).send('SFX file not found');
    }
  } catch (err) {
    res.status(500).send(err.message);
  }
});

app.post('/api/projects/:id/assets/upload', upload.single('file'), (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ success: false, error: 'No file uploaded' });

    const projectDir = getProjectFolderPath(req.params.id);
    const relPath = path.relative(projectDir, req.file.path).split(path.sep).map(encodeURIComponent).join('/');
    const scope = req.query.scope || req.body?.scope || 'video';
    const targetId = req.query.targetId || req.body?.targetId || null;

    const assetData = {
      id: `asset-${Date.now()}`,
      name: req.file.originalname,
      filename: req.file.filename,
      size: req.file.size,
      mimetype: req.file.mimetype,
      scope,
      targetId,
      url: `/media/${encodeURIComponent(req.params.id)}/${relPath}`
    };

    const updatedProject = attachUploadedAssetToScope(req.params.id, {
      scope,
      targetId,
      assetData,
      extra: {
        avatarId: req.query.avatarId || req.body?.avatarId || targetId || '',
        variantId: req.query.variantId || req.body?.variantId || '',
        productId: req.query.productId || req.body?.productId || '',
        sceneType: req.query.sceneType || req.body?.sceneType || 'B-Roll Cotidiano',
        shotType: req.query.shotType || req.body?.shotType || 'b-roll',
        aspectRatio: req.query.aspectRatio || req.body?.aspectRatio || '9:16',
        isCutoutReady: req.query.isCutoutReady === 'true' || req.body?.isCutoutReady === 'true',
        reusableInBrand: req.query.reusableInBrand !== 'false' && req.body?.reusableInBrand !== 'false'
      }
    });

    res.json({ success: true, asset: assetData, project: updatedProject });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   AVATAR & UGC STUDIO + MULTI-MODE / MULTI-ASPECT-RATIO API
------------------------------------------------------------- */
app.get('/api/projects/:id/avatars', (req, res) => {
  try {
    const project = getProject(req.params.id);
    const studioSettings = getStudioSettings();
    const activeVideo = project.activeVideo || {};
    res.json({
      success: true,
      avatars: project.brandCore?.avatars || [],
      avatarMedia: project.brandCore?.avatarMedia || [],
      products: project.catalog?.products || [],
      services: project.catalog?.services || [],
      readiness: evaluateVideoAvatarReadiness(project),
      aspectRatios: ASPECT_RATIOS,
      productionModes: PRODUCTION_MODES,
      sceneModes: SCENE_MODES,
      shotTypes: SHOT_TYPES,
      promptPresets: SCENE_PROMPT_PRESETS,
      videoProviderStatus: getVideoProviderStatus(studioSettings),
      activeVideoMeta: {
        id: activeVideo.id || null,
        title: activeVideo.title || '',
        productionMode: project.productionMode || activeVideo.productionMode || 'motion-only',
        aspectRatio: project.aspectRatio || activeVideo.aspectRatio || '9:16',
        avatarId: project.avatarId || activeVideo.avatarId || ''
      }
    });
  } catch (err) {
    res.status(404).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/avatars', (req, res) => {
  try {
    const result = upsertAvatarInProject(req.params.id, req.body || {});
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/projects/:id/avatars/:avatarId', (req, res) => {
  try {
    const project = deleteAvatarFromProject(req.params.id, req.params.avatarId);
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/avatars/media', (req, res) => {
  try {
    const result = upsertAvatarMediaInProject(req.params.id, req.body || {});
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.delete('/api/projects/:id/avatars/media/:mediaId', (req, res) => {
  try {
    const project = deleteAvatarMediaFromProject(req.params.id, req.params.mediaId);
    res.json({ success: true, project });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/avatars/prompts/generate', (req, res) => {
  try {
    const project = getProject(req.params.id);
    const body = req.body || {};
    if (body.mode === 'script') {
      const readiness = evaluateVideoAvatarReadiness(project);
      const scenePrompts = generatePromptsForActiveScript(project, body);
      return res.json({
        success: true,
        readiness,
        scenePrompts
      });
    }

    const avatars = project.brandCore?.avatars || [];
    const avatar = avatars.find((a) => a.id === body.avatarId) || avatars[0] || null;
    const variant = avatar?.variants?.find((v) => v.id === body.variantId) || avatar?.variants?.[0] || null;
    const product = (project.catalog?.products || []).find((p) => p.id === body.productId) || null;

    const promptResult = buildAgnosticScenePrompt({
      avatar,
      variant,
      product,
      sceneText: body.sceneText || '',
      sceneRole: body.sceneRole || 'development',
      sceneMode: body.sceneMode || 'avatar-full',
      shotType: body.shotType || 'b-roll',
      aspectRatio: body.aspectRatio || project.aspectRatio || '9:16',
      cameraStyle: body.cameraStyle || '',
      action: body.action || '',
      location: body.location || '',
      lighting: body.lighting || '',
      realismLock: body.realismLock || ''
    });

    res.json({ success: true, ...promptResult });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/avatars/generate-image', async (req, res) => {
  try {
    const project = getProject(req.params.id);
    const studioSettings = getStudioSettings();
    const body = req.body || {};
    const readiness = evaluateVideoAvatarReadiness(project);

    if (body.requireScriptAndAudio && !readiness.readyForImages) {
      return res.json({
        success: false,
        needsPrerequisites: true,
        readiness,
        message: `Completa primero el guion y audio en Etapa 2 antes de generar imágenes finales: ${readiness.missingSteps.join(' ')}`
      });
    }

    const result = await generateImageWithNanoBanana({
      prompt: body.prompt || '',
      referenceMediaUrls: Array.isArray(body.referenceMediaUrls) ? body.referenceMediaUrls : [],
      aspectRatio: body.aspectRatio || project.aspectRatio || '9:16',
      modelId: body.modelId || studioSettings.imageGenProvider || 'nano-banana-pro',
      projectId: req.params.id,
      avatarId: body.avatarId || 'general',
      variantId: body.variantId || '',
      sceneType: body.sceneType || 'Hook',
      shotType: body.shotType || 'b-roll',
      label: body.label || 'Escena Avatar'
    });

    if (result.success && result.asset) {
      const attached = upsertAvatarMediaInProject(req.params.id, result.asset);
      return res.json({
        success: true,
        asset: attached.media,
        project: attached.project,
        modelUsed: result.modelUsed
      });
    }

    return res.json(result);
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/avatars/apply-storyboard', (req, res) => {
  try {
    const { productionMode, aspectRatio, avatarId, storyboardScenes } = req.body || {};
    const project = getProject(req.params.id);
    const arDims = resolveAspectRatioDimensions(aspectRatio || project.aspectRatio || '9:16');
    const nextProdMode = ['avatar-only', 'motion-only', 'hybrid'].includes(productionMode)
      ? productionMode
      : project.productionMode || 'hybrid';

    project.productionMode = nextProdMode;
    project.aspectRatio = arDims.aspectRatio;
    if (avatarId !== undefined) project.avatarId = avatarId;

    project.composition = {
      ...(project.composition || {}),
      engine: 'remotion',
      fps: project.composition?.fps || 30,
      aspectRatio: arDims.aspectRatio,
      width: arDims.width,
      height: arDims.height,
      ...(Array.isArray(storyboardScenes) ? { storyboardScenes } : {})
    };

    project.composition.remotionCode = generateRemotionProjectCode(project);
    const saved = saveProject(req.params.id, project);
    writeRemotionProjectFiles(req.params.id, saved);

    res.json({ success: true, project: saved });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.put('/api/projects/:id/video/settings', (req, res) => {
  try {
    const { productionMode, aspectRatio, avatarId, syncSceneModes = false } = req.body || {};
    const updated = updateActiveVideoProductionSettings(req.params.id, {
      productionMode,
      aspectRatio,
      avatarId,
      syncSceneModes
    });
    if (updated.script?.audioUrl || Number(updated.currentStage || 1) >= 6) {
      updated.composition.remotionCode = generateRemotionProjectCode(updated);
      const saved = saveProject(req.params.id, updated);
      writeRemotionProjectFiles(req.params.id, saved);
      return res.json({ success: true, project: saved });
    }
    res.json({ success: true, project: updated });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   STAGE 6: REMOTION COMPOSITION & STORYBOARD
------------------------------------------------------------- */
app.post('/api/projects/:id/composition/generate', async (req, res) => {
  try {
    const project = getProject(req.params.id);
    const remotionScenes = buildRemotionCompositionState(project);
    project.composition = project.composition || {};
    project.composition.engine = 'remotion';
    project.composition.storyboardScenes = remotionScenes;
    const remotionCode = generateRemotionProjectCode(project);
    project.composition.remotionCode = remotionCode;
    const saved = saveProject(req.params.id, project);
    writeRemotionProjectFiles(req.params.id, saved);

    res.json({ success: true, code: remotionCode, project: saved });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/composition/save', async (req, res) => {
  try {
    const { code, remotionCode, storyboardScenes } = req.body;
    const project = getProject(req.params.id);
    project.composition = project.composition || {};
    project.composition.engine = 'remotion';
    if (storyboardScenes) project.composition.storyboardScenes = storyboardScenes;
    if (remotionCode !== undefined) {
      project.composition.remotionCode = remotionCode;
    } else if (code !== undefined) {
      project.composition.remotionCode = code;
    } else {
      project.composition.remotionCode = generateRemotionProjectCode(project);
    }
    const saved = saveProject(req.params.id, project);
    writeRemotionProjectFiles(req.params.id, saved);

    res.json({ success: true, project: saved });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/composition/harmonize-sfx', (req, res) => {
  try {
    const { scope = 'all', force = true, packOverride = '' } = req.body || {};
    const project = getProject(req.params.id);
    const updatedProject = harmonizeProjectSfx(project, { scope, force, packOverride });
    const saved = saveProject(req.params.id, updatedProject);
    writeRemotionProjectFiles(req.params.id, saved);
    res.json({ success: true, project: saved });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/composition/rate-scene', (req, res) => {
  try {
    const { sceneId, stars, note, fixApplied } = req.body || {};
    if (!sceneId) {
      return res.status(400).json({ success: false, error: 'Se requiere sceneId.' });
    }
    const result = rateCompositionScene(req.params.id, sceneId, { stars, note, fixApplied });
    res.json({ success: true, ...result });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/composition/chat', async (req, res) => {
  try {
    const { sceneId, message, scrubPercent = 50, model, reasoning } = req.body || {};
    if (!message || !String(message).trim()) {
      return res.status(400).json({ success: false, error: 'Escribe una instrucción o comentario sobre la escena.' });
    }
    const project = getProject(req.params.id);
    const scenes = buildRemotionCompositionState(project);
    const sceneIdx = Math.max(
      0,
      scenes.findIndex((s) => s.id === sceneId)
    );
    const targetScene = scenes[sceneIdx] || scenes[0];
    if (!targetScene) {
      return res.status(400).json({ success: false, error: 'No hay escenas en la composición.' });
    }

    const threadHistory = (project.composition?.compositionChatMessages || []).filter(
      (m) => !m.sceneId || m.sceneId === targetScene.id
    );

    const aiRes = await chatWithVisualCopilot({
      project,
      scene: targetScene,
      sceneIndex: sceneIdx,
      message: String(message).trim(),
      threadHistory,
      scrubPercent,
      model: model || project.stageModels?.stage6?.model || 'Gemini 4 Orchestrator',
      reasoning: reasoning || project.stageModels?.stage6?.reasoning || 'High'
    });

    const now = new Date().toISOString();
    const userMsg = {
      id: `vmsg-u-${Date.now()}`,
      sceneId: targetScene.id,
      role: 'user',
      content: String(message).trim(),
      scrubPercent: Math.round(Number(scrubPercent) || 50),
      createdAt: now
    };
    const assistantMsg = {
      id: `vmsg-a-${Date.now() + 1}`,
      sceneId: targetScene.id,
      role: 'assistant',
      content: aiRes.reply,
      proposal: aiRes.proposal || null,
      suggestedRule: aiRes.suggestedRule || null,
      applied: false,
      createdAt: now
    };

    const updatedProject = appendCompositionChatMessages(req.params.id, [userMsg, assistantMsg]);
    res.json({
      success: true,
      project: updatedProject,
      reply: aiRes.reply,
      proposal: aiRes.proposal,
      suggestedRule: aiRes.suggestedRule,
      messages: [userMsg, assistantMsg]
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   STAGE 7: AUDIT QA & FINAL RENDER (REMOTION)
------------------------------------------------------------- */
app.post('/api/projects/:id/qa/lint', async (req, res) => {
  try {
    const lintResult = await runRemotionLint(req.params.id);
    const project = getProject(req.params.id);
    project.qaRender = project.qaRender || {};
    project.qaRender.lintStatus = lintResult.success ? 'passed' : 'warning';
    project.qaRender.lintOutput = lintResult.output;
    saveProject(req.params.id, project);

    res.json({ success: true, result: lintResult });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/qa/earshot', async (req, res) => {
  try {
    const auditResult = await runEarshotAudit(req.params.id);
    const project = getProject(req.params.id);
    project.qaRender = project.qaRender || {};
    project.qaRender.earshotStatus = auditResult.success ? 'passed' : 'warning';
    project.qaRender.earshotOutput = auditResult.output;
    saveProject(req.params.id, project);

    res.json({ success: true, result: auditResult });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/projects/:id/qa/render', async (req, res) => {
  try {
    const renderRes = await renderRemotionVideo(req.params.id);
    const project = getProject(req.params.id);
    project.qaRender = project.qaRender || {};
    project.qaRender.renderStatus = renderRes.success ? 'completed' : 'failed';
    project.qaRender.finalVideoPath = renderRes.videoPath;
    project.qaRender.finalVideoUrl = renderRes.videoUrl;
    project.qaRender.renderOutput = renderRes.output;
    saveProject(req.params.id, project);

    res.json({ success: true, ...renderRes });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

/* -------------------------------------------------------------
   SETTINGS & SYSTEM STATUS
------------------------------------------------------------- */
app.get('/api/settings/status', async (req, res) => {
  try {
    const tools = await checkSystemTools();
    const geminiConfigured = Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY);
    const googleAiStatus = {
      connected: geminiConfigured,
      plan: geminiConfigured ? 'Gemini API Conectada (.env.local)' : 'Sin GEMINI_API_KEY (Modo Fallback Offline)',
      cost: geminiConfigured ? 'Consumo según clave API' : 'Plantillas locales limitadas',
      availableModels: [
        'Gemini 4 Orchestrator',
        'Gemini 4 Hydrogen',
        'Gemini 4 Argon',
        'Gemini 3.8 Flash'
      ],
      reasoningLevels: ['Low', 'Medium', 'High', 'XHigh']
    };

    res.json({
      success: true,
      tools,
      googleAiStatus,
      geminiConfigured,
      elevenLabsConfigured: Boolean(process.env.ELEVENLABS_API_KEY),
      instagramConfigured: Boolean(process.env.INSTAGRAM_ACCESS_TOKEN && process.env.INSTAGRAM_BUSINESS_ID),
      instagramBusinessId: process.env.INSTAGRAM_BUSINESS_ID || '',
      imageGenConfigured: Boolean(
        process.env.NANO_BANANA_API_KEY || process.env.IMAGE_GEN_API_KEY || process.env.GEMINI_API_KEY
      ),
      dedicatedImageGenKeyConfigured: Boolean(
        process.env.NANO_BANANA_API_KEY || process.env.IMAGE_GEN_API_KEY
      ),
      videoGenConfigured: Boolean(process.env.VIDEO_GEN_API_KEY),
      studioSettings: getStudioSettings()
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/settings/save', (req, res) => {
  try {
    const {
      elevenLabsApiKey,
      geminiApiKey,
      imageGenApiKey,
      videoGenApiKey,
      instagramAccessToken,
      instagramBusinessId,
      language,
      theme,
      activeSystemPromptId,
      activeDesignPromptId,
      imageGenProvider,
      videoGenProvider,
      defaultAspectRatio,
      defaultProductionMode,
      showSocialSafeZoneGuide
    } = req.body;
    if (elevenLabsApiKey !== undefined && elevenLabsApiKey.trim()) {
      saveEnvKey('ELEVENLABS_API_KEY', elevenLabsApiKey.trim());
    }
    if (geminiApiKey !== undefined && geminiApiKey.trim()) {
      saveEnvKey('GEMINI_API_KEY', geminiApiKey.trim());
    }
    if (imageGenApiKey !== undefined && imageGenApiKey.trim()) {
      saveEnvKey('NANO_BANANA_API_KEY', imageGenApiKey.trim());
    }
    if (videoGenApiKey !== undefined && videoGenApiKey.trim()) {
      saveEnvKey('VIDEO_GEN_API_KEY', videoGenApiKey.trim());
    }
    if (instagramAccessToken !== undefined && instagramAccessToken.trim()) {
      saveEnvKey('INSTAGRAM_ACCESS_TOKEN', instagramAccessToken.trim());
    }
    if (instagramBusinessId !== undefined && instagramBusinessId.trim()) {
      saveEnvKey('INSTAGRAM_BUSINESS_ID', instagramBusinessId.trim());
    }
    const studioSettings = updateStudioSettings({
      language,
      theme,
      activeSystemPromptId,
      activeDesignPromptId,
      imageGenProvider,
      videoGenProvider,
      defaultAspectRatio,
      defaultProductionMode,
      showSocialSafeZoneGuide
    });
    res.json({ success: true, message: 'Configuración guardada', studioSettings });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

app.post('/api/settings/prompts', (req, res) => {
  try {
    const { type, template } = req.body;
    const studioSettings = savePromptTemplate(type, template);
    res.json({ success: true, studioSettings });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

app.delete('/api/settings/prompts/:type/:id', (req, res) => {
  try {
    const { type, id } = req.params;
    const studioSettings = deletePromptTemplate(type, id);
    res.json({ success: true, studioSettings });
  } catch (err) {
    res.status(400).json({ success: false, error: err.message });
  }
});

// SPA fallback
if (fs.existsSync(CLIENT_DIST_PATH)) {
  app.get('*', (req, res) => {
    res.sendFile(path.join(CLIENT_DIST_PATH, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`🎬 Viral Studio Server corriendo en http://localhost:${PORT}`);
  console.log(`📁 Workspace: ${WORKSPACE_ROOT}`);
});
