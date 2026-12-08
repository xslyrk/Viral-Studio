import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Cpu, ChevronDown, Check, Zap } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const MODELS = [
  {
    id: 'Gemini 4 Orchestrator',
    name: 'Gemini 4 Orchestrator',
    desc: 'Argon planifica estrategia y coherencia; Hydrogen redacta con alta precisión',
    tag: 'Argon + Hydrogen'
  },
  {
    id: 'Gemini 4 Hydrogen',
    name: 'Gemini 4 Hydrogen',
    desc: 'Rápido y versátil: óptimo para ganchos, guion, chat y variaciones',
    tag: 'Recomendado'
  },
  {
    id: 'Gemini 4 Argon',
    name: 'Gemini 4 Argon',
    desc: 'Frontera de máximo razonamiento, Shaders 3D WebGL y física visual',
    tag: 'Frontera / 3D'
  },
  {
    id: 'Gemini 3.8 Flash',
    name: 'Gemini 3.8 Flash',
    desc: 'Modelo anterior estable para iteraciones de respaldo',
    tag: 'Anterior'
  }
];

const REASONING_LEVELS = ['Low', 'Medium', 'High', 'XHigh'];

export default function AiModelPill({ stageId, currentConfig, onChange }) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef(null);

  const activeModel = currentConfig?.model || 'Gemini 4 Orchestrator';
  const activeReasoning = currentConfig?.reasoning || 'High';
  const isArgon =
    activeModel === 'Gemini 4 Argon' ||
    activeModel === 'Argon 4' ||
    activeModel === 'Gemini 4 Orchestrator';

  useEffect(() => {
    function handleClickOutside(e) {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectModel = (modelId) => {
    onChange({ ...currentConfig, model: modelId });
  };

  const handleSelectReasoning = (lvl) => {
    onChange({ ...currentConfig, reasoning: lvl });
  };

  return (
    <div className="relative inline-block" ref={containerRef}>
      <motion.button
        whileTap={{ scale: 0.97 }}
        onClick={() => setIsOpen(!isOpen)}
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium transition-all duration-200 border ${
          isArgon
            ? 'bg-purple-950/40 border-purple-500/40 text-purple-200 shadow-[0_0_15px_rgba(191,90,242,0.25)]'
            : 'bg-white/[0.05] border-white/10 hover:border-white/20 text-[#f5f5f7]'
        }`}
        title="Configurar IA y Razonamiento para esta etapa"
      >
        <span className="flex items-center justify-center w-4 h-4 rounded-full bg-blue-500/20 text-blue-400">
          {isArgon ? <Cpu className="w-2.5 h-2.5 text-purple-400" /> : <Sparkles className="w-2.5 h-2.5 text-blue-400" />}
        </span>
        <span className="font-semibold tracking-tight">{activeModel}</span>
        <span className="px-1.5 py-0.5 rounded text-[10px] bg-white/10 text-white/70 font-mono">
          {activeReasoning}
        </span>
        <ChevronDown className={`w-3 h-3 text-white/50 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </motion.button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, y: 6, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 4, scale: 0.96 }}
            transition={{ type: 'spring', damping: 25, stiffness: 400 }}
            className="absolute right-0 mt-2 w-72 p-2 rounded-2xl glass-panel shadow-2xl z-50 border border-white/10"
          >
            {/* Header info */}
            <div className="px-3 py-2 border-b border-white/5 mb-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold text-white/50 uppercase tracking-wider">
                  Modelo para esta Etapa
                </span>
                <span className="text-[10px] text-green-400 bg-green-950/40 px-1.5 py-0.5 rounded border border-green-500/20 font-mono">
                  $0 API Cost
                </span>
              </div>
            </div>

            {/* Model list */}
            <div className="space-y-1">
              {MODELS.map((m) => {
                const isSelected = activeModel === m.id;
                return (
                  <button
                    key={m.id}
                    onClick={() => handleSelectModel(m.id)}
                    className={`w-full flex items-start justify-between p-2 rounded-xl text-left transition-all ${
                      isSelected
                        ? 'bg-blue-600/20 border border-blue-500/30 text-white'
                        : 'hover:bg-white/[0.04] text-white/80'
                    }`}
                  >
                    <div className="pr-2">
                      <div className="flex items-center gap-1.5">
                        <span className="text-xs font-semibold">{m.name}</span>
                        <span className="text-[9px] px-1 py-0.2 rounded bg-white/10 text-white/60">
                          {m.tag}
                        </span>
                      </div>
                      <p className="text-[10px] text-white/50 mt-0.5 leading-snug">{m.desc}</p>
                    </div>
                    {isSelected && <Check className="w-3.5 h-3.5 text-blue-400 mt-0.5 shrink-0" />}
                  </button>
                );
              })}
            </div>

            {/* Reasoning level selector */}
            <div className="mt-2 pt-2 border-t border-white/5 px-2">
              <span className="block text-[11px] font-semibold text-white/50 mb-1.5">
                Nivel de Razonamiento (Pensamiento)
              </span>
              <div className="grid grid-cols-4 gap-1 p-1 bg-black/40 rounded-xl border border-white/5">
                {REASONING_LEVELS.map((lvl) => {
                  const isSelected = activeReasoning === lvl;
                  return (
                    <button
                      key={lvl}
                      onClick={() => handleSelectReasoning(lvl)}
                      className={`py-1 text-center text-xs rounded-lg font-medium transition-all ${
                        isSelected
                          ? 'bg-blue-600 text-white shadow-sm font-semibold'
                          : 'text-white/60 hover:text-white hover:bg-white/5'
                      }`}
                    >
                      {lvl}
                    </button>
                  );
                })}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
