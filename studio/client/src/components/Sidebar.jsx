import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Video,
  PanelLeftClose,
  PanelLeftOpen,
  LayoutTemplate,
  LayoutDashboard,
  Settings,
  ChevronRight,
  FolderKanban,
  Target,
  Layers,
  ArrowLeft,
  UserRound
} from 'lucide-react';
import { STAGES } from './StageSelector';
import { t } from '../utils/i18n';

export default function Sidebar({
  activeView = 'stage',
  navigationStep = 'projects',
  onNavigateStep,
  hasActiveProject = false,
  hasActiveVideo = false,
  currentStage = 1,
  onSelectStage,
  onSelectView,
  isCollapsed = false,
  onToggleCollapse,
  language = 'es',
  studioSettings = null
}) {
  const [isHovered, setIsHovered] = useState(false);

  const activeSystemPrompt = studioSettings?.systemPrompts?.find(
    (p) => p.id === studioSettings?.activeSystemPromptId
  );

  const isInVideoEditor = activeView === 'stage' && navigationStep === 'editor' && hasActiveVideo;

  return (
    <aside
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      className={`studio-sidebar relative z-40 h-screen shrink-0 flex flex-col border-r border-white/[0.08] bg-black/80 backdrop-blur-2xl transition-all duration-300 ease-out select-none ${
        isCollapsed ? 'w-[68px]' : 'w-64'
      }`}
    >
      {/* Top App Branding + Collapse / Hover-Expand Control */}
      <div className="h-16 px-3 flex items-center justify-between border-b border-white/[0.07] relative shrink-0">
        {isCollapsed ? (
          <div className="w-full flex items-center justify-center relative">
            <button
              type="button"
              onClick={onToggleCollapse}
              title={t(language, 'sidebar.expand', 'Expandir barra lateral')}
              className="group relative flex items-center justify-center focus:outline-none"
            >
              <div
                className={`w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 p-[1px] shadow-[0_0_20px_rgba(10,132,255,0.4)] transition-all duration-200 ${
                  isHovered ? 'opacity-20 scale-95' : 'opacity-100 scale-100'
                }`}
              >
                <div className="w-full h-full bg-black/90 rounded-[11px] flex items-center justify-center">
                  <Video className="w-4 h-4 text-blue-400" />
                </div>
              </div>

              <AnimatePresence>
                {isHovered && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.8 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.15 }}
                    className="absolute inset-0 flex items-center justify-center rounded-xl bg-blue-500/20 border border-blue-400/50 text-blue-300 shadow-[0_0_18px_rgba(10,132,255,0.45)]"
                  >
                    <PanelLeftOpen className="w-4 h-4" />
                  </motion.div>
                )}
              </AnimatePresence>
            </button>

            <AnimatePresence>
              {isHovered && (
                <motion.button
                  type="button"
                  initial={{ opacity: 0, x: -4 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -4 }}
                  transition={{ duration: 0.15 }}
                  onClick={onToggleCollapse}
                  title={t(language, 'sidebar.expand', 'Expandir barra lateral')}
                  className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-lg border border-blue-400/50 hover:bg-blue-500 transition-colors z-50"
                >
                  <ChevronRight className="w-3.5 h-3.5" />
                </motion.button>
              )}
            </AnimatePresence>
          </div>
        ) : (
          <>
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-600 via-indigo-600 to-cyan-400 p-[1px] shadow-[0_0_20px_rgba(10,132,255,0.4)] shrink-0">
                <div className="w-full h-full bg-black/90 rounded-[11px] flex items-center justify-center">
                  <Video className="w-4 h-4 text-blue-400" />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h1 className="text-sm font-bold tracking-tight text-white truncate">
                    VIRAL STUDIO
                  </h1>
                  <span className="text-[9px] uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-blue-500/10 text-blue-400 border border-blue-500/20 font-semibold font-mono shrink-0">
                    Brand
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onToggleCollapse}
              title={t(language, 'sidebar.collapse', 'Colapsar barra lateral')}
              className="p-1.5 rounded-lg text-white/50 hover:text-white hover:bg-white/[0.07] transition-colors shrink-0"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          </>
        )}
      </div>

      {/* Main Navigation */}
      <div className="flex-1 overflow-y-auto py-3 px-2.5 space-y-5">
        {/* Group 0: Dashboard (Primera Opción) */}
        <div>
          <button
            type="button"
            onClick={() => onSelectView('dashboard')}
            title={isCollapsed ? t(language, 'sidebar.dashboard', 'Dashboard') : undefined}
            className={`relative w-full flex items-center gap-3 rounded-xl transition-colors group ${
              isCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'
            }`}
          >
            {activeView === 'dashboard' && (
              <motion.div
                layoutId="sidebar-active-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 bg-gradient-to-r from-blue-500/20 to-cyan-500/10 border border-blue-400/35 rounded-xl shadow-sm"
              />
            )}

            <span
              className={`relative z-10 flex items-center justify-center w-7 h-7 rounded-lg shrink-0 transition-all ${
                activeView === 'dashboard'
                  ? 'bg-blue-500 text-white shadow-[0_0_12px_rgba(10,132,255,0.5)]'
                  : 'bg-white/[0.04] text-blue-400/80 group-hover:text-blue-300 group-hover:bg-white/[0.08]'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
            </span>

            {!isCollapsed && (
              <div className="relative z-10 flex-1 flex items-center justify-between min-w-0">
                <span
                  className={`text-xs tracking-tight truncate ${
                    activeView === 'dashboard'
                      ? 'text-white font-semibold'
                      : 'text-white/75 font-medium group-hover:text-white'
                  }`}
                >
                  {t(language, 'sidebar.dashboard', 'Dashboard')}
                </span>
                <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-blue-500/15 text-blue-300 border border-blue-500/25">
                  Radar
                </span>
              </div>
            )}
          </button>
        </div>

        {/* Group 1: Brand Architecture Navigation */}
        <div className="pt-2 border-t border-white/[0.07]">
          {!isCollapsed && (
            <div className="px-2.5 mb-2 text-[10px] font-bold uppercase tracking-wider text-white/40">
              Navegación de Marca
            </div>
          )}

          <nav className="space-y-1">
            {[
              { id: 'projects', label: '1. Proyectos', icon: FolderKanban, enabled: true },
              { id: 'objectives', label: '2. Objetivos', icon: Target, enabled: hasActiveProject },
              { id: 'catalog', label: '3. Catálogo', icon: Layers, enabled: hasActiveProject }
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeView === 'stage' && navigationStep === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={!item.enabled}
                  onClick={() => {
                    onSelectView('stage');
                    onNavigateStep(item.id);
                  }}
                  title={isCollapsed ? item.label : undefined}
                  className={`relative w-full flex items-center gap-3 rounded-xl transition-colors group disabled:opacity-35 disabled:cursor-not-allowed ${
                    isCollapsed ? 'justify-center px-0 py-2' : 'px-3 py-2'
                  }`}
                >
                  {isActive && (
                    <motion.div
                      layoutId="sidebar-active-pill"
                      transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      className="absolute inset-0 bg-white/[0.09] border border-white/15 rounded-xl shadow-sm"
                    />
                  )}
                  <span
                    className={`relative z-10 flex items-center justify-center w-7 h-7 rounded-lg shrink-0 ${
                      isActive ? 'bg-blue-500 text-white' : 'bg-white/[0.04] text-white/55 group-hover:text-white'
                    }`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </span>
                  {!isCollapsed && (
                    <span className={`relative z-10 text-xs truncate ${isActive ? 'text-white font-semibold' : 'text-white/65'}`}>
                      {item.label}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Group 2: 7 Production Stages (Active when inside a video) */}
        {isInVideoEditor && (
          <div className="pt-3 border-t border-white/[0.07]">
            {!isCollapsed && (
              <div className="px-2.5 mb-2 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-white/40">
                  {t(language, 'sidebar.production', 'Flujo del Video')}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigateStep('catalog')}
                  className="text-[10px] text-blue-400 hover:text-blue-300 flex items-center gap-0.5"
                >
                  <ArrowLeft className="w-2.5 h-2.5" /> Salir
                </button>
              </div>
            )}

            <nav className="space-y-1">
              {STAGES.map((stage) => {
                const Icon = stage.icon;
                const isActive = activeView === 'stage' && currentStage === stage.id;
                const isPast = activeView === 'stage' && currentStage > stage.id;
                const label = t(language, `stages.${stage.id}.short`, stage.short);
                const fullName = t(language, `stages.${stage.id}.name`, stage.name);

                return (
                  <button
                    key={stage.id}
                    type="button"
                    onClick={() => onSelectStage(stage.id)}
                    title={isCollapsed ? `${stage.id}. ${fullName}` : fullName}
                    className={`relative w-full flex items-center gap-3 rounded-xl transition-colors group ${
                      isCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2'
                    }`}
                  >
                    {isActive && (
                      <motion.div
                        layoutId="sidebar-active-pill"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                        className="absolute inset-0 bg-white/[0.09] border border-white/15 rounded-xl shadow-sm"
                      />
                    )}

                    <span
                      className={`relative z-10 flex items-center justify-center w-7 h-7 rounded-lg text-xs font-bold shrink-0 transition-all ${
                        isActive
                          ? 'bg-blue-500 text-white shadow-[0_0_12px_rgba(10,132,255,0.5)]'
                          : isPast
                          ? 'bg-white/10 text-white/85'
                          : 'bg-white/[0.04] text-white/45 group-hover:text-white/80 group-hover:bg-white/[0.08]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </span>

                    {!isCollapsed && (
                      <span
                        className={`relative z-10 text-xs tracking-tight truncate transition-colors ${
                          isActive
                            ? 'text-white font-semibold'
                            : isPast
                            ? 'text-white/80 font-medium'
                            : 'text-white/55 font-medium group-hover:text-white/90'
                        }`}
                      >
                        {label}
                      </span>
                    )}
                  </button>
                );
              })}
            </nav>
          </div>
        )}

        {/* Group 3: Library / Templates */}
        <div className="pt-3 border-t border-white/[0.07]">
          {!isCollapsed && (
            <div className="px-2.5 mb-2 text-[10px] font-bold uppercase tracking-wider text-white/40">
              {t(language, 'sidebar.library', 'Biblioteca')}
            </div>
          )}

          <button
            type="button"
            onClick={() => onSelectView('templates')}
            title={isCollapsed ? t(language, 'sidebar.templates', 'Plantillas') : undefined}
            className={`relative w-full flex items-center gap-3 rounded-xl transition-colors group ${
              isCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'
            }`}
          >
            {activeView === 'templates' && (
              <motion.div
                layoutId="sidebar-active-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 bg-white/[0.09] border border-white/15 rounded-xl shadow-sm"
              />
            )}

            <span
              className={`relative z-10 flex items-center justify-center w-7 h-7 rounded-lg shrink-0 transition-all ${
                activeView === 'templates'
                  ? 'bg-blue-500 text-white shadow-[0_0_12px_rgba(10,132,255,0.5)]'
                  : 'bg-white/[0.04] text-cyan-400/80 group-hover:text-cyan-300 group-hover:bg-white/[0.08]'
              }`}
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
            </span>

            {!isCollapsed && (
              <div className="relative z-10 flex-1 flex items-center justify-between min-w-0">
                <span
                  className={`text-xs tracking-tight truncate ${
                    activeView === 'templates'
                      ? 'text-white font-semibold'
                      : 'text-white/70 font-medium group-hover:text-white'
                  }`}
                >
                  {t(language, 'sidebar.templates', 'Plantillas')}
                </span>
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded-md bg-cyan-500/15 text-cyan-300 border border-cyan-500/25">
                  700+
                </span>
              </div>
            )}
          </button>

          <button
            type="button"
            onClick={() => onSelectView('avatars')}
            title={isCollapsed ? 'Avatar & UGC Studio' : undefined}
            className={`relative mt-1 w-full flex items-center gap-3 rounded-xl transition-colors group ${
              isCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'
            }`}
          >
            {activeView === 'avatars' && (
              <motion.div
                layoutId="sidebar-active-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                className="absolute inset-0 bg-gradient-to-r from-violet-500/20 to-cyan-500/10 border border-violet-400/35 rounded-xl shadow-sm"
              />
            )}

            <span
              className={`relative z-10 flex items-center justify-center w-7 h-7 rounded-lg shrink-0 transition-all ${
                activeView === 'avatars'
                  ? 'bg-violet-500 text-white shadow-[0_0_12px_rgba(139,92,246,0.5)]'
                  : 'bg-white/[0.04] text-violet-400/80 group-hover:text-violet-300 group-hover:bg-white/[0.08]'
              }`}
            >
              <UserRound className="w-3.5 h-3.5" />
            </span>

            {!isCollapsed && (
              <div className="relative z-10 flex-1 flex items-center justify-between min-w-0">
                <span
                  className={`text-xs tracking-tight truncate ${
                    activeView === 'avatars'
                      ? 'text-white font-semibold'
                      : 'text-white/70 font-medium group-hover:text-white'
                  }`}
                >
                  Avatar & UGC Studio
                </span>
                <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded-md bg-violet-500/15 text-violet-300 border border-violet-500/25">
                  UGC
                </span>
              </div>
            )}
          </button>
        </div>
      </div>

      {/* Footer: Settings */}
      <div className="mt-auto p-2.5 border-t border-white/[0.07] shrink-0">
        <button
          type="button"
          onClick={() => onSelectView('settings')}
          title={isCollapsed ? t(language, 'sidebar.settings', 'Configuración') : undefined}
          className={`relative w-full flex items-center gap-3 rounded-xl transition-colors group ${
            isCollapsed ? 'justify-center px-0 py-2.5' : 'px-3 py-2.5'
          }`}
        >
          {activeView === 'settings' && (
            <motion.div
              layoutId="sidebar-active-pill"
              transition={{ type: 'spring', stiffness: 420, damping: 34 }}
              className="absolute inset-0 bg-white/[0.09] border border-white/15 rounded-xl shadow-sm"
            />
          )}

          <span
            className={`relative z-10 flex items-center justify-center w-7 h-7 rounded-lg shrink-0 transition-all ${
              activeView === 'settings'
                ? 'bg-blue-500 text-white shadow-[0_0_12px_rgba(10,132,255,0.5)]'
                : 'bg-white/[0.04] text-white/60 group-hover:text-white group-hover:bg-white/[0.08]'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
          </span>

          {!isCollapsed && (
            <div className="relative z-10 flex-1 text-left min-w-0">
              <div
                className={`text-xs tracking-tight truncate ${
                  activeView === 'settings'
                    ? 'text-white font-semibold'
                    : 'text-white/80 font-medium group-hover:text-white'
                }`}
              >
                {t(language, 'sidebar.settings', 'Configuración')}
              </div>
              {activeSystemPrompt && (
                <div className="text-[10px] text-white/40 truncate">
                  {activeSystemPrompt.name}
                </div>
              )}
            </div>
          )}
        </button>
      </div>
    </aside>
  );
}
