import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  LayoutGrid,
  Sparkles,
  Check,
  Search,
  CheckCircle2,
  ArrowRight,
  Info,
  Layers,
  Columns2,
  Mic2,
  Volume2,
  Film,
  Users,
  Flame,
  HelpCircle,
  Zap,
  GitCompare,
  MessageSquare,
  BrainCircuit,
  Smile,
  Smartphone,
  Video
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';

const ICON_MAP = {
  Columns2,
  Layers,
  Mic2,
  Volume2,
  Film,
  Sparkles,
  Users,
  Flame,
  HelpCircle,
  Zap,
  GitCompare,
  MessageSquare,
  BrainCircuit,
  Smile,
  Smartphone,
  Video,
};

export default function Stage3Format({
  project,
  onUpdateProject,
  onProjectSynced,
  libraryBundle,
  onNextStage
}) {
  const [formats, setFormats] = useState(libraryBundle?.formats || []);
  const [loading, setLoading] = useState(!(libraryBundle?.formats?.length > 0));
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('Recomendados');
  const [savingProdMeta, setSavingProdMeta] = useState(false);

  const activeFormatId = project.format?.id || '2.1';
  const activeObjective = project.activeVideo?.objective || 'awareness';
  const objectiveBp = (libraryBundle?.objectiveBlueprints || []).find(o => o.id === activeObjective);
  const objectiveLabel = objectiveBp?.name || activeObjective;
  const activeProdMode = project?.productionMode || project?.activeVideo?.productionMode || 'motion-only';
  const activeAspectRatio = project?.aspectRatio || project?.activeVideo?.aspectRatio || '9:16';
  const activeAvatarId = project?.avatarId || project?.activeVideo?.avatarId || '';
  const avatars = project?.brandCore?.avatars || [];

  const handleUpdateVideoMeta = async (patch) => {
    if (!project?.id) return;
    setSavingProdMeta(true);
    try {
      const res = await api.updateVideoProductionSettings(project.id, {
        productionMode: patch.productionMode ?? activeProdMode,
        aspectRatio: patch.aspectRatio ?? activeAspectRatio,
        avatarId: patch.avatarId !== undefined ? patch.avatarId : activeAvatarId,
        syncSceneModes: patch.productionMode !== undefined
      });
      if (res.project && onProjectSynced) {
        onProjectSynced(res.project);
      } else if (res.project && onUpdateProject) {
        onUpdateProject(res.project);
      }
      toast.success('Modo y relación de aspecto actualizados');
    } catch (err) {
      toast.error(`Error actualizando configuración: ${err.message}`);
    } finally {
      setSavingProdMeta(false);
    }
  };

  useEffect(() => {
    loadFormats();
  }, []);

  const loadFormats = async () => {
    try {
      const res = await api.getFormats();
      setFormats(res.formats || []);
    } catch (err) {
      toast.error('Error al cargar formatos virales');
    } finally {
      setLoading(false);
    }
  };

  const categories = ['Recomendados', 'All', 'Retención Visual', 'Autoridad y Narrativa', 'Interacción y Polarización', 'Comparación y Ritmo', 'Humanización y Comedia'];

  const filteredFormats = formats.filter((f) => {
    if (selectedCategory === 'Recomendados') {
      const recs = f.recommendedObjectives || [];
      if (!recs.includes(activeObjective)) return false;
    } else if (selectedCategory !== 'All' && f.category !== selectedCategory) {
      return false;
    }
    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      return f.title.toLowerCase().includes(q) || f.summary.toLowerCase().includes(q);
    }
    return true;
  });

  const handleSelectFormat = (format) => {
    const updated = {
      ...project,
      format: {
        id: format.id,
        name: format.title,
        description: format.summary,
        whyItWorks: format.whyItWorks,
        category: format.category
      }
    };
    onUpdateProject(updated);
    toast.success(`Formato "${format.title}" seleccionado para el proyecto`);
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl glass-panel">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-semibold mb-2">
            <LayoutGrid className="w-3.5 h-3.5" /> Etapa 3 • Formatos del .MD para {objectiveLabel}
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Estructuras de Retención del Algoritmo
          </h2>
          <p className="text-xs text-white/60 mt-1 max-w-xl">
            Basado en las 16 familias de formatos validados de tu biblioteca oficial. Mostramos primero los ideales para <strong>{objectiveLabel}</strong>, pero puedes elegir cualquiera.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="w-3.5 h-3.5 absolute left-3 top-3 text-white/40" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar formato..."
              className="pl-9 pr-4 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Production Mode, Aspect Ratio & Avatar Bar */}
      <div className="p-4 rounded-2xl glass-panel border border-cyan-500/20 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-cyan-300 mr-1">
            Modo de Producción:
          </span>
          {[
            { id: 'motion-only', label: '100% Motion Graphics' },
            { id: 'hybrid', label: 'Híbrido (Avatar + Motion)' },
            { id: 'avatar-only', label: '100% Avatar (UGC)' }
          ].map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={savingProdMeta}
              onClick={() => handleUpdateVideoMeta({ productionMode: m.id })}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                activeProdMode === m.id
                  ? 'bg-blue-600/30 border-blue-400 text-white'
                  : 'bg-black/40 border-white/10 text-white/60 hover:text-white'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeAspectRatio}
            disabled={savingProdMeta}
            onChange={(e) => handleUpdateVideoMeta({ aspectRatio: e.target.value })}
            className="px-3 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs font-semibold text-emerald-300"
          >
            <option value="9:16" className="bg-zinc-950">Aspect Ratio: 9:16 Vertical</option>
            <option value="4:5" className="bg-zinc-950">Aspect Ratio: 4:5 Portrait</option>
            <option value="1:1" className="bg-zinc-950">Aspect Ratio: 1:1 Cuadrado</option>
            <option value="16:9" className="bg-zinc-950">Aspect Ratio: 16:9 Horizontal</option>
          </select>

          {activeProdMode !== 'motion-only' && avatars.length > 0 && (
            <select
              value={activeAvatarId}
              disabled={savingProdMeta}
              onChange={(e) => handleUpdateVideoMeta({ avatarId: e.target.value })}
              className="px-3 py-1.5 rounded-xl bg-black/50 border border-white/15 text-xs font-semibold text-violet-300"
            >
              <option value="" className="bg-zinc-950">Elegir Avatar...</option>
              {avatars.map((a) => (
                <option key={a.id} value={a.id} className="bg-zinc-950">
                  Avatar: {a.name}
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Category Filter Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-all shrink-0 border ${
              selectedCategory === cat
                ? 'bg-blue-600/30 border-blue-500/50 text-white font-semibold'
                : 'bg-white/[0.03] border-white/5 text-white/50 hover:text-white'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      {/* Formats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredFormats.map((f) => {
          const isSelected = activeFormatId === f.id;
          const IconComponent = ICON_MAP[f.icon] || LayoutGrid;

          return (
            <motion.div
              key={f.id}
              whileHover={{ y: -2 }}
              onClick={() => handleSelectFormat(f)}
              className={`p-5 rounded-3xl glass-card cursor-pointer border flex flex-col justify-between transition-all ${
                isSelected
                  ? 'border-blue-500 bg-blue-950/20 shadow-[0_0_25px_rgba(10,132,255,0.2)]'
                  : 'border-white/10 hover:border-white/20'
              }`}
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <div className={`p-2 rounded-xl ${isSelected ? 'bg-blue-500 text-white shadow-md' : 'bg-white/5 text-blue-400'}`}>
                      <IconComponent className="w-4 h-4" />
                    </div>
                    <span className="text-[10px] uppercase tracking-wider font-semibold px-2 py-0.5 rounded-full bg-white/5 text-white/60">
                      {f.id} • {f.category}
                    </span>
                    {(f.recommendedObjectives || []).includes(activeObjective) && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                        ★ Ideal {objectiveLabel}
                      </span>
                    )}
                  </div>
                  {isSelected && (
                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-500 text-white">
                      <Check className="w-3 h-3" />
                    </span>
                  )}
                </div>

                <h3 className="text-base font-bold text-white mb-2">
                  {f.title}
                </h3>

                <p className="text-xs text-white/70 line-clamp-3 mb-4 leading-relaxed">
                  {f.summary}
                </p>

                {/* Why it works snippet */}
                <div className="p-3 rounded-2xl bg-black/40 border border-white/5 mb-4">
                  <div className="text-[10px] font-semibold text-amber-400 uppercase tracking-wider mb-1 flex items-center gap-1">
                    <Sparkles className="w-3 h-3" /> ¿Por qué funciona?
                  </div>
                  <p className="text-[11px] text-white/60 line-clamp-3">
                    {f.whyItWorks}
                  </p>
                </div>
              </div>

              <div className="pt-2 border-t border-white/5 flex items-center justify-between">
                <span className="text-[11px] text-white/40">
                  {isSelected ? 'Formato Activo' : 'Clic para seleccionar'}
                </span>
                <button
                  type="button"
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    isSelected
                      ? 'bg-blue-500 text-white shadow-sm'
                      : 'bg-white/5 text-white/70 hover:text-white'
                  }`}
                >
                  {isSelected ? 'Seleccionado' : 'Elegir'}
                </button>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Bottom Navigation */}
      <div className="pt-4 border-t border-white/10 flex items-center justify-between">
        <span className="text-xs text-white/40">
          Formato actual: <strong>{project.format?.name || 'Pantalla dividida'}</strong>
        </span>
        <button
          onClick={onNextStage}
          className="px-5 py-2.5 rounded-2xl glass-button-primary text-xs font-bold flex items-center gap-2"
        >
          <span>Avanzar a Estilo Visual</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
