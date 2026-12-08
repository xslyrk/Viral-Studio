import React, { useState, useRef, useEffect, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Target,
  Sparkles,
  Plus,
  Trash2,
  Check,
  ChevronDown,
  ChevronRight,
  Bot,
  Send,
  RefreshCw,
  ArrowRight,
  AlertTriangle,
  ShieldAlert,
  Hash,
  Users,
  Flame,
  X,
  Edit2,
  CheckCircle2,
  Save,
  Layers,
  ArrowLeft,
  Clock,
  Compass,
  Zap,
  Play,
  Film
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';

const MAX_CONTEXT_TOKENS = 16000;

const FALLBACK_INDUSTRY_CATALOG = [
  {
    id: 'wellness-health',
    name: 'Bienestar, Salud Integral y Vida Saludable',
    description: 'Contenido educativo amplio sobre hábitos cotidianos, longevidad, descanso, piel y nutrición basada en evidencia.',
    activeTopics: [
      'Sueño y descanso reparador',
      'Energía celular y fatiga diaria',
      'Piel, colágeno y firmeza Inside-Out',
      'Salud digestiva, microbiota e inflamación',
      'Articulaciones, movilidad y longevidad activa',
      'Lectura de etiquetas y biodisponibilidad',
      'Gestión del estrés urbano y hábitos cotidianos',
      'Mitos vs. ciencia en suplementación y nutrición'
    ],
    notRecommendedTopics: [
      'Rutinas extremas de fisicoculturismo',
      'Dietas restrictivas radicales',
      'Diagnósticos clínicos o patologías médicas',
      'Procedimientos estéticos invasivos',
      'Noticias médicas alarmistas'
    ]
  }
];

const FALLBACK_MIX_PRESETS = [
  {
    id: 'zero-account',
    name: 'Cuenta desde Cero (80/20/0)',
    description: '80% alcance viral amplio + 20% autoridad científica. 0% venta directa hasta construir comunidad.',
    awareness: 80,
    interaction: 0,
    authority: 20,
    conversion: 0
  },
  {
    id: 'organic-only',
    name: 'Solo Contenido (65/15/20/0)',
    description: 'Crecimiento, debate en comentarios y educación de valor sin anuncios de venta.',
    awareness: 65,
    interaction: 15,
    authority: 20,
    conversion: 0
  },
  {
    id: 'balanced-funnel',
    name: 'Equilibrado (50/10/20/20)',
    description: 'Ideal cuando la cuenta ya tiene tracción y combina alcance, autoridad y conversión.',
    awareness: 50,
    interaction: 10,
    authority: 20,
    conversion: 20
  },
  {
    id: 'ads-only',
    name: 'Solo Anuncios (0/0/0/100)',
    description: '100% enfocado en respuesta directa para productos o servicios del catálogo.',
    awareness: 0,
    interaction: 0,
    authority: 0,
    conversion: 100
  }
];

function computeAnatomyBreakdown(totalSec = 30) {
  const safe = Math.max(10, Math.min(180, Math.round(Number(totalSec) || 30)));
  if (safe === 40) return { hook: 3, problem: 12, mechanism: 15, cta: 10 };
  const hook = safe <= 20 ? 2 : 3;
  const rem = Math.max(6, safe - hook);
  let problem = Math.max(2, Math.round(rem * 0.3243));
  let mechanism = Math.max(2, Math.round(rem * 0.4054));
  if (hook + problem + mechanism > safe - 2) {
    mechanism = Math.max(2, safe - hook - problem - 2);
    if (hook + problem + mechanism > safe - 2) {
      problem = Math.max(2, safe - hook - mechanism - 2);
    }
  }
  const cta = Math.max(2, safe - hook - problem - mechanism);
  return { hook, problem, mechanism, cta };
}

function pickComparableStrategy(s = {}) {
  const msg = s.brandMessage || {};
  return {
    productName: (s.productName || '').trim(),
    productDescription: (s.productDescription || '').trim(),
    uniqueMechanism: (s.uniqueMechanism || '').trim(),
    brandMessage: {
      why: (msg.why || '').trim(),
      coreMessage: (msg.coreMessage || '').trim(),
      mission: (msg.mission || '').trim(),
      vision: (msg.vision || '').trim(),
      values: Array.isArray(msg.values) ? msg.values : [],
      voicePersonality: (msg.voicePersonality || '').trim(),
      commonEnemy: (msg.commonEnemy || '').trim(),
      pillars: Array.isArray(msg.pillars) ? msg.pillars : []
    },
    contentRadar: s.contentRadar || null,
    niches: s.niches || [],
    audiences: s.audiences || [],
    rules: {
      include: s.rules?.include || [],
      avoid: s.rules?.avoid || []
    }
  };
}

export default function Stage1Research({
  project,
  onUpdateProject,
  onProjectSynced,
  stageModelConfig,
  libraryBundle,
  onNextStage
}) {
  const brand = project.brandStrategy || {
    productName: project.name || '',
    productDescription: '',
    uniqueMechanism: '',
    brandMessage: {
      why: '',
      coreMessage: '',
      mission: '',
      vision: '',
      values: [],
      voicePersonality: '',
      commonEnemy: '',
      pillars: []
    },
    niches: [],
    audiences: [],
    rules: { include: [], avoid: [] },
    chatThreads: { message: [], niches: [], audiences: [], pains: [], rules: [] }
  };
  const brandMessage = brand.brandMessage || {
    why: '',
    coreMessage: '',
    mission: '',
    vision: '',
    values: [],
    voicePersonality: '',
    commonEnemy: '',
    pillars: []
  };

  const industryCatalog =
    Array.isArray(libraryBundle?.industryCatalog) && libraryBundle.industryCatalog.length > 0
      ? libraryBundle.industryCatalog
      : FALLBACK_INDUSTRY_CATALOG;

  const mixPresets =
    Array.isArray(libraryBundle?.objectiveMixPresets) && libraryBundle.objectiveMixPresets.length > 0
      ? libraryBundle.objectiveMixPresets
      : FALLBACK_MIX_PRESETS;

  const defaultIndustry = industryCatalog[0] || FALLBACK_INDUSTRY_CATALOG[0];
  const contentRadar = {
    industryId: brand.contentRadar?.industryId || defaultIndustry.id,
    industryName: brand.contentRadar?.industryName || defaultIndustry.name,
    activeTopics: Array.isArray(brand.contentRadar?.activeTopics)
      ? brand.contentRadar.activeTopics
      : defaultIndustry.activeTopics,
    notRecommendedTopics: Array.isArray(brand.contentRadar?.notRecommendedTopics)
      ? brand.contentRadar.notRecommendedTopics
      : defaultIndustry.notRecommendedTopics,
    objectiveMix: {
      presetId: brand.contentRadar?.objectiveMix?.presetId || 'zero-account',
      awareness: Number(brand.contentRadar?.objectiveMix?.awareness ?? 80),
      interaction: Number(brand.contentRadar?.objectiveMix?.interaction ?? 0),
      authority: Number(brand.contentRadar?.objectiveMix?.authority ?? 20),
      conversion: Number(brand.contentRadar?.objectiveMix?.conversion ?? 0)
    },
    weeklyCadence: Number(brand.contentRadar?.weeklyCadence) || 7,
    targetDurationMode: brand.contentRadar?.targetDurationMode === 'fixed' ? 'fixed' : 'adaptive',
    targetDurationSeconds: Number(brand.contentRadar?.targetDurationSeconds) || 30
  };

  const mixSum =
    contentRadar.objectiveMix.awareness +
    contentRadar.objectiveMix.interaction +
    contentRadar.objectiveMix.authority +
    contentRadar.objectiveMix.conversion;
  const anatomyBreakdown = computeAnatomyBreakdown(contentRadar.targetDurationSeconds);

  const isBrandModified = useMemo(() => {
    if (!project.baseBrandStrategy) return false;
    return (
      JSON.stringify(pickComparableStrategy(brand)) !==
      JSON.stringify(pickComparableStrategy(project.baseBrandStrategy))
    );
  }, [brand, project.baseBrandStrategy]);

  // Active niche and audiences filtered by active niche
  const activeNicheObj = (brand.niches || []).find(n => n.selected) || (brand.niches || [])[0];
  const currentNicheAudiences = (brand.audiences || []).filter(a => a.nicheId === activeNicheObj?.id);
  const activeAudiencesList = currentNicheAudiences.filter(a => a.selected);
  const selectedPainsCount = activeAudiencesList.reduce((acc, a) =>
    acc + (a.pains || []).filter(p => p.selected).length, 0
  );
  const totalRulesCount = (brand.rules?.include?.length || 0) + (brand.rules?.avoid?.length || 0);
  const hasBrandMessage = Boolean((brandMessage.why || '').trim() || (brandMessage.coreMessage || '').trim());

  // Left segmented tabs: 'message' | 'niches' | 'audiences' | 'rules' | 'radar'
  const [activeLeftTab, setActiveLeftTab] = useState('message');

  // Active topic for Copilot chat: 'message' | 'niches' | 'audiences' | 'pains' | 'rules' | 'radar'
  const [activeTopic, setActiveTopic] = useState('message');

  // Inline editing product info
  const [isEditingProduct, setIsEditingProduct] = useState(false);
  const [editProductName, setEditProductName] = useState(brand.productName || project.name || '');
  const [editProductDesc, setEditProductDesc] = useState(brand.productDescription || '');

  // Multi-chat threads management
  const topicThreads = brand.chatThreads?.[activeTopic] || [];
  const [activeThreadIndex, setActiveThreadIndex] = useState(0);
  const currentThread = topicThreads[activeThreadIndex] || {
    id: 'thread-1',
    title: 'Chat 1',
    messages: [
      {
        role: 'assistant',
        content: `Hola! Soy tu Estratega IA para **${brand.productName || project.name}**.\n\nEstoy sintonizado en **${
          activeTopic === 'message' ? 'Mensaje de Marca & El Por Qué (Propósito Central)' :
          activeTopic === 'radar' ? 'Rubro General, Topics Activos vs. No Recomendados y Mix de Objetivos' :
          activeTopic === 'niches' ? 'Nichos y Mercados' :
          activeTopic === 'audiences' ? `Audiencias Objetivo para "${activeNicheObj?.name || 'General'}"` :
          activeTopic === 'pains' ? `Puntos de Dolor para "${activeNicheObj?.name || 'General'}"` : 'Reglas y Consideraciones'
        }**.\n\nPuedes ping-ponear ideas conmigo, definir el Por Qué de tu marca o usar el botón **"Sintetizar y Agregar Todos"** para cargarlo al panel izquierdo.`
      }
    ],
    tokenCount: 150
  };

  // Chat message input
  const [chatInput, setChatInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const [isCompacting, setIsCompacting] = useState(false);
  const chatBottomRef = useRef(null);

  // Manual inputs for left column
  const [newPillarText, setNewPillarText] = useState('');
  const [newValueText, setNewValueText] = useState('');
  const [newNicheName, setNewNicheName] = useState('');
  const [newAudienceName, setNewAudienceName] = useState('');
  const [newRuleInclude, setNewRuleInclude] = useState('');
  const [newRuleAvoid, setNewRuleAvoid] = useState('');
  const [newTopicText, setNewTopicText] = useState('');
  const [newTopicTarget, setNewTopicTarget] = useState('active'); // 'active' | 'notRec'
  const [expandedAudiences, setExpandedAudiences] = useState({});

  // Autopilot Content Factory states
  const [batchCount, setBatchCount] = useState(1);
  const [forcedObjective, setForcedObjective] = useState('auto');
  const [customYoutubeUrl, setCustomYoutubeUrl] = useState('');
  const [customQuery, setCustomQuery] = useState('');
  const [isScanningAutopilot, setIsScanningAutopilot] = useState(false);
  const [isMaterializing, setIsMaterializing] = useState(false);
  const [expandedProposalIds, setExpandedProposalIds] = useState({});
  const [selectedProposalIds, setSelectedProposalIds] = useState([]);

  // Brand Template Save & Replace Base states
  const [isSavingTemplatePrompt, setIsSavingTemplatePrompt] = useState(false);
  const [newTemplateName, setNewTemplateName] = useState('');
  const [isSyncingBrand, setIsSyncingBrand] = useState(false);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentThread.messages]);

  // Context token calculation
  const totalTokens = currentThread.tokenCount ||
    currentThread.messages.reduce((acc, m) => acc + Math.round((m.content || '').length / 4), 0);
  const contextPercentage = Math.min(100, Math.round((totalTokens / MAX_CONTEXT_TOKENS) * 100));
  const isContextCritical = contextPercentage >= 80;

  // -------------------------------------------------------------
  // Left Side Handlers (Manual Editing & Toggles)
  // -------------------------------------------------------------
  const handleUpdateBrand = (updatedBrand) => {
    onUpdateProject({
      ...project,
      brandStrategy: updatedBrand
    });
  };

  const handleSaveProductInfo = (e) => {
    e?.preventDefault();
    handleUpdateBrand({
      ...brand,
      productName: editProductName.trim() || project.name,
      productDescription: editProductDesc.trim()
    });
    setIsEditingProduct(false);
    toast.success('Información del producto actualizada');
  };

  const handleSelectLeftTab = (tab) => {
    setActiveLeftTab(tab);
    if (tab === 'message') setActiveTopic('message');
    if (tab === 'radar') setActiveTopic('radar');
    if (tab === 'niches') setActiveTopic('niches');
    if (tab === 'audiences') setActiveTopic('audiences');
    if (tab === 'rules') setActiveTopic('rules');
    setActiveThreadIndex(0);
  };

  const handleSelectCopilotTopic = (topic) => {
    setActiveTopic(topic);
    if (topic === 'message') setActiveLeftTab('message');
    if (topic === 'radar') setActiveLeftTab('radar');
    if (topic === 'niches') setActiveLeftTab('niches');
    if (topic === 'audiences' || topic === 'pains') setActiveLeftTab('audiences');
    if (topic === 'rules') setActiveLeftTab('rules');
    setActiveThreadIndex(0);
  };

  // Rubro General, Transfer List de Topics, Mix de Objetivos & Duración
  const handleUpdateContentRadar = (patch) => {
    handleUpdateBrand({
      ...brand,
      contentRadar: {
        ...contentRadar,
        ...patch
      }
    });
  };

  const handleSelectIndustry = (industryId) => {
    if (industryId === 'custom') {
      handleUpdateContentRadar({
        industryId: 'custom',
        industryName: contentRadar.industryId === 'custom' ? contentRadar.industryName : 'Rubro Personalizado'
      });
      return;
    }
    const found = industryCatalog.find((ind) => ind.id === industryId);
    if (!found) return;
    handleUpdateContentRadar({
      industryId: found.id,
      industryName: found.name,
      activeTopics: [...found.activeTopics],
      notRecommendedTopics: [...found.notRecommendedTopics]
    });
    toast.success(`Rubro "${found.name}" cargado con ${found.activeTopics.length} topics activos y ${found.notRecommendedTopics.length} en pausa.`);
  };

  const handleMoveTopic = (topicText, direction) => {
    if (direction === 'toNotRec') {
      handleUpdateContentRadar({
        activeTopics: contentRadar.activeTopics.filter((t) => t !== topicText),
        notRecommendedTopics: Array.from(new Set([...contentRadar.notRecommendedTopics, topicText]))
      });
    } else {
      handleUpdateContentRadar({
        notRecommendedTopics: contentRadar.notRecommendedTopics.filter((t) => t !== topicText),
        activeTopics: Array.from(new Set([...contentRadar.activeTopics, topicText]))
      });
    }
  };

  const handleRemoveTopic = (topicText, column) => {
    if (column === 'active') {
      handleUpdateContentRadar({
        activeTopics: contentRadar.activeTopics.filter((t) => t !== topicText)
      });
    } else {
      handleUpdateContentRadar({
        notRecommendedTopics: contentRadar.notRecommendedTopics.filter((t) => t !== topicText)
      });
    }
  };

  const handleAddCustomTopic = (e) => {
    e?.preventDefault();
    const clean = newTopicText.trim();
    if (!clean) return;
    if (newTopicTarget === 'active') {
      handleUpdateContentRadar({
        activeTopics: Array.from(new Set([...contentRadar.activeTopics, clean])),
        notRecommendedTopics: contentRadar.notRecommendedTopics.filter((t) => t !== clean)
      });
      toast.success(`Topic "${clean}" agregado a Activos`);
    } else {
      handleUpdateContentRadar({
        notRecommendedTopics: Array.from(new Set([...contentRadar.notRecommendedTopics, clean])),
        activeTopics: contentRadar.activeTopics.filter((t) => t !== clean)
      });
      toast.info(`Topic "${clean}" marcado como No recomendado`);
    }
    setNewTopicText('');
  };

  const handleApplyMixPreset = (preset) => {
    handleUpdateContentRadar({
      objectiveMix: {
        presetId: preset.id,
        awareness: preset.awareness,
        interaction: preset.interaction,
        authority: preset.authority,
        conversion: preset.conversion
      }
    });
    toast.success(`Preset "${preset.name}" aplicado`);
  };

  const handleChangeMixField = (field, rawVal) => {
    const val = Math.max(0, Math.min(100, Math.round(Number(rawVal) || 0)));
    handleUpdateContentRadar({
      objectiveMix: {
        ...contentRadar.objectiveMix,
        presetId: 'custom',
        [field]: val
      }
    });
  };

  const handleNormalizeMixTo100 = () => {
    const { awareness, interaction, authority, conversion } = contentRadar.objectiveMix;
    const sum = awareness + interaction + authority + conversion;
    if (sum <= 0) {
      handleUpdateContentRadar({
        objectiveMix: { presetId: 'zero-account', awareness: 80, interaction: 0, authority: 20, conversion: 0 }
      });
      return;
    }
    const keys = ['awareness', 'interaction', 'authority', 'conversion'];
    const rawVals = keys.map((k) => (contentRadar.objectiveMix[k] / sum) * 100);
    const floored = rawVals.map((v) => Math.floor(v));
    let diff = 100 - floored.reduce((a, b) => a + b, 0);
    const order = rawVals
      .map((v, idx) => ({ idx, frac: v - floored[idx] }))
      .sort((a, b) => b.frac - a.frac);
    for (let i = 0; i < diff; i++) {
      floored[order[i % order.length].idx] += 1;
    }
    handleUpdateContentRadar({
      objectiveMix: {
        ...contentRadar.objectiveMix,
        presetId: 'custom',
        awareness: floored[0],
        interaction: floored[1],
        authority: floored[2],
        conversion: floored[3]
      }
    });
    toast.success('Mix reajustado proporcionalmente al 100%');
  };

  // Autopilot Factory Handlers
  const autopilotSources = {
    enablePubmed: contentRadar.sources?.enablePubmed !== false,
    enableRss: contentRadar.sources?.enableRss !== false,
    enableYoutube: contentRadar.sources?.enableYoutube !== false,
    ...(contentRadar.sources || {})
  };

  const handleToggleAutopilotSource = (sourceKey) => {
    handleUpdateContentRadar({
      sources: {
        ...autopilotSources,
        [sourceKey]: !autopilotSources[sourceKey]
      }
    });
  };

  const handleScanAutopilotBatch = async () => {
    setIsScanningAutopilot(true);
    const isFixedMode = contentRadar.targetDurationMode === 'fixed';
    const durParam = isFixedMode ? contentRadar.targetDurationSeconds : 'auto';
    const toastId = toast.loading(
      `Escaneando fuentes y generando ${batchCount} ${batchCount === 1 ? 'propuesta' : 'propuestas'} (${isFixedMode ? `${durParam}s fijos` : 'duración adaptativa por objetivo'})...`
    );
    try {
      const res = await api.scanAutopilotBatch(project.id, {
        count: batchCount,
        forcedObjective,
        targetDurationSeconds: durParam,
        customYoutubeUrl: customYoutubeUrl.trim(),
        customQuery: customQuery.trim(),
        sources: autopilotSources,
        model: stageModelConfig?.model || 'Gemini 4 Orchestrator',
        reasoning: stageModelConfig?.reasoning || 'High'
      });
      if (res.project && onProjectSynced) {
        onProjectSynced(res.project);
      }
      const newIds = (res.proposals || []).map((p) => p.id);
      setSelectedProposalIds((prev) => Array.from(new Set([...prev, ...newIds])));
      const sUsed = res.sourcesUsed || {};
      toast.success(
        `¡Lote listo! ${res.proposals?.length || 0} ${res.proposals?.length === 1 ? 'propuesta' : 'propuestas'} (PubMed: ${sUsed.pubmed || 0}, RSS: ${sUsed.rss || 0}, YT: ${sUsed.youtube || 0})`,
        { id: toastId }
      );
    } catch (err) {
      toast.error(`Error escaneando fuentes: ${err.message}`, { id: toastId });
    } finally {
      setIsScanningAutopilot(false);
    }
  };

  const handleToggleProposalSelection = (proposalId) => {
    setSelectedProposalIds((prev) =>
      prev.includes(proposalId) ? prev.filter((id) => id !== proposalId) : [...prev, proposalId]
    );
  };

  const handleMaterializeProposals = async (proposalIds = []) => {
    setIsMaterializing(true);
    const toastId = toast.loading('Creando videos con guión y composición Remotion...');
    try {
      const res = await api.materializeAutopilot(project.id, { proposalIds });
      if (res.project && onProjectSynced) {
        onProjectSynced(res.project);
      }
      if (Array.isArray(proposalIds) && proposalIds.length > 0) {
        setSelectedProposalIds((prev) => prev.filter((id) => !proposalIds.includes(id)));
      } else {
        setSelectedProposalIds([]);
      }
      const createdCount = res.createdVideos?.length || 0;
      toast.success(`¡${createdCount} ${createdCount === 1 ? 'video creado' : 'videos creados'} y listos en Etapa 2!`, { id: toastId });
    } catch (err) {
      toast.error(`Error creando videos: ${err.message}`, { id: toastId });
    } finally {
      setIsMaterializing(false);
    }
  };

  const handleOpenCreatedVideo = async (videoId) => {
    if (!videoId) return;
    try {
      const res = await api.selectVideo(project.id, videoId);
      if (res.project && onProjectSynced) {
        onProjectSynced(res.project);
      }
      if (onNextStage) onNextStage();
    } catch (err) {
      toast.error(`Error abriendo video: ${err.message}`);
    }
  };

  const handleDeleteAutopilotProp = async (proposalId) => {
    try {
      const res = await api.deleteAutopilotProposal(project.id, proposalId);
      if (res.project && onProjectSynced) {
        onProjectSynced(res.project);
      }
    } catch (err) {
      toast.error(`Error actualizando cola: ${err.message}`);
    }
  };

  // Mensaje de Marca & Por Qué
  const handleUpdateBrandMessage = (field, value) => {
    handleUpdateBrand({
      ...brand,
      brandMessage: {
        ...brandMessage,
        [field]: value
      }
    });
  };

  const handleAddPillar = (e) => {
    e?.preventDefault();
    if (!newPillarText.trim()) return;
    handleUpdateBrand({
      ...brand,
      brandMessage: {
        ...brandMessage,
        pillars: [...(brandMessage.pillars || []), newPillarText.trim()]
      }
    });
    setNewPillarText('');
    toast.success('Pilar narrativo agregado');
  };

  const handleRemovePillar = (idx) => {
    handleUpdateBrand({
      ...brand,
      brandMessage: {
        ...brandMessage,
        pillars: (brandMessage.pillars || []).filter((_, i) => i !== idx)
      }
    });
  };

  const handleAddValue = (e) => {
    e?.preventDefault();
    if (!newValueText.trim()) return;
    handleUpdateBrand({
      ...brand,
      brandMessage: {
        ...brandMessage,
        values: [...(brandMessage.values || []), newValueText.trim()]
      }
    });
    setNewValueText('');
    toast.success('Valor agregado');
  };

  const handleRemoveValue = (idx) => {
    handleUpdateBrand({
      ...brand,
      brandMessage: {
        ...brandMessage,
        values: (brandMessage.values || []).filter((_, i) => i !== idx)
      }
    });
  };

  const handleSaveAsNewBrandTemplate = async (e) => {
    e?.preventDefault();
    const tplName = newTemplateName.trim() || `Plantilla ${(project.brandTemplates?.length || 0) + 1}`;
    setIsSyncingBrand(true);
    try {
      const res = await api.saveBrandTemplate(project.id, {
        name: tplName,
        brandStrategy: brand
      });
      if (res.project && onProjectSynced) {
        onProjectSynced(res.project);
      }
      setIsSavingTemplatePrompt(false);
      setNewTemplateName('');
      toast.success(`Guardado como plantilla de marca "${tplName}"`);
    } catch (err) {
      toast.error(`Error guardando plantilla: ${err.message}`);
    } finally {
      setIsSyncingBrand(false);
    }
  };

  const handleReplaceBrandBase = async () => {
    setIsSyncingBrand(true);
    try {
      const res = await api.replaceBrandBase(project.id, {
        brandStrategy: brand,
        targetType: project.activeVideo?.targetType || 'content',
        targetId: project.activeVideo?.targetId || null
      });
      if (res.project && onProjectSynced) {
        onProjectSynced(res.project);
      }
      toast.success('Base de la marca reemplazada con esta configuración');
    } catch (err) {
      toast.error(`Error reemplazando base: ${err.message}`);
    } finally {
      setIsSyncingBrand(false);
    }
  };

  const handleApplyBrandTemplate = (templateId) => {
    if (!templateId) return;
    const tpl = (project.brandTemplates || []).find((t) => t.id === templateId);
    if (!tpl?.brandStrategy) return;
    handleUpdateBrand({
      ...brand,
      ...tpl.brandStrategy,
      chatThreads: brand.chatThreads
    });
    toast.success(`Plantilla "${tpl.name}" aplicada a este video`);
  };

  // Nichos
  const handleAddNiche = (e) => {
    e?.preventDefault();
    if (!newNicheName.trim()) return;
    const newNiche = {
      id: `niche-${Date.now()}`,
      name: newNicheName.trim(),
      selected: (brand.niches || []).length === 0
    };
    handleUpdateBrand({
      ...brand,
      niches: [...(brand.niches || []), newNiche]
    });
    setNewNicheName('');
    toast.success(`Nicho "${newNiche.name}" agregado`);
  };

  const handleSelectNiche = (nicheId) => {
    const updatedNiches = (brand.niches || []).map(n => ({
      ...n,
      selected: n.id === nicheId
    }));
    handleUpdateBrand({
      ...brand,
      niches: updatedNiches
    });
    const selected = updatedNiches.find(n => n.id === nicheId);
    toast.info(`Nicho activo: "${selected?.name}"`);
  };

  const handleRemoveNiche = (nicheId, e) => {
    e?.stopPropagation();
    const filtered = (brand.niches || []).filter(n => n.id !== nicheId);
    if (filtered.length > 0 && !filtered.some(n => n.selected)) {
      filtered[0].selected = true;
    }
    handleUpdateBrand({
      ...brand,
      niches: filtered
    });
    toast.info('Nicho eliminado');
  };

  // Audiencias & Dolores
  const handleAddAudience = (e) => {
    e?.preventDefault();
    if (!newAudienceName.trim()) return;
    if (!activeNicheObj) {
      toast.error('Selecciona o crea un nicho primero');
      return;
    }
    const newAud = {
      id: `aud-${Date.now()}`,
      name: newAudienceName.trim(),
      nicheId: activeNicheObj.id,
      selected: currentNicheAudiences.length === 0,
      pains: [
        { id: `p-${Date.now()}-1`, text: 'Punto de dolor inicial...', selected: true }
      ]
    };
    handleUpdateBrand({
      ...brand,
      audiences: [...(brand.audiences || []), newAud]
    });
    setNewAudienceName('');
    setExpandedAudiences(prev => ({ ...prev, [newAud.id]: true }));
    toast.success(`Audiencia agregada para "${activeNicheObj.name}"`);
  };

  const handleToggleAudienceSelect = (audId) => {
    const updated = (brand.audiences || []).map(a => {
      if (a.id === audId) return { ...a, selected: !a.selected };
      return a;
    });
    handleUpdateBrand({ ...brand, audiences: updated });
  };

  const handleEditAudienceName = (audId, newName) => {
    const updated = (brand.audiences || []).map(a => {
      if (a.id === audId) return { ...a, name: newName };
      return a;
    });
    handleUpdateBrand({ ...brand, audiences: updated });
  };

  const handleRemoveAudience = (audId) => {
    const updated = (brand.audiences || []).filter(a => a.id !== audId);
    handleUpdateBrand({ ...brand, audiences: updated });
    toast.info('Audiencia eliminada');
  };

  // Dolores (Pains)
  const handleAddPain = (audId) => {
    const updated = (brand.audiences || []).map(a => {
      if (a.id === audId) {
        const newPain = {
          id: `p-${Date.now()}`,
          text: 'Nuevo dolor específico...',
          selected: true
        };
        return { ...a, pains: [...(a.pains || []), newPain] };
      }
      return a;
    });
    handleUpdateBrand({ ...brand, audiences: updated });
  };

  const handleTogglePainSelect = (audId, painId) => {
    const updated = (brand.audiences || []).map(a => {
      if (a.id === audId) {
        const updatedPains = (a.pains || []).map(p => {
          if (p.id === painId) return { ...p, selected: !p.selected };
          return p;
        });
        return { ...a, pains: updatedPains };
      }
      return a;
    });
    handleUpdateBrand({ ...brand, audiences: updated });
  };

  const handleEditPainText = (audId, painId, newText) => {
    const updated = (brand.audiences || []).map(a => {
      if (a.id === audId) {
        const updatedPains = (a.pains || []).map(p => {
          if (p.id === painId) return { ...p, text: newText };
          return p;
        });
        return { ...a, pains: updatedPains };
      }
      return a;
    });
    handleUpdateBrand({ ...brand, audiences: updated });
  };

  const handleRemovePain = (audId, painId) => {
    const updated = (brand.audiences || []).map(a => {
      if (a.id === audId) {
        return { ...a, pains: (a.pains || []).filter(p => p.id !== painId) };
      }
      return a;
    });
    handleUpdateBrand({ ...brand, audiences: updated });
  };

  // Reglas (Rules)
  const handleAddRuleInclude = (e) => {
    e?.preventDefault();
    if (!newRuleInclude.trim()) return;
    const currentRules = brand.rules || { include: [], avoid: [] };
    handleUpdateBrand({
      ...brand,
      rules: {
        ...currentRules,
        include: [...(currentRules.include || []), newRuleInclude.trim()]
      }
    });
    setNewRuleInclude('');
    toast.success('Regla obligatoria agregada');
  };

  const handleRemoveRuleInclude = (idx) => {
    const currentRules = brand.rules || { include: [], avoid: [] };
    handleUpdateBrand({
      ...brand,
      rules: {
        ...currentRules,
        include: (currentRules.include || []).filter((_, i) => i !== idx)
      }
    });
  };

  const handleAddRuleAvoid = (e) => {
    e?.preventDefault();
    if (!newRuleAvoid.trim()) return;
    const currentRules = brand.rules || { include: [], avoid: [] };
    handleUpdateBrand({
      ...brand,
      rules: {
        ...currentRules,
        avoid: [...(currentRules.avoid || []), newRuleAvoid.trim()]
      }
    });
    setNewRuleAvoid('');
    toast.success('Restricción prohibida agregada');
  };

  const handleRemoveRuleAvoid = (idx) => {
    const currentRules = brand.rules || { include: [], avoid: [] };
    handleUpdateBrand({
      ...brand,
      rules: {
        ...currentRules,
        avoid: (currentRules.avoid || []).filter((_, i) => i !== idx)
      }
    });
  };

  // -------------------------------------------------------------
  // Right Side Handlers (Copilot AI & Multi-Chat)
  // -------------------------------------------------------------
  const handleSendMessage = async (e) => {
    e?.preventDefault();
    if (!chatInput.trim() || isSending) return;

    const userText = chatInput.trim();
    setChatInput('');

    const newMessages = [
      ...currentThread.messages,
      { role: 'user', content: userText }
    ];

    const updatedThread = {
      ...currentThread,
      messages: newMessages,
      tokenCount: Math.round(totalTokens + userText.length / 4)
    };
    updateCurrentThread(updatedThread);

    setIsSending(true);
    try {
      const res = await api.copilotChat(project.id, {
        topic: activeTopic,
        threadHistory: newMessages,
        userMessage: userText,
        activeNicheId: activeNicheObj?.id,
        model: stageModelConfig?.model || 'Gemini 4 Orchestrator',
        reasoning: stageModelConfig?.reasoning || 'High'
      });

      const replyContent =
        res.reply ||
        res.response?.content ||
        'Entendido. ¿Deseas sintetizar estos hallazgos hacia el panel izquierdo?';
      const finalMessages = [
        ...newMessages,
        { role: 'assistant', content: replyContent }
      ];

      updateCurrentThread({
        ...currentThread,
        messages: finalMessages,
        tokenCount: Math.round(updatedThread.tokenCount + replyContent.length / 4)
      });
    } catch (err) {
      toast.error(`Error en Copiloto IA: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  };

  const handleSynthesizeAndApply = async () => {
    setIsSynthesizing(true);
    const toastId = toast.loading(`Sintetizando elementos para "${activeTopic}"...`);
    try {
      const res = await api.copilotSynthesize(project.id, {
        topic: activeTopic,
        threadHistory: currentThread.messages,
        activeNicheId: activeNicheObj?.id,
        model: stageModelConfig?.model || 'Gemini 4 Orchestrator'
      });

      const synthesis = res.synthesis || {};
      let itemsAddedCount = 0;

      if (synthesis.type === 'message' && synthesis.items) {
        const msgData = synthesis.items;
        const mergedPillars = Array.from(
          new Set([...(brandMessage.pillars || []), ...(Array.isArray(msgData.pillars) ? msgData.pillars : [])])
        );
        const mergedValues = Array.from(
          new Set([...(brandMessage.values || []), ...(Array.isArray(msgData.values) ? msgData.values : [])])
        );
        handleUpdateBrand({
          ...brand,
          brandMessage: {
            ...brandMessage,
            why: msgData.why || brandMessage.why || '',
            coreMessage: msgData.coreMessage || brandMessage.coreMessage || '',
            mission: msgData.mission || brandMessage.mission || '',
            vision: msgData.vision || brandMessage.vision || '',
            values: mergedValues,
            voicePersonality: msgData.voicePersonality || brandMessage.voicePersonality || '',
            commonEnemy: msgData.commonEnemy || brandMessage.commonEnemy || '',
            pillars: mergedPillars
          }
        });
        itemsAddedCount =
          (msgData.why ? 1 : 0) +
          (msgData.coreMessage ? 1 : 0) +
          (msgData.mission ? 1 : 0) +
          (msgData.vision ? 1 : 0) +
          (Array.isArray(msgData.values) ? msgData.values.length : 0) +
          (Array.isArray(msgData.pillars) ? msgData.pillars.length : 0);
      } else if (synthesis.type === 'niches' && Array.isArray(synthesis.items)) {
        const existingNames = (brand.niches || []).map(n => n.name.toLowerCase());
        const toAdd = synthesis.items
          .filter(item => !existingNames.includes(item.name.toLowerCase()))
          .map((item, idx) => ({
            id: `niche-${Date.now()}-${idx}`,
            name: item.name,
            selected: idx === 0 && (brand.niches || []).length === 0
          }));

        if (toAdd.length > 0) {
          handleUpdateBrand({
            ...brand,
            niches: [...(brand.niches || []), ...toAdd]
          });
          itemsAddedCount = toAdd.length;
        }
      } else if (synthesis.type === 'audiences' && Array.isArray(synthesis.items)) {
        if (!activeNicheObj) {
          toast.error('Selecciona o crea un nicho primero');
          return;
        }
        const toAdd = synthesis.items.map((item, idx) => ({
          id: `aud-${Date.now()}-${idx}`,
          name: item.name,
          nicheId: activeNicheObj.id,
          selected: idx === 0 && currentNicheAudiences.length === 0,
          pains: (item.pains || []).map((pText, pIdx) => ({
            id: `p-${Date.now()}-${idx}-${pIdx}`,
            text: pText,
            selected: true
          }))
        }));

        handleUpdateBrand({
          ...brand,
          audiences: [...(brand.audiences || []), ...toAdd]
        });
        itemsAddedCount = toAdd.length;
      } else if (synthesis.type === 'pains' && Array.isArray(synthesis.items)) {
        const targetAudience = currentNicheAudiences.find(a => a.selected) || currentNicheAudiences[0];
        if (targetAudience) {
          const toAddPains = synthesis.items.map((item, idx) => ({
            id: `p-${Date.now()}-${idx}`,
            text: item.text,
            selected: true
          }));
          const updatedAudiences = (brand.audiences || []).map(a => {
            if (a.id === targetAudience.id) {
              return { ...a, pains: [...(a.pains || []), ...toAddPains] };
            }
            return a;
          });
          handleUpdateBrand({ ...brand, audiences: updatedAudiences });
          itemsAddedCount = toAddPains.length;
        } else {
          toast.warning(`Crea primero una audiencia para el nicho "${activeNicheObj?.name || ''}"`);
        }
      } else if (synthesis.type === 'radar' && synthesis.items) {
        const radarData = synthesis.items;
        const nextActive = Array.from(
          new Set([
            ...contentRadar.activeTopics,
            ...(Array.isArray(radarData.activeTopics) ? radarData.activeTopics : [])
          ])
        );
        const nextNotRec = Array.from(
          new Set([
            ...contentRadar.notRecommendedTopics,
            ...(Array.isArray(radarData.notRecommendedTopics) ? radarData.notRecommendedTopics : [])
          ])
        ).filter((t) => !nextActive.includes(t));

        handleUpdateContentRadar({
          industryName: radarData.industryName || contentRadar.industryName,
          activeTopics: nextActive,
          notRecommendedTopics: nextNotRec
        });
        itemsAddedCount =
          (Array.isArray(radarData.activeTopics) ? radarData.activeTopics.length : 0) +
          (Array.isArray(radarData.notRecommendedTopics) ? radarData.notRecommendedTopics.length : 0);
      } else if (synthesis.type === 'rules' && synthesis.items) {
        const currentRules = brand.rules || { include: [], avoid: [] };
        const newInclude = Array.from(new Set([...(currentRules.include || []), ...(synthesis.items.include || [])]));
        const newAvoid = Array.from(new Set([...(currentRules.avoid || []), ...(synthesis.items.avoid || [])]));

        handleUpdateBrand({
          ...brand,
          rules: { include: newInclude, avoid: newAvoid }
        });
        itemsAddedCount = (synthesis.items.include?.length || 0) + (synthesis.items.avoid?.length || 0);
      }

      toast.success(
        itemsAddedCount > 0
          ? `¡Se sintetizaron y agregaron ${itemsAddedCount} elementos correctamente al panel izquierdo!`
          : 'Se sincronizó el contenido con el panel izquierdo.',
        { id: toastId }
      );
    } catch (err) {
      toast.error(`Error al sintetizar: ${err.message}`, { id: toastId });
    } finally {
      setIsSynthesizing(false);
    }
  };

  const handleCompactChat = async () => {
    setIsCompacting(true);
    const toastId = toast.loading('Compactando resumen y renovando ventana de contexto...');
    try {
      const res = await api.copilotCompact(project.id, {
        topic: activeTopic,
        threadHistory: currentThread.messages,
        model: stageModelConfig?.model || 'Gemini 4 Orchestrator'
      });

      const newThread = res.result?.newThread;
      if (newThread) {
        const currentThreads = brand.chatThreads?.[activeTopic] || [];
        const updatedThreads = [...currentThreads, newThread];
        const updatedBrand = {
          ...brand,
          chatThreads: {
            ...(brand.chatThreads || {}),
            [activeTopic]: updatedThreads
          }
        };
        handleUpdateBrand(updatedBrand);
        setActiveThreadIndex(updatedThreads.length - 1);
        toast.success('Contexto compactado exitosamente en un nuevo chat limpio', { id: toastId });
      }
    } catch (err) {
      toast.error(`Error al compactar: ${err.message}`, { id: toastId });
    } finally {
      setIsCompacting(false);
    }
  };

  const handleCreateNewThread = () => {
    const newThread = {
      id: `thread-${Date.now()}`,
      title: `Chat ${topicThreads.length + 1}`,
      messages: [
        {
          role: 'assistant',
          content: `Nuevo hilo iniciado para **${activeTopic}**. ¿En qué ángulo o idea deseas trabajar ahora?`
        }
      ],
      tokenCount: 50
    };
    const currentThreads = brand.chatThreads?.[activeTopic] || [];
    const updatedThreads = [...currentThreads, newThread];
    handleUpdateBrand({
      ...brand,
      chatThreads: {
        ...(brand.chatThreads || {}),
        [activeTopic]: updatedThreads
      }
    });
    setActiveThreadIndex(updatedThreads.length - 1);
  };

  const updateCurrentThread = (newThread) => {
    const currentThreads = [...(brand.chatThreads?.[activeTopic] || [])];
    if (currentThreads[activeThreadIndex]) {
      currentThreads[activeThreadIndex] = newThread;
    } else {
      currentThreads.push(newThread);
    }
    handleUpdateBrand({
      ...brand,
      chatThreads: {
        ...(brand.chatThreads || {}),
        [activeTopic]: currentThreads
      }
    });
  };

  return (
    <div className="h-full flex flex-col gap-2.5 min-h-0 animate-fadeIn overflow-hidden">
      {/* =========================================================
          COMPACT TOP BAR (Sustituye al bloque gigante anterior)
         ========================================================= */}
      <div className="shrink-0 px-3.5 py-2 rounded-2xl glass-panel border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="px-2 py-0.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400 text-[10px] font-bold uppercase tracking-wider shrink-0 flex items-center gap-1">
            <Target className="w-3 h-3" /> Etapa 1
          </span>

          {!isEditingProduct ? (
            <div className="flex items-center gap-2 min-w-0">
              <h2 className="text-xs sm:text-sm font-bold text-white tracking-tight truncate">
                Base Estratégica: <span className="text-blue-400 font-extrabold">{brand.productName || project.name}</span>
              </h2>
              {brand.productDescription && (
                <span className="hidden xl:inline-block text-xs text-white/40 truncate max-w-sm">
                  — {brand.productDescription}
                </span>
              )}
              <button
                onClick={() => {
                  setEditProductName(brand.productName || project.name);
                  setEditProductDesc(brand.productDescription || '');
                  setIsEditingProduct(true);
                }}
                className="p-1 rounded text-white/30 hover:text-white transition-colors"
                title="Editar nombre y descripción"
              >
                <Edit2 className="w-3 h-3" />
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveProductInfo} className="flex items-center gap-2 flex-1 max-w-xl">
              <input
                type="text"
                value={editProductName}
                onChange={(e) => setEditProductName(e.target.value)}
                placeholder="Nombre del producto..."
                className="px-2.5 py-1 rounded-lg bg-black/60 border border-blue-500 text-xs text-white focus:outline-none w-44"
              />
              <input
                type="text"
                value={editProductDesc}
                onChange={(e) => setEditProductDesc(e.target.value)}
                placeholder="Descripción breve..."
                className="px-2.5 py-1 rounded-lg bg-black/60 border border-white/20 text-xs text-white focus:outline-none flex-1"
              />
              <button
                type="submit"
                className="px-2.5 py-1 rounded-lg bg-blue-600 text-white text-[11px] font-bold hover:bg-blue-500"
              >
                Guardar
              </button>
              <button
                type="button"
                onClick={() => setIsEditingProduct(false)}
                className="text-white/40 hover:text-white text-xs px-1"
              >
                Cancelar
              </button>
            </form>
          )}
        </div>

        {/* Right Info Pills & Next Button */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="hidden md:flex items-center gap-1.5 text-[10px] text-white/60 bg-white/[0.04] px-2.5 py-1 rounded-xl border border-white/5">
            <span>Nicho: <strong className="text-blue-400">{activeNicheObj?.name ? (activeNicheObj.name.length > 20 ? activeNicheObj.name.slice(0, 18) + '...' : activeNicheObj.name) : 'Ninguno'}</strong></span>
            <span className="text-white/20">•</span>
            <span>Dolores: <strong className="text-cyan-400">{selectedPainsCount}</strong></span>
          </div>

          <button
            onClick={onNextStage}
            className="px-3.5 py-1.5 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <span>Avanzar a Guión</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* =========================================================
          AUTOMATIC MODIFICATION DETECTION BAR (Only shown when edited vs Base)
         ========================================================= */}
      {isBrandModified && (
        <div className="shrink-0 px-3.5 py-2 rounded-2xl bg-amber-500/10 border border-amber-500/35 flex flex-wrap items-center justify-between gap-2 animate-fadeIn">
          <div className="flex items-center gap-2 text-xs text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
            <span>
              Modificaste la estrategia <strong>solo para este video</strong> (la base de la marca sigue intacta).
            </span>
          </div>

          {!isSavingTemplatePrompt ? (
            <div className="flex items-center gap-2 flex-wrap">
              <button
                type="button"
                disabled={isSyncingBrand}
                onClick={() => setIsSavingTemplatePrompt(true)}
                className="px-3 py-1 rounded-xl bg-violet-600/30 hover:bg-violet-600/50 border border-violet-400/40 text-violet-100 text-[11px] font-bold flex items-center gap-1.5 transition-colors"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Guardar como plantilla nueva de marca</span>
              </button>
              <button
                type="button"
                disabled={isSyncingBrand}
                onClick={handleReplaceBrandBase}
                className="px-3 py-1 rounded-xl bg-amber-500/25 hover:bg-amber-500/40 border border-amber-400/50 text-amber-100 text-[11px] font-bold flex items-center gap-1.5 transition-colors"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{isSyncingBrand ? 'Guardando...' : 'Reemplazar la base de la marca'}</span>
              </button>
            </div>
          ) : (
            <form onSubmit={handleSaveAsNewBrandTemplate} className="flex items-center gap-1.5">
              <input
                type="text"
                autoFocus
                value={newTemplateName}
                onChange={(e) => setNewTemplateName(e.target.value)}
                placeholder="Nombre de plantilla (ej. Tono Disruptivo)..."
                className="px-2.5 py-1 rounded-lg bg-black/60 border border-violet-400 text-xs text-white focus:outline-none w-56"
              />
              <button
                type="submit"
                disabled={isSyncingBrand}
                className="px-3 py-1 rounded-lg bg-violet-600 text-white text-[11px] font-bold hover:bg-violet-500"
              >
                Guardar
              </button>
              <button
                type="button"
                onClick={() => setIsSavingTemplatePrompt(false)}
                className="text-xs text-white/50 hover:text-white px-1"
              >
                Cancelar
              </button>
            </form>
          )}
        </div>
      )}

      {/* =========================================================
          MAIN WORKSPACE: 2 COLUMNS (FITS ENTIRE SCREEN, NO SCROLL)
         ========================================================= */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch overflow-hidden">

        {/* =========================================================
            LEFT COLUMN: SISTEMA DE VIÑETAS / TABS (7 Cols)
           ========================================================= */}
        <div className="lg:col-span-7 flex flex-col min-h-0 rounded-2xl glass-panel border border-white/10 overflow-hidden">

          {/* Segmented Control Header (Sistema de Viñetas) */}
          <div className="shrink-0 p-2.5 border-b border-white/10 bg-black/40">
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 p-1 bg-black/60 rounded-xl border border-white/5">
              <button
                type="button"
                onClick={() => handleSelectLeftTab('message')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                  activeLeftTab === 'message'
                    ? 'bg-violet-600 text-white shadow-md'
                    : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Sparkles className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">1. Mensaje</span>
                {hasBrandMessage && (
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      activeLeftTab === 'message' ? 'bg-white' : 'bg-emerald-400'
                    }`}
                  />
                )}
              </button>

              <button
                type="button"
                onClick={() => handleSelectLeftTab('niches')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                  activeLeftTab === 'niches'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Hash className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">2. Nichos</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  activeLeftTab === 'niches' ? 'bg-white/20 text-white' : 'bg-white/10 text-white/50'
                }`}>
                  {(brand.niches || []).length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectLeftTab('audiences')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                  activeLeftTab === 'audiences'
                    ? 'bg-cyan-600 text-white shadow-md'
                    : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Users className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">3. Audiencias</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  activeLeftTab === 'audiences' ? 'bg-white/20 text-white' : 'bg-white/10 text-white/50'
                }`}>
                  {currentNicheAudiences.length}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectLeftTab('rules')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                  activeLeftTab === 'rules'
                    ? 'bg-amber-600 text-white shadow-md'
                    : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">4. Reglas</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  activeLeftTab === 'rules' ? 'bg-white/20 text-white' : 'bg-white/10 text-white/50'
                }`}>
                  {totalRulesCount}
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectLeftTab('radar')}
                className={`flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-bold transition-all ${
                  activeLeftTab === 'radar'
                    ? 'bg-emerald-600 text-white shadow-md'
                    : 'text-white/60 hover:text-white hover:bg-white/[0.04]'
                }`}
              >
                <Compass className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">5. Rubro & Mix</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                  activeLeftTab === 'radar' ? 'bg-white/20 text-white' : 'bg-white/10 text-white/50'
                }`}>
                  {contentRadar.activeTopics.length}
                </span>
              </button>
            </div>
          </div>

          {/* Tab Content Area (Scrolls internally if items are many) */}
          <div className="flex-1 min-h-0 overflow-y-auto p-4 space-y-4">

            {/* ----------------------------------------------------
                VIÑETA 1: ESENCIA DE MARCA & EL POR QUÉ
               ---------------------------------------------------- */}
            {activeLeftTab === 'message' && (
              <div className="space-y-3.5 animate-fadeIn">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Sparkles className="w-4 h-4 text-violet-400" /> Esencia de Marca & El Por Qué
                    </h3>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Por defecto cualquier ajuste aquí afecta únicamente a este video. Puedes guardarlo como plantilla o reemplazar la base arriba.
                    </p>
                  </div>

                  {(project.brandTemplates || []).length > 0 && (
                    <select
                      defaultValue=""
                      onChange={(e) => {
                        handleApplyBrandTemplate(e.target.value);
                        e.target.value = '';
                      }}
                      className="px-2.5 py-1 rounded-xl bg-black/50 border border-violet-500/35 text-[11px] text-violet-200 focus:outline-none cursor-pointer"
                    >
                      <option value="" className="bg-zinc-950">Cargar plantilla de marca...</option>
                      {(project.brandTemplates || []).map((tpl) => (
                        <option key={tpl.id} value={tpl.id} className="bg-zinc-950">
                          {tpl.name}
                        </option>
                      ))}
                    </select>
                  )}
                </div>

                <div className="space-y-3">
                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
                    <label className="block text-[11px] font-bold text-violet-300 uppercase tracking-wider">
                      1. El Por Qué (Propósito / Causa Central)
                    </label>
                    <textarea
                      rows={2}
                      value={brandMessage.why || ''}
                      onChange={(e) => handleUpdateBrandMessage('why', e.target.value)}
                      placeholder="¿Por qué existe tu marca más allá de vender? ¿Qué verdad defiende?"
                      className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-violet-500 resize-none"
                    />
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1.5">
                    <label className="block text-[11px] font-bold text-blue-300 uppercase tracking-wider">
                      2. Mensaje Central (Tesis que guía este video)
                    </label>
                    <textarea
                      rows={2}
                      value={brandMessage.coreMessage || ''}
                      onChange={(e) => handleUpdateBrandMessage('coreMessage', e.target.value)}
                      placeholder="Ej. El verdadero bienestar empieza desde adentro con hábitos simples y activos reales."
                      className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
                      <label className="block text-[11px] font-bold text-emerald-300 uppercase tracking-wider">
                        3. Misión
                      </label>
                      <textarea
                        rows={2}
                        value={brandMessage.mission || ''}
                        onChange={(e) => handleUpdateBrandMessage('mission', e.target.value)}
                        placeholder="Qué hace hoy la marca por su comunidad..."
                        className="w-full px-2.5 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-emerald-500 resize-none"
                      />
                    </div>
                    <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
                      <label className="block text-[11px] font-bold text-cyan-300 uppercase tracking-wider">
                        4. Visión
                      </label>
                      <textarea
                        rows={2}
                        value={brandMessage.vision || ''}
                        onChange={(e) => handleUpdateBrandMessage('vision', e.target.value)}
                        placeholder="Hacia dónde lleva la marca a sus clientes..."
                        className="w-full px-2.5 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-cyan-500 resize-none"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
                      <label className="block text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                        5. Personalidad & Tono de Voz
                      </label>
                      <textarea
                        rows={2}
                        value={brandMessage.voicePersonality || ''}
                        onChange={(e) => handleUpdateBrandMessage('voicePersonality', e.target.value)}
                        placeholder="Ej. Cercana, educativa, directa..."
                        className="w-full px-2.5 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-amber-500 resize-none"
                      />
                    </div>
                    <div className="p-3 rounded-2xl bg-white/[0.03] border border-white/10 space-y-1">
                      <label className="block text-[11px] font-bold text-rose-300 uppercase tracking-wider">
                        6. Enemigo Común
                      </label>
                      <textarea
                        rows={2}
                        value={brandMessage.commonEnemy || ''}
                        onChange={(e) => handleUpdateBrandMessage('commonEnemy', e.target.value)}
                        placeholder="Contra qué mitos o soluciones mediocres lucha..."
                        className="w-full px-2.5 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-rose-500 resize-none"
                      />
                    </div>
                  </div>

                  {/* Valores de Marca */}
                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-bold text-amber-300 uppercase tracking-wider">
                        7. Valores Centrales ({(brandMessage.values || []).length})
                      </label>
                      <span className="text-[10px] text-white/40">Principios de comportamiento</span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(brandMessage.values || []).map((val, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs bg-amber-950/40 border border-amber-500/30 text-amber-100"
                        >
                          <span>{val}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveValue(idx)}
                            className="text-amber-300/60 hover:text-red-300"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                      {(brandMessage.values || []).length === 0 && (
                        <span className="text-[11px] text-white/40 italic">Sin valores cargados.</span>
                      )}
                    </div>

                    <form onSubmit={handleAddValue} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={newValueText}
                        onChange={(e) => setNewValueText(e.target.value)}
                        placeholder="Agregar valor (ej. Transparencia, Evidencia)..."
                        className="flex-1 px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-amber-500"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" /> Añadir
                      </button>
                    </form>
                  </div>

                  {/* Pilares Narrativos */}
                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-bold text-cyan-300 uppercase tracking-wider">
                        8. Pilares Narrativos ({(brandMessage.pillars || []).length})
                      </label>
                      <span className="text-[10px] text-white/40">Ideas madre repetibles</span>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(brandMessage.pillars || []).map((pillar, idx) => (
                        <span
                          key={idx}
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs bg-violet-950/40 border border-violet-500/30 text-violet-100"
                        >
                          <span>{pillar}</span>
                          <button
                            type="button"
                            onClick={() => handleRemovePillar(idx)}
                            className="text-violet-300/60 hover:text-red-300"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                      {(brandMessage.pillars || []).length === 0 && (
                        <span className="text-[11px] text-white/40 italic">
                          Aún sin pilares. Agrégalos manualmente o pídeselos al Copiloto IA.
                        </span>
                      )}
                    </div>

                    <form onSubmit={handleAddPillar} className="flex gap-2 pt-1">
                      <input
                        type="text"
                        value={newPillarText}
                        onChange={(e) => setNewPillarText(e.target.value)}
                        placeholder="Agregar pilar narrativo (ej. Educación basada en evidencia)..."
                        className="flex-1 px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-violet-500"
                      />
                      <button
                        type="submit"
                        className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1 shrink-0"
                      >
                        <Plus className="w-3.5 h-3.5" /> Añadir
                      </button>
                    </form>
                  </div>
                </div>
              </div>
            )}

            {/* ----------------------------------------------------
                VIÑETA 2: NICHOS / MERCADOS
               ---------------------------------------------------- */}
            {activeLeftTab === 'niches' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Hash className="w-4 h-4 text-blue-400" /> Nichos y Mercados Objetivo
                    </h3>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Haz clic en un nicho para seleccionarlo como foco del video. Puedes añadir múltiples con el Copiloto o manualmente:
                    </p>
                  </div>
                  <span className="text-[10px] text-blue-400 font-semibold bg-blue-500/10 px-2 py-0.5 rounded-full border border-blue-500/20">
                    Sincronizado con Copiloto
                  </span>
                </div>

                {/* Nichos Pills */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {(brand.niches || []).map((niche) => {
                    const isSelected = niche.selected;
                    return (
                      <button
                        key={niche.id}
                        type="button"
                        onClick={() => handleSelectNiche(niche.id)}
                        className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all border ${
                          isSelected
                            ? 'bg-blue-600 text-white border-blue-400 shadow-md font-bold'
                            : 'bg-white/[0.04] text-white/70 border-white/10 hover:bg-white/[0.08] hover:text-white'
                        }`}
                      >
                        {isSelected && <Check className="w-3 h-3 text-white" />}
                        <span>{niche.name}</span>
                        <span
                          onClick={(e) => handleRemoveNiche(niche.id, e)}
                          className="text-white/40 hover:text-red-300 p-0.5 rounded transition-colors"
                          title="Eliminar nicho"
                        >
                          <X className="w-3 h-3" />
                        </span>
                      </button>
                    );
                  })}
                  {(brand.niches || []).length === 0 && (
                    <div className="text-xs text-white/40 italic p-3 rounded-xl bg-white/[0.02] border border-white/5 w-full text-center">
                      No hay nichos guardados. Pídele ideas a la IA en el panel derecho o agrégalo abajo.
                    </div>
                  )}
                </div>

                {/* Manual Add Form */}
                <form onSubmit={handleAddNiche} className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={newNicheName}
                    onChange={(e) => setNewNicheName(e.target.value)}
                    placeholder="Escribir nuevo nicho (ej. Skincare, Fitness, Articular)..."
                    className="flex-1 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Agregar
                  </button>
                </form>
              </div>
            )}

            {/* ----------------------------------------------------
                VIÑETA 2: AUDIENCIAS & DOLORES (Por Nicho Activo)
               ---------------------------------------------------- */}
            {activeLeftTab === 'audiences' && (
              <div className="space-y-3.5 animate-fadeIn">
                {/* Selector Rápido de Nicho en Foco */}
                <div className="p-2.5 rounded-xl bg-black/40 border border-white/5 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-white/60 font-medium flex items-center gap-1.5">
                      <Hash className="w-3.5 h-3.5 text-blue-400" /> Mostrando audiencias del nicho:
                    </span>
                    <span className="text-[10px] text-cyan-400 font-semibold">
                      {currentNicheAudiences.length} {currentNicheAudiences.length === 1 ? 'audiencia' : 'audiencias'}
                    </span>
                  </div>

                  {/* Pills de nichos para alternar con 1 clic */}
                  <div className="flex flex-wrap gap-1.5 pt-0.5">
                    {(brand.niches || []).map((n) => {
                      const isSelected = n.id === activeNicheObj?.id;
                      const audCount = (brand.audiences || []).filter(a => a.nicheId === n.id).length;
                      return (
                        <button
                          key={n.id}
                          type="button"
                          onClick={() => handleSelectNiche(n.id)}
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs transition-all border ${
                            isSelected
                              ? 'bg-blue-600 text-white border-blue-400 font-bold shadow-sm'
                              : 'bg-white/[0.03] text-white/60 border-white/5 hover:bg-white/[0.08] hover:text-white'
                          }`}
                        >
                          {isSelected && <Check className="w-3 h-3 text-white" />}
                          <span>{n.name}</span>
                          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono ${
                            isSelected ? 'bg-white/20 text-white' : 'bg-white/10 text-white/40'
                          }`}>
                            {audCount}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center justify-between pt-0.5">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Users className="w-4 h-4 text-cyan-400" /> Audiencias y Puntos de Dolor
                    </h3>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Marca con casilla <code className="text-cyan-300 font-mono">[x]</code> las audiencias y dolores que deseas abordar en este video:
                    </p>
                  </div>
                  <span className="text-[10px] text-cyan-400 font-semibold bg-cyan-500/10 px-2 py-0.5 rounded-full border border-cyan-500/20">
                    Multiselección activa
                  </span>
                </div>

                {/* Audiences List (Filtradas por el nicho activo) */}
                <div className="space-y-3">
                  {currentNicheAudiences.map((aud) => {
                    const isExpanded = expandedAudiences[aud.id] ?? true;
                    const pains = aud.pains || [];
                    const activePainsInAud = pains.filter(p => p.selected).length;

                    return (
                      <div
                        key={aud.id}
                        className={`rounded-2xl border p-3.5 transition-all ${
                          aud.selected
                            ? 'bg-white/[0.04] border-cyan-500/40 shadow-sm'
                            : 'bg-white/[0.02] border-white/5'
                        }`}
                      >
                        {/* Audience Header */}
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 flex-1 min-w-0">
                            <input
                              type="checkbox"
                              checked={aud.selected}
                              onChange={() => handleToggleAudienceSelect(aud.id)}
                              className="rounded text-cyan-500 focus:ring-0 cursor-pointer w-4 h-4"
                              title="Activar audiencia para este video"
                            />
                            <input
                              type="text"
                              value={aud.name}
                              onChange={(e) => handleEditAudienceName(aud.id, e.target.value)}
                              className="font-bold text-xs text-white bg-transparent border-b border-transparent hover:border-white/20 focus:border-cyan-500 focus:outline-none flex-1 truncate"
                            />
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-cyan-950/40 text-cyan-300 border border-cyan-500/20">
                              {activePainsInAud}/{pains.length} dolores
                            </span>
                            <button
                              type="button"
                              onClick={() => setExpandedAudiences(prev => ({ ...prev, [aud.id]: !isExpanded }))}
                              className="p-1 rounded text-white/40 hover:text-white"
                            >
                              {isExpanded ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveAudience(aud.id)}
                              className="p-1 rounded text-white/30 hover:text-red-400 transition-colors"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        {/* Pains List */}
                        {isExpanded && (
                          <div className="mt-3 pt-3 border-t border-white/5 space-y-2">
                            <div className="text-[11px] font-semibold text-white/50 flex items-center justify-between">
                              <span className="flex items-center gap-1">
                                <Flame className="w-3 h-3 text-amber-400" /> Dolores a tratar en este video:
                              </span>
                              <button
                                type="button"
                                onClick={() => handleAddPain(aud.id)}
                                className="text-[10px] text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold"
                              >
                                <Plus className="w-3 h-3" /> Añadir Dolor
                              </button>
                            </div>

                            {pains.map((pain) => (
                              <div
                                key={pain.id}
                                className="flex items-center gap-2 p-1.5 px-2.5 rounded-xl bg-black/40 border border-white/5 hover:border-white/10"
                              >
                                <input
                                  type="checkbox"
                                  checked={pain.selected}
                                  onChange={() => handleTogglePainSelect(aud.id, pain.id)}
                                  className="rounded text-amber-400 focus:ring-0 cursor-pointer"
                                  title="Marcar dolor para el video"
                                />
                                <input
                                  type="text"
                                  value={pain.text}
                                  onChange={(e) => handleEditPainText(aud.id, pain.id, e.target.value)}
                                  className="text-xs text-white/80 bg-transparent focus:outline-none flex-1 truncate"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleRemovePain(aud.id, pain.id)}
                                  className="text-white/20 hover:text-red-400 p-0.5 transition-colors"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                  {currentNicheAudiences.length === 0 && (
                    <div className="text-xs text-white/50 italic p-5 rounded-2xl bg-white/[0.02] border border-white/5 text-center space-y-1.5">
                      <p className="text-white/80 font-semibold">
                        Aún no has definido audiencias para el nicho <strong className="text-blue-400">"{activeNicheObj?.name}"</strong>.
                      </p>
                      <p className="text-[11px] text-white/40 max-w-sm mx-auto">
                        Pídele ideas al Copiloto IA a la derecha o crea la primera audiencia abajo.
                      </p>
                    </div>
                  )}
                </div>

                {/* Add Audience Form */}
                <form onSubmit={handleAddAudience} className="flex gap-2 pt-1">
                  <input
                    type="text"
                    value={newAudienceName}
                    onChange={(e) => setNewAudienceName(e.target.value)}
                    placeholder={`Crear audiencia para ${activeNicheObj?.name || 'este nicho'}...`}
                    className="flex-1 px-3 py-2 rounded-xl bg-white/[0.03] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="submit"
                    className="px-3.5 py-2 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" /> Crear Audiencia
                  </button>
                </form>
              </div>
            )}

            {/* ----------------------------------------------------
                VIÑETA 3: REGLAS & CONSIDERACIONES TRANSVERSALES
               ---------------------------------------------------- */}
            {activeLeftTab === 'rules' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <ShieldAlert className="w-4 h-4 text-amber-400" /> Reglas y Consideraciones Transversales
                    </h3>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Estas directrices se inyectan obligatoriamente en todas las fases de generación (guión, animaciones, IA):
                    </p>
                  </div>
                  <span className="text-[10px] text-amber-400 font-semibold bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                    Transversales a 7 etapas
                  </span>
                </div>

                {/* Obligatorio Incluir */}
                <div className="p-3 rounded-xl bg-green-950/20 border border-green-500/20 space-y-2">
                  <div className="text-[11px] font-bold text-green-400 uppercase tracking-wider flex items-center gap-1">
                    <CheckCircle2 className="w-3.5 h-3.5" /> ✅ Cosas a Incluir Obligatoriamente:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(brand.rules?.include || []).map((rule, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs bg-green-950/40 border border-green-500/30 text-green-200"
                      >
                        <span>{rule}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveRuleInclude(idx)}
                          className="text-green-400/50 hover:text-red-300"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>

                  <form onSubmit={handleAddRuleInclude} className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newRuleInclude}
                      onChange={(e) => setNewRuleInclude(e.target.value)}
                      placeholder="Nueva regla obligatoria (ej. Mencionar biopéptidos bioasimilables)..."
                      className="flex-1 px-3 py-1.5 rounded-lg bg-black/40 border border-green-500/30 text-xs text-white placeholder-white/30 focus:outline-none focus:border-green-400"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-green-600/40 hover:bg-green-600/60 text-green-200 text-xs font-semibold border border-green-500/30"
                    >
                      Añadir
                    </button>
                  </form>
                </div>

                {/* Estrictamente Prohibido */}
                <div className="p-3 rounded-xl bg-red-950/20 border border-red-500/20 space-y-2">
                  <div className="text-[11px] font-bold text-red-400 uppercase tracking-wider flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" /> 🚫 Cosas Prohibidas / A Evitar:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {(brand.rules?.avoid || []).map((rule, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl text-xs bg-red-950/40 border border-red-500/30 text-red-200"
                      >
                        <span>{rule}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveRuleAvoid(idx)}
                          className="text-red-400/50 hover:text-red-300"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>

                  <form onSubmit={handleAddRuleAvoid} className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={newRuleAvoid}
                      onChange={(e) => setNewRuleAvoid(e.target.value)}
                      placeholder="Nueva restricción (ej. No usar lenguaje sensacionalista o curas milagrosas)..."
                      className="flex-1 px-3 py-1.5 rounded-lg bg-black/40 border border-red-500/30 text-xs text-white placeholder-white/30 focus:outline-none focus:border-red-400"
                    />
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-lg bg-red-600/40 hover:bg-red-600/60 text-red-200 text-xs font-semibold border border-red-500/30"
                    >
                      Añadir
                    </button>
                  </form>
                </div>
              </div>
            )}

            {/* ----------------------------------------------------
                VIÑETA 5: RUBRO GENERAL, TOPICS (2 COLUMNAS), MIX & DURACIÓN
               ---------------------------------------------------- */}
            {activeLeftTab === 'radar' && (
              <div className="space-y-4 animate-fadeIn">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                      <Compass className="w-4 h-4 text-emerald-400" /> Rubro General, Topics y Mix de Automatización
                    </h3>
                    <p className="text-[11px] text-white/50 mt-0.5">
                      Define qué temas amplios del rubro alimentan la fábrica automática y cuáles quedan en pausa como <strong>No recomendados</strong> (sin bloquear).
                    </p>
                  </div>
                </div>

                {/* BLOQUE A: Selector de Rubro General + Transfer List 2 Columnas */}
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
                    <div>
                      <label className="block text-[11px] font-bold text-emerald-300 uppercase tracking-wider mb-1">
                        Rubro General de la Marca
                      </label>
                      <select
                        value={contentRadar.industryId}
                        onChange={(e) => handleSelectIndustry(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/15 text-xs text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                      >
                        {industryCatalog.map((ind) => (
                          <option key={ind.id} value={ind.id} className="bg-zinc-950">
                            {ind.name}
                          </option>
                        ))}
                        <option value="custom" className="bg-zinc-950">
                          Personalizado...
                        </option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-[11px] font-bold text-white/60 uppercase tracking-wider mb-1">
                        Nombre Visible del Rubro
                      </label>
                      <input
                        type="text"
                        value={contentRadar.industryName}
                        onChange={(e) => handleUpdateContentRadar({ industryName: e.target.value })}
                        placeholder="Ej. Bienestar y Vida Saludable"
                        className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-500"
                      />
                    </div>
                  </div>

                  {/* Add Custom Topic Form */}
                  <form onSubmit={handleAddCustomTopic} className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      value={newTopicText}
                      onChange={(e) => setNewTopicText(e.target.value)}
                      placeholder="Agregar topic personalizado (ej. Magnesio y descanso, Etiquetas ocultas)..."
                      className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-emerald-500"
                    />
                    <select
                      value={newTopicTarget}
                      onChange={(e) => setNewTopicTarget(e.target.value)}
                      className="px-2.5 py-1.5 rounded-xl bg-black/60 border border-white/15 text-xs text-white focus:outline-none"
                    >
                      <option value="active" className="bg-zinc-950">A Topics Activos</option>
                      <option value="notRec" className="bg-zinc-950">A No Recomendados</option>
                    </select>
                    <button
                      type="submit"
                      className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1 shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" /> Añadir Topic
                    </button>
                  </form>

                  {/* Transfer List de 2 Columnas */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                    {/* Columna 1: Topics Activos */}
                    <div className="p-3 rounded-2xl bg-emerald-950/15 border border-emerald-500/25 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-emerald-300 uppercase tracking-wider flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5" /> Topics Activos ({contentRadar.activeTopics.length})
                        </span>
                        <span className="text-[10px] text-emerald-200/60">Prioridad radar</span>
                      </div>
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {contentRadar.activeTopics.map((topic) => (
                          <div
                            key={topic}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-black/45 border border-emerald-500/20 text-xs text-white/90"
                          >
                            <span className="leading-snug flex-1">{topic}</span>
                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleMoveTopic(topic, 'toNotRec')}
                                title="Mover a No recomendados"
                                className="px-1.5 py-0.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/30 border border-amber-500/30 text-amber-300 text-[10px] font-semibold flex items-center gap-0.5 transition-colors"
                              >
                                <span>Pausar</span>
                                <ArrowRight className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleRemoveTopic(topic, 'active')}
                                title="Quitar topic"
                                className="p-1 text-white/30 hover:text-red-400"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                          </div>
                        ))}
                        {contentRadar.activeTopics.length === 0 && (
                          <div className="text-[11px] text-white/40 italic py-4 text-center">
                            Sin topics activos. Mueve alguno desde la columna derecha o añade uno arriba.
                          </div>
                        )}
                      </div>
                    </div>

                    {/* Columna 2: Topics No Recomendados */}
                    <div className="p-3 rounded-2xl bg-amber-950/15 border border-amber-500/25 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                          <AlertTriangle className="w-3.5 h-3.5" /> No Recomendados ({contentRadar.notRecommendedTopics.length})
                        </span>
                        <span className="text-[10px] text-amber-200/60">Sin bloqueo</span>
                      </div>
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                        {contentRadar.notRecommendedTopics.map((topic) => (
                          <div
                            key={topic}
                            className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-black/45 border border-amber-500/20 text-xs text-white/75"
                          >
                            <div className="flex items-center gap-1.5 flex-1 min-w-0">
                              <button
                                type="button"
                                onClick={() => handleMoveTopic(topic, 'toActive')}
                                title="Activar topic"
                                className="px-1.5 py-0.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/30 border border-emerald-500/30 text-emerald-300 text-[10px] font-semibold flex items-center gap-0.5 shrink-0 transition-colors"
                              >
                                <ArrowLeft className="w-3 h-3" />
                                <span>Activar</span>
                              </button>
                              <span className="leading-snug truncate" title={topic}>{topic}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveTopic(topic, 'notRec')}
                              title="Eliminar topic"
                              className="p-1 text-white/30 hover:text-red-400 shrink-0"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                        {contentRadar.notRecommendedTopics.length === 0 && (
                          <div className="text-[11px] text-white/40 italic py-4 text-center">
                            Ningún topic marcado como no recomendado.
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                {/* BLOQUE B: Mix de Objetivos Configurable */}
                <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-bold text-blue-300 uppercase tracking-wider">
                        Mix de Contenido vs. Anuncios (%)
                      </div>
                      <p className="text-[10px] text-white/50">
                        Predeterminado en 80/20/0 para cuenta desde cero, pero 100% editable si solo quieres contenido o solo anuncios.
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-[11px] font-mono font-bold px-2 py-0.5 rounded-full border ${
                          mixSum === 100
                            ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                            : 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                        }`}
                      >
                        Total: {mixSum}%
                      </span>
                      {mixSum !== 100 && (
                        <button
                          type="button"
                          onClick={handleNormalizeMixTo100}
                          className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/40 text-amber-100 text-[10px] font-bold"
                        >
                          Ajustar al 100%
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Presets Rápidos */}
                  <div className="flex flex-wrap gap-1.5">
                    {mixPresets.map((preset) => {
                      const isActivePreset = contentRadar.objectiveMix.presetId === preset.id;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => handleApplyMixPreset(preset)}
                          title={preset.description}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-all ${
                            isActivePreset
                              ? 'bg-blue-600/30 border-blue-400 text-blue-100'
                              : 'bg-black/40 border-white/10 text-white/65 hover:text-white'
                          }`}
                        >
                          {preset.name}
                        </button>
                      );
                    })}
                  </div>

                  {/* Barra Visual Apilada */}
                  <div className="h-2.5 w-full rounded-full bg-black/60 border border-white/10 overflow-hidden flex">
                    {mixSum > 0 && (
                      <>
                        <div style={{ width: `${(contentRadar.objectiveMix.awareness / mixSum) * 100}%` }} className="bg-emerald-500 transition-all" title={`Awareness ${contentRadar.objectiveMix.awareness}%`} />
                        <div style={{ width: `${(contentRadar.objectiveMix.interaction / mixSum) * 100}%` }} className="bg-cyan-500 transition-all" title={`Interacción ${contentRadar.objectiveMix.interaction}%`} />
                        <div style={{ width: `${(contentRadar.objectiveMix.authority / mixSum) * 100}%` }} className="bg-violet-500 transition-all" title={`Autoridad ${contentRadar.objectiveMix.authority}%`} />
                        <div style={{ width: `${(contentRadar.objectiveMix.conversion / mixSum) * 100}%` }} className="bg-amber-500 transition-all" title={`Conversión ${contentRadar.objectiveMix.conversion}%`} />
                      </>
                    )}
                  </div>

                  {/* Sliders e Inputs por Objetivo */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {[
                      { key: 'awareness', label: 'Awareness (Viral Amplio)', color: 'text-emerald-300', accent: 'accent-emerald-500' },
                      { key: 'interaction', label: 'Interacción (Debate/Comunidad)', color: 'text-cyan-300', accent: 'accent-cyan-500' },
                      { key: 'authority', label: 'Autoridad (Evidencia/Mecanismo)', color: 'text-violet-300', accent: 'accent-violet-500' },
                      { key: 'conversion', label: 'Conversión / Ads (Producto)', color: 'text-amber-300', accent: 'accent-amber-500' }
                    ].map((obj) => (
                      <div key={obj.key} className="p-2.5 rounded-xl bg-black/40 border border-white/10 space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className={`text-[11px] font-bold ${obj.color}`}>{obj.label}</span>
                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              min={0}
                              max={100}
                              value={contentRadar.objectiveMix[obj.key]}
                              onChange={(e) => handleChangeMixField(obj.key, e.target.value)}
                              className="w-12 px-1.5 py-0.5 rounded bg-black/60 border border-white/15 text-xs font-mono text-white text-center focus:outline-none"
                            />
                            <span className="text-[10px] text-white/50">%</span>
                          </div>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          value={contentRadar.objectiveMix[obj.key]}
                          onChange={(e) => handleChangeMixField(obj.key, e.target.value)}
                          className={`w-full cursor-pointer ${obj.accent}`}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                {/* BLOQUE C: Duración Adaptativa por Objetivo vs. Fija + Cadencia Semanal */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-cyan-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5" /> Duración por Objetivo
                      </span>
                      <span className="text-[10px] font-mono text-cyan-200 bg-cyan-500/15 px-2 py-0.5 rounded-full border border-cyan-500/25">
                        {contentRadar.targetDurationMode === 'fixed'
                          ? `Fija ${contentRadar.targetDurationSeconds}s (~${Math.round(contentRadar.targetDurationSeconds * 2.5)} pal)`
                          : 'Auto (~22–45s)'}
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleUpdateContentRadar({ targetDurationMode: 'adaptive' })}
                        className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-all ${
                          contentRadar.targetDurationMode !== 'fixed'
                            ? 'bg-cyan-600/30 border-cyan-400 text-cyan-100'
                            : 'bg-black/40 border-white/10 text-white/60 hover:text-white'
                        }`}
                      >
                        Auto (Por Objetivo) ★
                      </button>
                      {[22, 30, 35, 45, 60].map((sec) => (
                        <button
                          key={sec}
                          type="button"
                          onClick={() =>
                            handleUpdateContentRadar({
                              targetDurationMode: 'fixed',
                              targetDurationSeconds: sec
                            })
                          }
                          className={`px-2.5 py-1 rounded-xl text-xs font-bold border transition-all ${
                            contentRadar.targetDurationMode === 'fixed' &&
                            contentRadar.targetDurationSeconds === sec
                              ? 'bg-cyan-600/30 border-cyan-400 text-cyan-100'
                              : 'bg-black/40 border-white/10 text-white/60 hover:text-white'
                          }`}
                        >
                          {sec}s
                        </button>
                      ))}
                      <div className="flex items-center gap-1 ml-auto bg-black/50 border border-white/15 rounded-xl px-2 py-1">
                        <input
                          type="number"
                          min={10}
                          max={180}
                          value={contentRadar.targetDurationSeconds}
                          onChange={(e) =>
                            handleUpdateContentRadar({
                              targetDurationMode: 'fixed',
                              targetDurationSeconds: Math.max(10, Math.min(180, Number(e.target.value) || 30))
                            })
                          }
                          className="w-12 bg-transparent text-xs font-mono text-white text-center focus:outline-none"
                        />
                        <span className="text-[10px] text-white/50">seg</span>
                      </div>
                    </div>

                    {contentRadar.targetDurationMode !== 'fixed' ? (
                      <div className="grid grid-cols-2 gap-1 text-[10px] text-white/65">
                        <span className="px-2 py-1 rounded-lg bg-black/30 border border-white/5">
                          <strong className="text-pink-300">Interacción:</strong> 15–28s (~22s)
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-black/30 border border-white/5">
                          <strong className="text-cyan-300">Awareness:</strong> 20–38s (~30s)
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-black/30 border border-white/5">
                          <strong className="text-amber-300">Conversión:</strong> 28–48s (~35s)
                        </span>
                        <span className="px-2 py-1 rounded-lg bg-black/30 border border-white/5">
                          <strong className="text-violet-300">Autoridad:</strong> 35–60s (~45s)
                        </span>
                      </div>
                    ) : (
                      <p className="text-[10px] text-white/55 leading-relaxed">
                        Anatomía fija: <strong className="text-white/80">Hook {anatomyBreakdown.hook}s</strong> →{' '}
                        <strong className="text-white/80">Problema {anatomyBreakdown.problem}s</strong> →{' '}
                        <strong className="text-white/80">Mecanismo {anatomyBreakdown.mechanism}s</strong> →{' '}
                        <strong className="text-white/80">Cierre {anatomyBreakdown.cta}s</strong>. Editable (10–180s).
                      </p>
                    )}
                  </div>

                  <div className="p-3.5 rounded-2xl bg-white/[0.03] border border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-violet-300 uppercase tracking-wider">
                        Cadencia Semanal Objetivo
                      </span>
                      <div className="flex items-center gap-1 bg-black/50 border border-white/15 rounded-xl px-2 py-0.5">
                        <input
                          type="number"
                          min={1}
                          max={30}
                          value={contentRadar.weeklyCadence}
                          onChange={(e) =>
                            handleUpdateContentRadar({
                              weeklyCadence: Math.max(1, Math.min(30, Number(e.target.value) || 7))
                            })
                          }
                          className="w-10 bg-transparent text-xs font-mono text-white text-center focus:outline-none"
                        />
                        <span className="text-[10px] text-white/50">videos/sem</span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[10px]">
                      {mixSum > 0 && [
                        { label: 'Awareness', pct: contentRadar.objectiveMix.awareness, cls: 'bg-emerald-500/15 text-emerald-200 border-emerald-500/30' },
                        { label: 'Interacción', pct: contentRadar.objectiveMix.interaction, cls: 'bg-cyan-500/15 text-cyan-200 border-cyan-500/30' },
                        { label: 'Autoridad', pct: contentRadar.objectiveMix.authority, cls: 'bg-violet-500/15 text-violet-200 border-violet-500/30' },
                        { label: 'Conversión', pct: contentRadar.objectiveMix.conversion, cls: 'bg-amber-500/15 text-amber-200 border-amber-500/30' }
                      ]
                        .filter((item) => item.pct > 0)
                        .map((item) => {
                          const approx = Math.max(1, Math.round((item.pct / mixSum) * contentRadar.weeklyCadence));
                          return (
                            <span key={item.label} className={`px-2 py-1 rounded-lg border font-semibold ${item.cls}`}>
                              ~{approx} {item.label}
                            </span>
                          );
                        })}
                    </div>

                    <p className="text-[10px] text-white/50 leading-relaxed">
                      Con 7 videos/semana (1 diario) rompes el arranque en frío del algoritmo probando múltiples ganchos sin quemarte editando.
                    </p>
                  </div>
                </div>

                {/* BLOQUE D: Fábrica Automática de Contenido (PubMed + RSS + YouTube -> Cola de Lote) */}
                <div className="p-3.5 rounded-2xl bg-gradient-to-br from-blue-950/30 via-black/40 to-violet-950/25 border border-blue-500/25 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-1.5">
                        <Zap className="w-4 h-4 text-amber-400" /> Fábrica Automática de Lotes (Autopilot)
                      </h4>
                      <p className="text-[10px] text-white/55 mt-0.5">
                        Escanea fuentes científicas y de tendencias, filtra contra tus <strong>Topics Activos</strong> (omitiendo <em>No recomendados</em>) y arma guiones listos según tu Mix y duración.
                      </p>
                    </div>
                  </div>

                  {/* Fuentes + Inputs opcionales */}
                  <div className="flex flex-wrap items-center gap-2">
                    {[
                      { key: 'enablePubmed', label: 'PubMed API (Estudios)' },
                      { key: 'enableRss', label: 'Feeds RSS (Blogs)' },
                      { key: 'enableYoutube', label: 'YouTube / Podcasts (yt-dlp)' }
                    ].map((src) => {
                      const active = autopilotSources[src.key];
                      return (
                        <button
                          key={src.key}
                          type="button"
                          onClick={() => handleToggleAutopilotSource(src.key)}
                          className={`px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-all flex items-center gap-1.5 ${
                            active
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                              : 'bg-black/40 border-white/10 text-white/45 hover:text-white'
                          }`}
                        >
                          <span className={`w-2 h-2 rounded-full ${active ? 'bg-emerald-400' : 'bg-white/25'}`} />
                          <span>{src.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={customQuery}
                      onChange={(e) => setCustomQuery(e.target.value)}
                      placeholder="Tema o búsqueda puntual en PubMed (opcional)..."
                      className="px-3 py-1.5 rounded-xl bg-black/45 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500"
                    />
                    <input
                      type="text"
                      value={customYoutubeUrl}
                      onChange={(e) => setCustomYoutubeUrl(e.target.value)}
                      placeholder="URL de YouTube / Podcast para extraer ideas (opcional)..."
                      className="px-3 py-1.5 rounded-xl bg-black/45 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-[11px] text-white/60 font-medium mr-1">Lote:</span>
                      {[1, 2, 3, 5, 7].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => setBatchCount(cnt)}
                          className={`px-2.5 py-1 rounded-lg text-xs font-bold border transition-all ${
                            batchCount === cnt
                              ? 'bg-blue-600/35 border-blue-400 text-white'
                              : 'bg-black/40 border-white/10 text-white/60 hover:text-white'
                          }`}
                        >
                          {cnt === 1 ? '1 (Prueba)' : cnt}
                        </button>
                      ))}

                      <select
                        value={forcedObjective}
                        onChange={(e) => setForcedObjective(e.target.value)}
                        title="Objetivo de las propuestas a generar"
                        className="ml-1 px-2.5 py-1 rounded-lg bg-black/60 border border-white/15 text-[11px] font-semibold text-white focus:outline-none focus:border-blue-500"
                      >
                        <option value="auto" className="bg-zinc-950">Objetivo: Según Mix</option>
                        <option value="awareness" className="bg-zinc-950">Solo Awareness</option>
                        <option value="authority" className="bg-zinc-950">Solo Autoridad</option>
                        <option value="interaction" className="bg-zinc-950">Solo Interacción</option>
                        <option value="conversion" className="bg-zinc-950">Solo Conversión</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleScanAutopilotBatch}
                      disabled={isScanningAutopilot}
                      className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black text-xs font-extrabold flex items-center gap-1.5 shadow-lg transition-all disabled:opacity-50"
                    >
                      {isScanningAutopilot ? (
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <Zap className="w-3.5 h-3.5" />
                      )}
                      <span>
                        {isScanningAutopilot
                          ? 'Escaneando y guionando...'
                          : batchCount === 1
                          ? 'Probar con 1 Video'
                          : `Generar Lote (${batchCount})`}
                      </span>
                    </button>
                  </div>

                  {/* Cola de Propuestas Generadas */}
                  {(() => {
                    const queue = project.autopilotQueue || [];
                    const pendingList = queue.filter((q) => q.status !== 'created');
                    const createdList = queue.filter((q) => q.status === 'created');
                    const selectedPendingIds = pendingList
                      .map((p) => p.id)
                      .filter((id) => selectedProposalIds.includes(id));

                    if (queue.length === 0) {
                      return (
                        <div className="p-3 rounded-xl bg-black/35 border border-white/5 text-[11px] text-white/45 text-center">
                          Aún no hay propuestas en cola. Pulsa <strong>"Probar con 1 Video"</strong> o elige un tamaño de lote para ver las ideas y guiones antes de crearlos.
                        </div>
                      );
                    }

                    return (
                      <div className="space-y-2.5 pt-2 border-t border-white/10">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-[11px] font-bold text-white/80">
                              Cola ({pendingList.length} pendientes • {createdList.length} creados)
                            </span>
                            {pendingList.length > 1 && (
                              <div className="flex items-center gap-1 text-[10px]">
                                <button
                                  type="button"
                                  onClick={() => setSelectedProposalIds(pendingList.map((p) => p.id))}
                                  className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-blue-300 font-semibold"
                                >
                                  Seleccionar todas
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSelectedProposalIds([])}
                                  className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-white/60 hover:text-white"
                                >
                                  Ninguna
                                </button>
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-2 flex-wrap">
                            {createdList.length > 0 && (
                              <button
                                type="button"
                                onClick={() => handleDeleteAutopilotProp('clear-created')}
                                className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] text-white/60 hover:text-white"
                              >
                                Limpiar creados
                              </button>
                            )}
                            {selectedPendingIds.length > 0 && (
                              <button
                                type="button"
                                disabled={isMaterializing}
                                onClick={() => handleMaterializeProposals(selectedPendingIds)}
                                className="px-3 py-1 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold flex items-center gap-1 disabled:opacity-50"
                              >
                                <Check className="w-3 h-3" />
                                <span>
                                  {isMaterializing
                                    ? 'Creando...'
                                    : `Crear Seleccionados (${selectedPendingIds.length})`}
                                </span>
                              </button>
                            )}
                            {pendingList.length > 0 && (
                              <button
                                type="button"
                                disabled={isMaterializing}
                                onClick={() => handleMaterializeProposals([])}
                                className="px-3 py-1 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-[11px] font-bold flex items-center gap-1 disabled:opacity-50"
                              >
                                <Film className="w-3 h-3" />
                                <span>{isMaterializing ? 'Creando...' : `Crear Todos (${pendingList.length})`}</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
                          {queue.map((prop) => {
                            const isCreated = prop.status === 'created';
                            const isSelected = !isCreated && selectedProposalIds.includes(prop.id);
                            const isExp = Boolean(expandedProposalIds[prop.id]);
                            const objColor =
                              prop.objective === 'awareness'
                                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35'
                                : prop.objective === 'authority'
                                ? 'bg-violet-500/20 text-violet-300 border-violet-500/35'
                                : prop.objective === 'interaction'
                                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/35'
                                : 'bg-amber-500/20 text-amber-300 border-amber-500/35';

                            return (
                              <div
                                key={prop.id}
                                className={`p-3 rounded-2xl border space-y-2 transition-colors ${
                                  isCreated
                                    ? 'bg-emerald-950/15 border-emerald-500/25'
                                    : isSelected
                                    ? 'bg-blue-950/25 border-blue-400/50'
                                    : 'bg-black/45 border-white/10'
                                }`}
                              >
                                <div className="flex flex-wrap items-start justify-between gap-2">
                                  <div className="flex items-start gap-2.5 flex-1 min-w-0">
                                    {!isCreated && (
                                      <input
                                        type="checkbox"
                                        checked={isSelected}
                                        onChange={() => handleToggleProposalSelection(prop.id)}
                                        title="Seleccionar esta propuesta para crear en lote"
                                        className="mt-1 w-4 h-4 rounded text-blue-500 cursor-pointer shrink-0"
                                      />
                                    )}
                                    <div className="space-y-1 flex-1 min-w-0">
                                      <div className="flex flex-wrap items-center gap-1.5">
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${objColor}`}>
                                          {prop.objectiveName || prop.objective}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-mono bg-white/10 text-white/75">
                                          {prop.sourceType?.toUpperCase() || 'RADAR'}
                                        </span>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] bg-blue-500/15 text-blue-200 border border-blue-500/25 truncate max-w-[200px]">
                                          {prop.matchedTopic}
                                        </span>
                                        <span className="text-[10px] font-mono text-white/50">
                                          {prop.targetDurationSeconds || 40}s
                                        </span>
                                      </div>
                                      <div className="text-xs font-bold text-white leading-snug">{prop.title}</div>
                                      <div className="text-[11px] text-amber-200/90">
                                        <strong>Hook:</strong> "{prop.hook}"
                                      </div>
                                    </div>
                                  </div>

                                  <div className="flex items-center gap-1.5 shrink-0">
                                    <button
                                      type="button"
                                      onClick={() =>
                                        setExpandedProposalIds((prev) => ({ ...prev, [prop.id]: !isExp }))
                                      }
                                      className="px-2 py-1 rounded-lg bg-white/5 hover:bg-white/10 text-[10px] text-white/70 flex items-center gap-0.5"
                                    >
                                      {isExp ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                                      <span>Guión</span>
                                    </button>

                                    {!isCreated ? (
                                      <button
                                        type="button"
                                        disabled={isMaterializing}
                                        onClick={() => handleMaterializeProposals([prop.id])}
                                        className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold disabled:opacity-50"
                                      >
                                        Crear solo este
                                      </button>
                                    ) : (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenCreatedVideo(prop.createdVideoId)}
                                        className="px-2.5 py-1 rounded-lg bg-emerald-600/30 hover:bg-emerald-600/50 border border-emerald-400/40 text-emerald-200 text-[10px] font-bold flex items-center gap-1"
                                      >
                                        <Play className="w-3 h-3" /> Abrir
                                      </button>
                                    )}

                                    <button
                                      type="button"
                                      onClick={() => handleDeleteAutopilotProp(prop.id)}
                                      className="p-1 text-white/30 hover:text-red-400"
                                      title="Descartar propuesta"
                                    >
                                      <X className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>

                                {isExp && (
                                  <div className="pt-2 border-t border-white/10 space-y-1.5 text-[11px]">
                                    <div className="text-white/55">
                                      <strong>Fuente:</strong>{' '}
                                      {prop.sourceUrl ? (
                                        <a
                                          href={prop.sourceUrl}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-cyan-300 hover:underline"
                                        >
                                          {prop.sourceTitle}
                                        </a>
                                      ) : (
                                        prop.sourceTitle
                                      )}
                                      {prop.sourceSummary && ` — ${prop.sourceSummary}`}
                                    </div>
                                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                                      {(prop.scenes || []).map((sc) => (
                                        <div key={sc.id} className="p-2 rounded-xl bg-black/50 border border-white/5">
                                          <div className="text-[10px] font-mono text-cyan-300">
                                            {sc.name} ({sc.timeRange})
                                          </div>
                                          <div className="text-[11px] text-white/85 mt-0.5">{sc.voiceover}</div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })()}
                </div>
              </div>
            )}
          </div>

          {/* Left Footer Status Strip */}
          <div className="shrink-0 px-4 py-2 bg-black/50 border-t border-white/5 flex items-center justify-between text-[11px] text-white/50">
            <div className="flex items-center gap-3 truncate">
              <span>Foco actual: <strong className="text-blue-400">{activeNicheObj?.name || 'Ninguno'}</strong></span>
              <span className="text-white/20">•</span>
              <span>{activeAudiencesList.length} aud. activa(s) ({selectedPainsCount} dolores)</span>
              <span className="hidden xl:inline text-white/20">•</span>
              <span className="hidden xl:inline text-emerald-300 font-mono text-[10px]">
                {contentRadar.targetDurationMode === 'fixed' ? `${contentRadar.targetDurationSeconds}s` : 'Auto (22–45s)'} • Mix {contentRadar.objectiveMix.awareness}/{contentRadar.objectiveMix.interaction}/{contentRadar.objectiveMix.authority}/{contentRadar.objectiveMix.conversion}
              </span>
            </div>
            <span className="text-white/40 font-mono text-[10px]">
              {activeLeftTab.toUpperCase()}
            </span>
          </div>
        </div>

        {/* =========================================================
            RIGHT COLUMN: COPILOTO ESTRATÉGICO IA (5 Cols)
            (Comienza inmediatamente arriba y mantiene visible el chat)
           ========================================================= */}
        <div className="lg:col-span-5 flex flex-col min-h-0 rounded-2xl glass-panel border border-white/15 overflow-hidden shadow-2xl">

          {/* Copilot Header */}
          <div className="shrink-0 p-3 bg-black/50 border-b border-white/10 space-y-2">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center">
                  <Bot className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-white tracking-tight leading-tight">
                    Copiloto Estratégico IA
                  </h4>
                  <span className="text-[10px] text-white/40 leading-none">
                    Peloteo de ideas y síntesis por topic
                  </span>
                </div>
              </div>

              {/* Context Window Meter */}
              <div className="flex items-center gap-2 bg-black/60 px-2.5 py-1 rounded-xl border border-white/5">
                <div className="text-right">
                  <div className="text-[8px] uppercase font-bold text-white/40 leading-none">Contexto</div>
                  <div className={`text-[9px] font-mono font-bold leading-none ${
                    isContextCritical ? 'text-red-400' : contextPercentage > 50 ? 'text-amber-400' : 'text-green-400'
                  }`}>
                    {totalTokens.toLocaleString()} tk ({contextPercentage}%)
                  </div>
                </div>
                <div className="w-10 h-1.5 bg-white/10 rounded-full overflow-hidden">
                  <div
                    className={`h-full transition-all duration-300 ${
                      isContextCritical ? 'bg-red-500' : contextPercentage > 50 ? 'bg-amber-400' : 'bg-green-400'
                    }`}
                    style={{ width: `${contextPercentage}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Topic Switcher Pills (Sincroniza con el panel izquierdo) */}
            <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 p-0.5 bg-black/60 rounded-xl border border-white/5">
              {[
                { id: 'message', label: 'Mensaje' },
                { id: 'niches', label: 'Nichos' },
                { id: 'audiences', label: 'Audiencias' },
                { id: 'pains', label: 'Dolores' },
                { id: 'rules', label: 'Reglas' },
                { id: 'radar', label: 'Rubro/Mix' }
              ].map(t => (
                <button
                  key={t.id}
                  onClick={() => handleSelectCopilotTopic(t.id)}
                  className={`py-1 text-center text-[10px] font-bold rounded-lg transition-all ${
                    activeTopic === t.id
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'text-white/50 hover:text-white'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {/* Multi-thread switcher */}
            <div className="flex items-center justify-between text-[10px] pt-0.5">
              <div className="flex items-center gap-1.5 overflow-x-auto max-w-[220px]">
                {topicThreads.map((th, idx) => (
                  <button
                    key={th.id || idx}
                    onClick={() => setActiveThreadIndex(idx)}
                    className={`px-2 py-0.5 rounded text-[10px] font-medium transition-all ${
                      activeThreadIndex === idx
                        ? 'bg-white/20 text-white font-bold'
                        : 'text-white/40 hover:text-white'
                    }`}
                  >
                    {th.title || `Chat ${idx + 1}`}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleCreateNewThread}
                className="text-[10px] text-blue-400 hover:text-blue-300 font-semibold flex items-center gap-0.5 shrink-0"
              >
                <Plus className="w-3 h-3" /> Nuevo Chat
              </button>
            </div>
          </div>

          {/* Critical Context 80% Warning Banner */}
          {isContextCritical && (
            <div className="p-2.5 bg-red-950/40 border-b border-red-500/30 flex items-center justify-between gap-2 text-xs shrink-0">
              <div className="flex items-center gap-1.5 text-red-300">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-400" />
                <span className="text-[10px] leading-tight">
                  Ventana al <strong>{contextPercentage}%</strong>. Compacta para evitar alucinaciones.
                </span>
              </div>
              <button
                onClick={handleCompactChat}
                disabled={isCompacting}
                className="px-2 py-0.5 rounded-lg bg-red-600 text-white text-[9px] font-bold hover:bg-red-500 shrink-0"
              >
                {isCompacting ? 'Compactando...' : 'Compactar Contexto'}
              </button>
            </div>
          )}

          {/* Messages Scroll Area (Takes remaining vertical space) */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
            {currentThread.messages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={idx}
                  className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : ''}`}
                >
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[9px] font-bold ${
                    isUser ? 'bg-blue-600 text-white' : 'bg-white/10 text-cyan-300'
                  }`}>
                    {isUser ? 'Tú' : <Bot className="w-3 h-3" />}
                  </div>

                  <div className={`p-2.5 rounded-2xl text-xs max-w-[85%] leading-relaxed ${
                    isUser
                      ? 'bg-blue-600/30 border border-blue-500/40 text-white rounded-tr-none'
                      : 'bg-black/50 border border-white/10 text-white/90 rounded-tl-none whitespace-pre-wrap'
                  }`}>
                    {msg.content}
                  </div>
                </div>
              );
            })}
            {isSending && (
              <div className="flex items-center gap-2 text-xs text-white/40 italic p-1.5">
                <RefreshCw className="w-3 h-3 animate-spin text-blue-400" />
                <span>El Estratega IA está analizando {activeTopic}...</span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Pinned Bottom Actions & Input (Always visible on screen!) */}
          <div className="shrink-0 p-2.5 border-t border-white/10 bg-black/60 space-y-1.5">
            {/* Batch Synthesis Button */}
            <button
              type="button"
              onClick={handleSynthesizeAndApply}
              disabled={isSynthesizing}
              className="w-full py-1.5 px-3 rounded-xl bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-md transition-all active:scale-[0.98]"
            >
              <Sparkles className="w-3 h-3 text-yellow-300" />
              <span>{isSynthesizing ? 'Extrayendo...' : `Sintetizar y Agregar Todos (${activeTopic})`}</span>
            </button>

            {/* Chat Input Form */}
            <form onSubmit={handleSendMessage} className="flex gap-1.5">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`Pregunta o debate sobre ${activeTopic}...`}
                className="flex-1 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={isSending || !chatInput.trim()}
                className="p-1.5 px-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-30 transition-all shrink-0 flex items-center justify-center"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
