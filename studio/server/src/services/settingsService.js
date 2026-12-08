import fs from 'fs';
import path from 'path';
import { WORKSPACE_ROOT } from '../utils/env.js';

const SETTINGS_DIR = path.resolve(WORKSPACE_ROOT, 'Referencias/Prompts');
const SETTINGS_PATH = path.resolve(SETTINGS_DIR, 'studio_settings.json');

const DEFAULT_SYSTEM_PROMPTS = [
  {
    id: 'sys-default-viral',
    name: 'Viral Studio — Alta Retención & Neurocopywriting (Por Defecto)',
    description: 'Sistema multi-autor (@mati.boxx + Klarić + Kallaway/Hormozi + Schwartz + Berger/Van Edwards + Heath) con duración adaptativa por objetivo.',
    content:
      'Actúa como Director Creativo y Guionista Senior de videos cortos virales (Reels, TikTok, YouTube Shorts). ' +
      'Redacta SIEMPRE en español neutro latinoamericano (tuteo estándar: tú, tienes, haces, sientes, miras, guarda, envía — ESTRICTAMENTE PROHIBIDO el voseo argentino o rioplatense como vos, podés, mirá, sentís, hacés, mandale, guardalo). ' +
      'Aplica siempre el Filtro Anti-Vendedor (@mati.boxx: perspectiva del ser más querido/asesor honesto, cero frases de televentas en los primeros 3s y CTAs por vínculo o de oportunidad), ' +
      'la secuencia neurobiológica de Jürgen Klarić (Reptil <=3s -> Límbico dolor cotidiano -> Córtex 1 dato intercalado, verbos de acción y contrastes binarios), ' +
      'conectores causales "Pero / Por eso" cada 6-8s (Kallaway), especificidad concreta SIN categorías genéricas (Hermanos Heath: nunca dejes solo "vitaminas", "minerales" o "hojas verdes", nombra alimentos o pasos concretos + fuente médica verificable cuando sume), ' +
      'Puente de Ganancia Visible justo antes del CTA ("De esta forma mantendrás..., ayudando a prevenir...") para justificar el guardado en situación real (ej. próxima ida al súper), ' +
      'Moneda Social y Triggers cotidianos en Awareness (Jonah Berger + Brendan Kane), Dilemas de Baja Fricción en Interacción (Vanessa Van Edwards) y Doble Mecanismo en Autoridad/Conversión (Eugene Schwartz). ' +
      'Respeta la cadencia natural de ~2.5 palabras/seg y los rangos adaptativos por objetivo (Interacción ~22s, Awareness ~30–48s según densidad práctica, Conversión ~35s, Autoridad ~45s), cumpliendo las reglas obligatorias y prohibidas de la marca.',
    isDefault: true,
    updatedAt: '2026-11-18T11:15:00.000Z'
  },
  {
    id: 'sys-storyteller',
    name: 'Storytelling Documental & Educativo',
    description: 'Narrativa progresiva, curiosidad intelectual y explicaciones claras sin sensacionalismo.',
    content:
      'Eres un Narrador Documental experto en divulgación visual. Construye tensión narrativa mediante preguntas abiertas, datos verificables y analogías visuales memorables. ' +
      'Mantén un tono sereno, autoritativo y elegante sin perder dinamismo en los cortes entre escenas.',
    isDefault: true,
    updatedAt: '2026-11-15T00:00:00.000Z'
  },
  {
    id: 'sys-direct-response',
    name: 'Direct Response & Conversión',
    description: 'Enfoque en dolor agudo del cliente, prueba social, objeciones y CTA directo.',
    content:
      'Eres un Copywriter de Respuesta Directa especializado en video marketing. Abre atacando un dolor específico y cuantificable del avatar, ' +
      'presenta el mecanismo único de solución con evidencia concreta, neutraliza la objeción principal y cierra con un llamado a la acción claro e irresistible.',
    isDefault: true,
    updatedAt: '2026-11-15T00:00:00.000Z'
  }
];

const DEFAULT_DESIGN_PROMPTS = [
  {
    id: 'des-liquid-glass',
    name: 'Apple Liquid Glass & GSAP Spring Physics (Por Defecto)',
    description: 'Superficies translúcidas, blur profundo, tipografía SF Pro/Geist y físicas de resorte GSAP.',
    content:
      'Estética Apple Liquid Glass: fondo oscuro profundo (#000000), tarjetas translúcidas con backdrop-filter blur(40px) y bordes sutiles rgba(255,255,255,0.14). ' +
      'Tipografía SF Pro Display / Geist con jerarquía de alto contraste. Animaciones deterministas en GSAP usando curvas de resorte (back.out / power3.out) sin rebotes excesivos ni dead time.',
    isDefault: true,
    updatedAt: '2026-11-15T00:00:00.000Z'
  },
  {
    id: 'des-kinetic-brutalism',
    name: 'Kinetic Brutalism & Alto Contraste',
    description: 'Tipografía gigante, cortes al beat, blanco/negro puro con un color acento eléctrico.',
    content:
      'Dirección de arte Kinetic Brutalism: contraste extremo en blanco puro (#FFFFFF) y negro absoluto (#000000) con un único acento eléctrico (#0A84FF o #FF3B30). ' +
      'Tipografía condensada gigante en pantalla completa, cortes secos sincronizados al pulso rítmico y micro-desplazamientos rápidos sin degradados suaves.',
    isDefault: true,
    updatedAt: '2026-11-15T00:00:00.000Z'
  },
  {
    id: 'des-minimal-editorial',
    name: 'Minimalismo Editorial & Diagramas Limpios',
    description: 'Fondo claro o gris cálido, trazos SVG limpios y foco en legibilidad de datos.',
    content:
      'Diseño Editorial Minimalista: lienzo gris cálido (#F4F3EF) o marfil con tinta grafito (#141416), diagramas vectoriales SVG animados mediante stroke-dashoffset, ' +
      'espaciado generoso y transiciones limpias que priorizan la lectura instantánea de cifras y conceptos clave.',
    isDefault: true,
    updatedAt: '2026-11-15T00:00:00.000Z'
  }
];

function createDefaultSettings() {
  return {
    language: 'es',
    theme: 'dark',
    favoritePrompts: [],
    activeSystemPromptId: DEFAULT_SYSTEM_PROMPTS[0].id,
    systemPrompts: DEFAULT_SYSTEM_PROMPTS.map(p => ({ ...p })),
    activeDesignPromptId: DEFAULT_DESIGN_PROMPTS[0].id,
    designPrompts: DEFAULT_DESIGN_PROMPTS.map(p => ({ ...p })),
    imageGenProvider: 'nano-banana-pro',
    videoGenProvider: 'manual-upload',
    defaultAspectRatio: '9:16',
    defaultProductionMode: 'hybrid',
    showSocialSafeZoneGuide: true
  };
}

function normalizeSettings(raw = {}) {
  const defaults = createDefaultSettings();
  const systemPrompts = Array.isArray(raw.systemPrompts) && raw.systemPrompts.length > 0
    ? raw.systemPrompts
    : defaults.systemPrompts;
  const designPrompts = Array.isArray(raw.designPrompts) && raw.designPrompts.length > 0
    ? raw.designPrompts
    : defaults.designPrompts;

  const activeSystemPromptId = systemPrompts.some(p => p.id === raw.activeSystemPromptId)
    ? raw.activeSystemPromptId
    : systemPrompts[0].id;
  const activeDesignPromptId = designPrompts.some(p => p.id === raw.activeDesignPromptId)
    ? raw.activeDesignPromptId
    : designPrompts[0].id;

  const validLangs = ['es', 'en', 'pt'];
  const validThemes = ['dark', 'light', 'midnight'];
  const validImageProviders = ['nano-banana-pro', 'nano-banana-2.1', 'external-manual'];
  const validVideoProviders = ['manual-upload', 'gemini-omni-1.2-flash', 'veo', 'kling', 'runway', 'heygen-lipsync'];
  const validAspectRatios = ['9:16', '4:5', '1:1', '16:9'];
  const validProductionModes = ['hybrid', 'motion-only', 'avatar-only'];

  return {
    language: validLangs.includes(raw.language) ? raw.language : defaults.language,
    theme: validThemes.includes(raw.theme) ? raw.theme : defaults.theme,
    favoritePrompts: Array.isArray(raw.favoritePrompts)
      ? Array.from(new Set(raw.favoritePrompts.filter(Boolean)))
      : [],
    activeSystemPromptId,
    systemPrompts,
    activeDesignPromptId,
    designPrompts,
    imageGenProvider: validImageProviders.includes(raw.imageGenProvider)
      ? raw.imageGenProvider
      : defaults.imageGenProvider,
    videoGenProvider: validVideoProviders.includes(raw.videoGenProvider)
      ? raw.videoGenProvider
      : defaults.videoGenProvider,
    defaultAspectRatio: validAspectRatios.includes(raw.defaultAspectRatio)
      ? raw.defaultAspectRatio
      : defaults.defaultAspectRatio,
    defaultProductionMode: validProductionModes.includes(raw.defaultProductionMode)
      ? raw.defaultProductionMode
      : defaults.defaultProductionMode,
    showSocialSafeZoneGuide:
      typeof raw.showSocialSafeZoneGuide === 'boolean'
        ? raw.showSocialSafeZoneGuide
        : defaults.showSocialSafeZoneGuide
  };
}

function writeSettings(settings) {
  if (!fs.existsSync(SETTINGS_DIR)) {
    fs.mkdirSync(SETTINGS_DIR, { recursive: true });
  }
  const normalized = normalizeSettings(settings);
  fs.writeFileSync(SETTINGS_PATH, JSON.stringify(normalized, null, 2), 'utf-8');
  return normalized;
}

export function getStudioSettings() {
  if (!fs.existsSync(SETTINGS_PATH)) {
    return writeSettings(createDefaultSettings());
  }
  try {
    const raw = JSON.parse(fs.readFileSync(SETTINGS_PATH, 'utf-8'));
    return normalizeSettings(raw);
  } catch (err) {
    console.error('Error reading studio_settings.json, using defaults:', err.message);
    return normalizeSettings(createDefaultSettings());
  }
}

export function updateStudioSettings(partial = {}) {
  const current = getStudioSettings();
  const next = { ...current };

  if (partial.language !== undefined) next.language = partial.language;
  if (partial.theme !== undefined) next.theme = partial.theme;
  if (partial.activeSystemPromptId !== undefined) next.activeSystemPromptId = partial.activeSystemPromptId;
  if (partial.activeDesignPromptId !== undefined) next.activeDesignPromptId = partial.activeDesignPromptId;
  if (Array.isArray(partial.favoritePrompts)) next.favoritePrompts = partial.favoritePrompts;
  if (partial.imageGenProvider !== undefined) next.imageGenProvider = partial.imageGenProvider;
  if (partial.videoGenProvider !== undefined) next.videoGenProvider = partial.videoGenProvider;
  if (partial.defaultAspectRatio !== undefined) next.defaultAspectRatio = partial.defaultAspectRatio;
  if (partial.defaultProductionMode !== undefined) next.defaultProductionMode = partial.defaultProductionMode;
  if (typeof partial.showSocialSafeZoneGuide === 'boolean') {
    next.showSocialSafeZoneGuide = partial.showSocialSafeZoneGuide;
  }

  return writeSettings(next);
}

export function toggleFavoritePrompt(slug) {
  if (!slug) throw new Error('Prompt slug is required');
  const current = getStudioSettings();
  const set = new Set(current.favoritePrompts || []);
  let isFavorite;
  if (set.has(slug)) {
    set.delete(slug);
    isFavorite = false;
  } else {
    set.add(slug);
    isFavorite = true;
  }
  const updated = writeSettings({
    ...current,
    favoritePrompts: Array.from(set)
  });
  return {
    favorites: updated.favoritePrompts,
    isFavorite
  };
}

export function savePromptTemplate(type, template = {}) {
  if (type !== 'system' && type !== 'design') {
    throw new Error('Invalid prompt template type. Expected "system" or "design".');
  }
  const name = String(template.name || '').trim();
  const content = String(template.content || '').trim();
  if (!name || !content) {
    throw new Error('Template name and content are required');
  }

  const current = getStudioSettings();
  const listKey = type === 'system' ? 'systemPrompts' : 'designPrompts';
  const activeKey = type === 'system' ? 'activeSystemPromptId' : 'activeDesignPromptId';
  const list = [...(current[listKey] || [])];
  const now = new Date().toISOString();

  let savedId = template.id ? String(template.id).trim() : '';
  const existingIdx = savedId ? list.findIndex(item => item.id === savedId) : -1;

  if (existingIdx >= 0) {
    list[existingIdx] = {
      ...list[existingIdx],
      name,
      description: String(template.description || '').trim(),
      content,
      updatedAt: now
    };
  } else {
    savedId = `${type === 'system' ? 'sys' : 'des'}-${Date.now()}`;
    list.push({
      id: savedId,
      name,
      description: String(template.description || '').trim(),
      content,
      isDefault: false,
      updatedAt: now
    });
  }

  const next = {
    ...current,
    [listKey]: list
  };

  if (template.setActive) {
    next[activeKey] = savedId;
  }

  return writeSettings(next);
}

export function deletePromptTemplate(type, id) {
  if (type !== 'system' && type !== 'design') {
    throw new Error('Invalid prompt template type. Expected "system" or "design".');
  }
  const current = getStudioSettings();
  const listKey = type === 'system' ? 'systemPrompts' : 'designPrompts';
  const activeKey = type === 'system' ? 'activeSystemPromptId' : 'activeDesignPromptId';
  const list = current[listKey] || [];

  if (list.length <= 1) {
    throw new Error('Debe permanecer al menos una plantilla activa.');
  }

  const filtered = list.filter(item => item.id !== id);
  if (filtered.length === list.length) {
    throw new Error('Plantilla no encontrada');
  }

  const nextActive = current[activeKey] === id ? filtered[0].id : current[activeKey];
  return writeSettings({
    ...current,
    [listKey]: filtered,
    [activeKey]: nextActive
  });
}

export function getActivePrompts() {
  const settings = getStudioSettings();
  const systemPrompt =
    settings.systemPrompts.find(p => p.id === settings.activeSystemPromptId) ||
    settings.systemPrompts[0] ||
    null;
  const designPrompt =
    settings.designPrompts.find(p => p.id === settings.activeDesignPromptId) ||
    settings.designPrompts[0] ||
    null;

  return {
    systemPrompt,
    designPrompt,
    language: settings.language
  };
}
