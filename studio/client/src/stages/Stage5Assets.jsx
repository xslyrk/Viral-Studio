import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  Volume2,
  Upload,
  Play,
  Pause,
  CheckCircle2,
  Sparkles,
  Bot,
  Sliders,
  FileAudio,
  Trash2,
  ArrowRight,
  Search,
  Check
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';

export default function Stage5Assets({
  project,
  onUpdateProject,
  onProjectSynced,
  onNextStage
}) {
  const assetsInventory = project.assetsInventory || {
    creativePrompt: 'Estilo minimalista oscuro, tecnología de punta, clics mecánicos secos y whooshes limpios',
    autonomousFeatures: {
      realSfx: true,
      earshot: true,
      autoBackgrounds: true
    },
    uploadedAssets: [],
    inheritedAssets: [],
    selectedSfx: []
  };

  const inheritedAssets = assetsInventory.inheritedAssets || [];
  const activeVideo = project.activeVideo || {};
  const canSaveToTarget = activeVideo.targetType === 'product' || activeVideo.targetType === 'service';
  const [uploadScope, setUploadScope] = useState(canSaveToTarget ? activeVideo.targetType : 'video');

  const [sfxList, setSfxList] = useState([]);
  const [sfxPacks, setSfxPacks] = useState([]);
  const [sfxAesthetics, setSfxAesthetics] = useState([]);
  const [sfxIntents, setSfxIntents] = useState([]);
  const [sfxTotal, setSfxTotal] = useState(936);
  const [realLibCount, setRealLibCount] = useState(0);
  const [selectedPack, setSelectedPack] = useState('all');
  const [selectedAesthetic, setSelectedAesthetic] = useState('all');
  const [selectedIntent, setSelectedIntent] = useState('all');
  const [exclude8bit, setExclude8bit] = useState(true);
  const [sfxQuery, setSfxQuery] = useState('');
  const [assignSceneIdx, setAssignSceneIdx] = useState(0);
  const [playingSfxUrl, setPlayingSfxUrl] = useState(null);
  const [isHarmonizing, setIsHarmonizing] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const audioPlayerRef = React.useRef(null);

  useEffect(() => {
    loadSfx();
  }, [selectedPack, selectedAesthetic, selectedIntent, exclude8bit, sfxQuery]);

  const loadSfx = async () => {
    try {
      const res = await api.getSfx({
        pack: selectedPack,
        aesthetic: selectedAesthetic,
        intent: selectedIntent,
        exclude8bit: exclude8bit ? 'true' : 'false',
        q: sfxQuery
      });
      setSfxList(res.items || []);
      setSfxPacks(res.packs || []);
      setSfxAesthetics(res.aestheticCategories || []);
      setSfxIntents(res.intents || []);
      setSfxTotal(res.total || 936);
      setRealLibCount(res.realLibraryCount || 0);
    } catch (err) {
      console.warn('SFX load error:', err);
    }
  };

  const handleReindexSfx = async () => {
    try {
      const res = await api.reindexSfx();
      await loadSfx();
      toast.success(`Banco sonoro actualizado: ${res.total} sonidos (${res.realLibraryCount || 0} grabaciones reales)`);
    } catch (err) {
      toast.error(`Error al re-escanear SFX: ${err.message}`);
    }
  };

  const handleHarmonizeAllSfx = async () => {
    if (!project?.id) return;
    setIsHarmonizing(true);
    try {
      const res = await api.harmonizeCompositionSfx(project.id, { scope: 'all', force: true });
      if (res.project) onUpdateProject(res.project);
      toast.success('Sonidos armonizados con el Design System y rol narrativo (sin 8-bit)');
    } catch (err) {
      toast.error(`Error al armonizar sonidos: ${err.message}`);
    } finally {
      setIsHarmonizing(false);
    }
  };

  const handleCreativePromptChange = (val) => {
    const updated = {
      ...project,
      assetsInventory: {
        ...assetsInventory,
        creativePrompt: val
      }
    };
    onUpdateProject(updated);
  };

  const handleToggleAutonomous = (key) => {
    const currentVal = assetsInventory.autonomousFeatures?.[key] ?? true;
    const updated = {
      ...project,
      assetsInventory: {
        ...assetsInventory,
        autonomousFeatures: {
          ...assetsInventory.autonomousFeatures,
          [key]: !currentVal
        }
      }
    };
    onUpdateProject(updated);
  };

  const handleUploadAsset = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const toastId = toast.loading('Subiendo recurso clave a assets/...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.uploadAsset(project.id, formData, {
        scope: uploadScope,
        targetId: uploadScope === 'product' || uploadScope === 'service' ? activeVideo.targetId : ''
      });
      toast.success(`Recurso "${file.name}" guardado`, { id: toastId });
      if (res.project && onProjectSynced) {
        onProjectSynced(res.project);
      } else {
        const p = await api.getProject(project.id);
        onUpdateProject(p.project);
      }
    } catch (err) {
      toast.error(`Error al subir archivo: ${err.message}`, { id: toastId });
    } finally {
      setIsUploading(false);
    }
  };

  const handlePlaySound = (url) => {
    if (playingSfxUrl === url) {
      audioPlayerRef.current?.pause();
      setPlayingSfxUrl(null);
    } else {
      setPlayingSfxUrl(url);
      if (audioPlayerRef.current) {
        audioPlayerRef.current.src = url;
        audioPlayerRef.current.play();
      }
    }
  };

  const handleAssignSfxToScene = (sfxRelPath, sceneIdx = 0) => {
    const scriptScenes = project.script?.scenes ? [...project.script.scenes] : [];
    const storyboardScenes = project.composition?.storyboardScenes
      ? [...project.composition.storyboardScenes]
      : [];

    if (scriptScenes[sceneIdx]) {
      scriptScenes[sceneIdx] = {
        ...scriptScenes[sceneIdx],
        sfx: sfxRelPath,
        sfxManual: true
      };
    }
    if (storyboardScenes[sceneIdx]) {
      storyboardScenes[sceneIdx] = {
        ...storyboardScenes[sceneIdx],
        sfx: sfxRelPath,
        sfxManual: true
      };
    }

    if (scriptScenes[sceneIdx] || storyboardScenes[sceneIdx]) {
      const updated = {
        ...project,
        ...(scriptScenes.length > 0 ? { script: { ...project.script, scenes: scriptScenes } } : {}),
        ...(storyboardScenes.length > 0
          ? { composition: { ...project.composition, storyboardScenes } }
          : {})
      };
      onUpdateProject(updated);
      toast.success(`SFX "${sfxRelPath}" asignado a la Escena ${sceneIdx + 1}`);
    }
  };

  const uploaded = assetsInventory.uploadedAssets || [];

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Hidden audio element for preview */}
      <audio
        ref={audioPlayerRef}
        onEnded={() => setPlayingSfxUrl(null)}
      />

      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl glass-panel">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-semibold mb-2">
            <Volume2 className="w-3.5 h-3.5" /> Etapa 5 • Inventario Inteligente de Assets & SFX
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Dirección Sonora & Piloto Automático con Real SFX y Earshot
          </h2>
          <p className="text-xs text-white/60 mt-1 max-w-xl">
            Sube el producto o logo, describe el tono y activa las facultades autónomas para que el sistema sincronice más de 900 efectos reales con microsegundos de precisión.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Left Column: Creative Prompt & Autonomous Checklist & Upload */}
        <div className="lg:col-span-6 space-y-6">
          {/* Creative Direction Prompt */}
          <div className="p-6 rounded-3xl glass-panel space-y-3">
            <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-400" /> Prompt de Dirección Creativa
            </h3>
            <p className="text-xs text-white/50">
              Describe la atmósfera audiovisual y acústica para guiar la sonorización y fondos:
            </p>
            <textarea
              rows={4}
              value={assetsInventory.creativePrompt || ''}
              onChange={(e) => handleCreativePromptChange(e.target.value)}
              placeholder="Ej. Estilo minimalista oscuro, tecnología de punta, clics mecánicos secos, whooshes de aire limpios y transiciones fluidas..."
              className="w-full px-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500 resize-none leading-relaxed"
            />
          </div>

          {/* Autonomous Features Checklist */}
          <div className="p-6 rounded-3xl glass-panel space-y-4">
            <div className="flex items-center justify-between border-b border-white/5 pb-2">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                <Bot className="w-4 h-4 text-blue-400" /> Facultades Creativas Autónomas
              </h3>
              <span className="text-[10px] text-green-400 bg-green-950/40 px-2 py-0.5 rounded font-mono border border-green-500/20">
                PILOTO AUTOMÁTICO
              </span>
            </div>

            <div className="space-y-3">
              {/* Feature 1: Real SFX */}
              <label
                onClick={() => handleToggleAutonomous('realSfx')}
                className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-white/15 cursor-pointer transition-all"
              >
                <input
                  type="checkbox"
                  checked={assetsInventory.autonomousFeatures?.realSfx ?? true}
                  onChange={() => {}}
                  className="mt-0.5 rounded text-blue-500 focus:ring-0"
                />
                <div>
                  <div className="text-xs font-semibold text-white">
                    Auto-sincronizar efectos de sonido con Real SFX (936 sonidos reales)
                  </div>
                  <p className="text-[11px] text-white/50 mt-0.5 leading-snug">
                    Detecta cortes de escena y elementos en Remotion e inserta whooshes, clicks y risers con precisión de fotograma y ducking de volumen sobre la voz.
                  </p>
                </div>
              </label>

              {/* Feature 2: Earshot */}
              <label
                onClick={() => handleToggleAutonomous('earshot')}
                className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-white/15 cursor-pointer transition-all"
              >
                <input
                  type="checkbox"
                  checked={assetsInventory.autonomousFeatures?.earshot ?? true}
                  onChange={() => {}}
                  className="mt-0.5 rounded text-blue-500 focus:ring-0"
                />
                <div>
                  <div className="text-xs font-semibold text-white">
                    Auditar balance espectral y volumen con Earshot
                  </div>
                  <p className="text-[11px] text-white/50 mt-0.5 leading-snug">
                    Analiza en CPU la línea de tiempo sonora del video, midiendo LUFS y silencios para garantizar nitidez acústica.
                  </p>
                </div>
              </label>

              {/* Feature 3: Auto-backgrounds */}
              <label
                onClick={() => handleToggleAutonomous('autoBackgrounds')}
                className="flex items-start gap-3 p-3.5 rounded-2xl bg-white/[0.02] border border-white/5 hover:border-white/15 cursor-pointer transition-all"
              >
                <input
                  type="checkbox"
                  checked={assetsInventory.autonomousFeatures?.autoBackgrounds ?? true}
                  onChange={() => {}}
                  className="mt-0.5 rounded text-blue-500 focus:ring-0"
                />
                <div>
                  <div className="text-xs font-semibold text-white">
                    Generar fondos y recursos respetando la identidad del producto
                  </div>
                  <p className="text-[11px] text-white/50 mt-0.5 leading-snug">
                    Adapta la paleta de iluminación y desenfoques gaussianos al color dominante del logo o foto subida.
                  </p>
                </div>
              </label>
            </div>
          </div>

          {/* Inherited Brand / Product / Service Assets */}
          {inheritedAssets.length > 0 && (
            <div className="p-6 rounded-3xl glass-panel space-y-3 border border-cyan-500/20">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                  Fotos Heredadas ({inheritedAssets.length})
                </h3>
                <span className="text-[10px] text-cyan-300 bg-cyan-500/15 px-2 py-0.5 rounded-full border border-cyan-500/30">
                  Reutilizables
                </span>
              </div>
              <p className="text-[11px] text-white/50">
                Disponibles automáticamente desde la Ficha de Marca y del {activeVideo.targetType === 'service' ? 'Servicio' : 'Producto'}:
              </p>
              <div className="grid grid-cols-3 gap-2.5">
                {inheritedAssets.map((a) => (
                  <div key={a.id} className="p-2 rounded-xl bg-black/40 border border-white/10 space-y-1">
                    {a.mimetype?.startsWith('image/') && (
                      <img src={a.url} alt={a.name} className="w-full h-16 object-cover rounded-lg" />
                    )}
                    <div className="text-[11px] font-medium text-white truncate">{a.name}</div>
                    <div className="text-[9px] text-cyan-300/80 truncate">{a.scopeLabel}</div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Key Product / Video Assets Upload */}
          <div className="p-6 rounded-3xl glass-panel space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white uppercase tracking-wider">
                Recursos de este Video ({uploaded.length})
              </h3>
              <select
                value={uploadScope}
                onChange={(e) => setUploadScope(e.target.value)}
                className="px-2.5 py-1 rounded-xl bg-black/50 border border-white/15 text-[11px] text-white/85 focus:outline-none"
                title="Dónde guardar los nuevos archivos subidos"
              >
                <option value="video" className="bg-zinc-950">Solo para este video</option>
                {canSaveToTarget && (
                  <option value={activeVideo.targetType} className="bg-zinc-950">
                    Guardar en {activeVideo.targetType === 'product' ? 'Producto' : 'Servicio'} (reutilizable)
                  </option>
                )}
                <option value="brand" className="bg-zinc-950">Guardar en Marca (global)</option>
              </select>
            </div>

            <div className="border-2 border-dashed border-white/15 rounded-2xl p-6 text-center hover:border-white/30 transition-all bg-white/[0.02]">
              <Upload className="w-8 h-8 text-white/30 mx-auto mb-2" />
              <input
                type="file"
                id="asset-upload-input"
                accept="image/*,video/*"
                onChange={handleUploadAsset}
                className="hidden"
              />
              <label htmlFor="asset-upload-input" className="cursor-pointer text-xs text-blue-400 font-semibold block">
                {isUploading ? 'Subiendo recurso...' : 'Arrastra o haz clic para subir foto del producto, logo o video de apoyo'}
              </label>
              <span className="text-[10px] text-white/40 mt-1 block">PNG, JPG, WEBP, MP4</span>
            </div>

            {uploaded.length > 0 && (
              <div className="grid grid-cols-3 gap-3">
                {uploaded.map((a) => (
                  <div key={a.id} className="p-2.5 rounded-xl bg-black/40 border border-white/5 flex flex-col justify-between">
                    {a.mimetype?.startsWith('image/') && (
                      <img src={a.url} alt={a.name} className="w-full h-16 object-cover rounded-lg mb-1" />
                    )}
                    <span className="text-xs font-medium text-white truncate">{a.name}</span>
                    <span className="text-[10px] text-white/40 font-mono mt-1">{(a.size / 1024).toFixed(0)} KB</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Unified Real SFX & Aesthetic Classifier Browser */}
        <div className="lg:col-span-6 space-y-4">
          <div className="p-6 rounded-3xl glass-panel space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/5 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <FileAudio className="w-4 h-4 text-cyan-400" /> Banco Unificado SFX ({sfxTotal})
                </h3>
                <p className="text-xs text-white/50">
                  Clasificado por estética material e intención · {realLibCount > 0 ? `${realLibCount} reales en Referencias/SFX` : 'Puedes sumar WAV/MP3 en Referencias/SFX/'}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleReindexSfx}
                  className="px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-[11px] text-white/75"
                  title="Re-escanear carpeta Referencias/SFX y packs uisfx"
                >
                  Re-escanear
                </button>
                <button
                  type="button"
                  disabled={isHarmonizing}
                  onClick={handleHarmonizeAllSfx}
                  className="px-2.5 py-1.5 rounded-xl bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-500/40 text-[11px] font-semibold text-cyan-200 flex items-center gap-1 disabled:opacity-50"
                >
                  <Sparkles className="w-3 h-3" /> {isHarmonizing ? 'Armonizando...' : 'Auto-Asignar sin 8-bit'}
                </button>
              </div>
            </div>

            {/* Unified Filters: Search + Aesthetic + Narrative Intent + 8-bit exclusion */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-white/40 absolute left-2.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={sfxQuery}
                  onChange={(e) => setSfxQuery(e.target.value)}
                  placeholder="Buscar whoosh, drop, glass..."
                  className="w-full pl-8 pr-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <select
                value={selectedAesthetic}
                onChange={(e) => {
                  setSelectedAesthetic(e.target.value);
                  setSelectedPack('all');
                }}
                className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="all" className="bg-zinc-950">Todas las Estéticas</option>
                {sfxAesthetics.filter((a) => !exclude8bit || a !== 'Retro / 8-bit').map((a) => (
                  <option key={a} value={a} className="bg-zinc-950">{a}</option>
                ))}
              </select>
              <select
                value={selectedIntent}
                onChange={(e) => setSelectedIntent(e.target.value)}
                className="px-2.5 py-1.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="all" className="bg-zinc-950">Todo Uso Narrativo</option>
                {sfxIntents.map((i) => (
                  <option key={i.id} value={i.id} className="bg-zinc-950">{i.label}</option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <label className="flex items-center gap-1.5 text-white/65 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={exclude8bit}
                  onChange={(e) => setExclude8bit(e.target.checked)}
                  className="accent-cyan-400 rounded"
                />
                Ocultar sonidos estilo 8-bit / Retro (Zen, Arcade)
              </label>
              {(project.script?.scenes || []).length > 0 && (
                <div className="flex items-center gap-1.5">
                  <span className="text-white/45">Asignar a:</span>
                  <select
                    value={assignSceneIdx}
                    onChange={(e) => setAssignSceneIdx(Number(e.target.value))}
                    className="px-2 py-1 rounded-lg bg-black/50 border border-white/10 text-[11px] text-cyan-300"
                  >
                    {(project.script?.scenes || []).map((sc, idx) => (
                      <option key={sc.id || idx} value={idx} className="bg-zinc-950">
                        Escena {idx + 1}: {sc.name || sc.label || 'Bloque'}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {/* Pack Selector Pills */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-2">
              <button
                onClick={() => setSelectedPack('all')}
                className={`px-3 py-1 rounded-xl text-xs font-medium transition-all shrink-0 border ${
                  selectedPack === 'all'
                    ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 font-semibold'
                    : 'bg-white/[0.03] border-white/5 text-white/50 hover:text-white'
                }`}
              >
                Todos
              </button>
              {sfxPacks
                .filter((p) => !exclude8bit || !p.isRetro8Bit)
                .map((p) => (
                  <button
                    key={p.name}
                    onClick={() => setSelectedPack(p.name)}
                    title={p.character}
                    className={`px-3 py-1 rounded-xl text-xs font-medium transition-all shrink-0 border ${
                      selectedPack === p.name
                        ? 'bg-cyan-500/20 border-cyan-500/50 text-cyan-300 font-semibold'
                        : 'bg-white/[0.03] border-white/5 text-white/50 hover:text-white'
                    }`}
                  >
                    {p.label || p.name} ({p.count})
                  </button>
                ))}
            </div>

            {/* SFX List with Audition Button */}
            <div className="max-h-96 overflow-y-auto space-y-2 pr-1">
              {sfxList.map((sound) => {
                const isPlayingThis = playingSfxUrl === sound.previewUrl;

                return (
                  <div
                    key={sound.id}
                    className="p-3 rounded-2xl bg-black/40 border border-white/5 hover:border-cyan-500/30 transition-all flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        onClick={() => handlePlaySound(sound.previewUrl)}
                        className={`p-2 rounded-full transition-colors shrink-0 ${
                          isPlayingThis
                            ? 'bg-cyan-500 text-black'
                            : 'bg-white/5 hover:bg-white/10 text-cyan-400'
                        }`}
                        title="Audicionar sonido"
                      >
                        {isPlayingThis ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      </button>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs font-semibold text-white capitalize">
                            {sound.name.replace(/[-_]/g, ' ')}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-[9px] text-cyan-300">
                            {sound.aestheticCategory}
                          </span>
                          <span className="px-1.5 py-0.5 rounded bg-white/5 text-[9px] text-white/60">
                            {sound.intentLabel}
                          </span>
                        </div>
                        <div className="text-[10px] text-white/40 font-mono truncate">
                          {sound.packLabel} · {sound.relPath}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        onClick={() => handleAssignSfxToScene(sound.relPath, assignSceneIdx)}
                        className="px-2.5 py-1.5 rounded-lg bg-cyan-500/15 hover:bg-cyan-500/30 border border-cyan-500/30 text-cyan-300 text-[10px] font-semibold"
                        title={`Asignar a Escena ${assignSceneIdx + 1}`}
                      >
                        Usar en Esc. {assignSceneIdx + 1}
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Navigation */}
      <div className="pt-4 border-t border-white/10 flex items-center justify-between">
        <span className="text-xs text-white/40">
          Modo autónomo activado: Real SFX insertará y ajustará volúmenes en el render final.
        </span>
        <button
          onClick={onNextStage}
          className="px-5 py-2.5 rounded-2xl glass-button-primary text-xs font-bold flex items-center gap-2"
        >
          <span>Avanzar a Composición & Storyboard</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
