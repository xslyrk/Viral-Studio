import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ShieldAlert, Plus, Trash2, X, Check, AlertTriangle, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

export default function RulesModal({ isOpen, onClose, project, onUpdateProject }) {
  const brand = project?.brandStrategy || {};
  const rules = brand.rules || { include: [], avoid: [] };

  const [newIncludeText, setNewIncludeText] = useState('');
  const [newAvoidText, setNewAvoidText] = useState('');

  if (!isOpen) return null;

  const handleAddInclude = (e) => {
    e.preventDefault();
    if (!newIncludeText.trim()) return;
    const updated = {
      ...project,
      brandStrategy: {
        ...brand,
        rules: {
          ...rules,
          include: [...(rules.include || []), newIncludeText.trim()]
        }
      }
    };
    onUpdateProject(updated);
    setNewIncludeText('');
    toast.success('Regla obligatoria agregada');
  };

  const handleRemoveInclude = (idx) => {
    const updated = {
      ...project,
      brandStrategy: {
        ...brand,
        rules: {
          ...rules,
          include: (rules.include || []).filter((_, i) => i !== idx)
        }
      }
    };
    onUpdateProject(updated);
  };

  const handleAddAvoid = (e) => {
    e.preventDefault();
    if (!newAvoidText.trim()) return;
    const updated = {
      ...project,
      brandStrategy: {
        ...brand,
        rules: {
          ...rules,
          avoid: [...(rules.avoid || []), newAvoidText.trim()]
        }
      }
    };
    onUpdateProject(updated);
    setNewAvoidText('');
    toast.success('Restricción agregada');
  };

  const handleRemoveAvoid = (idx) => {
    const updated = {
      ...project,
      brandStrategy: {
        ...brand,
        rules: {
          ...rules,
          avoid: (rules.avoid || []).filter((_, i) => i !== idx)
        }
      }
    };
    onUpdateProject(updated);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.95 }}
          transition={{ type: 'spring', damping: 25, stiffness: 350 }}
          className="w-full max-w-2xl rounded-3xl glass-panel p-6 sm:p-8 relative border border-white/10 shadow-2xl max-h-[90vh] overflow-y-auto"
        >
          <button
            onClick={onClose}
            className="absolute top-5 right-5 p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-3 mb-6">
            <div className="p-2.5 rounded-2xl bg-amber-500/10 text-amber-400">
              <ShieldAlert className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white flex items-center gap-2">
                Reglas & Consideraciones del Proyecto
              </h2>
              <p className="text-xs text-white/50">
                Estas directrices se inyectan y respetan automáticamente en todas las 7 etapas de producción.
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Obligatorio Incluir */}
            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-green-400 uppercase tracking-wider flex items-center gap-1.5">
                  <Check className="w-3.5 h-3.5" /> ✅ Obligatorio Incluir ({(rules.include || []).length})
                </span>
                <span className="text-[10px] text-white/40">Claims, CTA, ingredientes, tono</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {(rules.include || []).map((rule, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-green-950/40 border border-green-500/30 text-green-200"
                  >
                    <span>{rule}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveInclude(idx)}
                      className="p-0.5 rounded text-green-400/50 hover:text-red-400 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              <form onSubmit={handleAddInclude} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={newIncludeText}
                  onChange={(e) => setNewIncludeText(e.target.value)}
                  placeholder="Agregar requisito obligatorio..."
                  className="flex-1 px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-green-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-green-600/30 hover:bg-green-600 text-green-200 text-xs font-semibold flex items-center gap-1 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar
                </button>
              </form>
            </div>

            {/* Prohibido / Evitar */}
            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/10 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-red-400 uppercase tracking-wider flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> 🚫 Estrictamente Prohibido ({(rules.avoid || []).length})
                </span>
                <span className="text-[10px] text-white/40">Palabras baneadas, claims médicos, estilos prohibidos</span>
              </div>

              <div className="flex flex-wrap gap-2">
                {(rules.avoid || []).map((rule, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-red-950/40 border border-red-500/30 text-red-200"
                  >
                    <span>{rule}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveAvoid(idx)}
                      className="p-0.5 rounded text-red-400/50 hover:text-red-300 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>

              <form onSubmit={handleAddAvoid} className="flex gap-2 pt-2">
                <input
                  type="text"
                  value={newAvoidText}
                  onChange={(e) => setNewAvoidText(e.target.value)}
                  placeholder="Agregar restricción prohibida..."
                  className="flex-1 px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-red-500"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl bg-red-600/30 hover:bg-red-600 text-red-200 text-xs font-semibold flex items-center gap-1 transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> Agregar
                </button>
              </form>
            </div>

            <div className="p-4 rounded-2xl bg-blue-950/20 border border-blue-500/20 text-xs text-blue-300/80 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-blue-400 shrink-0" />
              <span>
                Estas reglas están activas y son leídas por Gemini en la redacción del guion, la música, los fotogramas y la auditoría final.
              </span>
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
