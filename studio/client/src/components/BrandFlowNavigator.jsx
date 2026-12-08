import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  Plus,
  ArrowRight,
  ArrowLeft,
  Package,
  Briefcase,
  Lightbulb,
  Film,
  FileText,
  Upload,
  Trash2,
  X,
  Check,
  Sprout,
  MessageCircle,
  Award,
  Rocket,
  Building2,
  Layers,
  Image as ImageIcon,
  Edit3,
  Clock,
  FolderKanban,
  Zap,
  RefreshCw,
  Play
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';

const OBJECTIVE_UI = {
  awareness: {
    icon: Sprout,
    gradient: 'from-emerald-500/20 via-teal-500/10 to-transparent',
    border: 'border-emerald-500/35 hover:border-emerald-400/70',
    badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    iconBox: 'bg-emerald-500/20 text-emerald-300'
  },
  interaction: {
    icon: MessageCircle,
    gradient: 'from-cyan-500/20 via-blue-500/10 to-transparent',
    border: 'border-cyan-500/35 hover:border-cyan-400/70',
    badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    iconBox: 'bg-cyan-500/20 text-cyan-300'
  },
  authority: {
    icon: Award,
    gradient: 'from-violet-500/20 via-indigo-500/10 to-transparent',
    border: 'border-violet-500/35 hover:border-violet-400/70',
    badge: 'bg-violet-500/20 text-violet-300 border-violet-500/40',
    iconBox: 'bg-violet-500/20 text-violet-300'
  },
  conversion: {
    icon: Rocket,
    gradient: 'from-amber-500/20 via-orange-500/10 to-transparent',
    border: 'border-amber-500/35 hover:border-amber-400/70',
    badge: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    iconBox: 'bg-amber-500/20 text-amber-300'
  }
};

function BrandCoreModal({ project, isOpen, onClose, onProjectUpdated }) {
  const core = project?.brandCore || {};
  const msg = core.brandMessage || {};

  const [brandName, setBrandName] = useState(core.brandName || project?.name || '');
  const [brandDescription, setBrandDescription] = useState(core.brandDescription || '');
  const [why, setWhy] = useState(msg.why || '');
  const [coreMessage, setCoreMessage] = useState(msg.coreMessage || '');
  const [mission, setMission] = useState(msg.mission || '');
  const [vision, setVision] = useState(msg.vision || '');
  const [valuesText, setValuesText] = useState((msg.values || []).join(', '));
  const [voicePersonality, setVoicePersonality] = useState(msg.voicePersonality || '');
  const [commonEnemy, setCommonEnemy] = useState(msg.commonEnemy || '');
  const [pillarsText, setPillarsText] = useState((msg.pillars || []).join('\n'));
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);

  if (!isOpen || !project) return null;

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      const res = await api.updateBrandCore(project.id, {
        brandName: brandName.trim() || project.name,
        brandDescription: brandDescription.trim(),
        brandMessage: {
          ...msg,
          why: why.trim(),
          coreMessage: coreMessage.trim(),
          mission: mission.trim(),
          vision: vision.trim(),
          values: valuesText.split(',').map((s) => s.trim()).filter(Boolean),
          voicePersonality: voicePersonality.trim(),
          commonEnemy: commonEnemy.trim(),
          pillars: pillarsText.split('\n').map((s) => s.trim()).filter(Boolean)
        }
      });
      onProjectUpdated(res.project);
      toast.success('Ficha base de la marca actualizada');
      onClose();
    } catch (err) {
      toast.error(`Error guardando marca: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadBrandAsset = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    const toastId = toast.loading('Subiendo asset general de la marca...');
    try {
      const formData = new FormData();
      formData.append('file', file);
      const res = await api.uploadAsset(project.id, formData, { scope: 'brand' });
      if (res.project) onProjectUpdated(res.project);
      toast.success(`Asset "${file.name}" guardado en la marca`, { id: toastId });
    } catch (err) {
      toast.error(`Error subiendo asset: ${err.message}`, { id: toastId });
    } finally {
      setIsUploading(false);
    }
  };

  const brandAssets = project?.brandCore?.assets || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-3xl max-h-[90vh] overflow-y-auto rounded-3xl glass-panel border border-white/15 p-6 sm:p-8 relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-6">
          <div className="p-2.5 rounded-2xl bg-violet-500/20 text-violet-300">
            <Building2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">Ficha Base de Marca • {project.name}</h2>
            <p className="text-xs text-white/55">
              Todo video nuevo hereda esta identidad base. Modificar un video concreto en Etapa 1 no altera esta ficha salvo que lo reemplaces.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-white/70 uppercase mb-1">Nombre de Marca / Proyecto</label>
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-white/70 uppercase mb-1">Personalidad y Tono de Voz</label>
              <input
                type="text"
                value={voicePersonality}
                onChange={(e) => setVoicePersonality(e.target.value)}
                placeholder="Ej. Cercana, clara, educativa y sin promesas vacías"
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-white/70 uppercase mb-1">Descripción General de la Marca</label>
            <textarea
              rows={2}
              value={brandDescription}
              onChange={(e) => setBrandDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-violet-300 uppercase mb-1">El Por Qué (Causa Central)</label>
              <textarea
                rows={3}
                value={why}
                onChange={(e) => setWhy(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-violet-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-blue-300 uppercase mb-1">Mensaje Central</label>
              <textarea
                rows={3}
                value={coreMessage}
                onChange={(e) => setCoreMessage(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-emerald-300 uppercase mb-1">Misión</label>
              <textarea
                rows={2}
                value={mission}
                onChange={(e) => setMission(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-cyan-300 uppercase mb-1">Visión</label>
              <textarea
                rows={2}
                value={vision}
                onChange={(e) => setVision(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-amber-300 uppercase mb-1">Valores (separados por coma)</label>
              <input
                type="text"
                value={valuesText}
                onChange={(e) => setValuesText(e.target.value)}
                placeholder="Transparencia, Evidencia, Cercanía..."
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-amber-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-rose-300 uppercase mb-1">Enemigo Común</label>
              <input
                type="text"
                value={commonEnemy}
                onChange={(e) => setCommonEnemy(e.target.value)}
                placeholder="Contra qué prácticas o mitos lucha la marca"
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-rose-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-white/70 uppercase mb-1">Pilares Narrativos (uno por línea)</label>
            <textarea
              rows={3}
              value={pillarsText}
              onChange={(e) => setPillarsText(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-blue-500"
            />
          </div>

          {/* Reusable Brand Assets */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <ImageIcon className="w-4 h-4 text-cyan-400" /> Fotos y Assets Globales de Marca ({brandAssets.length})
              </span>
              <label className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold cursor-pointer flex items-center gap-1.5">
                <Upload className="w-3.5 h-3.5 text-blue-400" />
                <span>{isUploading ? 'Subiendo...' : 'Subir Foto / Logo'}</span>
                <input type="file" accept="image/*,video/*" onChange={handleUploadBrandAsset} className="hidden" />
              </label>
            </div>
            {brandAssets.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
                {brandAssets.map((a) => (
                  <div key={a.id} className="p-2 rounded-xl bg-black/40 border border-white/10 text-center">
                    {a.mimetype?.startsWith('image/') && (
                      <img src={a.url} alt={a.name} className="w-full h-14 object-cover rounded-lg mb-1" />
                    )}
                    <div className="text-[10px] text-white/80 truncate">{a.name}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl glass-button-secondary text-xs font-semibold">
              Cancelar
            </button>
            <button type="submit" disabled={isSaving} className="px-5 py-2 rounded-xl glass-button-primary text-xs font-bold">
              {isSaving ? 'Guardando...' : 'Guardar Ficha de Marca'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function CatalogItemModal({ project, type, item, isOpen, onClose, onProjectUpdated }) {
  const isService = type === 'services';
  const [name, setName] = useState(item?.name || '');
  const [description, setDescription] = useState(item?.description || '');
  const [uniqueMechanism, setUniqueMechanism] = useState(item?.uniqueMechanism || '');
  const [benefitsText, setBenefitsText] = useState((item?.benefits || []).join('\n'));
  const [painsText, setPainsText] = useState((item?.targetPains || []).join('\n'));
  const [includeRulesText, setIncludeRulesText] = useState((item?.rules?.include || []).join('\n'));
  const [avoidRulesText, setAvoidRulesText] = useState((item?.rules?.avoid || []).join('\n'));
  const [isSaving, setIsSaving] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [savedItemId, setSavedItemId] = useState(item?.id || null);

  if (!isOpen || !project) return null;

  const liveItem =
    (isService ? project.catalog?.services : project.catalog?.products)?.find(
      (x) => x.id === (savedItemId || item?.id)
    ) || item;

  const handleSave = async (e) => {
    e.preventDefault();
    if (!name.trim()) {
      toast.error('Escribe un nombre');
      return;
    }
    setIsSaving(true);
    try {
      const res = await api.saveCatalogItem(project.id, isService ? 'services' : 'products', {
        id: savedItemId || item?.id,
        name: name.trim(),
        description: description.trim(),
        uniqueMechanism: uniqueMechanism.trim(),
        benefits: benefitsText.split('\n').map((s) => s.trim()).filter(Boolean),
        targetPains: painsText.split('\n').map((s) => s.trim()).filter(Boolean),
        rules: {
          include: includeRulesText.split('\n').map((s) => s.trim()).filter(Boolean),
          avoid: avoidRulesText.split('\n').map((s) => s.trim()).filter(Boolean)
        }
      });
      setSavedItemId(res.item?.id);
      onProjectUpdated(res.project);
      toast.success(`${isService ? 'Servicio' : 'Producto'} guardado con éxito`);
      onClose();
    } catch (err) {
      toast.error(`Error guardando ficha: ${err.message}`);
    } finally {
      setIsSaving(false);
    }
  };

  const handleUploadItemAsset = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    let targetId = savedItemId || item?.id;
    setIsUploading(true);
    const toastId = toast.loading('Subiendo foto/asset permanente...');
    try {
      // If creating a new item, save it first so it gets an ID
      if (!targetId) {
        const created = await api.saveCatalogItem(project.id, isService ? 'services' : 'products', {
          name: name.trim() || (isService ? 'Nuevo Servicio' : 'Nuevo Producto'),
          description: description.trim(),
          uniqueMechanism: uniqueMechanism.trim()
        });
        targetId = created.item.id;
        setSavedItemId(targetId);
        onProjectUpdated(created.project);
      }

      const formData = new FormData();
      formData.append('file', file);
      const res = await api.uploadAsset(project.id, formData, {
        scope: isService ? 'service' : 'product',
        targetId
      });
      if (res.project) onProjectUpdated(res.project);
      toast.success(`"${file.name}" guardado en la ficha para todos sus videos`, { id: toastId });
    } catch (err) {
      toast.error(`Error subiendo archivo: ${err.message}`, { id: toastId });
    } finally {
      setIsUploading(false);
    }
  };

  const assets = liveItem?.assets || [];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl glass-panel border border-white/15 p-6 sm:p-8 relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-center gap-3 mb-5">
          <div className={`p-2.5 rounded-2xl ${isService ? 'bg-cyan-500/20 text-cyan-300' : 'bg-blue-500/20 text-blue-300'}`}>
            {isService ? <Briefcase className="w-6 h-6" /> : <Package className="w-6 h-6" />}
          </div>
          <div>
            <h2 className="text-xl font-bold text-white">
              {item ? `Ficha de ${isService ? 'Servicio' : 'Producto'}: ${item.name}` : `Nuevo ${isService ? 'Servicio' : 'Producto'}`}
            </h2>
            <p className="text-xs text-white/55">
              Define su información y fotos una sola vez; se cargarán automáticamente en cada video nuevo.
            </p>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-white/70 uppercase mb-1">Nombre</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={isService ? 'Ej. Asesoría Personalizada' : 'Ej. Colágeno RENÖVA+'}
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-white/70 uppercase mb-1">Descripción</label>
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-violet-300 uppercase mb-1">Mecanismo Único (Cómo funciona)</label>
            <textarea
              rows={2}
              value={uniqueMechanism}
              onChange={(e) => setUniqueMechanism(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-violet-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-emerald-300 uppercase mb-1">Beneficios (uno por línea)</label>
              <textarea
                rows={3}
                value={benefitsText}
                onChange={(e) => setBenefitsText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-emerald-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-amber-300 uppercase mb-1">Dolores que Resuelve (uno por línea)</label>
              <textarea
                rows={3}
                value={painsText}
                onChange={(e) => setPainsText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-amber-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-bold text-green-300 uppercase mb-1">Reglas a Incluir (por línea)</label>
              <textarea
                rows={2}
                value={includeRulesText}
                onChange={(e) => setIncludeRulesText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-green-500"
              />
            </div>
            <div>
              <label className="block text-[11px] font-bold text-red-300 uppercase mb-1">Prohibido / Meta Ads (por línea)</label>
              <textarea
                rows={2}
                value={avoidRulesText}
                onChange={(e) => setAvoidRulesText(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/40 border border-white/10 text-xs text-white resize-none focus:outline-none focus:border-red-500"
              />
            </div>
          </div>

          {/* Reusable Photos / Assets */}
          <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-white flex items-center gap-1.5">
                  <ImageIcon className="w-4 h-4 text-blue-400" /> Fotos y Clips Reutilizables ({assets.length})
                </span>
                <p className="text-[10px] text-white/45">Se heredan automáticamente en Etapa 5 de todos sus videos.</p>
              </div>
              <label className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold cursor-pointer flex items-center gap-1.5 shrink-0">
                <Upload className="w-3.5 h-3.5 text-blue-400" />
                <span>{isUploading ? 'Subiendo...' : 'Subir Foto / Video'}</span>
                <input type="file" accept="image/*,video/*" onChange={handleUploadItemAsset} className="hidden" />
              </label>
            </div>
            {assets.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {assets.map((a) => (
                  <div key={a.id} className="p-2 rounded-xl bg-black/40 border border-white/10">
                    {a.mimetype?.startsWith('image/') && (
                      <img src={a.url} alt={a.name} className="w-full h-16 object-cover rounded-lg mb-1" />
                    )}
                    <div className="text-[10px] text-white/80 truncate">{a.name}</div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl glass-button-secondary text-xs font-semibold">
              Cancelar
            </button>
            <button type="submit" disabled={isSaving} className="px-5 py-2 rounded-xl glass-button-primary text-xs font-bold">
              {isSaving ? 'Guardando...' : 'Guardar Ficha'}
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

function CreateVideoModal({
  isOpen,
  onClose,
  project,
  objectiveBp,
  targetType,
  targetItem,
  narrativeStructures,
  formats,
  onCreated
}) {
  const sweetSpotDur = objectiveBp?.durationRange?.sweetSpot || 30;
  const defaultDur =
    project?.brandCore?.contentRadar?.targetDurationMode === 'fixed'
      ? Number(project?.brandCore?.contentRadar?.targetDurationSeconds) || sweetSpotDur
      : sweetSpotDur;
  const [title, setTitle] = useState('');
  const [structureId, setStructureId] = useState(objectiveBp?.defaultStructureId || '3.3');
  const [formatId, setFormatId] = useState(objectiveBp?.defaultFormatId || '2.1');
  const [templateId, setTemplateId] = useState('');
  const [targetDuration, setTargetDuration] = useState(defaultDur);
  const [productionMode, setProductionMode] = useState('motion-only');
  const [aspectRatio, setAspectRatio] = useState('9:16');
  const [avatarId, setAvatarId] = useState(project?.brandCore?.avatars?.[0]?.id || '');
  const [isCreating, setIsCreating] = useState(false);

  useEffect(() => {
    if (!isOpen || !objectiveBp) return;
    const nextSweet = objectiveBp?.durationRange?.sweetSpot || 30;
    const nextDur =
      project?.brandCore?.contentRadar?.targetDurationMode === 'fixed'
        ? Number(project?.brandCore?.contentRadar?.targetDurationSeconds) || nextSweet
        : nextSweet;
    setTargetDuration(nextDur);
    setStructureId(objectiveBp.defaultStructureId || '3.3');
    setFormatId(objectiveBp.defaultFormatId || '2.1');
    setAvatarId(project?.brandCore?.avatars?.[0]?.id || '');
  }, [isOpen, objectiveBp?.id]);

  if (!isOpen || !project || !objectiveBp) return null;

  const brandTemplates = project.brandTemplates || [];
  const avatars = project.brandCore?.avatars || [];
  const recommendedFormats = formats.filter((f) => (f.recommendedObjectives || []).includes(objectiveBp.id));
  const otherFormats = formats.filter((f) => !(f.recommendedObjectives || []).includes(objectiveBp.id));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const res = await api.createVideo(project.id, {
        title: title.trim() || `${targetItem?.name || project.name} — ${objectiveBp.name}`,
        objective: objectiveBp.id,
        targetType,
        targetId: targetItem?.id || null,
        narrativeStructureId: structureId,
        formatId,
        templateId: templateId || null,
        targetDuration: Math.max(10, Math.min(180, Number(targetDuration) || sweetSpotDur)),
        productionMode,
        aspectRatio,
        avatarId: productionMode === 'motion-only' ? '' : avatarId
      });
      toast.success('Video preconfigurado listo para producir');
      onCreated(res.project);
      onClose();
    } catch (err) {
      toast.error(`Error creando video: ${err.message}`);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
      <motion.div
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-xl max-h-[90vh] overflow-y-auto rounded-3xl glass-panel border border-white/15 p-6 sm:p-7 relative"
      >
        <button
          type="button"
          onClick={onClose}
          className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-5">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-300 text-[11px] font-bold mb-2">
            <Sparkles className="w-3 h-3" /> Preconfiguración Inteligente • {objectiveBp.name}
          </div>
          <h2 className="text-lg font-bold text-white">
            Nuevo Video {targetItem ? `de ${targetItem.name}` : 'de Contenido'}
          </h2>
          <p className="text-xs text-white/55 mt-0.5">
            {objectiveBp.brandWeight}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-bold text-white/70 uppercase mb-1">Nombre / Idea del Video</label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder={`Ej. ${targetItem?.name || project.name} — Mito vs Realidad (${objectiveBp.name})`}
              className="w-full px-3.5 py-2.5 rounded-xl bg-black/40 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold text-white/70 uppercase mb-1">
              Estructura Narrativa del Guión (.md Sección 3)
            </label>
            <select
              value={structureId}
              onChange={(e) => setStructureId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-black/60 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
            >
              {narrativeStructures.map((st) => {
                const isRec = (st.recommendedObjectives || []).includes(objectiveBp.id);
                return (
                  <option key={st.id} value={st.id} className="bg-zinc-950">
                    {st.id} {st.title} {isRec ? '★ Recomendada' : ''}
                  </option>
                );
              })}
            </select>
            <p className="text-[11px] text-white/45 mt-1">
              {narrativeStructures.find((s) => s.id === structureId)?.summary}
            </p>
          </div>

          <div>
            <label className="block text-[11px] font-bold text-white/70 uppercase mb-1">
              Formato Creativo Viral (.md Sección 2)
            </label>
            <select
              value={formatId}
              onChange={(e) => setFormatId(e.target.value)}
              className="w-full px-3 py-2.5 rounded-xl bg-black/60 border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
            >
              <optgroup label={`★ Recomendados para ${objectiveBp.name}`}>
                {recommendedFormats.map((f) => (
                  <option key={f.id} value={f.id} className="bg-zinc-950">
                    {f.id} {f.title} ({f.category})
                  </option>
                ))}
              </optgroup>
              <optgroup label="Otros formatos del .md">
                {otherFormats.map((f) => (
                  <option key={f.id} value={f.id} className="bg-zinc-950">
                    {f.id} {f.title} ({f.category})
                  </option>
                ))}
              </optgroup>
            </select>
          </div>

          {brandTemplates.length > 0 && (
            <div>
              <label className="block text-[11px] font-bold text-violet-300 uppercase mb-1">
                Plantilla de Marca (Opcional)
              </label>
              <select
                value={templateId}
                onChange={(e) => setTemplateId(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl bg-black/60 border border-white/10 text-xs text-white focus:outline-none focus:border-violet-500"
              >
                <option value="" className="bg-zinc-950">Base Principal de {project.name}</option>
                {brandTemplates.map((tpl) => (
                  <option key={tpl.id} value={tpl.id} className="bg-zinc-950">
                    Plantilla: {tpl.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-[11px] font-bold text-white/70 uppercase">
                Duración Objetivo del Video (Adaptativa por Objetivo)
              </label>
              <span className="text-[10px] font-mono text-cyan-300">
                ~{Math.round((Number(targetDuration) || sweetSpotDur) * 2.5)} palabras (2.5 pal/s)
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[22, 30, 35, 45, 60].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setTargetDuration(sec)}
                  className={`px-2.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                    Number(targetDuration) === sec
                      ? 'bg-cyan-600/30 border-cyan-400 text-cyan-100'
                      : 'bg-black/40 border-white/10 text-white/60 hover:text-white'
                  }`}
                >
                  {sec}s{sec === sweetSpotDur ? ' ★' : ''}
                </button>
              ))}
              <div className="flex items-center gap-1 ml-auto bg-black/50 border border-white/15 rounded-xl px-2.5 py-1">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                <input
                  type="number"
                  min={10}
                  max={180}
                  value={targetDuration}
                  onChange={(e) => setTargetDuration(e.target.value)}
                  className="w-12 bg-transparent text-xs font-mono text-white text-center focus:outline-none"
                />
                <span className="text-[10px] text-white/50">seg</span>
              </div>
            </div>
            {objectiveBp.durationRange && (
              <p className="text-[10px] text-cyan-200/75 mt-1.5">
                <strong>Rango óptimo para {objectiveBp.name}:</strong> {objectiveBp.durationRange.label} — {objectiveBp.durationRange.rationale}
              </p>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-black/35 border border-white/10">
            <div>
              <label className="block text-[11px] font-bold text-cyan-300 uppercase mb-1">
                Modo de Producción
              </label>
              <select
                value={productionMode}
                onChange={(e) => setProductionMode(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400"
              >
                <option value="motion-only" className="bg-zinc-950">100% Motion Graphics</option>
                <option value="hybrid" className="bg-zinc-950">Híbrido (Avatar + Motion)</option>
                <option value="avatar-only" className="bg-zinc-950">100% Avatar (UGC)</option>
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-emerald-300 uppercase mb-1">
                Aspect Ratio (Default 9:16)
              </label>
              <select
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-400"
              >
                <option value="9:16" className="bg-zinc-950">9:16 Vertical (Reels / TikTok / Shorts)</option>
                <option value="4:5" className="bg-zinc-950">4:5 Portrait (Feed IG / Ads)</option>
                <option value="1:1" className="bg-zinc-950">1:1 Cuadrado (Feed / LinkedIn)</option>
                <option value="16:9" className="bg-zinc-950">16:9 Horizontal (YouTube / Web)</option>
              </select>
            </div>

            {productionMode !== 'motion-only' && avatars.length > 0 && (
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-bold text-violet-300 uppercase mb-1">
                  Avatar Portavoz (Fija voz TTS y referencias)
                </label>
                <select
                  value={avatarId}
                  onChange={(e) => setAvatarId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-black/60 border border-white/10 text-xs text-white focus:outline-none focus:border-violet-400"
                >
                  {avatars.map((av) => (
                    <option key={av.id} value={av.id} className="bg-zinc-950">
                      {av.name} ({av.defaultVoice})
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl bg-blue-950/25 border border-blue-500/20 text-[11px] text-blue-200/80">
            <strong>Directriz preconfigurada:</strong> {objectiveBp.ctaGuidance}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 rounded-xl glass-button-secondary text-xs font-semibold">
              Cancelar
            </button>
            <button type="submit" disabled={isCreating} className="px-5 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>{isCreating ? 'Creando...' : 'Crear y Abrir en Flujo'}</span>
            </button>
          </div>
        </form>
      </motion.div>
    </div>
  );
}

export default function BrandFlowNavigator({
  navigationStep, // 'projects' | 'objectives' | 'catalog'
  setNavigationStep,
  projects,
  currentProject,
  selectedObjective,
  setSelectedObjective,
  catalogBranch, // 'product' | 'service' | 'content'
  setCatalogBranch,
  libraryBundle,
  onSelectBrandProject,
  onCreateBrandProject,
  onProjectUpdated,
  onOpenVideoInEditor
}) {
  const [newProjectName, setNewProjectName] = useState('');
  const [isCreatingProj, setIsCreatingProj] = useState(false);

  // Modals state
  const [brandModalProject, setBrandModalProject] = useState(null);
  const [catalogModalState, setCatalogModalState] = useState({ open: false, type: 'products', item: null });
  const [createVideoModalState, setCreateVideoModalState] = useState({ open: false, targetType: 'content', targetItem: null });
  const [inspectVideosTarget, setInspectVideosTarget] = useState(null); // { type, item }
  const [isAutopilotModalOpen, setIsAutopilotModalOpen] = useState(false);
  const [autopilotBatchCount, setAutopilotBatchCount] = useState(1);
  const [autopilotForcedObjective, setAutopilotForcedObjective] = useState('auto');
  const [selectedQueueIds, setSelectedQueueIds] = useState([]);
  const [autopilotYoutubeUrl, setAutopilotYoutubeUrl] = useState('');
  const [isScanningAutopilot, setIsScanningAutopilot] = useState(false);
  const [isMaterializingAutopilot, setIsMaterializingAutopilot] = useState(false);

  const objectiveBlueprints = libraryBundle?.objectiveBlueprints || [];
  const narrativeStructures = libraryBundle?.narrativeStructures || [];
  const formats = libraryBundle?.formats || [];

  const activeObjectiveBp =
    objectiveBlueprints.find((o) => o.id === selectedObjective) || objectiveBlueprints[0];

  const handleCreateProject = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) {
      toast.error('Escribe el nombre de la marca o proyecto');
      return;
    }
    setIsCreatingProj(true);
    try {
      await onCreateBrandProject(newProjectName.trim());
      setNewProjectName('');
    } finally {
      setIsCreatingProj(false);
    }
  };

  const handleSelectVideo = async (videoId) => {
    try {
      const res = await api.selectVideo(currentProject.id, videoId);
      onOpenVideoInEditor(res.project);
    } catch (err) {
      toast.error(`Error abriendo video: ${err.message}`);
    }
  };

  const handleDeleteVideo = async (e, videoId) => {
    e.stopPropagation();
    try {
      const res = await api.deleteVideo(currentProject.id, videoId);
      onProjectUpdated(res.project);
      toast.info('Video eliminado');
    } catch (err) {
      toast.error(`Error eliminando video: ${err.message}`);
    }
  };

  const handleRunAutopilotScan = async () => {
    if (!currentProject) return;
    setIsScanningAutopilot(true);
    const radar = currentProject.brandCore?.contentRadar || {};
    const isFixed = radar.targetDurationMode === 'fixed';
    const radarDur = isFixed ? Number(radar.targetDurationSeconds) || 30 : 'auto';
    const toastId = toast.loading(
      `Escaneando PubMed + RSS + YouTube para generar ${autopilotBatchCount} ${autopilotBatchCount === 1 ? 'propuesta' : 'propuestas'} (${isFixed ? `${radarDur}s fijos` : 'duración adaptativa por objetivo'})...`
    );
    try {
      const res = await api.scanAutopilotBatch(currentProject.id, {
        count: autopilotBatchCount,
        forcedObjective: autopilotForcedObjective,
        targetDurationSeconds: radarDur,
        customYoutubeUrl: autopilotYoutubeUrl.trim()
      });
      if (res.project) onProjectUpdated(res.project);
      const newIds = (res.proposals || []).map((p) => p.id);
      setSelectedQueueIds((prev) => Array.from(new Set([...prev, ...newIds])));
      setIsAutopilotModalOpen(true);
      toast.success(`¡${res.proposals?.length || 0} ${res.proposals?.length === 1 ? 'propuesta lista' : 'propuestas listas'} en la cola!`, { id: toastId });
    } catch (err) {
      toast.error(`Error en Autopilot: ${err.message}`, { id: toastId });
    } finally {
      setIsScanningAutopilot(false);
    }
  };

  const handleToggleQueueSelection = (proposalId) => {
    setSelectedQueueIds((prev) =>
      prev.includes(proposalId) ? prev.filter((id) => id !== proposalId) : [...prev, proposalId]
    );
  };

  const handleMaterializeBatch = async (proposalIds = []) => {
    if (!currentProject) return;
    setIsMaterializingAutopilot(true);
    const toastId = toast.loading('Creando videos con guión y composición Remotion...');
    try {
      const res = await api.materializeAutopilot(currentProject.id, { proposalIds });
      if (res.project) onProjectUpdated(res.project);
      if (Array.isArray(proposalIds) && proposalIds.length > 0) {
        setSelectedQueueIds((prev) => prev.filter((id) => !proposalIds.includes(id)));
      } else {
        setSelectedQueueIds([]);
      }
      const n = res.createdVideos?.length || 0;
      toast.success(`¡${n} ${n === 1 ? 'video creado' : 'videos creados'} y listos!`, { id: toastId });
    } catch (err) {
      toast.error(`Error materializando lote: ${err.message}`, { id: toastId });
    } finally {
      setIsMaterializingAutopilot(false);
    }
  };

  const handleDeleteQueuedProposal = async (proposalId) => {
    if (!currentProject) return;
    try {
      const res = await api.deleteAutopilotProposal(currentProject.id, proposalId);
      if (res.project) onProjectUpdated(res.project);
    } catch (err) {
      toast.error(`Error eliminando propuesta: ${err.message}`);
    }
  };

  // =========================================================================
  // SCREEN 1: PROJECTS CARDS SELECTOR
  // =========================================================================
  if (navigationStep === 'projects' || !currentProject) {
    return (
      <div className="flex-1 overflow-y-auto py-6 px-2 space-y-8 animate-fadeIn">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-2">
              <Sparkles className="w-3.5 h-3.5" /> Antigravity Motion & Video Studio
            </div>
            <h1 className="text-3xl font-bold tracking-tight text-white">
              Proyectos y Marcas
            </h1>
            <p className="text-sm text-white/60 mt-1 max-w-2xl">
              Cada proyecto guarda el ADN completo de tu marca, sus productos, servicios y todos sus videos organizados por objetivo.
            </p>
          </div>

          <form onSubmit={handleCreateProject} className="flex gap-2 w-full md:w-auto">
            <input
              type="text"
              value={newProjectName}
              onChange={(e) => setNewProjectName(e.target.value)}
              placeholder="Nueva marca (ej. Estudio X)..."
              className="flex-1 md:w-64 px-4 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500"
            />
            <button
              type="submit"
              disabled={isCreatingProj}
              className="px-4 py-2.5 rounded-2xl glass-button-primary text-xs font-bold flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{isCreatingProj ? 'Creando...' : 'Crear Marca'}</span>
            </button>
          </form>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {projects.map((p) => {
            const productsCount = p.catalog?.products?.length || 0;
            const servicesCount = p.catalog?.services?.length || 0;
            const videosCount = p.videos?.length || 0;
            const whyPreview = p.brandCore?.brandMessage?.why || p.brandCore?.brandDescription || '';

            return (
              <motion.div
                key={p.id}
                whileHover={{ y: -3 }}
                onClick={() => onSelectBrandProject(p.id)}
                className="p-6 rounded-3xl glass-card border border-white/10 hover:border-blue-500/50 cursor-pointer flex flex-col justify-between gap-5 transition-all"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-blue-600/30 to-violet-600/30 border border-blue-400/30 flex items-center justify-center text-blue-300">
                        <Building2 className="w-5 h-5" />
                      </div>
                      <div>
                        <h3 className="text-lg font-bold text-white leading-tight">{p.name}</h3>
                        <span className="text-[11px] text-white/45">
                          {productsCount} prod. • {servicesCount} serv. • {videosCount} videos
                        </span>
                      </div>
                    </div>
                  </div>

                  <p className="text-xs text-white/65 line-clamp-3 leading-relaxed min-h-[3.2rem]">
                    {whyPreview || 'Haz clic para definir el propósito, productos, servicios y empezar a producir videos.'}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setBrandModalProject(p);
                    }}
                    className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1.5"
                  >
                    <FileText className="w-3.5 h-3.5 text-violet-300" />
                    <span>Ficha Base</span>
                  </button>

                  <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600/20 border border-blue-500/40 text-blue-300 text-xs font-bold">
                    <span>Entrar</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </motion.div>
            );
          })}
        </div>

        {Boolean(brandModalProject) && (
          <BrandCoreModal
            key={brandModalProject.id}
            project={brandModalProject}
            isOpen={true}
            onClose={() => setBrandModalProject(null)}
            onProjectUpdated={(updated) => {
              onProjectUpdated(updated);
              setBrandModalProject(updated);
            }}
          />
        )}
      </div>
    );
  }

  // =========================================================================
  // SCREEN 2: ONLY THE 4 STAGE OBJECTIVES
  // =========================================================================
  if (navigationStep === 'objectives') {
    const allVideos = currentProject.videos || [];
    const radar = currentProject.brandCore?.contentRadar || {};
    const mix = radar.objectiveMix || { awareness: 80, interaction: 0, authority: 20, conversion: 0 };
    const isFixedDur = radar.targetDurationMode === 'fixed';
    const radarDurLabel = isFixedDur
      ? `${Number(radar.targetDurationSeconds) || 30}s fijos`
      : 'Adaptativa (~22–45s)';
    const queue = currentProject.autopilotQueue || [];
    const pendingQueueCount = queue.filter((q) => q.status !== 'created').length;

    return (
      <div className="flex-1 overflow-y-auto py-6 px-2 space-y-6 animate-fadeIn">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setNavigationStep('projects')}
              className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1.5"
            >
              <ArrowLeft className="w-3.5 h-3.5" /> Proyectos
            </button>
            <div>
              <span className="text-[11px] text-white/45 uppercase font-bold tracking-wider">Marca Activa</span>
              <h1 className="text-2xl font-bold text-white leading-tight">{currentProject.name}</h1>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setBrandModalProject(currentProject)}
            className="px-4 py-2 rounded-2xl glass-button-secondary text-xs font-semibold flex items-center gap-2"
          >
            <Building2 className="w-4 h-4 text-violet-300" />
            <span>Ficha Base de Marca</span>
          </button>
        </div>

        {/* Autopilot Batch Factory Strip */}
        <div className="max-w-5xl mx-auto p-4 sm:p-5 rounded-3xl glass-panel border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-orange-500/5 to-violet-500/10 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/40 text-amber-200 text-[10px] font-bold uppercase tracking-wider">
              <Zap className="w-3 h-3" /> Fábrica Automática de Lote Semanal
            </div>
            <h3 className="text-base font-bold text-white">
              {radar.industryName || 'Bienestar y Vida Saludable'} • {radarDurLabel}
            </h3>
            <p className="text-xs text-white/65">
              Mix activo: <strong className="text-emerald-300">{mix.awareness}% Awareness</strong> /{' '}
              <strong className="text-cyan-300">{mix.interaction}% Interacción</strong> /{' '}
              <strong className="text-violet-300">{mix.authority}% Autoridad</strong> /{' '}
              <strong className="text-amber-300">{mix.conversion}% Conversión</strong>
              {' '}• {(radar.activeTopics || []).length} topics activos
              {pendingQueueCount > 0 ? ` • ${pendingQueueCount} borradores en cola` : ''}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={autopilotBatchCount}
              onChange={(e) => setAutopilotBatchCount(Number(e.target.value) || 1)}
              className="px-2.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-bold text-white focus:outline-none"
            >
              {[1, 2, 3, 5, 7].map((c) => (
                <option key={c} value={c} className="bg-zinc-950">
                  {c === 1 ? '1 video (Prueba)' : `${c} videos`}
                </option>
              ))}
            </select>

            <select
              value={autopilotForcedObjective}
              onChange={(e) => setAutopilotForcedObjective(e.target.value)}
              title="Objetivo para la generación"
              className="px-2.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-semibold text-white focus:outline-none"
            >
              <option value="auto" className="bg-zinc-950">Según Mix</option>
              <option value="awareness" className="bg-zinc-950">Solo Awareness</option>
              <option value="authority" className="bg-zinc-950">Solo Autoridad</option>
              <option value="interaction" className="bg-zinc-950">Solo Interacción</option>
              <option value="conversion" className="bg-zinc-950">Solo Conversión</option>
            </select>

            <button
              type="button"
              onClick={() => setIsAutopilotModalOpen(true)}
              className="px-3.5 py-2 rounded-xl glass-button-secondary text-xs font-bold"
            >
              Cola ({queue.length})
            </button>

            <button
              type="button"
              disabled={isScanningAutopilot}
              onClick={handleRunAutopilotScan}
              className="px-4 py-2 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-black text-xs font-extrabold flex items-center gap-1.5 shadow-lg disabled:opacity-50"
            >
              {isScanningAutopilot ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
              <span>
                {isScanningAutopilot
                  ? 'Generando...'
                  : autopilotBatchCount === 1
                  ? 'Probar 1 Video'
                  : `Generar Lote (${autopilotBatchCount})`}
              </span>
            </button>
          </div>
        </div>

        <div className="text-center max-w-2xl mx-auto pt-2 pb-1">
          <h2 className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
            ¿Cuál es el objetivo de etapa para el video?
          </h2>
          <p className="text-xs sm:text-sm text-white/60 mt-1.5">
            El sistema preconfigurará automáticamente la estructura narrativa, los formatos virales del catálogo, el tono y el CTA ideal.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 max-w-5xl mx-auto">
          {objectiveBlueprints.map((bp) => {
            const ui = OBJECTIVE_UI[bp.id] || OBJECTIVE_UI.awareness;
            const IconComp = ui.icon;
            const countForObj = allVideos.filter((v) => v.objective === bp.id).length;

            return (
              <motion.button
                key={bp.id}
                type="button"
                whileHover={{ y: -3, scale: 1.01 }}
                whileTap={{ scale: 0.99 }}
                onClick={() => {
                  setSelectedObjective(bp.id);
                  setInspectVideosTarget(null);
                  setNavigationStep('catalog');
                }}
                className={`text-left p-6 sm:p-7 rounded-3xl glass-card border bg-gradient-to-br ${ui.gradient} ${ui.border} flex flex-col justify-between gap-5 transition-all`}
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${ui.iconBox}`}>
                      <IconComp className="w-6 h-6" />
                    </div>
                    <span className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${ui.badge}`}>
                      {countForObj} {countForObj === 1 ? 'video' : 'videos'}
                    </span>
                  </div>

                  <div>
                    <h3 className="text-xl font-bold text-white">{bp.name}</h3>
                    <span className="text-xs font-medium text-white/60">{bp.subtitle}</span>
                  </div>

                  <p className="text-xs text-white/75 leading-relaxed">
                    {bp.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-white/10 flex items-center justify-between gap-2 text-[11px]">
                  <span className="text-white/55 truncate">
                    Estructura base: <strong className="text-white/90">{bp.defaultStructureId}</strong>
                  </span>
                  <span className="inline-flex items-center gap-1 font-bold text-white shrink-0">
                    Elegir <ArrowRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </motion.button>
            );
          })}
        </div>

        {Boolean(brandModalProject) && (
          <BrandCoreModal
            key={brandModalProject.id}
            project={brandModalProject}
            isOpen={true}
            onClose={() => setBrandModalProject(null)}
            onProjectUpdated={(updated) => {
              onProjectUpdated(updated);
              setBrandModalProject(updated);
            }}
          />
        )}

        {isAutopilotModalOpen && (
          <div
            onClick={() => setIsAutopilotModalOpen(false)}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[88vh] overflow-y-auto rounded-3xl glass-panel border border-white/15 p-6 space-y-4 relative"
            >
              <button
                type="button"
                onClick={() => setIsAutopilotModalOpen(false)}
                className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/60 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>

              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Zap className="w-5 h-5 text-amber-400" /> Cola de Lote Automático • {currentProject.name}
                </h3>
                <p className="text-xs text-white/55 mt-0.5">
                  Revisa, descarta o aprueba las propuestas generadas desde PubMed, RSS y YouTube (yt-dlp).
                </p>
              </div>

              {(() => {
                const pendingIds = queue.filter((p) => p.status !== 'created').map((p) => p.id);
                const selectedPending = pendingIds.filter((id) => selectedQueueIds.includes(id));
                return (
                  <>
                    <div className="flex flex-wrap items-center gap-2">
                      <input
                        type="text"
                        value={autopilotYoutubeUrl}
                        onChange={(e) => setAutopilotYoutubeUrl(e.target.value)}
                        placeholder="URL opcional de YouTube/Podcast para extraer ideas..."
                        className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-black/45 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-amber-400"
                      />
                      <select
                        value={autopilotBatchCount}
                        onChange={(e) => setAutopilotBatchCount(Number(e.target.value) || 1)}
                        className="px-2.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-bold text-white focus:outline-none"
                      >
                        {[1, 2, 3, 5, 7].map((c) => (
                          <option key={c} value={c} className="bg-zinc-950">
                            {c === 1 ? '1 (Prueba)' : `${c} videos`}
                          </option>
                        ))}
                      </select>
                      <select
                        value={autopilotForcedObjective}
                        onChange={(e) => setAutopilotForcedObjective(e.target.value)}
                        className="px-2.5 py-2 rounded-xl bg-black/50 border border-white/15 text-xs font-semibold text-white focus:outline-none"
                      >
                        <option value="auto" className="bg-zinc-950">Según Mix</option>
                        <option value="awareness" className="bg-zinc-950">Solo Awareness</option>
                        <option value="authority" className="bg-zinc-950">Solo Autoridad</option>
                        <option value="interaction" className="bg-zinc-950">Solo Interacción</option>
                        <option value="conversion" className="bg-zinc-950">Solo Conversión</option>
                      </select>
                      <button
                        type="button"
                        disabled={isScanningAutopilot}
                        onClick={handleRunAutopilotScan}
                        className="px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-extrabold flex items-center gap-1.5 disabled:opacity-50"
                      >
                        {isScanningAutopilot ? <RefreshCw className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                        <span>{autopilotBatchCount === 1 ? 'Probar 1 Video' : `Escanear Lote (${autopilotBatchCount})`}</span>
                      </button>
                    </div>

                    {pendingIds.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-white/10">
                        <div className="flex items-center gap-2 text-[11px]">
                          <span className="text-white/60 font-semibold">{pendingIds.length} pendientes</span>
                          {pendingIds.length > 1 && (
                            <>
                              <button
                                type="button"
                                onClick={() => setSelectedQueueIds(pendingIds)}
                                className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-blue-300 font-semibold"
                              >
                                Seleccionar todas
                              </button>
                              <button
                                type="button"
                                onClick={() => setSelectedQueueIds([])}
                                className="px-2 py-0.5 rounded bg-white/5 hover:bg-white/15 text-white/60 hover:text-white"
                              >
                                Ninguna
                              </button>
                            </>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          {selectedPending.length > 0 && (
                            <button
                              type="button"
                              disabled={isMaterializingAutopilot}
                              onClick={() => handleMaterializeBatch(selectedPending)}
                              className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                            >
                              <Check className="w-3.5 h-3.5" />
                              <span>{isMaterializingAutopilot ? 'Creando...' : `Crear Seleccionados (${selectedPending.length})`}</span>
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isMaterializingAutopilot}
                            onClick={() => handleMaterializeBatch([])}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 disabled:opacity-50"
                          >
                            <Film className="w-3.5 h-3.5" />
                            <span>{isMaterializingAutopilot ? 'Creando...' : `Crear Todos (${pendingIds.length})`}</span>
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="space-y-2.5">
                      {queue.map((prop) => {
                        const isCreated = prop.status === 'created';
                        const isSel = !isCreated && selectedQueueIds.includes(prop.id);
                        return (
                          <div
                            key={prop.id}
                            className={`p-3.5 rounded-2xl border space-y-1.5 transition-colors ${
                              isCreated
                                ? 'bg-emerald-950/15 border-emerald-500/25'
                                : isSel
                                ? 'bg-blue-950/25 border-blue-400/50'
                                : 'bg-black/45 border-white/10'
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0 flex-1">
                                {!isCreated && (
                                  <input
                                    type="checkbox"
                                    checked={isSel}
                                    onChange={() => handleToggleQueueSelection(prop.id)}
                                    title="Seleccionar esta propuesta"
                                    className="mt-1 w-4 h-4 rounded text-blue-500 cursor-pointer shrink-0"
                                  />
                                )}
                                <div className="space-y-1 min-w-0 flex-1">
                                  <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                                    <span className="px-2 py-0.5 rounded-full bg-white/10 text-white font-bold">
                                      {prop.objectiveName || prop.objective}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-blue-500/15 text-blue-200 border border-blue-500/25">
                                      {prop.matchedTopic}
                                    </span>
                                    <span className="font-mono text-white/50">{prop.sourceType?.toUpperCase()} • {prop.targetDurationSeconds || 40}s</span>
                                  </div>
                                  <div className="text-xs font-bold text-white">{prop.title}</div>
                                  <div className="text-[11px] text-amber-200/90">Hook: "{prop.hook}"</div>
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5 shrink-0">
                                {!isCreated ? (
                                  <button
                                    type="button"
                                    disabled={isMaterializingAutopilot}
                                    onClick={() => handleMaterializeBatch([prop.id])}
                                    className="px-3 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[11px] font-bold"
                                  >
                                    Crear solo este
                                  </button>
                                ) : (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setIsAutopilotModalOpen(false);
                                      handleSelectVideo(prop.createdVideoId);
                                    }}
                                    className="px-3 py-1 rounded-lg bg-emerald-600/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold flex items-center gap-1"
                                  >
                                    <Play className="w-3 h-3" /> Abrir
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleDeleteQueuedProposal(prop.id)}
                                  className="p-1 text-white/30 hover:text-red-400"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {queue.length === 0 && (
                        <div className="p-6 text-center rounded-2xl bg-black/30 border border-white/10 text-xs text-white/45">
                          Cola vacía. Pulsa <strong>"Probar 1 Video"</strong> o elige un lote para traer estudios de PubMed, blogs RSS o videos de YouTube.
                        </div>
                      )}
                    </div>
                  </>
                );
              })()}
            </div>
          </div>
        )}
      </div>
    );
  }

  // =========================================================================
  // SCREEN 3: PRODUCT / SERVICE / CONTENT BRANCHES & CARDS
  // =========================================================================
  const products = currentProject.catalog?.products || [];
  const services = currentProject.catalog?.services || [];
  const allVideos = currentProject.videos || [];
  const objUi = OBJECTIVE_UI[activeObjectiveBp?.id] || OBJECTIVE_UI.awareness;
  const ObjIcon = objUi.icon;

  const contentVideosForObjective = allVideos.filter(
    (v) => v.targetType === 'content' && v.objective === activeObjectiveBp?.id
  );
  const otherContentVideos = allVideos.filter(
    (v) => v.targetType === 'content' && v.objective !== activeObjectiveBp?.id
  );

  const inspectedVideosList = inspectVideosTarget
    ? allVideos.filter(
        (v) => v.targetType === inspectVideosTarget.type && v.targetId === inspectVideosTarget.item.id
      )
    : [];

  return (
    <div className="flex-1 overflow-y-auto py-5 px-2 space-y-6 animate-fadeIn">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <button
            type="button"
            onClick={() => setNavigationStep('projects')}
            className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1"
          >
            <FolderKanban className="w-3.5 h-3.5 text-blue-400" /> {currentProject.name}
          </button>
          <span className="text-white/30">/</span>
          <button
            type="button"
            onClick={() => setNavigationStep('objectives')}
            className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 ${objUi.badge}`}
          >
            <ObjIcon className="w-3.5 h-3.5" />
            <span>Objetivo: {activeObjectiveBp?.name}</span>
            <span className="text-[10px] opacity-75 ml-1">(Cambiar)</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setBrandModalProject(currentProject)}
          className="px-3.5 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1.5"
        >
          <Building2 className="w-3.5 h-3.5 text-violet-300" />
          <span>Ficha de Marca</span>
        </button>
      </div>

      {/* 3 Branch Cards: Producto / Servicio / Contenido */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {[
          {
            id: 'product',
            label: 'Producto',
            desc: 'Videos vinculados a un producto físico o digital y sus fotos guardadas.',
            count: `${products.length} prod.`,
            icon: Package,
            activeClass: 'border-blue-500 bg-blue-600/20 text-white shadow-[0_0_25px_rgba(10,132,255,0.2)]'
          },
          {
            id: 'service',
            label: 'Servicio',
            desc: 'Videos sobre asesorías, programas o servicios recurrentes.',
            count: `${services.length} serv.`,
            icon: Briefcase,
            activeClass: 'border-cyan-500 bg-cyan-600/20 text-white shadow-[0_0_25px_rgba(6,182,212,0.2)]'
          },
          {
            id: 'content',
            label: 'Contenido',
            desc: `Subsección orgánica para ${activeObjectiveBp?.name || 'la marca'} sin producto específico.`,
            count: `${contentVideosForObjective.length} videos`,
            icon: Lightbulb,
            activeClass: 'border-violet-500 bg-violet-600/20 text-white shadow-[0_0_25px_rgba(139,92,246,0.2)]'
          }
        ].map((branch) => {
          const IconB = branch.icon;
          const isActive = catalogBranch === branch.id;
          return (
            <button
              key={branch.id}
              type="button"
              onClick={() => {
                setCatalogBranch(branch.id);
                setInspectVideosTarget(null);
              }}
              className={`p-4 rounded-2xl border text-left transition-all flex items-start gap-3 ${
                isActive
                  ? branch.activeClass
                  : 'glass-card border-white/10 text-white/75 hover:border-white/25'
              }`}
            >
              <div className={`p-2.5 rounded-xl shrink-0 ${isActive ? 'bg-white/15 text-white' : 'bg-white/5 text-white/60'}`}>
                <IconB className="w-5 h-5" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-white">{branch.label}</span>
                  <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-black/40 text-white/70">
                    {branch.count}
                  </span>
                </div>
                <p className="text-[11px] text-white/60 mt-1 leading-snug">{branch.desc}</p>
              </div>
            </button>
          );
        })}
      </div>

      {/* BRANCH A: PRODUCTOS OR SERVICIOS */}
      {(catalogBranch === 'product' || catalogBranch === 'service') && (
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-bold text-white">
                {catalogBranch === 'product' ? 'Productos de la Marca' : 'Servicios de la Marca'}
              </h2>
              <p className="text-xs text-white/55">
                Cada ficha guarda sus textos y fotos una sola vez para crear múltiples videos sin repetir carga de datos.
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setCatalogModalState({
                  open: true,
                  type: catalogBranch === 'product' ? 'products' : 'services',
                  item: null
                })
              }
              className="px-4 py-2 rounded-2xl glass-button-primary text-xs font-bold flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>{catalogBranch === 'product' ? 'Nuevo Producto' : 'Nuevo Servicio'}</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(catalogBranch === 'product' ? products : services).map((item) => {
              const itemVideos = allVideos.filter(
                (v) => v.targetType === catalogBranch && v.targetId === item.id
              );
              const itemVideosObj = itemVideos.filter((v) => v.objective === activeObjectiveBp?.id);
              const assetsCount = item.assets?.length || 0;
              const isInspecting = inspectVideosTarget?.item?.id === item.id;

              return (
                <div
                  key={item.id}
                  className={`p-5 rounded-3xl glass-panel border transition-all space-y-4 ${
                    isInspecting ? 'border-blue-500/60' : 'border-white/10'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base font-bold text-white">{item.name}</h3>
                      <span className="text-[11px] text-white/45">
                        {itemVideos.length} {itemVideos.length === 1 ? 'video total' : 'videos totales'} ({itemVideosObj.length} de {activeObjectiveBp?.name}) • {assetsCount} fotos/assets
                      </span>
                    </div>
                  </div>

                  <p className="text-xs text-white/70 line-clamp-2 leading-relaxed">
                    {item.description || item.uniqueMechanism || 'Sin descripción aún.'}
                  </p>

                  {/* 3 Required Buttons */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-2 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() =>
                        setInspectVideosTarget(
                          isInspecting ? null : { type: catalogBranch, item }
                        )
                      }
                      className={`px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 border transition-colors ${
                        isInspecting
                          ? 'bg-blue-600/30 border-blue-400/60 text-white'
                          : 'glass-button-secondary'
                      }`}
                    >
                      <Film className="w-3.5 h-3.5 text-cyan-300 shrink-0" />
                      <span className="truncate">Ver videos ({itemVideos.length})</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setCatalogModalState({
                          open: true,
                          type: catalogBranch === 'product' ? 'products' : 'services',
                          item
                        })
                      }
                      className="px-3 py-2 rounded-xl glass-button-secondary text-xs font-semibold flex items-center justify-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5 text-violet-300 shrink-0" />
                      <span className="truncate">Ver ficha</span>
                    </button>

                    <button
                      type="button"
                      onClick={() =>
                        setCreateVideoModalState({
                          open: true,
                          targetType: catalogBranch,
                          targetItem: item
                        })
                      }
                      className="px-3 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center justify-center gap-1.5"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">Hacer video nuevo</span>
                    </button>
                  </div>
                </div>
              );
            })}

            {(catalogBranch === 'product' ? products : services).length === 0 && (
              <div className="md:col-span-2 p-8 text-center rounded-3xl glass-panel border border-white/10 text-xs text-white/50">
                Aún no hay {catalogBranch === 'product' ? 'productos' : 'servicios'} registrados en {currentProject.name}. Crea el primero arriba.
              </div>
            )}
          </div>

          {/* Videos created for the selected Product / Service */}
          {inspectVideosTarget && (
            <div className="p-5 rounded-3xl glass-panel border border-blue-500/30 space-y-3 animate-fadeIn">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Film className="w-4 h-4 text-cyan-400" />
                  Videos creados para "{inspectVideosTarget.item.name}" ({inspectedVideosList.length})
                </h3>
                <button
                  type="button"
                  onClick={() => setInspectVideosTarget(null)}
                  className="text-xs text-white/50 hover:text-white"
                >
                  Cerrar
                </button>
              </div>

              {inspectedVideosList.length === 0 ? (
                <p className="text-xs text-white/50 py-3">
                  Todavía no hay videos creados con {inspectVideosTarget.item.name}. Pulsa "Hacer video nuevo" para empezar.
                </p>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {inspectedVideosList.map((vid) => {
                    const vidObjBp = objectiveBlueprints.find((o) => o.id === vid.objective);
                    return (
                      <div
                        key={vid.id}
                        onClick={() => handleSelectVideo(vid.id)}
                        className="p-4 rounded-2xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 cursor-pointer flex items-center justify-between gap-3 transition-all"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold text-white truncate">{vid.title}</span>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-blue-500/20 text-blue-300 border border-blue-500/30">
                              {vidObjBp?.name || vid.objective}
                            </span>
                          </div>
                          <div className="text-[11px] text-white/45 mt-1 flex items-center gap-2">
                            <span>Etapa {vid.currentStage || 1}/7</span>
                            <span>•</span>
                            <span>{vid.format?.name || 'Formato'}</span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            type="button"
                            onClick={(e) => handleDeleteVideo(e, vid.id)}
                            className="p-1.5 rounded-lg text-white/30 hover:text-red-400 hover:bg-white/5"
                            title="Eliminar video"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                          <span className="px-3 py-1 rounded-xl bg-blue-600 text-white text-xs font-bold">
                            Abrir
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* BRANCH B: CONTENIDO POR OBJETIVO */}
      {catalogBranch === 'content' && (
        <div className="space-y-4">
          <div className="p-5 rounded-3xl glass-panel border border-white/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-violet-300 mb-1">
                Subsección de Contenido • {activeObjectiveBp?.name}
              </div>
              <h2 className="text-lg font-bold text-white">
                Videos de Contenido ({contentVideosForObjective.length})
              </h2>
              <p className="text-xs text-white/55 mt-0.5">
                Piezas de marca alineadas con {activeObjectiveBp?.name}: {activeObjectiveBp?.toneGuidance}
              </p>
            </div>
            <button
              type="button"
              onClick={() =>
                setCreateVideoModalState({
                  open: true,
                  targetType: 'content',
                  targetItem: null
                })
              }
              className="px-4 py-2.5 rounded-2xl glass-button-primary text-xs font-bold flex items-center gap-1.5 shrink-0"
            >
              <Plus className="w-4 h-4" />
              <span>Hacer video nuevo de Contenido</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {contentVideosForObjective.map((vid) => (
              <div
                key={vid.id}
                onClick={() => handleSelectVideo(vid.id)}
                className="p-4 rounded-2xl glass-card border border-white/10 hover:border-violet-400/60 cursor-pointer flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-sm font-bold text-white truncate">{vid.title}</div>
                  <div className="text-[11px] text-white/50 mt-1">
                    Etapa {vid.currentStage || 1}/7 • {vid.format?.name || 'Formato'}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={(e) => handleDeleteVideo(e, vid.id)}
                    className="p-1.5 rounded-lg text-white/30 hover:text-red-400"
                    title="Eliminar video"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                  <span className="px-3 py-1.5 rounded-xl bg-violet-600 text-white text-xs font-bold">
                    Abrir
                  </span>
                </div>
              </div>
            ))}
            {contentVideosForObjective.length === 0 && (
              <div className="md:col-span-2 p-8 text-center rounded-3xl glass-panel border border-white/10 text-xs text-white/50">
                Aún no hay videos de contenido en la subsección de <strong>{activeObjectiveBp?.name}</strong>. Pulsa el botón de arriba para crear el primero.
              </div>
            )}
          </div>

          {otherContentVideos.length > 0 && (
            <div className="pt-2 space-y-2">
              <div className="text-xs font-semibold text-white/50">
                Videos de Contenido en otros Objetivos ({otherContentVideos.length})
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                {otherContentVideos.map((vid) => {
                  const vidObj = objectiveBlueprints.find((o) => o.id === vid.objective);
                  return (
                    <div
                      key={vid.id}
                      onClick={() => handleSelectVideo(vid.id)}
                      className="p-3 rounded-2xl bg-white/[0.02] hover:bg-white/[0.06] border border-white/5 cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white truncate">{vid.title}</div>
                        <div className="text-[10px] text-white/45">
                          {vidObj?.name || vid.objective} • Etapa {vid.currentStage || 1}/7
                        </div>
                      </div>
                      <span className="text-[11px] font-bold text-blue-400 shrink-0">Abrir →</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Modals */}
      {Boolean(brandModalProject) && (
        <BrandCoreModal
          key={brandModalProject.id}
          project={brandModalProject}
          isOpen={true}
          onClose={() => setBrandModalProject(null)}
          onProjectUpdated={(updated) => {
            onProjectUpdated(updated);
            setBrandModalProject(updated);
          }}
        />
      )}

      {catalogModalState.open && (
        <CatalogItemModal
          key={`${catalogModalState.type}-${catalogModalState.item?.id || 'new'}`}
          project={currentProject}
          type={catalogModalState.type}
          item={catalogModalState.item}
          isOpen={true}
          onClose={() => setCatalogModalState({ open: false, type: 'products', item: null })}
          onProjectUpdated={onProjectUpdated}
        />
      )}

      {createVideoModalState.open && (
        <CreateVideoModal
          key={`${activeObjectiveBp?.id}-${createVideoModalState.targetType}-${createVideoModalState.targetItem?.id || 'content'}`}
          isOpen={true}
          onClose={() => setCreateVideoModalState({ open: false, targetType: 'content', targetItem: null })}
          project={currentProject}
          objectiveBp={activeObjectiveBp}
          targetType={createVideoModalState.targetType}
          targetItem={createVideoModalState.targetItem}
          narrativeStructures={narrativeStructures}
          formats={formats}
          onCreated={onOpenVideoInEditor}
        />
      )}
    </div>
  );
}
