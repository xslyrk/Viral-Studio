import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Settings,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  Key,
  Save,
  Wrench,
  ExternalLink,
  ShieldCheck
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';

export default function SettingsModal({ isOpen, onClose }) {
  const [loading, setLoading] = useState(true);
  const [tools, setTools] = useState({});
  const [googleAi, setGoogleAi] = useState({});
  const [geminiApiKey, setGeminiApiKey] = useState('');
  const [elevenApiKey, setElevenApiKey] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [isSavingGemini, setIsSavingGemini] = useState(false);

  useEffect(() => {
    if (isOpen) {
      loadStatus();
    }
  }, [isOpen]);

  const loadStatus = async () => {
    setLoading(true);
    try {
      const data = await api.getSettingsStatus();
      setTools(data.tools || {});
      setGoogleAi(data.googleAiStatus || {});
    } catch (err) {
      toast.error('Error al cargar estado del sistema');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setIsSaving(true);
    try {
      await api.saveSettings({ elevenLabsApiKey: elevenApiKey });
      toast.success('API Key de ElevenLabs guardada en .env.local');
      setElevenApiKey('');
      loadStatus();
    } catch (err) {
      toast.error(`Error al guardar: ${err.message}`);
    } finally {
      setIsSaving(false);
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

  if (!isOpen) return null;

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
            <div className="p-2.5 rounded-2xl bg-blue-500/10 text-blue-400">
              <Settings className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-xl font-bold tracking-tight text-white">
                Ajustes & Conexiones del Sistema
              </h2>
              <p className="text-xs text-white/50">
                Suscripción Google AI Pro, ElevenLabs y diagnóstico de herramientas locales
              </p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Gemini API Status & Key Card */}
            <div className={`p-5 rounded-2xl border relative overflow-hidden ${
              googleAi.connected
                ? 'bg-gradient-to-br from-blue-950/40 via-purple-950/20 to-black border-blue-500/30'
                : 'bg-gradient-to-br from-amber-950/40 via-red-950/20 to-black border-amber-500/40'
            }`}>
              <div className="flex items-start justify-between gap-4 mb-3">
                <div>
                  <div className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold border mb-2 ${
                    googleAi.connected
                      ? 'bg-blue-500/20 text-blue-300 border-blue-500/30'
                      : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                  }`}>
                    <ShieldCheck className="w-3.5 h-3.5" />
                    {googleAi.connected ? 'Gemini API Conectada' : 'Modo Offline — Falta GEMINI_API_KEY'}
                  </div>
                  <h3 className="text-base font-bold text-white">
                    Gemini 4 (Orchestrator: Argon + Hydrogen)
                  </h3>
                  <p className="text-xs text-white/70 mt-1 max-w-md">
                    {googleAi.connected
                      ? 'El servidor está conectado a Google AI Studio / Gemini API usando modelos Gemini 4 Hydrogen, Gemini 4 Argon y Orchestrator.'
                      : 'No hay GEMINI_API_KEY en .env.local. Sin ella el estudio usa plantillas locales fijas que se repiten tras 3-4 versiones. Pega tu clave de Google AI Studio abajo.'}
                  </p>
                </div>
                <span className={`text-xs font-mono font-bold px-2.5 py-1 rounded-lg border shrink-0 ${
                  googleAi.connected
                    ? 'text-green-400 bg-green-950/60 border-green-500/30'
                    : 'text-amber-300 bg-amber-950/60 border-amber-500/40'
                }`}>
                  {googleAi.connected ? 'ACTIVO' : 'OFFLINE'}
                </span>
              </div>

              <form onSubmit={handleSaveGemini} className="flex gap-2 mt-2">
                <input
                  type="password"
                  value={geminiApiKey}
                  onChange={(e) => setGeminiApiKey(e.target.value)}
                  placeholder={googleAi.connected ? 'AIza... (reemplazar clave actual)' : 'AIza... (pegar GEMINI_API_KEY)'}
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
            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/10">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-1">
                <Key className="w-4 h-4 text-amber-400" /> API Key de ElevenLabs
              </h3>
              <p className="text-xs text-white/50 mb-3">
                Utilizada para sintetizar locuciones en vivo en la Etapa 2. Se almacena de forma segura en <code className="text-blue-400">.env.local</code>.
              </p>

              <form onSubmit={handleSave} className="flex gap-2">
                <input
                  type="password"
                  value={elevenApiKey}
                  onChange={(e) => setElevenApiKey(e.target.value)}
                  placeholder="sk_..."
                  className="flex-1 px-4 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500 font-mono"
                />
                <button
                  type="submit"
                  disabled={isSaving}
                  className="px-4 py-2 rounded-xl glass-button-primary text-xs font-semibold flex items-center gap-1.5"
                >
                  <Save className="w-3.5 h-3.5" />
                  {isSaving ? 'Guardando...' : 'Guardar'}
                </button>
              </form>
            </div>

            {/* System Tools Diagnostic Grid */}
            <div className="p-5 rounded-2xl bg-white/[0.02] border border-white/10">
              <h3 className="text-sm font-semibold text-white flex items-center gap-2 mb-3">
                <Wrench className="w-4 h-4 text-cyan-400" /> Diagnóstico de Herramientas Locales
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {Object.entries(tools).map(([key, item]) => {
                  const isOk = item.installed;
                  return (
                    <div
                      key={key}
                      className="p-3 rounded-xl bg-black/40 border border-white/5 flex items-center justify-between"
                    >
                      <div>
                        <div className="text-xs font-semibold text-white/90">{item.name}</div>
                        <div className="text-[10px] text-white/40 truncate max-w-[120px]">
                          {item.version || (item.count ? `${item.count} SFX` : (isOk ? 'Operativo' : 'No detectado'))}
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
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
