import React, { useState, useEffect, useMemo } from 'react';
import {
  LayoutDashboard,
  Radar,
  BarChart3,
  Brain,
  ExternalLink,
  RefreshCw,
  Sparkles,
  FileText,
  Play,
  Link2,
  Instagram,
  Flame,
  ThumbsUp,
  AlertTriangle,
  CheckCircle2,
  Eye,
  Heart,
  MessageCircle,
  Bookmark,
  Share2,
  Clock,
  SlidersHorizontal,
  Settings,
  X,
  Plus,
  Check,
  Loader2,
  ArrowUpRight,
  Trash2,
  Star,
  Download
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';

const SOURCE_META = {
  pubmed: {
    label: 'PubMed',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
  },
  rss: {
    label: 'RSS / Blog',
    badgeClass: 'bg-sky-500/15 text-sky-300 border-sky-500/30'
  },
  youtube: {
    label: 'YouTube',
    badgeClass: 'bg-red-500/15 text-red-300 border-red-500/30'
  },
  curated: {
    label: 'Radar Curado',
    badgeClass: 'bg-purple-500/15 text-purple-300 border-purple-500/30'
  }
};

const OBJECTIVE_LABELS = {
  awareness: 'Awareness (Viral)',
  interaction: 'Interacción',
  authority: 'Autoridad',
  conversion: 'Conversión / Ads'
};

const OBJECTIVE_BADGE = {
  awareness: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  interaction: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  authority: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  conversion: 'bg-amber-500/15 text-amber-300 border-amber-500/30'
};

const RATING_CONFIG = {
  winner: {
    label: '🔥 Ganador',
    btnActive: 'bg-emerald-500/25 border-emerald-400 text-emerald-200 shadow-[0_0_15px_rgba(16,185,129,0.2)]',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
  },
  solid: {
    label: '👍 Sólido',
    btnActive: 'bg-blue-500/25 border-blue-400 text-blue-200',
    badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30'
  },
  low: {
    label: '💤 Flojo',
    btnActive: 'bg-rose-500/25 border-rose-400 text-rose-200',
    badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30'
  },
  unrated: {
    label: 'Sin calificar',
    btnActive: 'bg-white/10 border-white/25 text-white',
    badge: 'bg-white/[0.06] text-white/55 border-white/15'
  }
};

const DIAGNOSTIC_HIGHLIGHTS = [
  'Hook magnético',
  'Muchos guardados',
  'Muchos compartidos',
  'Alta retención',
  'Buen debate en comentarios',
  'Caída en los primeros 3s',
  'Tema demasiado específico',
  'CTA ignorado'
];

function formatNumber(n) {
  const num = Number(n) || 0;
  if (num >= 1000000) return `${(num / 1000000).toFixed(1)}M`;
  if (num >= 1000) return `${(num / 1000).toFixed(1)}k`;
  return String(num);
}

function VideoPerformanceCard({
  video,
  projectId,
  onPerformanceSaved,
  onOpenInEditor
}) {
  const initialPerf = video?.performance || {};
  const [rating, setRating] = useState(initialPerf.rating || 'unrated');
  const [reelUrl, setReelUrl] = useState(initialPerf.reelUrl || '');
  const [views, setViews] = useState(initialPerf.views || 0);
  const [likes, setLikes] = useState(initialPerf.likes || 0);
  const [comments, setComments] = useState(initialPerf.comments || 0);
  const [saves, setSaves] = useState(initialPerf.saves || 0);
  const [shares, setShares] = useState(initialPerf.shares || 0);
  const [retentionPct, setRetentionPct] = useState(initialPerf.retentionPct || 0);
  const [highlights, setHighlights] = useState(Array.isArray(initialPerf.highlights) ? initialPerf.highlights : []);
  const [notes, setNotes] = useState(initialPerf.notes || '');
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const p = video?.performance || {};
    setRating(p.rating || 'unrated');
    setReelUrl(p.reelUrl || '');
    setViews(p.views || 0);
    setLikes(p.likes || 0);
    setComments(p.comments || 0);
    setSaves(p.saves || 0);
    setShares(p.shares || 0);
    setRetentionPct(p.retentionPct || 0);
    setHighlights(Array.isArray(p.highlights) ? p.highlights : []);
    setNotes(p.notes || '');
  }, [video?.id, video?.performance?.lastSyncedAt, video?.performance?.rating]);

  const toggleHighlight = (tag) => {
    setHighlights((prev) =>
      prev.includes(tag) ? prev.filter((item) => item !== tag) : [...prev, tag]
    );
  };

  const handleFetchYtDlp = async () => {
    if (!reelUrl.trim()) {
      toast.error('Pega el link del Reel de Instagram (o TikTok/Short) primero.');
      return;
    }
    setExtracting(true);
    try {
      const res = await api.fetchReelMetrics(projectId, video.id, { reelUrl: reelUrl.trim() });
      const perf = res.performance || {};
      setViews(perf.views || 0);
      setLikes(perf.likes || 0);
      setComments(perf.comments || 0);
      if (perf.rating) setRating(perf.rating);
      if (res.project && onPerformanceSaved) {
        onPerformanceSaved(res.project, res.performanceMemory);
      }
      toast.success(
        `Métricas extraídas (${formatNumber(perf.views)} vistas, ${formatNumber(perf.likes)} likes)`
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setExtracting(false);
    }
  };

  const handleSave = async (overrideRating = null) => {
    const nextRating = overrideRating || rating;
    if (overrideRating) setRating(overrideRating);
    setSaving(true);
    try {
      const res = await api.updateVideoPerformance(projectId, video.id, {
        rating: nextRating,
        reelUrl: reelUrl.trim(),
        views: Number(views) || 0,
        likes: Number(likes) || 0,
        comments: Number(comments) || 0,
        saves: Number(saves) || 0,
        shares: Number(shares) || 0,
        retentionPct: Number(retentionPct) || 0,
        highlights,
        notes: notes.trim(),
        syncSource: initialPerf.syncSource || 'manual'
      });
      if (res.project && onPerformanceSaved) {
        onPerformanceSaved(res.project, res.performanceMemory);
      }
      toast.success(`Calificación guardada para "${video.title}"`);
    } catch (err) {
      toast.error(`Error al guardar calificación: ${err.message}`);
    } finally {
      setSaving(false);
    }
  };

  const ratingStyle = RATING_CONFIG[rating] || RATING_CONFIG.unrated;
  const hookPreview = video?.script?.scenes?.[0]?.voiceover || video?.script?.angle || '';
  const sourceMeta = video?.sourceMeta;

  return (
    <div className="p-4 rounded-2xl glass-card border border-white/10 space-y-3.5">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded-full border ${
                OBJECTIVE_BADGE[video.objective] || OBJECTIVE_BADGE.awareness
              }`}
            >
              {OBJECTIVE_LABELS[video.objective] || video.objective}
            </span>
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${ratingStyle.badge}`}>
              {ratingStyle.label}
            </span>
            {sourceMeta?.matchedTopic && (
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-white/[0.06] text-white/75 border border-white/10">
                {sourceMeta.matchedTopic}
              </span>
            )}
            <span className="text-[10px] text-white/45 font-mono">
              {video?.script?.totalDuration || 40}s • {video?.format?.name || 'Modular'}
            </span>
          </div>

          <h4 className="text-sm font-bold text-white truncate" title={video.title}>
            {video.title}
          </h4>

          {hookPreview && (
            <p className="text-xs text-white/60 line-clamp-1">
              <span className="text-cyan-300/80 font-semibold">Hook:</span> "{hookPreview}"
            </p>
          )}

          {sourceMeta?.sourceTitle && (
            <div className="flex items-center gap-1.5 text-[11px] text-white/50">
              <FileText className="w-3 h-3 text-emerald-400 shrink-0" />
              <span className="truncate">Fuente: {sourceMeta.sourceTitle}</span>
              {sourceMeta.sourceUrl && (
                <a
                  href={sourceMeta.sourceUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-0.5 shrink-0"
                >
                  Abrir <ExternalLink className="w-2.5 h-2.5" />
                </a>
              )}
            </div>
          )}
        </div>

        {/* 1-Click Rating Pills + Open in Editor */}
        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
          {['winner', 'solid', 'low'].map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => handleSave(key)}
              disabled={saving}
              className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition-all ${
                rating === key
                  ? RATING_CONFIG[key].btnActive
                  : 'bg-white/[0.03] border-white/10 text-white/65 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              {RATING_CONFIG[key].label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => onOpenInEditor(video.id)}
            className="px-2.5 py-1.5 rounded-xl text-[11px] font-semibold bg-blue-500/15 hover:bg-blue-500/30 text-blue-200 border border-blue-500/30 flex items-center gap-1"
            title="Abrir este video en el flujo de edición"
          >
            <span>Editar</span>
            <ArrowUpRight className="w-3 h-3" />
          </button>
        </div>
      </div>

      {/* Reel URL + yt-dlp Auto-Extractor */}
      <div className="flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Link2 className="w-3.5 h-3.5 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="url"
            value={reelUrl}
            onChange={(e) => setReelUrl(e.target.value)}
            placeholder="Pega URL del Reel publicado (https://www.instagram.com/reel/...)"
            className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500"
          />
        </div>
        <button
          type="button"
          onClick={handleFetchYtDlp}
          disabled={extracting}
          className="px-3 py-1.5 rounded-xl bg-white/[0.07] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
        >
          {extracting ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-400" />
          ) : (
            <RefreshCw className="w-3.5 h-3.5 text-cyan-400" />
          )}
          <span>Extraer Métricas (yt-dlp)</span>
        </button>
      </div>

      {/* Editable Metrics Grid */}
      <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
        {[
          { label: 'Vistas', icon: Eye, val: views, setter: setViews },
          { label: 'Likes', icon: Heart, val: likes, setter: setLikes },
          { label: 'Comentarios', icon: MessageCircle, val: comments, setter: setComments },
          { label: 'Guardados', icon: Bookmark, val: saves, setter: setSaves },
          { label: 'Compartidos', icon: Share2, val: shares, setter: setShares },
          { label: '% Retención', icon: Clock, val: retentionPct, setter: setRetentionPct }
        ].map((metric) => {
          const MIcon = metric.icon;
          return (
            <div key={metric.label} className="p-2 rounded-xl bg-black/35 border border-white/[0.07]">
              <label className="flex items-center gap-1 text-[10px] text-white/50 mb-1 truncate">
                <MIcon className="w-3 h-3 text-white/45 shrink-0" />
                <span>{metric.label}</span>
              </label>
              <input
                type="number"
                min="0"
                value={metric.val}
                onChange={(e) => metric.setter(e.target.value)}
                className="w-full bg-transparent text-xs font-bold font-mono text-white focus:outline-none"
              />
            </div>
          );
        })}
      </div>

      {/* Diagnostic Tags + Notes */}
      <div className="space-y-2">
        <div className="flex flex-wrap gap-1.5">
          {DIAGNOSTIC_HIGHLIGHTS.map((tag) => {
            const active = highlights.includes(tag);
            const isBad = tag.includes('Caída') || tag.includes('específico') || tag.includes('ignorado');
            return (
              <button
                key={tag}
                type="button"
                onClick={() => toggleHighlight(tag)}
                className={`px-2 py-1 rounded-lg text-[10px] font-medium border transition-all ${
                  active
                    ? isBad
                      ? 'bg-rose-500/20 border-rose-400/50 text-rose-200'
                      : 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                    : 'bg-white/[0.03] border-white/10 text-white/55 hover:text-white'
                }`}
              >
                {tag}
              </button>
            );
          })}
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Nota para que la IA aprenda (ej. El mito inicial disparó guardados en mujeres 30-45...)"
            className="flex-1 px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500"
          />
          <button
            type="button"
            onClick={() => handleSave()}
            disabled={saving}
            className="px-3.5 py-1.5 rounded-xl glass-button-primary text-xs font-bold flex items-center justify-center gap-1.5 shrink-0 disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
            <span>Guardar Calificación</span>
          </button>
        </div>
      </div>
    </div>
  );
}

export default function DashboardView({
  projects = [],
  currentProject = null,
  onSelectBrandForDashboard,
  onProjectUpdated,
  onOpenVideoInEditor,
  onNavigateToStage1Radar,
  onOpenSettings
}) {
  const activeProject = currentProject || projects[0] || null;
  const [activeTab, setActiveTab] = useState('radar'); // 'radar' | 'performance'

  // Radar discover state
  const [customQuery, setCustomQuery] = useState('');
  const [customYoutubeUrl, setCustomYoutubeUrl] = useState('');
  const [discovering, setDiscovering] = useState(false);
  const [generatingFromSourceId, setGeneratingFromSourceId] = useState(null);
  const [objectiveOverrides, setObjectiveOverrides] = useState({});
  const [durationOverride, setDurationOverride] = useState(
    activeProject?.brandCore?.contentRadar?.targetDurationMode === 'fixed'
      ? activeProject?.brandCore?.contentRadar?.targetDurationSeconds || 30
      : 'auto'
  );

  // Side-by-Side Source + Script Inspector Modal
  const [inspectedProposal, setInspectedProposal] = useState(null);
  const [creatingFromModal, setCreatingFromModal] = useState(false);

  // Instagram Graph API & Performance state
  const [instagramStatus, setInstagramStatus] = useState({ configured: false, businessId: '' });
  const [isIgModalOpen, setIsIgModalOpen] = useState(false);
  const [igTokenInput, setIgTokenInput] = useState('');
  const [igBusinessIdInput, setIgBusinessIdInput] = useState('');
  const [savingIgCreds, setSavingIgCreds] = useState(false);
  const [syncingIg, setSyncingIg] = useState(false);
  const [recentIgReels, setRecentIgReels] = useState([]);
  const [linkTargetByReel, setLinkTargetByReel] = useState({});
  const [performanceMemory, setPerformanceMemory] = useState(null);

  // 3-Layer Learning Memory ("Cerebro IA")
  const [learningMemory, setLearningMemory] = useState(null);
  const [learningPhases, setLearningPhases] = useState([]);
  const [templateRoleStats, setTemplateRoleStats] = useState([]);
  const [loadingBrain, setLoadingBrain] = useState(false);
  const [newRulePhase, setNewRulePhase] = useState('04_visual');
  const [newRuleText, setNewRuleText] = useState('');
  const [editingRuleId, setEditingRuleId] = useState(null);
  const [editingRuleText, setEditingRuleText] = useState('');
  const [exportingMd, setExportingMd] = useState(false);
  const [consolidatingBrain, setConsolidatingBrain] = useState(false);
  const [consolidationSummary, setConsolidationSummary] = useState('');

  const refreshLearningBrain = async () => {
    setLoadingBrain(true);
    try {
      const res = await api.getLearningMemory(activeProject?.id || null);
      if (res.memory) setLearningMemory(res.memory);
      if (Array.isArray(res.phases)) setLearningPhases(res.phases);
      if (Array.isArray(res.templateRoleStats)) setTemplateRoleStats(res.templateRoleStats);
    } catch {}
    finally {
      setLoadingBrain(false);
    }
  };

  useEffect(() => {
    refreshLearningBrain();
  }, [activeProject?.id]);

  const handleAddRule = async (e) => {
    e.preventDefault();
    if (!newRuleText.trim()) return;
    try {
      const res = await api.addLearningRule({
        phase: newRulePhase,
        text: newRuleText.trim(),
        source: 'manual',
        approved: true
      });
      if (res.memory) setLearningMemory(res.memory);
      setNewRuleText('');
      toast.success('Regla agregada a Capa 3 del Cerebro IA');
    } catch (err) {
      toast.error(`Error agregando regla: ${err.message}`);
    }
  };

  const handleToggleRuleApprove = async (rule) => {
    try {
      const res = await api.updateLearningRule(rule.id, { approved: !rule.approved });
      if (res.memory) setLearningMemory(res.memory);
    } catch (err) {
      toast.error(`Error actualizando regla: ${err.message}`);
    }
  };

  const handleSaveRuleEdit = async (ruleId) => {
    if (!editingRuleText.trim()) return;
    try {
      const res = await api.updateLearningRule(ruleId, { text: editingRuleText.trim() });
      if (res.memory) setLearningMemory(res.memory);
      setEditingRuleId(null);
      setEditingRuleText('');
      toast.success('Regla actualizada');
    } catch (err) {
      toast.error(`Error editando regla: ${err.message}`);
    }
  };

  const handleDeleteRule = async (ruleId) => {
    try {
      const res = await api.deleteLearningRule(ruleId);
      if (res.memory) setLearningMemory(res.memory);
      toast.success('Regla eliminada');
    } catch (err) {
      toast.error(`Error eliminando regla: ${err.message}`);
    }
  };

  const handleExportLearningMd = async () => {
    setExportingMd(true);
    try {
      const res = await api.exportLearningMemoryMd();
      toast.success(`Exportado a ${res.relativePath || 'Referencias/APRENDIZAJES.md'}`);
    } catch (err) {
      toast.error(`Error exportando Markdown: ${err.message}`);
    } finally {
      setExportingMd(false);
    }
  };

  const handleConsolidateBrain = async () => {
    setConsolidatingBrain(true);
    try {
      const res = await api.consolidateLearningMemory({ brandId: activeProject?.id || null });
      if (res.memory) setLearningMemory(res.memory);
      if (Array.isArray(res.templateRoleStats)) setTemplateRoleStats(res.templateRoleStats);
      if (res.summary) setConsolidationSummary(res.summary);
      toast.success(res.summary || 'Consolidación AutoDream completada');
    } catch (err) {
      toast.error(`Error consolidando aprendizajes: ${err.message}`);
    } finally {
      setConsolidatingBrain(false);
    }
  };

  useEffect(() => {
    const r = activeProject?.brandCore?.contentRadar;
    setDurationOverride(r?.targetDurationMode === 'fixed' ? r?.targetDurationSeconds || 30 : 'auto');
  }, [
    activeProject?.id,
    activeProject?.brandCore?.contentRadar?.targetDurationMode,
    activeProject?.brandCore?.contentRadar?.targetDurationSeconds
  ]);

  useEffect(() => {
    api.getSettingsStatus().then((res) => {
      setInstagramStatus({
        configured: Boolean(res?.instagramConfigured),
        businessId: res?.instagramBusinessId || ''
      });
      if (res?.instagramBusinessId) {
        setIgBusinessIdInput(res.instagramBusinessId);
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    if (!activeProject?.id) return;
    api.getPerformanceMemory(activeProject.id)
      .then((res) => {
        if (res?.performanceMemory) setPerformanceMemory(res.performanceMemory);
      })
      .catch(() => {});
  }, [activeProject?.id, activeProject?.updatedAt]);

  const radar = activeProject?.brandCore?.contentRadar || activeProject?.brandStrategy?.contentRadar || {};
  const mix = radar.objectiveMix || { awareness: 80, interaction: 0, authority: 20, conversion: 0 };
  const discoveredTopics = Array.isArray(activeProject?.discoveredTopics) ? activeProject.discoveredTopics : [];
  const pendingQueue = useMemo(
    () => (Array.isArray(activeProject?.autopilotQueue) ? activeProject.autopilotQueue.filter((p) => p.status !== 'created') : []),
    [activeProject?.autopilotQueue]
  );
  const videos = Array.isArray(activeProject?.videos) ? activeProject.videos : [];

  const perfCounts = useMemo(() => {
    let winners = 0;
    let solid = 0;
    let low = 0;
    for (const v of videos) {
      if (v?.performance?.rating === 'winner') winners += 1;
      else if (v?.performance?.rating === 'solid') solid += 1;
      else if (v?.performance?.rating === 'low') low += 1;
    }
    return { winners, solid, low };
  }, [videos]);

  const handleDiscoverTopics = async () => {
    if (!activeProject) return;
    setDiscovering(true);
    try {
      const res = await api.discoverAutopilotTopics(activeProject.id, {
        customQuery: customQuery.trim(),
        customYoutubeUrl: customYoutubeUrl.trim()
      });
      if (res.project && onProjectUpdated) {
        onProjectUpdated(res.project);
      }
      const s = res.sourcesUsed || {};
      toast.success(
        `Radar actualizado: ${res.discoveredTopics?.length || 0} fuentes listas (PubMed: ${s.pubmed || 0}, RSS: ${s.rss || 0}, YouTube: ${s.youtube || 0})`
      );
    } catch (err) {
      toast.error(`Error explorando fuentes: ${err.message}`);
    } finally {
      setDiscovering(false);
    }
  };

  const handleGenerateScriptFromTopic = async (topicItem) => {
    if (!activeProject) return;
    setGeneratingFromSourceId(topicItem.id);
    try {
      const objective = objectiveOverrides[topicItem.id] || topicItem.recommendedObjective || 'awareness';
      const res = await api.proposeFromAutopilotSource(activeProject.id, {
        findingId: topicItem.id,
        finding: topicItem,
        objective,
        targetDurationSeconds:
          durationOverride === 'auto' ? 'auto' : Number(durationOverride) || 'auto'
      });
      if (res.project && onProjectUpdated) {
        onProjectUpdated(res.project);
      }
      if (res.proposal) {
        setInspectedProposal(res.proposal);
        toast.success('Guion y fuente listos para revisión');
      }
    } catch (err) {
      toast.error(`Error generando guion: ${err.message}`);
    } finally {
      setGeneratingFromSourceId(null);
    }
  };

  const handleMaterializeInspected = async () => {
    if (!activeProject || !inspectedProposal) return;
    setCreatingFromModal(true);
    try {
      const res = await api.materializeAutopilot(activeProject.id, {
        proposalIds: [inspectedProposal.id]
      });
      setInspectedProposal(null);
      if (res.project && onOpenVideoInEditor) {
        onOpenVideoInEditor(res.project);
        toast.success(`Video "${inspectedProposal.title}" creado y abierto en el editor.`);
      }
    } catch (err) {
      toast.error(`Error creando video: ${err.message}`);
    } finally {
      setCreatingFromModal(false);
    }
  };

  const handleDeletePendingProposal = async (proposalId) => {
    if (!activeProject) return;
    try {
      const res = await api.deleteAutopilotProposal(activeProject.id, proposalId);
      if (res.project && onProjectUpdated) onProjectUpdated(res.project);
      if (inspectedProposal?.id === proposalId) setInspectedProposal(null);
      toast.success('Propuesta descartada');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleSaveInstagramCredentials = async (e) => {
    e.preventDefault();
    if (!igTokenInput.trim() || !igBusinessIdInput.trim()) {
      toast.error('Ingresa tanto el Instagram Business ID como el Access Token.');
      return;
    }
    setSavingIgCreds(true);
    try {
      await api.saveSettings({
        instagramAccessToken: igTokenInput.trim(),
        instagramBusinessId: igBusinessIdInput.trim()
      });
      setInstagramStatus({ configured: true, businessId: igBusinessIdInput.trim() });
      setIgTokenInput('');
      setIsIgModalOpen(false);
      toast.success('Credenciales de Instagram Graph API guardadas en .env.local');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSavingIgCreds(false);
    }
  };

  const handleSyncInstagramGraph = async () => {
    if (!activeProject) return;
    if (!instagramStatus.configured) {
      setIsIgModalOpen(true);
      return;
    }
    setSyncingIg(true);
    try {
      const res = await api.syncInstagramMetrics(activeProject.id);
      if (res.project && onProjectUpdated) onProjectUpdated(res.project);
      if (res.performanceMemory) setPerformanceMemory(res.performanceMemory);
      setRecentIgReels(Array.isArray(res.recentReels) ? res.recentReels : []);
      toast.success(
        `Instagram sincronizado: ${res.matchedCount || 0} videos emparejados automáticamente (${res.recentReels?.length || 0} Reels leídos).`
      );
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSyncingIg(false);
    }
  };

  const handleLinkReelToVideo = async (reel) => {
    const videoId = linkTargetByReel[reel.igMediaId];
    if (!videoId || !activeProject) {
      toast.error('Selecciona a qué video de la marca corresponde este Reel.');
      return;
    }
    try {
      const res = await api.updateVideoPerformance(activeProject.id, videoId, {
        igMediaId: reel.igMediaId,
        reelUrl: reel.permalink,
        views: reel.views,
        reach: reel.reach,
        likes: reel.likes,
        comments: reel.comments,
        saves: reel.saves,
        shares: reel.shares,
        avgWatchTimeSec: reel.avgWatchTimeSec,
        rating: 'auto',
        syncSource: 'instagram-graph'
      });
      if (res.project && onProjectUpdated) onProjectUpdated(res.project);
      if (res.performanceMemory) setPerformanceMemory(res.performanceMemory);
      toast.success('Métricas del Reel vinculadas al video seleccionado.');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleOpenVideo = async (videoId) => {
    if (!activeProject) return;
    try {
      const res = await api.selectVideo(activeProject.id, videoId);
      if (res.project && onOpenVideoInEditor) {
        onOpenVideoInEditor(res.project);
      }
    } catch (err) {
      toast.error(err.message);
    }
  };

  if (!activeProject) {
    return (
      <div className="h-full flex items-center justify-center p-6">
        <div className="max-w-md text-center space-y-3 p-6 rounded-3xl glass-panel">
          <LayoutDashboard className="w-8 h-8 text-blue-400 mx-auto" />
          <h2 className="text-lg font-bold text-white">Sin marcas creadas aún</h2>
          <p className="text-xs text-white/60">
            Crea primero un proyecto de marca en "1. Proyectos" para activar el Dashboard de Temas y Rendimiento.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-4 min-h-0 overflow-y-auto pr-1 pb-6">
      {/* Top Hero Header & Brand Switcher */}
      <div className="p-4 sm:p-5 rounded-3xl glass-panel border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shrink-0">
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-blue-500/25 to-cyan-500/20 border border-blue-400/30 flex items-center justify-center shrink-0">
            <LayoutDashboard className="w-5 h-5 text-blue-300" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
                Dashboard de Contenido & Rendimiento
              </h2>
              <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                {activeProject.name}
              </span>
            </div>
            <p className="text-xs text-white/60 mt-0.5">
              Explora fuentes reales antes de generar guiones, revisa Fuente + Guion lado a lado y conecta Instagram para aprender de tus mejores videos.
            </p>
          </div>
        </div>

        {projects.length > 1 && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-[11px] text-white/45 font-semibold">Marca:</span>
            {projects.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectBrandForDashboard && onSelectBrandForDashboard(p.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                  p.id === activeProject.id
                    ? 'bg-blue-500/25 border-blue-400 text-white'
                    : 'bg-white/[0.03] border-white/10 text-white/65 hover:text-white'
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 shrink-0">
        <div className="p-3.5 rounded-2xl glass-card border border-white/10 space-y-1">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-wider font-bold text-white/45">
              Mix & Duración Objetivo
            </span>
            <button
              type="button"
              onClick={() => onNavigateToStage1Radar && onNavigateToStage1Radar(activeProject.id)}
              className="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-0.5"
            >
              <SlidersHorizontal className="w-3 h-3" /> Editar
            </button>
          </div>
          <div className="text-sm font-bold text-white truncate">
            {radar.targetDurationMode === 'fixed'
              ? `${radar.targetDurationSeconds || 30}s fijos`
              : 'Adaptativa (~22–45s)'}{' '}
            • {radar.weeklyCadence || 7} videos/sem
          </div>
          <div className="text-[11px] text-cyan-300/85 font-mono truncate">
            {mix.awareness}% Awa • {mix.authority}% Aut • {mix.conversion}% Conv
          </div>
        </div>

        <div className="p-3.5 rounded-2xl glass-card border border-white/10 space-y-1">
          <span className="text-[10px] uppercase tracking-wider font-bold text-white/45">
            Radar de Topics Activos
          </span>
          <div className="text-sm font-bold text-white">
            {(radar.activeTopics || []).length} activos / {(radar.notRecommendedTopics || []).length} en pausa
          </div>
          <div className="text-[11px] text-white/55 truncate">
            {radar.industryName || 'Bienestar y Salud Integral'}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl glass-card border border-white/10 space-y-1">
          <span className="text-[10px] uppercase tracking-wider font-bold text-white/45">
            Videos Calificados ({videos.length} total)
          </span>
          <div className="text-sm font-bold text-white flex items-center gap-2">
            <span className="text-emerald-300">🔥 {perfCounts.winners}</span>
            <span className="text-blue-300">👍 {perfCounts.solid}</span>
            <span className="text-rose-300">💤 {perfCounts.low}</span>
          </div>
          <div className="text-[11px] text-white/55">
            {performanceMemory?.totalEvaluated > 0
              ? 'La IA ya usa estos patrones al escribir'
              : 'Califica o extrae métricas para entrenar la IA'}
          </div>
        </div>

        <div className="p-3.5 rounded-2xl glass-card border border-white/10 space-y-1">
          <span className="text-[10px] uppercase tracking-wider font-bold text-white/45">
            Conexión Instagram
          </span>
          <div className="text-sm font-bold text-white flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-emerald-400" />
            <span>yt-dlp Link Listo</span>
          </div>
          <div className="text-[11px] text-white/55 flex items-center justify-between gap-2">
            <span className="truncate">
              {instagramStatus.configured ? 'Graph API Conectada' : 'Graph API Opcional'}
            </span>
            <button
              type="button"
              onClick={() => setIsIgModalOpen(true)}
              className="text-blue-400 hover:text-blue-300 font-semibold shrink-0"
            >
              {instagramStatus.configured ? 'Ajustar' : 'Conectar'}
            </button>
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div className="flex items-center gap-2 p-1 rounded-2xl bg-white/[0.04] border border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab('radar')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === 'radar'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <Radar className="w-3.5 h-3.5" />
            <span>1. Temas & Fuentes Posibles</span>
            <span className="px-1.5 py-0.5 rounded-md bg-black/30 text-[10px] font-mono">
              {discoveredTopics.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('performance')}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === 'performance'
                ? 'bg-blue-600 text-white shadow-md'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>2. Métricas Instagram & Calificación</span>
            <span className="px-1.5 py-0.5 rounded-md bg-black/30 text-[10px] font-mono">
              {videos.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveTab('brain');
              refreshLearningBrain();
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all ${
              activeTab === 'brain'
                ? 'bg-violet-600 text-white shadow-md'
                : 'text-white/65 hover:text-white'
            }`}
          >
            <Brain className="w-3.5 h-3.5" />
            <span>3. Cerebro IA</span>
            <span className="px-1.5 py-0.5 rounded-md bg-black/30 text-[10px] font-mono">
              {learningMemory?.episodes?.length || 0} ep
            </span>
          </button>
        </div>

        {pendingQueue.length > 0 && (
          <div className="flex items-center gap-2 text-xs text-amber-200 bg-amber-500/10 border border-amber-500/25 px-3 py-1.5 rounded-xl">
            <Sparkles className="w-3.5 h-3.5 text-amber-400" />
            <span>{pendingQueue.length} guion(es) en espera de revisión</span>
            <button
              type="button"
              onClick={() => setInspectedProposal(pendingQueue[0])}
              className="underline font-bold hover:text-white"
            >
              Revisar ahora
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: RADAR DE TEMAS, FUENTES Y REVISIÓN FUENTE + GUION */}
      {activeTab === 'radar' && (
        <div className="space-y-4">
          {/* Discovery Controls */}
          <div className="p-4 rounded-2xl glass-panel border border-white/10 space-y-3">
            <div className="flex flex-col md:flex-row gap-2.5">
              <input
                type="text"
                value={customQuery}
                onChange={(e) => setCustomQuery(e.target.value)}
                placeholder="Tema específico opcional (ej. magnesio descanso, picos de glucosa, etiqueta colágeno)..."
                className="flex-1 px-3.5 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/35 focus:outline-none focus:border-blue-500"
              />
              <input
                type="url"
                value={customYoutubeUrl}
                onChange={(e) => setCustomYoutubeUrl(e.target.value)}
                placeholder="URL de YouTube opcional para extraer ideas..."
                className="flex-1 md:max-w-xs px-3.5 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/35 focus:outline-none focus:border-blue-500"
              />
              <button
                type="button"
                onClick={handleDiscoverTopics}
                disabled={discovering}
                className="px-4 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center justify-center gap-2 shrink-0 disabled:opacity-50"
              >
                {discovering ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Radar className="w-3.5 h-3.5" />
                )}
                <span>Explorar Fuentes (PubMed + RSS + YouTube)</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-white/55">
              <span>
                Filtra contra tus <strong>Topics Activos</strong> omitiendo <strong>No Recomendados</strong>.{' '}
                <span className="text-cyan-300/80">
                  Auto: Interacción ~22s • Awareness ~30s • Conversión ~35s • Autoridad ~45s
                </span>
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1">Duración:</span>
                <button
                  type="button"
                  onClick={() => setDurationOverride('auto')}
                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                    durationOverride === 'auto'
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-100'
                      : 'bg-black/40 border-white/15 text-white/60 hover:text-white'
                  }`}
                >
                  Auto (Por Objetivo)
                </button>
                {[22, 30, 35, 45, 60].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setDurationOverride(sec)}
                    className={`px-2 py-1 rounded-lg text-[11px] font-mono border transition-all ${
                      durationOverride !== 'auto' && Number(durationOverride) === sec
                        ? 'bg-blue-500/25 border-blue-400 text-blue-100 font-bold'
                        : 'bg-black/40 border-white/15 text-white/55 hover:text-white'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
                <input
                  type="number"
                  min="10"
                  max="180"
                  placeholder="seg"
                  value={durationOverride === 'auto' ? '' : durationOverride}
                  onChange={(e) => setDurationOverride(e.target.value || 'auto')}
                  className="w-14 px-2 py-1 rounded-lg bg-black/40 border border-white/15 text-xs font-mono text-white text-center placeholder-white/30"
                />
                <span>seg</span>
              </div>
            </div>
          </div>

          {/* Generated Scripts Queue Strip */}
          {pendingQueue.length > 0 && (
            <div className="p-4 rounded-2xl glass-panel border border-cyan-500/25 space-y-2.5">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-1.5">
                  <FileText className="w-3.5 h-3.5" />
                  Guiones Listos para Revisar (Fuente + Tabla de Guion)
                </h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
                {pendingQueue.map((prop) => (
                  <div
                    key={prop.id}
                    className="p-3 rounded-xl bg-black/40 border border-white/10 flex flex-col justify-between gap-2"
                  >
                    <div className="space-y-1">
                      <div className="flex items-center justify-between gap-2">
                        <span
                          className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                            OBJECTIVE_BADGE[prop.objective] || OBJECTIVE_BADGE.awareness
                          }`}
                        >
                          {OBJECTIVE_LABELS[prop.objective] || prop.objective}
                        </span>
                        <span className="text-[10px] font-mono text-white/50">
                          {prop.targetDurationSeconds || 40}s • {prop.matchedTopic}
                        </span>
                      </div>
                      <h4 className="text-xs font-bold text-white line-clamp-2">{prop.title}</h4>
                      <p className="text-[11px] text-white/55 line-clamp-1">
                        Fuente: {prop.sourceTitle}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-white/[0.06]">
                      <button
                        type="button"
                        onClick={() => handleDeletePendingProposal(prop.id)}
                        className="p-1.5 rounded-lg text-white/40 hover:text-rose-300 hover:bg-rose-500/10"
                        title="Descartar propuesta"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setInspectedProposal(prop)}
                        className="px-3 py-1.5 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/35 text-cyan-200 border border-cyan-500/30 text-[11px] font-bold flex items-center gap-1"
                      >
                        <Eye className="w-3 h-3" />
                        <span>Ver Fuente + Guion</span>
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Discovered Candidate Topics */}
          {discoveredTopics.length === 0 ? (
            <div className="p-8 rounded-2xl glass-panel border border-dashed border-white/15 text-center space-y-3">
              <Radar className="w-8 h-8 text-cyan-400 mx-auto" />
              <h3 className="text-sm font-bold text-white">Explora los posibles temas del día</h3>
              <p className="text-xs text-white/60 max-w-lg mx-auto">
                Haz clic en <strong>"Explorar Fuentes (PubMed + RSS + YouTube)"</strong> para listar estudios científicos, artículos de tendencia y videos alineados con tu rubro antes de redactar guiones.
              </p>
              <button
                type="button"
                onClick={handleDiscoverTopics}
                disabled={discovering}
                className="px-4 py-2 rounded-xl glass-button-primary text-xs font-bold inline-flex items-center gap-2"
              >
                <Radar className="w-3.5 h-3.5" />
                <span>Escanear Primeras Fuentes</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {discoveredTopics.map((item) => {
                const sMeta = SOURCE_META[item.sourceType] || SOURCE_META.curated;
                const selectedObj = objectiveOverrides[item.id] || item.recommendedObjective || 'awareness';
                const matchingQueueItem = pendingQueue.find(
                  (p) => p.sourceTitle === item.sourceTitle
                );
                const isGenerating = generatingFromSourceId === item.id;

                return (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl glass-card border border-white/10 flex flex-col justify-between gap-3 hover:border-blue-500/35 transition-colors"
                  >
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 flex-wrap">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${sMeta.badgeClass}`}>
                            {sMeta.label}
                          </span>
                          <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/[0.06] text-white/80 border border-white/10">
                            {item.matchedTopic}
                          </span>
                          {item.recommendedDurationSeconds && (
                            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-200 border border-cyan-500/25">
                              ~{item.recommendedDurationSeconds}s
                            </span>
                          )}
                        </div>

                        {item.sourceUrl && (
                          <a
                            href={item.sourceUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] text-cyan-400 hover:text-cyan-300 inline-flex items-center gap-1 font-medium"
                          >
                            <span>Fuente</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>

                      <h4 className="text-sm font-bold text-white leading-snug">{item.sourceTitle}</h4>
                      <p className="text-xs text-white/65 leading-relaxed line-clamp-3">
                        {item.sourceSummary}
                      </p>

                      {item.suggestedHook && (
                        <div className="p-2.5 rounded-xl bg-black/40 border border-white/[0.06] text-[11px] text-white/80">
                          <span className="text-blue-300 font-bold">Hook sugerido: </span>
                          "{item.suggestedHook}"
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2">
                      <select
                        value={selectedObj}
                        onChange={(e) =>
                          setObjectiveOverrides((prev) => ({ ...prev, [item.id]: e.target.value }))
                        }
                        className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/15 text-[11px] text-white focus:outline-none focus:border-blue-500"
                      >
                        <option value="awareness">Objetivo: Awareness (0% venta)</option>
                        <option value="authority">Objetivo: Autoridad</option>
                        <option value="interaction">Objetivo: Interacción</option>
                        <option value="conversion">Objetivo: Conversión</option>
                      </select>

                      <div className="flex items-center gap-1.5">
                        {matchingQueueItem && (
                          <button
                            type="button"
                            onClick={() => setInspectedProposal(matchingQueueItem)}
                            className="px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-200 border border-emerald-500/30 text-[11px] font-bold flex items-center gap-1"
                          >
                            <Eye className="w-3 h-3" />
                            <span>Ver Guion</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleGenerateScriptFromTopic(item)}
                          disabled={isGenerating}
                          className="px-3 py-1.5 rounded-xl glass-button-primary text-[11px] font-bold flex items-center gap-1.5 disabled:opacity-50"
                        >
                          {isGenerating ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin" />
                          ) : (
                            <Sparkles className="w-3.5 h-3.5" />
                          )}
                          <span>{matchingQueueItem ? 'Regenerar Guion' : 'Ver / Generar Guion'}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: MÉTRICAS DE INSTAGRAM, CALIFICACIÓN Y APRENDIZAJE IA */}
      {activeTab === 'performance' && (
        <div className="space-y-4">
          {/* Instagram Connection Options Banner */}
          <div className="p-4 rounded-2xl glass-panel border border-white/10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <Instagram className="w-4 h-4 text-pink-400" />
                <h3 className="text-sm font-bold text-white">
                  Conexión con Instagram para Métricas de Videos
                </h3>
                <span
                  className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                    instagramStatus.configured
                      ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                      : 'bg-white/[0.06] text-white/65 border-white/15'
                  }`}
                >
                  {instagramStatus.configured ? 'Graph API Conectada' : 'Modo Link yt-dlp Activo'}
                </span>
              </div>
              <p className="text-xs text-white/60 max-w-3xl leading-relaxed">
                Tienes <strong>2 formas de conectar tus resultados</strong>: (1) Pega el <strong>link de tu Reel</strong> en cualquier video de abajo y pulsa <em>"Extraer Métricas (yt-dlp)"</em> para traer Vistas, Likes y Comentarios sin configurar ninguna API; o (2) conecta tu <strong>Instagram Graph API</strong> (Cuenta Profesional/Creador) para importar automáticamente <strong>Guardados, Compartidos, Alcance y Retención</strong>.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsIgModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5"
              >
                <Settings className="w-3.5 h-3.5 text-pink-300" />
                <span>{instagramStatus.configured ? 'Configurar Token IG' : 'Conectar Cuenta Instagram'}</span>
              </button>
              <button
                type="button"
                onClick={handleSyncInstagramGraph}
                disabled={syncingIg}
                className="px-4 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
              >
                {syncingIg ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5" />
                )}
                <span>Sincronizar Reels (Graph API)</span>
              </button>
            </div>
          </div>

          {/* Unmatched Recent IG Reels from Graph API Sync */}
          {recentIgReels.length > 0 && (
            <div className="p-4 rounded-2xl glass-panel border border-pink-500/25 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold uppercase tracking-wider text-pink-300">
                  Reels Leídos desde Instagram ({recentIgReels.length}) — Vincular a Video
                </h4>
                <button
                  type="button"
                  onClick={() => setRecentIgReels([])}
                  className="text-[11px] text-white/50 hover:text-white"
                >
                  Ocultar lista
                </button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                {recentIgReels.slice(0, 6).map((reel) => (
                  <div key={reel.igMediaId} className="p-3 rounded-xl bg-black/40 border border-white/10 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-mono text-cyan-300">
                        {formatNumber(reel.views)} vistas • {reel.likes} likes • {reel.saves} guardados
                      </span>
                      {reel.permalink && (
                        <a
                          href={reel.permalink}
                          target="_blank"
                          rel="noreferrer"
                          className="text-pink-300 hover:underline inline-flex items-center gap-0.5"
                        >
                          Ver Reel <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>
                    <p className="text-xs text-white/75 line-clamp-1">
                      {reel.caption || 'Reel sin descripción'}
                    </p>
                    <div className="flex gap-2">
                      <select
                        value={linkTargetByReel[reel.igMediaId] || ''}
                        onChange={(e) =>
                          setLinkTargetByReel((prev) => ({ ...prev, [reel.igMediaId]: e.target.value }))
                        }
                        className="flex-1 px-2.5 py-1 rounded-lg bg-black/60 border border-white/15 text-[11px] text-white"
                      >
                        <option value="">Elegir video del estudio...</option>
                        {videos.map((v) => (
                          <option key={v.id} value={v.id}>
                            {v.title}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleLinkReelToVideo(reel)}
                        className="px-3 py-1 rounded-lg bg-pink-500/20 hover:bg-pink-500/35 border border-pink-500/30 text-[11px] font-bold text-pink-200"
                      >
                        Vincular
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* AI Learning Brain Panel */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            <div className="lg:col-span-2 p-4 rounded-2xl glass-panel border border-emerald-500/20 space-y-2.5">
              <div className="flex items-center gap-2">
                <Brain className="w-4 h-4 text-emerald-400" />
                <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                  Memoria de Aprendizaje de la IA ({performanceMemory?.totalEvaluated || 0} videos evaluados)
                </h3>
              </div>

              {performanceMemory && performanceMemory.totalEvaluated > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/20 space-y-1.5">
                    <div className="text-[11px] font-bold text-emerald-300 flex items-center gap-1">
                      <Flame className="w-3.5 h-3.5" /> Lo que funciona (IA lo replicará)
                    </div>
                    {performanceMemory.winners.length === 0 ? (
                      <p className="text-[11px] text-white/50">Marca tus mejores videos con 🔥 Ganador.</p>
                    ) : (
                      performanceMemory.winners.slice(0, 3).map((w) => (
                        <div key={w.videoId} className="text-[11px] text-white/80 leading-snug">
                          • <strong>{w.topic}:</strong> "{w.hook || w.title}"{' '}
                          {w.views ? `(${formatNumber(w.views)} vistas` : ''}
                          {w.saves ? `, ${w.saves} guardados)` : w.views ? ')' : ''}
                        </div>
                      ))
                    )}
                  </div>

                  <div className="p-3 rounded-xl bg-rose-950/20 border border-rose-500/20 space-y-1.5">
                    <div className="text-[11px] font-bold text-rose-300 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5" /> Patrones flojos (IA los evitará)
                    </div>
                    {performanceMemory.lowPerformers.length === 0 ? (
                      <p className="text-[11px] text-white/50">Sin videos marcados como 💤 Flojo aún.</p>
                    ) : (
                      performanceMemory.lowPerformers.slice(0, 3).map((l) => (
                        <div key={l.videoId} className="text-[11px] text-white/80 leading-snug">
                          • <strong>{l.topic}:</strong> "{l.title}"{' '}
                          {l.highlights.length > 0 ? `(${l.highlights.join(', ')})` : ''}
                        </div>
                      ))
                    )}
                  </div>
                </div>
              ) : (
                <p className="text-xs text-white/60">
                  Cuando califiques tus videos como <strong>🔥 Ganador</strong>, <strong>👍 Sólido</strong> o <strong>💤 Flojo</strong> (o sincronices métricas reales), cada nuevo guion de Autopilot y Etapa 2 aprenderá automáticamente qué hooks y temas retienen mejor a tu audiencia.
                </p>
              )}
            </div>

            {/* Topic Ranking */}
            <div className="p-4 rounded-2xl glass-panel border border-white/10 space-y-2.5">
              <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                Ranking de Topics por Resultados
              </h3>
              {performanceMemory?.topicRanking?.length > 0 ? (
                <div className="space-y-2">
                  {performanceMemory.topicRanking.slice(0, 4).map((tr) => (
                    <div
                      key={tr.topic}
                      className="p-2 rounded-xl bg-black/40 border border-white/[0.06] flex items-center justify-between gap-2"
                    >
                      <span className="text-xs text-white/85 font-medium truncate">{tr.topic}</span>
                      <span className="text-[10px] font-mono text-cyan-300 shrink-0">
                        🔥{tr.winners} • {formatNumber(tr.avgViews)} avg
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-white/50">
                  Califica al menos un video para construir el ranking de topics ganadores.
                </p>
              )}
            </div>
          </div>

          {/* Videos List */}
          <div className="space-y-3">
            {videos.map((vid) => (
              <VideoPerformanceCard
                key={vid.id}
                video={vid}
                projectId={activeProject.id}
                onPerformanceSaved={(updatedProj, updatedMem) => {
                  if (onProjectUpdated) onProjectUpdated(updatedProj);
                  if (updatedMem) setPerformanceMemory(updatedMem);
                  refreshLearningBrain();
                }}
                onOpenInEditor={handleOpenVideo}
              />
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: CEREBRO IA (MEMORIA DE 3 CAPAS: EPISODIOS + RANKING PLANTILLA×ROL + REGLAS POR FASE) */}
      {activeTab === 'brain' && (
        <div className="space-y-4">
          {/* Header Banner */}
          <div className="p-4 rounded-2xl glass-panel border border-violet-500/25 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-bold text-violet-300 flex items-center gap-1.5">
                <Brain className="w-4 h-4" />
                <span>Memoria de Aprendizaje de 3 Capas (Fuente JSON única · sin costo Obsidian)</span>
              </div>
              <p className="text-[11px] text-white/60">
                Capa 2 registra cada evaluación visual (1–5★ editables) cruzada con retención en Instagram; Capa 3 inyecta tus reglas aprobadas en cada etapa.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={refreshLearningBrain}
                disabled={loadingBrain}
                className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1.5"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loadingBrain ? 'animate-spin' : ''}`} />
                <span>Actualizar</span>
              </button>
              <button
                type="button"
                onClick={handleConsolidateBrain}
                disabled={consolidatingBrain}
                className="px-3 py-1.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/35 border border-amber-400/35 text-xs font-bold text-amber-100 flex items-center gap-1.5"
                title="Analiza episodios repetidos (1–5★ + IG) y propone reglas con trazabilidad para aprobar en 1 clic"
              >
                <Sparkles className={`w-3.5 h-3.5 ${consolidatingBrain ? 'animate-pulse' : ''}`} />
                <span>{consolidatingBrain ? 'Consolidando...' : 'Auto-Consolidar (AutoDream)'}</span>
              </button>
              <button
                type="button"
                onClick={handleExportLearningMd}
                disabled={exportingMd}
                className="px-3 py-1.5 rounded-xl bg-violet-600/25 hover:bg-violet-600/40 border border-violet-400/35 text-xs font-bold text-violet-100 flex items-center gap-1.5"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{exportingMd ? 'Exportando...' : 'Exportar APRENDIZAJES.md'}</span>
              </button>
            </div>
          </div>

          {consolidationSummary && (
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-400/30 flex items-center justify-between gap-3 text-xs text-amber-100">
              <span>✨ <strong>AutoDream:</strong> {consolidationSummary}</span>
              <button
                type="button"
                onClick={() => setConsolidationSummary('')}
                className="text-amber-200/70 hover:text-white shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          {/* Layer 2: Template × Role Stats + Recent Episodes */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-7 p-4 rounded-2xl glass-panel border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-cyan-300">
                  Capa 2 · Ranking (Plantilla × Rol) — Independiente del Color
                </h3>
                <span className="text-[10px] font-mono text-white/50">
                  {templateRoleStats.length} combinaciones medidas
                </span>
              </div>

              {templateRoleStats.length === 0 ? (
                <p className="text-xs text-white/55">
                  Califica escenas con estrellas (1–5★) en la Etapa 6 o vincula métricas de Instagram para construir este ranking.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[11px]">
                    <thead>
                      <tr className="border-b border-white/10 text-white/45 uppercase text-[10px]">
                        <th className="py-2 pr-2">Plantilla</th>
                        <th className="py-2 px-2">Rol</th>
                        <th className="py-2 px-2 text-right">Prom. ★</th>
                        <th className="py-2 px-2 text-right">Eval.</th>
                        <th className="py-2 px-2 text-right">Ret. IG</th>
                        <th className="py-2 pl-2 text-right">Score</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.06]">
                      {templateRoleStats.slice(0, 12).map((row) => (
                        <tr key={row.key} className="hover:bg-white/[0.03]">
                          <td className="py-2 pr-2 font-mono text-white/90">{row.sceneTemplateSlug}</td>
                          <td className="py-2 px-2">
                            <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/25 uppercase text-[9px] font-bold">
                              {row.role}
                            </span>
                          </td>
                          <td className="py-2 px-2 text-right font-mono text-amber-300">
                            {row.avgStars !== null ? `${row.avgStars}★` : '—'}
                          </td>
                          <td className="py-2 px-2 text-right font-mono text-white/65">{row.ratedCount}</td>
                          <td className="py-2 px-2 text-right font-mono text-emerald-300">
                            {row.avgRetentionPct ? `${row.avgRetentionPct}%` : '—'}
                          </td>
                          <td className="py-2 pl-2 text-right font-mono font-bold text-cyan-300">
                            {row.compositeScore}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="lg:col-span-5 p-4 rounded-2xl glass-panel border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                  Últimos Episodios Visuales
                </h3>
                <span className="text-[10px] font-mono text-white/50">
                  {learningMemory?.episodes?.length || 0} total
                </span>
              </div>
              {!learningMemory?.episodes?.length ? (
                <p className="text-xs text-white/55">Aún no hay evaluaciones de escenas registradas.</p>
              ) : (
                <div className="space-y-2 max-h-[280px] overflow-y-auto pr-1">
                  {[...(learningMemory.episodes || [])]
                    .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
                    .slice(0, 12)
                    .map((ep) => (
                      <div key={ep.id} className="p-2.5 rounded-xl bg-black/40 border border-white/[0.08] space-y-1">
                        <div className="flex items-center justify-between gap-2 text-[11px]">
                          <span className="font-bold text-white truncate">
                            {ep.sceneLabel} ({ep.role})
                          </span>
                          <span className="font-mono text-amber-300 shrink-0 flex items-center gap-0.5">
                            <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                            {ep.stars || '—'}
                          </span>
                        </div>
                        <div className="text-[10px] font-mono text-white/50 truncate">{ep.sceneTemplateSlug}</div>
                        {ep.fixApplied && (
                          <div className="text-[10px] text-emerald-300">✔ Fix: {ep.fixApplied}</div>
                        )}
                        {ep.note && <div className="text-[10px] text-white/70 italic">"{ep.note}"</div>}
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>

          {/* Layer 3: Consolidated Rules by Phase */}
          <div className="p-4 rounded-2xl glass-panel border border-white/10 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-emerald-300">
                Capa 3 · Reglas Consolidadas por Fase (Se inyectan a la IA)
              </h3>
              <form onSubmit={handleAddRule} className="flex flex-wrap items-center gap-2 flex-1 max-w-2xl justify-end">
                <select
                  value={newRulePhase}
                  onChange={(e) => setNewRulePhase(e.target.value)}
                  className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white"
                >
                  {learningPhases.map((ph) => (
                    <option key={ph.id} value={ph.id} className="bg-zinc-950">
                      {ph.label}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={newRuleText}
                  onChange={(e) => setNewRuleText(e.target.value)}
                  placeholder="Nueva regla corta para esta fase..."
                  className="flex-1 min-w-[200px] px-3 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder-white/35"
                />
                <button
                  type="submit"
                  disabled={!newRuleText.trim()}
                  className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-xs font-bold text-white flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar Regla
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {learningPhases.map((ph) => {
                const rules = learningMemory?.rulesByPhase?.[ph.id] || [];
                return (
                  <div key={ph.id} className="p-3 rounded-2xl bg-black/35 border border-white/[0.08] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold text-white">{ph.label}</span>
                      <span className="text-[10px] font-mono text-white/45">{rules.length} reglas</span>
                    </div>
                    {rules.length === 0 ? (
                      <p className="text-[11px] text-white/40 italic">Sin reglas en esta fase.</p>
                    ) : (
                      <div className="space-y-1.5">
                        {rules.map((r) => (
                          <div
                            key={r.id}
                            className={`p-2 rounded-xl border text-[11px] flex items-start justify-between gap-2 ${
                              r.approved
                                ? 'bg-emerald-500/[0.06] border-emerald-500/25 text-white/90'
                                : 'bg-white/[0.02] border-white/10 text-white/45'
                            }`}
                          >
                            {editingRuleId === r.id ? (
                              <div className="flex-1 flex items-center gap-1.5">
                                <input
                                  type="text"
                                  value={editingRuleText}
                                  onChange={(e) => setEditingRuleText(e.target.value)}
                                  className="flex-1 px-2 py-1 rounded bg-black/60 border border-white/20 text-xs text-white"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveRuleEdit(r.id)}
                                  className="px-2 py-1 rounded bg-emerald-600 text-white text-[10px] font-bold"
                                >
                                  Guardar
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setEditingRuleId(null)}
                                  className="px-2 py-1 rounded bg-white/10 text-white text-[10px]"
                                >
                                  Cancelar
                                </button>
                              </div>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleToggleRuleApprove(r)}
                                  title={r.approved ? 'Activa (clic para pausar)' : 'Pausada (clic para activar)'}
                                  className="mt-0.5 shrink-0"
                                >
                                  {r.approved ? (
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                                  ) : (
                                    <Clock className="w-3.5 h-3.5 text-white/40" />
                                  )}
                                </button>
                                <div
                                  onClick={() => {
                                    setEditingRuleId(r.id);
                                    setEditingRuleText(r.text);
                                  }}
                                  title="Clic para editar texto"
                                  className="flex-1 cursor-text leading-snug space-y-1"
                                >
                                  <div>{r.text}</div>
                                  <div className="flex flex-wrap items-center gap-1.5 text-[9px] font-mono">
                                    {!r.approved && (
                                      <span className="px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 border border-amber-500/30">
                                        Pendiente (clic reloj para aprobar)
                                      </span>
                                    )}
                                    {r.role && (
                                      <span className="px-1.5 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/25 uppercase">
                                        {r.role}
                                      </span>
                                    )}
                                    {Array.isArray(r.evidenceEpisodeIds) && r.evidenceEpisodeIds.length > 0 && (
                                      <span
                                        className="px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300 border border-violet-500/25"
                                        title={r.evidenceEpisodeIds.join('\n')}
                                      >
                                        📌 {r.evidenceEpisodeIds.length} ep. respaldo
                                      </span>
                                    )}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteRule(r.id)}
                                  title="Eliminar regla"
                                  className="text-white/35 hover:text-rose-400 shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SIDE-BY-SIDE SOURCE + SCRIPT REVIEW MODAL */}
      {inspectedProposal && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-3xl glass-panel border border-cyan-500/35 overflow-hidden shadow-2xl">
            <div className="p-4 border-b border-white/10 flex items-center justify-between gap-3 shrink-0">
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      OBJECTIVE_BADGE[inspectedProposal.objective] || OBJECTIVE_BADGE.awareness
                    }`}
                  >
                    {OBJECTIVE_LABELS[inspectedProposal.objective] || inspectedProposal.objective}
                  </span>
                  <span className="text-[11px] font-mono text-white/60">
                    {inspectedProposal.targetDurationSeconds || 40}s • {inspectedProposal.matchedTopic}
                  </span>
                </div>
                <h3 className="text-base font-bold text-white truncate mt-1">
                  {inspectedProposal.title}
                </h3>
              </div>

              <button
                type="button"
                onClick={() => setInspectedProposal(null)}
                className="p-2 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] text-white/70 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 grid grid-cols-1 lg:grid-cols-12 gap-4">
              {/* Left Column: Verified Source */}
              <div className="lg:col-span-5 p-4 rounded-2xl bg-black/45 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300">
                    Fuente Original Verificada
                  </span>
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${
                      (SOURCE_META[inspectedProposal.sourceType] || SOURCE_META.curated).badgeClass
                    }`}
                  >
                    {(SOURCE_META[inspectedProposal.sourceType] || SOURCE_META.curated).label}
                  </span>
                </div>

                <h4 className="text-sm font-bold text-white leading-snug">
                  {inspectedProposal.sourceTitle}
                </h4>

                <p className="text-xs text-white/75 leading-relaxed">
                  {inspectedProposal.sourceSummary || 'Sin resumen adicional.'}
                </p>

                {inspectedProposal.angle && (
                  <div className="p-3 rounded-xl bg-blue-950/30 border border-blue-500/20">
                    <div className="text-[10px] uppercase font-bold text-blue-300 mb-1">
                      Ángulo Psicológico Aplicado
                    </div>
                    <p className="text-xs text-white/85">{inspectedProposal.angle}</p>
                  </div>
                )}

                {inspectedProposal.sourceUrl && (
                  <a
                    href={inspectedProposal.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-2 px-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/15 text-xs font-semibold text-cyan-300 flex items-center justify-center gap-1.5"
                  >
                    <span>Abrir Fuente Original en Nueva Pestaña</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                )}
              </div>

              {/* Right Column: Full Script Table */}
              <div className="lg:col-span-7 p-4 rounded-2xl bg-black/45 border border-white/10 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                    Guion Generado por Escenas (2.5 pal/seg)
                  </span>
                  <span className="text-[11px] text-white/55 font-mono">
                    {inspectedProposal.scenes?.length || 4} escenas • {inspectedProposal.targetDurationSeconds || 40}s
                  </span>
                </div>

                <div className="space-y-2.5">
                  {(inspectedProposal.scenes || []).map((sc, idx) => (
                    <div
                      key={sc.id || idx}
                      className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.08] space-y-1.5"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-bold text-white">
                          {idx + 1}. {sc.name}
                        </span>
                        <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-blue-500/15 text-blue-300 border border-blue-500/25">
                          {sc.timeRange || `${sc.durationSeconds}s`} • {sc.wordsCount || 0} pal
                        </span>
                      </div>
                      <p className="text-xs text-white/95 font-medium leading-relaxed">
                        "{sc.voiceover}"
                      </p>
                      <div className="text-[11px] text-white/50 flex flex-wrap items-center gap-3">
                        <span>🎬 Visual: {sc.visual}</span>
                        {sc.sfx && <span>🔊 SFX: {sc.sfx}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-white/10 flex flex-wrap items-center justify-between gap-3 shrink-0 bg-black/40">
              <button
                type="button"
                onClick={() => setInspectedProposal(null)}
                className="px-4 py-2 rounded-xl glass-button-secondary text-xs font-semibold"
              >
                Dejar en Cola para Después
              </button>

              <button
                type="button"
                onClick={handleMaterializeInspected}
                disabled={creatingFromModal}
                className="px-5 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-2 disabled:opacity-50"
              >
                {creatingFromModal ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Play className="w-4 h-4" />
                )}
                <span>Aprobar Guion y Abrir en Editor de Video</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* INSTAGRAM GRAPH API CONNECTION MODAL */}
      {isIgModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-4">
          <form
            onSubmit={handleSaveInstagramCredentials}
            className="w-full max-w-lg rounded-3xl glass-panel border border-pink-500/30 p-5 space-y-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-pink-500/15 border border-pink-500/25 text-pink-300">
                  <Instagram className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white">Conectar Instagram Graph API</h3>
                  <p className="text-[11px] text-white/55">
                    Para importar Guardados, Compartidos, Alcance y Retención automáticamente.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsIgModalOpen(false)}
                className="p-1.5 rounded-lg text-white/50 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3 rounded-xl bg-white/[0.03] border border-white/10 text-[11px] text-white/70 space-y-1 leading-relaxed">
              <p>
                <strong>Requisitos de Meta:</strong> Tu cuenta de Instagram debe ser <strong>Profesional (Creador o Empresa)</strong> vinculada a una Página de Facebook, con token de Graph API con permisos <code className="text-pink-300">instagram_basic</code> e <code className="text-pink-300">instagram_manage_insights</code>.
              </p>
              <p className="text-white/55">
                Si todavía no tienes cuenta de desarrollador en Meta, puedes cerrar esto y usar directamente el botón <strong>"Extraer Métricas (yt-dlp)"</strong> pegando el link de tu Reel en cada video.
              </p>
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-white/75 mb-1">
                  Instagram Business Account ID
                </label>
                <input
                  type="text"
                  value={igBusinessIdInput}
                  onChange={(e) => setIgBusinessIdInput(e.target.value)}
                  placeholder="Ej. 17841400000000000"
                  className="w-full px-3.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-pink-400"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-white/75 mb-1">
                  Instagram / Meta Access Token
                </label>
                <input
                  type="password"
                  value={igTokenInput}
                  onChange={(e) => setIgTokenInput(e.target.value)}
                  placeholder={instagramStatus.configured ? 'EAAG... (reemplazar token actual)' : 'EAAG...'}
                  className="w-full px-3.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-mono text-white focus:outline-none focus:border-pink-400"
                />
              </div>
            </div>

            <div className="flex items-center justify-between pt-2">
              {onOpenSettings && (
                <button
                  type="button"
                  onClick={() => {
                    setIsIgModalOpen(false);
                    onOpenSettings();
                  }}
                  className="text-[11px] text-white/55 hover:text-white underline"
                >
                  Ir a Configuración Completa
                </button>
              )}
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setIsIgModalOpen(false)}
                  className="px-3.5 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={savingIgCreds}
                  className="px-4 py-1.5 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5"
                >
                  {savingIgCreds ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                  <span>Guardar en .env.local</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
