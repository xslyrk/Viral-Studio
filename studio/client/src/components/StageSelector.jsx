import React from 'react';
import { motion } from 'framer-motion';
import {
  Target,
  FileText,
  LayoutGrid,
  Palette,
  Volume2,
  Layers,
  CheckCircle2
} from 'lucide-react';

export const STAGES = [
  { id: 1, name: 'Estrategia de Marca', short: '1. Estrategia', icon: Target },
  { id: 2, name: 'Guion & Voz', short: '2. Guion', icon: FileText },
  { id: 3, name: 'Formato Viral', short: '3. Formato', icon: LayoutGrid },
  { id: 4, name: 'Estilo Visual', short: '4. Estilo', icon: Palette },
  { id: 5, name: 'Assets & SFX', short: '5. Assets', icon: Volume2 },
  { id: 6, name: 'Composición', short: '6. GSAP', icon: Layers },
  { id: 7, name: 'Auditoría & Render', short: '7. Render', icon: CheckCircle2 },
];

export default function StageSelector({ currentStage, onSelectStage }) {
  return (
    <nav className="flex items-center justify-between p-1.5 rounded-2xl glass-panel-subtle border border-white/[0.08] max-w-4xl mx-auto">
      {STAGES.map((stage) => {
        const isActive = currentStage === stage.id;
        const isPast = currentStage > stage.id;
        const Icon = stage.icon;

        return (
          <button
            key={stage.id}
            onClick={() => onSelectStage(stage.id)}
            className="relative flex-1 flex items-center justify-center gap-2 py-2 px-2.5 rounded-xl text-xs font-medium transition-colors group"
          >
            {/* Active sliding spring pill */}
            {isActive && (
              <motion.div
                layoutId="active-stage-pill"
                transition={{ type: 'spring', stiffness: 450, damping: 35 }}
                className="absolute inset-0 bg-white/[0.09] border border-white/20 rounded-xl shadow-sm"
              />
            )}

            <div className="relative z-10 flex items-center gap-2">
              <span
                className={`flex items-center justify-center w-5 h-5 rounded-lg text-[10px] font-bold transition-all ${
                  isActive
                    ? 'bg-blue-500 text-white shadow-[0_0_10px_rgba(10,132,255,0.5)]'
                    : isPast
                    ? 'bg-white/10 text-white/80'
                    : 'bg-white/5 text-white/40 group-hover:text-white/70'
                }`}
              >
                <Icon className="w-3 h-3" />
              </span>
              <span
                className={`hidden md:inline transition-colors font-medium tracking-tight ${
                  isActive
                    ? 'text-white font-semibold'
                    : isPast
                    ? 'text-white/80'
                    : 'text-white/40 group-hover:text-white/70'
                }`}
              >
                {stage.short}
              </span>
            </div>
          </button>
        );
      })}
    </nav>
  );
}
