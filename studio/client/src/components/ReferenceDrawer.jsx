import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  X,
  Link,
  Upload,
  Film,
  Sparkles,
  FileText,
  Palette,
  CheckCircle2,
  Clock,
  Layers,
  ExternalLink,
  Scissors,
  Puzzle,
  RefreshCw
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';

export default function ReferenceDrawer({ isOpen, onClose, project, onProjectUpdated }) {
  const [tab, setTab] = useState('link'); // 'link' | 'file'
  const [url, setUrl] = useState('');
  const [purpose, setPurpose] = useState('script'); // 'script' | 'visual'
  const [isProcessing, setIsProcessing] = useState(false);
  const [deconstructingRefId, setDeconstructingRefId] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);

  if (!isOpen) return null;

  const handleDeconstructWithReaVideo = async (refItem) => {
    if (!project?.id || !refItem?.id) return;
    setDeconstructingRefId(refItem.id);
    const toastId = toast.loading(`Cortando escenas y extrayendo elementos de "${refItem.filename}" con rea-video...`);
    try {
      const res = await api.deconstructReference(project.id, refItem.id);
      const nScenes = (res.extractedScenes || []).length;
      const nEls = (res.extractedElements || []).length;
      toast.success(
        `¡Listo! ${nScenes} plantillas de escena y ${nEls} elementos Remotion guardados en Plantillas.`,
        { id: toastId }
      );
      if (onProjectUpdated) onProjectUpdated();
    } catch (err) {
      toast.error(`Error al deconstruir video: ${err.message}`, { id: toastId });
    } finally {
      setDeconstructingRefId(null);
    }
  };

  const handleImportLink = async (e) => {
    e.preventDefault();
    if (!url.trim()) {
      toast.error('Por favor introduce un enlace de video');
      return;
    }

    setIsProcessing(true);
    const toastId = toast.loading('Descargando con yt-dlp y procesando con IA...');
    try {
      const res = await api.importReferenceLink(project.id, { url: url.trim(), purpose });
      toast.success(
        purpose === 'script'
          ? 'Video descargado y transcrito con Whisper exitosamente'
          : 'Video descargado y fotogramas clave extraídos con FFmpeg',
        { id: toastId }
      );
      setUrl('');
      if (onProjectUpdated) onProjectUpdated();
    } catch (err) {
      toast.error(`Error al procesar referencia: ${err.message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  };

  const handleUploadFile = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error('Por favor selecciona un video');
      return;
    }

    setIsProcessing(true);
    const toastId = toast.loading('Subiendo y procesando video con IA...');
    try {
      const formData = new FormData();
      formData.append('file', selectedFile);
      formData.append('purpose', purpose);

      await api.uploadReferenceFile(project.id, formData);
      toast.success('Referencia agregada y analizada con éxito', { id: toastId });
      setSelectedFile(null);
      if (onProjectUpdated) onProjectUpdated();
    } catch (err) {
      toast.error(`Error al subir archivo: ${err.message}`, { id: toastId });
    } finally {
      setIsProcessing(false);
    }
  };

  const references = project?.references || [];

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 overflow-hidden bg-black/60 backdrop-blur-sm">
        <div className="absolute inset-0" onClick={onClose} />

        <motion.div
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          transition={{ type: 'spring', damping: 30, stiffness: 350 }}
          className="absolute inset-y-0 right-0 w-full max-w-xl glass-panel border-l border-white/10 shadow-2xl flex flex-col z-10"
        >
          {/* Header */}
          <div className="p-6 border-b border-white/10 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-cyan-500/20 text-cyan-400">
                <Film className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-white tracking-tight">
                  Módulo de Videos de Referencia
                </h3>
                <p className="text-xs text-white/50">
                  Importación vía yt-dlp & Análisis con Whisper y FFmpeg
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-2 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-6 space-y-6">
            {/* Purpose Selector */}
            <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
              <label className="block text-xs font-semibold text-white/70 uppercase tracking-wider mb-2.5">
                Propósito del Análisis con IA
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setPurpose('script')}
                  className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                    purpose === 'script'
                      ? 'bg-blue-600/20 border-blue-500/40 text-white'
                      : 'bg-white/[0.02] border-white/5 text-white/60 hover:text-white'
                  }`}
                >
                  <FileText className="w-4 h-4 text-blue-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold">Guion / Narrativa</div>
                    <div className="text-[10px] text-white/50 mt-0.5">
                      Extrae texto con Whisper, analiza ritmo (~2.5 wps) y gancho inicial.
                    </div>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPurpose('visual')}
                  className={`p-3 rounded-xl border text-left flex items-start gap-3 transition-all ${
                    purpose === 'visual'
                      ? 'bg-purple-600/20 border-purple-500/40 text-white'
                      : 'bg-white/[0.02] border-white/5 text-white/60 hover:text-white'
                  }`}
                >
                  <Palette className="w-4 h-4 text-purple-400 mt-0.5 shrink-0" />
                  <div>
                    <div className="text-xs font-semibold">Estilo Visual / Motion</div>
                    <div className="text-[10px] text-white/50 mt-0.5">
                      Extrae fotogramas con FFmpeg, paleta cromática y transiciones.
                    </div>
                  </div>
                </button>
              </div>
            </div>

            {/* Input Type Tabs */}
            <div>
              <div className="flex border-b border-white/10 mb-4">
                <button
                  onClick={() => setTab('link')}
                  className={`flex items-center gap-2 pb-2.5 text-xs font-medium border-b-2 transition-all mr-6 ${
                    tab === 'link'
                      ? 'border-blue-500 text-white font-semibold'
                      : 'border-transparent text-white/50 hover:text-white'
                  }`}
                >
                  <Link className="w-3.5 h-3.5" /> Vía Link (Instagram / TikTok / YouTube)
                </button>
                <button
                  onClick={() => setTab('file')}
                  className={`flex items-center gap-2 pb-2.5 text-xs font-medium border-b-2 transition-all ${
                    tab === 'file'
                      ? 'border-blue-500 text-white font-semibold'
                      : 'border-transparent text-white/50 hover:text-white'
                  }`}
                >
                  <Upload className="w-3.5 h-3.5" /> Vía Archivo Local
                </button>
              </div>

              {tab === 'link' ? (
                <form onSubmit={handleImportLink} className="space-y-3">
                  <div className="relative">
                    <input
                      type="url"
                      value={url}
                      onChange={(e) => setUrl(e.target.value)}
                      placeholder="https://www.instagram.com/reel/... o TikTok / YouTube"
                      className="w-full px-4 py-3 rounded-2xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-white/40 px-1">
                    <span>🍪 Cookies de Chrome activas automáticamente</span>
                    <button
                      type="submit"
                      disabled={isProcessing}
                      className="px-4 py-2 rounded-xl glass-button-primary text-xs font-semibold flex items-center gap-1.5"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isProcessing ? 'Descargando...' : 'Descargar y Analizar'}
                    </button>
                  </div>
                </form>
              ) : (
                <form onSubmit={handleUploadFile} className="space-y-3">
                  <div className="border-2 border-dashed border-white/15 rounded-2xl p-6 text-center hover:border-white/30 transition-all bg-white/[0.02]">
                    <Upload className="w-8 h-8 text-white/30 mx-auto mb-2" />
                    <input
                      type="file"
                      id="video-upload"
                      accept="video/mp4,video/quicktime,video/webm"
                      onChange={(e) => setSelectedFile(e.target.files[0])}
                      className="hidden"
                    />
                    <label htmlFor="video-upload" className="cursor-pointer text-xs text-blue-400 font-semibold block">
                      {selectedFile ? selectedFile.name : 'Haz clic para seleccionar o arrastra un video aquí'}
                    </label>
                    <span className="text-[10px] text-white/40 mt-1 block">MP4, MOV o WebM</span>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      disabled={isProcessing || !selectedFile}
                      className="px-4 py-2 rounded-xl glass-button-primary text-xs font-semibold flex items-center gap-1.5 disabled:opacity-40"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      {isProcessing ? 'Procesando...' : 'Subir y Procesar'}
                    </button>
                  </div>
                </form>
              )}
            </div>

            {/* List of References */}
            <div>
              <h4 className="text-xs font-semibold text-white/70 uppercase tracking-wider mb-3 flex items-center justify-between">
                <span>Referencias del Proyecto ({references.length})</span>
              </h4>

              {references.length === 0 ? (
                <div className="p-8 text-center rounded-2xl bg-white/[0.02] border border-white/5 text-white/40 text-xs">
                  Aún no has agregado videos de referencia. Pega un enlace arriba para analizar ganchos virales con Whisper o extraer fotogramas con FFmpeg.
                </div>
              ) : (
                <div className="space-y-4">
                  {references.map((ref) => (
                    <div
                      key={ref.id}
                      className="p-4 rounded-2xl bg-white/[0.03] border border-white/10 space-y-3"
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full uppercase ${
                            ref.purpose === 'script'
                              ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30'
                              : 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                          }`}>
                            {ref.purpose === 'script' ? 'Guion / Whisper' : 'Visual / FFmpeg'}
                          </span>
                          <span className="text-xs font-medium text-white/80 truncate max-w-[220px]">
                            {ref.filename}
                          </span>
                        </div>
                        <span className="text-[10px] text-green-400 flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" /> Procesado
                        </span>
                      </div>

                      {/* Whisper Analysis Details */}
                      {ref.whisperData && (
                        <div className="p-3 rounded-xl bg-black/40 border border-white/5 space-y-2">
                          <div className="grid grid-cols-3 gap-2 text-center border-b border-white/5 pb-2">
                            <div>
                              <div className="text-[10px] text-white/40">Duración</div>
                              <div className="text-xs font-bold text-white font-mono">{ref.whisperData.totalDuration}s</div>
                            </div>
                            <div>
                              <div className="text-[10px] text-white/40">Ritmo</div>
                              <div className="text-xs font-bold text-blue-400 font-mono">{ref.whisperData.wordsPerSec} wps</div>
                            </div>
                            <div>
                              <div className="text-[10px] text-white/40">Gancho</div>
                              <div className="text-xs font-bold text-green-400 font-mono">{ref.whisperData.hookDuration}s</div>
                            </div>
                          </div>
                          <div>
                            <span className="text-[10px] font-semibold text-white/40 block mb-1">Transcripción:</span>
                            <p className="text-xs text-white/80 leading-relaxed max-h-24 overflow-y-auto pr-1">
                              "{ref.transcript}"
                            </p>
                          </div>
                        </div>
                      )}

                      {/* FFmpeg Keyframes Gallery */}
                      {ref.keyframes && ref.keyframes.length > 0 && (
                        <div>
                          <span className="text-[10px] font-semibold text-white/40 block mb-2">
                            Fotogramas Clave por Escena ({ref.keyframes.length}):
                          </span>
                          <div className="grid grid-cols-4 gap-2">
                            {ref.keyframes.map((kf, idx) => (
                              <img
                                key={idx}
                                src={kf}
                                alt={`Frame ${idx + 1}`}
                                className="w-full h-16 object-cover rounded-lg border border-white/10"
                              />
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Extracted Multi-Scene Templates & Remotion Elements */}
                      {(ref.extractedScenes?.length > 0 || ref.extractedElements?.length > 0) && (
                        <div className="p-3 rounded-xl bg-emerald-950/20 border border-emerald-500/25 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-300 flex items-center gap-1">
                              <Scissors className="w-3 h-3" /> Descompuesto con rea-video → Remotion
                            </span>
                            <span className="text-[10px] font-mono text-emerald-200/80">
                              {ref.extractedScenes?.length || 0} escenas • {ref.extractedElements?.length || 0} elementos
                            </span>
                          </div>

                          {ref.extractedScenes?.length > 0 && (
                            <div className="space-y-1">
                              <div className="text-[10px] font-semibold text-white/60">
                                Plantillas de Escena guardadas:
                              </div>
                              <div className="space-y-1">
                                {ref.extractedScenes.map((sc) => (
                                  <div
                                    key={sc.slug}
                                    className="px-2.5 py-1.5 rounded-lg bg-black/40 border border-white/10 flex items-center justify-between gap-2 text-[11px]"
                                  >
                                    <span className="text-white/90 truncate">{sc.title}</span>
                                    <div className="flex items-center gap-1 shrink-0">
                                      {(sc.palette || []).slice(0, 4).map((hex, cIdx) => (
                                        <span
                                          key={cIdx}
                                          style={{ backgroundColor: hex }}
                                          className="w-2.5 h-2.5 rounded-full border border-white/25"
                                        />
                                      ))}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            </div>
                          )}

                          {ref.extractedElements?.length > 0 && (
                            <div className="space-y-1">
                              <div className="text-[10px] font-semibold text-white/60 flex items-center gap-1">
                                <Puzzle className="w-3 h-3 text-violet-300" /> Elementos Remotion extraídos:
                              </div>
                              <div className="flex flex-wrap gap-1.5">
                                {ref.extractedElements.map((el) => (
                                  <span
                                    key={el.id}
                                    className="px-2 py-0.5 rounded-md bg-violet-500/20 border border-violet-400/35 text-[10px] text-violet-100"
                                  >
                                    {el.name}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}
                        </div>
                      )}

                      {/* Action button to cut scenes + extract Remotion elements on demand */}
                      <div className="pt-1 flex justify-end">
                        <button
                          type="button"
                          disabled={deconstructingRefId === ref.id}
                          onClick={() => handleDeconstructWithReaVideo(ref)}
                          className="px-3 py-1.5 rounded-xl bg-purple-600/25 hover:bg-purple-600/45 border border-purple-400/40 text-purple-100 text-[11px] font-bold flex items-center gap-1.5 disabled:opacity-50 transition-colors"
                        >
                          {deconstructingRefId === ref.id ? (
                            <>
                              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                              <span>Cortando escenas y extrayendo...</span>
                            </>
                          ) : (
                            <>
                              <Scissors className="w-3.5 h-3.5" />
                              <span>
                                {ref.extractedScenes?.length > 0
                                  ? 'Re-extraer Escenas y Elementos (rea-video)'
                                  : 'Cortar Escenas y Extraer Elementos (rea-video)'}
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
