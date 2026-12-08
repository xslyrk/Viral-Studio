import React, { useState, useEffect } from 'react';
import { Toaster, toast } from 'sonner';
import { api } from './utils/api';

import Sidebar from './components/Sidebar';
import Header from './components/Header';
import ReferenceDrawer from './components/ReferenceDrawer';
import RulesModal from './components/RulesModal';
import TemplatesView from './components/TemplatesView';
import SettingsView from './components/SettingsView';
import DashboardView from './components/DashboardView';
import BrandFlowNavigator from './components/BrandFlowNavigator';
import AvatarStudioView from './components/AvatarStudioView';

import Stage1Research from './stages/Stage1Research';
import Stage2Script from './stages/Stage2Script';
import Stage3Format from './stages/Stage3Format';
import Stage4Style from './stages/Stage4Style';
import Stage5Assets from './stages/Stage5Assets';
import Stage6Composition from './stages/Stage6Composition';
import Stage7Render from './stages/Stage7Render';

export default function App() {
  const [projects, setProjects] = useState([]);
  const [currentProject, setCurrentProject] = useState(null);
  const [currentStage, setCurrentStage] = useState(1);
  const [activeView, setActiveView] = useState('dashboard'); // 'dashboard' | 'stage' | 'templates' | 'settings'
  const [navigationStep, setNavigationStep] = useState('projects'); // 'projects' | 'objectives' | 'catalog' | 'editor'
  const [selectedObjective, setSelectedObjective] = useState('awareness');
  const [catalogBranch, setCatalogBranch] = useState('product'); // 'product' | 'service' | 'content'
  const [libraryBundle, setLibraryBundle] = useState({
    formats: [],
    narrativeStructures: [],
    attentionElements: [],
    objectiveBlueprints: [],
    industryCatalog: [],
    objectiveMixPresets: []
  });

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('viral_studio_sidebar_collapsed') === 'true';
    } catch {
      return false;
    }
  });
  const [studioSettings, setStudioSettings] = useState({
    language: 'es',
    theme: 'dark',
    favoritePrompts: [],
    activeSystemPromptId: 'sys-default-viral',
    systemPrompts: [],
    activeDesignPromptId: 'des-liquid-glass',
    designPrompts: []
  });
  const [loading, setLoading] = useState(true);

  const [isReferenceDrawerOpen, setIsReferenceDrawerOpen] = useState(false);
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);

  useEffect(() => {
    loadInitialData();
  }, []);

  // Apply active theme class to <html>
  useEffect(() => {
    const theme = studioSettings?.theme || 'dark';
    const root = document.documentElement;
    root.classList.remove('theme-dark', 'theme-light', 'theme-midnight');
    root.classList.add(`theme-${theme}`);
  }, [studioSettings?.theme]);

  const loadInitialData = async () => {
    setLoading(true);
    try {
      const [projRes, settingsRes, formatsRes] = await Promise.all([
        api.getProjects(),
        api.getSettingsStatus().catch(() => ({})),
        api.getFormats().catch(() => ({}))
      ]);
      const loadedProjects = projRes.projects || [];
      setProjects(loadedProjects);
      if (loadedProjects.length > 0 && !currentProject) {
        setCurrentProject(loadedProjects[0]);
      }
      if (settingsRes?.studioSettings) {
        setStudioSettings(settingsRes.studioSettings);
      }
      if (formatsRes?.objectiveBlueprints) {
        setLibraryBundle({
          formats: formatsRes.formats || [],
          narrativeStructures: formatsRes.narrativeStructures || [],
          attentionElements: formatsRes.attentionElements || [],
          objectiveBlueprints: formatsRes.objectiveBlueprints || [],
          industryCatalog: formatsRes.industryCatalog || [],
          objectiveMixPresets: formatsRes.objectiveMixPresets || []
        });
      }
    } catch (err) {
      console.warn('Initial load error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleToggleSidebar = () => {
    setIsSidebarCollapsed((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('viral_studio_sidebar_collapsed', String(next));
      } catch {}
      return next;
    });
  };

  const syncProjectInList = (proj) => {
    if (!proj) return;
    setCurrentProject(proj);
    setProjects((prev) => {
      const exists = prev.some((p) => p.id === proj.id);
      return exists ? prev.map((p) => (p.id === proj.id ? proj : p)) : [proj, ...prev];
    });
  };

  const handleSelectBrandProject = async (projectId) => {
    try {
      const res = await api.getProject(projectId);
      syncProjectInList(res.project);
      setActiveView('stage');
      setNavigationStep('objectives');
    } catch (err) {
      toast.error(`Error al cargar proyecto: ${err.message}`);
    }
  };

  const handleSelectBrandInDashboard = async (projectId) => {
    try {
      const res = await api.getProject(projectId);
      syncProjectInList(res.project);
    } catch (err) {
      toast.error(`Error al cambiar marca: ${err.message}`);
    }
  };

  const handleNavigateToStage1Radar = async (projectId) => {
    try {
      const res = await api.getProject(projectId);
      syncProjectInList(res.project);
      setCurrentStage(1);
      setActiveView('stage');
      setNavigationStep('editor');
    } catch (err) {
      toast.error(err.message);
    }
  };

  const handleCreateBrandProject = async (name) => {
    try {
      const res = await api.createProject(name);
      syncProjectInList(res.project);
      setActiveView('stage');
      setNavigationStep('objectives');
      toast.success(`Proyecto de marca "${name}" creado`);
    } catch (err) {
      toast.error(`Error al crear proyecto: ${err.message}`);
    }
  };

  const handleOpenVideoInEditor = (updatedProject) => {
    syncProjectInList(updatedProject);
    setCurrentStage(updatedProject.currentStage || 1);
    setActiveView('stage');
    setNavigationStep('editor');
  };

  const handleUpdateProject = async (updatedData) => {
    try {
      syncProjectInList(updatedData);
      const res = await api.updateProject(updatedData.id, updatedData);
      if (res?.project) {
        syncProjectInList(res.project);
      }
    } catch (err) {
      toast.error(`Error al guardar cambios: ${err.message}`);
    }
  };

  const handleSelectStage = (stageId) => {
    setActiveView('stage');
    setNavigationStep('editor');
    setCurrentStage(stageId);
    if (currentProject) {
      const updated = {
        ...currentProject,
        currentStage: stageId
      };
      handleUpdateProject(updated);
    }
  };

  const handleNavigateStep = (step) => {
    setActiveView('stage');
    setNavigationStep(step);
  };

  // Stage model config
  const stageKey = String(currentStage);
  const defaultModelForStage = (stageId) => {
    if (stageId === 6 || stageId === 1 || stageId === 2) {
      return { model: 'Gemini 4 Orchestrator', reasoning: 'High' };
    }
    return { model: 'Gemini 4 Hydrogen', reasoning: 'Medium' };
  };

  const stageModelConfig = currentProject?.stageModels?.[stageKey] || defaultModelForStage(currentStage);

  const handleChangeStageModel = (newConfig) => {
    if (!currentProject) return;
    const updated = {
      ...currentProject,
      stageModels: {
        ...(currentProject.stageModels || {}),
        [stageKey]: newConfig
      }
    };
    handleUpdateProject(updated);
  };

  const language = studioSettings?.language || 'es';
  const isLightTheme = studioSettings?.theme === 'light';

  return (
    <div className="studio-shell h-screen bg-[#000000] text-[#f5f5f7] flex font-sans selection:bg-blue-500/30 overflow-hidden">
      <Toaster position="top-right" theme={isLightTheme ? 'light' : 'dark'} richColors />

      <Sidebar
        activeView={activeView}
        navigationStep={navigationStep}
        onNavigateStep={handleNavigateStep}
        hasActiveProject={Boolean(currentProject)}
        hasActiveVideo={Boolean(currentProject?.activeVideo)}
        currentStage={currentStage}
        onSelectStage={handleSelectStage}
        onSelectView={setActiveView}
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={handleToggleSidebar}
        language={language}
        studioSettings={studioSettings}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Header
          project={currentProject}
          activeView={activeView}
          navigationStep={navigationStep}
          onNavigateStep={handleNavigateStep}
          currentStage={currentStage}
          stageModelConfig={stageModelConfig}
          onChangeStageModel={handleChangeStageModel}
          onOpenReferenceDrawer={() => setIsReferenceDrawerOpen(true)}
          onOpenRulesModal={() => setIsRulesModalOpen(true)}
          language={language}
        />

        <main className="flex-1 max-w-7xl w-full mx-auto px-3 sm:px-4 py-2 sm:py-2.5 flex flex-col min-h-0 overflow-hidden">
          {activeView === 'settings' ? (
            <SettingsView
              studioSettings={studioSettings}
              onSettingsChange={setStudioSettings}
            />
          ) : activeView === 'avatars' ? (
            <AvatarStudioView
              project={currentProject}
              onUpdateProject={handleUpdateProject}
              onProjectSynced={syncProjectInList}
              onOpenStage={handleSelectStage}
              onOpenSettings={() => setActiveView('settings')}
              studioSettings={studioSettings}
            />
          ) : activeView === 'templates' ? (
            <TemplatesView
              project={currentProject}
              onUpdateProject={handleUpdateProject}
              onProjectSynced={syncProjectInList}
              language={language}
            />
          ) : loading ? (
            <div className="h-96 flex items-center justify-center">
              <div className="flex flex-col items-center gap-3">
                <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
                <span className="text-xs text-white/50 font-medium">Iniciando Viral Studio...</span>
              </div>
            </div>
          ) : activeView === 'dashboard' ? (
            <DashboardView
              projects={projects}
              currentProject={currentProject}
              onSelectBrandForDashboard={handleSelectBrandInDashboard}
              onProjectUpdated={syncProjectInList}
              onOpenVideoInEditor={handleOpenVideoInEditor}
              onNavigateToStage1Radar={handleNavigateToStage1Radar}
              onOpenSettings={() => setActiveView('settings')}
            />
          ) : navigationStep !== 'editor' || !currentProject?.activeVideo ? (
            <BrandFlowNavigator
              navigationStep={navigationStep === 'editor' ? 'catalog' : navigationStep}
              setNavigationStep={setNavigationStep}
              projects={projects}
              currentProject={currentProject}
              selectedObjective={selectedObjective}
              setSelectedObjective={setSelectedObjective}
              catalogBranch={catalogBranch}
              setCatalogBranch={setCatalogBranch}
              libraryBundle={libraryBundle}
              onSelectBrandProject={handleSelectBrandProject}
              onCreateBrandProject={handleCreateBrandProject}
              onProjectUpdated={syncProjectInList}
              onOpenVideoInEditor={handleOpenVideoInEditor}
            />
          ) : (
            <div
              className={`flex-1 min-h-0 flex flex-col ${
                currentStage === 1 || currentStage === 2 || currentStage === 4
                  ? 'overflow-hidden'
                  : 'overflow-y-auto'
              }`}
            >
              {currentStage === 1 && (
                <Stage1Research
                  project={currentProject}
                  onUpdateProject={handleUpdateProject}
                  onProjectSynced={syncProjectInList}
                  stageModelConfig={stageModelConfig}
                  libraryBundle={libraryBundle}
                  onNextStage={() => handleSelectStage(2)}
                />
              )}
              {currentStage === 2 && (
                <Stage2Script
                  project={currentProject}
                  onUpdateProject={handleUpdateProject}
                  stageModelConfig={stageModelConfig}
                  libraryBundle={libraryBundle}
                  onNextStage={() => handleSelectStage(3)}
                />
              )}
              {currentStage === 3 && (
                <Stage3Format
                  project={currentProject}
                  onUpdateProject={handleUpdateProject}
                  onProjectSynced={syncProjectInList}
                  libraryBundle={libraryBundle}
                  onNextStage={() => handleSelectStage(4)}
                />
              )}
              {currentStage === 4 && (
                <Stage4Style
                  project={currentProject}
                  onUpdateProject={handleUpdateProject}
                  onProjectSynced={syncProjectInList}
                  onNextStage={() => handleSelectStage(5)}
                  language={language}
                />
              )}
              {currentStage === 5 && (
                <Stage5Assets
                  project={currentProject}
                  onUpdateProject={handleUpdateProject}
                  onProjectSynced={syncProjectInList}
                  onNextStage={() => handleSelectStage(6)}
                />
              )}
              {currentStage === 6 && (
                <Stage6Composition
                  project={currentProject}
                  onUpdateProject={handleUpdateProject}
                  onProjectSynced={syncProjectInList}
                  stageModelConfig={stageModelConfig}
                  onChangeStageModel={handleChangeStageModel}
                  onNextStage={() => handleSelectStage(7)}
                />
              )}
              {currentStage === 7 && (
                <Stage7Render
                  project={currentProject}
                  onUpdateProject={handleUpdateProject}
                />
              )}
            </div>
          )}
        </main>
      </div>

      <ReferenceDrawer
        isOpen={isReferenceDrawerOpen}
        onClose={() => setIsReferenceDrawerOpen(false)}
        project={currentProject}
        onProjectUpdated={async () => {
          if (currentProject) {
            const res = await api.getProject(currentProject.id);
            syncProjectInList(res.project);
          }
        }}
      />

      <RulesModal
        isOpen={isRulesModalOpen}
        onClose={() => setIsRulesModalOpen(false)}
        project={currentProject}
        onUpdateProject={handleUpdateProject}
      />
    </div>
  );
}
