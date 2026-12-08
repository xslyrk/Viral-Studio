import React, { useState, useEffect } from 'react';
import {
  Settings,
  Globe,
  Moon,
  Sun,
  Sparkles,
  Key,
  Save,
  Wrench,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
  Plus,
  Copy,
  Trash2,
  Edit3,
  Check,
  Brain,
  Palette,
  Instagram,
  Image as ImageIcon,
  Video,
  Shield
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';
import { t } from '../utils/i18n';

function PromptTemplateManager({
  type,
  title,
  subtitle,
  icon: Icon,
  templates = [],
  activeId,
  language = 'es',
  onActivate,
  onSaveTemplate,
  onDeleteTemplate
}) {
  const [editingId, setEditingId] = useState(null);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [content, setContent] = useState('');
  const [setActiveOnSave, setSetActiveOnSave] = useState(true);
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  const openNewEditor = () => {
    setEditingId(null);
    setName('');
    setDescription('');
    setContent('');
    setSetActiveOnSave(true);
    setIsEditorOpen(true);
  };

  const openEditEditor = (tpl) => {
    setEditingId(tpl.id);
    setName(tpl.name || '');
    setDescription(tpl.description || '');
    setContent(tpl.content || '');
    setSetActiveOnSave(tpl.id === activeId);
    setIsEditorOpen(true);
  };

  const openDuplicateEditor = (tpl) => {
    setEditingId(null);
    setName(`${tpl.name} (Copia)`);
    setDescription(tpl.description || '');
    setContent(tpl.content || '');
    setSetActiveOnSave(true);
    setIsEditorOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim() || !content.trim()) {
      toast.error('Nombre y contenido son obligatorios');
      return;
    }
    setSaving(true);
    try {
      await onSaveTemplate(type, {
        id: editingId || undefined,
        name: name.trim(),
        description: description.trim(),
        content: content.trim(),
        setActive: setActiveOnSave
      });
      setIsEditorOpen(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl glass-panel flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/15 text-blue-400 border border-blue-500/20 shrink-0">
            <Icon className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-bold text-white">{title}</h3>
            <p className="text-xs text-white/55 mt-0.5">{subtitle}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={openNewEditor}
          className="px-4 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t(language, 'settings.newTemplate', 'Nueva Plantilla')}</span>
        </button>
      </div>

      {/* Inline Create/Edit Form */}
      {isEditorOpen && (
        <form
          onSubmit={handleSubmit}
          className="p-5 rounded-2xl glass-panel border border-blue-500/30 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h4 className="text-xs font-bold uppercase tracking-wider text-blue-300">
              {editingId
                ? t(language, 'settings.editTemplate', 'Editar Plantilla')
                : t(language, 'settings.newTemplate', 'Nueva Plantilla')}
            </h4>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] font-semibold text-white/70 mb-1">
                Nombre de la Plantilla
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Estilo Documental Cinematográfico"
                className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-white/70 mb-1">
                Descripción corta
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Cuándo o para qué usar esta plantilla"
                className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white focus:outline-none focus:border-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-white/70 mb-1">
              Contenido del Prompt
            </label>
            <textarea
              rows={5}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Escribe las directrices detalladas que seguirá la IA..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-white/75 cursor-pointer">
              <input
                type="checkbox"
                checked={setActiveOnSave}
                onChange={(e) => setSetActiveOnSave(e.target.checked)}
                className="rounded border-white/20 bg-white/10 text-blue-500 focus:ring-blue-500"
              />
              <span>Activar inmediatamente al guardar</span>
            </label>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setIsEditorOpen(false)}
                className="px-4 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold"
              >
                {t(language, 'settings.cancel', 'Cancelar')}
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-4 py-1.5 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
              >
                <Save className="w-3.5 h-3.5" />
                <span>{t(language, 'settings.saveTemplate', 'Guardar Plantilla')}</span>
              </button>
            </div>
          </div>
        </form>
      )}

      {/* Saved Templates List */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {templates.map((tpl) => {
          const isActive = tpl.id === activeId;
          return (
            <div
              key={tpl.id}
              className={`p-4 rounded-2xl glass-card border flex flex-col justify-between gap-3 ${
                isActive
                  ? 'border-blue-500 bg-blue-950/20 shadow-[0_0_24px_rgba(10,132,255,0.18)]'
                  : 'border-white/10'
              }`}
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h4 className="text-xs font-bold text-white truncate">{tpl.name}</h4>
                      {isActive && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          <Check className="w-2.5 h-2.5" />
                          {t(language, 'settings.active', 'Activa')}
                        </span>
                      )}
                    </div>
                    {tpl.description && (
                      <p className="text-[11px] text-white/55 mt-0.5">{tpl.description}</p>
                    )}
                  </div>
                </div>

                <div className="p-2.5 rounded-xl bg-black/40 border border-white/[0.06] font-mono text-[11px] text-white/75 line-clamp-3 leading-relaxed">
                  {tpl.content}
                </div>
              </div>

              <div className="pt-2 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => openEditEditor(tpl)}
                    title={t(language, 'settings.editTemplate', 'Editar Plantilla')}
                    className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-white/65 hover:text-white border border-white/10"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => openDuplicateEditor(tpl)}
                    title={t(language, 'settings.duplicate', 'Duplicar')}
                    className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-white/[0.1] text-white/65 hover:text-white border border-white/10"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  {templates.length > 1 && (
                    <button
                      type="button"
                      onClick={() => onDeleteTemplate(type, tpl.id)}
                      title={t(language, 'settings.delete', 'Eliminar')}
                      className="p-1.5 rounded-lg bg-white/[0.04] hover:bg-red-500/20 text-white/65 hover:text-red-300 border border-white/10"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <button
                  type="button"
                  disabled={isActive}
                  onClick={() => onActivate(type, tpl.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-semibold transition-all ${
                    isActive
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 cursor-default'
                      : 'bg-blue-500/20 hover:bg-blue-500 text-blue-200 hover:text-white border border-blue-500/30'
                  }`}
                >
                  {isActive
                    ? t(language, 'settings.active', 'Activa')
                    : t(language, 'settings.useThisTemplate', 'Usar esta plantilla')}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function SettingsView({ studioSettings, onSettingsChange }) {
  const [activeTab, setActiveTab] = useState('general');
  const [loading, setLoading] = useState(true);
  const [tools, setTools] = useState({});
  const [googleAi, setGoogleAi] = useState({});
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [elevenApiKey, setElevenApiKey] = useState('');
  const [imageGenApiKey, setImageGenApiKey] = useState('');
  const [videoGenApiKey, setVideoGenApiKey] = useState('');
  const [imageGenConfigured, setImageGenConfigured] = useState(false);
  const [dedicatedImageGenKeyConfigured, setDedicatedImageGenKeyConfigured] = useState(false);
  const [videoGenConfigured, setVideoGenConfigured] = useState(false);
  const [instagramToken, setInstagramToken] = useState('');
  const [instagramBusinessId, setInstagramBusinessId] = useState('');
  const [instagramConfigured, setInstagramConfigured] = useState(false);
  const [isSavingEleven, setIsSavingEleven] = useState(false);
  const [isSavingGemini, setIsSavingGemini] = useState(false);
  const [isSavingImageApi, setIsSavingImageApi] = useState(false);
  const [isSavingVideoApi, setIsSavingVideoApi] = useState(false);
  const [isSavingIg, setIsSavingIg] = useState(false);

  const language = studioSettings?.language || 'es';
  const theme = studioSettings?.theme || 'dark';

  useEffect(() => {
    loadStatus();
  }, []);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const data = await api.getSettingsStatus();
      setTools(data.tools || {});
      setGoogleAi(data.googleAiStatus || {});
      setImageGenConfigured(Boolean(data.imageGenConfigured));
      setDedicatedImageGenKeyConfigured(Boolean(data.dedicatedImageGenKeyConfigured));
      setVideoGenConfigured(Boolean(data.videoGenConfigured));
      setInstagramConfigured(Boolean(data.instagramConfigured));
      if (data.instagramBusinessId) {
        setInstagramBusinessId(data.instagramBusinessId);
      }
      if (data.studioSettings && onSettingsChange) {
        onSettingsChange(data.studioSettings);
      }
    } catch (err) {
      toast.error('Error al cargar estado del sistema');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdatePartialSettings = async (partial, successMsg) => {
    try {
      const res = await api.saveSettings(partial);
      if (res.studioSettings && onSettingsChange) {
        onSettingsChange(res.studioSettings);
      }
      if (successMsg) toast.success(successMsg);
    } catch (err) {
      toast.error(`Error al guardar configuración: ${err.message}`);
    }
  };

  const handleSaveEleven = async (e) => {
    e.preventDefault();
    if (!elevenApiKey.trim()) return;
    setIsSavingEleven(true);
    try {
      await api.saveSettings({ elevenLabsApiKey: elevenApiKey.trim() });
      toast.success('API Key de ElevenLabs guardada en .env.local');
      setElevenApiKey('');
      loadStatus();
    } catch (err) {
      toast.error(`Error al guardar: ${err.message}`);
    } finally {
      setIsSavingEleven(false);
    }
  };

  const handleSaveGemini = async (e) => {
    e.preventDefault();
    if (!geminiApiKey.trim()) return;
    setIsSavingGemini(true);
    try {
      await api.saveSettings({ geminiApiKey: geminiApiKey.trim() });
      toast.success('API Key de Gemini guardada en .env.local');
      setGeminiApiKey('');
      loadStatus();
    } catch (err) {
      toast.error(`Error al guardar Gemini API Key: ${err.message}`);
    } finally {
      setIsSavingGemini(false);
    }
  };

  const handleSaveImageGenApi = async (e) => {
    e.preventDefault();
    if (!imageGenApiKey.trim()) return;
    setIsSavingImageApi(true);
    try {
      await api.saveSettings({ imageGenApiKey: imageGenApiKey.trim() });
      toast.success('API Key de Generación de Imágenes (Nano Banana Pro) guardada en .env.local');
      setImageGenApiKey('');
      loadStatus();
    } catch (err) {
      toast.error(`Error al guardar API Key de imagen: ${err.message}`);
    } finally {
      setIsSavingImageApi(false);
    }
  };

  const handleSaveVideoGenApi = async (e) => {
    e.preventDefault();
    if (!videoGenApiKey.trim()) return;
    setIsSavingVideoApi(true);
    try {
      await api.saveSettings({ videoGenApiKey: videoGenApiKey.trim() });
      toast.success('API Key de Generación de Video guardada en .env.local');
      setVideoGenApiKey('');
      loadStatus();
    } catch (err) {
      toast.error(`Error al guardar API Key de video: ${err.message}`);
    } finally {
      setIsSavingVideoApi(false);
    }
  };

  const handleSaveInstagram = async (e) => {
    e.preventDefault();
    if (!instagramBusinessId.trim() && !instagramToken.trim()) return;
    setIsSavingIg(true);
    try {
      await api.saveSettings({
        ...(instagramToken.trim() ? { instagramAccessToken: instagramToken.trim() } : {}),
        ...(instagramBusinessId.trim() ? { instagramBusinessId: instagramBusinessId.trim() } : {})
      });
      toast.success('Credenciales de Instagram Graph API guardadas en .env.local');
      setInstagramToken('');
      loadStatus();
    } catch (err) {
      toast.error(`Error al guardar Instagram: ${err.message}`);
    } finally {
      setIsSavingIg(false);
    }
  };

  const handleActivatePrompt = async (type, id) => {
    const payload =
      type === 'system'
        ? { activeSystemPromptId: id }
        : { activeDesignPromptId: id };
    await handleUpdatePartialSettings(
      payload,
      type === 'system'
        ? 'Plantilla de System Prompt activada'
        : 'Plantilla de Design Prompt activada'
    );
  };

  const handleSavePromptTemplate = async (type, template) => {
    try {
      const res = await api.saveStudioPromptTemplate(type, template);
      if (res.studioSettings && onSettingsChange) {
        onSettingsChange(res.studioSettings);
      }
      toast.success('Plantilla guardada correctamente');
    } catch (err) {
      toast.error(`Error al guardar plantilla: ${err.message}`);
      throw err;
    }
  };

  const handleDeletePromptTemplate = async (type, id) => {
    try {
      const res = await api.deleteStudioPromptTemplate(type, id);
      if (res.studioSettings && onSettingsChange) {
        onSettingsChange(res.studioSettings);
      }
      toast.success('Plantilla eliminada');
    } catch (err) {
      toast.error(`No se pudo eliminar: ${err.message}`);
    }
  };

  const tabs = [
    {
      id: 'general',
      label: `${t(language, 'settings.language', 'Idioma')} & ${t(language, 'settings.theme', 'Tema')}`,
      icon: Globe
    },
    {
      id: 'api',
      label: t(language, 'settings.apiKeys', 'Llaves API & Diagnóstico'),
      icon: Key
    },
    {
      id: 'system',
      label: t(language, 'settings.systemPrompt', 'System Prompt'),
      icon: Brain,
      count: studioSettings?.systemPrompts?.length || 0
    },
    {
      id: 'design',
      label: t(language, 'settings.designPrompt', 'Design Prompt'),
      icon: Palette,
      count: studioSettings?.designPrompts?.length || 0
    }
  ];

  const languageOptions = [
    { id: 'es', name: 'Español', sub: 'Interfaz y generación en español natural', flag: '🇪🇸' },
    { id: 'en', name: 'English', sub: 'UI and prompts in English', flag: '🇺🇸' },
    { id: 'pt', name: 'Português', sub: 'Interface e geração em português', flag: '🇧🇷' }
  ];

  const themeOptions = [
    {
      id: 'dark',
      name: 'Oscuro (Liquid Glass)',
      sub: 'Negro OLED con paneles translúcidos Apple',
      preview: 'bg-[#000000] border-white/20',
      dot: 'bg-blue-500',
      icon: Moon
    },
    {
      id: 'midnight',
      name: 'Medianoche (Ocean Blue)',
      sub: 'Azul profundo con acentos cian y cristal marino',
      preview: 'bg-[#050814] border-cyan-400/30',
      dot: 'bg-cyan-400',
      icon: Sparkles
    },
    {
      id: 'light',
      name: 'Claro (Apple Light)',
      sub: 'Superficie luminosa de alto contraste diurno',
      preview: 'bg-[#f5f5f7] border-slate-300',
      dot: 'bg-blue-600',
      icon: Sun
    }
  ];

  return (
    <div className="h-full flex flex-col gap-4 min-h-0 overflow-hidden">
      {/* Header & Tabs */}
      <div className="shrink-0 p-4 rounded-2xl glass-panel flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-blue-500/15 text-blue-400 border border-blue-500/20">
            <Settings className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base sm:text-lg font-bold tracking-tight text-white">
              {t(language, 'settings.title', 'Configuración del Estudio')}
            </h2>
            <p className="text-xs text-white/55">
              {t(
                language,
                'settings.subtitle',
                'Idioma, tema visual, llaves API y plantillas activas de System Prompt y Design Prompt.'
              )}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`px-3.5 py-2 rounded-xl text-xs font-semibold flex items-center gap-2 border shrink-0 transition-all ${
                  isActive
                    ? 'bg-blue-600/25 border-blue-500/50 text-white shadow-sm'
                    : 'bg-white/[0.03] border-white/10 text-white/60 hover:text-white hover:bg-white/[0.07]'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-blue-300' : 'text-white/45'}`} />
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-md bg-white/10 text-white/75">
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Tab Content */}
      <div className="flex-1 min-h-0 overflow-y-auto pr-1 pb-4 space-y-6">
        {activeTab === 'general' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Language Selection */}
            <div className="p-5 rounded-2xl glass-panel space-y-4">
              <div className="flex items-center gap-2.5">
                <Globe className="w-4 h-4 text-blue-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {t(language, 'settings.language', 'Idioma')}
                  </h3>
                  <p className="text-[11px] text-white/50">
                    Idioma de la navegación principal y preferencia de salida.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {languageOptions.map((opt) => {
                  const selected = language === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        handleUpdatePartialSettings(
                          { language: opt.id },
                          `Idioma cambiado a ${opt.name}`
                        )
                      }
                      className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-all ${
                        selected
                          ? 'bg-blue-500/15 border-blue-500 text-white'
                          : 'bg-white/[0.03] border-white/10 text-white/75 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <span className="text-lg">{opt.flag}</span>
                        <div>
                          <div className="text-xs font-bold text-white">{opt.name}</div>
                          <div className="text-[11px] text-white/50">{opt.sub}</div>
                        </div>
                      </div>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Theme Selection */}
            <div className="p-5 rounded-2xl glass-panel space-y-4">
              <div className="flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-cyan-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    {t(language, 'settings.theme', 'Tema Visual')}
                  </h3>
                  <p className="text-[11px] text-white/50">
                    Cambia la atmósfera cromática de toda la interfaz.
                  </p>
                </div>
              </div>

              <div className="space-y-2.5">
                {themeOptions.map((opt) => {
                  const Icon = opt.icon;
                  const selected = theme === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() =>
                        handleUpdatePartialSettings(
                          { theme: opt.id },
                          `Tema "${opt.name}" aplicado`
                        )
                      }
                      className={`w-full p-3.5 rounded-xl border text-left flex items-center justify-between gap-3 transition-all ${
                        selected
                          ? 'bg-blue-500/15 border-blue-500 text-white'
                          : 'bg-white/[0.03] border-white/10 text-white/75 hover:border-white/25'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-10 h-8 rounded-lg border flex items-center justify-center shrink-0 ${opt.preview}`}
                        >
                          <span className={`w-2.5 h-2.5 rounded-full ${opt.dot}`} />
                        </div>
                        <div>
                          <div className="text-xs font-bold text-white flex items-center gap-1.5">
                            <Icon className="w-3.5 h-3.5 text-blue-400" />
                            <span>{opt.name}</span>
                          </div>
                          <div className="text-[11px] text-white/50">{opt.sub}</div>
                        </div>
                      </div>
                      {selected && (
                        <span className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center shrink-0">
                          <Check className="w-3 h-3" />
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Production Defaults & Social Safe Zones */}
            <div className="lg:col-span-2 p-5 rounded-2xl glass-panel space-y-4">
              <div className="flex items-center gap-2.5">
                <Shield className="w-4 h-4 text-emerald-400" />
                <div>
                  <h3 className="text-sm font-bold text-white">
                    Formato por Defecto & Zona Segura de Redes Sociales
                  </h3>
                  <p className="text-[11px] text-white/50">
                    Define la relación de aspecto inicial (9:16 por defecto), el modo maestro de producción y la guía visual de interfaz RRSS.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-[11px] font-bold text-white/70 uppercase mb-1.5">
                    Aspect Ratio por Defecto
                  </label>
                  <select
                    value={studioSettings?.defaultAspectRatio || '9:16'}
                    onChange={(e) =>
                      handleUpdatePartialSettings(
                        { defaultAspectRatio: e.target.value },
                        `Aspect Ratio por defecto: ${e.target.value}`
                      )
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-400"
                  >
                    <option value="9:16" className="bg-zinc-950">9:16 Vertical (Reels / TikTok / Shorts)</option>
                    <option value="4:5" className="bg-zinc-950">4:5 Portrait (IG Feed / Meta Ads)</option>
                    <option value="1:1" className="bg-zinc-950">1:1 Cuadrado (Feed / LinkedIn)</option>
                    <option value="16:9" className="bg-zinc-950">16:9 Horizontal (YouTube / Web)</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold text-white/70 uppercase mb-1.5">
                    Modo de Producción Predeterminado
                  </label>
                  <select
                    value={studioSettings?.defaultProductionMode || 'hybrid'}
                    onChange={(e) =>
                      handleUpdatePartialSettings(
                        { defaultProductionMode: e.target.value },
                        'Modo de producción actualizado'
                      )
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-black/50 border border-white/10 text-xs text-white focus:outline-none focus:border-emerald-400"
                  >
                    <option value="hybrid" className="bg-zinc-950">Híbrido (Avatar + Motion Graphics)</option>
                    <option value="avatar-only" className="bg-zinc-950">100% Avatar (UGC Orgánico)</option>
                    <option value="motion-only" className="bg-zinc-950">100% Motion Graphics</option>
                  </select>
                </div>

                <div className="flex items-end">
                  <label className="w-full p-2.5 rounded-xl bg-white/[0.03] border border-white/10 flex items-center justify-between gap-2 cursor-pointer">
                    <div>
                      <div className="text-xs font-semibold text-white">Guía Zona Segura RRSS</div>
                      <div className="text-[10px] text-white/45">Solo en preview (nunca en MP4)</div>
                    </div>
                    <input
                      type="checkbox"
                      checked={studioSettings?.showSocialSafeZoneGuide !== false}
                      onChange={(e) =>
                        handleUpdatePartialSettings(
                          { showSocialSafeZoneGuide: e.target.checked },
                          e.target.checked ? 'Guía Zona Segura activada' : 'Guía Zona Segura oculta'
                        )
                      }
                      className="rounded border-white/20 bg-white/10 text-emerald-500 focus:ring-emerald-500"
                    />
                  </label>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'api' && (
          <div className="space-y-5">
            {/* Gemini API Status & Key Card */}
            <div
              className={`p-5 rounded-2xl border relative overflow-hidden ${
                googleAi.connected
                  ? 'bg-gradient-to-br from-blue-950/40 via-purple-950/20 to-black/80 border-blue-500/30'
                  : 'bg-gradient-to-br from-amber-950/40 via-red-950/20 to-black/80 border-amber-500/40'
              }`}
            >
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <div
                    className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border mb-2 ${
                      googleAi.connected
                        ? 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                        : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                    }`}
                  >
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {googleAi.connected
                      ? 'Gemini API Conectada'
                      : 'Modo Offline — Falta GEMINI_API_KEY'}
                  </div>
                  <h3 className="text-base font-bold text-white">
                    Gemini 4 (Orchestrator: Argon + Hydrogen)
                  </h3>
                  <p className="text-xs text-white/70 mt-1 max-w-xl">
                    {googleAi.connected
                      ? 'El servidor está conectado a Google AI Studio / Gemini API usando modelos Gemini 4 Hydrogen, Gemini 4 Argon y Orchestrator.'
                      : 'No hay GEMINI_API_KEY en .env.local. Pega tu clave de Google AI Studio abajo.'}
                  </p>
                </div>
                <span
                  className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg border shrink-0 ${
                    googleAi.connected
                      ? 'text-green-400 bg-green-950/60 border-green-500/30'
                      : 'text-amber-300 bg-amber-950/60 border-amber-500/40'
                  }`}
                >
                  {googleAi.connected ? 'ACTIVO' : 'OFFLINE'}
                </span>
              </div>

              <form onSubmit={handleSaveGemini} className="flex gap-2 mt-2">
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder={
                    googleAi.connected
                      ? 'AIza... (reemplazar clave actual)'
                      : 'AIza... (pegar GEMINI_API_KEY)'
                  }
                  className="flex-1 px-4 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500 font-mono"
                />
                <button
                  type="submit"
                  disabled={isSavingGemini || !geminiApiKey.trim()}
                  className="px-4 py-2 rounded-xl glass-button-primary text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSavingGemini ? 'Guardando...' : 'Guardar Key'}
                </button>
              </form>
            </div>

            {/* ElevenLabs API Key */}
            <div className="p-5 rounded-2xl glass-panel">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-1">
                <Key className="w-4 h-4 text-amber-400" /> API Key de ElevenLabs
              </h3>
              <p className="text-xs text-white/50 mb-3">
                Utilizada para sintetizar locuciones en vivo en la Etapa 2. Se almacena de forma segura en{' '}
                <code className="text-blue-400">.env.local</code>.
              </p>

              <form onSubmit={handleSaveEleven} className="flex gap-2">
                <input
                  type="password"
                  value={elevenApiKey}
                  onChange={(e) => setElevenApiKey(e.target.value)}
                  placeholder="sk_..."
                  className="flex-1 px-4 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500 font-mono"
                />
                <button
                  type="submit"
                  disabled={isSavingEleven || !elevenApiKey.trim()}
                  className="px-4 py-2 rounded-xl glass-button-primary text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSavingEleven ? 'Guardando...' : 'Guardar'}
                </button>
              </form>
            </div>

            {/* Avatar Image Generation API (Nano Banana Pro / Nano Banana 2.1) */}
            <div className="p-5 rounded-2xl glass-panel space-y-3 border border-cyan-500/20">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <ImageIcon className="w-4 h-4 text-cyan-400" /> Generación de Imágenes de Avatar (Nano Banana Pro)
                  </h3>
                  <p className="text-xs text-white/55 mt-0.5">
                    Conecta tu API Key para generar retratos, turnaround sheets y escenas keyframe consistentes directamente desde Avatar & UGC Studio. Si aún no la tienes, puedes copiar los prompts y subir imágenes manualmente.
                  </p>
                </div>
                <span
                  className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg border shrink-0 ${
                    dedicatedImageGenKeyConfigured
                      ? 'text-green-400 bg-green-950/60 border-green-500/30'
                      : imageGenConfigured
                      ? 'text-cyan-300 bg-cyan-950/60 border-cyan-500/30'
                      : 'text-amber-300 bg-amber-950/60 border-amber-500/30'
                  }`}
                >
                  {dedicatedImageGenKeyConfigured
                    ? 'API CONFIGURADA'
                    : imageGenConfigured
                    ? 'VÍA GEMINI KEY'
                    : 'SIN CONFIGURAR'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                <div className="sm:col-span-5">
                  <label className="block text-[10px] font-bold text-white/55 uppercase mb-1">
                    Modelo de Imagen Activo
                  </label>
                  <select
                    value={studioSettings?.imageGenProvider || 'nano-banana-pro'}
                    onChange={(e) =>
                      handleUpdatePartialSettings(
                        { imageGenProvider: e.target.value },
                        `Proveedor de imagen: ${e.target.value}`
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white focus:outline-none focus:border-cyan-400"
                  >
                    <option value="nano-banana-pro" className="bg-zinc-950">Nano Banana Pro (gemini-3-pro-image) ★</option>
                    <option value="nano-banana-2.1" className="bg-zinc-950">Nano Banana 2.1 (Multi-Referencia 14 imgs)</option>
                    <option value="external-manual" className="bg-zinc-950">Solo Prompts / Subida Externa</option>
                  </select>
                </div>

                <form onSubmit={handleSaveImageGenApi} className="sm:col-span-7 flex gap-2 items-end">
                  <div className="flex-1">
                    <label className="block text-[10px] font-bold text-white/55 uppercase mb-1">
                      NANO_BANANA_API_KEY (o clave Google AI Studio)
                    </label>
                    <input
                      type="password"
                      value={imageGenApiKey}
                      onChange={(e) => setImageGenApiKey(e.target.value)}
                      placeholder={dedicatedImageGenKeyConfigured ? '•••••••• (reemplazar key)' : 'AIza... (pegar aquí cuando la tengas)'}
                      className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-cyan-400 font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSavingImageApi || !imageGenApiKey.trim()}
                    className="px-4 py-2 rounded-xl glass-button-primary text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40 shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {isSavingImageApi ? 'Guardando...' : 'Guardar'}
                  </button>
                </form>
              </div>
            </div>

            {/* Future Video Generation API Slot (Image -> Video / Lip-Sync) */}
            <div className="p-5 rounded-2xl glass-panel space-y-3 border border-violet-500/20">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Video className="w-4 h-4 text-violet-400" /> Generación de Video (Imagen → Video / Lip-Sync)
                  </h3>
                  <p className="text-xs text-white/55 mt-0.5">
                    Slot preparado para conectar tu futuro proveedor de animación de clips o lip-sync cuando lo elijas. Mientras tanto, el pipeline funciona con tus clips subidos o imágenes animadas.
                  </p>
                </div>
                <span
                  className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg border shrink-0 ${
                    videoGenConfigured
                      ? 'text-green-400 bg-green-950/60 border-green-500/30'
                      : 'text-white/60 bg-white/[0.05] border-white/10'
                  }`}
                >
                  {videoGenConfigured ? 'CONFIGURADA' : 'POR DEFINIR'}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-center">
                <div className="sm:col-span-5">
                  <label className="block text-[10px] font-bold text-white/55 uppercase mb-1">
                    Proveedor de Video Preferido
                  </label>
                  <select
                    value={studioSettings?.videoGenProvider || 'manual-upload'}
                    onChange={(e) =>
                      handleUpdatePartialSettings(
                        { videoGenProvider: e.target.value },
                        `Proveedor de video: ${e.target.value}`
                      )
                    }
                    className="w-full px-3 py-2 rounded-xl bg-black/50 border border-white/10 text-xs text-white focus:outline-none focus:border-violet-400"
                  >
                    <option value="manual-upload" className="bg-zinc-950">Manual / Subir Clips Externos (.mp4 / .mov)</option>
                    <option value="gemini-omni-1.2-flash" className="bg-zinc-950">Gemini Omni 1.2 Flash (Image-to-Video)</option>
                    <option value="veo" className="bg-zinc-950">Google Veo / Flow</option>
                    <option value="kling" className="bg-zinc-950">Kling AI</option>
                    <option value="runway" className="bg-zinc-950">Runway Gen</option>
                    <option value="heygen-lipsync" className="bg-zinc-950">Lip-Sync / Talking Avatar API</option>
                  </select>
                </div>

                <form onSubmit={handleSaveVideoGenApi} className="sm:col-span-7 flex gap-2 items-end">
                  <div className="flex-1">
                    <label className="block text-[10px] font-bold text-white/55 uppercase mb-1">
                      VIDEO_GEN_API_KEY
                    </label>
                    <input
                      type="password"
                      value={videoGenApiKey}
                      onChange={(e) => setVideoGenApiKey(e.target.value)}
                      placeholder={videoGenConfigured ? '•••••••• (reemplazar key)' : 'Pegar API Key cuando elijas modelo de video...'}
                      className="w-full px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-violet-400 font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={isSavingVideoApi || !videoGenApiKey.trim()}
                    className="px-4 py-2 rounded-xl glass-button-primary text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40 shrink-0"
                  >
                    <Save className="w-3.5 h-3.5" />
                    {isSavingVideoApi ? 'Guardando...' : 'Guardar'}
                  </button>
                </form>
              </div>
            </div>

            {/* Instagram Graph API (Opcional para Insights privados) */}
            <div className="p-5 rounded-2xl glass-panel space-y-3">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="text-sm font-semibold text-white flex items-center gap-2">
                    <Instagram className="w-4 h-4 text-pink-400" /> Instagram Graph API (Opcional — Insights)
                  </h3>
                  <p className="text-xs text-white/55 mt-0.5">
                    Permite sincronizar automáticamente tus Reels desde el Dashboard incluyendo <strong>Guardados, Compartidos, Alcance y Tiempo medio de reproducción</strong>. (Si no la configuras, puedes seguir usando la extracción por URL con <code className="text-cyan-300">yt-dlp</code>).
                  </p>
                </div>
                <span
                  className={`text-[10px] font-mono font-bold px-2.5 py-1 rounded-lg border shrink-0 ${
                    instagramConfigured
                      ? 'text-green-400 bg-green-950/60 border-green-500/30'
                      : 'text-white/60 bg-white/[0.05] border-white/10'
                  }`}
                >
                  {instagramConfigured ? 'CONECTADO' : 'OPCIONAL'}
                </span>
              </div>

              <form onSubmit={handleSaveInstagram} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
                <input
                  type="text"
                  value={instagramBusinessId}
                  onChange={(e) => setInstagramBusinessId(e.target.value)}
                  placeholder="INSTAGRAM_BUSINESS_ID (Ej. 17841400...)"
                  className="sm:col-span-4 px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-pink-400 font-mono"
                />
                <input
                  type="password"
                  value={instagramToken}
                  onChange={(e) => setInstagramToken(e.target.value)}
                  placeholder={instagramConfigured ? 'EAAG... (reemplazar token)' : 'INSTAGRAM_ACCESS_TOKEN (EAAG...)'}
                  className="sm:col-span-6 px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-pink-400 font-mono"
                />
                <button
                  type="submit"
                  disabled={isSavingIg || (!instagramBusinessId.trim() && !instagramToken.trim())}
                  className="sm:col-span-2 px-4 py-2 rounded-xl glass-button-primary text-xs font-semibold flex items-center justify-center gap-1.5 disabled:opacity-40"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSavingIg ? 'Guardando...' : 'Guardar'}
                </button>
              </form>
            </div>

            {/* System Tools Diagnostic Grid */}
            <div className="p-5 rounded-2xl glass-panel">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
                <Wrench className="w-4 h-4 text-cyan-400" />{' '}
                {t(language, 'settings.diagnostics', 'Diagnóstico de Herramientas Locales')}
              </h3>

              {loading ? (
                <div className="text-xs text-white/45 py-4">Comprobando herramientas...</div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                  {Object.entries(tools).map(([key, item]) => {
                    const isOk = item.installed;
                    return (
                      <div
                        key={key}
                        className="p-3 rounded-xl bg-black/40 border border-white/10 flex items-center justify-between gap-2"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-semibold text-white/90 truncate">
                            {item.name}
                          </div>
                          <div className="text-[10px] text-white/45 truncate">
                            {item.version ||
                              (item.count
                                ? `${item.count} SFX`
                                : isOk
                                ? 'Operativo'
                                : 'No detectado')}
                          </div>
                        </div>
                        {isOk ? (
                          <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" />
                        ) : (
                          <AlertCircle className="w-4 h-4 text-amber-400 shrink-0" />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'system' && (
          <PromptTemplateManager
            type="system"
            title="Plantillas de System Prompt"
            subtitle="Define el rol, tono y reglas base que se inyectan a Gemini en estrategia y guiones. Guarda múltiples variantes y selecciona la activa."
            icon={Brain}
            templates={studioSettings?.systemPrompts || []}
            activeId={studioSettings?.activeSystemPromptId}
            language={language}
            onActivate={handleActivatePrompt}
            onSaveTemplate={handleSavePromptTemplate}
            onDeleteTemplate={handleDeletePromptTemplate}
          />
        )}

        {activeTab === 'design' && (
          <PromptTemplateManager
            type="design"
            title="Plantillas de Design Prompt"
            subtitle="Define la dirección de arte, tipografía, paleta y animaciones spring/interpolate para Remotion. Guarda múltiples variantes y selecciona cuál usar."
            icon={Palette}
            templates={studioSettings?.designPrompts || []}
            activeId={studioSettings?.activeDesignPromptId}
            language={language}
            onActivate={handleActivatePrompt}
            onSaveTemplate={handleSavePromptTemplate}
            onDeleteTemplate={handleDeletePromptTemplate}
          />
        )}
      </div>
    </div>
  );
}
