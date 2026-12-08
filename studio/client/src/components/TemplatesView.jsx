import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Player } from '@remotion/player';
import {
  Palette,
  Search,
  Sparkles,
  Check,
  Copy,
  Plus,
  ArrowRight,
  ExternalLink,
  X,
  Star,
  Play,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ChevronDown,
  SlidersHorizontal,
  User,
  Box,
  Gamepad2,
  Lightbulb,
  Layers,
  Zap,
  Puzzle,
  Film,
  RefreshCw,
  Volume2
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';
import { t } from '../utils/i18n';
import { ViralComposition } from '../remotion/ViralComposition';

const TECH_TAGS = ['gsap', 'canvas', 'svg', 'threejs', 'shader', 'css', 'audio', 'playable'];
const PAGE_LIMIT = 30;
const ELEMENT_DEMO_FRAMES = 105; // 3.5s @ 30fps

function resolveDemoLayoutVariant(elementId) {
  if (elementId === 'el-data-grid' || elementId === 'el-animated-bars' || elementId === 'el-stat-counter' || elementId === 'el-radial-meter') {
    return 'data-grid';
  }
  if (elementId === 'el-split-comparison') {
    return 'split-contrast';
  }
  if (elementId === 'el-editorial-rule-callout' || String(elementId || '').startsWith('el-rorfly-')) {
    return 'step-container';
  }
  if (elementId === 'el-product-showcase' || elementId === 'el-cta-store-card' || elementId === 'el-clip-reveal-mask' || elementId === 'el-social-proof-card') {
    return 'showcase-3d';
  }
  return 'ui-morph';
}

function buildElementDemoScene(elTemplate, customProps = null, withSfx = false) {
  const mergedProps = {
    ...(elTemplate?.defaultProps || {}),
    ...(customProps || {})
  };
  const rendererKey = elTemplate?.baseElementId || elTemplate?.id;
  const isCaptions = rendererKey === 'el-tiktok-captions';
  const isProgress = rendererKey === 'el-segmented-progress';
  const isEditorialRule = rendererKey === 'el-editorial-rule-callout';
  const isRorFly = String(rendererKey || '').startsWith('el-rorfly-');
  const isVfxCursor = rendererKey === 'el-vfx-text-cursor';

  const demoPalette =
    Array.isArray(elTemplate?.palette) && elTemplate.palette.length >= 4
      ? elTemplate.palette
      : isRorFly
      ? ['#FAF6F0', '#FFFFFF', '#1E1E1E', '#D6453A', '#8C857B']
      : isEditorialRule
      ? ['#FBF6EE', '#FFFDF8', '#201914', '#9B5B32', '#7A6D63']
      : isVfxCursor
      ? ['#06070A', '#0D1017', '#F5F5F7', '#FF3B6F', '#00D4FF']
      : ['#080B10', '#131924', '#FFFFFF', '#FBBF24', '#FF5A4E'];

  return {
    id: `demo-${elTemplate?.id || 'element'}`,
    label: elTemplate?.name || 'Demo',
    duration: ELEMENT_DEMO_FRAMES / 30,
    text: isCaptions
      ? 'Cada palabra se sincroniza al ritmo real de tu voz con resalte dinámico en pantalla'
      : '',
    sfx: withSfx ? elTemplate?.defaultSfx || '' : '',
    layoutVariant: resolveDemoLayoutVariant(rendererKey),
    palette: demoPalette,
    fontFamily: isEditorialRule ? 'Georgia, "Times New Roman", serif' : '',
    hideFallbackHeadline: true,
    ...(isProgress ? { demoTotalScenes: 4, demoSceneIdx: 1 } : {}),
    elements: [
      {
        instanceId: `demo-inst-${elTemplate?.id || 'el'}`,
        elementId: elTemplate?.id,
        ...(elTemplate?.baseElementId ? { baseElementId: elTemplate.baseElementId } : {}),
        ...(Array.isArray(elTemplate?.palette) ? { palette: elTemplate.palette } : {}),
        name: elTemplate?.name,
        enabled: true,
        props: mergedProps
      }
    ]
  };
}

function ElementPreviewBox({ el, isHovered, onOpenDemo }) {
  const demoScene = buildElementDemoScene(el, null, false);

  return (
    <div
      onClick={() => onOpenDemo(el)}
      className="preview-card-overlay relative h-48 w-full cursor-pointer group overflow-hidden border-b border-white/[0.08] bg-zinc-950 flex items-center justify-center"
    >
      <div className="h-full aspect-[9/16] pointer-events-none overflow-hidden rounded-sm shadow-inner">
        <Player
          key={isHovered ? `play-${el.id}` : `idle-${el.id}`}
          component={ViralComposition}
          inputProps={{
            scenes: [demoScene],
            sfxBaseUrl: '/api/sfx/audio'
          }}
          durationInFrames={ELEMENT_DEMO_FRAMES}
          fps={30}
          compositionWidth={1080}
          compositionHeight={1920}
          initialFrame={isHovered ? 0 : 42}
          autoPlay={isHovered}
          loop={isHovered}
          controls={false}
          clickToPlay={false}
          style={{ width: '100%', height: '100%' }}
        />
      </div>

      {/* Subtle gradient & badges */}
      <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-black/35 pointer-events-none" />

      <div className="absolute top-2 left-2 flex items-center gap-1.5">
        <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full backdrop-blur-md bg-black/65 text-violet-200 border border-violet-400/35">
          {el.pack}
        </span>
        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-500/30 text-emerald-100 border border-emerald-400/45 text-[9px] font-bold backdrop-blur-md">
          <Zap className="w-2.5 h-2.5" />
          <span>30fps</span>
        </span>
      </div>

      <div className="absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2">
        <span className="text-[10px] font-mono text-white/70 truncate">
          {isHovered ? '▶ Reproduciendo demo...' : 'Pasa el mouse o clic'}
        </span>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onOpenDemo(el);
          }}
          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-violet-500/90 hover:bg-violet-400 text-white text-[10px] font-bold shadow transition-colors shrink-0"
        >
          <Play className="w-2.5 h-2.5 fill-white" />
          <span>Ver Demo</span>
        </button>
      </div>
    </div>
  );
}

function TemplatePreviewMedia({
  item,
  isPlaying = false,
  fit = 'cover',
  className = 'h-36 w-full',
  initialTime = 0,
  onTimeUpdate
}) {
  const [staticSrcIndex, setStaticSrcIndex] = useState(0);
  const [animSrcIndex, setAnimSrcIndex] = useState(0);
  const [videoReady, setVideoReady] = useState(false);
  const [frameCaptured, setFrameCaptured] = useState(false);
  const canvasRef = useRef(null);

  const staticCandidates = [item.poster_url, item.preview_url].filter(Boolean);
  const animCandidates = [
    item.preview_url,
    item.slug ? `https://media.skillry.dev/opus-5-5/_prompts/${item.slug}/preview.webp` : '',
    item.poster_url
  ].filter(Boolean);

  useEffect(() => {
    setStaticSrcIndex(0);
    setAnimSrcIndex(0);
    setVideoReady(false);
    setFrameCaptured(false);
  }, [item.slug, item.poster_url, item.preview_url]);

  useEffect(() => {
    if (isPlaying) {
      setAnimSrcIndex(0);
    } else {
      setVideoReady(false);
    }
  }, [isPlaying]);

  const handleStaticLoad = (e) => {
    const img = e.currentTarget;
    const canvas = canvasRef.current;
    if (!canvas || !img.naturalWidth || !img.naturalHeight) return;
    canvas.width = img.naturalWidth;
    canvas.height = img.naturalHeight;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(img, 0, 0);
      setFrameCaptured(true);
    }
  };

  const currentStaticSrc = staticCandidates[staticSrcIndex];
  const currentAnimSrc = animCandidates[animSrcIndex] || currentStaticSrc;

  if ((!currentStaticSrc && !currentAnimSrc) || item.isPersonal) {
    return (
      <div
        className={`${className} preview-card-overlay relative overflow-hidden bg-gradient-to-br from-slate-900 via-blue-950/60 to-indigo-950/70 flex flex-col items-center justify-center p-3 text-center`}
      >
        <div className="w-8 h-8 rounded-xl bg-white/10 border border-white/15 flex items-center justify-center mb-1.5">
          {item.isPersonal ? (
            <User className="w-4 h-4 text-emerald-300" />
          ) : (
            <Sparkles className="w-4 h-4 text-blue-300" />
          )}
        </div>
        <span className="text-[10px] font-mono text-white/70 truncate max-w-full px-2">
          {item.isPersonal ? 'Plantilla Personal (.md)' : item.slug}
        </span>
      </div>
    );
  }

  const fitClass = fit === 'contain' ? 'object-contain' : 'object-cover';

  return (
    <div className={`${className} preview-card-overlay relative overflow-hidden bg-zinc-950 flex items-center justify-center`}>
      {/* Frozen frame-0 canvas when paused (keeps animated WebPs still until hovered) */}
      <canvas
        ref={canvasRef}
        className={`w-full h-full ${fitClass} ${
          !isPlaying && frameCaptured ? 'block' : 'hidden'
        }`}
      />

      {/* Base static or animated WebP layer */}
      {!isPlaying ? (
        <img
          src={currentStaticSrc}
          alt={`Preview ${item.slug}`}
          loading="lazy"
          onLoad={handleStaticLoad}
          onError={() => setStaticSrcIndex((prev) => prev + 1)}
          className={`w-full h-full ${fitClass} ${frameCaptured ? 'hidden' : 'block'}`}
        />
      ) : (
        <img
          key={`${item.slug}-${currentAnimSrc}`}
          src={currentAnimSrc}
          alt={`Playing ${item.slug}`}
          onError={() => setAnimSrcIndex((prev) => prev + 1)}
          className={`w-full h-full ${fitClass} transition-opacity duration-150 ${
            videoReady ? 'opacity-0' : 'opacity-100'
          }`}
        />
      )}

      {/* Optional MP4 video layer when playing and stream exists */}
      {isPlaying && item.video_url && (
        <video
          src={item.video_url}
          muted
          loop
          playsInline
          autoPlay
          onLoadedMetadata={(e) => {
            if (initialTime > 0 && Number.isFinite(e.currentTarget.duration)) {
              e.currentTarget.currentTime = Math.min(initialTime, e.currentTarget.duration);
            }
          }}
          onTimeUpdate={(e) => {
            if (onTimeUpdate) onTimeUpdate(e.currentTarget.currentTime);
          }}
          onCanPlay={() => setVideoReady(true)}
          onError={() => setVideoReady(false)}
          className={`absolute inset-0 w-full h-full ${fitClass} transition-opacity duration-150 ${
            videoReady ? 'opacity-100' : 'opacity-0 pointer-events-none'
          }`}
        />
      )}
    </div>
  );
}

export default function TemplatesView({
  project,
  onUpdateProject,
  onProjectSynced,
  language = 'es',
  embeddedInStage4 = false,
  onNextStage
}) {
  const [libraryMode, setLibraryMode] = useState('scenes'); // 'scenes' | 'elements'
  const [elementsCatalog, setElementsCatalog] = useState([]);
  const [targetSceneForElement, setTargetSceneForElement] = useState('all');
  const [applyScopeModal, setApplyScopeModal] = useState(null); // promptItem | null
  const [isApplyingScene, setIsApplyingScene] = useState(false);

  const [prompts, setPrompts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [categoryCounts, setCategoryCounts] = useState({});
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [selectedTag, setSelectedTag] = useState('');
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [hoveredSlug, setHoveredSlug] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [jumpPageInput, setJumpPageInput] = useState('');
  const [loading, setLoading] = useState(true);

  const [activePromptModal, setActivePromptModal] = useState(null);
  const [modalInitialTime, setModalInitialTime] = useState(0);
  const [modalTab, setModalTab] = useState('context'); // 'context' | 'style' | 'typography' | 'motion' | 'original' | 'videomd'
  const [optimizingSlug, setOptimizingSlug] = useState(null);
  const [showImportPanel, setShowImportPanel] = useState(false);
  const [isDetectingElements, setIsDetectingElements] = useState(false);
  const [isImportingElements, setIsImportingElements] = useState(false);
  const [detectedModalData, setDetectedModalData] = useState(null);
  const [selectedImportIds, setSelectedImportIds] = useState({});
  const [isCreatingPersonal, setIsCreatingPersonal] = useState(false);
  const [personalName, setPersonalName] = useState('');
  const [personalContent, setPersonalContent] = useState('');

  // Interactive demo modal state for Remotion Element Templates
  const [hoveredElementId, setHoveredElementId] = useState(null);
  const [activeElementDemo, setActiveElementDemo] = useState(null);
  const [demoElementProps, setDemoElementProps] = useState({});

  const videoTimeRef = useRef({ slug: null, time: 0 });
  const selectedPromptId = project?.visualStyle?.selectedPromptId || '';
  const activeFiltersCount = (selectedCategory !== 'all' ? 1 : 0) + (selectedTag ? 1 : 0);
  const storyboardScenes = project?.composition?.storyboardScenes || [];

  useEffect(() => {
    api.getRemotionElements()
      .then((res) => setElementsCatalog(res.elements || []))
      .catch(() => {});
  }, []);

  // Debounce search input slightly for smooth UX
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadPrompts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.getPrompts({
        category: selectedCategory === 'all' ? '' : selectedCategory,
        tag: selectedTag,
        q: debouncedQuery,
        limit: PAGE_LIMIT,
        page
      });
      setPrompts(res.items || []);
      setTotal(res.total || 0);
      setTotalPages(res.totalPages || 1);
      if (res.page && res.page !== page) {
        setPage(res.page);
      }
      if (res.categoryCounts) {
        setCategoryCounts(res.categoryCounts);
      }
    } catch (err) {
      toast.error('Error al cargar plantillas');
    } finally {
      setLoading(false);
    }
  }, [selectedCategory, selectedTag, debouncedQuery, page]);

  useEffect(() => {
    loadPrompts();
  }, [loadPrompts]);

  const handleCategoryChange = (catId) => {
    setSelectedCategory(catId);
    setPage(1);
  };

  const handleTagChange = (tag) => {
    setSelectedTag((prev) => (prev === tag ? '' : tag));
    setPage(1);
  };

  const handleClearFilters = () => {
    setSelectedCategory('all');
    setSelectedTag('');
    setPage(1);
  };

  const handleSearchChange = (val) => {
    setSearchQuery(val);
    setPage(1);
  };

  const handleOpenModal = (item) => {
    const savedTime = videoTimeRef.current.slug === item.slug ? videoTimeRef.current.time : 0;
    setModalInitialTime(savedTime);
    setModalTab('context');
    setShowImportPanel(false);
    setDetectedModalData(null);
    setSelectedImportIds({});
    setActivePromptModal(item);
  };

  const handleOpenImportElementsPanel = async (item) => {
    if (!item?.slug) return;
    if (showImportPanel && detectedModalData?.slug === item.slug) {
      setShowImportPanel(false);
      return;
    }
    setShowImportPanel(true);
    setIsDetectingElements(true);
    try {
      const res = await api.detectSceneTemplateElements(item.slug);
      setDetectedModalData(res);
      const initialSelection = {};
      (res.candidates || []).forEach((cand) => {
        if (!cand.alreadyImported) {
          initialSelection[cand.id] = true;
        }
      });
      setSelectedImportIds(initialSelection);
    } catch (err) {
      toast.error(`Error detectando elementos: ${err.message}`);
      setShowImportPanel(false);
    } finally {
      setIsDetectingElements(false);
    }
  };

  const handleToggleImportCandidate = (cand) => {
    if (!cand || cand.alreadyImported) return;
    setSelectedImportIds((prev) => ({
      ...prev,
      [cand.id]: !prev[cand.id]
    }));
  };

  const handleConfirmImportElements = async () => {
    if (!activePromptModal?.slug || !detectedModalData?.candidates) return;
    const chosen = detectedModalData.candidates.filter(
      (cand) => !cand.alreadyImported && selectedImportIds[cand.id]
    );
    if (chosen.length === 0) {
      toast.info('Selecciona al menos un elemento nuevo con las casillas para importarlo.');
      return;
    }
    setIsImportingElements(true);
    try {
      const res = await api.importSceneTemplateElements(activePromptModal.slug, chosen);
      if (Array.isArray(res.allElements)) {
        setElementsCatalog(res.allElements);
      }
      const importedSet = new Set(chosen.map((c) => c.id));
      setDetectedModalData((prev) =>
        prev
          ? {
              ...prev,
              candidates: prev.candidates.map((cand) =>
                importedSet.has(cand.id) ? { ...cand, alreadyImported: true } : cand
              )
            }
          : null
      );
      setSelectedImportIds({});
      toast.success(
        `${res.savedElements?.length || chosen.length} elemento(s) importado(s) a Elementos Remotion (${res.totalElements} en catálogo).`
      );
    } catch (err) {
      toast.error(`Error al importar elementos: ${err.message}`);
    } finally {
      setIsImportingElements(false);
    }
  };

  const handleOptimizeStyle = async (item, force = true, section = 'all') => {
    if (!item?.slug) return;
    setOptimizingSlug(item.slug);
    try {
      const res = await api.optimizePromptStyle(item.slug, { force, section });
      const bp = res.blueprint;
      if (bp) {
        const mergeUpdate = (entry) =>
          entry.slug === item.slug
            ? {
                ...entry,
                is_style_optimized: true,
                context_situation: bp.context_situation || '',
                style_prompt: bp.style_prompt,
                prompt: bp.style_prompt || entry.prompt,
                palette: bp.palette || [],
                typography: bp.typography || '',
                layout_structure: bp.layout_structure || '',
                motion_style: bp.motion_style || '',
                snippet:
                  (bp.style_prompt || entry.prompt || '').slice(0, 180) +
                  ((bp.style_prompt || entry.prompt || '').length > 180 ? '...' : '')
              }
            : entry;

        setPrompts((prev) => prev.map(mergeUpdate));
        setActivePromptModal((prev) => (prev ? mergeUpdate(prev) : null));
        const sectionNames = {
          context: 'Contexto / Situación',
          style: 'ADN de Estilo',
          typography: 'Tipografía',
          motion: 'Movimiento',
          all: 'ADN Visual'
        };
        toast.success(`${sectionNames[section] || 'ADN Visual'} actualizado para "${item.slug}"`);
      }
    } catch (err) {
      toast.error(`Error al analizar plantilla: ${err.message}`);
    } finally {
      setOptimizingSlug(null);
    }
  };

  const handleToggleFavorite = async (e, item) => {
    e.stopPropagation();
    try {
      const res = await api.toggleFavoritePrompt(item.slug);
      const nowFav = Boolean(res.isFavorite);
      setPrompts((prev) => {
        const mapped = prev.map((p) =>
          p.slug === item.slug ? { ...p, isFavorite: nowFav } : p
        );
        if (selectedCategory === 'favorites' && !nowFav) {
          return mapped.filter((p) => p.slug !== item.slug);
        }
        return mapped;
      });
      setCategoryCounts((prev) => ({
        ...prev,
        favorites: Array.isArray(res.favorites) ? res.favorites.length : prev.favorites
      }));
      if (activePromptModal?.slug === item.slug) {
        setActivePromptModal((prev) => (prev ? { ...prev, isFavorite: nowFav } : null));
      }
      toast.success(
        nowFav
          ? `Plantilla "${item.slug}" guardada en favoritos`
          : `Plantilla "${item.slug}" quitada de favoritos`
      );
      if (selectedCategory === 'favorites' && !nowFav) {
        loadPrompts();
      }
    } catch (err) {
      toast.error(`Error al actualizar favoritos: ${err.message}`);
    }
  };

  const handleSelectPrompt = (prompt) => {
    if (!project || !onUpdateProject) {
      toast.info('Selecciona o crea un proyecto para aplicar esta plantilla.');
      return;
    }
    setApplyScopeModal(prompt);
  };

  const handleConfirmApplySceneTemplate = async (scope) => {
    const prompt = applyScopeModal;
    if (!prompt || !project) return;
    setIsApplyingScene(true);
    const toastId = toast.loading(
      prompt.is_remotion_ready
        ? `Aplicando plantilla Remotion "${prompt.slug}"...`
        : `Convirtiendo "${prompt.slug}" con rea-video → Remotion por primera vez...`
    );
    try {
      const res = await api.applySceneTemplate(project.id, {
        slug: prompt.slug,
        scope
      });
      if (res.project) {
        if (onProjectSynced) {
          onProjectSynced(res.project);
        } else if (onUpdateProject) {
          onUpdateProject(res.project);
        }
      }
      if (res.compiledTemplate) {
        const markCompiled = (entry) =>
          entry.slug === prompt.slug
            ? { ...entry, is_remotion_ready: true, remotion_config: res.compiledTemplate }
            : entry;
        setPrompts((prev) => prev.map(markCompiled));
        setActivePromptModal((prev) => (prev ? markCompiled(prev) : null));
      }
      setApplyScopeModal(null);
      toast.success(
        scope === 'all'
          ? `Plantilla "${prompt.slug}" lista en Remotion y aplicada a todas las escenas`
          : `Plantilla "${prompt.slug}" aplicada a la escena seleccionada`,
        { id: toastId }
      );
    } catch (err) {
      toast.error(`Error al aplicar plantilla: ${err.message}`, { id: toastId });
    } finally {
      setIsApplyingScene(false);
    }
  };

  const handleOpenElementDemo = (elTemplate) => {
    setActiveElementDemo(elTemplate);
    setDemoElementProps({ ...(elTemplate.defaultProps || {}) });
  };

  const handleAddElementToScene = (elTemplate, customProps = null) => {
    if (!project || !onUpdateProject) {
      toast.info('Abre primero un video dentro de un proyecto para añadir elementos.');
      return;
    }
    const scenes = project.composition?.storyboardScenes || [];
    if (scenes.length === 0) {
      toast.error('Este video aún no tiene escenas.');
      return;
    }
    const finalProps = { ...(elTemplate.defaultProps || {}), ...(customProps || {}) };
    const updatedScenes = scenes.map((sc, idx) => {
      const shouldAdd = targetSceneForElement === 'all' || sc.id === targetSceneForElement;
      if (!shouldAdd) return sc;
      const newInstance = {
        instanceId: `el-${elTemplate.id}-${Date.now()}-${idx}`,
        elementId: elTemplate.id,
        ...(elTemplate.baseElementId ? { baseElementId: elTemplate.baseElementId } : {}),
        ...(Array.isArray(elTemplate.palette) ? { palette: elTemplate.palette } : {}),
        name: elTemplate.name,
        enabled: true,
        props: { ...finalProps }
      };
      return {
        ...sc,
        elements: [...(sc.elements || []), newInstance]
      };
    });

    onUpdateProject({
      ...project,
      composition: {
        ...(project.composition || {}),
        engine: 'remotion',
        storyboardScenes: updatedScenes
      }
    });
    toast.success(`"${elTemplate.name}" agregado a ${targetSceneForElement === 'all' ? 'todas las escenas' : 'la escena seleccionada'}`);
  };

  const handleSavePersonalPrompt = async (e) => {
    e.preventDefault();
    if (!personalName.trim() || !personalContent.trim()) {
      toast.error('Nombre y contenido requeridos');
      return;
    }
    try {
      await api.savePersonalPrompt({
        name: personalName.trim(),
        content: personalContent.trim()
      });
      toast.success('Plantilla personal guardada en Referencias/Prompts/Personales');
      setIsCreatingPersonal(false);
      setPersonalName('');
      setPersonalContent('');
      setSelectedCategory('personal');
      setPage(1);
      loadPrompts();
    } catch (err) {
      toast.error(`Error al guardar: ${err.message}`);
    }
  };

  const handleJumpPage = (e) => {
    e.preventDefault();
    const target = Number(jumpPageInput);
    if (!Number.isNaN(target) && target >= 1 && target <= totalPages) {
      setPage(target);
      setJumpPageInput('');
    }
  };

  const categoriesList = [
    { id: 'all', label: t(language, 'templates.all', 'Todas'), icon: Layers },
    { id: 'remotion', label: 'Listas en Remotion', icon: Zap },
    { id: 'favorites', label: t(language, 'templates.favorites', 'Favoritos'), icon: Star },
    { id: 'personal', label: t(language, 'templates.personal', 'Personales'), icon: User },
    { id: 'motion', label: t(language, 'templates.motion', 'Motion Graphics'), icon: Sparkles },
    { id: 'explainer', label: t(language, 'templates.explainer', 'Explainers'), icon: Lightbulb },
    { id: '3d', label: t(language, 'templates.3d', 'Escenas 3D'), icon: Box },
    { id: 'interactive', label: t(language, 'templates.interactive', 'Juegos & Interactivo'), icon: Gamepad2 }
  ];

  // Build compact sliding window of page numbers
  const getPageNumbers = () => {
    const pages = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
      return pages;
    }
    pages.push(1);
    if (page > 3) pages.push('ellipsis-start');
    const start = Math.max(2, page - 1);
    const end = Math.min(totalPages - 1, page + 1);
    for (let i = start; i <= end; i++) pages.push(i);
    if (page < totalPages - 2) pages.push('ellipsis-end');
    pages.push(totalPages);
    return pages;
  };

  const startIndex = total === 0 ? 0 : (page - 1) * PAGE_LIMIT + 1;
  const endIndex = Math.min(total, page * PAGE_LIMIT);

  return (
    <div className="h-full flex flex-col gap-3 min-h-0 overflow-hidden">
      {/* Single-line Header + Sliding Filter Drawer */}
      <div className="shrink-0 px-3.5 py-2.5 rounded-2xl glass-panel">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {/* Left: Mode Tabs (Scene Templates 700+ vs Remotion Element Templates) */}
          <div className="flex items-center gap-2 min-w-0 flex-wrap">
            <div className="p-1.5 rounded-lg bg-blue-500/15 text-blue-400 border border-blue-500/20 shrink-0">
              <Palette className="w-4 h-4" />
            </div>
            <h2 className="text-sm font-bold tracking-tight text-white truncate mr-2">
              {embeddedInStage4
                ? 'Etapa 4 • Plantillas Remotion'
                : 'Biblioteca Dual Remotion'}
            </h2>

            <div className="inline-flex p-0.5 rounded-xl bg-black/50 border border-white/10">
              <button
                type="button"
                onClick={() => setLibraryMode('scenes')}
                className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  libraryMode === 'scenes'
                    ? 'bg-blue-600 text-white shadow'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <Film className="w-3.5 h-3.5" />
                <span>Plantillas de Escena (700+)</span>
              </button>
              <button
                type="button"
                onClick={() => setLibraryMode('elements')}
                className={`px-3 py-1 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all ${
                  libraryMode === 'elements'
                    ? 'bg-violet-600 text-white shadow'
                    : 'text-white/60 hover:text-white'
                }`}
              >
                <Puzzle className="w-3.5 h-3.5" />
                <span>Elementos Remotion ({elementsCatalog.length})</span>
              </button>
            </div>
          </div>

          {/* Right: Search, Filter Toggle & Create Template */}
          {libraryMode === 'scenes' ? (
          <div className="flex items-center gap-2 shrink-0">
            <div className="relative w-48 sm:w-64 md:w-72">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder={t(language, 'templates.searchPlaceholder', 'Buscar autor, técnica o prompt...')}
                className="w-full pl-8 pr-7 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => handleSearchChange('')}
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-white/40 hover:text-white"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={() => setIsFilterOpen((prev) => !prev)}
              aria-expanded={isFilterOpen}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold flex items-center gap-1.5 border transition-all ${
                isFilterOpen || activeFiltersCount > 0
                  ? 'bg-blue-600/25 border-blue-500/50 text-white'
                  : 'bg-white/[0.04] border-white/10 text-white/75 hover:text-white hover:bg-white/[0.08]'
              }`}
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-blue-400" />
              <span>{t(language, 'templates.filter', 'Filtrar')}</span>
              {activeFiltersCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-blue-500 text-white text-[10px] font-mono leading-tight">
                  {activeFiltersCount}
                </span>
              )}
              <ChevronDown
                className={`w-3.5 h-3.5 text-white/60 transition-transform duration-200 ${
                  isFilterOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            <button
              type="button"
              onClick={() => setIsCreatingPersonal(true)}
              className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5 text-blue-400" />
              <span className="hidden sm:inline">
                {t(language, 'templates.createPersonal', 'Crear Plantilla')}
              </span>
            </button>
          </div>
          ) : (
            <div className="flex items-center gap-2">
              {storyboardScenes.length > 0 && (
                <select
                  value={targetSceneForElement}
                  onChange={(e) => setTargetSceneForElement(e.target.value)}
                  className="px-3 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none"
                >
                  <option value="all" className="bg-zinc-950">Agregar a: Todas las escenas</option>
                  {storyboardScenes.map((sc, i) => (
                    <option key={sc.id} value={sc.id} className="bg-zinc-950">
                      Agregar a: Escena {i + 1} ({sc.label})
                    </option>
                  ))}
                </select>
              )}
              {embeddedInStage4 && onNextStage && (
                <button
                  type="button"
                  onClick={onNextStage}
                  className="px-3.5 py-1.5 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5"
                >
                  <span>Avanzar a Assets & SFX</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Animated Sliding Tray for Style Categories & Tech Tags */}
        <AnimatePresence initial={false}>
          {isFilterOpen && (
            <motion.div
              key="templates-filter-tray"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
              className="overflow-hidden"
            >
              <div className="pt-3 mt-2.5 border-t border-white/[0.07] flex flex-col gap-2">
                {/* Style Category Buttons */}
                <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
                  {categoriesList.map((cat) => {
                    const Icon = cat.icon;
                    const isActive = selectedCategory === cat.id;
                    const count = categoryCounts[cat.id] ?? 0;

                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => handleCategoryChange(cat.id)}
                        className={`px-2.5 py-1 rounded-xl text-xs font-medium flex items-center gap-1.5 shrink-0 border transition-all ${
                          isActive
                            ? 'bg-blue-600/25 border-blue-500/50 text-white font-semibold shadow-sm'
                            : 'bg-white/[0.03] border-white/5 text-white/60 hover:text-white hover:bg-white/[0.06]'
                        }`}
                      >
                        <Icon
                          className={`w-3.5 h-3.5 ${
                            cat.id === 'favorites'
                              ? isActive
                                ? 'text-amber-300 fill-amber-300'
                                : 'text-amber-400'
                              : isActive
                              ? 'text-blue-300'
                              : 'text-white/40'
                          }`}
                        />
                        <span>{cat.label}</span>
                        <span
                          className={`text-[10px] font-mono px-1.5 py-0.2 rounded-md ${
                            isActive ? 'bg-blue-500/30 text-blue-100' : 'bg-white/5 text-white/45'
                          }`}
                        >
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {/* Tech Filter Chips + Clear Action */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    <span className="text-[10px] uppercase tracking-wider text-white/35 font-semibold shrink-0 mr-1">
                      Tech:
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedTag('');
                        setPage(1);
                      }}
                      className={`px-2 py-0.5 rounded-md text-[10px] font-mono border shrink-0 transition-colors ${
                        !selectedTag
                          ? 'bg-white/15 border-white/25 text-white font-semibold'
                          : 'bg-white/[0.02] border-white/5 text-white/45 hover:text-white/80'
                      }`}
                    >
                      #all
                    </button>
                    {TECH_TAGS.map((tag) => {
                      const active = selectedTag === tag;
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => handleTagChange(tag)}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-mono border shrink-0 transition-colors ${
                            active
                              ? 'bg-cyan-500/25 border-cyan-400/50 text-cyan-200 font-semibold'
                              : 'bg-white/[0.02] border-white/5 text-white/45 hover:text-white/80'
                          }`}
                        >
                          #{tag}
                        </button>
                      );
                    })}
                  </div>

                  {activeFiltersCount > 0 && (
                    <button
                      type="button"
                      onClick={handleClearFilters}
                      className="text-[11px] text-blue-400 hover:text-blue-300 font-medium shrink-0"
                    >
                      {t(language, 'templates.clearFilters', 'Limpiar filtros')}
                    </button>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      {/* Scrollable Area: Elements Library OR 30-item Scene Cards Grid */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1">
        {libraryMode === 'elements' ? (
          <div className="space-y-6 pb-4">
            {Array.from(new Set(elementsCatalog.map((e) => e.pack))).map((packName) => {
              const packItems = elementsCatalog.filter((e) => e.pack === packName);
              return (
                <div key={packName} className="space-y-3">
                  <div className="flex items-center justify-between px-1">
                    <h3 className="text-xs font-bold uppercase tracking-wider text-violet-300 flex items-center gap-1.5">
                      <Puzzle className="w-3.5 h-3.5" /> {packName} ({packItems.length})
                    </h3>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                    {packItems.map((el) => {
                      const isElHovered = hoveredElementId === el.id;
                      return (
                        <div
                          key={el.id}
                          onMouseEnter={() => setHoveredElementId(el.id)}
                          onMouseLeave={() => setHoveredElementId((prev) => (prev === el.id ? null : prev))}
                          className="rounded-2xl glass-card border border-white/10 hover:border-violet-400/50 flex flex-col justify-between overflow-hidden transition-all"
                        >
                          <div>
                            <ElementPreviewBox
                              el={el}
                              isHovered={isElHovered}
                              onOpenDemo={handleOpenElementDemo}
                            />
                            <div className="p-3.5 space-y-1.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-sm font-bold text-white truncate">{el.name}</span>
                                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-violet-500/20 text-violet-200 border border-violet-500/30 shrink-0">
                                  Remotion
                                </span>
                              </div>
                              <p className="text-xs text-white/65 leading-relaxed line-clamp-2">{el.description}</p>
                            </div>
                          </div>

                          <div className="px-3.5 py-2.5 border-t border-white/10 flex items-center justify-between gap-2 bg-white/[0.01]">
                            <button
                              type="button"
                              onClick={() => handleOpenElementDemo(el)}
                              className="text-[11px] font-semibold text-violet-300 hover:text-violet-200 flex items-center gap-1"
                            >
                              <Play className="w-3 h-3" /> Probar Demo ({(el.propSchema || []).length} props)
                            </button>
                            <button
                              type="button"
                              onClick={() => handleAddElementToScene(el)}
                              className="px-3 py-1.5 rounded-xl bg-violet-600/30 hover:bg-violet-600 text-white text-xs font-bold flex items-center gap-1 transition-colors"
                            >
                              <Plus className="w-3.5 h-3.5" /> Agregar
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        ) : loading ? (
          <div className="h-full min-h-[240px] flex items-center justify-center">
            <div className="flex flex-col items-center gap-2.5">
              <div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
              <span className="text-xs text-white/50">Cargando plantillas...</span>
            </div>
          </div>
        ) : prompts.length === 0 ? (
          <div className="h-full min-h-[240px] flex flex-col items-center justify-center text-center p-6 rounded-2xl glass-panel">
            <Sparkles className="w-8 h-8 text-white/30 mb-2" />
            <h3 className="text-sm font-bold text-white mb-1">
              {t(language, 'templates.emptyTitle', 'Sin resultados en esta categoría')}
            </h3>
            <p className="text-xs text-white/50 max-w-sm">
              {t(
                language,
                'templates.emptyDesc',
                'Prueba ajustando el buscador, cambiando de etiqueta o explorando todas las categorías.'
              )}
            </p>
          </div>
        ) : (
          <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 pb-2">
            {prompts.map((p) => {
              const isSelected = selectedPromptId === p.slug;
              const isHovered = hoveredSlug === p.slug;

              return (
                <motion.div
                  key={p.slug}
                  layout
                  onMouseEnter={() => setHoveredSlug(p.slug)}
                  onMouseLeave={() => setHoveredSlug((prev) => (prev === p.slug ? null : prev))}
                  className={`rounded-2xl glass-card border flex flex-col justify-between overflow-hidden transition-all ${
                    isSelected
                      ? 'border-blue-500 bg-blue-950/20 shadow-[0_0_24px_rgba(10,132,255,0.2)]'
                      : 'border-white/10 hover:border-white/25'
                  }`}
                >
                  {/* Visual Preview Area */}
                  <div>
                    <div
                      onClick={() => handleOpenModal(p)}
                      className="preview-card-overlay relative cursor-pointer group overflow-hidden border-b border-white/[0.07]"
                    >
                      <TemplatePreviewMedia
                        item={p}
                        isPlaying={isHovered}
                        fit="cover"
                        className="h-36 w-full"
                        onTimeUpdate={(time) => {
                          videoTimeRef.current = { slug: p.slug, time };
                        }}
                      />
                      <div className="preview-card-overlay absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-black/30 pointer-events-none" />

                      {/* Top-left Category Badge + Remotion Ready Pill */}
                      <div className="preview-card-overlay absolute top-2 left-2 flex items-center gap-1.5 flex-wrap">
                        <span
                          className={`text-[10px] font-semibold px-2 py-0.5 rounded-full backdrop-blur-md border ${
                            p.isPersonal
                              ? 'bg-emerald-500/30 text-emerald-100 border-emerald-400/40'
                              : 'bg-black/60 text-white border-white/20'
                          }`}
                        >
                          {p.category || 'general'}
                        </span>
                        {p.is_remotion_ready ? (
                          <span
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-emerald-500/35 text-emerald-100 border border-emerald-400/50 text-[9px] font-bold backdrop-blur-md"
                            title="Convertida a código Remotion y guardada para uso inmediato"
                          >
                            <Zap className="w-2.5 h-2.5" />
                            <span>Remotion</span>
                          </span>
                        ) : null}
                        {p.isExtractedScene && p.timeRange && (
                          <span
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-cyan-500/35 text-cyan-100 border border-cyan-400/50 text-[9px] font-mono font-bold backdrop-blur-md"
                            title={`Escena cortada de ${p.sourceVideo || 'video de referencia'}`}
                          >
                            {p.timeRange.start}s–{p.timeRange.end}s
                          </span>
                        )}
                        {!p.is_remotion_ready && p.is_style_optimized && (
                          <span
                            className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-violet-500/35 text-violet-100 border border-violet-400/40 text-[9px] font-semibold backdrop-blur-md"
                            title="ADN Visual optimizado; al usarla por primera vez rea-video la convertirá a Remotion"
                          >
                            <Sparkles className="w-2.5 h-2.5" />
                            <span>ADN</span>
                          </span>
                        )}
                        {isSelected && (
                          <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-500 text-white text-[10px] font-bold shadow">
                            <Check className="w-2.5 h-2.5" />
                            {t(language, 'templates.selected', 'Activa')}
                          </span>
                        )}
                      </div>

                      {/* Top-right Favorite Star Button */}
                      <button
                        type="button"
                        onClick={(e) => handleToggleFavorite(e, p)}
                        title={
                          p.isFavorite
                            ? t(language, 'templates.removeFavorite', 'Quitar de favoritos')
                            : t(language, 'templates.addFavorite', 'Guardar en favoritos')
                        }
                        className={`absolute top-2 right-2 p-1.5 rounded-full backdrop-blur-md border transition-all ${
                          p.isFavorite
                            ? 'bg-amber-500/30 border-amber-400/60 text-amber-300 shadow-[0_0_12px_rgba(245,158,11,0.4)]'
                            : 'bg-black/50 border-white/20 text-white/75 hover:text-amber-300 hover:border-amber-400/50'
                        }`}
                      >
                        <Star className={`w-3.5 h-3.5 ${p.isFavorite ? 'fill-amber-300' : ''}`} />
                      </button>

                      {/* Bottom-left Author & Bottom-right Live Demo pill */}
                      <div className="preview-card-overlay absolute bottom-2 left-2 right-2 flex items-center justify-between gap-2">
                        <span className="text-[11px] font-semibold text-white/95 truncate drop-shadow">
                          @{p.author}
                        </span>

                        {p.skillry_url && (
                          <a
                            href={p.skillry_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={(e) => e.stopPropagation()}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500/90 hover:bg-emerald-400 text-black text-[10px] font-bold shadow transition-colors shrink-0"
                            title="Abrir demo interactiva en Skillry"
                          >
                            <Play className="w-2.5 h-2.5 fill-black" />
                            <span>{t(language, 'templates.viewDemo', 'Ver Demo')}</span>
                          </a>
                        )}
                      </div>
                    </div>

                      {/* Snippet, Color Swatches & Tech Tags */}
                    <div className="p-3 space-y-2">
                      <p className="text-[11px] text-white/75 line-clamp-2 leading-relaxed min-h-[2.2rem]">
                        {p.snippet}
                      </p>

                      <div className="flex items-center justify-between gap-2 min-h-[1.25rem]">
                        {p.tech_tags && p.tech_tags.length > 0 ? (
                          <div className="flex flex-wrap gap-1">
                            {p.tech_tags.slice(0, 3).map((tag) => (
                              <span
                                key={tag}
                                className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-white/[0.04] text-white/55 border border-white/5"
                              >
                                #{tag}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span />
                        )}

                        {Array.isArray(p.palette) && p.palette.length > 0 && (
                          <div className="flex items-center -space-x-1 shrink-0" title="Paleta de colores del estilo">
                            {p.palette.slice(0, 5).map((hex, i) => (
                              <span
                                key={`${p.slug}-pal-${i}`}
                                style={{ backgroundColor: hex }}
                                className="w-3 h-3 rounded-full border border-white/30 shadow-sm"
                              />
                            ))}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Card Footer Actions */}
                  <div className="px-3 py-2 border-t border-white/[0.06] flex items-center justify-between gap-2 bg-white/[0.01]">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleOpenModal(p)}
                        className="text-[11px] text-blue-400 hover:text-blue-300 font-medium"
                      >
                        {t(language, 'templates.inspectPrompt', 'Ver Prompt')}
                      </button>

                      {p.post_url && (
                        <a
                          href={p.post_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-[11px] text-white/45 hover:text-white inline-flex items-center gap-0.5"
                          title={t(language, 'templates.originalPost', 'Post Original')}
                        >
                          <span>Post</span>
                          <ExternalLink className="w-2.5 h-2.5" />
                        </a>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleSelectPrompt(p)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-all ${
                        isSelected
                          ? 'bg-blue-500 text-white'
                          : 'bg-white/[0.06] hover:bg-blue-500/25 text-white/80 hover:text-white border border-white/10'
                      }`}
                    >
                      {isSelected
                        ? t(language, 'templates.selected', 'Activa')
                        : t(language, 'templates.useTemplate', 'Usar Plantilla')}
                    </button>
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>

      {/* Fixed Pagination Bar & Optional Stage 4 Continue */}
      <div className="shrink-0 px-3.5 py-2.5 rounded-2xl glass-panel flex flex-wrap items-center justify-between gap-3">
        <div className="text-[11px] text-white/60 flex items-center gap-2">
          <span>
            {t(language, 'templates.showing', 'Mostrando')}{' '}
            <strong className="text-white">
              {startIndex}–{endIndex}
            </strong>{' '}
            {t(language, 'templates.of', 'de')} <strong className="text-white">{total}</strong>{' '}
            {t(language, 'templates.templatesCount', 'plantillas')}
          </span>
          <span className="text-white/25">•</span>
          <span>
            {t(language, 'templates.page', 'Página')} <strong className="text-white">{page}</strong>{' '}
            {t(language, 'templates.of', 'de')} <strong className="text-white">{totalPages}</strong>
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage(1)}
            title="Primera página"
            className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-white/70 disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronsLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            title="Página anterior"
            className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-white/70 disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>

          {getPageNumbers().map((num, idx) =>
            typeof num === 'string' ? (
              <span key={`${num}-${idx}`} className="px-1.5 text-xs text-white/35">
                …
              </span>
            ) : (
              <button
                key={num}
                type="button"
                onClick={() => setPage(num)}
                className={`min-w-[28px] h-7 px-2 rounded-lg text-xs font-mono font-semibold transition-all border ${
                  num === page
                    ? 'bg-blue-500 border-blue-400 text-white shadow-[0_0_12px_rgba(10,132,255,0.4)]'
                    : 'bg-white/[0.04] border-white/10 text-white/65 hover:text-white hover:bg-white/[0.09]'
                }`}
              >
                {num}
              </button>
            )
          )}

          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            title="Página siguiente"
            className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-white/70 disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            disabled={page >= totalPages}
            onClick={() => setPage(totalPages)}
            title="Última página"
            className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.09] border border-white/10 text-white/70 disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronsRight className="w-3.5 h-3.5" />
          </button>

          {/* Direct page jump */}
          <form onSubmit={handleJumpPage} className="hidden sm:flex items-center gap-1 ml-1">
            <input
              type="number"
              min={1}
              max={totalPages}
              value={jumpPageInput}
              onChange={(e) => setJumpPageInput(e.target.value)}
              placeholder={t(language, 'templates.goToPage', 'Ir a pág.')}
              className="w-20 px-2 py-1 rounded-lg bg-white/[0.04] border border-white/10 text-[11px] text-white placeholder-white/35 focus:outline-none focus:border-blue-500"
            />
          </form>

          {embeddedInStage4 && onNextStage && (
            <button
              type="button"
              onClick={onNextStage}
              className="ml-2 px-3.5 py-1.5 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5"
            >
              <span>Avanzar a Assets & SFX</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Full Prompt & Uncropped 9:16-safe Preview Modal */}
      <AnimatePresence>
        {activePromptModal && (
          <div
            onClick={() => setActivePromptModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl h-[84vh] max-h-[780px] rounded-3xl glass-panel p-5 sm:p-6 relative border border-white/10 shadow-2xl flex flex-col"
            >
              <button
                type="button"
                onClick={() => setActivePromptModal(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white z-10"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-5">
                {/* Left Column: 100% dedicated to full-height aspect-preserved preview (9:16, 1:1, 16:9) */}
                <div className="md:col-span-5 h-full min-h-[240px] flex items-center justify-center rounded-2xl overflow-hidden border border-white/10 bg-black/80 p-2">
                  <TemplatePreviewMedia
                    item={activePromptModal}
                    isPlaying={true}
                    fit="contain"
                    initialTime={modalInitialTime}
                    className="w-full h-full max-h-full"
                  />
                </div>

                {/* Right Column: Compact 1-line Header + Palette + 4 Tabs + Large Content + 3-Button Footer */}
                <div className="md:col-span-7 h-full min-h-0 flex flex-col gap-2.5">
                  {/* Line 1: Category + (Name & right-aligned Author) on left; Star + Demo + Post Icon on right */}
                  <div className="shrink-0 pr-10 flex items-start justify-between gap-3">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30 shrink-0 mt-0.5">
                        {activePromptModal.category}
                      </span>

                      <div className="inline-flex flex-col min-w-0">
                        <span className="text-sm sm:text-base font-bold text-white leading-tight truncate">
                          {activePromptModal.slug}
                        </span>
                        <div className="self-end text-right text-[10px] leading-none mt-0.5">
                          {activePromptModal.author_url ? (
                            <a
                              href={activePromptModal.author_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-cyan-300/90 hover:text-cyan-200 hover:underline"
                            >
                              by @{activePromptModal.author}
                            </a>
                          ) : (
                            <span className="text-white/50">by @{activePromptModal.author}</span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={(e) => handleToggleFavorite(e, activePromptModal)}
                        title={
                          activePromptModal.isFavorite
                            ? t(language, 'templates.removeFavorite', 'Quitar de favoritos')
                            : t(language, 'templates.addFavorite', 'Guardar en favoritos')
                        }
                        className={`p-2 rounded-xl border transition-all inline-flex items-center justify-center ${
                          activePromptModal.isFavorite
                            ? 'bg-amber-500/20 border-amber-400/50 text-amber-300'
                            : 'bg-white/[0.04] border-white/10 text-white/75 hover:text-amber-300 hover:border-amber-400/50'
                        }`}
                      >
                        <Star
                          className={`w-3.5 h-3.5 ${
                            activePromptModal.isFavorite ? 'fill-amber-300 text-amber-300' : ''
                          }`}
                        />
                      </button>

                      {activePromptModal.skillry_url && (
                        <a
                          href={activePromptModal.skillry_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-2.5 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-200 text-xs font-semibold inline-flex items-center gap-1.5"
                          title="Abrir demo interactiva"
                        >
                          <Play className="w-3.5 h-3.5" />
                          <span>Demo</span>
                        </a>
                      )}

                      {activePromptModal.post_url && (
                        <a
                          href={activePromptModal.post_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={t(language, 'templates.originalPost', 'Post Original')}
                          className="p-2 rounded-xl glass-button-secondary inline-flex items-center justify-center text-white/80 hover:text-white"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Line 2: Color Palette Bar */}
                  {Array.isArray(activePromptModal.palette) && activePromptModal.palette.length > 0 && (
                    <div className="shrink-0 px-3 py-2 rounded-xl bg-black/40 border border-white/10 flex flex-wrap items-center gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-white/45 mr-1">
                        Paleta HEX
                      </span>
                      {activePromptModal.palette.map((hex, i) => (
                        <button
                          key={`${activePromptModal.slug}-modal-hex-${i}`}
                          type="button"
                          onClick={() => {
                            navigator.clipboard.writeText(hex);
                            toast.success(`Color ${hex} copiado`);
                          }}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-[10px] font-mono text-white/85 transition-colors"
                          title={`Copiar ${hex}`}
                        >
                          <span
                            style={{ backgroundColor: hex }}
                            className="w-2.5 h-2.5 rounded-full border border-white/30"
                          />
                          <span>{hex}</span>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Line 3: 5 Tabs directly above the text box (Context/Situation first) */}
                  <div className="shrink-0 flex flex-wrap items-center gap-1.5">
                    {[
                      { id: 'context', label: 'Contexto / Situación', icon: Sparkles },
                      { id: 'style', label: 'ADN de Estilo' },
                      { id: 'typography', label: 'Tipografía' },
                      { id: 'motion', label: 'Movimiento' },
                      { id: 'original', label: 'Prompt Original' }
                    ].map((tab) => {
                      const TabIcon = tab.icon;
                      const isTabActive = modalTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setModalTab(tab.id)}
                          className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border transition-all inline-flex items-center gap-1.5 ${
                            isTabActive
                              ? tab.id === 'original'
                                ? 'bg-white/15 border-white/30 text-white'
                                : 'bg-blue-600/25 border-blue-500/50 text-white'
                              : 'bg-white/[0.03] border-white/10 text-white/60 hover:text-white'
                          }`}
                        >
                          {TabIcon && <TabIcon className="w-3 h-3 text-violet-300" />}
                          <span>{tab.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Line 4: Large Text Panel for Active Tab */}
                  <div className="flex-1 min-h-0 flex flex-col gap-2">
                    {!activePromptModal.is_style_optimized &&
                      !activePromptModal.isPersonal &&
                      modalTab !== 'original' && (
                        <div className="shrink-0 px-3 py-2 rounded-xl bg-amber-500/10 border border-amber-500/25 text-[11px] text-amber-200">
                          Esta plantilla aún no tiene ADN Visual extraído. Usa el botón inferior para analizarla y eliminar referencias a otros nichos.
                        </div>
                      )}

                    {modalTab === 'context' && project && (
                      <div className="shrink-0 px-3 py-2 rounded-xl bg-blue-500/10 border border-blue-500/25 text-[11px] text-blue-100 space-y-0.5">
                        <div className="font-bold text-blue-300 flex items-center justify-between gap-2">
                          <span>🔗 Interconexión Activa (Empresa + Mensaje + Guion)</span>
                          <span className="font-mono text-[10px] text-blue-200/80">
                            {(project.script?.scenes || []).length} escenas listas
                          </span>
                        </div>
                        <div className="text-white/80 truncate">
                          <strong>Producto:</strong> {project.brandStrategy?.productName || project.name}
                          {' • '}
                          <strong>Por Qué / Mensaje:</strong>{' '}
                          {project.brandStrategy?.brandMessage?.coreMessage ||
                            project.brandStrategy?.brandMessage?.why ||
                            'Pendiente en Etapa 1 (Mensaje & Por Qué)'}
                        </div>
                      </div>
                    )}

                    {modalTab === 'original' && (
                      <div className="shrink-0 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-[11px] text-white/65">
                        Archivo histórico inmodificable (peso <strong>0%</strong>). No se inyecta al generar tu video para evitar contaminar tu nicho.
                      </div>
                    )}

                    {showImportPanel ? (
                      <div className="flex-1 min-h-0 flex flex-col gap-2.5 p-3.5 rounded-2xl bg-black/60 border border-emerald-500/35 overflow-hidden">
                        <div className="shrink-0 flex items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                              <Puzzle className="w-3.5 h-3.5" />
                              <span>Seleccionar elementos para importar a Remotion</span>
                            </div>
                            <p className="text-[11px] text-white/60">
                              Elige qué bloques y animaciones de esta escena deseas añadir como plantillas reutilizables.
                            </p>
                          </div>
                          {detectedModalData?.candidates?.some((c) => !c.alreadyImported) && (
                            <button
                              type="button"
                              onClick={() => {
                                const importable = (detectedModalData?.candidates || []).filter(
                                  (c) => !c.alreadyImported
                                );
                                const allChecked = importable.every((c) => selectedImportIds[c.id]);
                                const next = {};
                                if (!allChecked) {
                                  importable.forEach((c) => {
                                    next[c.id] = true;
                                  });
                                }
                                setSelectedImportIds(next);
                              }}
                              className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/15 text-[10px] font-semibold text-white/80 transition-colors"
                            >
                              {(detectedModalData?.candidates || [])
                                .filter((c) => !c.alreadyImported)
                                .every((c) => selectedImportIds[c.id])
                                ? 'Desmarcar todos'
                                : 'Marcar todos'}
                            </button>
                          )}
                        </div>

                        <div className="flex-1 min-h-0 overflow-y-auto space-y-2 pr-1">
                          {isDetectingElements ? (
                            <div className="py-10 text-center text-xs text-white/60">
                              Analizando bloques visuales y animaciones de la escena...
                            </div>
                          ) : (detectedModalData?.candidates || []).length === 0 ? (
                            <div className="py-10 text-center text-xs text-white/50">
                              No se detectaron bloques nuevos para extraer en esta escena.
                            </div>
                          ) : (
                            (detectedModalData?.candidates || []).map((cand) => {
                              const isImported = Boolean(cand.alreadyImported);
                              const isChecked = isImported || Boolean(selectedImportIds[cand.id]);
                              return (
                                <label
                                  key={cand.id}
                                  className={`flex items-start gap-2.5 p-2.5 rounded-xl border transition-colors ${
                                    isImported
                                      ? 'bg-emerald-500/[0.06] border-emerald-500/25 cursor-default'
                                      : isChecked
                                      ? 'bg-blue-500/10 border-blue-400/40 cursor-pointer'
                                      : 'bg-white/[0.03] border-white/10 hover:border-white/25 cursor-pointer'
                                  }`}
                                >
                                  <input
                                    type="checkbox"
                                    checked={isChecked}
                                    disabled={isImported}
                                    onChange={() => handleToggleImportCandidate(cand)}
                                    className="mt-0.5 rounded border-white/30 bg-black/50 text-emerald-400 focus:ring-emerald-500/40"
                                  />
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                      <span className="text-xs font-bold text-white truncate">
                                        {cand.name}
                                      </span>
                                      <div className="shrink-0 flex items-center gap-1.5">
                                        {cand.replaceableWithProduct && (
                                          <span className="px-2 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/35 text-[10px] font-semibold text-amber-200">
                                            Producto intercambiable
                                          </span>
                                        )}
                                        {isImported ? (
                                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/20 border border-emerald-400/30 text-[10px] font-semibold text-emerald-300">
                                            Ya en Remotion
                                          </span>
                                        ) : (
                                          <span className="px-2 py-0.5 rounded-full bg-white/10 text-[10px] font-mono text-white/65">
                                            {cand.baseElementId}
                                          </span>
                                        )}
                                      </div>
                                    </div>
                                    <p className="text-[11px] text-white/65 mt-0.5 leading-snug">
                                      {cand.description}
                                    </p>
                                  </div>
                                </label>
                              );
                            })
                          )}
                        </div>

                        <div className="shrink-0 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setShowImportPanel(false);
                              setActivePromptModal(null);
                              setLibraryMode('elements');
                            }}
                            className="px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/15 text-[11px] font-semibold text-white/85 inline-flex items-center gap-1.5 transition-colors"
                          >
                            <Puzzle className="w-3.5 h-3.5 text-emerald-300" />
                            <span>Ver en Elementos Remotion</span>
                          </button>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => setShowImportPanel(false)}
                              className="px-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 text-[11px] font-semibold text-white/70"
                            >
                              Volver al texto
                            </button>
                            {(() => {
                              const selectedCount = (detectedModalData?.candidates || []).filter(
                                (c) => !c.alreadyImported && selectedImportIds[c.id]
                              ).length;
                              return (
                                <button
                                  type="button"
                                  disabled={selectedCount === 0 || isImportingElements}
                                  onClick={handleConfirmImportElements}
                                  className="px-3.5 py-1.5 rounded-xl bg-emerald-500/25 hover:bg-emerald-500/35 border border-emerald-400/50 text-emerald-100 text-[11px] font-bold inline-flex items-center gap-1.5 disabled:opacity-40 transition-colors"
                                >
                                  <Plus className="w-3.5 h-3.5" />
                                  <span>
                                    {isImportingElements
                                      ? 'Importando...'
                                      : selectedCount > 0
                                      ? `Importar ${selectedCount} elegido(s) a Remotion`
                                      : 'Todo ya importado'}
                                  </span>
                                </button>
                              );
                            })()}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex-1 min-h-0 overflow-y-auto p-4 rounded-2xl bg-black/50 border border-white/10 font-mono text-xs text-white/85 leading-relaxed whitespace-pre-wrap select-all">
                        {modalTab === 'context'
                          ? activePromptModal.context_situation ||
                            'Sin análisis de Contexto / Situación aún. Pulsa "Analizar Contexto / Situación" abajo para extraerlo.'
                          : modalTab === 'style'
                          ? activePromptModal.style_prompt || activePromptModal.prompt
                          : modalTab === 'typography'
                          ? activePromptModal.typography ||
                            'Sin análisis tipográfico aún. Pulsa "Re-analizar Tipografía" abajo para extraerlo.'
                          : modalTab === 'motion'
                          ? activePromptModal.motion_style ||
                            'Sin análisis de movimiento aún. Pulsa "Re-analizar Movimiento" abajo para extraerlo.'
                          : activePromptModal.original_prompt || activePromptModal.prompt}
                      </div>
                    )}
                  </div>

                  {/* Line 5: Bottom Primary Actions (Copy | Extract Elements | Re-analyze | Use Template) */}
                  <div className="shrink-0 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const textToCopy =
                          modalTab === 'context'
                            ? activePromptModal.context_situation || ''
                            : modalTab === 'style'
                            ? activePromptModal.style_prompt || activePromptModal.prompt
                            : modalTab === 'typography'
                            ? activePromptModal.typography || ''
                            : modalTab === 'motion'
                            ? activePromptModal.motion_style || ''
                            : activePromptModal.original_prompt || activePromptModal.prompt;
                        navigator.clipboard.writeText(textToCopy);
                        toast.success('Texto copiado al portapapeles');
                      }}
                      className="px-4 py-2 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copiar Prompt
                    </button>

                    <button
                      type="button"
                      disabled={isDetectingElements}
                      onClick={() => handleOpenImportElementsPanel(activePromptModal)}
                      className={`px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                        showImportPanel
                          ? 'bg-emerald-500/25 border-emerald-400/50 text-emerald-100'
                          : 'bg-emerald-500/15 hover:bg-emerald-500/25 border-emerald-400/35 text-emerald-200'
                      }`}
                    >
                      <Puzzle className="w-3.5 h-3.5" />
                      <span>
                        {isDetectingElements
                          ? 'Detectando...'
                          : showImportPanel
                          ? 'Ocultar Selector Remotion'
                          : 'Importar a Elementos Remotion'}
                      </span>
                    </button>

                    {modalTab !== 'original' && !activePromptModal.isPersonal && (
                      <button
                        type="button"
                        disabled={optimizingSlug === activePromptModal.slug}
                        onClick={() => handleOptimizeStyle(activePromptModal, true, modalTab)}
                        className="px-3.5 py-2 rounded-xl bg-violet-500/20 hover:bg-violet-500/30 border border-violet-400/40 text-violet-200 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                      >
                        <Sparkles className="w-3.5 h-3.5" />
                        <span>
                          {optimizingSlug === activePromptModal.slug
                            ? 'Analizando...'
                            : `${
                                activePromptModal.is_style_optimized ? 'Re-analizar' : 'Analizar'
                              } ${
                                modalTab === 'context'
                                  ? 'Contexto / Situación'
                                  : modalTab === 'style'
                                  ? 'ADN de Estilo'
                                  : modalTab === 'typography'
                                  ? 'Tipografía'
                                  : 'Movimiento'
                              }`}
                        </span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        handleSelectPrompt(activePromptModal);
                        setActivePromptModal(null);
                      }}
                      className="px-5 py-2 rounded-xl glass-button-primary text-xs font-bold"
                    >
                      {t(language, 'templates.useTemplate', 'Usar Plantilla')}
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Create Personal Prompt Modal */}
      <AnimatePresence>
        {isCreatingPersonal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              className="w-full max-w-xl rounded-3xl glass-panel p-6 sm:p-8 relative border border-white/10 shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setIsCreatingPersonal(false)}
                className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>

              <h3 className="text-lg font-bold text-white mb-1">Guardar Nueva Plantilla Personal</h3>
              <p className="text-xs text-white/50 mb-4">
                Se guardará como archivo Markdown en{' '}
                <code className="text-blue-400">Referencias/Prompts/Personales/</code>
              </p>

              <form onSubmit={handleSavePersonalPrompt} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1">
                    Nombre del Estilo
                  </label>
                  <input
                    type="text"
                    value={personalName}
                    onChange={(e) => setPersonalName(e.target.value)}
                    placeholder="Ej. Minimalista_Liquid_Glass"
                    className="w-full px-4 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-white/70 mb-1">
                    Instrucciones y Prompt de Estilo
                  </label>
                  <textarea
                    rows={8}
                    value={personalContent}
                    onChange={(e) => setPersonalContent(e.target.value)}
                    placeholder="<direction> Describir el estilo visual, paleta cromática, ritmo de animación y restricciones..."
                    className="w-full px-4 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-blue-500 resize-none"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setIsCreatingPersonal(false)}
                    className="px-4 py-2 rounded-xl glass-button-secondary text-xs font-semibold"
                  >
                    Cancelar
                  </button>
                  <button type="submit" className="px-5 py-2 rounded-xl glass-button-primary text-xs font-bold">
                    Guardar Plantilla
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Apply Scene Template Scope Modal (All scenes vs Specific scene, with rea-video conversion) */}
      <AnimatePresence>
        {applyScopeModal && (
          <div
            onClick={() => !isApplyingScene && setApplyScopeModal(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-3xl glass-panel p-6 sm:p-7 relative border border-white/15 shadow-2xl space-y-5"
            >
              <button
                type="button"
                disabled={isApplyingScene}
                onClick={() => setApplyScopeModal(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-300 text-[10px] font-bold mb-2">
                  {applyScopeModal.is_remotion_ready ? (
                    <>
                      <Zap className="w-3 h-3 text-emerald-300" />
                      <span>Plantilla Lista en Remotion</span>
                    </>
                  ) : (
                    <>
                      <Sparkles className="w-3 h-3 text-amber-300" />
                      <span>Primera vez: rea-video la convertirá a Remotion</span>
                    </>
                  )}
                </div>
                <h3 className="text-lg font-bold text-white">
                  Aplicar "{applyScopeModal.slug}"
                </h3>
                <p className="text-xs text-white/55 mt-1">
                  {applyScopeModal.is_remotion_ready
                    ? 'Ya está convertida a código Remotion. Elige si aplicarla a todo el video o a una escena puntual.'
                    : 'Al confirmar, rea-video analizará la plantilla, generará su código Remotion reutilizable y la guardará para próximos videos.'}
                </p>
              </div>

              <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                <button
                  type="button"
                  disabled={isApplyingScene}
                  onClick={() => handleConfirmApplySceneTemplate('all')}
                  className="w-full p-3.5 rounded-2xl bg-blue-600/20 hover:bg-blue-600/35 border border-blue-500/45 text-left flex items-center justify-between transition-all disabled:opacity-50"
                >
                  <div>
                    <div className="text-xs font-bold text-white">Todas las escenas del video</div>
                    <div className="text-[11px] text-white/60">Unifica el estilo y elementos en las {storyboardScenes.length} escenas</div>
                  </div>
                  {isApplyingScene ? <RefreshCw className="w-4 h-4 animate-spin text-blue-300" /> : <ArrowRight className="w-4 h-4 text-blue-300" />}
                </button>

                {storyboardScenes.map((sc, idx) => (
                  <button
                    key={sc.id}
                    type="button"
                    disabled={isApplyingScene}
                    onClick={() => handleConfirmApplySceneTemplate(sc.id)}
                    className="w-full p-3 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-left flex items-center justify-between transition-all disabled:opacity-50"
                  >
                    <div className="min-w-0 pr-2">
                      <div className="text-xs font-semibold text-white truncate">
                        Solo Escena {idx + 1}: {sc.label}
                      </div>
                      <div className="text-[10px] text-white/45 truncate">{sc.text}</div>
                    </div>
                    <span className="text-[11px] font-bold text-cyan-300 shrink-0">Aplicar →</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Interactive Remotion Element Demo & Live Props Playground Modal */}
      <AnimatePresence>
        {activeElementDemo && (
          <div
            onClick={() => setActiveElementDemo(null)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl h-[84vh] max-h-[780px] rounded-3xl glass-panel p-5 sm:p-6 relative border border-white/15 shadow-2xl flex flex-col"
            >
              <button
                type="button"
                onClick={() => setActiveElementDemo(null)}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white z-10"
              >
                <X className="w-4 h-4" />
              </button>

              <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-12 gap-5">
                {/* Left: Interactive 9:16 Remotion Player */}
                <div className="md:col-span-5 h-full min-h-[260px] flex items-center justify-center rounded-2xl overflow-hidden border border-white/10 bg-black/85 p-3">
                  <div className="h-full max-w-full aspect-[9/16] rounded-2xl overflow-hidden border border-white/15 shadow-2xl">
                    <Player
                      component={ViralComposition}
                      inputProps={{
                        scenes: [buildElementDemoScene(activeElementDemo, demoElementProps, true)],
                        sfxBaseUrl: '/api/sfx/audio'
                      }}
                      durationInFrames={ELEMENT_DEMO_FRAMES}
                      fps={30}
                      compositionWidth={1080}
                      compositionHeight={1920}
                      autoPlay
                      loop
                      controls
                      style={{ width: '100%', height: '100%' }}
                    />
                  </div>
                </div>

                {/* Right: Live Prop Lab & Insert to Scene */}
                <div className="md:col-span-7 h-full min-h-0 flex flex-col gap-3">
                  <div className="shrink-0 pr-10">
                    <div className="flex items-center gap-2 mb-1.5 flex-wrap">
                      <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-violet-500/20 text-violet-200 border border-violet-500/35">
                        {activeElementDemo.pack}
                      </span>
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-200 border border-emerald-500/35">
                        1080×1920 • 30fps
                      </span>
                      {activeElementDemo.defaultSfx && (
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-200 border border-cyan-500/30">
                          <Volume2 className="w-3 h-3" /> {activeElementDemo.defaultSfx}
                        </span>
                      )}
                    </div>
                    <h3 className="text-lg font-bold text-white">{activeElementDemo.name}</h3>
                    <p className="text-xs text-white/65 mt-0.5">{activeElementDemo.description}</p>
                  </div>

                  <div className="flex-1 min-h-0 overflow-y-auto p-4 rounded-2xl bg-black/45 border border-white/10 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-violet-300">
                        Laboratorio Interactivo en Vivo
                      </span>
                      <button
                        type="button"
                        onClick={() => setDemoElementProps({ ...(activeElementDemo.defaultProps || {}) })}
                        className="text-[11px] text-white/50 hover:text-white flex items-center gap-1"
                      >
                        <RefreshCw className="w-3 h-3" /> Restablecer defaults
                      </button>
                    </div>

                    {(activeElementDemo.propSchema || []).map((field) => {
                      const val = demoElementProps[field.key] ?? '';
                      return (
                        <div key={field.key} className="space-y-1">
                          <label className="block text-[11px] font-semibold text-white/75">
                            {field.label}
                          </label>
                          {field.type === 'textarea' ? (
                            <textarea
                              rows={3}
                              value={val}
                              onChange={(e) =>
                                setDemoElementProps((prev) => ({ ...prev, [field.key]: e.target.value }))
                              }
                              className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white focus:outline-none focus:border-violet-500"
                            />
                          ) : field.type === 'select' ? (
                            <select
                              value={val}
                              onChange={(e) =>
                                setDemoElementProps((prev) => ({ ...prev, [field.key]: e.target.value }))
                              }
                              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/10 text-xs text-white focus:outline-none focus:border-violet-500"
                            >
                              {(field.options || []).map((opt) => (
                                <option key={opt} value={opt}>
                                  {opt}
                                </option>
                              ))}
                            </select>
                          ) : field.type === 'number' ? (
                            <input
                              type="number"
                              min={field.min}
                              max={field.max}
                              value={val}
                              onChange={(e) =>
                                setDemoElementProps((prev) => ({ ...prev, [field.key]: Number(e.target.value) }))
                              }
                              className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white focus:outline-none focus:border-violet-500"
                            />
                          ) : field.type === 'color' ? (
                            <div className="flex items-center gap-2">
                              <input
                                type="color"
                                value={val || '#FBBF24'}
                                onChange={(e) =>
                                  setDemoElementProps((prev) => ({ ...prev, [field.key]: e.target.value }))
                                }
                                className="w-9 h-9 rounded-lg bg-transparent border border-white/15 cursor-pointer"
                              />
                              <input
                                type="text"
                                value={val}
                                onChange={(e) =>
                                  setDemoElementProps((prev) => ({ ...prev, [field.key]: e.target.value }))
                                }
                                className="flex-1 px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-violet-500"
                              />
                            </div>
                          ) : field.type === 'image' ? (
                            <div className="space-y-1.5">
                              {(() => {
                                const uploaded = (project?.assetsInventory?.uploadedAssets || []).filter((a) =>
                                  a.mimetype?.startsWith('image/')
                                );
                                const inherited = (project?.assetsInventory?.inheritedAssets || []).filter((a) =>
                                  a.mimetype?.startsWith('image/')
                                );
                                const projectImgs = [...uploaded, ...inherited];
                                if (projectImgs.length === 0) return null;
                                return (
                                  <select
                                    value={val}
                                    onChange={(e) =>
                                      setDemoElementProps((prev) => ({ ...prev, [field.key]: e.target.value }))
                                    }
                                    className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-violet-500/35 text-xs text-white focus:outline-none focus:border-violet-400"
                                  >
                                    <option value="">Usar boceto vectorial por defecto...</option>
                                    {projectImgs.map((img) => (
                                      <option key={img.id || img.url} value={img.url}>
                                        Foto producto: {img.name}
                                      </option>
                                    ))}
                                  </select>
                                );
                              })()}
                              <input
                                type="text"
                                value={val}
                                onChange={(e) =>
                                  setDemoElementProps((prev) => ({ ...prev, [field.key]: e.target.value }))
                                }
                                placeholder="/media/... o URL de foto de botella/producto"
                                className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white focus:outline-none focus:border-violet-500"
                              />
                            </div>
                          ) : (
                            <input
                              type="text"
                              value={val}
                              onChange={(e) =>
                                setDemoElementProps((prev) => ({ ...prev, [field.key]: e.target.value }))
                              }
                              className="w-full px-3 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white focus:outline-none focus:border-violet-500"
                            />
                          )}
                        </div>
                      );
                    })}
                  </div>

                  <div className="shrink-0 pt-2 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                    {storyboardScenes.length > 0 ? (
                      <select
                        value={targetSceneForElement}
                        onChange={(e) => setTargetSceneForElement(e.target.value)}
                        className="px-3 py-2 rounded-xl bg-black/50 border border-white/15 text-xs text-white focus:outline-none"
                      >
                        <option value="all" className="bg-zinc-950">Agregar a: Todas las escenas</option>
                        {storyboardScenes.map((sc, i) => (
                          <option key={sc.id} value={sc.id} className="bg-zinc-950">
                            Agregar a: Escena {i + 1} ({sc.label})
                          </option>
                        ))}
                      </select>
                    ) : (
                      <span className="text-[11px] text-white/45">
                        Abre un video para insertarlo en sus escenas
                      </span>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        handleAddElementToScene(activeElementDemo, demoElementProps);
                        setActiveElementDemo(null);
                      }}
                      className="px-4 py-2 rounded-xl bg-violet-600 hover:bg-violet-500 text-white text-xs font-bold flex items-center gap-1.5 shadow"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Agregar a escena con estos ajustes</span>
                    </button>
                  </div>
                </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
