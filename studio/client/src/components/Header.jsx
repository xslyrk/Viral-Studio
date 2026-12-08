import React from 'react';
import { FolderKanban, Film, ChevronRight, ShieldAlert, Target, Layers } from 'lucide-react';
import { STAGES } from './StageSelector';
import AiModelPill from './AiModelPill';
import { t } from '../utils/i18n';

const OBJECTIVE_NAMES = {
  awareness: 'Awareness',
  interaction: 'Interacción',
  authority: 'Autoridad',
  conversion: 'Conversión'
};

export default function Header({
  project,
  activeView = 'stage',
  navigationStep = 'projects',
  onNavigateStep,
  currentStage = 1,
  stageModelConfig,
  onChangeStageModel,
  onOpenReferenceDrawer,
  onOpenRulesModal,
  language = 'es'
}) {
  const refCount = project?.references?.length || 0;
  const rulesCount =
    (project?.brandStrategy?.rules?.include?.length || 0) +
    (project?.brandStrategy?.rules?.avoid?.length || 0);

  const stageObj = STAGES.find((s) => s.id === currentStage);
  const activeVideo = project?.activeVideo;
  const videoObjName = OBJECTIVE_NAMES[activeVideo?.objective] || '';

  const activeModeLabel =
    project?.productionMode === 'avatar-only'
      ? '100% Avatar'
      : project?.productionMode === 'hybrid'
      ? 'Híbrido'
      : 'Motion';
  const activeRatioLabel = project?.aspectRatio || project?.activeVideo?.aspectRatio || '9:16';

  const contextLabel =
    activeView === 'dashboard'
      ? t(language, 'header.dashboardTitle', 'Dashboard • Radar de Temas & Métricas Instagram')
      : activeView === 'avatars'
      ? 'Avatar & UGC Studio • Avatares, Prompts y Compositor Multi-Modo'
      : activeView === 'templates'
      ? t(language, 'header.templatesTitle', 'Biblioteca de Plantillas Visuales')
      : activeView === 'settings'
      ? t(language, 'header.settingsTitle', 'Configuración del Estudio')
      : navigationStep === 'projects'
      ? 'Selector de Proyectos & Marcas'
      : navigationStep === 'objectives'
      ? `Objetivos de Etapa • ${project?.name || ''}`
      : navigationStep === 'catalog'
      ? `Catálogo de ${project?.name || 'Marca'}`
      : `${t(language, 'header.stagePrefix', 'Etapa')} ${currentStage} • ${t(
          language,
          `stages.${currentStage}.name`,
          stageObj?.name || ''
        )}`;

  return (
    <header className="studio-header sticky top-0 z-30 border-b border-white/[0.07] bg-black/75 backdrop-blur-2xl shrink-0">
      <div className="max-w-7xl mx-auto px-4 h-16 flex items-center justify-between gap-4">
        {/* Left: Brand Breadcrumbs & Active Video */}
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => onNavigateStep && onNavigateStep('projects')}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs text-white/90 transition-all shrink-0"
            title="Volver al selector de Proyectos en tarjetas"
          >
            <FolderKanban className="w-3.5 h-3.5 text-blue-400" />
            <span className="font-semibold">Proyectos</span>
          </button>

          {project && navigationStep !== 'projects' && (
            <>
              <ChevronRight className="w-3 h-3 text-white/30 shrink-0" />
              <button
                type="button"
                onClick={() => onNavigateStep && onNavigateStep('objectives')}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs text-white/90 transition-all max-w-[160px] shrink-0"
                title="Ir a los 4 Objetivos de la marca"
              >
                <span className="font-bold truncate text-blue-300">{project.name}</span>
              </button>
            </>
          )}

          {project && (navigationStep === 'catalog' || navigationStep === 'editor') && (
            <>
              <ChevronRight className="w-3 h-3 text-white/30 shrink-0 hidden sm:block" />
              <button
                type="button"
                onClick={() => onNavigateStep && onNavigateStep('catalog')}
                className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-xs text-white/80 transition-all shrink-0"
                title="Volver a Producto / Servicio / Contenido"
              >
                <Layers className="w-3.5 h-3.5 text-cyan-400" />
                <span>{videoObjName || 'Catálogo'}</span>
              </button>
            </>
          )}

          {navigationStep === 'editor' && activeVideo && activeView === 'stage' ? (
            <div className="hidden lg:flex items-center gap-2 min-w-0 pl-1">
              <ChevronRight className="w-3 h-3 text-white/30 shrink-0" />
              <span className="text-xs font-semibold text-white truncate max-w-[200px]" title={activeVideo.title}>
                {activeVideo.title}
              </span>
              <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/5 border border-white/10 text-cyan-300 shrink-0">
                {activeRatioLabel} • {activeModeLabel}
              </span>
              <span className="text-[11px] text-white/45 shrink-0">• {contextLabel}</span>
            </div>
          ) : (
            <span className="hidden md:inline-block text-xs font-medium text-white/55 truncate pl-2">
              {contextLabel}
            </span>
          )}
        </div>

        {/* Right: Stage AI Model Selector, Rules & References (shown when editing a video) */}
        <div className="flex items-center gap-2.5 shrink-0">
          {activeView === 'stage' && navigationStep === 'editor' && activeVideo && (
            <>
              <AiModelPill
                stageId={currentStage}
                currentConfig={stageModelConfig}
                onChange={onChangeStageModel}
              />

              <button
                type="button"
                onClick={onOpenRulesModal}
                className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/90 transition-all"
                title="Reglas & Consideraciones de este video"
              >
                <ShieldAlert className="w-3.5 h-3.5 text-amber-400" />
                <span className="hidden lg:inline">{t(language, 'header.rules', 'Reglas')}</span>
                {rulesCount > 0 && (
                  <span className="flex items-center justify-center w-4 h-4 rounded-full bg-amber-500/20 text-amber-300 text-[10px] font-mono border border-amber-500/30">
                    {rulesCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenReferenceDrawer}
                className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] border border-white/10 text-white/90 transition-all"
                title="Módulo de Videos de Referencia (yt-dlp + Whisper + FFmpeg)"
              >
                <Film className="w-3.5 h-3.5 text-cyan-400" />
                <span className="hidden md:inline">{t(language, 'header.references', 'Referencias')}</span>
                {refCount > 0 && (
                  <span className="flex items-center justify-center w-4 h-4 rounded-full bg-cyan-500/20 text-cyan-300 text-[10px] font-mono border border-cyan-500/30">
                    {refCount}
                  </span>
                )}
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
