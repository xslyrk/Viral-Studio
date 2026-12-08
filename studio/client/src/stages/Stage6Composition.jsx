import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Player } from '@remotion/player';
import {
  Layers,
  Sparkles,
  Code2,
  Plus,
  Trash2,
  Clock,
  ArrowRight,
  Check,
  X,
  Puzzle,
  Film,
  Volume2,
  Palette,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  Image as ImageIcon,
  Save,
  AlertTriangle,
  Star,
  Play,
  Pause,
  Send,
  MessageSquare,
  RotateCcw,
  Brain,
  Wand2,
  Shield,
  UserRound
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';
import { ViralComposition } from '../remotion/ViralComposition';
import { resolveSfxUrl } from '../remotion/utils';
import { resolveAspectRatioInfo } from '../remotion/safeZones';

const ROLE_BADGE_MAP = {
  hook: { label: 'Gancho', cls: 'bg-amber-500/20 text-amber-300 border-amber-500/35' },
  conflict: { label: 'Conflicto', cls: 'bg-rose-500/20 text-rose-300 border-rose-500/35' },
  proof: { label: 'Dato / Prueba', cls: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/35' },
  payoff: { label: 'Ganancia', cls: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/35' },
  cta: { label: 'CTA', cls: 'bg-violet-500/20 text-violet-300 border-violet-500/35' },
  development: { label: 'Desarrollo', cls: 'bg-blue-500/20 text-blue-300 border-blue-500/35' }
};

function ScenePreviewCard({
  scene,
  idx,
  fps,
  compWidth = 1080,
  compHeight = 1920,
  productImageUrl,
  isSelected,
  isPlaying,
  isRatingBusy,
  onSelect,
  onTogglePlay,
  onRate,
  onScrubChange
}) {
  const playerRef = useRef(null);
  const onScrubRef = useRef(onScrubChange);
  onScrubRef.current = onScrubChange;

  const sceneDur = Math.max(1, Number(scene.duration) || 3);
  const sceneFrames = Math.max(15, Math.round(sceneDur * fps));
  const maxFrame = Math.max(0, sceneFrames - 1);
  const initialFrame = Math.floor(maxFrame * 0.5);

  const [currentFrame, setCurrentFrame] = useState(initialFrame);

  useEffect(() => {
    setCurrentFrame((prev) => Math.min(prev, maxFrame));
  }, [maxFrame]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player) return;
    if (isPlaying) {
      player.play();
    } else {
      player.pause();
    }
  }, [isPlaying]);

  useEffect(() => {
    const player = playerRef.current;
    if (!player || typeof player.addEventListener !== 'function') return;
    const onFrameUpdate = (e) => {
      const f = Number(e?.detail?.frame);
      if (Number.isFinite(f)) {
        setCurrentFrame(f);
        if (maxFrame > 0 && onScrubRef.current) {
          onScrubRef.current(scene.id, Math.round((f / maxFrame) * 100));
        }
      }
    };
    const onEnded = () => {
      if (isPlaying) onTogglePlay(null);
    };
    player.addEventListener('frameupdate', onFrameUpdate);
    player.addEventListener('ended', onEnded);
    return () => {
      player.removeEventListener('frameupdate', onFrameUpdate);
      player.removeEventListener('ended', onEnded);
    };
  }, [scene.id, maxFrame, isPlaying, onTogglePlay]);

  const singleSceneInputProps = useMemo(
    () => ({
      scenes: [
        {
          ...scene,
          start: 0,
          end: sceneDur,
          sfx: ''
        }
      ],
      audioUrl: '',
      productImageUrl,
      mediaBaseUrl: '',
      sfxBaseUrl: ''
    }),
    [scene, sceneDur, productImageUrl]
  );

  const currentPct = maxFrame > 0 ? Math.min(100, Math.max(0, Math.round((currentFrame / maxFrame) * 100))) : 0;
  const currentSec = (currentFrame / fps).toFixed(1);
  const roleInfo = ROLE_BADGE_MAP[scene.role] || ROLE_BADGE_MAP.development;
  const stars = Number(scene.visualRating) || 0;

  const handleScrub = (e) => {
    e.stopPropagation();
    const nextPct = Number(e.target.value);
    const targetFrame = Math.round((nextPct / 100) * maxFrame);
    setCurrentFrame(targetFrame);
    if (isPlaying) onTogglePlay(null);
    playerRef.current?.pause();
    playerRef.current?.seekTo(targetFrame);
    onScrubRef.current?.(scene.id, nextPct);
  };

  return (
    <div
      onClick={() => onSelect(idx)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter') onSelect(idx);
      }}
      className={`rounded-2xl p-2.5 border transition-all cursor-pointer flex flex-col gap-2 ${
        isSelected
          ? 'bg-blue-600/15 border-blue-400/80 shadow-[0_0_0_1px_rgba(96,165,250,0.4)]'
          : 'bg-white/[0.03] border-white/10 hover:border-white/25'
      }`}
    >
      {/* Top Meta */}
      <div className="flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0">
          <span className="text-[11px] font-bold text-white shrink-0">#{idx + 1}</span>
          <span className={`px-1.5 py-0.5 rounded-md border text-[9px] font-bold uppercase shrink-0 ${roleInfo.cls}`}>
            {roleInfo.label}
          </span>
        </div>
        <span className="text-[10px] font-mono text-white/60 shrink-0">{sceneDur.toFixed(1)}s</span>
      </div>

      {/* Muted Mini Remotion Player (Dynamic Aspect Ratio) */}
      <div
        className="relative rounded-xl overflow-hidden bg-black border border-white/10"
        style={{ aspectRatio: `${compWidth} / ${compHeight}` }}
      >
        <Player
          ref={playerRef}
          component={ViralComposition}
          inputProps={singleSceneInputProps}
          durationInFrames={sceneFrames}
          fps={fps}
          compositionWidth={compWidth}
          compositionHeight={compHeight}
          initialFrame={initialFrame}
          loop
          clickToPlay={false}
          controls={false}
          style={{ width: '100%', height: '100%' }}
        />

        {/* Floating Play/Pause + Live % indicator */}
        <div className="absolute inset-x-1.5 bottom-1.5 flex items-center justify-between gap-1 pointer-events-none">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onSelect(idx);
              onTogglePlay(isPlaying ? null : scene.id);
            }}
            className="pointer-events-auto w-7 h-7 rounded-full bg-black/75 hover:bg-blue-600 border border-white/20 text-white flex items-center justify-center backdrop-blur-md transition-colors"
            title={isPlaying ? 'Pausar escena' : 'Reproducir escena en loop (sin audio)'}
          >
            {isPlaying ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5 ml-0.5" />}
          </button>
          <span className="px-1.5 py-0.5 rounded-md bg-black/75 border border-white/15 text-[10px] font-mono text-cyan-300 backdrop-blur-md">
            {currentPct}% · {currentSec}s
          </span>
        </div>
      </div>

      {/* 0%-100% Frame Scrub Bar */}
      <div onClick={(e) => e.stopPropagation()} className="space-y-1 px-0.5">
        <input
          type="range"
          min={0}
          max={100}
          step={1}
          value={currentPct}
          onChange={handleScrub}
          aria-label={`Deslizar progreso visual de Escena ${idx + 1}`}
          className="w-full h-1.5 rounded-lg appearance-none bg-white/15 accent-cyan-400 cursor-ew-resize"
        />
      </div>

      {/* Title & Template Slug */}
      <div className="min-w-0">
        <div className="text-[11px] font-semibold text-white truncate">{scene.label}</div>
        <div className="text-[9px] font-mono text-white/45 truncate">
          {scene.sceneTemplateSlug || 'custom-data-grid-renova'}
        </div>
      </div>

      {/* Editable 1-5★ Visual Rating */}
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex items-center justify-between gap-1 pt-1 border-t border-white/10"
      >
        <div className="flex items-center gap-0.5">
          {[1, 2, 3, 4, 5].map((starVal) => {
            const filled = starVal <= stars;
            return (
              <button
                key={starVal}
                type="button"
                disabled={isRatingBusy}
                onClick={() => onRate(scene, starVal, idx)}
                title={`Calificar Escena ${idx + 1} con ${starVal}★ (editable en cualquier momento)`}
                className="p-0.5 rounded hover:scale-110 transition-transform disabled:opacity-50"
              >
                <Star
                  className={`w-3.5 h-3.5 ${
                    filled
                      ? stars <= 2
                        ? 'fill-rose-400 text-rose-400'
                        : stars === 3
                        ? 'fill-amber-400 text-amber-400'
                        : 'fill-emerald-400 text-emerald-400'
                      : 'text-white/25 hover:text-amber-300'
                  }`}
                />
              </button>
            );
          })}
        </div>
        <span className="text-[10px] font-mono text-white/55">
          {stars > 0 ? `${stars}/5` : 'Evaluar'}
        </span>
      </div>
    </div>
  );
}

function getElementObjectiveWarning(elementId, baseElementId, objective = 'awareness') {
  if (objective !== 'awareness' && objective !== 'interaction') return null;
  const ids = [elementId, baseElementId].filter(Boolean);
  if (ids.includes('el-cta-store-card') || ids.includes('el-product-showcase')) {
    const objLabel = objective === 'awareness' ? 'Awareness' : 'Interacción';
    return `No recomendado en ${objLabel} (baja retención en audiencia fría)`;
  }
  return null;
}

export default function Stage6Composition({
  project,
  onUpdateProject,
  onProjectSynced,
  onNextStage
}) {
  const composition = project.composition || {};
  const scenes = composition.storyboardScenes || [];
  const fps = composition.fps || 30;
  const activeObjective = project?.activeVideo?.objective || 'awareness';
  const activeProdMode = project?.productionMode || project?.activeVideo?.productionMode || 'motion-only';
  const activeAspectRatio = project?.aspectRatio || project?.activeVideo?.aspectRatio || composition?.aspectRatio || '9:16';
  const arDims = resolveAspectRatioInfo(activeAspectRatio);
  const avatarMediaList = project?.brandCore?.avatarMedia || [];
  const avatarsList = project?.brandCore?.avatars || [];

  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);
  const [viewMode, setViewMode] = useState('visual'); // 'visual' | 'code'
  const [remotionCode, setRemotionCode] = useState(composition.remotionCode || '');
  const [elementsCatalog, setElementsCatalog] = useState([]);
  const [sceneTemplatesMap, setSceneTemplatesMap] = useState({});
  const [designSystems, setDesignSystems] = useState([]);
  const [selectedDsId, setSelectedDsId] = useState(project?.visualStyle?.designSystemId || 'warm-editorial');
  const [sfxCatalog, setSfxCatalog] = useState([]);
  const [isApplyingDs, setIsApplyingDs] = useState(false);
  const [isHarmonizingSfx, setIsHarmonizingSfx] = useState(false);
  const [isPreviewingSfx, setIsPreviewingSfx] = useState(false);
  const sfxAudioRef = useRef(null);
  const [isAddElementOpen, setIsAddElementOpen] = useState(false);
  const [expandedElementIds, setExpandedElementIds] = useState({});
  const [isSaving, setIsSaving] = useState(false);
  const [isGeneratingCode, setIsGeneratingCode] = useState(false);
  const [rightTab, setRightTab] = useState('copilot'); // 'copilot' | 'fullplayer'
  const [playingSceneId, setPlayingSceneId] = useState(null);
  const [scrubPercentByScene, setScrubPercentByScene] = useState({});
  const [ratingSceneId, setRatingSceneId] = useState(null);
  const [chatInput, setChatInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [undoSnapshot, setUndoSnapshot] = useState(null);
  const [showDetailedEditor, setShowDetailedEditor] = useState(true);
  const [showSafeZoneGuide, setShowSafeZoneGuide] = useState(true);
  const [isUpdatingVideoMeta, setIsUpdatingVideoMeta] = useState(false);

  useEffect(() => {
    setRemotionCode(project.composition?.remotionCode || '');
  }, [project.composition?.remotionCode]);

  useEffect(() => {
    Promise.all([
      api.getRemotionElements().catch(() => ({ elements: [] })),
      api.getRemotionSceneTemplates().catch(() => ({ sceneTemplates: {} })),
      api.getDesignSystems().catch(() => ({ designSystems: [] })),
      api.getSfx({ exclude8bit: 'true', limit: 900 }).catch(() => ({ items: [] }))
    ]).then(([elRes, stRes, dsRes, sfxRes]) => {
      setElementsCatalog(elRes.elements || []);
      setSceneTemplatesMap(stRes.sceneTemplates || {});
      setDesignSystems(dsRes.designSystems || []);
      setSfxCatalog(sfxRes.items || []);
    });
  }, []);

  const safeSceneIdx = Math.min(selectedSceneIdx, Math.max(0, scenes.length - 1));
  const activeScene = scenes[safeSceneIdx] || null;

  const totalDurationSec = useMemo(
    () => scenes.reduce((sum, s) => sum + Math.max(1, Number(s.duration) || 3), 0),
    [scenes]
  );
  const totalFrames = Math.max(30, Math.round(totalDurationSec * fps));

  const availableImages = useMemo(() => {
    const uploaded = (project.assetsInventory?.uploadedAssets || []).filter((a) =>
      a.mimetype?.startsWith('image/')
    );
    const inherited = (project.assetsInventory?.inheritedAssets || []).filter((a) =>
      a.mimetype?.startsWith('image/')
    );
    return [...uploaded, ...inherited];
  }, [project.assetsInventory]);

  const productImageUrl = availableImages[0]?.url || '';

  const commitScenesUpdate = (nextScenes) => {
    const updated = {
      ...project,
      composition: {
        ...composition,
        engine: 'remotion',
        storyboardScenes: nextScenes
      }
    };
    onUpdateProject(updated);
  };

  const updateActiveScene = (patch) => {
    if (!activeScene) return;
    const nextScenes = scenes.map((sc, idx) =>
      idx === safeSceneIdx ? { ...sc, ...patch } : sc
    );
    commitScenesUpdate(nextScenes);
  };

  const handleChangeSceneTemplate = (slug) => {
    const tpl = sceneTemplatesMap[slug];
    if (!tpl) {
      updateActiveScene({ sceneTemplateSlug: slug });
      return;
    }
    updateActiveScene({
      sceneTemplateSlug: tpl.slug,
      layoutVariant: tpl.layoutVariant,
      motionPreset: tpl.motionPreset,
      palette: tpl.palette
    });
    toast.success(`Plantilla de escena "${tpl.title || slug}" aplicada a Escena ${safeSceneIdx + 1}`);
  };

  const handleApplyDesignSystem = async (scope) => {
    if (!selectedDsId || !project?.id) return;
    setIsApplyingDs(true);
    try {
      const res = await api.applyDesignSystem(project.id, {
        designSystemId: selectedDsId,
        scope
      });
      if (res.project) {
        onUpdateProject(res.project);
        toast.success(
          scope === 'all'
            ? `Design System "${res.designSystem?.name}" aplicado a todas las escenas`
            : `Design System "${res.designSystem?.name}" aplicado a Escena ${safeSceneIdx + 1}`
        );
      }
    } catch (err) {
      toast.error(`Error al aplicar Design System: ${err.message}`);
    } finally {
      setIsApplyingDs(false);
    }
  };

  const handleHarmonizeSfx = async (scope = 'all') => {
    if (!project?.id) return;
    setIsHarmonizingSfx(true);
    try {
      const res = await api.harmonizeCompositionSfx(project.id, { scope, force: true });
      if (res.project) {
        onUpdateProject(res.project);
        toast.success(
          scope === 'all'
            ? 'SFX armonizados al Design System y rol de cada escena (sin 8-bit)'
            : `SFX de Escena ${safeSceneIdx + 1} armonizado`
        );
      }
    } catch (err) {
      toast.error(`Error al armonizar SFX: ${err.message}`);
    } finally {
      setIsHarmonizingSfx(false);
    }
  };

  const handleToggleSceneSfxPreview = () => {
    const url = resolveSfxUrl(activeScene?.sfx || '', '/api/sfx/audio');
    if (!url || !sfxAudioRef.current) return;
    if (isPreviewingSfx) {
      sfxAudioRef.current.pause();
      setIsPreviewingSfx(false);
    } else {
      sfxAudioRef.current.src = url;
      sfxAudioRef.current.play().catch(() => setIsPreviewingSfx(false));
      setIsPreviewingSfx(true);
    }
  };

  const sfxGroups = useMemo(() => {
    const groups = new Map();
    for (const s of sfxCatalog) {
      if (s.isRetro8Bit) continue;
      const key = `${s.aestheticCategory} · ${s.packLabel || s.pack}`;
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(s);
    }
    return Array.from(groups.entries());
  }, [sfxCatalog]);

  const handleAddElement = (elTpl) => {
    if (!activeScene) return;
    const newInst = {
      instanceId: `el-${elTpl.id}-${Date.now()}`,
      elementId: elTpl.id,
      ...(elTpl.baseElementId ? { baseElementId: elTpl.baseElementId } : {}),
      ...(Array.isArray(elTpl.palette) ? { palette: elTpl.palette } : {}),
      name: elTpl.name,
      enabled: true,
      props: { ...(elTpl.defaultProps || {}) }
    };
    const effectiveBase = elTpl.baseElementId || elTpl.id;
    if ((effectiveBase === 'el-product-showcase' || effectiveBase === 'el-clip-reveal-mask') && !newInst.props.imageUrl && productImageUrl) {
      newInst.props.imageUrl = productImageUrl;
      newInst.props.productTitle = project.brandStrategy?.productName || project.name;
    }
    if (effectiveBase === 'el-rorfly-pouring-bottle-vessel') {
      newInst.props.bottleLabel = (project.brandStrategy?.productName || project.name || 'ACTIVO')
        .toUpperCase()
        .slice(0, 14);
    }
    updateActiveScene({
      elements: [...(activeScene.elements || []), newInst]
    });
    setExpandedElementIds((prev) => ({ ...prev, [newInst.instanceId]: true }));
    setIsAddElementOpen(false);
    toast.success(`"${elTpl.name}" agregado a Escena ${safeSceneIdx + 1}`);
  };

  const handleToggleElement = (instanceId) => {
    if (!activeScene) return;
    const nextEls = (activeScene.elements || []).map((el) =>
      el.instanceId === instanceId ? { ...el, enabled: el.enabled === false } : el
    );
    updateActiveScene({ elements: nextEls });
  };

  const handleDeleteElement = (instanceId) => {
    if (!activeScene) return;
    const nextEls = (activeScene.elements || []).filter((el) => el.instanceId !== instanceId);
    updateActiveScene({ elements: nextEls, elementsExplicitEmpty: nextEls.length === 0 });
  };

  const handleUpdateVideoModeOrRatio = async (patch) => {
    if (!project?.id) return;
    setIsUpdatingVideoMeta(true);
    try {
      const res = await api.updateVideoProductionSettings(project.id, {
        productionMode: patch.productionMode ?? activeProdMode,
        aspectRatio: patch.aspectRatio ?? activeAspectRatio,
        syncSceneModes: patch.productionMode !== undefined
      });
      if (res.project && onProjectSynced) {
        onProjectSynced(res.project);
      } else if (res.project) {
        onUpdateProject(res.project);
      }
      toast.success('Configuración de formato/modo actualizada');
    } catch (err) {
      toast.error(`Error actualizando modo/ratio: ${err.message}`);
    } finally {
      setIsUpdatingVideoMeta(false);
    }
  };

  const handleUpdateElementProp = (instanceId, propKey, value) => {
    if (!activeScene) return;
    const nextEls = (activeScene.elements || []).map((el) =>
      el.instanceId === instanceId
        ? { ...el, props: { ...(el.props || {}), [propKey]: value } }
        : el
    );
    updateActiveScene({ elements: nextEls });
  };

  const handleSaveRemotionProject = async () => {
    setIsSaving(true);
    try {
      const res = await api.saveComposition(project.id, {
        storyboardScenes: scenes,
        ...(viewMode === 'code' ? { remotionCode } : {})
      });
      if (res.project) onUpdateProject(res.project);
      toast.success('Composición Remotion guardada y sincronizada en disco');
    } catch (err) {
      toast.error(`Error guardando composición: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleRegenerateCode = async () => {
    setIsGeneratingCode(true);
    try {
      const res = await api.generateCompositionCode(project.id, {});
      if (res.code) setRemotionCode(res.code);
      if (res.project) onUpdateProject(res.project);
      toast.success('Código Remotion (.jsx) regenerado desde las escenas');
    } catch (err) {
      toast.error(`Error generando código: ${err.message}`);
    } finally {
      setIsGeneratingCode(false);
    }
  };

  const playerInputProps = useMemo(
    () => ({
      scenes,
      audioUrl: project.script?.audioUrl || '',
      productImageUrl,
      mediaBaseUrl: '',
      sfxBaseUrl: '/api/sfx/audio',
      showSafeZoneGuide
    }),
    [scenes, project.script?.audioUrl, productImageUrl, showSafeZoneGuide]
  );

  const sceneTemplateOptions = Object.values(sceneTemplatesMap);
  const compositionChatMessages = Array.isArray(composition.compositionChatMessages)
    ? composition.compositionChatMessages
    : [];
  const activeSceneChat = activeScene
    ? compositionChatMessages.filter((m) => !m.sceneId || m.sceneId === activeScene.id)
    : [];

  const handleScrubChange = (sceneId, pct) => {
    setScrubPercentByScene((prev) => {
      if (prev[sceneId] === pct) return prev;
      return { ...prev, [sceneId]: pct };
    });
  };

  const handleRateScene = async (scene, stars, idx) => {
    if (!project?.id || !scene?.id) return;
    setSelectedSceneIdx(idx);
    setRatingSceneId(scene.id);
    try {
      const res = await api.rateCompositionScene(project.id, {
        sceneId: scene.id,
        stars
      });
      if (res.project) onUpdateProject(res.project);
      toast.success(`Escena ${idx + 1} calificada con ${stars}★ (Capa 2 actualizada sin duplicados)`);
      if (stars <= 3) {
        setRightTab('copilot');
      }
    } catch (err) {
      toast.error(`Error guardando calificación: ${err.message}`);
    } finally {
      setRatingSceneId(null);
    }
  };

  const handleSendCopilotMessage = async (customMessage = null) => {
    const textToSend = String(customMessage !== null ? customMessage : chatInput).trim();
    if (!textToSend || !activeScene || !project?.id) return;
    setIsSendingChat(true);
    if (customMessage === null) setChatInput('');
    try {
      const res = await api.chatCompositionCopilot(project.id, {
        sceneId: activeScene.id,
        message: textToSend,
        scrubPercent: scrubPercentByScene[activeScene.id] ?? 50
      });
      if (res.project) onUpdateProject(res.project);
    } catch (err) {
      toast.error(`Error del Copiloto Visual: ${err.message}`);
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleApplyProposal = async (proposal) => {
    if (!proposal || !activeScene) return;
    const targetId = proposal.targetSceneId || activeScene.id;
    const targetIdx = scenes.findIndex((s) => s.id === targetId);
    const sceneToEdit = targetIdx >= 0 ? scenes[targetIdx] : activeScene;
    const idxToEdit = targetIdx >= 0 ? targetIdx : safeSceneIdx;

    setUndoSnapshot({
      sceneId: sceneToEdit.id,
      idx: idxToEdit,
      snapshot: JSON.parse(JSON.stringify(sceneToEdit))
    });

    const patch = proposal.patch || {};
    let nextScene = { ...sceneToEdit };

    if (patch.sceneTemplateSlug) {
      const tpl = sceneTemplatesMap[patch.sceneTemplateSlug];
      nextScene.sceneTemplateSlug = patch.sceneTemplateSlug;
      if (patch.layoutVariant || tpl?.layoutVariant) {
        nextScene.layoutVariant = patch.layoutVariant || tpl.layoutVariant;
      }
      if (patch.motionPreset || tpl?.motionPreset) {
        nextScene.motionPreset = patch.motionPreset || tpl.motionPreset;
      }
    }
    if (patch.text) {
      nextScene.text = patch.text;
    }
    if (patch.updateFirstElementProps && Array.isArray(nextScene.elements) && nextScene.elements.length > 0) {
      nextScene.elements = nextScene.elements.map((el, i) =>
        i === 0 ? { ...el, props: { ...(el.props || {}), ...patch.updateFirstElementProps } } : el
      );
    }
    if (patch.addElementId) {
      const elTpl = elementsCatalog.find((e) => e.id === patch.addElementId);
      if (elTpl) {
        nextScene.elements = [
          ...(nextScene.elements || []),
          {
            instanceId: `el-${elTpl.id}-${Date.now()}`,
            elementId: elTpl.id,
            ...(elTpl.baseElementId ? { baseElementId: elTpl.baseElementId } : {}),
            name: elTpl.name,
            enabled: true,
            props: { ...(elTpl.defaultProps || {}), ...(patch.addElementProps || {}) }
          }
        ];
      }
    }

    const nextScenes = scenes.map((sc, i) => (i === idxToEdit ? nextScene : sc));
    commitScenesUpdate(nextScenes);

    try {
      const savedRes = await api.saveComposition(project.id, { storyboardScenes: nextScenes });
      if (savedRes.project) onUpdateProject(savedRes.project);
      if (sceneToEdit.visualRating) {
        await api.rateCompositionScene(project.id, {
          sceneId: sceneToEdit.id,
          stars: sceneToEdit.visualRating,
          fixApplied: proposal.summary || 'Ajuste aplicado desde Copiloto Visual'
        });
      }
      toast.success(`Mejora aplicada a Escena ${idxToEdit + 1}`);
    } catch (err) {
      toast.error(`Aplicado en memoria, pero falló guardar en servidor: ${err.message}`);
    }
  };

  const handleUndoProposal = async () => {
    if (!undoSnapshot) return;
    const nextScenes = scenes.map((sc, i) =>
      i === undoSnapshot.idx ? undoSnapshot.snapshot : sc
    );
    commitScenesUpdate(nextScenes);
    setUndoSnapshot(null);
    try {
      const res = await api.saveComposition(project.id, { storyboardScenes: nextScenes });
      if (res.project) onUpdateProject(res.project);
      toast.success('Cambio revertido a la versión anterior');
    } catch {}
  };

  const handleSaveSuggestedRule = async (ruleObj) => {
    if (!ruleObj?.text) return;
    try {
      const videoId = project?.activeVideo?.id || 'default';
      const evidenceId = activeScene?.id ? `${project.id}::${videoId}::${activeScene.id}` : null;
      await api.addLearningRule({
        phase: ruleObj.phase || '04_visual',
        text: ruleObj.text,
        source: 'visual-copilot',
        approved: true,
        brandId: project?.id || null,
        role: activeScene?.role || null,
        evidenceEpisodeIds: evidenceId ? [evidenceId] : []
      });
      toast.success('Regla guardada con trazabilidad en Capa 3 (Cerebro IA)');
    } catch (err) {
      toast.error(`Error guardando regla: ${err.message}`);
    }
  };

  return (
    <div className="space-y-4 animate-fadeIn pb-6">
      {/* Top Studio Header */}
      <div className="p-4 sm:p-5 rounded-3xl glass-panel flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/15 text-blue-300 text-[11px] font-bold mb-1.5 border border-blue-500/25">
            <Layers className="w-3.5 h-3.5" /> Etapa 6 • Remotion Studio en Vivo
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white">
            Editor de Escenas, Elementos y Reproductor en Vivo
          </h2>
          <p className="text-xs text-white/55 mt-0.5">
            {scenes.length} escenas • {totalDurationSec.toFixed(1)}s ({totalFrames} frames @ {fps}fps) • Voz y Real SFX integrados
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeProdMode}
            disabled={isUpdatingVideoMeta}
            onChange={(e) => handleUpdateVideoModeOrRatio({ productionMode: e.target.value })}
            className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs font-semibold text-violet-300"
            title="Modo maestro de producción"
          >
            <option value="motion-only" className="bg-zinc-950">100% Motion</option>
            <option value="hybrid" className="bg-zinc-950">Híbrido (Avatar+Motion)</option>
            <option value="avatar-only" className="bg-zinc-950">100% Avatar</option>
          </select>

          <select
            value={activeAspectRatio}
            disabled={isUpdatingVideoMeta}
            onChange={(e) => handleUpdateVideoModeOrRatio({ aspectRatio: e.target.value })}
            className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs font-mono font-bold text-cyan-300"
            title="Relación de aspecto del video"
          >
            <option value="9:16" className="bg-zinc-950">9:16</option>
            <option value="4:5" className="bg-zinc-950">4:5</option>
            <option value="1:1" className="bg-zinc-950">1:1</option>
            <option value="16:9" className="bg-zinc-950">16:9</option>
          </select>

          <button
            type="button"
            onClick={() => setShowSafeZoneGuide((v) => !v)}
            className={`px-2.5 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1 ${
              showSafeZoneGuide
                ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                : 'bg-black/40 border-white/10 text-white/55'
            }`}
            title="Mostrar guía visual de Zona Segura RRSS (solo en preview, no sale en MP4)"
          >
            <Shield className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Zona Segura</span>
          </button>

          <div className="inline-flex p-0.5 rounded-xl bg-black/50 border border-white/10">
            <button
              type="button"
              onClick={() => setViewMode('visual')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                viewMode === 'visual' ? 'bg-blue-600 text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              <Puzzle className="w-3.5 h-3.5" /> Visual + Player
            </button>
            <button
              type="button"
              onClick={() => setViewMode('code')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 ${
                viewMode === 'code' ? 'bg-blue-600 text-white' : 'text-white/60 hover:text-white'
              }`}
            >
              <Code2 className="w-3.5 h-3.5" /> Código Remotion
            </button>
          </div>

          <button
            type="button"
            onClick={handleSaveRemotionProject}
            disabled={isSaving}
            className="px-3.5 py-2 rounded-xl glass-button-secondary text-xs font-bold flex items-center gap-1.5"
          >
            <Save className="w-3.5 h-3.5 text-emerald-400" />
            <span>{isSaving ? 'Guardando...' : 'Guardar Remotion'}</span>
          </button>

          <button
            type="button"
            onClick={onNextStage}
            className="px-4 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5"
          >
            <span>Avanzar a Render</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {viewMode === 'code' ? (
        <div className="p-5 rounded-3xl glass-panel space-y-4">
          <div className="flex items-center justify-between">
            <div className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Code2 className="w-4 h-4 text-blue-400" /> Root.jsx / Composición Remotion
            </div>
            <button
              type="button"
              onClick={handleRegenerateCode}
              disabled={isGeneratingCode}
              className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>{isGeneratingCode ? 'Generando...' : 'Regenerar desde Escenas'}</span>
            </button>
          </div>
          <textarea
            rows={20}
            value={remotionCode}
            onChange={(e) => setRemotionCode(e.target.value)}
            className="w-full p-4 rounded-2xl bg-black/60 border border-white/10 text-xs font-mono text-white/90 leading-relaxed focus:outline-none focus:border-blue-500 resize-y"
          />
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN (7 Cols): Visual Scene Grid (Mini Players + 0-100% Scrub + Stars) + Detailed Scene Editor */}
          <div className="lg:col-span-7 space-y-4">
            {/* Interactive Visual Grid */}
            <div className="p-4 rounded-3xl glass-panel space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div>
                  <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                    Escenas Visuales ({scenes.length})
                  </span>
                  <p className="text-[11px] text-white/55">
                    Desliza la barra (0%–100%), reproduce sin audio o califica 1–5★ para ajustar con el Copiloto.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowDetailedEditor((v) => !v)}
                  className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/75 flex items-center gap-1"
                >
                  {showDetailedEditor ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  <span>{showDetailedEditor ? 'Ocultar detalle' : 'Editar props y elementos'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {scenes.map((sc, idx) => (
                  <ScenePreviewCard
                    key={sc.id || idx}
                    scene={sc}
                    idx={idx}
                    fps={fps}
                    compWidth={arDims.width}
                    compHeight={arDims.height}
                    productImageUrl={productImageUrl}
                    isSelected={idx === safeSceneIdx}
                    isPlaying={playingSceneId === sc.id}
                    isRatingBusy={ratingSceneId === sc.id}
                    onSelect={(targetIdx) => setSelectedSceneIdx(targetIdx)}
                    onTogglePlay={(targetId) => setPlayingSceneId(targetId)}
                    onRate={handleRateScene}
                    onScrubChange={handleScrubChange}
                  />
                ))}
              </div>
            </div>

            {activeScene && showDetailedEditor && (
              <>
                {/* Active Scene Settings (Template, Duration, Text, Palette) */}
                <div className="p-5 rounded-3xl glass-panel space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-blue-300">
                        Escena {safeSceneIdx + 1} en Edición
                      </span>
                      <h3 className="text-base font-bold text-white">{activeScene.label}</h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <Clock className="w-3.5 h-3.5 text-white/50" />
                      <input
                        type="number"
                        min={1}
                        max={30}
                        step={0.5}
                        value={activeScene.duration}
                        onChange={(e) => updateActiveScene({ duration: Number(e.target.value) || 2 })}
                        className="w-16 px-2 py-1 rounded-lg bg-black/50 border border-white/15 text-xs font-mono text-white text-center focus:outline-none"
                      />
                      <span className="text-xs text-white/50">seg</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-white/65 uppercase mb-1">
                        Plantilla de Escena (Remotion)
                      </label>
                      <select
                        value={activeScene.sceneTemplateSlug || ''}
                        onChange={(e) => handleChangeSceneTemplate(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
                      >
                        {sceneTemplateOptions.map((tpl) => (
                          <option key={tpl.slug} value={tpl.slug} className="bg-zinc-950">
                            ⚡ {tpl.title || tpl.slug} ({tpl.layoutVariant})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <label className="text-[11px] font-bold text-white/65 uppercase flex items-center gap-1.5">
                          SFX de Entrada (Real SFX)
                          {/^uisfx\/(zen|arcade)\//i.test(activeScene.sfx || '') && (
                            <span className="px-1.5 py-0.5 rounded bg-amber-500/20 border border-amber-500/35 text-[9px] text-amber-300 normal-case font-semibold">
                              8-bit heredado
                            </span>
                          )}
                        </label>
                        <button
                          type="button"
                          disabled={isHarmonizingSfx}
                          onClick={() => handleHarmonizeSfx('all')}
                          title="Reemplazar sonidos 8-bit y armonizar todas las escenas según Design System y rol"
                          className="text-[10px] font-semibold text-cyan-300 hover:text-cyan-200 flex items-center gap-1 disabled:opacity-50"
                        >
                          <Sparkles className="w-3 h-3" /> {isHarmonizingSfx ? 'Armonizando...' : 'Armonizar SFX'}
                        </button>
                      </div>
                      <audio ref={sfxAudioRef} onEnded={() => setIsPreviewingSfx(false)} />
                      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs text-cyan-300">
                        <button
                          type="button"
                          onClick={handleToggleSceneSfxPreview}
                          disabled={!activeScene.sfx}
                          className="p-1 rounded-lg bg-white/5 hover:bg-cyan-500/20 text-cyan-300 disabled:opacity-40 shrink-0"
                          title="Audicionar sonido de entrada"
                        >
                          {isPreviewingSfx ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                        </button>
                        {sfxGroups.length > 0 ? (
                          <select
                            value={activeScene.sfx || ''}
                            onChange={(e) => updateActiveScene({ sfx: e.target.value, sfxManual: true })}
                            className="bg-transparent w-full text-xs text-cyan-300 focus:outline-none font-mono"
                          >
                            <option value="" className="bg-zinc-950 text-white/60">Sin SFX de entrada</option>
                            {activeScene.sfx && !sfxCatalog.some((item) => item.relPath === activeScene.sfx) && (
                              <option value={activeScene.sfx} className="bg-zinc-950 text-amber-300">
                                {activeScene.sfx} (actual)
                              </option>
                            )}
                            {sfxGroups.map(([groupLabel, items]) => (
                              <optgroup key={groupLabel} label={groupLabel} className="bg-zinc-950 text-white/70">
                                {items.slice(0, 24).map((item) => (
                                  <option key={item.id} value={item.relPath} className="bg-zinc-950 text-white">
                                    {item.name} · [{item.intentLabel}] ({item.pack})
                                  </option>
                                ))}
                              </optgroup>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={activeScene.sfx || ''}
                            onChange={(e) => updateActiveScene({ sfx: e.target.value, sfxManual: true })}
                            placeholder="uisfx/studio/open.mp3"
                            className="bg-transparent w-full text-xs focus:outline-none font-mono"
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-white/65 uppercase mb-1">
                      Texto / Subtítulos de la Escena
                    </label>
                    <textarea
                      rows={2}
                      value={activeScene.text || ''}
                      onChange={(e) => updateActiveScene({ text: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  {/* Quick Hybrid / Avatar Scene Layout Override */}
                  <div className="p-3 rounded-2xl bg-violet-950/20 border border-violet-500/25 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-bold text-violet-300 flex items-center gap-1.5">
                        <UserRound className="w-3.5 h-3.5" /> Modo Híbrido / Avatar de esta Escena
                      </span>
                      <button
                        type="button"
                        onClick={() => updateActiveScene({ elements: [], elementsExplicitEmpty: true })}
                        className="text-[10px] px-2 py-0.5 rounded-lg bg-white/5 hover:bg-red-500/20 text-white/70 hover:text-red-200 border border-white/10"
                      >
                        Quitar todos los elementos (0 motion)
                      </button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={activeScene.hybridConfig?.mode || 'motion-full'}
                        onChange={(e) =>
                          updateActiveScene({
                            hybridConfig: { ...(activeScene.hybridConfig || {}), mode: e.target.value }
                          })
                        }
                        className="px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-white/15 text-xs text-white"
                      >
                        <option value="motion-full">Solo Motion Graphics</option>
                        <option value="avatar-full">Solo Avatar (UGC)</option>
                        <option value="split-screen">Pantalla Dividida (Split-Screen)</option>
                        <option value="green-screen">Pantalla Verde (Recorte)</option>
                        <option value="avatar-center-surround">Avatar Centrado + Apoyos</option>
                        <option value="pip">Motion + Avatar Flotante (PiP)</option>
                      </select>

                      {(activeScene.hybridConfig?.mode || 'motion-full') !== 'motion-full' && (
                        <select
                          value={activeScene.hybridConfig?.mediaUrl || ''}
                          onChange={(e) => {
                            const m = avatarMediaList.find((x) => x.url === e.target.value);
                            updateActiveScene({
                              hybridConfig: {
                                ...(activeScene.hybridConfig || {}),
                                mediaUrl: e.target.value,
                                mediaAssetId: m?.id || '',
                                mediaType: m?.mediaType || (/\.(mp4|mov|webm)$/i.test(e.target.value) ? 'video' : 'image')
                              }
                            });
                          }}
                          className="px-2.5 py-1.5 rounded-xl bg-zinc-950 border border-white/15 text-xs text-cyan-200"
                        >
                          <option value="">Elegir media del avatar...</option>
                          {avatarMediaList.map((m) => (
                            <option key={m.id} value={m.url}>
                              [{m.mediaType === 'video' ? 'MP4' : 'IMG'}] {m.name}
                            </option>
                          ))}
                          {avatarsList.map((av) =>
                            av.primaryImageUrl ? (
                              <option key={av.id} value={av.primaryImageUrl}>
                                [Retrato] {av.name}
                              </option>
                            ) : null
                          )}
                        </select>
                      )}
                    </div>
                  </div>

                  {/* Curated Open Design System Selector + Palette Swatches */}
                  {designSystems.length > 0 && (
                    <div className="p-3 rounded-2xl bg-black/45 border border-white/10 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-[11px] font-bold text-cyan-300 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5" /> Design System de Marca (Open Design)
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isApplyingDs}
                            onClick={() => handleApplyDesignSystem(activeScene.id)}
                            className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white text-[10px] font-semibold disabled:opacity-50"
                          >
                            A esta escena
                          </button>
                          <button
                            type="button"
                            disabled={isApplyingDs}
                            onClick={() => handleApplyDesignSystem('all')}
                            className="px-2.5 py-1 rounded-lg bg-cyan-600/30 hover:bg-cyan-600/50 border border-cyan-400/40 text-cyan-100 text-[10px] font-bold disabled:opacity-50"
                          >
                            A todo el video
                          </button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={selectedDsId}
                          onChange={(e) => setSelectedDsId(e.target.value)}
                          className="flex-1 min-w-[210px] px-3 py-1.5 rounded-xl bg-zinc-950 border border-white/15 text-xs text-white focus:outline-none focus:border-cyan-400"
                        >
                          {designSystems.map((ds) => (
                            <option key={ds.id} value={ds.id}>
                              {ds.name} ({ds.category})
                            </option>
                          ))}
                        </select>

                        {(() => {
                          const curDs = designSystems.find((d) => d.id === selectedDsId);
                          if (!curDs) return null;
                          return (
                            <div className="flex items-center gap-1 px-2 py-1 rounded-lg bg-white/[0.03] border border-white/10">
                              {curDs.palette.map((hex, i) => (
                                <span
                                  key={i}
                                  style={{ backgroundColor: hex }}
                                  className="w-3.5 h-3.5 rounded-full border border-white/25"
                                  title={hex}
                                />
                              ))}
                            </div>
                          );
                        })()}
                      </div>
                    </div>
                  )}

                  {/* Scene Palette Swatches & Motion Preset */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-bold text-white/55 flex items-center gap-1 mr-1">
                        <Palette className="w-3.5 h-3.5" /> Colores:
                      </span>
                      {(activeScene.palette || ['#080B10', '#131924', '#FFFFFF', '#FBBF24', '#FF5A4E']).map((hex, cIdx) => (
                        <label
                          key={cIdx}
                          className="flex items-center gap-1 px-2 py-1 rounded-lg bg-black/40 border border-white/10 cursor-pointer text-[10px] font-mono text-white/80"
                        >
                          <input
                            type="color"
                            value={hex}
                            onChange={(e) => {
                              const nextPal = [...(activeScene.palette || ['#080B10', '#131924', '#FFFFFF', '#FBBF24', '#FF5A4E'])];
                              nextPal[cIdx] = e.target.value;
                              updateActiveScene({ palette: nextPal });
                            }}
                            className="w-4 h-4 rounded border-0 bg-transparent cursor-pointer"
                          />
                          <span>{hex}</span>
                        </label>
                      ))}
                    </div>

                    <select
                      value={activeScene.motionPreset || 'precision-curves'}
                      onChange={(e) => updateActiveScene({ motionPreset: e.target.value })}
                      title="Curva y física de animación de esta escena"
                      className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/15 text-[11px] text-white/85 focus:outline-none"
                    >
                      <option value="editorial-smooth" className="bg-zinc-950">Física: Editorial Smooth (Sin rebote)</option>
                      <option value="precision-curves" className="bg-zinc-950">Física: Precision Curves</option>
                      <option value="spring-liquid" className="bg-zinc-950">Física: Spring Liquid</option>
                      <option value="snappy-contrast" className="bg-zinc-950">Física: Snappy Contrast</option>
                      <option value="kinetic-beat" className="bg-zinc-950">Física: Kinetic Beat</option>
                    </select>
                  </div>
                </div>

                {/* Elements List inside Active Scene */}
                <div className="p-5 rounded-3xl glass-panel space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-white flex items-center gap-1.5">
                        <Puzzle className="w-4 h-4 text-violet-400" />
                        Elementos en Escena {safeSceneIdx + 1} ({(activeScene.elements || []).length})
                      </h3>
                      <p className="text-[11px] text-white/50">
                        Agrega, quita o personaliza los bloques visuales de Remotion en tiempo real.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsAddElementOpen(true)}
                      className="px-3.5 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5 shrink-0"
                    >
                      <Plus className="w-3.5 h-3.5" /> Agregar Elemento
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {(activeScene.elements || []).map((el) => {
                      const tplSchema =
                        elementsCatalog.find((x) => x.id === el.elementId) ||
                        elementsCatalog.find((x) => x.id === el.baseElementId);
                      const isExpanded = Boolean(expandedElementIds[el.instanceId]);
                      const isEnabled = el.enabled !== false;
                      const objWarning = getElementObjectiveWarning(el.elementId, el.baseElementId, activeObjective);

                      return (
                        <div
                          key={el.instanceId}
                          className={`rounded-2xl border transition-all ${
                            isEnabled
                              ? 'bg-white/[0.04] border-white/15'
                              : 'bg-black/30 border-white/5 opacity-60'
                          }`}
                        >
                          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedElementIds((prev) => ({
                                  ...prev,
                                  [el.instanceId]: !isExpanded
                                }))
                              }
                              className="flex items-center gap-2 text-left flex-1 min-w-0 flex-wrap"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-3.5 h-3.5 text-white/50 shrink-0" />
                              ) : (
                                <ChevronDown className="w-3.5 h-3.5 text-white/50 shrink-0" />
                              )}
                              <span className="text-xs font-bold text-white truncate">
                                {el.name || tplSchema?.name || el.elementId}
                              </span>
                              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-300">
                                {tplSchema?.pack?.split(' ')[0] || 'Elemento'}
                              </span>
                              {objWarning && (
                                <span
                                  className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30"
                                  title={objWarning}
                                >
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                  <span>No recomendado</span>
                                </span>
                              )}
                            </button>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                type="button"
                                onClick={() => handleToggleElement(el.instanceId)}
                                className="p-1.5 rounded-lg hover:bg-white/10 text-white/60 hover:text-white"
                                title={isEnabled ? 'Ocultar elemento' : 'Mostrar elemento'}
                              >
                                {isEnabled ? <Eye className="w-3.5 h-3.5 text-emerald-400" /> : <EyeOff className="w-3.5 h-3.5" />}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteElement(el.instanceId)}
                                className="p-1.5 rounded-lg hover:bg-white/10 text-white/40 hover:text-red-400"
                                title="Quitar elemento de esta escena"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>

                          {isExpanded && tplSchema?.propSchema && (
                            <div className="px-3.5 pb-3.5 pt-2 border-t border-white/10 grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                              {tplSchema.propSchema.map((field) => {
                                const val = el.props?.[field.key] ?? '';
                                return (
                                  <div
                                    key={field.key}
                                    className={field.type === 'textarea' || field.type === 'image' ? 'sm:col-span-2' : ''}
                                  >
                                    <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">
                                      {field.label}
                                    </label>
                                    {field.type === 'textarea' ? (
                                      <textarea
                                        rows={2}
                                        value={val}
                                        onChange={(e) => handleUpdateElementProp(el.instanceId, field.key, e.target.value)}
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white resize-none focus:outline-none focus:border-blue-500"
                                      />
                                    ) : field.type === 'select' ? (
                                      <select
                                        value={val}
                                        onChange={(e) => handleUpdateElementProp(el.instanceId, field.key, e.target.value)}
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-xs text-white focus:outline-none"
                                      >
                                        {(field.options || []).map((opt) => (
                                          <option key={opt} value={opt} className="bg-zinc-950">
                                            {opt}
                                          </option>
                                        ))}
                                      </select>
                                    ) : field.type === 'color' ? (
                                      <div className="flex items-center gap-2 px-2 py-1 rounded-lg bg-black/50 border border-white/15">
                                        <input
                                          type="color"
                                          value={val || '#FBBF24'}
                                          onChange={(e) => handleUpdateElementProp(el.instanceId, field.key, e.target.value)}
                                          className="w-5 h-5 bg-transparent border-0 cursor-pointer"
                                        />
                                        <span className="text-xs font-mono text-white/80">{val}</span>
                                      </div>
                                    ) : field.type === 'image' ? (
                                      <div className="space-y-1.5">
                                        {availableImages.length > 0 && (
                                          <select
                                            value={val}
                                            onChange={(e) => handleUpdateElementProp(el.instanceId, field.key, e.target.value)}
                                            className="w-full px-2.5 py-1.5 rounded-lg bg-black/60 border border-white/15 text-xs text-white focus:outline-none"
                                          >
                                            <option value="" className="bg-zinc-950">Elegir foto heredada / subida...</option>
                                            {availableImages.map((img) => (
                                              <option key={img.id} value={img.url} className="bg-zinc-950">
                                                {img.name} ({img.scopeLabel || 'Video'})
                                              </option>
                                            ))}
                                          </select>
                                        )}
                                        <input
                                          type="text"
                                          value={val}
                                          onChange={(e) => handleUpdateElementProp(el.instanceId, field.key, e.target.value)}
                                          placeholder="URL o ruta de imagen..."
                                          className="w-full px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none"
                                        />
                                      </div>
                                    ) : (
                                      <input
                                        type={field.type === 'number' ? 'number' : 'text'}
                                        min={field.min}
                                        max={field.max}
                                        value={val}
                                        onChange={(e) =>
                                          handleUpdateElementProp(
                                            el.instanceId,
                                            field.key,
                                            field.type === 'number' ? Number(e.target.value) : e.target.value
                                          )
                                        }
                                        className="w-full px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/15 text-xs text-white focus:outline-none focus:border-blue-500"
                                      />
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {(activeScene.elements || []).length === 0 && (
                      <div className="p-6 text-center rounded-2xl bg-black/30 border border-white/10 text-xs text-white/50">
                        Esta escena no tiene elementos. Pulsa "Agregar Elemento" para añadir subtítulos, foto de producto, gráficas o tarjetas CTA.
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>

          {/* RIGHT COLUMN (5 Cols): COPILOTO VISUAL + FULL PLAYER */}
          <div className="lg:col-span-5 sticky top-4 flex flex-col gap-3">
            {/* Right Panel Toggle Header */}
            <div className="p-1.5 rounded-2xl glass-panel border border-white/10 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setRightTab('copilot')}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  rightTab === 'copilot'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Copiloto Escena #{safeSceneIdx + 1}</span>
              </button>
              <button
                type="button"
                onClick={() => setRightTab('fullplayer')}
                className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                  rightTab === 'fullplayer'
                    ? 'bg-blue-600 text-white shadow-md'
                    : 'text-white/65 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Player Completo</span>
              </button>
            </div>

            {rightTab === 'copilot' && activeScene ? (
              <div className="p-4 rounded-3xl glass-panel border border-white/15 shadow-2xl flex flex-col gap-3 max-h-[78vh]">
                {/* Active Scene Header Context */}
                <div className="p-3 rounded-2xl bg-white/[0.04] border border-white/10 space-y-1.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-white truncate">
                      Escena {safeSceneIdx + 1}: {activeScene.label}
                    </div>
                    <span className="text-[10px] font-mono text-cyan-300 bg-cyan-500/15 px-2 py-0.5 rounded-full border border-cyan-500/30 shrink-0">
                      Viendo {scrubPercentByScene[activeScene.id] ?? 50}%
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-white/60">
                    <span className="font-mono">{activeScene.sceneTemplateSlug}</span>
                    <span>•</span>
                    <span>Rol: {activeScene.role || 'development'}</span>
                    {activeScene.visualRating ? (
                      <>
                        <span>•</span>
                        <span className="text-amber-300 font-bold">{activeScene.visualRating}★</span>
                      </>
                    ) : null}
                  </div>
                </div>

                {/* Undo banner if recent proposal applied */}
                {undoSnapshot && (
                  <div className="px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-between gap-2">
                    <span className="text-[11px] text-amber-200">
                      Cambio reciente en Escena {undoSnapshot.idx + 1}
                    </span>
                    <button
                      type="button"
                      onClick={handleUndoProposal}
                      className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-[11px] font-bold text-amber-100 flex items-center gap-1"
                    >
                      <RotateCcw className="w-3 h-3" /> Deshacer
                    </button>
                  </div>
                )}

                {/* Quick Suggestion Chips */}
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Prueba otra plantilla más impactante para este rol',
                    'Agrega un elemento visual que apoye mejor el texto',
                    'En el frame actual hay demasiado texto, hazlo más limpio'
                  ].map((chip) => (
                    <button
                      key={chip}
                      type="button"
                      disabled={isSendingChat}
                      onClick={() => handleSendCopilotMessage(chip)}
                      className="px-2.5 py-1 rounded-full bg-white/[0.05] hover:bg-white/10 border border-white/10 text-[10px] text-white/75 text-left transition-colors"
                    >
                      ✨ {chip}
                    </button>
                  ))}
                </div>

                {/* Chat Thread */}
                <div className="flex-1 overflow-y-auto space-y-2.5 pr-1 min-h-[220px]">
                  {activeSceneChat.length === 0 ? (
                    <div className="p-4 rounded-2xl bg-black/30 border border-white/5 text-center space-y-1.5">
                      <Sparkles className="w-5 h-5 text-blue-400 mx-auto" />
                      <p className="text-xs text-white/75 font-medium">
                        Haz clic en una escena de la izquierda, desliza su barra de progreso y dime qué mejorar.
                      </p>
                      <p className="text-[11px] text-white/45">
                        El Copiloto usa tus evaluaciones pasadas (Capa 2) y tus reglas del estudio (Capa 3).
                      </p>
                    </div>
                  ) : (
                    activeSceneChat.map((msg) => (
                      <div
                        key={msg.id}
                        className={`p-3 rounded-2xl text-xs space-y-2 ${
                          msg.role === 'user'
                            ? 'bg-blue-600/20 border border-blue-500/30 text-white ml-6'
                            : 'bg-black/40 border border-white/10 text-white/90 mr-4'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[10px] text-white/45">
                          <span className="font-bold uppercase">
                            {msg.role === 'user' ? 'Tú' : 'Copiloto Visual'}
                          </span>
                          {msg.scrubPercent !== undefined && <span>al {msg.scrubPercent}%</span>}
                        </div>
                        <p className="whitespace-pre-line leading-relaxed">{msg.content}</p>

                        {msg.proposal?.patch && (
                          <button
                            type="button"
                            onClick={() => handleApplyProposal(msg.proposal)}
                            className="w-full py-2 px-3 rounded-xl bg-emerald-600/25 hover:bg-emerald-600/40 border border-emerald-400/40 text-emerald-200 font-bold text-[11px] flex items-center justify-center gap-1.5 transition-all"
                          >
                            <Wand2 className="w-3.5 h-3.5" />
                            <span>Aplicar: {msg.proposal.summary || 'Mejora propuesta'}</span>
                          </button>
                        )}

                        {msg.suggestedRule?.text && (
                          <button
                            type="button"
                            onClick={() => handleSaveSuggestedRule(msg.suggestedRule)}
                            className="w-full py-1.5 px-2.5 rounded-xl bg-violet-500/15 hover:bg-violet-500/25 border border-violet-400/30 text-violet-200 text-[10px] font-semibold flex items-center justify-between gap-2"
                          >
                            <span className="truncate flex items-center gap-1">
                              <Brain className="w-3 h-3 shrink-0" />
                              Fijar regla: "{msg.suggestedRule.text}"
                            </span>
                            <span className="shrink-0 underline">Guardar</span>
                          </button>
                        )}
                      </div>
                    ))
                  )}
                </div>

                {/* Chat Input */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendCopilotMessage();
                  }}
                  className="flex items-center gap-2 pt-2 border-t border-white/10"
                >
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={`Feedback Escena ${safeSceneIdx + 1} (al ${scrubPercentByScene[activeScene.id] ?? 50}%)...`}
                    className="flex-1 px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white placeholder-white/35 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={isSendingChat || !chatInput.trim()}
                    className="p-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-40 text-white transition-colors"
                    title="Enviar al Copiloto Visual"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>
              </div>
            ) : (
              <div className="w-full max-w-[360px] mx-auto p-3 rounded-[2.2rem] glass-panel border border-white/15 shadow-2xl space-y-2.5">
                <div className="flex items-center justify-between px-2">
                  <span className="text-[11px] font-bold text-white flex items-center gap-1.5">
                    <Film className="w-3.5 h-3.5 text-cyan-400" /> Preview Completo (Voz + Real SFX)
                  </span>
                  <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/30">
                    {arDims.width}×{arDims.height} ({arDims.id}) • {fps}fps
                  </span>
                </div>

                <div className="rounded-3xl overflow-hidden bg-black border border-white/10">
                  <Player
                    component={ViralComposition}
                    inputProps={playerInputProps}
                    durationInFrames={totalFrames}
                    fps={fps}
                    compositionWidth={arDims.width}
                    compositionHeight={arDims.height}
                    controls
                    loop
                    style={{
                      width: '100%',
                      aspectRatio: `${arDims.width} / ${arDims.height}`
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Modal: Add Remotion Element to Active Scene */}
      {isAddElementOpen && (
        <div
          onClick={() => setIsAddElementOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[85vh] overflow-y-auto rounded-3xl glass-panel border border-white/15 p-6 space-y-5 relative"
          >
            <button
              type="button"
              onClick={() => setIsAddElementOpen(false)}
              className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>

            <div>
              <h3 className="text-lg font-bold text-white">
                Agregar Elemento Remotion a Escena {safeSceneIdx + 1}
              </h3>
              <p className="text-xs text-white/55">
                Selecciona cualquier bloque modular listo para usar. Podrás editar sus textos, colores y fotos enseguida.
              </p>
            </div>

            {Array.from(new Set(elementsCatalog.map((e) => e.pack))).map((packName) => (
              <div key={packName} className="space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-violet-300">
                  {packName}
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {elementsCatalog
                    .filter((e) => e.pack === packName)
                    .map((el) => {
                      const modalWarning = getElementObjectiveWarning(el.id, el.baseElementId, activeObjective);
                      return (
                        <button
                          key={el.id}
                          type="button"
                          onClick={() => handleAddElement(el)}
                          className={`p-3.5 rounded-2xl glass-card border text-left space-y-1.5 transition-all ${
                            modalWarning
                              ? 'border-amber-500/30 hover:border-amber-400/60'
                              : 'border-white/10 hover:border-violet-400/60'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-white">{el.name}</span>
                            <Plus className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                          </div>
                          <p className="text-[11px] text-white/60 leading-snug">{el.description}</p>
                          {modalWarning && (
                            <div className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                              <AlertTriangle className="w-3 h-3 shrink-0" />
                              <span>{modalWarning}</span>
                            </div>
                          )}
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
