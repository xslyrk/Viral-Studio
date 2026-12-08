import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  CheckCircle2,
  AlertCircle,
  Play,
  Download,
  Share2,
  Sparkles,
  Terminal,
  Volume2,
  Film,
  RefreshCw,
  Clock,
  ShieldCheck
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';

export default function Stage7Render({
  project,
  onUpdateProject
}) {
  const qaRender = project.qaRender || {
    lintStatus: 'pending',
    lintOutput: '',
    earshotStatus: 'pending',
    earshotOutput: '',
    renderStatus: 'idle',
    renderProgress: 0,
    finalVideoPath: '',
    finalVideoUrl: '',
    renderOutput: ''
  };

  const [isRunningLint, setIsRunningLint] = useState(false);
  const [isRunningEarshot, setIsRunningEarshot] = useState(false);
  const [isRendering, setIsRendering] = useState(false);
  const [progress, setProgress] = useState(qaRender.renderProgress || 0);

  const handleRunLint = async () => {
    setIsRunningLint(true);
    const toastId = toast.loading('Ejecutando auditoría Remotion QA...');
    try {
      const res = await api.runLint(project.id);
      const updated = {
        ...project,
        qaRender: {
          ...qaRender,
          lintStatus: res.result.success ? 'passed' : 'warning',
          lintOutput: res.result.output
        }
      };
      await onUpdateProject(updated);
      toast.success('Auditoría Remotion completada', { id: toastId });
    } catch (err) {
      toast.error(`Error en lint: ${err.message}`, { id: toastId });
    } finally {
      setIsRunningLint(false);
    }
  };

  const handleRunEarshot = async () => {
    setIsRunningEarshot(true);
    const toastId = toast.loading('Ejecutando python -m earshot timeline...');
    try {
      const res = await api.runEarshot(project.id);
      const updated = {
        ...project,
        qaRender: {
          ...qaRender,
          earshotStatus: res.result.success ? 'passed' : 'warning',
          earshotOutput: res.result.output
        }
      };
      await onUpdateProject(updated);
      toast.success('Auditoría de audio Earshot completada', { id: toastId });
    } catch (err) {
      toast.error(`Error en Earshot: ${err.message}`, { id: toastId });
    } finally {
      setIsRunningEarshot(false);
    }
  };

  const handleRenderVideo = async () => {
    setIsRendering(true);
    setProgress(15);
    const toastId = toast.loading('Iniciando renderizado determinista de fotogramas...');

    try {
      // Simulate stepped progress during render execution
      const interval = setInterval(() => {
        setProgress((prev) => {
          if (prev >= 90) {
            clearInterval(interval);
            return 90;
          }
          return prev + 15;
        });
      }, 1000);

      const res = await api.runRender(project.id);
      clearInterval(interval);
      setProgress(100);

      const updated = {
        ...project,
        qaRender: {
          ...qaRender,
          renderStatus: res.success ? 'completed' : 'failed',
          finalVideoPath: res.videoPath,
          finalVideoUrl: res.videoUrl,
          renderOutput: res.output,
          renderProgress: 100
        }
      };
      await onUpdateProject(updated);

      if (res.success) {
        toast.success('¡Video final renderizado con éxito!', { id: toastId });
      } else {
        toast.info(res.output || 'Aviso durante el renderizado', { id: toastId });
      }
    } catch (err) {
      toast.error(`Error al renderizar: ${err.message}`, { id: toastId });
    } finally {
      setIsRendering(false);
    }
  };

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Top Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-6 rounded-3xl glass-panel">
        <div>
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-500/10 text-blue-400 text-xs font-semibold mb-2">
            <CheckCircle2 className="w-3.5 h-3.5" /> Etapa 7 • Auditoría QA & Render Final
          </div>
          <h2 className="text-2xl font-bold tracking-tight text-white">
            Verificación Técnica & Exportación Remotion (MP4)
          </h2>
          <p className="text-xs text-white/60 mt-1 max-w-xl">
            Valida escenas y elementos de Remotion, audita niveles acústicos con <code>Earshot</code> y renderiza tu MP4 con voz y <code>Real SFX</code> integrados.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={handleRenderVideo}
            disabled={isRendering}
            className="px-6 py-3 rounded-2xl glass-button-primary text-sm font-bold flex items-center gap-2 shadow-[0_0_30px_rgba(10,132,255,0.4)]"
          >
            <Film className="w-4 h-4" />
            {isRendering ? `Renderizando (${progress}%)...` : 'Renderizar Video Final (MP4)'}
          </button>
        </div>
      </div>

      {/* Progress Bar during render */}
      {isRendering && (
        <div className="p-5 rounded-3xl glass-panel space-y-2">
          <div className="flex items-center justify-between text-xs font-semibold text-white/80">
            <span>Progreso del Pipeline: Sincronizando fotogramas y Real SFX...</span>
            <span className="font-mono text-blue-400">{progress}%</span>
          </div>
          <div className="w-full h-2.5 bg-black/50 rounded-full overflow-hidden border border-white/10">
            <motion.div
              className="h-full bg-gradient-to-r from-blue-500 via-indigo-500 to-cyan-400"
              initial={{ width: 0 }}
              animate={{ width: `${progress}%` }}
              transition={{ ease: 'easeOut', duration: 0.3 }}
            />
          </div>
        </div>
      )}

      {/* QA Verification Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* QA 1: Remotion Syntax & Lint */}
        <div className="p-6 rounded-3xl glass-panel space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-blue-500/10 text-blue-400">
                <Terminal className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Remotion Composition QA</h3>
                <span className="text-[11px] text-white/50">Auditoría de escenas, elementos, zonas seguras y audio</span>
              </div>
            </div>

            <button
              onClick={handleRunLint}
              disabled={isRunningLint}
              className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRunningLint ? 'animate-spin' : ''}`} />
              <span>Ejecutar Lint</span>
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-black/50 border border-white/5 font-mono text-xs text-white/80 min-h-24 max-h-36 overflow-y-auto leading-relaxed">
            {qaRender.lintOutput || 'Presiona "Ejecutar Lint" para validar el código HTML y timeline de GSAP.'}
          </div>

          <div className="flex items-center gap-2 text-xs">
            {qaRender.lintStatus === 'passed' ? (
              <span className="text-green-400 flex items-center gap-1 font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Código validado sin errores críticos
              </span>
            ) : (
              <span className="text-white/40 flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" /> Estado: {qaRender.lintStatus}
              </span>
            )}
          </div>
        </div>

        {/* QA 2: Earshot Acoustic & Loudness Audit */}
        <div className="p-6 rounded-3xl glass-panel space-y-4">
          <div className="flex items-center justify-between border-b border-white/5 pb-3">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400">
                <Volume2 className="w-4 h-4" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-white">Earshot Timeline Audit</h3>
                <span className="text-[11px] text-white/50">Análisis espectral y balance de volumen en CPU</span>
              </div>
            </div>

            <button
              onClick={handleRunEarshot}
              disabled={isRunningEarshot}
              className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold flex items-center gap-1.5"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRunningEarshot ? 'animate-spin' : ''}`} />
              <span>Auditar Audio</span>
            </button>
          </div>

          <div className="p-3.5 rounded-2xl bg-black/50 border border-white/5 font-mono text-xs text-white/80 min-h-24 max-h-36 overflow-y-auto leading-relaxed">
            {qaRender.earshotOutput || 'Presiona "Auditar Audio" para verificar volumen en LUFS y beats de sincronización.'}
          </div>

          <div className="flex items-center gap-2 text-xs">
            {qaRender.earshotStatus === 'passed' ? (
              <span className="text-green-400 flex items-center gap-1 font-semibold">
                <CheckCircle2 className="w-4 h-4" /> Dinámica sonora y LUFS balanceados
              </span>
            ) : (
              <span className="text-white/40 flex items-center gap-1">
                <ShieldCheck className="w-4 h-4" /> Estado: {qaRender.earshotStatus}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Final Rendered Video Player */}
      <div className="p-6 sm:p-8 rounded-3xl glass-panel space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <h3 className="text-base font-bold text-white flex items-center gap-2">
              <Film className="w-5 h-5 text-blue-400" /> Reproductor Final del Video (MP4)
            </h3>
            <p className="text-xs text-white/50">
              Formato vertical 9:16 (1080x1920) optimizado para Instagram Reels, TikTok y YouTube Shorts
            </p>
          </div>

          {qaRender.finalVideoUrl && (
            <div className="flex items-center gap-2">
              <a
                href={qaRender.finalVideoUrl}
                download={`${project.id}_final.mp4`}
                className="px-4 py-2 rounded-xl glass-button-primary text-xs font-semibold flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" /> Descargar MP4
              </a>
            </div>
          )}
        </div>

        {qaRender.finalVideoUrl ? (
          <div className="flex flex-col items-center justify-center py-4">
            <div className="w-full max-w-xs aspect-[9/16] rounded-3xl overflow-hidden bg-black border border-white/15 shadow-2xl relative">
              <video
                src={qaRender.finalVideoUrl}
                controls
                className="w-full h-full object-cover"
              />
            </div>
            <div className="mt-4 text-center">
              <span className="text-xs font-mono text-green-400 font-semibold bg-green-950/40 px-3 py-1 rounded-full border border-green-500/20">
                ✓ Render Determinista Completado ({project.script?.totalDuration || 15}s • 60 FPS)
              </span>
            </div>
          </div>
        ) : (
          <div className="p-12 text-center rounded-3xl bg-black/40 border border-white/5 flex flex-col items-center justify-center">
            <Film className="w-12 h-12 text-white/20 mb-3" />
            <h4 className="text-sm font-bold text-white mb-1">
              Video listo para ser renderizado
            </h4>
            <p className="text-xs text-white/50 max-w-sm mb-5">
              Presiona el botón de renderizar arriba para compilar la composición de Remotion y sincronizar las pistas sonoras.
            </p>
            <button
              onClick={handleRenderVideo}
              disabled={isRendering}
              className="px-5 py-2.5 rounded-2xl glass-button-primary text-xs font-bold flex items-center gap-2"
            >
              <Play className="w-3.5 h-3.5" /> Iniciar Renderizado Ahora
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
