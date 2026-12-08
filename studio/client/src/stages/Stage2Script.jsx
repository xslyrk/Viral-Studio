import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  FileText,
  Sparkles,
  Play,
  Pause,
  Volume2,
  Mic,
  AlertTriangle,
  CheckCircle2,
  Clock,
  Plus,
  Trash2,
  ArrowRight,
  RefreshCw,
  Bot,
  Send,
  RotateCcw,
  Check,
  Zap,
  Compass,
  Edit3,
  Copy,
  Layers,
  Star,
  X
} from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../utils/api';

const SECTION_STYLE_MAP = {
  angle: {
    label: 'ÁNGULO',
    pillBg: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
    rowBg: 'bg-amber-500/10 hover:bg-amber-500/15 border-amber-500/20',
    rowActive: 'bg-amber-500/20 border-amber-400/70 ring-1 ring-amber-400/40'
  },
  hook: {
    label: 'HOOK',
    pillBg: 'bg-rose-500/20 text-rose-300 border-rose-500/40',
    rowBg: 'bg-rose-500/10 hover:bg-rose-500/15 border-rose-500/20',
    rowActive: 'bg-rose-500/20 border-rose-400/70 ring-1 ring-rose-400/40'
  },
  problem: {
    label: 'PROBLEMA',
    pillBg: 'bg-purple-500/20 text-purple-300 border-purple-500/40',
    rowBg: 'bg-purple-500/10 hover:bg-purple-500/15 border-purple-500/20',
    rowActive: 'bg-purple-500/20 border-purple-400/70 ring-1 ring-purple-400/40'
  },
  solution: {
    label: 'SOLUCIÓN',
    pillBg: 'bg-blue-500/20 text-blue-300 border-blue-500/40',
    rowBg: 'bg-blue-500/10 hover:bg-blue-500/15 border-blue-500/20',
    rowActive: 'bg-blue-500/20 border-blue-400/70 ring-1 ring-blue-400/40'
  },
  cta: {
    label: 'LLAMADO A LA ACCIÓN',
    pillBg: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40',
    rowBg: 'bg-emerald-500/10 hover:bg-emerald-500/15 border-emerald-500/20',
    rowActive: 'bg-emerald-500/20 border-emerald-400/70 ring-1 ring-emerald-400/40'
  },
  custom: {
    label: 'SECCIÓN',
    pillBg: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40',
    rowBg: 'bg-cyan-500/10 hover:bg-cyan-500/15 border-cyan-500/20',
    rowActive: 'bg-cyan-500/20 border-cyan-400/70 ring-1 ring-cyan-400/40'
  }
};

function inferSectionType(scene, idx) {
  if (scene?.sectionType && SECTION_STYLE_MAP[scene.sectionType]) {
    return scene.sectionType;
  }
  const name = (scene?.name || '').toLowerCase();
  if (name.includes('hook') || name.includes('gancho')) return 'hook';
  if (name.includes('problema') || name.includes('conflicto') || name.includes('dolor')) return 'problem';
  if (name.includes('soluci') || name.includes('revelaci') || name.includes('método') || name.includes('metodo')) return 'solution';
  if (name.includes('cta') || name.includes('llamado') || name.includes('acción') || name.includes('accion')) return 'cta';
  if (idx === 0) return 'hook';
  if (idx === 1) return 'problem';
  if (idx === 2) return 'solution';
  if (idx === 3) return 'cta';
  return 'custom';
}

function countWords(text) {
  return (text || '').trim().split(/\s+/).filter(Boolean).length;
}

function formatMMSS(totalSec) {
  const s = Math.max(0, Math.round(totalSec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function rebalanceScenesForDuration(scenes, totalTargetDuration) {
  const wordCounts = scenes.map(s => Math.max(1, countWords(s.voiceover)));
  const totalWords = wordCounts.reduce((a, b) => a + b, 0) || 1;
  const safeTarget = Math.max(scenes.length * 2, Math.round(totalTargetDuration));

  let cursor = 0;
  let remaining = safeTarget;

  return scenes.map((s, idx) => {
    const words = countWords(s.voiceover);
    const isLast = idx === scenes.length - 1;
    let dur;
    if (isLast) {
      dur = Math.max(2, remaining);
    } else {
      const share = Math.max(2, Math.round((wordCounts[idx] / totalWords) * safeTarget));
      dur = Math.min(share, Math.max(2, remaining - (scenes.length - 1 - idx) * 2));
      remaining -= dur;
    }
    const startStr = formatMMSS(cursor);
    cursor += dur;
    const endStr = formatMMSS(cursor);
    const wps = dur > 0 ? Number((words / dur).toFixed(1)) : 2.5;

    return {
      ...s,
      durationSeconds: dur,
      timeRange: `${startStr} - ${endStr}`,
      wordsCount: words,
      wps
    };
  });
}

function mergeVersionsList(existingList = [], ...textsToEnsure) {
  const result = [];
  const seen = new Set();
  for (const txt of [...existingList, ...textsToEnsure]) {
    const clean = (txt || '').trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!seen.has(key)) {
      seen.add(key);
      result.push(clean);
    }
  }
  return result;
}

function formatProposalForClipboard(proposal) {
  if (!proposal) return '';
  if (proposal.mode === 'multi' && Array.isArray(proposal.sections)) {
    return proposal.sections
      .map(s => `[${(s.name || s.type || 'SECCIÓN').toUpperCase()}]\n${s.text}`)
      .join('\n\n');
  }
  return proposal.text || '';
}

export default function Stage2Script({
  project,
  onUpdateProject,
  stageModelConfig,
  libraryBundle,
  onNextStage
}) {
  const brand = project.brandStrategy || {};
  const activeObjectiveId = project.activeVideo?.objective || 'awareness';
  const objectiveBp = (libraryBundle?.objectiveBlueprints || []).find(o => o.id === activeObjectiveId);
  const narrativeStructures = libraryBundle?.narrativeStructures || [];
  const activeStructureId = project.script?.narrativeStructureId || project.activeVideo?.narrativeStructureId || objectiveBp?.defaultStructureId || '3.3';
  const activeNicheObj = (brand.niches || []).find(n => n.selected) || (brand.niches || [])[0];
  const activeNiche = activeNicheObj?.name || 'General';
  const nicheAudiences = (brand.audiences || []).filter(a => !activeNicheObj?.id || a.nicheId === activeNicheObj.id);
  const activeAudiences = nicheAudiences.filter(a => a.selected);
  const activePains = activeAudiences.flatMap(a => (a.pains || []).filter(p => p.selected).map(p => p.text));
  const rules = brand.rules || { include: [], avoid: [] };

  const script = project.script || {
    title: project.name,
    angle: 'El Error de los 3 Segundos: Por qué hacerlo en el momento incorrecto destruye gran parte del resultado.',
    promise: 'Aprende el método en 3 pasos para ver resultados reales.',
    wordsPerSecond: 2.5,
    totalDuration: 15,
    voice: project?.brandCore?.defaultVoice || 'Roger',
    audioUrl: '',
    scenes: []
  };

  const scenes = script.scenes || [];

  // Left-column selection & inline right-click editing
  const [selectedId, setSelectedId] = useState(scenes[0]?.id || '');
  const [editingLeftId, setEditingLeftId] = useState(null);
  const [editingLeftValue, setEditingLeftValue] = useState('');
  const [editingLeftNameId, setEditingLeftNameId] = useState(null);
  const [editingLeftNameValue, setEditingLeftNameValue] = useState('');

  // Custom section creator
  const [isAddingSection, setIsAddingSection] = useState(false);
  const [newSectionName, setNewSectionName] = useState('');

  // Top bar expandable panels & modals
  const [isDurationPanelOpen, setIsDurationPanelOpen] = useState(false);
  const [isAngleModalOpen, setIsAngleModalOpen] = useState(false);
  const [versionsModalId, setVersionsModalId] = useState(null);
  const [selectedVersionCardIdx, setSelectedVersionCardIdx] = useState(0);
  const [versionEditorText, setVersionEditorText] = useState('');

  // Versions storage (keyed by sectionId: 'angle' | scene.id)
  const [alternativesBySection, setAlternativesBySection] = useState(script.sectionAlternatives || {});
  const [generatingSectionId, setGeneratingSectionId] = useState(null);

  // Angle modal local draft
  const [angleDraft, setAngleDraft] = useState(script.angle || '');

  // Main Script Copilot Chat (right column)
  const [chatMessages, setChatMessages] = useState(() => {
    if (Array.isArray(script.chatMessages) && script.chatMessages.length > 0) {
      return script.chatMessages;
    }
    return [
      {
        role: 'assistant',
        content: `¡Listo para moldear tu guión de **${brand.productName || project.name}**! Haz clic en cualquier fila de la izquierda para ponerla en foco, o pídeme reescribir una parte o el guión completo.`
      }
    ];
  });
  const [chatInput, setChatInput] = useState('');
  const [isSendingChat, setIsSendingChat] = useState(false);
  const [editingProposalIdx, setEditingProposalIdx] = useState(null);
  const [editingProposalDraft, setEditingProposalDraft] = useState(null);
  const chatBottomRef = useRef(null);

  // Angle modal dedicated AI Chat
  const [angleChatMessages, setAngleChatMessages] = useState(() => {
    if (Array.isArray(script.angleChatMessages) && script.angleChatMessages.length > 0) {
      return script.angleChatMessages;
    }
    return [
      {
        role: 'assistant',
        content: `Aquí podemos hacer ping-pong de ideas para el **Ángulo** de **${brand.productName || project.name}**. Dime qué enfoque quieres probar y te daré propuestas listas para aplicar.`
      }
    ];
  });
  const [angleChatInput, setAngleChatInput] = useState('');
  const [isSendingAngleChat, setIsSendingAngleChat] = useState(false);
  const [editingAnglePropIdx, setEditingAnglePropIdx] = useState(null);
  const [editingAnglePropDraft, setEditingAnglePropDraft] = useState(null);
  const angleChatBottomRef = useRef(null);

  // Action loading states
  const [isAdaptingAngle, setIsAdaptingAngle] = useState(false);
  const [isSummarizing, setIsSummarizing] = useState(false);
  const [isGeneratingAudio, setIsGeneratingAudio] = useState(false);

  // Voices & Audio player
  const [voices, setVoices] = useState([]);
  const [selectedVoice, setSelectedVoice] = useState(script.voice || project?.brandCore?.defaultVoice || 'Roger');
  const audioRef = useRef(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);

  const lastVideoScopeRef = useRef(`${project?.id}:${project?.activeVideoId || ''}`);

  // Selected left-column section descriptor (for AI Chat focus)
  const selectedSection = useMemo(() => {
    const idx = scenes.findIndex(s => s.id === selectedId);
    const scene = idx >= 0 ? scenes[idx] : scenes[0];
    if (!scene) {
      return {
        id: '',
        type: 'custom',
        name: 'Guión',
        text: ''
      };
    }
    const resolvedIdx = idx >= 0 ? idx : 0;
    const type = inferSectionType(scene, resolvedIdx);
    return {
      id: scene.id,
      type,
      name: scene.name || SECTION_STYLE_MAP[type]?.label || `Sección ${resolvedIdx + 1}`,
      text: scene.voiceover || '',
      sceneIndex: resolvedIdx
    };
  }, [selectedId, scenes]);

  // Dynamic duration calculation based on script word count (NO 15s cap!)
  const totalWords = useMemo(() => {
    return scenes.reduce((acc, s) => acc + countWords(s.voiceover), 0);
  }, [scenes]);

  const baseDuration = Math.max(4, Math.round(totalWords / 2.5));
  const minQualityDuration = Math.max(3, Math.ceil(totalWords / 3.2));
  const maxQualityDuration = Math.max(minQualityDuration + 4, Math.floor(totalWords / 1.75));
  const sliderMin = Math.max(3, Math.min(minQualityDuration - 2, Math.floor(totalWords / 5.2)));
  const sliderMax = Math.max(maxQualityDuration + 12, baseDuration + 18, 45);

  const isDurationPinned = Boolean(script.durationPinned);
  const targetDuration = isDurationPinned
    ? Math.max(3, Number(script.totalDuration) || baseDuration)
    : baseDuration;

  const effectiveWps = targetDuration > 0 ? totalWords / targetDuration : 2.5;
  const speedRatio = effectiveWps / 2.5;

  const durationState = useMemo(() => {
    if (targetDuration < minQualityDuration) {
      return {
        zone: 'summarize',
        badge: 'Requiere resumir',
        topBtnClass: 'bg-amber-500/20 border-amber-500/50 text-amber-300 hover:bg-amber-500/30',
        colorClass: 'bg-amber-500/15 border-amber-500/40 text-amber-200',
        pillClass: 'bg-amber-500/20 text-amber-300 border-amber-500/40',
        message: `Para acortar a ${targetDuration}s sin distorsionar la voz se requerirá resumir el guion (de ${totalWords} a ~${Math.round(targetDuration * 2.5)} palabras).`
      };
    }
    if (effectiveWps >= 2.25 && effectiveWps <= 2.75) {
      return {
        zone: 'optimal',
        badge: 'Óptimo (~2.5 pal/s)',
        topBtnClass: 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/25',
        colorClass: 'bg-emerald-500/10 border-emerald-500/30 text-emerald-200',
        pillClass: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
        message: `Ritmo natural (~${effectiveWps.toFixed(2)} pal/s) calculado automáticamente según la extensión del guión.`
      };
    }
    if (targetDuration < baseDuration) {
      return {
        zone: 'elastic-fast',
        badge: `Voz ágil (${speedRatio.toFixed(2)}x)`,
        topBtnClass: 'bg-blue-500/15 border-blue-500/40 text-blue-300 hover:bg-blue-500/25',
        colorClass: 'bg-blue-500/10 border-blue-500/30 text-blue-200',
        pillClass: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
        message: `Rango elástico sin pérdida de calidad: se acelerará levemente la voz (${speedRatio.toFixed(2)}x) y se compactarán transiciones.`
      };
    }
    if (targetDuration <= maxQualityDuration) {
      return {
        zone: 'elastic-slow',
        badge: 'Animaciones extendidas',
        topBtnClass: 'bg-cyan-500/15 border-cyan-500/40 text-cyan-300 hover:bg-cyan-500/25',
        colorClass: 'bg-cyan-500/10 border-cyan-500/30 text-cyan-200',
        pillClass: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
        message: `Rango elástico sin pérdida de calidad: se ocupará más tiempo en animaciones GSAP y respiros visuales.`
      };
    }
    return {
      zone: 'extended',
      badge: 'Pausado / Cinemático',
      topBtnClass: 'bg-indigo-500/15 border-indigo-500/40 text-indigo-300 hover:bg-indigo-500/25',
      colorClass: 'bg-indigo-500/10 border-indigo-500/30 text-indigo-200',
      pillClass: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
      message: `Duración extendida (${effectiveWps.toFixed(1)} pal/s): el video aprovechará pausas narrativas y secuencias visuales más largas.`
    };
  }, [targetDuration, minQualityDuration, maxQualityDuration, baseDuration, effectiveWps, speedRatio, totalWords]);

  // Ref always initialized AFTER all derived consts to prevent TDZ errors
  const latestStateRef = useRef({});
  latestStateRef.current = {
    project,
    script,
    scenes,
    alternativesBySection,
    chatMessages,
    angleChatMessages,
    isDurationPinned,
    targetDuration
  };

  // Sync on project change
  useEffect(() => {
    const scopeKey = `${project?.id}:${project?.activeVideoId || ''}`;
    if (lastVideoScopeRef.current !== scopeKey) {
      lastVideoScopeRef.current = scopeKey;
      const nextScript = project?.script || {};
      const nextScenes = nextScript.scenes || [];
      setSelectedId(nextScenes[0]?.id || '');
      setEditingLeftId(null);
      setEditingProposalIdx(null);
      setEditingAnglePropIdx(null);
      setAlternativesBySection(nextScript.sectionAlternatives || {});
      setAngleDraft(nextScript.angle || '');
      setSelectedVoice(nextScript.voice || project?.brandCore?.defaultVoice || 'Roger');
      setChatMessages(
        Array.isArray(nextScript.chatMessages) && nextScript.chatMessages.length > 0
          ? nextScript.chatMessages
          : [
              {
                role: 'assistant',
                content: `¡Listo para moldear tu guión de **${brand.productName || project.name}**! Haz clic en cualquier fila de la izquierda para ponerla en foco, o pídeme reescribir una parte o el guión completo.`
              }
            ]
      );
      setAngleChatMessages(
        Array.isArray(nextScript.angleChatMessages) && nextScript.angleChatMessages.length > 0
          ? nextScript.angleChatMessages
          : [
              {
                role: 'assistant',
                content: `Aquí podemos hacer ping-pong de ideas para el **Ángulo** de **${brand.productName || project.name}**.`
              }
            ]
      );
    }
  }, [project?.id, project?.activeVideoId]);

  useEffect(() => {
    setAngleDraft(script.angle || '');
  }, [script.angle]);

  useEffect(() => {
    loadVoices();
  }, []);

  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages]);

  useEffect(() => {
    if (isAngleModalOpen) {
      angleChatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [angleChatMessages, isAngleModalOpen]);

  const loadVoices = async () => {
    try {
      const data = await api.getVoices();
      const loaded = data.voices || [];
      setVoices(loaded);
      const matched = loaded.find(
        (v) => v.voice_id === selectedVoice || v.name.toLowerCase() === String(selectedVoice || '').toLowerCase()
      );
      if (matched && matched.name !== selectedVoice) {
        setSelectedVoice(matched.name);
      }
    } catch (err) {
      console.warn('Voices load error:', err);
    }
  };

  const handleSetBrandDefaultVoice = () => {
    const matched = voices.find((v) => v.name === selectedVoice || v.voice_id === selectedVoice);
    const voiceName = matched?.name || selectedVoice;
    const voiceId = matched?.voice_id || '';
    const latest = latestStateRef.current;
    const baseProject = latest.project || project;
    onUpdateProject({
      ...baseProject,
      brandCore: {
        ...(baseProject.brandCore || {}),
        defaultVoice: voiceName,
        defaultVoiceId: voiceId
      }
    });
    toast.success(`"${voiceName}" fijada como voz principal de ${baseProject.name || 'la marca'}`);
  };

  // Persist script updates against latestStateRef
  const saveScriptUpdates = (patch, extraAltMap, extraChat, extraAngleChat) => {
    const latest = latestStateRef.current;
    const baseProject = latest.project || project;
    const baseScript = latest.script || script;
    const baseScenes = latest.scenes || scenes;
    const baseAlts = latest.alternativesBySection || alternativesBySection;
    const baseChat = latest.chatMessages || chatMessages;
    const baseAngleChat = latest.angleChatMessages || angleChatMessages;
    const basePinned = latest.isDurationPinned !== undefined ? latest.isDurationPinned : isDurationPinned;
    const baseTargetDur = latest.targetDuration !== undefined ? latest.targetDuration : targetDuration;

    const nextScenes = patch.scenes !== undefined ? patch.scenes : baseScenes;
    const nextWords = nextScenes.reduce((acc, s) => acc + countWords(s.voiceover), 0);
    const nextPinned = patch.durationPinned !== undefined ? patch.durationPinned : basePinned;
    const nextBaseDur = Math.max(4, Math.round(nextWords / 2.5));
    const nextTotalDur = nextPinned
      ? Math.max(3, Number(patch.totalDuration !== undefined ? patch.totalDuration : baseTargetDur) || nextBaseDur)
      : nextBaseDur;

    const syncedScenes = rebalanceScenesForDuration(nextScenes, nextTotalDur);
    const nextWps = nextTotalDur > 0 ? Number((nextWords / nextTotalDur).toFixed(2)) : 2.5;

    const updatedScript = {
      ...baseScript,
      ...patch,
      scenes: syncedScenes,
      totalDuration: nextTotalDur,
      durationPinned: nextPinned,
      wordsPerSecond: nextWps,
      sectionAlternatives: extraAltMap !== undefined ? extraAltMap : baseAlts,
      chatMessages: extraChat !== undefined ? extraChat : baseChat,
      angleChatMessages: extraAngleChat !== undefined ? extraAngleChat : baseAngleChat
    };

    onUpdateProject({
      ...baseProject,
      script: updatedScript
    });

    return updatedScript;
  };

  // Helper to get full version list for a section (always includes current live text)
  const getSectionVersions = (secId) => {
    const latestAlts = alternativesBySection[secId] || [];
    const currentText =
      secId === 'angle'
        ? script.angle || ''
        : (scenes.find(s => s.id === secId)?.voiceover || '');
    return mergeVersionsList(latestAlts, currentText);
  };

  // ------------------------------------------------------------------
  // Left Column: Row Selection, Right-Click Edit, Custom Sections
  // ------------------------------------------------------------------
  const handleSelectRow = (sceneId) => {
    if (editingLeftId === sceneId) return;
    if (editingLeftId) commitLeftInlineEdit();
    setSelectedId(sceneId);
  };

  const handleStartLeftEdit = (e, id, currentText) => {
    e.preventDefault();
    e.stopPropagation();
    setSelectedId(id);
    setEditingLeftId(id);
    setEditingLeftValue(currentText || '');
  };

  const commitLeftInlineEdit = () => {
    if (!editingLeftId) return;
    const targetScene = scenes.find(s => s.id === editingLeftId);
    if (targetScene && editingLeftValue !== (targetScene.voiceover || '')) {
      const updatedScenes = scenes.map(s =>
        s.id === editingLeftId ? { ...s, voiceover: editingLeftValue } : s
      );
      saveScriptUpdates({ scenes: updatedScenes });
    }
    setEditingLeftId(null);
  };

  const handleStartSectionNameEdit = (e, scene) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingLeftNameId(scene.id);
    setEditingLeftNameValue(scene.name || '');
  };

  const commitSectionNameEdit = () => {
    if (!editingLeftNameId) return;
    const cleanName = editingLeftNameValue.trim();
    if (cleanName) {
      const updatedScenes = scenes.map(s =>
        s.id === editingLeftNameId ? { ...s, name: cleanName } : s
      );
      saveScriptUpdates({ scenes: updatedScenes });
    }
    setEditingLeftNameId(null);
  };

  const handleAddCustomSection = () => {
    const label = newSectionName.trim() || `Sección ${scenes.length + 1}`;
    const newId = `scene-${Date.now()}`;
    const newScene = {
      id: newId,
      name: label,
      sectionType: 'custom',
      timeRange: '00:00 - 00:04',
      durationSeconds: 4,
      visual: 'Bloque dinámico sincronizado con GSAP',
      voiceover: `Escribe aquí el contenido de "${label}" o usa ✨ para generar una alternativa.`,
      sfx: 'uisfx/studio/focus.mp3',
      wordsCount: 12,
      wps: 2.5
    };

    const lastIdx = scenes.length - 1;
    let updatedScenes;
    if (lastIdx >= 0 && inferSectionType(scenes[lastIdx], lastIdx) === 'cta') {
      updatedScenes = [...scenes.slice(0, lastIdx), newScene, scenes[lastIdx]];
    } else {
      updatedScenes = [...scenes, newScene];
    }

    saveScriptUpdates({ scenes: updatedScenes });
    setNewSectionName('');
    setIsAddingSection(false);
    setSelectedId(newId);
    toast.success(`Sección "${label}" añadida al guión`);
  };

  const handleDeleteSection = (e, sceneId) => {
    e.stopPropagation();
    if (scenes.length <= 1) {
      toast.error('El guión debe tener al menos una sección');
      return;
    }
    const updatedScenes = scenes.filter(s => s.id !== sceneId);
    saveScriptUpdates({ scenes: updatedScenes });
    if (selectedId === sceneId) {
      setSelectedId(updatedScenes[0]?.id || '');
    }
    toast.info('Sección eliminada');
  };

  // ------------------------------------------------------------------
  // Inline Create Alternative (✨) -> auto-replaces & stores both versions
  // ------------------------------------------------------------------
  const handleCreateAlternativeInline = async (e, secId, secType, secName, currentText) => {
    e?.stopPropagation();
    if (editingLeftId) commitLeftInlineEdit();
    if (generatingSectionId) return;

    if (secId !== 'angle') {
      setSelectedId(secId);
    }

    const latestBefore = latestStateRef.current;
    const latestAltsMap = latestBefore.alternativesBySection || alternativesBySection;
    const existingList = mergeVersionsList(latestAltsMap[secId] || [], currentText);

    setGeneratingSectionId(secId);
    try {
      const relevantChat = secId === 'angle'
        ? (latestBefore.angleChatMessages || angleChatMessages)
        : (latestBefore.chatMessages || chatMessages);

      const res = await api.generateScriptAlternative(project.id, {
        sectionType: secType,
        sectionName: secName,
        currentText,
        existingAlternatives: existingList,
        script: { ...(latestBefore.script || script), scenes: latestBefore.scenes || scenes },
        chatHistory: relevantChat,
        model: stageModelConfig?.model || 'Gemini 4 Orchestrator',
        reasoning: stageModelConfig?.reasoning || 'High'
      });

      const newAlt = (res.alternative || '').trim();
      if (!newAlt) return;

      const latestNow = latestStateRef.current;
      const latestAltsNow = latestNow.alternativesBySection || {};
      const updatedVersions = mergeVersionsList(latestAltsNow[secId] || [], currentText, newAlt);
      const nextAltsMap = { ...latestAltsNow, [secId]: updatedVersions };
      setAlternativesBySection(nextAltsMap);

      if (secId === 'angle') {
        setAngleDraft(newAlt);
        saveScriptUpdates({ angle: newAlt }, nextAltsMap);
        toast.success('Nueva versión de ángulo aplicada (versión anterior guardada)');
      } else {
        const updatedScenes = (latestNow.scenes || scenes).map(s =>
          s.id === secId ? { ...s, voiceover: newAlt } : s
        );
        saveScriptUpdates({ scenes: updatedScenes }, nextAltsMap);
        toast.success(`Nueva alternativa aplicada a "${secName}"`);
      }

      // If Versions modal is currently open for this section, select the new version
      if (versionsModalId === secId) {
        const newIdx = updatedVersions.findIndex(v => v.trim().toLowerCase() === newAlt.toLowerCase());
        if (newIdx >= 0) {
          setSelectedVersionCardIdx(newIdx);
          setVersionEditorText(updatedVersions[newIdx]);
        }
      }
    } catch (err) {
      toast.error(`Error generando alternativa: ${err.message}`);
    } finally {
      setGeneratingSectionId(null);
    }
  };

  // ------------------------------------------------------------------
  // Versions Modal (Cards with brief excerpt -> Full text editor + Apply)
  // ------------------------------------------------------------------
  const openVersionsModal = (e, secId) => {
    e?.stopPropagation();
    if (editingLeftId) commitLeftInlineEdit();
    const list = getSectionVersions(secId);
    const currentText =
      secId === 'angle'
        ? script.angle || ''
        : (scenes.find(s => s.id === secId)?.voiceover || '');
    const activeIdx = list.findIndex(v => v.trim().toLowerCase() === currentText.trim().toLowerCase());
    const initialIdx = activeIdx >= 0 ? activeIdx : 0;

    // Ensure current version list is synced in state so edits/deletions have full list
    if ((alternativesBySection[secId] || []).length !== list.length) {
      const nextMap = { ...alternativesBySection, [secId]: list };
      setAlternativesBySection(nextMap);
      saveScriptUpdates({}, nextMap);
    }

    setVersionsModalId(secId);
    setSelectedVersionCardIdx(initialIdx);
    setVersionEditorText(list[initialIdx] || currentText || '');
  };

  const handleSelectVersionCard = (idx, list) => {
    setSelectedVersionCardIdx(idx);
    setVersionEditorText(list[idx] || '');
  };

  const handleApplyVersionFromModal = () => {
    if (!versionsModalId) return;
    const textToApply = versionEditorText.trim();
    if (!textToApply) return;

    const currentText =
      versionsModalId === 'angle'
        ? script.angle || ''
        : (scenes.find(s => s.id === versionsModalId)?.voiceover || '');

    const baseList = getSectionVersions(versionsModalId);
    const updatedList = [...baseList];
    if (updatedList[selectedVersionCardIdx] !== undefined) {
      updatedList[selectedVersionCardIdx] = textToApply;
    }
    const safeList = mergeVersionsList(updatedList, currentText, textToApply);
    const nextAltsMap = { ...alternativesBySection, [versionsModalId]: safeList };
    setAlternativesBySection(nextAltsMap);

    if (versionsModalId === 'angle') {
      setAngleDraft(textToApply);
      saveScriptUpdates({ angle: textToApply }, nextAltsMap);
      toast.success('Versión de ángulo aplicada al proyecto');
    } else {
      const updatedScenes = scenes.map(s =>
        s.id === versionsModalId ? { ...s, voiceover: textToApply } : s
      );
      saveScriptUpdates({ scenes: updatedScenes }, nextAltsMap);
      toast.success('Versión aplicada al guión');
    }
    setVersionsModalId(null);
  };

  const handleDeleteVersionCard = (e, idxToDelete) => {
    e.stopPropagation();
    if (!versionsModalId) return;
    const baseList = getSectionVersions(versionsModalId);
    if (baseList.length <= 1) {
      toast.info('Debe quedar al menos una versión');
      return;
    }
    const filtered = baseList.filter((_, i) => i !== idxToDelete);
    const nextMap = { ...alternativesBySection, [versionsModalId]: filtered };
    setAlternativesBySection(nextMap);
    saveScriptUpdates({}, nextMap);

    const nextIdx = Math.min(selectedVersionCardIdx, filtered.length - 1);
    setSelectedVersionCardIdx(nextIdx);
    setVersionEditorText(filtered[nextIdx] || '');
  };

  // ------------------------------------------------------------------
  // Duration Slider & Summarizer
  // ------------------------------------------------------------------
  const handleDurationChange = (val) => {
    const num = Math.max(3, Math.round(Number(val) || baseDuration));
    saveScriptUpdates({ totalDuration: num, durationPinned: true });
  };

  const handleResetAutoDuration = () => {
    saveScriptUpdates({ totalDuration: baseDuration, durationPinned: false });
    toast.info(`Duración restaurada al cálculo natural (${baseDuration}s)`);
  };

  const handleSummarizeScript = async () => {
    if (editingLeftId) commitLeftInlineEdit();
    setIsSummarizing(true);
    const toastId = toast.loading(`Resumiendo guión con IA para ajustarlo a ${targetDuration}s...`);
    try {
      const latest = latestStateRef.current;
      const prevScenes = latest.scenes || scenes;
      const res = await api.summarizeScript(project.id, {
        scenes: prevScenes,
        targetDuration,
        angle: (latest.script || script).angle,
        chatHistory: latest.chatMessages || chatMessages,
        model: stageModelConfig?.model || 'Gemini 4 Orchestrator',
        reasoning: stageModelConfig?.reasoning || 'High'
      });

      if (Array.isArray(res.scenes) && res.scenes.length > 0) {
        // Save overwritten versions into history before summarizing
        const nextAlts = { ...(latest.alternativesBySection || alternativesBySection) };
        prevScenes.forEach(s => {
          const matchedNew = res.scenes.find(ns => ns.id === s.id);
          nextAlts[s.id] = mergeVersionsList(nextAlts[s.id] || [], s.voiceover, matchedNew?.voiceover);
        });
        setAlternativesBySection(nextAlts);
        saveScriptUpdates(
          {
            scenes: res.scenes,
            totalDuration: targetDuration,
            durationPinned: false
          },
          nextAlts
        );
        toast.success(`Guión resumido exitosamente para ~${targetDuration}s`, { id: toastId });
      }
    } catch (err) {
      toast.error(`Error al resumir: ${err.message}`, { id: toastId });
    } finally {
      setIsSummarizing(false);
    }
  };

  // ------------------------------------------------------------------
  // Angle Modal: Save & Adapt Full Script
  // ------------------------------------------------------------------
  const handleSaveAngleDraft = () => {
    const clean = angleDraft.trim();
    if (clean === (script.angle || '').trim()) return;
    const nextAlts = {
      ...alternativesBySection,
      angle: mergeVersionsList(alternativesBySection.angle || [], script.angle, clean)
    };
    setAlternativesBySection(nextAlts);
    saveScriptUpdates({ angle: clean }, nextAlts);
    toast.success('Ángulo guardado');
  };

  const handleAdaptScriptToAngle = async () => {
    if (editingLeftId) commitLeftInlineEdit();
    const activeAngle = angleDraft.trim() || script.angle || '';
    if (activeAngle && activeAngle !== (script.angle || '').trim()) {
      handleSaveAngleDraft();
    }

    setIsAdaptingAngle(true);
    const toastId = toast.loading('Adaptando todo el guión al ángulo actual...');
    try {
      const latest = latestStateRef.current;
      const prevScenes = latest.scenes || scenes;
      const res = await api.optimizeScript(project.id, {
        scenes: prevScenes,
        targetDuration,
        voice: selectedVoice,
        angle: activeAngle,
        promise: script.promise,
        activeNiche,
        activePains,
        rules,
        chatHistory: latest.chatMessages || chatMessages,
        model: stageModelConfig?.model || 'Gemini 4 Orchestrator',
        reasoning: stageModelConfig?.reasoning || 'High'
      });

      if (Array.isArray(res.scenes) && res.scenes.length > 0) {
        const nextAlts = { ...(latest.alternativesBySection || alternativesBySection) };
        prevScenes.forEach((s, idx) => {
          const matchedNew = res.scenes.find(ns => ns.id === s.id) || res.scenes[idx];
          nextAlts[s.id] = mergeVersionsList(nextAlts[s.id] || [], s.voiceover, matchedNew?.voiceover);
        });
        setAlternativesBySection(nextAlts);
        saveScriptUpdates({ angle: activeAngle, scenes: res.scenes }, nextAlts);
        toast.success('Guión alineado al ángulo seleccionado', { id: toastId });
      }
    } catch (err) {
      toast.error(`Error al adaptar guión: ${err.message}`, { id: toastId });
    } finally {
      setIsAdaptingAngle(false);
    }
  };

  // ------------------------------------------------------------------
  // Chat Proposal Actions: Copy, Edit, Replace (Single & Multi-Section)
  // ------------------------------------------------------------------
  const handleCopyProposal = (proposal) => {
    const text = formatProposalForClipboard(proposal);
    if (!text) return;
    navigator.clipboard.writeText(text);
    toast.success('Propuesta copiada al portapapeles');
  };

  const applyProposalToScript = (proposal, isAngleChat = false) => {
    if (!proposal) return;
    const latest = latestStateRef.current;
    const currentScenes = latest.scenes || scenes;
    const currentAlts = { ...(latest.alternativesBySection || alternativesBySection) };

    if (isAngleChat || proposal.targetSectionId === 'angle') {
      const newAngleText = (proposal.text || '').trim();
      if (!newAngleText) return;
      currentAlts.angle = mergeVersionsList(
        currentAlts.angle || [],
        (latest.script || script).angle,
        newAngleText
      );
      setAlternativesBySection(currentAlts);
      setAngleDraft(newAngleText);
      saveScriptUpdates({ angle: newAngleText }, currentAlts);
      toast.success('Ángulo reemplazado (versión anterior guardada)');
      return;
    }

    if (proposal.mode === 'multi' && Array.isArray(proposal.sections) && proposal.sections.length > 0) {
      let updatedScenes = [...currentScenes];
      let replacedCount = 0;

      proposal.sections.forEach((propSec) => {
        const propText = (propSec.text || '').trim();
        if (!propText) return;

        // Match by ID first, then by inferred sectionType, then by name
        let matchIdx = updatedScenes.findIndex(s => s.id === propSec.id);
        if (matchIdx < 0 && propSec.type && propSec.type !== 'custom') {
          matchIdx = updatedScenes.findIndex((s, i) => inferSectionType(s, i) === propSec.type);
        }
        if (matchIdx < 0 && propSec.name) {
          const lowerPropName = propSec.name.toLowerCase();
          matchIdx = updatedScenes.findIndex(s => (s.name || '').toLowerCase() === lowerPropName);
        }

        if (matchIdx >= 0) {
          const target = updatedScenes[matchIdx];
          currentAlts[target.id] = mergeVersionsList(currentAlts[target.id] || [], target.voiceover, propText);
          updatedScenes[matchIdx] = { ...target, voiceover: propText };
          replacedCount += 1;
        } else {
          // New section proposed by AI
          const newId = `scene-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
          currentAlts[newId] = [propText];
          updatedScenes.push({
            id: newId,
            name: propSec.name || 'Nueva Sección',
            sectionType: propSec.type || 'custom',
            timeRange: '00:00 - 00:04',
            durationSeconds: 4,
            visual: 'Bloque dinámico sincronizado con GSAP',
            voiceover: propText,
            sfx: 'uisfx/studio/focus.mp3',
            wordsCount: countWords(propText),
            wps: 2.5
          });
          replacedCount += 1;
        }
      });

      setAlternativesBySection(currentAlts);
      saveScriptUpdates({ scenes: updatedScenes }, currentAlts);
      toast.success(`Se actualizaron ${replacedCount} secciones del guión (versiones anteriores guardadas)`);
      return;
    }

    // Single-section replacement
    const targetId = proposal.targetSectionId || selectedSection.id || currentScenes[0]?.id;
    const newText = (proposal.text || '').trim();
    if (!targetId || !newText) return;

    const targetScene = currentScenes.find(s => s.id === targetId);
    if (targetScene) {
      currentAlts[targetScene.id] = mergeVersionsList(
        currentAlts[targetScene.id] || [],
        targetScene.voiceover,
        newText
      );
      const updatedScenes = currentScenes.map(s =>
        s.id === targetScene.id ? { ...s, voiceover: newText } : s
      );
      setAlternativesBySection(currentAlts);
      saveScriptUpdates({ scenes: updatedScenes }, currentAlts);
      toast.success(`"${targetScene.name}" reemplazado (versión anterior guardada)`);
    }
  };

  // ------------------------------------------------------------------
  // Right Column: Main Script Chat Handlers
  // ------------------------------------------------------------------
  const handleSendChat = async (e, overrideText) => {
    e?.preventDefault();
    const userText = (overrideText !== undefined ? overrideText : chatInput).trim();
    if (!userText || isSendingChat) return;

    if (editingLeftId) commitLeftInlineEdit();
    if (overrideText === undefined) setChatInput('');

    const nextMessages = [...chatMessages, { role: 'user', content: userText }];
    setChatMessages(nextMessages);
    setIsSendingChat(true);

    try {
      const latest = latestStateRef.current;
      const currentAlts = (latest.alternativesBySection || alternativesBySection)[selectedSection.id] || [];
      const res = await api.scriptCopilotChat(project.id, {
        message: userText,
        threadHistory: nextMessages,
        selectedSection: {
          ...selectedSection,
          existingAlternatives: currentAlts
        },
        script: { ...(latest.script || script), scenes: latest.scenes || scenes },
        model: stageModelConfig?.model || 'Gemini 4 Orchestrator',
        reasoning: stageModelConfig?.reasoning || 'High'
      });

      const responseData = res.response || {};
      const replyText = responseData.reply || 'He analizado tu comentario sobre el guión.';
      const proposal = responseData.proposal || null;

      const finalMessages = [
        ...nextMessages,
        {
          role: 'assistant',
          content: replyText,
          proposal
        }
      ];

      setChatMessages(finalMessages);
      saveScriptUpdates({}, undefined, finalMessages);
    } catch (err) {
      toast.error(`Error en chat IA: ${err.message}`);
    } finally {
      setIsSendingChat(false);
    }
  };

  const handleSaveEditedChatProposal = (msgIdx) => {
    if (!editingProposalDraft) return;
    const updated = chatMessages.map((m, i) =>
      i === msgIdx ? { ...m, proposal: editingProposalDraft } : m
    );
    setChatMessages(updated);
    saveScriptUpdates({}, undefined, updated);
    setEditingProposalIdx(null);
    setEditingProposalDraft(null);
    toast.success('Propuesta editada en el chat');
  };

  const handleResetChat = () => {
    const initial = [
      {
        role: 'assistant',
        content: `Nueva conversación iniciada para **${brand.productName || project.name}**. Selecciona una fila a la izquierda o pídeme reescribir todo el guión.`
      }
    ];
    setChatMessages(initial);
    setEditingProposalIdx(null);
    saveScriptUpdates({}, undefined, initial);
  };

  // ------------------------------------------------------------------
  // Angle Modal: Dedicated AI Chat Handlers
  // ------------------------------------------------------------------
  const handleSendAngleChat = async (e, overrideText) => {
    e?.preventDefault();
    const userText = (overrideText !== undefined ? overrideText : angleChatInput).trim();
    if (!userText || isSendingAngleChat) return;

    if (overrideText === undefined) setAngleChatInput('');

    const nextMessages = [...angleChatMessages, { role: 'user', content: userText }];
    setAngleChatMessages(nextMessages);
    setIsSendingAngleChat(true);

    try {
      const latest = latestStateRef.current;
      const angleAlts = (latest.alternativesBySection || alternativesBySection).angle || [];
      const res = await api.scriptCopilotChat(project.id, {
        message: userText,
        threadHistory: nextMessages,
        selectedSection: {
          id: 'angle',
          type: 'angle',
          name: 'Ángulo del Video',
          text: angleDraft || (latest.script || script).angle || '',
          existingAlternatives: angleAlts
        },
        script: { ...(latest.script || script), angle: angleDraft, scenes: latest.scenes || scenes },
        model: stageModelConfig?.model || 'Gemini 4 Orchestrator',
        reasoning: stageModelConfig?.reasoning || 'High'
      });

      const responseData = res.response || {};
      const replyText = responseData.reply || 'Aquí tienes un enfoque de ángulo actualizado.';
      const proposal = responseData.proposal || null;

      const finalMessages = [
        ...nextMessages,
        {
          role: 'assistant',
          content: replyText,
          proposal
        }
      ];

      setAngleChatMessages(finalMessages);
      saveScriptUpdates({}, undefined, undefined, finalMessages);
    } catch (err) {
      toast.error(`Error en chat de ángulo: ${err.message}`);
    } finally {
      setIsSendingAngleChat(false);
    }
  };

  const handleSaveEditedAngleProposal = (msgIdx) => {
    if (!editingAnglePropDraft) return;
    const updated = angleChatMessages.map((m, i) =>
      i === msgIdx ? { ...m, proposal: editingAnglePropDraft } : m
    );
    setAngleChatMessages(updated);
    saveScriptUpdates({}, undefined, undefined, updated);
    setEditingAnglePropIdx(null);
    setEditingAnglePropDraft(null);
    toast.success('Propuesta de ángulo editada');
  };

  // ------------------------------------------------------------------
  // Voiceover Generation & Audio Playback
  // ------------------------------------------------------------------
  const handleGenerateVoiceover = async () => {
    if (editingLeftId) commitLeftInlineEdit();
    const fullText = scenes.map(s => s.voiceover).join(' ').trim();
    if (!fullText) {
      toast.error('Escribe texto en el guión para poder locutar');
      return;
    }

    setIsGeneratingAudio(true);
    const toastId = toast.loading(`Generando locución con ElevenLabs (${selectedVoice})...`);
    try {
      const res = await api.generateVoiceover(project.id, {
        voice: selectedVoice,
        text: fullText
      });

      if (res.audioUrl) {
        saveScriptUpdates({ voice: selectedVoice, audioUrl: res.audioUrl });
        toast.success(res.message || 'Locución generada y sincronizada', { id: toastId });
      } else {
        toast.info(res.message || 'Verifica tu API Key de ElevenLabs en Ajustes', { id: toastId });
      }
    } catch (err) {
      toast.error(`Error al generar locución: ${err.message}`, { id: toastId });
    } finally {
      setIsGeneratingAudio(false);
    }
  };

  const togglePlayAudio = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play();
      setIsPlaying(true);
    }
  };

  // Derived values for UI rendering
  const selectedStyle = SECTION_STYLE_MAP[selectedSection.type] || SECTION_STYLE_MAP.custom;
  const minQualityPct = sliderMax > sliderMin
    ? Math.min(100, Math.max(0, ((minQualityDuration - sliderMin) / (sliderMax - sliderMin)) * 100))
    : 20;
  const maxQualityPct = sliderMax > sliderMin
    ? Math.min(100, Math.max(0, ((maxQualityDuration - sliderMin) / (sliderMax - sliderMin)) * 100))
    : 80;

  // Versions modal derived info
  const modalSectionInfo = useMemo(() => {
    if (!versionsModalId) return null;
    if (versionsModalId === 'angle') {
      return {
        id: 'angle',
        type: 'angle',
        name: 'Ángulo del Video',
        activeText: script.angle || ''
      };
    }
    const idx = scenes.findIndex(s => s.id === versionsModalId);
    const sc = scenes[idx];
    if (!sc) return null;
    const type = inferSectionType(sc, idx);
    return {
      id: sc.id,
      type,
      name: sc.name || SECTION_STYLE_MAP[type]?.label || 'Sección',
      activeText: sc.voiceover || ''
    };
  }, [versionsModalId, scenes, script.angle]);

  const modalVersionsList = modalSectionInfo ? getSectionVersions(modalSectionInfo.id) : [];
  const angleVersionsCount = getSectionVersions('angle').length;

  return (
    <div className="h-full flex flex-col gap-2.5 min-h-0 animate-fadeIn overflow-hidden">
      {/* =========================================================
          COMPACT TOP SUB-BAR (Right below navbar: Objective + Structure + Angle + Duration + Voice + Next)
         ========================================================= */}
      <div className="shrink-0 px-3 py-2 rounded-2xl glass-panel border border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 flex-wrap min-w-0">
          <span className="px-2.5 py-0.5 rounded-lg bg-blue-500/15 border border-blue-500/30 text-blue-400 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1 shrink-0">
            <FileText className="w-3 h-3" /> Etapa 2 • Guión
          </span>

          {objectiveBp && (
            <span className="px-2 py-0.5 rounded-lg bg-violet-500/15 border border-violet-500/30 text-[10px] font-bold text-violet-200 shrink-0">
              {objectiveBp.name}
            </span>
          )}

          {narrativeStructures.length > 0 && (
            <select
              value={activeStructureId}
              onChange={(e) => {
                const chosen = narrativeStructures.find(s => s.id === e.target.value);
                saveScriptUpdates({
                  narrativeStructureId: e.target.value,
                  narrativeStructureName: chosen?.title || e.target.value
                });
                toast.info(`Estructura narrativa: ${chosen?.title || e.target.value}`);
              }}
              className="px-2 py-0.5 rounded-lg bg-black/50 border border-white/15 text-[11px] text-white/85 focus:outline-none cursor-pointer max-w-[180px]"
              title="Estructura narrativa del .md (Sección 3)"
            >
              {narrativeStructures.map(st => (
                <option key={st.id} value={st.id} className="bg-zinc-950 text-white">
                  {st.id} {st.title}
                </option>
              ))}
            </select>
          )}

          <span className="hidden xl:inline-flex px-2 py-0.5 rounded-lg bg-white/[0.04] border border-white/10 text-[11px] text-white/75 truncate max-w-[150px]" title={activeNiche}>
            Nicho: <strong className="text-blue-300 ml-1">{activeNiche}</strong>
          </span>

          <span className="hidden 2xl:inline-flex px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-[11px] text-amber-300 font-medium">
            {activePains.length} Dolores
          </span>

          {/* Angle Button */}
          <button
            type="button"
            onClick={() => setIsAngleModalOpen(true)}
            className="px-2.5 py-1 rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-500/35 text-amber-200 text-[11px] font-bold flex items-center gap-1.5 transition-colors max-w-[230px]"
            title={script.angle || 'Configurar ángulo del video'}
          >
            <Compass className="w-3.5 h-3.5 text-amber-400 shrink-0" />
            <span className="shrink-0">Ángulo</span>
            {script.angle && (
              <span className="hidden sm:inline text-[10px] font-normal text-amber-200/70 truncate">
                • {script.angle}
              </span>
            )}
          </button>

          {/* Dynamic Duration Color-Coded Toggle Pill */}
          <button
            type="button"
            onClick={() => setIsDurationPanelOpen(prev => !prev)}
            className={`px-2.5 py-1 rounded-xl border text-[11px] font-bold flex items-center gap-1.5 transition-all shrink-0 ${durationState.topBtnClass} ${
              isDurationPanelOpen ? 'ring-1 ring-white/40' : ''
            }`}
            title="Haz clic para abrir la barra de duración dinámica"
          >
            <Clock className="w-3.5 h-3.5 shrink-0" />
            <span className="font-mono">{targetDuration}s</span>
            <span className="hidden md:inline text-[10px] font-medium opacity-85">
              • {durationState.badge}
            </span>
          </button>
        </div>

        {/* Right: ElevenLabs Voice + Audio Player + Next Stage */}
        <div className="flex items-center gap-2 flex-wrap">
          <div className="flex items-center gap-1.5 bg-black/40 border border-white/10 rounded-xl px-2 py-1">
            <Mic className="w-3.5 h-3.5 text-purple-400 shrink-0" />
            <select
              value={selectedVoice}
              onChange={(e) => {
                setSelectedVoice(e.target.value);
                saveScriptUpdates({ voice: e.target.value });
              }}
              className="bg-transparent text-[11px] text-white focus:outline-none cursor-pointer max-w-[185px]"
              title="Voz de ElevenLabs"
            >
              {(voices.length > 0
                ? voices.some((v) => v.name === selectedVoice)
                  ? voices
                  : [{ voice_id: 'current-voice', name: selectedVoice, accent: '' }, ...voices]
                : [{ voice_id: 'default', name: selectedVoice, accent: '' }]
              ).map((v) => (
                <option key={v.voice_id} value={v.name} className="bg-zinc-950 text-white">
                  {v.name}{v.accent ? ` (${v.accent})` : ''}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSetBrandDefaultVoice}
              title={
                project?.brandCore?.defaultVoice === selectedVoice
                  ? `Voz principal de ${project?.name || 'la marca'}`
                  : `Fijar "${selectedVoice}" como voz principal de ${project?.name || 'la marca'}`
              }
              className={`p-0.5 rounded transition-colors ${
                project?.brandCore?.defaultVoice === selectedVoice
                  ? 'text-amber-400'
                  : 'text-white/35 hover:text-amber-300'
              }`}
            >
              <Star
                className="w-3 h-3"
                fill={project?.brandCore?.defaultVoice === selectedVoice ? 'currentColor' : 'none'}
              />
            </button>
          </div>

          <button
            type="button"
            onClick={handleGenerateVoiceover}
            disabled={isGeneratingAudio}
            className="px-2.5 py-1.5 rounded-xl glass-button-secondary text-[11px] font-bold flex items-center gap-1.5 shrink-0"
          >
            <Volume2 className="w-3.5 h-3.5 text-purple-300" />
            <span>{isGeneratingAudio ? 'Generando...' : 'Locutar'}</span>
          </button>

          {script.audioUrl && (
            <div className="flex items-center gap-1.5 bg-black/50 px-2 py-1 rounded-xl border border-white/10">
              <audio
                ref={audioRef}
                src={script.audioUrl}
                onTimeUpdate={() => setCurrentTime(audioRef.current?.currentTime || 0)}
                onLoadedMetadata={() => setAudioDuration(audioRef.current?.duration || 0)}
                onEnded={() => setIsPlaying(false)}
              />
              <button
                type="button"
                onClick={togglePlayAudio}
                className="p-1 rounded-full bg-blue-500 text-white hover:bg-blue-400 transition-colors"
              >
                {isPlaying ? <Pause className="w-3 h-3" /> : <Play className="w-3 h-3" />}
              </button>
              <span className="text-[10px] font-mono text-white/75">
                {currentTime.toFixed(1)}s/{audioDuration.toFixed(1)}s
              </span>
            </div>
          )}

          <button
            type="button"
            onClick={onNextStage}
            className="px-3.5 py-1.5 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5 shrink-0"
          >
            <span>Avanzar a Formato</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* =========================================================
          EXPANDABLE DYNAMIC DURATION BAR (Opens on Duration icon click)
         ========================================================= */}
      {isDurationPanelOpen && (
        <div className="shrink-0 px-4 py-2.5 rounded-2xl glass-panel border border-white/15 space-y-2 animate-fadeIn">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Clock className="w-3.5 h-3.5 text-blue-400" />
              <span className="text-xs font-bold text-white">Control de Duración Dinámica</span>
              <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${durationState.pillClass}`}>
                {durationState.badge}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1 bg-black/50 border border-white/15 rounded-lg px-2 py-0.5">
                <input
                  type="number"
                  min={sliderMin}
                  max={Math.max(sliderMax, 300)}
                  value={targetDuration}
                  onChange={(e) => handleDurationChange(e.target.value)}
                  className="w-11 bg-transparent text-xs font-mono font-bold text-white text-center focus:outline-none"
                />
                <span className="text-[11px] text-white/50 font-mono">seg</span>
              </div>

              <span className="text-[11px] font-mono text-white/60">
                {totalWords} pal • {effectiveWps.toFixed(2)} pal/s
              </span>

              {isDurationPinned && (
                <button
                  type="button"
                  onClick={handleResetAutoDuration}
                  className="px-2 py-0.5 rounded-lg bg-white/[0.06] hover:bg-white/[0.12] border border-white/10 text-[10px] text-white/75 flex items-center gap-1"
                  title="Volver al cálculo automático según extensión del guión"
                >
                  <RotateCcw className="w-2.5 h-2.5" /> Auto ({baseDuration}s)
                </button>
              )}

              <button
                type="button"
                onClick={() => setIsDurationPanelOpen(false)}
                className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10"
                title="Cerrar barra de duración"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* 3-Zone Range Slider */}
          <div className="space-y-1">
            <div className="relative flex items-center">
              <div className="absolute inset-x-0 h-1.5 rounded-full bg-white/10 overflow-hidden pointer-events-none flex">
                <div className="h-full bg-amber-500/40" style={{ width: `${minQualityPct}%` }} />
                <div
                  className="h-full bg-emerald-500/45"
                  style={{ width: `${Math.max(5, maxQualityPct - minQualityPct)}%` }}
                />
                <div className="h-full bg-indigo-500/35 flex-1" />
              </div>
              <input
                type="range"
                min={sliderMin}
                max={sliderMax}
                value={Math.min(sliderMax, targetDuration)}
                onChange={(e) => handleDurationChange(e.target.value)}
                className="relative w-full h-2 bg-transparent appearance-none cursor-pointer accent-blue-400 z-10"
              />
            </div>

            <div className="flex items-center justify-between text-[9px] text-white/40 font-mono">
              <span>{sliderMin}s (Resumir)</span>
              <span>Mín. calidad: {minQualityDuration}s • Natural: {baseDuration}s • Máx. elástico: {maxQualityDuration}s</span>
              <span>{sliderMax}s+</span>
            </div>
          </div>

          <div className={`px-3 py-1.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px] ${durationState.colorClass}`}>
            <div className="flex items-center gap-1.5 leading-snug">
              {durationState.zone === 'summarize' ? (
                <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              ) : durationState.zone === 'optimal' ? (
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              ) : (
                <Zap className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              )}
              <span>{durationState.message}</span>
            </div>

            {durationState.zone === 'summarize' && (
              <button
                type="button"
                onClick={handleSummarizeScript}
                disabled={isSummarizing}
                className="px-3 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-[11px] font-bold flex items-center gap-1 shrink-0 transition-colors"
              >
                <Sparkles className="w-3 h-3" />
                <span>{isSummarizing ? 'Resumiendo...' : `Resumir guión a ${targetDuration}s`}</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* =========================================================
          MAIN 2-COLUMN WORKSPACE (Left: 100% Script Rows | Right: 100% AI Chat)
         ========================================================= */}
      <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 gap-3 items-stretch overflow-hidden">
        {/* =======================================================
            LEFT COLUMN (7 cols): FULL-HEIGHT SINGLE-ROW SCRIPT BLOCKS
           ======================================================= */}
        <div className="lg:col-span-7 flex flex-col min-h-0 rounded-2xl glass-panel border border-white/10 overflow-hidden">
          {/* Script Header Strip */}
          <div className="shrink-0 px-3.5 py-2 bg-black/40 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-white uppercase tracking-wider">
                Guión Completo
              </span>
              <span className="text-[10px] font-mono text-white/50 bg-white/[0.04] px-2 py-0.5 rounded-md border border-white/5">
                {scenes.length} secciones • {totalWords} palabras
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="hidden xl:inline text-[10px] text-white/40">
                Clic izq: enfocar chat • Clic der: editar texto
              </span>
              {!isAddingSection ? (
                <button
                  type="button"
                  onClick={() => setIsAddingSection(true)}
                  className="px-2.5 py-1 rounded-lg glass-button-secondary text-[11px] font-semibold flex items-center gap-1"
                >
                  <Plus className="w-3 h-3 text-cyan-400" /> Añadir sección
                </button>
              ) : (
                <div className="flex items-center gap-1">
                  <input
                    type="text"
                    autoFocus
                    value={newSectionName}
                    onChange={(e) => setNewSectionName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleAddCustomSection();
                      } else if (e.key === 'Escape') {
                        setIsAddingSection(false);
                      }
                    }}
                    placeholder="Nombre (ej. Prueba Social)"
                    className="px-2 py-0.5 rounded-lg bg-black/60 border border-cyan-500/50 text-[11px] text-white w-36 focus:outline-none"
                  />
                  <button
                    type="button"
                    onClick={handleAddCustomSection}
                    className="px-2 py-0.5 rounded-lg bg-cyan-600 text-white text-[10px] font-bold"
                  >
                    Crear
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddingSection(false)}
                    className="p-0.5 text-white/40 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Scrollable Single-Row Section List */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-2">
            {scenes.map((scene, idx) => {
              const secType = inferSectionType(scene, idx);
              const style = SECTION_STYLE_MAP[secType] || SECTION_STYLE_MAP.custom;
              const isSelected = selectedId === scene.id;
              const isEditing = editingLeftId === scene.id;
              const isGeneratingThis = generatingSectionId === scene.id;
              const words = countWords(scene.voiceover);
              const estSec = Math.max(1, Math.round(words / Math.max(1.5, effectiveWps)));
              const isHookWarning = secType === 'hook' && (words > 9 || estSec > 3);
              const badgeTitle = secType === 'custom' ? (scene.name || 'SECCIÓN') : style.label;
              const versionsList = getSectionVersions(scene.id);
              const activeVerIdx = Math.max(
                0,
                versionsList.findIndex(v => v.trim().toLowerCase() === (scene.voiceover || '').trim().toLowerCase())
              );

              return (
                <div
                  key={scene.id || idx}
                  onClick={() => handleSelectRow(scene.id)}
                  onContextMenu={(e) => handleStartLeftEdit(e, scene.id, scene.voiceover || '')}
                  className={`group flex items-start gap-2.5 px-3 py-2.5 rounded-xl border cursor-pointer transition-all ${
                    isSelected ? style.rowActive : style.rowBg
                  }`}
                >
                  {/* 1. LEFT: Section Classifier Badge */}
                  <div className="shrink-0 pt-0.5">
                    {editingLeftNameId === scene.id ? (
                      <input
                        type="text"
                        autoFocus
                        value={editingLeftNameValue}
                        onChange={(e) => setEditingLeftNameValue(e.target.value)}
                        onBlur={commitSectionNameEdit}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') commitSectionNameEdit();
                          if (e.key === 'Escape') setEditingLeftNameId(null);
                        }}
                        onClick={(e) => e.stopPropagation()}
                        className="px-2 py-0.5 rounded bg-black/75 border border-cyan-400 text-[10px] font-bold text-white uppercase tracking-wider focus:outline-none w-28"
                      />
                    ) : (
                      <span
                        onDoubleClick={(e) => handleStartSectionNameEdit(e, scene)}
                        className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider whitespace-nowrap ${style.pillBg}`}
                        title={secType === 'custom' ? 'Doble clic para renombrar' : scene.name}
                      >
                        {badgeTitle}
                      </span>
                    )}
                  </div>

                  {/* 2. MIDDLE: Script Text (Natural wrap, right-click to edit) */}
                  <div className="flex-1 min-w-0">
                    {isEditing ? (
                      <div className="space-y-1" onClick={(e) => e.stopPropagation()}>
                        <textarea
                          autoFocus
                          rows={Math.max(2, Math.min(5, Math.ceil((editingLeftValue || '').length / 65)))}
                          value={editingLeftValue}
                          onChange={(e) => setEditingLeftValue(e.target.value)}
                          onBlur={commitLeftInlineEdit}
                          onKeyDown={(e) => {
                            if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                              e.preventDefault();
                              commitLeftInlineEdit();
                            } else if (e.key === 'Escape') {
                              setEditingLeftId(null);
                            }
                          }}
                          className="w-full px-2.5 py-1.5 rounded-lg bg-black/70 border border-white/30 text-[13px] text-white leading-relaxed focus:outline-none focus:border-blue-400 resize-none"
                        />
                        <div className="flex items-center justify-between text-[10px] text-white/45">
                          <span>Clic fuera o Ctrl+Enter para guardar</span>
                          <button
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              commitLeftInlineEdit();
                            }}
                            className="px-2 py-0.5 rounded bg-blue-600 text-white font-bold"
                          >
                            Listo
                          </button>
                        </div>
                      </div>
                    ) : (
                      <p className="text-[13.5px] leading-relaxed text-white/95 whitespace-pre-wrap">
                        {scene.voiceover || 'Haz clic derecho aquí para escribir el texto...'}
                      </p>
                    )}
                  </div>

                  {/* 3. RIGHT: Calculated Duration + Versions Button + ✨ Create Alternative + Hover Actions */}
                  <div className="shrink-0 flex items-center gap-1 pt-0.5" onClick={(e) => e.stopPropagation()}>
                    {isHookWarning && (
                      <span
                        className="p-1 rounded bg-amber-500/20 text-amber-300 border border-amber-500/40"
                        title="Hook ideal <= 3s (7-9 palabras)"
                      >
                        <AlertTriangle className="w-3 h-3" />
                      </span>
                    )}

                    <span
                      className="text-[10px] font-mono text-white/60 bg-black/35 px-1.5 py-0.5 rounded-md border border-white/10 whitespace-nowrap"
                      title={`${words} palabras • ~${estSec} segundos`}
                    >
                      ~{estSec}s · {words}p
                    </span>

                    {/* Versions Modal Trigger */}
                    <button
                      type="button"
                      onClick={(e) => openVersionsModal(e, scene.id)}
                      className="px-1.5 py-0.5 rounded-md bg-white/[0.06] hover:bg-white/[0.15] border border-white/10 text-[10px] font-mono font-semibold text-white/80 hover:text-white flex items-center gap-1 transition-colors"
                      title="Ver, comparar y elegir entre versiones"
                    >
                      <Layers className="w-3 h-3 text-cyan-300" />
                      <span>v{activeVerIdx + 1}/{versionsList.length}</span>
                    </button>

                    {/* Small ✨ Create New Alternative Icon */}
                    <button
                      type="button"
                      disabled={Boolean(generatingSectionId)}
                      onClick={(e) =>
                        handleCreateAlternativeInline(
                          e,
                          scene.id,
                          secType,
                          scene.name || style.label,
                          scene.voiceover || ''
                        )
                      }
                      className="p-1 rounded-md bg-blue-500/20 hover:bg-blue-500/35 border border-blue-400/40 text-blue-200 hover:text-white disabled:opacity-40 transition-colors"
                      title="Crear nueva alternativa con IA aquí (reemplaza y guarda la anterior)"
                    >
                      {isGeneratingThis ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <Sparkles className="w-3 h-3 text-amber-300" />
                      )}
                    </button>

                    {/* Subtle hover actions: Manual Edit & Delete */}
                    <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <button
                        type="button"
                        onClick={(e) => handleStartLeftEdit(e, scene.id, scene.voiceover || '')}
                        className="p-1 rounded text-white/40 hover:text-white"
                        title="Editar manualmente (o haz clic derecho)"
                      >
                        <Edit3 className="w-3 h-3" />
                      </button>
                      {scenes.length > 1 && (
                        <button
                          type="button"
                          onClick={(e) => handleDeleteSection(e, scene.id)}
                          className="p-1 rounded text-white/40 hover:text-red-400"
                          title="Eliminar sección"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* =======================================================
            RIGHT COLUMN (5 cols): 100% ACTIONABLE AI CHAT
           ======================================================= */}
        <div className="lg:col-span-5 flex flex-col min-h-0 rounded-2xl glass-panel border border-white/15 overflow-hidden shadow-2xl">
          {/* Chat Header */}
          <div className="shrink-0 px-3.5 py-2.5 bg-black/50 border-b border-white/10 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-6 h-6 rounded-lg bg-blue-500/20 text-blue-400 flex items-center justify-center shrink-0">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div className="min-w-0">
                <h4 className="text-xs font-bold text-white leading-tight truncate">
                  Chat IA • Moldear Guión
                </h4>
                <span className="text-[10px] text-white/45 block truncate">
                  Conoce todo el guión y moldea las alternativas ✨
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold truncate max-w-[125px] ${selectedStyle.pillBg}`}>
                Foco: {selectedSection.type === 'custom' ? selectedSection.name : selectedStyle.label}
              </span>
              <button
                type="button"
                onClick={handleResetChat}
                className="p-1 rounded-lg text-white/40 hover:text-white hover:bg-white/10 transition-colors"
                title="Reiniciar conversación"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
          </div>

          {/* Chat Messages Area */}
          <div className="flex-1 min-h-0 overflow-y-auto p-3 space-y-3">
            {chatMessages.map((msg, idx) => {
              const isUser = msg.role === 'user';
              const isEditingThisProp = editingProposalIdx === idx;
              const prop = isEditingThisProp ? editingProposalDraft : msg.proposal;

              return (
                <div
                  key={idx}
                  className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : ''}`}
                >
                  <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[9px] font-bold ${
                    isUser ? 'bg-blue-600 text-white' : 'bg-white/10 text-cyan-300'
                  }`}>
                    {isUser ? 'Tú' : <Bot className="w-3 h-3" />}
                  </div>

                  <div className={`p-2.5 rounded-2xl text-xs max-w-[90%] leading-relaxed space-y-2 ${
                    isUser
                      ? 'bg-blue-600/30 border border-blue-500/40 text-white rounded-tr-none'
                      : 'bg-black/55 border border-white/10 text-white/90 rounded-tl-none'
                  }`}>
                    <div className="whitespace-pre-wrap">{msg.content}</div>

                    {/* Actionable Proposal Card inside Assistant Message */}
                    {!isUser && prop && (
                      <div className="rounded-xl bg-white/[0.04] border border-white/15 p-2.5 space-y-2">
                        {isEditingThisProp ? (
                          <div className="space-y-2">
                            {prop.mode === 'multi' && Array.isArray(prop.sections) ? (
                              prop.sections.map((sec, sIdx) => (
                                <div key={sIdx} className="space-y-1">
                                  <span className="text-[9px] font-bold uppercase tracking-wider text-cyan-300">
                                    {sec.name || sec.type}
                                  </span>
                                  <textarea
                                    rows={2}
                                    value={sec.text}
                                    onChange={(e) => {
                                      const nextSecs = prop.sections.map((item, k) =>
                                        k === sIdx ? { ...item, text: e.target.value } : item
                                      );
                                      setEditingProposalDraft({ ...prop, sections: nextSecs });
                                    }}
                                    className="w-full px-2 py-1 rounded-lg bg-black/70 border border-blue-400/50 text-[11px] text-white focus:outline-none resize-none"
                                  />
                                </div>
                              ))
                            ) : (
                              <textarea
                                rows={3}
                                autoFocus
                                value={prop.text || ''}
                                onChange={(e) =>
                                  setEditingProposalDraft({ ...prop, text: e.target.value })
                                }
                                className="w-full px-2 py-1.5 rounded-lg bg-black/70 border border-blue-400/50 text-[11px] text-white focus:outline-none resize-none"
                              />
                            )}
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  setEditingProposalIdx(null);
                                  setEditingProposalDraft(null);
                                }}
                                className="px-2 py-0.5 rounded bg-white/10 text-[10px] text-white/70"
                              >
                                Cancelar
                              </button>
                              <button
                                type="button"
                                onClick={() => handleSaveEditedChatProposal(idx)}
                                className="px-2 py-0.5 rounded bg-blue-600 text-[10px] text-white font-bold"
                              >
                                Guardar
                              </button>
                            </div>
                          </div>
                        ) : prop.mode === 'multi' && Array.isArray(prop.sections) ? (
                          <div className="space-y-1.5">
                            {prop.sections.map((sec, sIdx) => {
                              const secStyle = SECTION_STYLE_MAP[sec.type] || SECTION_STYLE_MAP.custom;
                              return (
                                <div key={sIdx} className="text-[11px] leading-snug">
                                  <span className={`inline-block px-1.5 py-0.2 mr-1.5 rounded border text-[9px] font-bold uppercase ${secStyle.pillBg}`}>
                                    {sec.name || secStyle.label}
                                  </span>
                                  <span className="text-white/90">{sec.text}</span>
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          <div className="text-[11.5px] text-white/95 whitespace-pre-wrap leading-relaxed">
                            {prop.targetSectionName && (
                              <span className="inline-block mr-1.5 px-1.5 py-0.2 rounded bg-blue-500/20 border border-blue-500/30 text-blue-300 text-[9px] font-bold uppercase">
                                {prop.targetSectionName}
                              </span>
                            )}
                            {prop.text}
                          </div>
                        )}

                        {/* Copy / Edit / Replace Toolbar */}
                        {!isEditingThisProp && (
                          <div className="pt-1.5 border-t border-white/10 flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleCopyProposal(prop)}
                              className="px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-[10px] text-white/75 hover:text-white flex items-center gap-1 transition-colors"
                              title="Copiar al portapapeles"
                            >
                              <Copy className="w-3 h-3" /> Copiar
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProposalIdx(idx);
                                setEditingProposalDraft(JSON.parse(JSON.stringify(prop)));
                              }}
                              className="px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-[10px] text-white/75 hover:text-white flex items-center gap-1 transition-colors"
                              title="Editar respuesta antes de reemplazar"
                            >
                              <Edit3 className="w-3 h-3" /> Editar
                            </button>
                            <button
                              type="button"
                              onClick={() => applyProposalToScript(prop, false)}
                              className="px-2.5 py-1 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold flex items-center gap-1 transition-colors"
                              title={
                                prop.mode === 'multi'
                                  ? 'Seccionar y reemplazar cada parte en el guión'
                                  : 'Reemplazar la sección correspondiente en el guión'
                              }
                            >
                              <Check className="w-3 h-3" /> Reemplazar
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {isSendingChat && (
              <div className="flex items-center gap-2 text-xs text-white/45 italic p-1">
                <RefreshCw className="w-3 h-3 animate-spin text-blue-400" />
                <span>Pensando propuesta para "{selectedSection.name}" / guión completo...</span>
              </div>
            )}
            <div ref={chatBottomRef} />
          </div>

          {/* Quick Chips & Input */}
          <div className="shrink-0 p-2.5 border-t border-white/10 bg-black/60 space-y-1.5">
            <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
              {[
                'Haz esta parte más directa',
                'Reescribe el guión completo',
                'Usa un tono más cercano',
                'Enfócalo al dolor principal'
              ].map((chip) => (
                <button
                  key={chip}
                  type="button"
                  disabled={isSendingChat}
                  onClick={() => handleSendChat(null, chip)}
                  className="px-2 py-0.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-[10px] text-white/75 whitespace-nowrap transition-colors"
                >
                  {chip}
                </button>
              ))}
            </div>

            <form onSubmit={(e) => handleSendChat(e)} className="flex gap-1.5">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder={`Pide cambios para "${selectedSection.name}" o todo el guión...`}
                className="flex-1 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={isSendingChat || !chatInput.trim()}
                className="p-1.5 px-2.5 rounded-xl bg-blue-600 text-white hover:bg-blue-500 disabled:opacity-30 transition-all shrink-0 flex items-center justify-center"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>

      {/* =========================================================
          VERSIONS MODAL (Excerpt Cards -> Full Editable Box + Apply)
         ========================================================= */}
      {versionsModalId && modalSectionInfo && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
          onClick={() => setVersionsModalId(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-3xl max-h-[84vh] rounded-3xl glass-panel border border-white/15 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Modal Header */}
            <div className="shrink-0 px-5 py-3.5 bg-black/50 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className={`px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wider ${(SECTION_STYLE_MAP[modalSectionInfo.type] || SECTION_STYLE_MAP.custom).pillBg}`}>
                  {modalSectionInfo.type === 'custom' ? modalSectionInfo.name : (SECTION_STYLE_MAP[modalSectionInfo.type]?.label || modalSectionInfo.name)}
                </span>
                <h3 className="text-sm font-bold text-white truncate">
                  Versiones guardadas ({modalVersionsList.length})
                </h3>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={Boolean(generatingSectionId)}
                  onClick={(e) =>
                    handleCreateAlternativeInline(
                      e,
                      modalSectionInfo.id,
                      modalSectionInfo.type,
                      modalSectionInfo.name,
                      modalSectionInfo.activeText
                    )
                  }
                  className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-bold flex items-center gap-1.5 text-blue-300"
                >
                  {generatingSectionId === modalSectionInfo.id ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                  )}
                  <span>Nueva versión IA</span>
                </button>
                <button
                  type="button"
                  onClick={() => setVersionsModalId(null)}
                  className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Cards Grid (Brief Excerpt) */}
            <div className="p-4 border-b border-white/10 overflow-y-auto max-h-[38vh]">
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5">
                {modalVersionsList.map((verText, vIdx) => {
                  const isCardSelected = selectedVersionCardIdx === vIdx;
                  const isActiveInScript =
                    verText.trim().toLowerCase() === (modalSectionInfo.activeText || '').trim().toLowerCase();
                  const words = countWords(verText);

                  return (
                    <div
                      key={vIdx}
                      onClick={() => handleSelectVersionCard(vIdx, modalVersionsList)}
                      className={`group relative p-3 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between gap-2 ${
                        isCardSelected
                          ? 'bg-blue-600/20 border-blue-400 ring-1 ring-blue-400/50'
                          : 'bg-white/[0.03] border-white/10 hover:bg-white/[0.07] hover:border-white/20'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="text-[10px] font-mono font-bold text-white/70">
                          Versión #{vIdx + 1}
                        </span>
                        <div className="flex items-center gap-1">
                          {isActiveInScript && (
                            <span className="px-1.5 py-0.2 rounded bg-emerald-500/20 border border-emerald-500/40 text-emerald-300 text-[9px] font-bold">
                              En uso
                            </span>
                          )}
                          {modalVersionsList.length > 1 && (
                            <button
                              type="button"
                              onClick={(e) => handleDeleteVersionCard(e, vIdx)}
                              className="opacity-0 group-hover:opacity-100 p-0.5 text-white/30 hover:text-red-400 transition-opacity"
                              title="Eliminar esta versión"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          )}
                        </div>
                      </div>

                      <p className="text-xs text-white/90 line-clamp-2 leading-snug">
                        {verText}
                      </p>

                      <div className="text-[10px] font-mono text-white/40">
                        {words} palabras
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Full Text Editor Box for Selected Card */}
            <div className="p-4 flex-1 flex flex-col gap-2.5 bg-black/35">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-white/80">
                  Texto completo — Versión #{selectedVersionCardIdx + 1} (editable antes de aplicar)
                </span>
                <span className="font-mono text-[11px] text-white/50">
                  {countWords(versionEditorText)} palabras
                </span>
              </div>

              <textarea
                rows={4}
                value={versionEditorText}
                onChange={(e) => setVersionEditorText(e.target.value)}
                className="w-full p-3 rounded-2xl bg-black/60 border border-white/15 text-xs text-white leading-relaxed focus:outline-none focus:border-blue-500 resize-none"
              />

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setVersionsModalId(null)}
                  className="px-4 py-2 rounded-xl glass-button-secondary text-xs font-semibold"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  onClick={handleApplyVersionFromModal}
                  disabled={!versionEditorText.trim()}
                  className="px-5 py-2 rounded-xl glass-button-primary text-xs font-bold flex items-center gap-1.5 disabled:opacity-40"
                >
                  <Check className="w-3.5 h-3.5" /> Aplicar al proyecto
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          ANGLE MODAL (Edit Angle + Versions + Ping-Pong AI Chat + Adapt Script)
         ========================================================= */}
      {isAngleModalOpen && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xl"
          onClick={() => setIsAngleModalOpen(false)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-5xl h-[80vh] rounded-3xl glass-panel border border-amber-500/25 shadow-2xl flex flex-col overflow-hidden"
          >
            {/* Angle Modal Header */}
            <div className="shrink-0 px-5 py-3 bg-black/50 border-b border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="px-2.5 py-0.5 rounded-lg bg-amber-500/20 border border-amber-500/40 text-amber-300 text-[10px] font-bold uppercase tracking-wider flex items-center gap-1">
                  <Compass className="w-3.5 h-3.5" /> Ángulo del Video
                </span>
                <span className="text-xs text-white/60 hidden sm:inline">
                  Explora enfoques, guarda versiones y adapta todo el guión con un clic
                </span>
              </div>

              <button
                type="button"
                onClick={() => setIsAngleModalOpen(false)}
                className="p-1.5 rounded-full bg-white/5 hover:bg-white/10 text-white/50 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Angle Modal 2-Column Body */}
            <div className="flex-1 min-h-0 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
              {/* Left: Angle Editor + Versions + Adapt Script */}
              <div className="lg:col-span-6 p-5 flex flex-col justify-between gap-4 border-b lg:border-b-0 lg:border-r border-white/10 overflow-y-auto">
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-white uppercase tracking-wider">
                      Ángulo Psicológico Activo
                    </label>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={(e) => openVersionsModal(e, 'angle')}
                        className="px-2.5 py-1 rounded-lg bg-white/[0.06] hover:bg-white/[0.14] border border-white/10 text-[11px] font-mono text-white/85 flex items-center gap-1"
                      >
                        <Layers className="w-3.5 h-3.5 text-amber-300" />
                        <span>Versiones ({angleVersionsCount})</span>
                      </button>

                      <button
                        type="button"
                        disabled={Boolean(generatingSectionId)}
                        onClick={(e) =>
                          handleCreateAlternativeInline(
                            e,
                            'angle',
                            'Ángulo del Video',
                            'Ángulo del Video',
                            angleDraft || script.angle || ''
                          )
                        }
                        className="px-2.5 py-1 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-amber-200 text-[11px] font-bold flex items-center gap-1 disabled:opacity-40"
                      >
                        {generatingSectionId === 'angle' ? (
                          <RefreshCw className="w-3 h-3 animate-spin" />
                        ) : (
                          <Sparkles className="w-3 h-3" />
                        )}
                        <span>Nueva alternativa</span>
                      </button>
                    </div>
                  </div>

                  <textarea
                    rows={5}
                    value={angleDraft}
                    onChange={(e) => setAngleDraft(e.target.value)}
                    onBlur={handleSaveAngleDraft}
                    placeholder="Define el ángulo psicológico disruptivo que guiará todo el guión..."
                    className="w-full p-3.5 rounded-2xl bg-black/50 border border-amber-500/30 text-sm text-white leading-relaxed focus:outline-none focus:border-amber-400 resize-none"
                  />

                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={handleSaveAngleDraft}
                      className="px-3 py-1.5 rounded-xl glass-button-secondary text-xs font-semibold"
                    >
                      Guardar cambio manual
                    </button>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/25 space-y-2.5">
                  <div className="text-xs font-bold text-amber-200">
                    Sincronizar guión completo con este ángulo
                  </div>
                  <p className="text-[11px] text-white/65 leading-relaxed">
                    Reescribe el Hook, Problema, Solución y CTA para que todo el video gire alrededor de este ángulo. Las versiones anteriores de cada sección quedan guardadas.
                  </p>
                  <button
                    type="button"
                    onClick={handleAdaptScriptToAngle}
                    disabled={isAdaptingAngle}
                    className="w-full py-2.5 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-black text-xs font-bold flex items-center justify-center gap-2 transition-colors disabled:opacity-50"
                  >
                    <Sparkles className="w-4 h-4" />
                    <span>{isAdaptingAngle ? 'Adaptando guión...' : 'Adaptar guion al ángulo'}</span>
                  </button>
                </div>
              </div>

              {/* Right: Dedicated Angle Ping-Pong AI Chat */}
              <div className="lg:col-span-6 flex flex-col min-h-0 bg-black/30">
                <div className="shrink-0 px-4 py-2.5 bg-black/40 border-b border-white/10 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Bot className="w-4 h-4 text-amber-400" />
                    <span className="text-xs font-bold text-white">Chat IA • Ping-Pong de Ángulos</span>
                  </div>
                  <span className="text-[10px] text-white/45">
                    Copia, edita o reemplaza directo al ángulo
                  </span>
                </div>

                <div className="flex-1 min-h-0 overflow-y-auto p-3.5 space-y-3">
                  {angleChatMessages.map((msg, idx) => {
                    const isUser = msg.role === 'user';
                    const isEditingThis = editingAnglePropIdx === idx;
                    const prop = isEditingThis ? editingAnglePropDraft : msg.proposal;

                    return (
                      <div key={idx} className={`flex items-start gap-2 ${isUser ? 'flex-row-reverse' : ''}`}>
                        <div className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[9px] font-bold ${
                          isUser ? 'bg-amber-600 text-white' : 'bg-white/10 text-amber-300'
                        }`}>
                          {isUser ? 'Tú' : <Bot className="w-3 h-3" />}
                        </div>

                        <div className={`p-2.5 rounded-2xl text-xs max-w-[90%] leading-relaxed space-y-2 ${
                          isUser
                            ? 'bg-amber-600/25 border border-amber-500/40 text-white rounded-tr-none'
                            : 'bg-black/60 border border-white/10 text-white/90 rounded-tl-none'
                        }`}>
                          <div className="whitespace-pre-wrap">{msg.content}</div>

                          {!isUser && prop && prop.text && (
                            <div className="rounded-xl bg-white/[0.04] border border-amber-500/25 p-2.5 space-y-2">
                              {isEditingThis ? (
                                <div className="space-y-1.5">
                                  <textarea
                                    rows={3}
                                    autoFocus
                                    value={prop.text}
                                    onChange={(e) =>
                                      setEditingAnglePropDraft({ ...prop, text: e.target.value })
                                    }
                                    className="w-full px-2 py-1.5 rounded-lg bg-black/75 border border-amber-400/50 text-[11px] text-white focus:outline-none resize-none"
                                  />
                                  <div className="flex justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingAnglePropIdx(null);
                                        setEditingAnglePropDraft(null);
                                      }}
                                      className="px-2 py-0.5 rounded bg-white/10 text-[10px] text-white/70"
                                    >
                                      Cancelar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleSaveEditedAngleProposal(idx)}
                                      className="px-2 py-0.5 rounded bg-amber-500 text-[10px] text-black font-bold"
                                    >
                                      Guardar
                                    </button>
                                  </div>
                                </div>
                              ) : (
                                <>
                                  <div className="text-[11.5px] text-white/95 whitespace-pre-wrap">
                                    {prop.text}
                                  </div>
                                  <div className="pt-1.5 border-t border-white/10 flex items-center justify-end gap-1.5">
                                    <button
                                      type="button"
                                      onClick={() => handleCopyProposal(prop)}
                                      className="px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-[10px] text-white/75 flex items-center gap-1"
                                    >
                                      <Copy className="w-3 h-3" /> Copiar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => {
                                        setEditingAnglePropIdx(idx);
                                        setEditingAnglePropDraft({ ...prop });
                                      }}
                                      className="px-2 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-[10px] text-white/75 flex items-center gap-1"
                                    >
                                      <Edit3 className="w-3 h-3" /> Editar
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => applyProposalToScript(prop, true)}
                                      className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-400 text-black text-[10px] font-bold flex items-center gap-1"
                                    >
                                      <Check className="w-3 h-3" /> Reemplazar
                                    </button>
                                  </div>
                                </>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}

                  {isSendingAngleChat && (
                    <div className="flex items-center gap-2 text-xs text-white/45 italic">
                      <RefreshCw className="w-3 h-3 animate-spin text-amber-400" />
                      <span>Generando enfoque de ángulo...</span>
                    </div>
                  )}
                  <div ref={angleChatBottomRef} />
                </div>

                <div className="shrink-0 p-3 border-t border-white/10 bg-black/50 space-y-1.5">
                  <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
                    {[
                      'Dame 1 ángulo contraintuitivo',
                      'Enfócalo en un error común',
                      'Más curioso y polarizante'
                    ].map((chip) => (
                      <button
                        key={chip}
                        type="button"
                        disabled={isSendingAngleChat}
                        onClick={() => handleSendAngleChat(null, chip)}
                        className="px-2 py-0.5 rounded-lg bg-white/[0.05] hover:bg-white/[0.12] border border-white/10 text-[10px] text-white/75 whitespace-nowrap"
                      >
                        {chip}
                      </button>
                    ))}
                  </div>

                  <form onSubmit={(e) => handleSendAngleChat(e)} className="flex gap-1.5">
                    <input
                      type="text"
                      value={angleChatInput}
                      onChange={(e) => setAngleChatInput(e.target.value)}
                      placeholder="Ping-ponea una idea de ángulo con la IA..."
                      className="flex-1 px-3 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-white placeholder-white/30 focus:outline-none focus:border-amber-500"
                    />
                    <button
                      type="submit"
                      disabled={isSendingAngleChat || !angleChatInput.trim()}
                      className="p-1.5 px-2.5 rounded-xl bg-amber-500 text-black hover:bg-amber-400 disabled:opacity-30 transition-all shrink-0 flex items-center justify-center"
                    >
                      <Send className="w-3.5 h-3.5" />
                    </button>
                  </form>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
