import React, { useState, useEffect, useMemo } from 'react';
import { Player } from '@remotion/player';
import {
  UserRound,
  Sparkles,
  Plus,
  Trash2,
  Upload,
  Copy,
  Check,
  Image as ImageIcon,
  Video,
  Wand2,
  Layers,
  Shield,
  AlertTriangle,
  CheckCircle2,
  Send,
  Settings,
  Mic,
  Package,
  Sliders,
  Eye,
  EyeOff,
  Film,
  ArrowRight,
  Columns2
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';
import { ViralComposition } from '../remotion/ViralComposition';
import { resolveAspectRatioInfo } from '../remotion/safeZones';

const SCENE_TYPE_OPTIONS = ['Hook', 'B-Roll Cotidiano', 'Demostración de Producto', 'Lifestyle', 'CTA'];

const SCENE_MODE_OPTIONS = [
  { id: 'avatar-full', label: 'Solo Avatar', short: 'Avatar' },
  { id: 'motion-full', label: 'Solo Motion', short: 'Motion' },
  { id: 'split-screen', label: 'Split-Screen', short: 'Split' },
  { id: 'green-screen', label: 'Pantalla Verde', short: 'Chroma' },
  { id: 'avatar-center-surround', label: 'Avatar Centrado + Apoyos', short: 'Centrado' },
  { id: 'pip', label: 'Motion + PiP Avatar', short: 'PiP' }
];

const MASTER_MODE_OPTIONS = [
  {
    id: 'avatar-only',
    title: '100% Avatar (UGC)',
    desc: 'Video completo con avatar. Sin motion graphics forzados.'
  },
  {
    id: 'motion-only',
    title: '100% Motion Graphics',
    desc: 'Plantillas y elementos Remotion puros.'
  },
  {
    id: 'hybrid',
    title: 'Híbrido (Avatar + Motion)',
    desc: 'Combina Solo Avatar, Split, Green Screen, Centrado+Apoyos y PiP.'
  }
];

function aspectCssClass(aspectRatio) {
  if (aspectRatio === '4:5') return 'aspect-[4/5]';
  if (aspectRatio === '1:1') return 'aspect-square';
  if (aspectRatio === '16:9') return 'aspect-video';
  return 'aspect-[9/16]';
}

export default function AvatarStudioView({
  project,
  onUpdateProject,
  onProjectSynced,
  onOpenStage,
  onOpenSettings,
  studioSettings
}) {
  const [activeTab, setActiveTab] = useState('profiles'); // 'profiles' | 'media' | 'prompts' | 'composer'
  const [studioData, setStudioData] = useState(null);
  const [voices, setVoices] = useState([]);
  const [elementsCatalog, setElementsCatalog] = useState([]);
  const [sceneTemplatesMap, setSceneTemplatesMap] = useState({});
  const [settingsStatus, setSettingsStatus] = useState({ imageGenConfigured: false, videoGenConfigured: false });

  // Tab 1: Profiles & Variants
  const [selectedAvatarId, setSelectedAvatarId] = useState('');
  const [avatarDraft, setAvatarDraft] = useState(null);
  const [selectedVariantIdx, setSelectedVariantIdx] = useState(0);
  const [isSavingAvatar, setIsSavingAvatar] = useState(false);
  const [isGeneratingAvatarImg, setIsGeneratingAvatarImg] = useState(false);

  // Tab 2: Media Bank Filters & Upload Metadata
  const [mediaFilterAvatar, setMediaFilterAvatar] = useState('all');
  const [mediaFilterSceneType, setMediaFilterSceneType] = useState('all');
  const [mediaFilterShotType, setMediaFilterShotType] = useState('all');
  const [uploadMeta, setUploadMeta] = useState({
    avatarId: '',
    variantId: '',
    sceneType: 'B-Roll Cotidiano',
    shotType: 'b-roll',
    aspectRatio: '9:16',
    isCutoutReady: false
  });
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  // Tab 3: Prompt Generator & Script Sync
  const [promptConfig, setPromptConfig] = useState({
    avatarId: '',
    variantId: '',
    productId: '',
    aspectRatio: '9:16',
    sceneMode: 'avatar-full',
    shotType: 'talking-head',
    cameraStyle: '',
    action: '',
    location: '',
    lighting: '',
    realismLock: ''
  });
  const [manualPromptResult, setManualPromptResult] = useState('');
  const [scriptPrompts, setScriptPrompts] = useState([]);
  const [isGeneratingPrompts, setIsGeneratingPrompts] = useState(false);
  const [generatingSceneId, setGeneratingSceneId] = useState('');

  // Tab 4: Hybrid / Multi-Mode Composer
  const [productionMode, setProductionMode] = useState(project?.productionMode || 'hybrid');
  const [aspectRatio, setAspectRatio] = useState(project?.aspectRatio || '9:16');
  const [showSafeZoneGuide, setShowSafeZoneGuide] = useState(
    studioSettings?.showSocialSafeZoneGuide !== false
  );
  const [composerScenes, setComposerScenes] = useState([]);
  const [selectedSceneIdx, setSelectedSceneIdx] = useState(0);
  const [isApplyingStoryboard, setIsApplyingStoryboard] = useState(false);
  const [copiedId, setCopiedId] = useState('');

  const avatars = project?.brandCore?.avatars || [];
  const avatarMedia = project?.brandCore?.avatarMedia || [];
  const products = project?.catalog?.products || [];
  const services = project?.catalog?.services || [];
  const activeVideo = project?.activeVideo || null;

  useEffect(() => {
    if (!project?.id) return;
    loadInitialContext();
  }, [project?.id, project?.activeVideo?.id]);

  const loadInitialContext = async () => {
    try {
      const [avRes, vRes, elRes, stRes, setRes] = await Promise.all([
        api.getAvatars(project.id).catch(() => null),
        api.getVoices().catch(() => ({ voices: [] })),
        api.getRemotionElements().catch(() => ({ elements: [] })),
        api.getRemotionSceneTemplates().catch(() => ({ sceneTemplates: {} })),
        api.getSettingsStatus().catch(() => ({}))
      ]);
      if (avRes) setStudioData(avRes);
      setVoices(vRes?.voices || []);
      setElementsCatalog(elRes?.elements || []);
      setSceneTemplatesMap(stRes?.sceneTemplates || {});
      setSettingsStatus({
        imageGenConfigured: Boolean(setRes?.imageGenConfigured),
        videoGenConfigured: Boolean(setRes?.videoGenConfigured)
      });
    } catch (err) {
      console.warn('Error loading Avatar Studio context:', err);
    }
  };

  // Sync selected avatar draft when avatars change
  useEffect(() => {
    if (avatars.length === 0) {
      setAvatarDraft(null);
      setSelectedAvatarId('');
      return;
    }
    const target = avatars.find((a) => a.id === selectedAvatarId) || avatars[0];
    setSelectedAvatarId(target.id);
    setAvatarDraft(JSON.parse(JSON.stringify(target)));
    setSelectedVariantIdx(0);
    setUploadMeta((prev) => ({
      ...prev,
      avatarId: prev.avatarId || target.id,
      variantId: prev.variantId || target.variants?.[0]?.id || '',
      aspectRatio: project?.aspectRatio || prev.aspectRatio || '9:16'
    }));
    setPromptConfig((prev) => ({
      ...prev,
      avatarId: prev.avatarId || target.id,
      variantId: prev.variantId || target.variants?.[0]?.id || '',
      productId: prev.productId || products[0]?.id || '',
      aspectRatio: project?.aspectRatio || prev.aspectRatio || '9:16'
    }));
  }, [project?.id, avatars.length]);

  // Sync composer scenes from active project composition
  useEffect(() => {
    const sb = project?.composition?.storyboardScenes || [];
    setComposerScenes(JSON.parse(JSON.stringify(sb)));
    setProductionMode(project?.productionMode || 'hybrid');
    setAspectRatio(project?.aspectRatio || '9:16');
  }, [project?.activeVideo?.id, project?.composition?.storyboardScenes?.length]);

  const readiness = studioData?.readiness || {
    hasAvatar: avatars.length > 0,
    hasScript: Boolean(activeVideo?.script?.scenes?.length),
    hasAudio: Boolean(activeVideo?.script?.audioUrl),
    readyForImages: false,
    mediaCount: avatarMedia.length
  };

  const handleCopyText = async (text, id = 'copied') => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      toast.success('Prompt copiado al portapapeles');
      setTimeout(() => setCopiedId(''), 1800);
    } catch {
      toast.error('No se pudo copiar automáticamente');
    }
  };

  /* ---------------- TAB 1: AVATAR PROFILES & VARIANTS ---------------- */
  const handleSelectAvatar = (av) => {
    setSelectedAvatarId(av.id);
    setAvatarDraft(JSON.parse(JSON.stringify(av)));
    setSelectedVariantIdx(0);
  };

  const handleNewAvatar = () => {
    const newAv = {
      id: `av-${Date.now()}`,
      name: 'Nuevo Avatar',
      apparentAge: '30 años',
      personality: 'Natural, cercano y auténtico',
      defaultVoice: voices[0]?.name || 'Catalina - Chilean Spanish',
      defaultVoiceId: voices[0]?.voice_id || '',
      identityLock: '',
      realismLock:
        'photorealistic raw smartphone UGC aesthetic, natural skin pores, realistic daylight, zero plastic AI sheen',
      primaryImageUrl: '',
      turnaroundImageUrl: '',
      variants: [
        {
          id: `var-${Date.now()}`,
          name: 'Etapa 1 - Base / Casual',
          stageLabel: 'Base',
          bodyDescription: 'Natural everyday posture',
          outfitPrompt: 'wearing casual everyday clothing',
          referenceImageUrl: '',
          notes: ''
        }
      ]
    };
    setSelectedAvatarId(newAv.id);
    setAvatarDraft(newAv);
    setSelectedVariantIdx(0);
  };

  const handleSaveAvatar = async () => {
    if (!project?.id || !avatarDraft) return;
    setIsSavingAvatar(true);
    try {
      const res = await api.saveAvatar(project.id, avatarDraft);
      if (res.project && onProjectSynced) onProjectSynced(res.project);
      if (res.avatar) {
        setSelectedAvatarId(res.avatar.id);
        setAvatarDraft(JSON.parse(JSON.stringify(res.avatar)));
      }
      toast.success(`Perfil "${avatarDraft.name}" guardado`);
      loadInitialContext();
    } catch (err) {
      toast.error(`Error al guardar avatar: ${err.message}`);
    } finally {
      setIsSavingAvatar(false);
    }
  };

  const handleDeleteAvatar = async (avId) => {
    if (!project?.id) return;
    try {
      const res = await api.deleteAvatar(project.id, avId);
      if (res.project && onProjectSynced) onProjectSynced(res.project);
      toast.success('Avatar eliminado');
    } catch (err) {
      toast.error(`Error eliminando avatar: ${err.message}`);
    }
  };

  const handleUploadAvatarReference = async (file, targetField, variantIdx = null) => {
    if (!file || !project?.id || !avatarDraft) return;
    const toastId = toast.loading('Subiendo imagen de referencia del avatar...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.uploadAsset(project.id, formData, {
        scope: 'avatar',
        targetId: avatarDraft.id,
        avatarId: avatarDraft.id,
        variantId: variantIdx !== null ? avatarDraft.variants?.[variantIdx]?.id || '' : '',
        sceneType: 'Lifestyle',
        shotType: 'talking-head',
        aspectRatio: aspectRatio || '9:16'
      });
      const url = res.asset?.url || '';
      const nextDraft = JSON.parse(JSON.stringify(avatarDraft));
      if (variantIdx !== null && nextDraft.variants?.[variantIdx]) {
        nextDraft.variants[variantIdx].referenceImageUrl = url;
      } else {
        nextDraft[targetField] = url;
      }
      setAvatarDraft(nextDraft);
      const saveRes = await api.saveAvatar(project.id, nextDraft);
      if (saveRes.project && onProjectSynced) onProjectSynced(saveRes.project);
      toast.success('Imagen de referencia guardada', { id: toastId });
    } catch (err) {
      toast.error(`Error subiendo imagen: ${err.message}`, { id: toastId });
    }
  };

  const handleGenerateAvatarRefWithNanoBanana = async (modeType = 'portrait', variantIdx = null) => {
    if (!project?.id || !avatarDraft) return;
    setIsGeneratingAvatarImg(true);
    try {
      const variant = variantIdx !== null ? avatarDraft.variants?.[variantIdx] : null;
      const promptText =
        modeType === 'turnaround'
          ? `Character turnaround sheet showing front, 3/4 angle, and side profile of ${avatarDraft.identityLock || avatarDraft.name}. Neutral clean studio backdrop, consistent facial structure and proportions, ${avatarDraft.realismLock}`
          : modeType === 'variant' && variant
          ? `Full-to-three-quarter natural portrait of ${avatarDraft.identityLock || avatarDraft.name}, ${variant.bodyDescription || ''}, ${variant.outfitPrompt || ''}, clean indoor daylight, ${avatarDraft.realismLock}`
          : `Close-up natural UGC portrait of ${avatarDraft.identityLock || avatarDraft.name}, warm eye contact, soft daylight, ${avatarDraft.realismLock}`;

      const refs = [avatarDraft.primaryImageUrl, avatarDraft.turnaroundImageUrl].filter(Boolean);
      const res = await api.generateAvatarImage(project.id, {
        prompt: promptText,
        referenceMediaUrls: refs,
        aspectRatio: modeType === 'turnaround' ? '16:9' : '9:16',
        avatarId: avatarDraft.id,
        variantId: variant?.id || '',
        sceneType: 'Lifestyle',
        shotType: 'talking-head',
        label: modeType === 'turnaround' ? `${avatarDraft.name} Turnaround` : variant ? variant.name : `${avatarDraft.name} Retrato`
      });

      if (res.needsApiKey) {
        toast.warning(res.message, {
          action: onOpenSettings
            ? { label: 'Ir a Configuración', onClick: () => onOpenSettings() }
            : undefined
        });
        return;
      }

      if (!res.success) {
        toast.error(res.error || 'No se pudo generar la imagen');
        return;
      }

      const url = res.asset?.url || '';
      const nextDraft = JSON.parse(JSON.stringify(avatarDraft));
      if (modeType === 'turnaround') nextDraft.turnaroundImageUrl = url;
      else if (variantIdx !== null && nextDraft.variants?.[variantIdx]) nextDraft.variants[variantIdx].referenceImageUrl = url;
      else nextDraft.primaryImageUrl = url;

      setAvatarDraft(nextDraft);
      const saved = await api.saveAvatar(project.id, nextDraft);
      if (saved.project && onProjectSynced) onProjectSynced(saved.project);
      toast.success(`Imagen generada con ${res.modelUsed || 'Nano Banana Pro'}`);
    } catch (err) {
      toast.error(`Error generando con Nano Banana Pro: ${err.message}`);
    } finally {
      setIsGeneratingAvatarImg(false);
    }
  };

  /* ---------------- TAB 2: MEDIA BANK UPLOAD ---------------- */
  const handleUploadMediaBank = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !project?.id) return;
    setIsUploadingMedia(true);
    const toastId = toast.loading(`Subiendo "${file.name}" al Banco de Medios...`);
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.uploadAsset(project.id, formData, {
        scope: 'avatar',
        targetId: uploadMeta.avatarId || selectedAvatarId || 'general',
        avatarId: uploadMeta.avatarId || selectedAvatarId || '',
        variantId: uploadMeta.variantId || '',
        sceneType: uploadMeta.sceneType,
        shotType: uploadMeta.shotType,
        aspectRatio: uploadMeta.aspectRatio,
        isCutoutReady: String(uploadMeta.isCutoutReady)
      });
      if (res.project && onProjectSynced) onProjectSynced(res.project);
      toast.success(`"${file.name}" agregado al Banco de Medios`, { id: toastId });
    } catch (err) {
      toast.error(`Error subiendo archivo: ${err.message}`, { id: toastId });
    } finally {
      setIsUploadingMedia(false);
      e.target.value = '';
    }
  };

  const handleDeleteMedia = async (mediaId) => {
    if (!project?.id) return;
    try {
      const res = await api.deleteAvatarMedia(project.id, mediaId);
      if (res.project && onProjectSynced) onProjectSynced(res.project);
      toast.success('Asset eliminado del banco');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const filteredMedia = useMemo(() => {
    return avatarMedia.filter((m) => {
      if (mediaFilterAvatar !== 'all' && m.avatarId !== mediaFilterAvatar) return false;
      if (mediaFilterSceneType !== 'all' && m.sceneType !== mediaFilterSceneType) return false;
      if (mediaFilterShotType !== 'all' && m.shotType !== mediaFilterShotType) return false;
      return true;
    });
  }, [avatarMedia, mediaFilterAvatar, mediaFilterSceneType, mediaFilterShotType]);

  /* ---------------- TAB 3: PROMPTS & IMAGE GENERATION ---------------- */
  const handleGenerateScriptPrompts = async () => {
    if (!project?.id) return;
    setIsGeneratingPrompts(true);
    try {
      const res = await api.generateAvatarPrompts(project.id, {
        mode: 'script',
        avatarId: promptConfig.avatarId || selectedAvatarId,
        variantId: promptConfig.variantId,
        productId: promptConfig.productId,
        aspectRatio: promptConfig.aspectRatio || aspectRatio,
        productionMode
      });
      setScriptPrompts(res.scenePrompts || []);
      if ((res.scenePrompts || []).length === 0) {
        toast.info('El guion actual aún no tiene escenas. Ve a la Etapa 2 para redactarlo.');
      } else {
        toast.success(`${res.scenePrompts.length} prompts generados desde el guion activo`);
      }
    } catch (err) {
      toast.error(`Error generando prompts: ${err.message}`);
    } finally {
      setIsGeneratingPrompts(false);
    }
  };

  const handleGenerateManualPrompt = async () => {
    if (!project?.id) return;
    try {
      const res = await api.generateAvatarPrompts(project.id, {
        mode: 'manual',
        ...promptConfig
      });
      setManualPromptResult(res.fullPrompt || '');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleApplyPresetToManual = (preset) => {
    setPromptConfig((prev) => ({
      ...prev,
      sceneMode: preset.sceneMode,
      shotType: preset.shotType,
      cameraStyle: preset.cameraStyle,
      action: preset.action,
      location: preset.location,
      lighting: preset.lighting,
      realismLock: preset.realismLock
    }));
    toast.success(`Preset "${preset.name}" cargado`);
  };

  const handleGenerateSceneImageWithNanoBanana = async (sceneItem) => {
    if (!project?.id) return;
    setGeneratingSceneId(sceneItem.sceneId || 'manual');
    try {
      const chosenAv = avatars.find((a) => a.id === (sceneItem.avatarId || promptConfig.avatarId));
      const chosenVar = chosenAv?.variants?.find((v) => v.id === (sceneItem.variantId || promptConfig.variantId));
      const chosenProd = products.find((p) => p.id === (sceneItem.productId || promptConfig.productId));
      const refs = [
        chosenAv?.primaryImageUrl,
        chosenAv?.turnaroundImageUrl,
        chosenVar?.referenceImageUrl,
        ...(chosenProd?.assets || []).filter((a) => a.mimetype?.startsWith('image/')).map((a) => a.url)
      ].filter(Boolean);

      const res = await api.generateAvatarImage(project.id, {
        prompt: sceneItem.fullPrompt || manualPromptResult,
        referenceMediaUrls: refs,
        aspectRatio: sceneItem.aspectRatio || promptConfig.aspectRatio || aspectRatio,
        avatarId: chosenAv?.id || 'general',
        variantId: chosenVar?.id || '',
        sceneType: sceneItem.role === 'hook' ? 'Hook' : sceneItem.role === 'cta' ? 'CTA' : 'B-Roll Cotidiano',
        shotType: sceneItem.shotType || 'b-roll',
        label: sceneItem.sceneName || 'Escena Avatar'
      });

      if (res.needsApiKey) {
        toast.warning(res.message, {
          action: onOpenSettings
            ? { label: 'Configurar API Key', onClick: () => onOpenSettings() }
            : undefined
        });
        return;
      }

      if (!res.success) {
        toast.error(res.error || 'No se pudo generar la imagen');
        return;
      }

      if (res.project && onProjectSynced) onProjectSynced(res.project);
      toast.success('Imagen generada y guardada en Banco de Medios');
    } catch (err) {
      toast.error(`Error: ${err.message}`);
    } finally {
      setGeneratingSceneId('');
    }
  };

  /* ---------------- TAB 4: MULTI-MODE HYBRID COMPOSER ---------------- */
  const safeSceneIdx = Math.min(selectedSceneIdx, Math.max(0, composerScenes.length - 1));
  const activeComposerScene = composerScenes[safeSceneIdx] || null;
  const activeArInfo = resolveAspectRatioInfo(aspectRatio);
  const fps = project?.composition?.fps || 30;
  const totalDurationSec = useMemo(
    () => composerScenes.reduce((sum, s) => sum + Math.max(1, Number(s.duration) || 3), 0),
    [composerScenes]
  );
  const totalFrames = Math.max(30, Math.round(totalDurationSec * fps));

  const updateComposerScene = (patch) => {
    setComposerScenes((prev) =>
      prev.map((sc, idx) => (idx === safeSceneIdx ? { ...sc, ...patch } : sc))
    );
  };

  const updateActiveHybrid = (hybridPatch) => {
    if (!activeComposerScene) return;
    const prevHybrid = activeComposerScene.hybridConfig || { mode: 'motion-full' };
    updateComposerScene({
      hybridConfig: {
        ...prevHybrid,
        ...hybridPatch
      }
    });
  };

  const handleSelectMasterMode = (nextMode) => {
    setProductionMode(nextMode);
    setComposerScenes((prev) =>
      prev.map((sc, idx) => {
        if (nextMode === 'avatar-only') {
          return {
            ...sc,
            hybridConfig: {
              ...(sc.hybridConfig || {}),
              mode: 'avatar-full',
              avatarId: sc.hybridConfig?.avatarId || selectedAvatarId
            }
          };
        }
        if (nextMode === 'motion-only') {
          return {
            ...sc,
            hybridConfig: {
              ...(sc.hybridConfig || {}),
              mode: 'motion-full'
            }
          };
        }
        const suggested =
          idx === 0 || idx === prev.length - 1
            ? 'avatar-full'
            : idx === 1
            ? 'split-screen'
            : idx === 2
            ? 'avatar-center-surround'
            : 'pip';
        return {
          ...sc,
          hybridConfig: {
            ...(sc.hybridConfig || {}),
            mode: sc.hybridConfig?.mode && sc.hybridConfig.mode !== 'motion-full' ? sc.hybridConfig.mode : suggested,
            avatarId: sc.hybridConfig?.avatarId || selectedAvatarId
          }
        };
      })
    );
  };

  const handleApplyComposerPreset = (presetKey) => {
    if (presetKey === 'pure-ugc-clean') {
      setProductionMode('avatar-only');
      setComposerScenes((prev) =>
        prev.map((sc) => ({
          ...sc,
          elements: [],
          elementsExplicitEmpty: true,
          hybridConfig: {
            ...(sc.hybridConfig || {}),
            mode: 'avatar-full',
            showScrim: false,
            avatarId: sc.hybridConfig?.avatarId || selectedAvatarId
          }
        }))
      );
      toast.success('Preset aplicado: 100% Avatar limpio (cero motion graphics)');
      return;
    }

    setProductionMode('hybrid');
    setComposerScenes((prev) =>
      prev.map((sc, idx) => {
        let mode = 'avatar-center-surround';
        if (presetKey === 'green-screen-all') {
          mode = 'green-screen';
        } else if (presetKey === 'surround-all') {
          mode = 'avatar-center-surround';
        } else {
          // conversion-mix
          mode =
            idx === 0 || idx === prev.length - 1
              ? 'avatar-full'
              : idx === 1
              ? 'split-screen'
              : idx === 2
              ? 'avatar-center-surround'
              : 'pip';
        }
        return {
          ...sc,
          hybridConfig: {
            ...(sc.hybridConfig || {}),
            mode,
            avatarId: sc.hybridConfig?.avatarId || selectedAvatarId
          }
        };
      })
    );
    toast.success('Preset de storyboard híbrido aplicado');
  };

  const handleToggleOptionalElement = (elementId) => {
    if (!activeComposerScene) return;
    const currentEls = activeComposerScene.elements || [];
    const exists = currentEls.some((el) => (el.baseElementId || el.elementId) === elementId);
    if (exists) {
      const filtered = currentEls.filter((el) => (el.baseElementId || el.elementId) !== elementId);
      updateComposerScene({
        elements: filtered,
        elementsExplicitEmpty: filtered.length === 0
      });
    } else {
      const tpl = elementsCatalog.find((e) => e.id === elementId);
      if (!tpl) return;
      const newInst = {
        instanceId: `el-${tpl.id}-${Date.now()}`,
        elementId: tpl.id,
        name: tpl.name,
        enabled: true,
        props: { ...(tpl.defaultProps || {}) }
      };
      updateComposerScene({
        elements: [...currentEls, newInst],
        elementsExplicitEmpty: false
      });
    }
  };

  const handleClearAllElementsInScene = () => {
    if (!activeComposerScene) return;
    updateComposerScene({ elements: [], elementsExplicitEmpty: true });
    toast.success('Escena limpia sin elementos de motion graphics');
  };

  const handleSendToStage6Timeline = async () => {
    if (!project?.id) return;
    setIsApplyingStoryboard(true);
    try {
      const res = await api.applyAvatarStoryboard(project.id, {
        productionMode,
        aspectRatio,
        avatarId: selectedAvatarId,
        storyboardScenes: composerScenes
      });
      if (res.project && onProjectSynced) {
        onProjectSynced(res.project);
      } else if (res.project && onUpdateProject) {
        onUpdateProject(res.project);
      }
      toast.success('Storyboard híbrido enviado al Timeline (Etapa 6) y sincronizado en disco');
      if (onOpenStage) onOpenStage(6);
    } catch (err) {
      toast.error(`Error guardando storyboard: ${err.message}`);
    } finally {
      setIsApplyingStoryboard(false);
    }
  };

  const playerInputProps = useMemo(
    () => ({
      scenes: composerScenes,
      audioUrl: activeVideo?.script?.audioUrl || '',
      productImageUrl: products[0]?.assets?.[0]?.url || '',
      mediaBaseUrl: '',
      sfxBaseUrl: '/api/sfx/audio',
      showSafeZoneGuide
    }),
    [composerScenes, activeVideo?.script?.audioUrl, products, showSafeZoneGuide]
  );

  if (!project) {
    return (
      <div className="p-8 rounded-3xl glass-panel text-center space-y-2">
        <UserRound className="w-8 h-8 text-blue-400 mx-auto" />
        <h3 className="text-base font-bold text-white">Selecciona o crea una marca primero</h3>
        <p className="text-xs text-white/55">
          Los avatares y variantes se guardan por marca para reutilizarlos en todos sus videos.
        </p>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col gap-3 min-h-0 overflow-hidden">
      {/* Top Bar: Context + Sequential Readiness Checklist + Sub-Tabs */}
      <div className="shrink-0 p-4 rounded-2xl glass-panel space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-gradient-to-tr from-violet-600/30 to-cyan-500/20 border border-violet-400/35 text-violet-300">
              <UserRound className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
                  Avatar & UGC Studio
                </h2>
                <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-300 border border-blue-500/30">
                  Marca: {project.name}
                </span>
                {activeVideo && (
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    Video: {activeVideo.title}
                  </span>
                )}
              </div>
              <p className="text-xs text-white/55">
                Avatares consistentes + Prompts agnósticos + Compositor 100% Avatar / 100% Motion / Híbrido con Zonas Seguras RRSS.
              </p>
            </div>
          </div>

          {/* Sequential Readiness Checklist */}
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { ok: readiness.hasAvatar, label: '1. Avatar' },
              { ok: readiness.hasScript, label: '2. Guion', stage: 2 },
              { ok: readiness.hasAudio, label: '3. Audio', stage: 2 },
              { ok: avatarMedia.length > 0, label: `4. Medios (${avatarMedia.length})` }
            ].map((step, i) => (
              <button
                key={i}
                type="button"
                onClick={() => step.stage && onOpenStage && onOpenStage(step.stage)}
                className={`px-2.5 py-1 rounded-full text-[10px] font-bold border flex items-center gap-1 transition-all ${
                  step.ok
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35'
                    : 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25'
                }`}
              >
                {step.ok ? <CheckCircle2 className="w-3 h-3" /> : <AlertTriangle className="w-3 h-3" />}
                <span>{step.label}</span>
              </button>
            ))}

            <button
              type="button"
              onClick={() => onOpenSettings && onOpenSettings()}
              className={`px-2.5 py-1 rounded-full text-[10px] font-bold border flex items-center gap-1 ${
                settingsStatus.imageGenConfigured
                  ? 'bg-cyan-500/15 text-cyan-300 border-cyan-500/35'
                  : 'bg-white/5 text-white/65 border-white/15 hover:border-cyan-400/50'
              }`}
              title="Configurar API de Nano Banana Pro o futuro modelo de video"
            >
              <Settings className="w-3 h-3" />
              <span>{settingsStatus.imageGenConfigured ? 'Nano Banana Listo' : 'Configurar APIs'}</span>
            </button>
          </div>
        </div>

        {/* 4 Internal Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {[
            { id: 'profiles', label: '1. Perfiles & Variantes', icon: UserRound, count: avatars.length },
            { id: 'media', label: '2. Banco de Medios & Productos', icon: ImageIcon, count: avatarMedia.length },
            { id: 'prompts', label: '3. Prompts & Imágenes por Guion', icon: Wand2 },
            { id: 'composer', label: '4. Compositor Multi-Modo', icon: Layers, count: composerScenes.length }
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border shrink-0 transition-all ${
                  active
                    ? 'bg-blue-600/25 border-blue-500/50 text-white shadow-sm'
                    : 'bg-white/[0.03] border-white/10 text-white/60 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-blue-300' : 'text-white/45'}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-md bg-white/10 text-white/75">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Scrollable Content */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 pb-6 space-y-5">
        {/* ================= TAB 1: PROFILES & BODY VARIANTS ================= */}
        {activeTab === 'profiles' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Avatar Roster */}
            <div className="lg:col-span-4 space-y-3">
              <div className="p-4 rounded-2xl glass-panel space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-white/75">
                    Avatares de {project.name} ({avatars.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleNewAvatar}
                    className="px-3 py-1.5 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1"
                  >
                    <Plus className="w-3.5 h-3.5" /> Nuevo
                  </button>
                </div>

                <div className="space-y-2">
                  {avatars.map((av) => {
                    const isSel = av.id === avatarDraft?.id;
                    return (
                      <div
                        key={av.id}
                        onClick={() => handleSelectAvatar(av)}
                        className={`p-3 rounded-2xl border cursor-pointer flex items-center gap-3 transition-all ${
                          isSel
                            ? 'bg-blue-600/20 border-blue-500/60'
                            : 'bg-white/[0.03] border-white/10 hover:border-white/25'
                        }`}
                      >
                        <div className="w-12 h-14 rounded-xl overflow-hidden bg-black/50 border border-white/10 shrink-0 flex items-center justify-center">
                          {av.primaryImageUrl ? (
                            <img src={av.primaryImageUrl} alt={av.name} className="w-full h-full object-cover" />
                          ) : (
                            <UserRound className="w-5 h-5 text-blue-300" />
                          )}
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-bold text-white truncate">{av.name}</div>
                          <div className="text-[11px] text-white/55 truncate">
                            {av.apparentAge} • {(av.variants || []).length} variantes
                          </div>
                          <div className="text-[10px] text-cyan-300 truncate mt-0.5 flex items-center gap-1">
                            <Mic className="w-2.5 h-2.5" /> {av.defaultVoice || 'Sin voz'}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteAvatar(av.id);
                          }}
                          className="p-1.5 rounded-lg text-white/35 hover:text-red-400 hover:bg-white/5"
                          title="Eliminar avatar"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    );
                  })}
                  {avatars.length === 0 && (
                    <div className="p-4 text-center rounded-2xl bg-black/30 border border-white/10 text-xs text-white/50">
                      Crea tu primer avatar para esta marca.
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Avatar Editor & Body Variants */}
            <div className="lg:col-span-8 space-y-4">
              {avatarDraft ? (
                <div className="p-5 rounded-3xl glass-panel space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                    <div>
                      <span className="text-[10px] font-bold uppercase tracking-wider text-violet-300">
                        Perfil Base & Identity Lock
                      </span>
                      <h3 className="text-base font-bold text-white">{avatarDraft.name}</h3>
                    </div>
                    <button
                      type="button"
                      disabled={isSavingAvatar}
                      onClick={handleSaveAvatar}
                      className="px-4 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>{isSavingAvatar ? 'Guardando...' : 'Guardar Perfil de Avatar'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-white/65 uppercase mb-1">Nombre</label>
                      <input
                        type="text"
                        value={avatarDraft.name || ''}
                        onChange={(e) => setAvatarDraft({ ...avatarDraft, name: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-white/65 uppercase mb-1">Edad Aparente</label>
                      <input
                        type="text"
                        value={avatarDraft.apparentAge || ''}
                        onChange={(e) => setAvatarDraft({ ...avatarDraft, apparentAge: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-white/65 uppercase mb-1">
                        Voz ElevenLabs por Defecto
                      </label>
                      <select
                        value={avatarDraft.defaultVoice || ''}
                        onChange={(e) => {
                          const found = voices.find((v) => v.name === e.target.value);
                          setAvatarDraft({
                            ...avatarDraft,
                            defaultVoice: e.target.value,
                            defaultVoiceId: found?.voice_id || ''
                          });
                        }}
                        className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
                      >
                        {avatarDraft.defaultVoice && !voices.some((v) => v.name === avatarDraft.defaultVoice) && (
                          <option value={avatarDraft.defaultVoice} className="bg-zinc-950">
                            {avatarDraft.defaultVoice}
                          </option>
                        )}
                        {voices.map((v) => (
                          <option key={v.voice_id} value={v.name} className="bg-zinc-950">
                            {v.name}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-bold text-white/65 uppercase mb-1">
                      Personalidad / Tono de Voz
                    </label>
                    <input
                      type="text"
                      value={avatarDraft.personality || ''}
                      onChange={(e) => setAvatarDraft({ ...avatarDraft, personality: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-bold text-cyan-300 uppercase mb-1">
                        Prompt de Identidad Fija (Identity Lock)
                      </label>
                      <textarea
                        rows={4}
                        value={avatarDraft.identityLock || ''}
                        onChange={(e) => setAvatarDraft({ ...avatarDraft, identityLock: e.target.value })}
                        placeholder="Rasgos faciales, cabello, tono de piel y estilo permanente..."
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-cyan-400"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-bold text-emerald-300 uppercase mb-1">
                        Realism Lock (Textura & Fotografía)
                      </label>
                      <textarea
                        rows={4}
                        value={avatarDraft.realismLock || ''}
                        onChange={(e) => setAvatarDraft({ ...avatarDraft, realismLock: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-emerald-400"
                      />
                    </div>
                  </div>

                  {/* Primary Portrait & Turnaround Sheet */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {[
                      { field: 'primaryImageUrl', title: 'Imagen Principal (Retrato)', mode: 'portrait' },
                      { field: 'turnaroundImageUrl', title: 'Hoja de Referencia (Turnaround Sheet)', mode: 'turnaround' }
                    ].map((refBox) => (
                      <div key={refBox.field} className="p-3.5 rounded-2xl bg-black/40 border border-white/10 space-y-2.5">
                        <div className="text-xs font-bold text-white">{refBox.title}</div>
                        <div className="h-36 rounded-xl overflow-hidden bg-black/60 border border-white/10 flex items-center justify-center">
                          {avatarDraft[refBox.field] ? (
                            <img src={avatarDraft[refBox.field]} alt={refBox.title} className="w-full h-full object-cover" />
                          ) : (
                            <span className="text-[11px] text-white/35">Sin imagen asignada</span>
                          )}
                        </div>
                        <div className="flex flex-wrap gap-2">
                          <label className="flex-1 px-2.5 py-1.5 rounded-xl glass-button-secondary text-[11px] font-semibold cursor-pointer flex items-center justify-center gap-1">
                            <Upload className="w-3 h-3 text-blue-400" />
                            <span>Subir</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="hidden"
                              onChange={(e) => handleUploadAvatarReference(e.target.files?.[0], refBox.field)}
                            />
                          </label>
                          <button
                            type="button"
                            disabled={isGeneratingAvatarImg}
                            onClick={() => handleGenerateAvatarRefWithNanoBanana(refBox.mode)}
                            className="flex-1 px-2.5 py-1.5 rounded-xl bg-cyan-600/25 hover:bg-cyan-600/40 border border-cyan-400/40 text-cyan-200 text-[11px] font-bold flex items-center justify-center gap-1"
                          >
                            <Sparkles className="w-3 h-3" />
                            <span>Nano Banana Pro</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Body Variants / Stages / Outfits */}
                  <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold uppercase tracking-wider text-amber-300">
                          Cuerpos / Etapas / Outfits ({(avatarDraft.variants || []).length})
                        </h4>
                        <p className="text-[11px] text-white/50">
                          Reutiliza vestuarios o etapas físicas sin reescribir prompts.
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          const nextVars = [
                            ...(avatarDraft.variants || []),
                            {
                              id: `var-${Date.now()}`,
                              name: `Variante ${(avatarDraft.variants || []).length + 1}`,
                              stageLabel: 'Nuevo Outfit',
                              bodyDescription: '',
                              outfitPrompt: '',
                              referenceImageUrl: '',
                              notes: ''
                            }
                          ];
                          setAvatarDraft({ ...avatarDraft, variants: nextVars });
                          setSelectedVariantIdx(nextVars.length - 1);
                        }}
                        className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1"
                      >
                        <Plus className="w-3.5 h-3.5" /> Nueva Variante
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {(avatarDraft.variants || []).map((v, vIdx) => (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => setSelectedVariantIdx(vIdx)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                            vIdx === selectedVariantIdx
                              ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                              : 'bg-black/40 border-white/10 text-white/60 hover:text-white'
                          }`}
                        >
                          {v.name}
                        </button>
                      ))}
                    </div>

                    {avatarDraft.variants?.[selectedVariantIdx] && (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 pt-2 border-t border-white/10">
                        <div className="sm:col-span-4 space-y-2">
                          <div className="h-40 rounded-xl overflow-hidden bg-black/50 border border-white/10 flex items-center justify-center">
                            {avatarDraft.variants[selectedVariantIdx].referenceImageUrl ? (
                              <img
                                src={avatarDraft.variants[selectedVariantIdx].referenceImageUrl}
                                alt="Ref variante"
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="text-[11px] text-white/35">Sin foto de variante</span>
                            )}
                          </div>
                          <div className="flex gap-1.5">
                            <label className="flex-1 px-2 py-1.5 rounded-lg glass-button-secondary text-[11px] font-semibold cursor-pointer text-center">
                              Subir Foto
                              <input
                                type="file"
                                accept="image/*"
                                className="hidden"
                                onChange={(e) =>
                                  handleUploadAvatarReference(e.target.files?.[0], 'referenceImageUrl', selectedVariantIdx)
                                }
                              />
                            </label>
                            <button
                              type="button"
                              disabled={isGeneratingAvatarImg}
                              onClick={() => handleGenerateAvatarRefWithNanoBanana('variant', selectedVariantIdx)}
                              className="flex-1 px-2 py-1.5 rounded-lg bg-cyan-600/25 border border-cyan-400/35 text-cyan-200 text-[11px] font-bold"
                            >
                              Generar IA
                            </button>
                          </div>
                        </div>

                        <div className="sm:col-span-8 space-y-2.5">
                          <div className="grid grid-cols-2 gap-2">
                            <div>
                              <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">
                                Nombre de Etapa / Outfit
                              </label>
                              <input
                                type="text"
                                value={avatarDraft.variants[selectedVariantIdx].name || ''}
                                onChange={(e) => {
                                  const next = [...avatarDraft.variants];
                                  next[selectedVariantIdx] = { ...next[selectedVariantIdx], name: e.target.value };
                                  setAvatarDraft({ ...avatarDraft, variants: next });
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/10 text-xs text-white"
                              />
                            </div>
                            <div>
                              <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">
                                Etiqueta Corta
                              </label>
                              <input
                                type="text"
                                value={avatarDraft.variants[selectedVariantIdx].stageLabel || ''}
                                onChange={(e) => {
                                  const next = [...avatarDraft.variants];
                                  next[selectedVariantIdx] = { ...next[selectedVariantIdx], stageLabel: e.target.value };
                                  setAvatarDraft({ ...avatarDraft, variants: next });
                                }}
                                className="w-full px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/10 text-xs text-white"
                              />
                            </div>
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">
                              Complexión / Postura (Body Prompt)
                            </label>
                            <input
                              type="text"
                              value={avatarDraft.variants[selectedVariantIdx].bodyDescription || ''}
                              onChange={(e) => {
                                const next = [...avatarDraft.variants];
                                next[selectedVariantIdx] = { ...next[selectedVariantIdx], bodyDescription: e.target.value };
                                setAvatarDraft({ ...avatarDraft, variants: next });
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/10 text-xs text-white"
                            />
                          </div>

                          <div>
                            <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">
                              Vestuario / Outfit Prompt
                            </label>
                            <textarea
                              rows={2}
                              value={avatarDraft.variants[selectedVariantIdx].outfitPrompt || ''}
                              onChange={(e) => {
                                const next = [...avatarDraft.variants];
                                next[selectedVariantIdx] = { ...next[selectedVariantIdx], outfitPrompt: e.target.value };
                                setAvatarDraft({ ...avatarDraft, variants: next });
                              }}
                              className="w-full px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/10 text-xs text-white resize-none"
                            />
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        )}

        {/* ================= TAB 2: MEDIA BANK & BRAND PRODUCTS ================= */}
        {activeTab === 'media' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-8 space-y-4">
              {/* Upload Bar */}
              <div className="p-4 rounded-2xl glass-panel space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-sm font-bold text-white">Subir Imágenes o Clips de Avatar</h3>
                    <p className="text-[11px] text-white/55">
                      Soporta .jpg, .png, .webp, .mp4, .mov, .webm generados en Nano Banana Pro o cualquier modelo externo.
                    </p>
                  </div>
                  <label className="px-4 py-2 rounded-xl glass-button-primary text-xs font-bold cursor-pointer flex items-center gap-1.5 shrink-0">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploadingMedia ? 'Subiendo...' : 'Subir Archivo'}</span>
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.mp4,.mov,.webm,image/*,video/*"
                      onChange={handleUploadMediaBank}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                  <select
                    value={uploadMeta.avatarId}
                    onChange={(e) => setUploadMeta({ ...uploadMeta, avatarId: e.target.value })}
                    className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                  >
                    <option value="">Avatar (General)</option>
                    {avatars.map((a) => (
                      <option key={a.id} value={a.id} className="bg-zinc-950">{a.name}</option>
                    ))}
                  </select>
                  <select
                    value={uploadMeta.sceneType}
                    onChange={(e) => setUploadMeta({ ...uploadMeta, sceneType: e.target.value })}
                    className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                  >
                    {SCENE_TYPE_OPTIONS.map((st) => (
                      <option key={st} value={st} className="bg-zinc-950">{st}</option>
                    ))}
                  </select>
                  <select
                    value={uploadMeta.shotType}
                    onChange={(e) => setUploadMeta({ ...uploadMeta, shotType: e.target.value })}
                    className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                  >
                    <option value="talking-head" className="bg-zinc-950">Hablando a cámara</option>
                    <option value="b-roll" className="bg-zinc-950">B-Roll / Acción</option>
                  </select>
                  <select
                    value={uploadMeta.aspectRatio}
                    onChange={(e) => setUploadMeta({ ...uploadMeta, aspectRatio: e.target.value })}
                    className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                  >
                    <option value="9:16" className="bg-zinc-950">9:16 Vertical</option>
                    <option value="4:5" className="bg-zinc-950">4:5 Portrait</option>
                    <option value="1:1" className="bg-zinc-950">1:1 Cuadrado</option>
                    <option value="16:9" className="bg-zinc-950">16:9 Horizontal</option>
                  </select>
                  <label className="px-2.5 py-1.5 rounded-xl bg-black/40 border border-white/10 text-[11px] text-white/80 flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={uploadMeta.isCutoutReady}
                      onChange={(e) => setUploadMeta({ ...uploadMeta, isCutoutReady: e.target.checked })}
                    />
                    <span>Recorte / Chroma</span>
                  </label>
                </div>
              </div>

              {/* Filter Bar + Gallery */}
              <div className="p-4 rounded-2xl glass-panel space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-white uppercase tracking-wider">
                    Feed de Medios ({filteredMedia.length})
                  </span>
                  <div className="flex flex-wrap gap-2">
                    <select
                      value={mediaFilterAvatar}
                      onChange={(e) => setMediaFilterAvatar(e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 text-[11px] text-white"
                    >
                      <option value="all">Todos los Avatares</option>
                      {avatars.map((a) => (
                        <option key={a.id} value={a.id} className="bg-zinc-950">{a.name}</option>
                      ))}
                    </select>
                    <select
                      value={mediaFilterSceneType}
                      onChange={(e) => setMediaFilterSceneType(e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 text-[11px] text-white"
                    >
                      <option value="all">Todos los Tipos</option>
                      {SCENE_TYPE_OPTIONS.map((st) => (
                        <option key={st} value={st} className="bg-zinc-950">{st}</option>
                      ))}
                    </select>
                    <select
                      value={mediaFilterShotType}
                      onChange={(e) => setMediaFilterShotType(e.target.value)}
                      className="px-2.5 py-1 rounded-lg bg-black/50 border border-white/10 text-[11px] text-white"
                    >
                      <option value="all">Todos los Planos</option>
                      <option value="talking-head">Hablando a cámara</option>
                      <option value="b-roll">B-Roll / Acción</option>
                    </select>
                  </div>
                </div>

                {filteredMedia.length === 0 ? (
                  <div className="p-8 text-center rounded-2xl bg-black/30 border border-white/10 text-xs text-white/50">
                    No hay medios aún en este filtro. Sube una imagen/clip arriba o genera escenas con Nano Banana Pro en la Pestaña 3.
                  </div>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                    {filteredMedia.map((m) => (
                      <div key={m.id} className="p-2 rounded-2xl bg-black/45 border border-white/10 space-y-2">
                        <div className={`rounded-xl overflow-hidden bg-black relative ${aspectCssClass(m.aspectRatio || aspectRatio)}`}>
                          {m.mediaType === 'video' ? (
                            <video src={m.url} muted loop playsInline controls className="w-full h-full object-cover" />
                          ) : (
                            <img src={m.url} alt={m.name} className="w-full h-full object-cover" />
                          )}
                          <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 text-[9px] font-mono text-cyan-300">
                            {m.aspectRatio} • {m.mediaType === 'video' ? 'MP4' : 'IMG'}
                          </span>
                        </div>
                        <div className="min-w-0">
                          <div className="text-[11px] font-semibold text-white truncate">{m.name}</div>
                          <div className="text-[10px] text-white/50 truncate">
                            {m.sceneType} • {m.shotType === 'talking-head' ? 'Lip-Sync' : 'B-Roll'}
                          </div>
                        </div>
                        <div className="flex items-center justify-between gap-1 pt-1 border-t border-white/10">
                          <button
                            type="button"
                            onClick={() => {
                              if (activeComposerScene) {
                                updateActiveHybrid({
                                  mediaAssetId: m.id,
                                  mediaUrl: m.url,
                                  mediaType: m.mediaType,
                                  shotType: m.shotType,
                                  avatarId: m.avatarId || selectedAvatarId
                                });
                                setActiveTab('composer');
                                toast.success(`Asignado a Escena ${safeSceneIdx + 1} del Compositor`);
                              }
                            }}
                            className="px-2 py-1 rounded-lg bg-blue-600/25 hover:bg-blue-600/40 text-blue-200 text-[10px] font-bold"
                          >
                            Usar en Escena
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteMedia(m.id)}
                            className="p-1 rounded-lg text-white/35 hover:text-red-400"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Linked Brand Catalog Products/Services */}
            <div className="lg:col-span-4 space-y-3">
              <div className="p-4 rounded-2xl glass-panel space-y-3">
                <div className="flex items-center gap-2">
                  <Package className="w-4 h-4 text-amber-400" />
                  <div>
                    <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                      Productos & Servicios de {project.name}
                    </h3>
                    <p className="text-[11px] text-white/50">
                      Conectados al catálogo real de la marca para prompts multi-referencia.
                    </p>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {[...products.map((p) => ({ ...p, _kind: 'Producto' })), ...services.map((s) => ({ ...s, _kind: 'Servicio' }))].map((item) => {
                    const thumb = (item.assets || []).find((a) => a.mimetype?.startsWith('image/'))?.url || '';
                    return (
                      <div key={item.id} className="p-3 rounded-2xl bg-black/40 border border-white/10 space-y-2">
                        <div className="flex items-center gap-2.5">
                          <div className="w-11 h-11 rounded-xl bg-white/5 border border-white/10 overflow-hidden flex items-center justify-center shrink-0">
                            {thumb ? (
                              <img src={thumb} alt={item.name} className="w-full h-full object-cover" />
                            ) : (
                              <Package className="w-4 h-4 text-white/35" />
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="text-xs font-bold text-white truncate">{item.name}</div>
                            <div className="text-[10px] text-amber-300">
                              {item._kind} • {(item.assets || []).length} fotos guardadas
                            </div>
                          </div>
                        </div>
                        <p className="text-[11px] text-white/60 line-clamp-2">{item.description || item.uniqueMechanism}</p>
                        {item._kind === 'Producto' && (
                          <button
                            type="button"
                            onClick={() => {
                              setPromptConfig((prev) => ({ ...prev, productId: item.id }));
                              setActiveTab('prompts');
                              toast.success(`Producto "${item.name}" vinculado al generador de prompts`);
                            }}
                            className="w-full py-1.5 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/30 text-amber-200 text-[11px] font-bold"
                          >
                            Vincular a Prompt Multi-Referencia →
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: AGNOSTIC PROMPT & IMAGE GENERATOR ================= */}
        {activeTab === 'prompts' && (
          <div className="space-y-4">
            {/* Sequential Gate Notice */}
            {(!readiness.hasScript || !readiness.hasAudio) && (
              <div className="p-4 rounded-2xl bg-amber-950/35 border border-amber-500/40 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="text-xs font-bold text-amber-200">
                      Orden Recomendado: Avatar + Guion + Audio → Imágenes → Video
                    </div>
                    <p className="text-[11px] text-amber-100/75 mt-0.5">
                      {!readiness.hasScript
                        ? 'Falta redactar el guion del video activo en Etapa 2.'
                        : 'El guion está listo, pero falta generar la locución (locucion.mp3) en Etapa 2 para fijar los tiempos exactos de cada escena antes de animar el video.'}
                    </p>
                  </div>
                </div>
                {onOpenStage && (
                  <button
                    type="button"
                    onClick={() => onOpenStage(2)}
                    className="px-3.5 py-2 rounded-xl bg-amber-500 text-black text-xs font-bold flex items-center gap-1.5 shrink-0"
                  >
                    <span>Ir a Etapa 2 (Guion & Audio)</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            )}

            {/* Script-Synchronized Scene Prompts */}
            <div className="p-5 rounded-3xl glass-panel space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-white flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-cyan-400" /> Prompts por Escena desde el Guion Activo
                  </h3>
                  <p className="text-xs text-white/55">
                    Prompts agnósticos de 7 bloques (sirven en Nano Banana Pro o cualquier herramienta externa) con tipo de plano y zona segura.
                  </p>
                </div>
                <button
                  type="button"
                  disabled={isGeneratingPrompts}
                  onClick={handleGenerateScriptPrompts}
                  className="px-4 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5"
                >
                  <Wand2 className="w-3.5 h-3.5" />
                  <span>{isGeneratingPrompts ? 'Construyendo...' : 'Generar Prompts del Guion'}</span>
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <select
                  value={promptConfig.avatarId}
                  onChange={(e) => {
                    const av = avatars.find((a) => a.id === e.target.value);
                    setPromptConfig({
                      ...promptConfig,
                      avatarId: e.target.value,
                      variantId: av?.variants?.[0]?.id || ''
                    });
                  }}
                  className="px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                >
                  {avatars.map((a) => (
                    <option key={a.id} value={a.id} className="bg-zinc-950">Avatar: {a.name}</option>
                  ))}
                </select>
                <select
                  value={promptConfig.variantId}
                  onChange={(e) => setPromptConfig({ ...promptConfig, variantId: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                >
                  {(avatars.find((a) => a.id === promptConfig.avatarId)?.variants || []).map((v) => (
                    <option key={v.id} value={v.id} className="bg-zinc-950">{v.name}</option>
                  ))}
                </select>
                <select
                  value={promptConfig.productId}
                  onChange={(e) => setPromptConfig({ ...promptConfig, productId: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                >
                  <option value="" className="bg-zinc-950">Sin producto vinculado</option>
                  {products.map((p) => (
                    <option key={p.id} value={p.id} className="bg-zinc-950">Producto: {p.name}</option>
                  ))}
                </select>
                <select
                  value={promptConfig.aspectRatio}
                  onChange={(e) => setPromptConfig({ ...promptConfig, aspectRatio: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                >
                  <option value="9:16" className="bg-zinc-950">Aspect Ratio: 9:16</option>
                  <option value="4:5" className="bg-zinc-950">Aspect Ratio: 4:5</option>
                  <option value="1:1" className="bg-zinc-950">Aspect Ratio: 1:1</option>
                  <option value="16:9" className="bg-zinc-950">Aspect Ratio: 16:9</option>
                </select>
              </div>

              {scriptPrompts.length > 0 && (
                <div className="space-y-3">
                  {scriptPrompts.map((item, idx) => (
                    <div key={item.sceneId} className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="text-xs font-bold text-white">
                            Escena {idx + 1}: {item.sceneName}
                          </span>
                          <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-blue-500/15 text-blue-300 border border-blue-500/30">
                            {item.durationSeconds}s • {item.aspectRatio}
                          </span>
                        </div>

                        <div className="flex items-center gap-2">
                          <select
                            value={item.shotType}
                            onChange={(e) => {
                              const next = [...scriptPrompts];
                              next[idx] = { ...next[idx], shotType: e.target.value };
                              setScriptPrompts(next);
                            }}
                            className="px-2 py-1 rounded-lg bg-zinc-950 border border-white/15 text-[11px] text-cyan-200"
                          >
                            <option value="talking-head">Hablando a cámara (Lip-Sync)</option>
                            <option value="b-roll">Acción / B-Roll (Voz en off)</option>
                          </select>
                          <select
                            value={item.sceneMode}
                            onChange={(e) => {
                              const next = [...scriptPrompts];
                              next[idx] = { ...next[idx], sceneMode: e.target.value };
                              setScriptPrompts(next);
                            }}
                            className="px-2 py-1 rounded-lg bg-zinc-950 border border-white/15 text-[11px] text-violet-200"
                          >
                            {SCENE_MODE_OPTIONS.map((m) => (
                              <option key={m.id} value={m.id}>{m.label}</option>
                            ))}
                          </select>
                        </div>
                      </div>

                      {item.voiceover && (
                        <div className="text-[11px] text-white/60 italic">"{item.voiceover}"</div>
                      )}

                      <textarea
                        rows={4}
                        value={item.fullPrompt}
                        onChange={(e) => {
                          const next = [...scriptPrompts];
                          next[idx] = { ...next[idx], fullPrompt: e.target.value };
                          setScriptPrompts(next);
                        }}
                        className="w-full p-2.5 rounded-xl bg-black/60 border border-white/10 text-[11px] font-mono text-white/90 focus:outline-none focus:border-cyan-400"
                      />

                      <div className="flex flex-wrap items-center justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyText(item.fullPrompt, item.sceneId)}
                          className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1.5"
                        >
                          {copiedId === item.sceneId ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                          <span>Copiar Prompt</span>
                        </button>
                        <button
                          type="button"
                          disabled={generatingSceneId === item.sceneId}
                          onClick={() => handleGenerateSceneImageWithNanoBanana(item)}
                          className="px-3.5 py-1.5 rounded-xl bg-cyan-600/25 hover:bg-cyan-600/40 border border-cyan-400/40 text-cyan-100 text-xs font-bold flex items-center gap-1.5"
                        >
                          <Sparkles className="w-3.5 h-3.5" />
                          <span>
                            {generatingSceneId === item.sceneId
                              ? 'Generando...'
                              : 'Generar Imagen (Nano Banana Pro)'}
                          </span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Manual 7-Block Builder + Presets */}
            <div className="p-5 rounded-3xl glass-panel space-y-4">
              <div>
                <h3 className="text-sm font-bold text-white">Constructor Manual de Escena (Fórmula de 7 Bloques)</h3>
                <p className="text-xs text-white/55">
                  [Cámara + Ratio] + [Avatar Identity Lock] + [Acción / Plano] + [Ubicación] + [Vestuario] + [Iluminación + Safe-Zone] + [Realism Lock]
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(studioData?.promptPresets || []).map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPresetToManual(preset)}
                    className="px-3 py-1.5 rounded-full bg-white/[0.04] hover:bg-white/10 border border-white/10 text-[11px] font-semibold text-white/80"
                  >
                    ✨ {preset.name}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">Estilo de Cámara</label>
                  <input
                    type="text"
                    value={promptConfig.cameraStyle}
                    onChange={(e) => setPromptConfig({ ...promptConfig, cameraStyle: e.target.value })}
                    placeholder="Handheld iPhone 24mm, natural selfie framing..."
                    className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">Acción</label>
                  <input
                    type="text"
                    value={promptConfig.action}
                    onChange={(e) => setPromptConfig({ ...promptConfig, action: e.target.value })}
                    placeholder="Ej. preparando su bebida matutina mientras habla a cámara..."
                    className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">Ubicación</label>
                  <input
                    type="text"
                    value={promptConfig.location}
                    onChange={(e) => setPromptConfig({ ...promptConfig, location: e.target.value })}
                    placeholder="Bright modern home kitchen, soft bokeh..."
                    className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                  />
                </div>
                <div>
                  <label className="block text-[10px] font-bold text-white/60 uppercase mb-1">Expresión e Iluminación</label>
                  <input
                    type="text"
                    value={promptConfig.lighting}
                    onChange={(e) => setPromptConfig({ ...promptConfig, lighting: e.target.value })}
                    placeholder="Warm morning window light, approachable smile..."
                    className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={promptConfig.shotType}
                  onChange={(e) => setPromptConfig({ ...promptConfig, shotType: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                >
                  <option value="talking-head" className="bg-zinc-950">Plano: Hablando a cámara (Lip-Sync)</option>
                  <option value="b-roll" className="bg-zinc-950">Plano: Acción / B-Roll (Voz en off)</option>
                </select>
                <select
                  value={promptConfig.sceneMode}
                  onChange={(e) => setPromptConfig({ ...promptConfig, sceneMode: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                >
                  {SCENE_MODE_OPTIONS.map((m) => (
                    <option key={m.id} value={m.id} className="bg-zinc-950">Layout Escena: {m.label}</option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={handleGenerateManualPrompt}
                  className="px-4 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5"
                >
                  <Wand2 className="w-3.5 h-3.5" /> Construir Prompt Completo
                </button>
                {manualPromptResult && (
                  <>
                    <button
                      type="button"
                      onClick={() => handleCopyText(manualPromptResult, 'manual')}
                      className="px-4 py-2 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Copy className="w-3.5 h-3.5" /> Copiar Prompt Completo
                    </button>
                    <button
                      type="button"
                      disabled={generatingSceneId === 'manual'}
                      onClick={() =>
                        handleGenerateSceneImageWithNanoBanana({
                          sceneId: 'manual',
                          sceneName: 'Escena Manual',
                          fullPrompt: manualPromptResult,
                          shotType: promptConfig.shotType,
                          aspectRatio: promptConfig.aspectRatio,
                          avatarId: promptConfig.avatarId,
                          variantId: promptConfig.variantId,
                          productId: promptConfig.productId
                        })
                      }
                      className="px-4 py-2 rounded-xl bg-cyan-600/25 border border-cyan-400/40 text-cyan-100 text-xs font-bold flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" /> Generar con Nano Banana Pro
                    </button>
                  </>
                )}
              </div>

              {manualPromptResult && (
                <textarea
                  rows={5}
                  value={manualPromptResult}
                  onChange={(e) => setManualPromptResult(e.target.value)}
                  className="w-full p-3 rounded-xl bg-black/60 border border-white/15 text-xs font-mono text-white/90"
                />
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 4: MULTI-MODE HYBRID COMPOSER ================= */}
        {activeTab === 'composer' && (
          <div className="space-y-4">
            {/* Master Mode + Aspect Ratio + Safe Zone Guide Bar */}
            <div className="p-4 rounded-2xl glass-panel space-y-3">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                {MASTER_MODE_OPTIONS.map((m) => {
                  const selected = productionMode === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => handleSelectMasterMode(m.id)}
                      className={`p-3 rounded-2xl border text-left transition-all ${
                        selected
                          ? 'bg-blue-600/25 border-blue-400 text-white shadow-sm'
                          : 'bg-black/40 border-white/10 text-white/65 hover:text-white'
                      }`}
                    >
                      <div className="text-xs font-bold">{m.title}</div>
                      <div className="text-[11px] opacity-75 mt-0.5">{m.desc}</div>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-white/10">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-bold text-white/65 uppercase">Aspect Ratio:</span>
                  {['9:16', '4:5', '1:1', '16:9'].map((ar) => (
                    <button
                      key={ar}
                      type="button"
                      onClick={() => setAspectRatio(ar)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-mono font-bold border ${
                        aspectRatio === ar
                          ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                          : 'bg-black/40 border-white/10 text-white/60 hover:text-white'
                      }`}
                    >
                      {ar}
                    </button>
                  ))}

                  <button
                    type="button"
                    onClick={() => setShowSafeZoneGuide((v) => !v)}
                    className={`px-3 py-1 rounded-lg text-xs font-semibold border flex items-center gap-1.5 ${
                      showSafeZoneGuide
                        ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                        : 'bg-black/40 border-white/10 text-white/60'
                    }`}
                    title="Mostrar/ocultar guía de interfaz RRSS (solo en preview)"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Zona Segura RRSS: {showSafeZoneGuide ? 'ON' : 'OFF'}</span>
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleApplyComposerPreset('pure-ugc-clean')}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/80"
                  >
                    100% Avatar Limpio
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyComposerPreset('conversion-mix')}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/80"
                  >
                    Mix Híbrido Conversión
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyComposerPreset('surround-all')}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/80"
                  >
                    Centrado + Apoyos
                  </button>
                  <button
                    type="button"
                    onClick={() => handleApplyComposerPreset('green-screen-all')}
                    className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/80"
                  >
                    Pantalla Verde
                  </button>
                </div>
              </div>
            </div>

            {composerScenes.length === 0 ? (
              <div className="p-8 rounded-3xl glass-panel text-center space-y-3">
                <Film className="w-8 h-8 text-blue-400 mx-auto" />
                <h3 className="text-sm font-bold text-white">No hay un video activo con escenas en el timeline</h3>
                <p className="text-xs text-white/55">
                  Crea o abre un video desde Catálogo / Proyectos y redacta su guion en Etapa 2 para componerlo aquí.
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
                {/* Left: Scene Pills + Active Scene Hybrid Inspector */}
                <div className="lg:col-span-7 space-y-4">
                  <div className="p-4 rounded-2xl glass-panel space-y-3">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-white/60">
                      Escenas del Timeline ({composerScenes.length} • {totalDurationSec.toFixed(1)}s)
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {composerScenes.map((sc, idx) => {
                        const modeObj = SCENE_MODE_OPTIONS.find((m) => m.id === (sc.hybridConfig?.mode || 'motion-full'));
                        return (
                          <button
                            key={sc.id || idx}
                            type="button"
                            onClick={() => setSelectedSceneIdx(idx)}
                            className={`px-3 py-2 rounded-xl border text-left transition-all ${
                              idx === safeSceneIdx
                                ? 'bg-blue-600/25 border-blue-400 text-white'
                                : 'bg-black/40 border-white/10 text-white/65 hover:text-white'
                            }`}
                          >
                            <div className="text-xs font-bold">#{idx + 1} {sc.label}</div>
                            <div className="text-[10px] text-cyan-300 font-mono">
                              {modeObj?.short || 'Motion'} • {sc.duration}s
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {activeComposerScene && (
                    <div className="p-5 rounded-3xl glass-panel space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-3">
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-cyan-300">
                            Configurando Escena #{safeSceneIdx + 1}
                          </span>
                          <h3 className="text-base font-bold text-white">{activeComposerScene.label}</h3>
                        </div>
                        <button
                          type="button"
                          disabled={isApplyingStoryboard}
                          onClick={handleSendToStage6Timeline}
                          className="px-4 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{isApplyingStoryboard ? 'Enviando...' : 'Enviar al Timeline (Fase 6)'}</span>
                        </button>
                      </div>

                      {/* Scene Mode Picker (6 Modes) */}
                      <div>
                        <label className="block text-[11px] font-bold text-white/70 uppercase mb-1.5">
                          Layout de esta Escena
                        </label>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                          {SCENE_MODE_OPTIONS.map((opt) => {
                            const active = (activeComposerScene.hybridConfig?.mode || 'motion-full') === opt.id;
                            return (
                              <button
                                key={opt.id}
                                type="button"
                                onClick={() => updateActiveHybrid({ mode: opt.id })}
                                className={`px-3 py-2 rounded-xl border text-xs font-semibold text-left transition-all ${
                                  active
                                    ? 'bg-violet-600/25 border-violet-400 text-white'
                                    : 'bg-black/40 border-white/10 text-white/65 hover:text-white'
                                }`}
                              >
                                {opt.label}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      {/* Avatar Media Assignment (for any mode except motion-full) */}
                      {(activeComposerScene.hybridConfig?.mode || 'motion-full') !== 'motion-full' && (
                        <div className="p-4 rounded-2xl bg-black/40 border border-white/10 space-y-3">
                          <div className="text-xs font-bold text-cyan-300 flex items-center gap-1.5">
                            <UserRound className="w-3.5 h-3.5" /> Activo de Avatar en esta Escena
                          </div>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <div>
                              <label className="block text-[10px] font-bold text-white/55 uppercase mb-1">
                                Elegir Imagen / Video del Banco
                              </label>
                              <select
                                value={activeComposerScene.hybridConfig?.mediaUrl || ''}
                                onChange={(e) => {
                                  const picked = avatarMedia.find((m) => m.url === e.target.value);
                                  updateActiveHybrid({
                                    mediaAssetId: picked?.id || '',
                                    mediaUrl: e.target.value,
                                    mediaType: picked?.mediaType || (/\.(mp4|mov|webm)$/i.test(e.target.value) ? 'video' : 'image'),
                                    shotType: picked?.shotType || activeComposerScene.hybridConfig?.shotType || 'b-roll'
                                  });
                                }}
                                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/15 text-xs text-white"
                              >
                                <option value="">Placeholder visual (sin media asignada)</option>
                                {avatarMedia.map((m) => (
                                  <option key={m.id} value={m.url}>
                                    [{m.mediaType === 'video' ? 'MP4' : 'IMG'}] {m.name} ({m.sceneType})
                                  </option>
                                ))}
                                {avatars.map((a) =>
                                  a.primaryImageUrl ? (
                                    <option key={`av-${a.id}`} value={a.primaryImageUrl}>
                                      [Retrato] {a.name}
                                    </option>
                                  ) : null
                                )}
                              </select>
                            </div>

                            <div>
                              <label className="block text-[10px] font-bold text-white/55 uppercase mb-1">
                                Movimiento / Ken Burns
                              </label>
                              <select
                                value={activeComposerScene.hybridConfig?.kenBurns || 'zoom-in'}
                                onChange={(e) => updateActiveHybrid({ kenBurns: e.target.value })}
                                className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-white/15 text-xs text-white"
                              >
                                <option value="zoom-in">Zoom Lento (Ken Burns In)</option>
                                <option value="zoom-out">Zoom Out Suave</option>
                                <option value="pan-up">Paneo Vertical Suave</option>
                                <option value="subtle-float">Respiración Sutil</option>
                                <option value="none">Estático (Sin Zoom)</option>
                              </select>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                            <input
                              type="text"
                              value={activeComposerScene.hybridConfig?.avatarBadgeText || ''}
                              onChange={(e) => updateActiveHybrid({ avatarBadgeText: e.target.value })}
                              placeholder="Etiqueta opcional (ej. Antonia • Día 30)"
                              className="px-3 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white"
                            />
                            <label className="px-3 py-1.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white/80 flex items-center gap-2 cursor-pointer">
                              <input
                                type="checkbox"
                                checked={activeComposerScene.hybridConfig?.showScrim !== false}
                                onChange={(e) => updateActiveHybrid({ showScrim: e.target.checked })}
                              />
                              <span>Gradiente sutil de lectura</span>
                            </label>
                          </div>
                        </div>
                      )}

                      {/* Split-Screen Specific Controls */}
                      {activeComposerScene.hybridConfig?.mode === 'split-screen' && (
                        <div className="p-4 rounded-2xl bg-black/40 border border-blue-500/25 space-y-2.5">
                          <div className="text-xs font-bold text-blue-300 flex items-center gap-1.5">
                            <Columns2 className="w-3.5 h-3.5" /> Configuración Pantalla Dividida
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <select
                              value={activeComposerScene.hybridConfig?.splitConfig?.ratio || '50-50'}
                              onChange={(e) =>
                                updateActiveHybrid({
                                  splitConfig: {
                                    ...(activeComposerScene.hybridConfig?.splitConfig || {}),
                                    ratio: e.target.value
                                  }
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/15 text-xs text-white"
                            >
                              <option value="50-50">50 / 50</option>
                              <option value="60-40">60 / 40</option>
                              <option value="40-60">40 / 60</option>
                            </select>
                            <select
                              value={activeComposerScene.hybridConfig?.splitConfig?.avatarPosition || 'top'}
                              onChange={(e) =>
                                updateActiveHybrid({
                                  splitConfig: {
                                    ...(activeComposerScene.hybridConfig?.splitConfig || {}),
                                    avatarPosition: e.target.value
                                  }
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/15 text-xs text-white"
                            >
                              <option value="top">Avatar Arriba</option>
                              <option value="bottom">Avatar Abajo</option>
                              <option value="left">Avatar Izquierda</option>
                              <option value="right">Avatar Derecha</option>
                            </select>
                            <select
                              value={activeComposerScene.hybridConfig?.splitConfig?.dividerStyle || 'glow'}
                              onChange={(e) =>
                                updateActiveHybrid({
                                  splitConfig: {
                                    ...(activeComposerScene.hybridConfig?.splitConfig || {}),
                                    dividerStyle: e.target.value
                                  }
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/15 text-xs text-white"
                            >
                              <option value="glow">Divisor Glow</option>
                              <option value="clean">Divisor Limpio</option>
                              <option value="badge">Divisor con Badge</option>
                            </select>
                          </div>
                        </div>
                      )}

                      {/* PiP Specific Controls */}
                      {activeComposerScene.hybridConfig?.mode === 'pip' && (
                        <div className="p-4 rounded-2xl bg-black/40 border border-violet-500/25 space-y-2.5">
                          <div className="text-xs font-bold text-violet-300">
                            Configuración Avatar Flotante (PiP dentro de Zona Segura)
                          </div>
                          <div className="grid grid-cols-3 gap-2">
                            <select
                              value={activeComposerScene.hybridConfig?.pipConfig?.position || 'bottom-right'}
                              onChange={(e) =>
                                updateActiveHybrid({
                                  pipConfig: {
                                    ...(activeComposerScene.hybridConfig?.pipConfig || {}),
                                    position: e.target.value
                                  }
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/15 text-xs text-white"
                            >
                              <option value="bottom-right">Abajo Derecha</option>
                              <option value="bottom-left">Abajo Izquierda</option>
                              <option value="top-right">Arriba Derecha</option>
                              <option value="top-left">Arriba Izquierda</option>
                            </select>
                            <select
                              value={activeComposerScene.hybridConfig?.pipConfig?.shape || 'rounded-card'}
                              onChange={(e) =>
                                updateActiveHybrid({
                                  pipConfig: {
                                    ...(activeComposerScene.hybridConfig?.pipConfig || {}),
                                    shape: e.target.value
                                  }
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/15 text-xs text-white"
                            >
                              <option value="rounded-card">Tarjeta Redondeada</option>
                              <option value="circle">Círculo</option>
                              <option value="vertical-pill">Píldora Vertical 9:16</option>
                            </select>
                            <select
                              value={activeComposerScene.hybridConfig?.pipConfig?.size || 'md'}
                              onChange={(e) =>
                                updateActiveHybrid({
                                  pipConfig: {
                                    ...(activeComposerScene.hybridConfig?.pipConfig || {}),
                                    size: e.target.value
                                  }
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/15 text-xs text-white"
                            >
                              <option value="sm">Pequeño</option>
                              <option value="md">Mediano</option>
                              <option value="lg">Grande</option>
                            </select>
                          </div>
                        </div>
                      )}

                      {/* Green Screen Specific Controls */}
                      {activeComposerScene.hybridConfig?.mode === 'green-screen' && (
                        <div className="p-4 rounded-2xl bg-black/40 border border-emerald-500/25 space-y-2.5">
                          <div className="text-xs font-bold text-emerald-300">Configuración Pantalla Verde</div>
                          <div className="grid grid-cols-2 gap-2">
                            <select
                              value={activeComposerScene.hybridConfig?.greenScreenConfig?.anchor || 'bottom-center'}
                              onChange={(e) =>
                                updateActiveHybrid({
                                  greenScreenConfig: {
                                    ...(activeComposerScene.hybridConfig?.greenScreenConfig || {}),
                                    anchor: e.target.value
                                  }
                                })
                              }
                              className="px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-white/15 text-xs text-white"
                            >
                              <option value="bottom-center">Anclado Centro</option>
                              <option value="bottom-left">Anclado Izquierda</option>
                              <option value="bottom-right">Anclado Derecha</option>
                            </select>
                            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-black/50 border border-white/10">
                              <span className="text-[11px] text-white/70">Escala</span>
                              <input
                                type="range"
                                min={0.6}
                                max={1.15}
                                step={0.05}
                                value={activeComposerScene.hybridConfig?.greenScreenConfig?.scale || 0.92}
                                onChange={(e) =>
                                  updateActiveHybrid({
                                    greenScreenConfig: {
                                      ...(activeComposerScene.hybridConfig?.greenScreenConfig || {}),
                                      scale: Number(e.target.value)
                                    }
                                  })
                                }
                                className="flex-1 accent-emerald-400"
                              />
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Optional Motion Graphics & Overlays (NEVER Hardcoded) */}
                      <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <div className="text-xs font-bold text-white flex items-center gap-1.5">
                              <Sliders className="w-3.5 h-3.5 text-amber-300" /> Elementos Motion Graphics (100% Opcionales)
                            </div>
                            <p className="text-[11px] text-white/50">
                              Activa o quita subtítulos, barra de progreso y plantillas libremente en cualquier modo.
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={handleClearAllElementsInScene}
                            className="px-2.5 py-1 rounded-lg bg-white/5 hover:bg-red-500/20 text-[11px] text-white/70 hover:text-red-200 border border-white/10"
                          >
                            Dejar Escena Limpia
                          </button>
                        </div>

                        <div className="flex flex-wrap gap-2">
                          {[
                            { id: 'el-tiktok-captions', label: 'Subtítulos Cinéticos' },
                            { id: 'el-segmented-progress', label: 'Barra de Progreso' },
                            { id: 'el-highlight-headline', label: 'Titular Destacado' },
                            { id: 'el-product-showcase', label: 'Foto de Producto' },
                            { id: 'el-data-grid', label: 'Grilla de Datos' },
                            { id: 'el-split-comparison', label: 'Comparativa' },
                            { id: 'el-cta-store-card', label: 'Tarjeta CTA' }
                          ].map((optEl) => {
                            const hasEl = (activeComposerScene.elements || []).some(
                              (e) => (e.baseElementId || e.elementId) === optEl.id && e.enabled !== false
                            );
                            return (
                              <button
                                key={optEl.id}
                                type="button"
                                onClick={() => handleToggleOptionalElement(optEl.id)}
                                className={`px-2.5 py-1.5 rounded-xl text-[11px] font-semibold border flex items-center gap-1 transition-all ${
                                  hasEl
                                    ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                                    : 'bg-black/40 border-white/10 text-white/55 hover:text-white'
                                }`}
                              >
                                {hasEl ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                                <span>{optEl.label}</span>
                              </button>
                            );
                          })}
                        </div>

                        {(activeComposerScene.hybridConfig?.mode || 'motion-full') !== 'avatar-full' && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-white/10">
                            <select
                              value={activeComposerScene.sceneTemplateSlug || ''}
                              onChange={(e) => {
                                const tpl = sceneTemplatesMap[e.target.value];
                                updateComposerScene({
                                  sceneTemplateSlug: e.target.value,
                                  ...(tpl ? { layoutVariant: tpl.layoutVariant, motionPreset: tpl.motionPreset, palette: tpl.palette } : {})
                                });
                              }}
                              className="px-3 py-2 rounded-xl bg-zinc-950 border border-white/15 text-xs text-white"
                            >
                              {Object.values(sceneTemplatesMap).map((tpl) => (
                                <option key={tpl.slug} value={tpl.slug}>
                                  Plantilla Fondo: {tpl.title || tpl.slug}
                                </option>
                              ))}
                            </select>

                            <select
                              value=""
                              onChange={(e) => {
                                if (e.target.value) handleToggleOptionalElement(e.target.value);
                              }}
                              className="px-3 py-2 rounded-xl bg-zinc-950 border border-white/15 text-xs text-white"
                            >
                              <option value="">+ Agregar otro elemento de los 28+...</option>
                              {elementsCatalog.map((el) => (
                                <option key={el.id} value={el.id}>
                                  {el.name} ({el.pack})
                                </option>
                              ))}
                            </select>
                          </div>
                        )}
                      </div>
                    </div>
                  )}
                </div>

                {/* Right: Live Remotion Preview Player with Safe Zone Overlay */}
                <div className="lg:col-span-5 sticky top-2">
                  <div className="p-4 rounded-3xl glass-panel border border-white/15 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-white flex items-center gap-1.5">
                        <Film className="w-4 h-4 text-cyan-400" /> Preview Multi-Modo en Vivo
                      </span>
                      <span className="text-[10px] font-mono text-emerald-300 bg-emerald-500/15 px-2 py-0.5 rounded-full border border-emerald-500/30">
                        {activeArInfo.width}×{activeArInfo.height} ({activeArInfo.id})
                      </span>
                    </div>

                    <div className="mx-auto max-w-[340px] rounded-3xl overflow-hidden bg-black border border-white/10">
                      <Player
                        component={ViralComposition}
                        inputProps={playerInputProps}
                        durationInFrames={totalFrames}
                        fps={fps}
                        compositionWidth={activeArInfo.width}
                        compositionHeight={activeArInfo.height}
                        controls
                        loop
                        style={{
                          width: '100%',
                          aspectRatio: `${activeArInfo.width} / ${activeArInfo.height}`
                        }}
                      />
                    </div>

                    <button
                      type="button"
                      disabled={isApplyingStoryboard}
                      onClick={handleSendToStage6Timeline}
                      className="w-full py-2.5 rounded-2xl glass-button-primary text-xs font-bold flex items-center justify-center gap-2"
                    >
                      <Send className="w-4 h-4" />
                      <span>
                        {isApplyingStoryboard
                          ? 'Guardando y Sincronizando...'
                          : 'Enviar al Timeline (Etapa 6) y Renderizar'}
                      </span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
