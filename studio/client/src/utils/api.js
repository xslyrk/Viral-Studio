const BASE_URL = '/api';

export async function fetchApi(endpoint, options = {}) {
  const url = `${BASE_URL}${endpoint}`;
  const headers = {
    ...options.headers,
  };

  if (!(options.body instanceof FormData) && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  const res = await fetch(url, {
    ...options,
    headers,
  });

  if (!res.ok) {
    let errorMsg = `Error ${res.status}: ${res.statusText}`;
    try {
      const errorJson = await res.json();
      if (errorJson.error) errorMsg = errorJson.error;
    } catch {}
    throw new Error(errorMsg);
  }

  return res.json();
}

export const api = {
  // Projects (Brand Hub)
  getProjects: () => fetchApi('/projects'),
  createProject: (name) => fetchApi('/projects', { method: 'POST', body: JSON.stringify({ name }) }),
  getProject: (id) => fetchApi(`/projects/${encodeURIComponent(id)}`),
  updateProject: (id, data) => fetchApi(`/projects/${encodeURIComponent(id)}`, { method: 'PUT', body: JSON.stringify(data) }),

  // Brand Core, Templates, Catalog & Videos
  updateBrandCore: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/brand/core`, { method: 'PUT', body: JSON.stringify(payload) }),
  saveBrandTemplate: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/brand/template`, { method: 'POST', body: JSON.stringify(payload) }),
  replaceBrandBase: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/brand/replace-base`, { method: 'POST', body: JSON.stringify(payload) }),
  saveCatalogItem: (projectId, type, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/catalog/${type}`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteCatalogItem: (projectId, type, itemId) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/catalog/${type}/${encodeURIComponent(itemId)}`, { method: 'DELETE' }),
  createVideo: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/videos`, { method: 'POST', body: JSON.stringify(payload) }),
  selectVideo: (projectId, videoId) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/videos/${encodeURIComponent(videoId)}/select`, { method: 'POST' }),
  deleteVideo: (projectId, videoId) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/videos/${encodeURIComponent(videoId)}`, { method: 'DELETE' }),

  // Autopilot Content Factory & Performance Learning
  discoverAutopilotTopics: (projectId, payload = {}) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/autopilot/discover`, { method: 'POST', body: JSON.stringify(payload) }),
  proposeFromAutopilotSource: (projectId, payload = {}) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/autopilot/propose-from-source`, { method: 'POST', body: JSON.stringify(payload) }),
  scanAutopilotBatch: (projectId, payload = {}) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/autopilot/scan`, { method: 'POST', body: JSON.stringify(payload) }),
  materializeAutopilot: (projectId, payload = {}) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/autopilot/materialize`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteAutopilotProposal: (projectId, proposalId) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/autopilot/queue/${encodeURIComponent(proposalId)}`, { method: 'DELETE' }),
  getPerformanceMemory: (projectId) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/performance-memory`),
  updateVideoPerformance: (projectId, videoId, payload = {}) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/videos/${encodeURIComponent(videoId)}/performance`, { method: 'PUT', body: JSON.stringify(payload) }),
  fetchReelMetrics: (projectId, videoId, payload = {}) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/videos/${encodeURIComponent(videoId)}/fetch-reel-metrics`, { method: 'POST', body: JSON.stringify(payload) }),
  syncInstagramMetrics: (projectId, payload = {}) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/instagram/sync`, { method: 'POST', body: JSON.stringify(payload) }),

  // Stage 1: Brand Strategy Copilot
  copilotChat: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/copilot/chat`, { method: 'POST', body: JSON.stringify(payload) }),
  copilotSynthesize: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/copilot/synthesize`, { method: 'POST', body: JSON.stringify(payload) }),
  copilotCompact: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/copilot/compact`, { method: 'POST', body: JSON.stringify(payload) }),

  // References
  importReferenceLink: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/references/import-link`, { method: 'POST', body: JSON.stringify(payload) }),
  uploadReferenceFile: (projectId, formData) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/references/upload`, { method: 'POST', body: formData }),
  deconstructReference: (projectId, refId) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/references/${encodeURIComponent(refId)}/deconstruct`, {
      method: 'POST'
    }),

  // Stage 2: Script & Voiceover
  optimizeScript: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/script/optimize`, { method: 'POST', body: JSON.stringify(payload) }),
  generateScriptAlternative: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/script/alternative`, { method: 'POST', body: JSON.stringify(payload) }),
  scriptCopilotChat: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/script/chat`, { method: 'POST', body: JSON.stringify(payload) }),
  summarizeScript: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/script/summarize`, { method: 'POST', body: JSON.stringify(payload) }),
  getVoices: () => fetchApi('/voiceover/voices'),
  generateVoiceover: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/voiceover/generate`, { method: 'POST', body: JSON.stringify(payload) }),

  // Stage 3: Formats
  getFormats: () => fetchApi('/formats'),

  // Stage 4: Prompts & Templates
  getPrompts: (params = {}) => {
    const cleanParams = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    );
    const qs = new URLSearchParams(cleanParams).toString();
    return fetchApi(`/prompts?${qs}`);
  },
  toggleFavoritePrompt: (slug) =>
    fetchApi('/prompts/favorites/toggle', { method: 'POST', body: JSON.stringify({ slug }) }),
  savePersonalPrompt: (payload) =>
    fetchApi('/prompts/personal', { method: 'POST', body: JSON.stringify(payload) }),
  optimizePromptStyle: (slug, { force = true, section = 'all' } = {}) =>
    fetchApi(`/prompts/${slug}/optimize`, { method: 'POST', body: JSON.stringify({ force, section }) }),

  // Remotion Dual Templates (Elements & rea-video Scene Templates) + Design Systems
  getRemotionElements: () => fetchApi('/remotion/elements'),
  getRemotionSceneTemplates: () => fetchApi('/remotion/scene-templates'),
  getDesignSystems: () => fetchApi('/remotion/design-systems'),
  applyDesignSystem: (projectId, { designSystemId, scope = 'all' }) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/remotion/apply-design-system`, {
      method: 'POST',
      body: JSON.stringify({ designSystemId, scope })
    }),
  compileSceneTemplate: (slug, { force = false } = {}) =>
    fetchApi(`/remotion/scene-templates/${encodeURIComponent(slug)}/compile`, {
      method: 'POST',
      body: JSON.stringify({ force })
    }),
  detectSceneTemplateElements: (slug) =>
    fetchApi(`/remotion/scene-templates/${encodeURIComponent(slug)}/detected-elements`),
  importSceneTemplateElements: (slug, elements) =>
    fetchApi(`/remotion/scene-templates/${encodeURIComponent(slug)}/import-elements`, {
      method: 'POST',
      body: JSON.stringify({ elements })
    }),
  applySceneTemplate: (projectId, { slug, scope = 'all' }) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/remotion/apply-scene-template`, {
      method: 'POST',
      body: JSON.stringify({ slug, scope })
    }),

  // Stage 5: Assets & SFX
  getSfx: (params = {}) => {
    const clean = Object.fromEntries(
      Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== '')
    );
    const qs = new URLSearchParams(clean).toString();
    return fetchApi(`/sfx?${qs}`);
  },
  reindexSfx: () =>
    fetchApi('/sfx/reindex', { method: 'POST' }),
  harmonizeCompositionSfx: (projectId, payload = {}) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/composition/harmonize-sfx`, {
      method: 'POST',
      body: JSON.stringify(payload)
    }),
  uploadAsset: (projectId, formData, { scope = 'video', targetId = '', ...extra } = {}) => {
    const cleanExtra = Object.fromEntries(
      Object.entries(extra).filter(([, v]) => v !== undefined && v !== null && v !== '')
    );
    const qs = new URLSearchParams({ scope, ...(targetId ? { targetId } : {}), ...cleanExtra }).toString();
    return fetchApi(`/projects/${encodeURIComponent(projectId)}/assets/upload?${qs}`, {
      method: 'POST',
      body: formData
    });
  },

  // Avatar & UGC Studio + Multi-Mode / Multi-Aspect-Ratio
  getAvatars: (projectId) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/avatars`),
  saveAvatar: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/avatars`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteAvatar: (projectId, avatarId) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/avatars/${encodeURIComponent(avatarId)}`, { method: 'DELETE' }),
  saveAvatarMedia: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/avatars/media`, { method: 'POST', body: JSON.stringify(payload) }),
  deleteAvatarMedia: (projectId, mediaId) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/avatars/media/${encodeURIComponent(mediaId)}`, { method: 'DELETE' }),
  generateAvatarPrompts: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/avatars/prompts/generate`, { method: 'POST', body: JSON.stringify(payload) }),
  generateAvatarImage: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/avatars/generate-image`, { method: 'POST', body: JSON.stringify(payload) }),
  applyAvatarStoryboard: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/avatars/apply-storyboard`, { method: 'POST', body: JSON.stringify(payload) }),
  updateVideoProductionSettings: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/video/settings`, { method: 'PUT', body: JSON.stringify(payload) }),

  // Stage 6: Composition & Storyboard
  generateCompositionCode: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/composition/generate`, { method: 'POST', body: JSON.stringify(payload) }),
  saveComposition: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/composition/save`, { method: 'POST', body: JSON.stringify(payload) }),
  rateCompositionScene: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/composition/rate-scene`, { method: 'POST', body: JSON.stringify(payload) }),
  chatCompositionCopilot: (projectId, payload) =>
    fetchApi(`/projects/${encodeURIComponent(projectId)}/composition/chat`, { method: 'POST', body: JSON.stringify(payload) }),

  // 3-Layer Learning Memory (Cerebro IA)
  getLearningMemory: (brandId = null) =>
    fetchApi(`/learning-memory${brandId ? `?brandId=${encodeURIComponent(brandId)}` : ''}`),
  addLearningRule: (payload) =>
    fetchApi('/learning-memory/rules', { method: 'POST', body: JSON.stringify(payload) }),
  updateLearningRule: (ruleId, payload) =>
    fetchApi(`/learning-memory/rules/${encodeURIComponent(ruleId)}`, { method: 'PUT', body: JSON.stringify(payload) }),
  deleteLearningRule: (ruleId) =>
    fetchApi(`/learning-memory/rules/${encodeURIComponent(ruleId)}`, { method: 'DELETE' }),
  consolidateLearningMemory: (payload = {}) =>
    fetchApi('/learning-memory/consolidate', { method: 'POST', body: JSON.stringify(payload) }),
  exportLearningMemoryMd: () =>
    fetchApi('/learning-memory/export-md', { method: 'POST' }),

  // Stage 7: QA & Render
  runLint: (projectId) => fetchApi(`/projects/${encodeURIComponent(projectId)}/qa/lint`, { method: 'POST' }),
  runEarshot: (projectId) => fetchApi(`/projects/${encodeURIComponent(projectId)}/qa/earshot`, { method: 'POST' }),
  runRender: (projectId) => fetchApi(`/projects/${encodeURIComponent(projectId)}/qa/render`, { method: 'POST' }),

  // Settings
  getSettingsStatus: () => fetchApi('/settings/status'),
  saveSettings: (payload) => fetchApi('/settings/save', { method: 'POST', body: JSON.stringify(payload) }),
  saveStudioPromptTemplate: (type, template) =>
    fetchApi('/settings/prompts', { method: 'POST', body: JSON.stringify({ type, template }) }),
  deleteStudioPromptTemplate: (type, id) =>
    fetchApi(`/settings/prompts/${type}/${id}`, { method: 'DELETE' }),
};
