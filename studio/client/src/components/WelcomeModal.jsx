import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FolderKanban, Plus, Sparkles, Clock, ArrowRight, X } from 'lucide-react';
import { toast } from 'sonner';

export default function WelcomeModal({
  isOpen,
  onClose,
  projects,
  currentProjectId,
  onSelectProject,
  onCreateProject,
  canClose = true
}) {
  const [newProjectName, setNewProjectName] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  if (!isOpen) return null;

  const handleCreate = async (e) => {
    e.preventDefault();
    if (!newProjectName.trim()) {
      toast.error('Por favor escribe un nombre para el proyecto');
      return;
    }

    setIsCreating(true);
    try {
      await onCreateProject(newProjectName.trim());
      setNewProjectName('');
      toast.success(`Proyecto "${newProjectName}" creado exitosamente`);
      if (canClose) onClose();
    } catch (err) {
      toast.error(`Error al crear proyecto: ${err.message}`);
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 10 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="w-full max-w-xl rounded-3xl glass-panel p-6 sm:p-8 relative border border-white/10 shadow-2xl"
        >
          {canClose && (
            <button
              onClick={onClose}
              className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Title & Brand */}
          <div className="mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-semibold mb-3">
              <Sparkles className="w-3.5 h-3.5" /> Antigravity Motion & Video Studio
            </div>
            <h2 className="text-2xl font-bold tracking-tight text-white">
              Gestor de Proyectos Virales
            </h2>
            <p className="text-sm text-white/60 mt-1">
              Selecciona un proyecto existente o crea uno nuevo para orquestar tu video paso a paso.
            </p>
          </div>

          {/* New Project Input */}
          <form onSubmit={handleCreate} className="mb-6">
            <label className="block text-xs font-semibold text-white/70 uppercase tracking-wider mb-2">
              Crear Nuevo Proyecto
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={newProjectName}
                onChange={(e) => setNewProjectName(e.target.value)}
                placeholder="Ej. Colágeno, Suplemento Nootrópico, Finanzas..."
                className="flex-1 px-4 py-2.5 rounded-2xl bg-white/[0.04] border border-white/10 text-sm text-white placeholder-white/30 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
              />
              <button
                type="submit"
                disabled={isCreating}
                className="px-5 py-2.5 rounded-2xl glass-button-primary text-sm font-semibold flex items-center gap-1.5 shrink-0"
              >
                <Plus className="w-4 h-4" />
                {isCreating ? 'Creando...' : 'Crear'}
              </button>
            </div>
          </form>

          {/* Projects List */}
          <div>
            <label className="block text-xs font-semibold text-white/70 uppercase tracking-wider mb-3">
              Proyectos Existentes ({projects.length})
            </label>

            <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
              {projects.length === 0 ? (
                <div className="p-6 text-center rounded-2xl bg-white/[0.02] border border-white/5 text-white/40 text-sm">
                  No hay proyectos creados aún. Ingresa un nombre arriba para comenzar.
                </div>
              ) : (
                projects.map((p) => {
                  const isCurrent = p.id === currentProjectId;
                  const dateStr = p.updatedAt ? new Date(p.updatedAt).toLocaleDateString() : '';

                  return (
                    <motion.button
                      key={p.id}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => {
                        onSelectProject(p.id);
                        if (canClose) onClose();
                      }}
                      className={`w-full flex items-center justify-between p-3.5 rounded-2xl text-left border transition-all ${
                        isCurrent
                          ? 'bg-blue-600/15 border-blue-500/40 text-white shadow-[0_0_20px_rgba(10,132,255,0.15)]'
                          : 'bg-white/[0.03] hover:bg-white/[0.06] border-white/5 text-white/80'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2.5 rounded-xl ${isCurrent ? 'bg-blue-500/20 text-blue-400' : 'bg-white/5 text-white/50'}`}>
                          <FolderKanban className="w-4 h-4" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold">{p.name}</span>
                            {isCurrent && (
                              <span className="text-[10px] bg-blue-500/20 text-blue-300 px-1.5 py-0.2 rounded font-medium border border-blue-500/30">
                                Activo
                              </span>
                            )}
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-white/40 mt-0.5">
                            <span className="flex items-center gap-1">
                              <Clock className="w-3 h-3" /> {dateStr || 'Reciente'}
                            </span>
                            <span>•</span>
                            <span>Etapa {p.currentStage || 1}/7</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1 text-xs text-blue-400 font-medium">
                        <span>Abrir</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </div>
                    </motion.button>
                  );
                })
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
