import fs from 'fs';
import path from 'path';
import { WORKSPACE_ROOT } from '../utils/env.js';

export const ASPECT_RATIOS = [
  {
    id: '9:16',
    width: 1080,
    height: 1920,
    label: '9:16 Vertical (Reels / TikTok / Shorts)',
    shortLabel: '9:16',
    orientation: 'portrait',
    socialHint: 'Reserva margen superior, riel derecho de likes/compartir y barra inferior de captions.'
  },
  {
    id: '4:5',
    width: 1080,
    height: 1350,
    label: '4:5 Portrait (Feed IG / Meta Ads)',
    shortLabel: '4:5',
    orientation: 'portrait',
    socialHint: 'Ideal para feed vertical de Instagram y anuncios con alta densidad de lectura.'
  },
  {
    id: '1:1',
    width: 1080,
    height: 1080,
    label: '1:1 Cuadrado (Feed / LinkedIn / Carrusel)',
    shortLabel: '1:1',
    orientation: 'square',
    socialHint: 'Encuadre equilibrado multi-plataforma.'
  },
  {
    id: '16:9',
    width: 1920,
    height: 1080,
    label: '16:9 Horizontal (YouTube / VSL / Web)',
    shortLabel: '16:9',
    orientation: 'landscape',
    socialHint: 'Soporta split-screen lateral (izquierda/derecha) y PiP panorámico.'
  }
];

export function resolveAspectRatioDimensions(aspectRatio = '9:16') {
  const matched = ASPECT_RATIOS.find((ar) => ar.id === aspectRatio) || ASPECT_RATIOS[0];
  return {
    aspectRatio: matched.id,
    width: matched.width,
    height: matched.height,
    orientation: matched.orientation,
    label: matched.label
  };
}

export const PRODUCTION_MODES = [
  {
    id: 'avatar-only',
    name: '100% Avatar (UGC)',
    description: 'Todo el video es protagonizado por el avatar. Cero elementos forzados; tú o el agente deciden si añadir subtítulos o badges.'
  },
  {
    id: 'motion-only',
    name: '100% Motion Graphics',
    description: 'Composición pura con las 700+ plantillas y elementos animados de Remotion.'
  },
  {
    id: 'hybrid',
    name: 'Híbrido (Avatar + Motion)',
    description: 'Combina escenas solo avatar, solo motion, pantalla dividida, pantalla verde, avatar centrado con apoyos alrededor y PiP.'
  }
];

export const SCENE_MODES = [
  {
    id: 'avatar-full',
    name: 'Solo Avatar',
    short: 'Solo Avatar',
    description: 'El avatar ocupa toda la escena (con subtítulos o elementos opcionales sin forzar).'
  },
  {
    id: 'motion-full',
    name: 'Solo Motion Graphics',
    short: 'Solo Motion',
    description: 'Cutaway visual puro con plantillas y elementos de Remotion.'
  },
  {
    id: 'split-screen',
    name: 'Pantalla Dividida',
    short: 'Split-Screen',
    description: 'Lienzo dividido (50/50, 60/40, 40/60) entre avatar en acción y motion graphics en simultáneo.'
  },
  {
    id: 'green-screen',
    name: 'Pantalla Verde / Recorte',
    short: 'Green Screen',
    description: 'Avatar recortado superpuesto directamente sobre una plantilla animada de motion graphics.'
  },
  {
    id: 'avatar-center-surround',
    name: 'Avatar Centrado + Apoyos',
    short: 'Centrado + Apoyos',
    description: 'Avatar centrado en zona protegida mientras los elementos de motion graphics aparecen en los espacios libres alrededor.'
  },
  {
    id: 'pip',
    name: 'Motion + Avatar Flotante (PiP)',
    short: 'PiP Flotante',
    description: 'Motion graphics a pantalla completa con avatar flotante en círculo, tarjeta o píldora dentro de la zona segura.'
  }
];

export const SHOT_TYPES = [
  {
    id: 'talking-head',
    label: 'Hablando a cámara (Lip-Sync)',
    hint: 'Mirada directa a lente, rostro despejado y boca visible para futura sincronización labial.'
  },
  {
    id: 'b-roll',
    label: 'Acción / B-Roll (Voz en off)',
    hint: 'Acción cotidiana natural o interacción con producto mientras corre la locución en off.'
  }
];

export const SCENE_PROMPT_PRESETS = [
  {
    id: 'preset-hook-kitchen',
    name: 'Rutina Matutina en Cocina',
    sceneType: 'Hook',
    shotType: 'talking-head',
    sceneMode: 'avatar-full',
    cameraStyle: 'Handheld iPhone 15 Pro selfie-style framing, 24mm lens, subtle natural micro-movement, shallow depth of field',
    action: 'standing naturally at a sunlit kitchen counter preparing a morning drink, speaking expressively toward the camera with relaxed hand gestures',
    location: 'bright modern home kitchen with warm marble countertop, glass tumbler, soft natural plants in background',
    lighting: 'warm morning window daylight from the side, candid authentic expression, natural skin pores and soft shadows',
    realismLock: 'photorealistic raw UGC aesthetic, natural skin texture, zero plastic AI glow, realistic fabric folds, natural film grain'
  },
  {
    id: 'preset-supermarket-labels',
    name: 'Leyendo Etiquetas en Supermercado',
    sceneType: 'B-Roll Cotidiano',
    shotType: 'b-roll',
    sceneMode: 'split-screen',
    cameraStyle: 'Medium close-up vertical shot on 35mm smartphone lens, authentic handheld POV feel',
    action: 'picking up a supplement container from a shelf and carefully reading the ingredient label on the back with thoughtful expression',
    location: 'well-lit organic grocery store aisle with blurred shelves in warm bokeh',
    lighting: 'clean overhead retail lighting mixed with soft ambient fill, natural candid focus',
    realismLock: 'unretouched authentic smartphone footage look, crisp eye focus, genuine facial micro-expressions, zero CGI sheen'
  },
  {
    id: 'preset-product-demo-table',
    name: 'Demostración de Producto en Mesa',
    sceneType: 'Demostración de Producto',
    shotType: 'talking-head',
    sceneMode: 'avatar-center-surround',
    cameraStyle: 'Chest-up centered framing on tripod smartphone camera, crisp 35mm depth, clean negative space around shoulders and upper third',
    action: 'centered in frame holding the product cleanly near chest level while explaining its mechanism calmly',
    location: 'minimalist warm-toned living room or desk backdrop with clean uncluttered walls so surrounding motion graphics fit cleanly',
    lighting: 'soft diffused key light + gentle warm rim light, clear facial readability and sharp product label',
    realismLock: 'photorealistic UGC creator studio quality, natural skin texture, accurate hands and product packaging geometry'
  },
  {
    id: 'preset-outdoor-walk',
    name: 'Caminata al Aire Libre',
    sceneType: 'Lifestyle',
    shotType: 'b-roll',
    sceneMode: 'avatar-full',
    cameraStyle: 'Dynamic walking selfie-angle smartphone footage, 24mm wide, organic natural framing',
    action: 'walking at an easy pace down a tree-lined park path, smiling warmly while sharing a quick everyday reflection',
    location: 'sunlit urban park walkway with golden-hour foliage softly blurred behind',
    lighting: 'golden hour natural sunlight, soft lens warmth, wind subtly moving stray hair strands',
    realismLock: 'authentic lifestyle creator video look, natural motion, realistic hair strands and daylight highlights'
  },
  {
    id: 'preset-home-relax',
    name: 'Descanso / Conversación Cercana en Casa',
    sceneType: 'Hook',
    shotType: 'talking-head',
    sceneMode: 'pip',
    cameraStyle: 'Intimate close-up at eye level, smartphone front camera aesthetic, cozy depth of field',
    action: 'sitting comfortably on a linen sofa leaning slightly toward camera as if sharing advice with a close friend',
    location: 'cozy warm neutral living room with soft throw pillows and muted ambient lamp in background',
    lighting: 'soft indirect daylight paired with warm indoor lamp glow, approachable empathetic smile',
    realismLock: 'raw authentic UGC testimonial look, natural skin imperfections, zero airbrushing'
  },
  {
    id: 'preset-green-screen-explainer',
    name: 'Explicador en Pantalla Verde (Recorte)',
    sceneType: 'Demostración de Producto',
    shotType: 'talking-head',
    sceneMode: 'green-screen',
    cameraStyle: 'Medium waist-up shot centered in frame with clear headroom and elbow clearance, crisp focus',
    action: 'gesturing slightly to the side as if pointing toward floating visual data behind them while speaking clearly',
    location: 'uniform flat chroma key green (#00FF00) studio backdrop evenly lit without shadows or wrinkles',
    lighting: 'even neutral front studio lighting on subject, clean separation from green backdrop with zero green color spill on hair or skin',
    realismLock: 'sharp subject edges for clean background removal, natural skin tones, photorealistic creator appearance'
  }
];

export function normalizeAvatarVariant(raw = {}, idx = 0) {
  return {
    id: String(raw?.id || `var-${Date.now()}-${idx}`),
    name: String(raw?.name || `Variante ${idx + 1}`).trim(),
    stageLabel: String(raw?.stageLabel || '').trim(),
    bodyDescription: String(raw?.bodyDescription || '').trim(),
    outfitPrompt: String(raw?.outfitPrompt || '').trim(),
    referenceImageUrl: String(raw?.referenceImageUrl || '').trim(),
    notes: String(raw?.notes || '').trim()
  };
}

export function normalizeAvatarProfile(raw = {}, idx = 0) {
  const variants = Array.isArray(raw?.variants)
    ? raw.variants.map((v, i) => normalizeAvatarVariant(v, i))
    : [];

  return {
    id: String(raw?.id || `av-${Date.now()}-${idx}`),
    name: String(raw?.name || `Avatar ${idx + 1}`).trim(),
    apparentAge: String(raw?.apparentAge || '32-38 años').trim(),
    personality: String(raw?.personality || '').trim(),
    defaultVoice: String(raw?.defaultVoice || 'Catalina - Chilean Spanish').trim(),
    defaultVoiceId: String(raw?.defaultVoiceId || '').trim(),
    identityLock: String(raw?.identityLock || '').trim(),
    realismLock: String(
      raw?.realismLock ||
        'photorealistic raw smartphone UGC aesthetic, natural skin texture with visible pores, natural lighting, zero AI plastic sheen'
    ).trim(),
    primaryImageUrl: String(raw?.primaryImageUrl || '').trim(),
    turnaroundImageUrl: String(raw?.turnaroundImageUrl || '').trim(),
    variants,
    createdAt: raw?.createdAt || new Date().toISOString(),
    updatedAt: raw?.updatedAt || new Date().toISOString()
  };
}

export function normalizeAvatarMediaAsset(raw = {}) {
  const mime = String(raw?.mimetype || '').toLowerCase();
  const inferredType =
    raw?.mediaType === 'video' || mime.startsWith('video/') || /\.(mp4|mov|webm)$/i.test(raw?.url || '')
      ? 'video'
      : 'image';
  return {
    id: String(raw?.id || `avmedia-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`),
    avatarId: String(raw?.avatarId || '').trim(),
    variantId: String(raw?.variantId || '').trim(),
    productId: String(raw?.productId || '').trim(),
    sceneType: String(raw?.sceneType || 'B-Roll Cotidiano').trim(),
    shotType: ['talking-head', 'b-roll'].includes(raw?.shotType) ? raw.shotType : 'b-roll',
    aspectRatio: ['9:16', '4:5', '1:1', '16:9'].includes(raw?.aspectRatio) ? raw.aspectRatio : '9:16',
    mediaType: inferredType,
    name: String(raw?.name || 'Media UGC').trim(),
    url: String(raw?.url || '').trim(),
    mimetype: mime || (inferredType === 'video' ? 'video/mp4' : 'image/png'),
    promptUsed: String(raw?.promptUsed || '').trim(),
    isCutoutReady: Boolean(raw?.isCutoutReady),
    reusableInBrand: raw?.reusableInBrand !== false,
    createdAt: raw?.createdAt || new Date().toISOString()
  };
}

export function normalizeSceneHybridConfig(raw = {}) {
  const validModes = SCENE_MODES.map((m) => m.id);
  const mode = validModes.includes(raw?.mode) ? raw.mode : 'motion-full';
  const splitRaw = raw?.splitConfig || {};
  const pipRaw = raw?.pipConfig || {};

  return {
    mode,
    avatarId: String(raw?.avatarId || '').trim(),
    variantId: String(raw?.variantId || '').trim(),
    mediaAssetId: String(raw?.mediaAssetId || '').trim(),
    mediaUrl: String(raw?.mediaUrl || '').trim(),
    mediaType: raw?.mediaType === 'video' ? 'video' : 'image',
    shotType: ['talking-head', 'b-roll'].includes(raw?.shotType) ? raw.shotType : 'b-roll',
    kenBurns: ['none', 'zoom-in', 'zoom-out', 'pan-up', 'subtle-float'].includes(raw?.kenBurns)
      ? raw.kenBurns
      : 'zoom-in',
    objectPosition: String(raw?.objectPosition || 'center 28%'),
    muteClipAudio: raw?.muteClipAudio !== false,
    showScrim: raw?.showScrim !== false,
    avatarBadgeText: String(raw?.avatarBadgeText || '').trim(),
    splitConfig: {
      ratio: ['50-50', '60-40', '40-60'].includes(splitRaw.ratio) ? splitRaw.ratio : '50-50',
      avatarPosition: ['top', 'bottom', 'left', 'right'].includes(splitRaw.avatarPosition)
        ? splitRaw.avatarPosition
        : 'top',
      dividerStyle: ['glow', 'clean', 'badge'].includes(splitRaw.dividerStyle) ? splitRaw.dividerStyle : 'glow',
      dividerLabel: String(splitRaw.dividerLabel || '').trim()
    },
    pipConfig: {
      position: ['bottom-right', 'bottom-left', 'top-right', 'top-left'].includes(pipRaw.position)
        ? pipRaw.position
        : 'bottom-right',
      shape: ['circle', 'rounded-card', 'vertical-pill'].includes(pipRaw.shape)
        ? pipRaw.shape
        : 'rounded-card',
      size: ['sm', 'md', 'lg'].includes(pipRaw.size) ? pipRaw.size : 'md',
      borderGlow: pipRaw.borderGlow !== false
    },
    greenScreenConfig: {
      scale: Number(raw?.greenScreenConfig?.scale) || 0.92,
      anchor: ['bottom-center', 'bottom-left', 'bottom-right'].includes(raw?.greenScreenConfig?.anchor)
        ? raw.greenScreenConfig.anchor
        : 'bottom-center',
      dropShadow: raw?.greenScreenConfig?.dropShadow !== false
    },
    surroundLayout: {
      topSlot: Boolean(raw?.surroundLayout?.topSlot ?? true),
      sideCallouts: Boolean(raw?.surroundLayout?.sideCallouts ?? true),
      bottomDock: Boolean(raw?.surroundLayout?.bottomDock ?? true)
    }
  };
}

export function createSeedAvatarsForBrand(brandName = '') {
  const isDora = /dora\s*v[eé]liz|col[aá]geno|ren[oö]va/i.test(brandName || '');
  const now = new Date().toISOString();

  if (isDora) {
    return [
      normalizeAvatarProfile({
        id: 'av-antonia',
        name: 'Antonia',
        apparentAge: '36 años',
        personality: 'Cercana, honesta, observadora y práctica; habla como una amiga informada que lee etiquetas y cuida su bienestar sin obsesiones.',
        defaultVoice: 'Catalina - Chilean Spanish',
        identityLock:
          '36-year-old Latina woman with warm olive skin, subtle natural freckles across nose bridge, dark chestnut wavy shoulder-length hair tucked behind one ear, expressive hazel-brown eyes, natural eyebrows, warm authentic smile',
        realismLock:
          'photorealistic candid iPhone UGC footage look, natural skin pores and fine laugh lines, zero airbrushed AI glow, realistic natural indoor/outdoor shadows',
        variants: [
          {
            id: 'var-antonia-etapa1',
            name: 'Etapa 1 - Punto de partida (Cocina)',
            stageLabel: 'Día 1 • Rutina Matutina',
            bodyDescription: 'Natural everyday posture, relaxed home morning look, slightly tired under-eyes before establishing daily hydration/collagen habit',
            outfitPrompt: 'wearing a soft sage-green ribbed cotton t-shirt, minimal gold hoop earrings, hair loosely tied back',
            notes: 'Ideal para Hooks de dolor cotidiano y lectura de etiquetas.'
          },
          {
            id: 'var-antonia-etapa2',
            name: 'Etapa 2 - Progreso (Exterior / Supermercado)',
            stageLabel: 'Día 30 • Hábito Activo',
            bodyDescription: 'Energetic relaxed posture, hydrated natural complexion, healthy glow',
            outfitPrompt: 'wearing a crisp cream linen overshirt over a white tank top, casual minimalist watch',
            notes: 'Ideal para B-Roll comparativo, supermercado y caminata al aire libre.'
          },
          {
            id: 'var-antonia-etapa3',
            name: 'Etapa 3 - Consolidación (Estudio / Demostración)',
            stageLabel: 'Día 60 • Consistencia',
            bodyDescription: 'Confident upright posture, radiant natural skin texture, calm authoritative presence',
            outfitPrompt: 'wearing a warm terracotta knit top with clean tailored sleeves, minimal jewelry',
            notes: 'Ideal para Avatar Centrado + Motion Graphics, Pantalla Verde y Cierre CTA.'
          }
        ],
        createdAt: now,
        updatedAt: now
      })
    ];
  }

  return [
    normalizeAvatarProfile({
      id: 'av-portavoz-principal',
      name: 'Portavoz Principal',
      apparentAge: '32 años',
      personality: 'Claro, empático y directo; explica mecanismos complejos con ejemplos cotidianos.',
      defaultVoice: 'Catalina - Chilean Spanish',
      identityLock:
        '32-year-old approachable creator with natural warm complexion, expressive eyes, well-groomed natural hair, authentic relatable features',
      realismLock:
        'photorealistic raw smartphone UGC aesthetic, natural skin texture, realistic lighting and shadows, zero plastic sheen',
      variants: [
        {
          id: 'var-casual-hogar',
          name: 'Outfit 1 - Casual Cotidiano',
          stageLabel: 'Hogar / Rutina',
          bodyDescription: 'Natural relaxed posture',
          outfitPrompt: 'wearing a comfortable neutral cotton crewneck sweater',
          notes: 'Versátil para hooks y storytelling orgánico.'
        },
        {
          id: 'var-estudio-limpio',
          name: 'Outfit 2 - Estudio / Autoridad',
          stageLabel: 'Explicador / CTA',
          bodyDescription: 'Confident composed posture',
          outfitPrompt: 'wearing a clean modern earth-tone overshirt',
          notes: 'Ideal para modo Avatar Centrado + Motion y Pantalla Verde.'
        }
      ],
      createdAt: now,
      updatedAt: now
    })
  ];
}

export function evaluateVideoAvatarReadiness(project = {}) {
  const activeVideo = project.activeVideo || project;
  const avatars = Array.isArray(project?.brandCore?.avatars) ? project.brandCore.avatars : [];
  const mediaList = Array.isArray(project?.brandCore?.avatarMedia) ? project.brandCore.avatarMedia : [];
  const scriptScenes = Array.isArray(activeVideo?.script?.scenes) ? activeVideo.script.scenes : [];
  const hasAvatar = avatars.length > 0;
  const hasScript = scriptScenes.length > 0 && scriptScenes.some((s) => String(s?.voiceover || '').trim().length > 0);
  const hasAudio = Boolean(String(activeVideo?.script?.audioUrl || '').trim());

  const missingSteps = [];
  if (!hasAvatar) missingSteps.push('Crea o selecciona al menos 1 perfil de Avatar en la Pestaña 1.');
  if (!hasScript) missingSteps.push('Redacta y aprueba el guion en la Etapa 2 (Guion & Voz).');
  if (!hasAudio) missingSteps.push('Genera o carga la locución real (locucion.mp3) en la Etapa 2 antes de producir las escenas finales.');

  return {
    hasAvatar,
    hasScript,
    hasAudio,
    readyForPrompts: hasAvatar && hasScript,
    readyForImages: hasAvatar && hasScript && hasAudio,
    readyForVideo: hasAvatar && hasScript && hasAudio && mediaList.length > 0,
    scriptSceneCount: scriptScenes.length,
    mediaCount: mediaList.length,
    missingSteps
  };
}

function getLayoutDirectiveForPrompt(sceneMode, aspectRatio) {
  const ratioLabel = aspectRatio === '9:16' ? 'vertical 9:16' : aspectRatio;
  switch (sceneMode) {
    case 'avatar-center-surround':
      return `Framing for ${ratioLabel} surround layout: position subject strictly centered in the middle band (eyes in upper-middle third) with clean uncluttered negative space above head, along both left/right edges, and in the lower third so floating motion graphics can sit around without covering the face.`;
    case 'green-screen':
      return `Framing for ${ratioLabel} chroma cutout: place subject centered waist-up with clear headroom and full arm clearance against a completely flat uniform #00FF00 chroma green screen, even studio light, zero green spill on skin or hair.`;
    case 'split-screen':
      return `Framing for ${ratioLabel} split-screen panel: compose a tight upper-body/medium shot that reads clearly inside a ${aspectRatio === '16:9' ? 'half-width horizontal' : 'half-height vertical'} frame without clipping eyes or product.`;
    case 'pip':
      return `Framing for ${ratioLabel} Picture-in-Picture inset: tight head-and-shoulders close-up centered cleanly so it remains crisp inside a small floating corner card or circle.`;
    default:
      return `Framing for ${ratioLabel} full-bleed social video: keep head, eyes, and focal product safely inside the central safe zone away from top bar, bottom 22% caption area, and right 16% social icon rail.`;
  }
}

export function buildAgnosticScenePrompt({
  avatar = null,
  variant = null,
  product = null,
  sceneText = '',
  sceneRole = 'development',
  sceneMode = 'avatar-full',
  shotType = 'b-roll',
  aspectRatio = '9:16',
  cameraStyle = '',
  action = '',
  location = '',
  lighting = '',
  realismLock = ''
} = {}) {
  const arInfo = resolveAspectRatioDimensions(aspectRatio);
  const avatarIdentity =
    avatar?.identityLock ||
    `${avatar?.name || 'Digital spokesperson'} (${avatar?.apparentAge || 'adult'}), photorealistic human creator`;
  const variantText = [variant?.bodyDescription, variant?.outfitPrompt].filter(Boolean).join(', ');
  const productText = product
    ? `holding/featuring the exact product "${product.name}" (${product.description || product.uniqueMechanism || 'clean packaging matching product reference image'})`
    : '';

  const block1Camera =
    cameraStyle ||
    (shotType === 'talking-head'
      ? `Authentic smartphone creator camera at eye level, ${arInfo.id} (${arInfo.width}x${arInfo.height}), natural 28mm depth`
      : `Candid lifestyle smartphone B-roll shot, ${arInfo.id} (${arInfo.width}x${arInfo.height}), natural handheld feel`);

  const block2Avatar = avatarIdentity;

  const shotBehavior =
    shotType === 'talking-head'
      ? 'making direct warm eye contact with the camera lens, mouth slightly open or speaking naturally (clear unobstructed face for lip-sync)'
      : 'performing natural unposed everyday action without staring rigidly into the lens (voiceover B-roll)';

  const block3Action = [
    action || (sceneText ? `visually illustrating the moment: "${sceneText.slice(0, 140)}"` : `natural ${sceneRole} moment`),
    shotBehavior,
    productText
  ]
    .filter(Boolean)
    .join(', ');

  const block4Location =
    sceneMode === 'green-screen'
      ? 'flat seamless #00FF00 chroma green studio backdrop with zero shadows'
      : location || 'sunlit modern everyday interior with authentic lived-in details in soft bokeh';

  const block5Wardrobe = variantText || 'wearing clean understated casual everyday attire';

  const block6LightingAndSafeZone = [
    lighting || 'soft directional natural window light, expressive authentic micro-expression',
    getLayoutDirectiveForPrompt(sceneMode, arInfo.id)
  ]
    .filter(Boolean)
    .join('. ');

  const block7Realism =
    realismLock ||
    avatar?.realismLock ||
    'photorealistic raw UGC camera aesthetic, natural skin texture, zero CGI artifacts, accurate hands and typography on packaging';

  const blocks = {
    cameraStyle: block1Camera,
    avatarIdentity: block2Avatar,
    action: block3Action,
    location: block4Location,
    wardrobeStage: block5Wardrobe,
    expressionLightingSafeZone: block6LightingAndSafeZone,
    realismLock: block7Realism
  };

  const fullPrompt = [
    `[CAMERA & ASPECT]: ${blocks.cameraStyle}`,
    `[AVATAR IDENTITY]: ${blocks.avatarIdentity}`,
    `[ACTION & SHOT TYPE]: ${blocks.action}`,
    `[LOCATION]: ${blocks.location}`,
    `[WARDROBE / STAGE]: ${blocks.wardrobeStage}`,
    `[LIGHTING & SAFE-ZONE FRAMING]: ${blocks.expressionLightingSafeZone}`,
    `[REALISM LOCK]: ${blocks.realismLock}`
  ].join('\n');

  const compactPrompt = [
    blocks.cameraStyle,
    blocks.avatarIdentity,
    blocks.action,
    blocks.location,
    blocks.wardrobeStage,
    blocks.expressionLightingSafeZone,
    blocks.realismLock
  ]
    .filter(Boolean)
    .join(', ');

  return {
    fullPrompt,
    compactPrompt,
    blocks,
    aspectRatio: arInfo.id,
    shotType,
    sceneMode
  };
}

function inferDefaultSceneModeForRole(productionMode, role, index) {
  if (productionMode === 'avatar-only') return 'avatar-full';
  if (productionMode === 'motion-only') return 'motion-full';
  if (role === 'hook' || index === 0) return 'avatar-full';
  if (role === 'conflict') return 'split-screen';
  if (role === 'proof') return 'avatar-center-surround';
  if (role === 'payoff') return 'pip';
  if (role === 'cta') return 'avatar-full';
  return 'split-screen';
}

function inferDefaultShotTypeForRole(role, sceneMode) {
  if (sceneMode === 'motion-full') return 'b-roll';
  if (role === 'hook' || role === 'cta' || sceneMode === 'green-screen' || sceneMode === 'avatar-center-surround') {
    return 'talking-head';
  }
  return 'b-roll';
}

export function generatePromptsForActiveScript(
  project,
  {
    avatarId = '',
    variantId = '',
    productId = '',
    aspectRatio = '',
    productionMode = ''
  } = {}
) {
  const activeVideo = project?.activeVideo || project || {};
  const avatars = project?.brandCore?.avatars || [];
  const chosenAvatar = avatars.find((a) => a.id === (avatarId || activeVideo.avatarId)) || avatars[0] || null;
  const chosenVariant =
    chosenAvatar?.variants?.find((v) => v.id === variantId) || chosenAvatar?.variants?.[0] || null;

  const products = project?.catalog?.products || [];
  const chosenProduct =
    products.find((p) => p.id === productId) ||
    (activeVideo.targetType === 'product' ? products.find((p) => p.id === activeVideo.targetId) : null) ||
    null;

  const resolvedAspectRatio = aspectRatio || activeVideo.aspectRatio || '9:16';
  const resolvedProdMode = productionMode || activeVideo.productionMode || 'hybrid';

  const scriptScenes = activeVideo?.script?.scenes || [];
  const storyboardScenes = activeVideo?.composition?.storyboardScenes || [];

  return scriptScenes.map((sc, idx) => {
    const sb = storyboardScenes[idx] || {};
    const role = sb.role || sc.role || (idx === 0 ? 'hook' : idx === scriptScenes.length - 1 ? 'cta' : 'development');
    const sceneMode =
      sb.hybridConfig?.mode || inferDefaultSceneModeForRole(resolvedProdMode, role, idx);
    const shotType =
      sb.hybridConfig?.shotType || inferDefaultShotTypeForRole(role, sceneMode);

    const built = buildAgnosticScenePrompt({
      avatar: chosenAvatar,
      variant: chosenVariant,
      product: chosenProduct,
      sceneText: sc.voiceover || sb.text || '',
      sceneRole: role,
      sceneMode,
      shotType,
      aspectRatio: resolvedAspectRatio,
      action: sc.visual ? `acting out scene cue (${sc.visual})` : ''
    });

    return {
      sceneId: sc.id || sb.id || `scene-${idx + 1}`,
      sceneIndex: idx,
      sceneName: sc.name || sb.label || `Escena ${idx + 1}`,
      role,
      durationSeconds: Number(sc.durationSeconds || sb.duration || 4),
      voiceover: sc.voiceover || sb.text || '',
      visualCue: sc.visual || sb.notes || '',
      sceneMode,
      shotType,
      aspectRatio: resolvedAspectRatio,
      avatarId: chosenAvatar?.id || '',
      variantId: chosenVariant?.id || '',
      productId: chosenProduct?.id || '',
      fullPrompt: built.fullPrompt,
      compactPrompt: built.compactPrompt,
      blocks: built.blocks
    };
  });
}

function resolveProjectLocalDiskPath(projectId, mediaUrl = '') {
  if (!mediaUrl || !mediaUrl.startsWith('/media/')) return null;
  const rel = decodeURIComponent(mediaUrl.split('?')[0].replace(/^\/media\/[^/]+\//, ''));
  const projectsCandidate = path.join(WORKSPACE_ROOT, 'projects', projectId, rel);
  if (fs.existsSync(projectsCandidate)) return projectsCandidate;
  const rootCandidate = path.join(WORKSPACE_ROOT, projectId, rel);
  if (fs.existsSync(rootCandidate)) return rootCandidate;
  return null;
}

function getMimeTypeForFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.jpg' || ext === '.jpeg') return 'image/jpeg';
  if (ext === '.webp') return 'image/webp';
  return 'image/png';
}

/**
 * Provider-agnostic Nano Banana Pro / Nano Banana 2.1 adapter.
 * Returns { success: false, needsApiKey: true } cleanly if no API key is configured.
 */
export async function generateImageWithNanoBanana({
  prompt = '',
  referenceMediaUrls = [],
  aspectRatio = '9:16',
  modelId = 'nano-banana-pro',
  projectId = '',
  avatarId = 'general',
  variantId = '',
  sceneType = 'Hook',
  shotType = 'b-roll',
  label = 'Avatar Image'
} = {}) {
  const apiKey = (
    process.env.NANO_BANANA_API_KEY ||
    process.env.IMAGE_GEN_API_KEY ||
    process.env.GEMINI_API_KEY ||
    ''
  ).trim();

  if (!apiKey) {
    return {
      success: false,
      needsApiKey: true,
      message:
        'Aún no hay una API Key configurada para Nano Banana Pro. Configúrala en Configuración → Llaves API & Diagnóstico cuando estés listo, o copia el prompt para generarlo externamente.'
    };
  }

  if (!String(prompt || '').trim()) {
    return {
      success: false,
      error: 'El prompt de imagen está vacío.'
    };
  }

  const endpointModel =
    modelId === 'nano-banana-2.1' || modelId === 'gemini-nano-banana-2.1'
      ? 'gemini-nano-banana-2.1'
      : 'gemini-3-pro-image';

  const parts = [];
  for (const url of (referenceMediaUrls || []).slice(0, 14)) {
    const diskPath = resolveProjectLocalDiskPath(projectId, url);
    if (diskPath && fs.existsSync(diskPath)) {
      const b64 = fs.readFileSync(diskPath).toString('base64');
      parts.push({
        inlineData: {
          mimeType: getMimeTypeForFile(diskPath),
          data: b64
        }
      });
    }
  }
  parts.push({ text: prompt });

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${endpointModel}:generateContent?key=${apiKey}`;

  const callApi = async (includeImageConfig = true) => {
    const generationConfig = {
      responseModalities: ['TEXT', 'IMAGE'],
      ...(includeImageConfig ? { imageConfig: { aspectRatio } } : {})
    };
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts }],
        generationConfig
      }),
      signal: AbortSignal.timeout(45000)
    });
    if (!res.ok) {
      const errText = await res.text();
      return { ok: false, status: res.status, errText };
    }
    const json = await res.json();
    return { ok: true, json };
  };

  try {
    let result = await callApi(true);
    if (!result.ok && result.status === 400) {
      result = await callApi(false);
    }
    if (!result.ok) {
      return {
        success: false,
        error: `Error del proveedor de imagen (${result.status}): ${String(result.errText || '').slice(0, 220)}`
      };
    }

    const resParts = result.json?.candidates?.[0]?.content?.parts || [];
    const imgPart = resParts.find((p) => p.inlineData?.data || p.inline_data?.data);
    const inlineObj = imgPart?.inlineData || imgPart?.inline_data;

    if (!inlineObj?.data) {
      return {
        success: false,
        error: 'El modelo respondió sin bytes de imagen. Revisa los parámetros o intenta con otra descripción.'
      };
    }

    const mime = inlineObj.mimeType || inlineObj.mime_type || 'image/png';
    const ext = mime.includes('jpeg') ? 'jpg' : mime.includes('webp') ? 'webp' : 'png';
    const safeAvatarId = String(avatarId || 'general').replace(/[<>:"/\\|?*]+/g, '-');
    const outDir = path.resolve(WORKSPACE_ROOT, 'projects', projectId, 'assets', 'avatars', safeAvatarId);
    fs.mkdirSync(outDir, { recursive: true });

    const fileName = `nanobanana-${Date.now()}.${ext}`;
    const outPath = path.join(outDir, fileName);
    fs.writeFileSync(outPath, Buffer.from(inlineObj.data, 'base64'));

    const relUrl = `/media/${encodeURIComponent(projectId)}/assets/avatars/${encodeURIComponent(safeAvatarId)}/${encodeURIComponent(fileName)}`;
    const asset = normalizeAvatarMediaAsset({
      avatarId,
      variantId,
      sceneType,
      shotType,
      aspectRatio,
      mediaType: 'image',
      name: `${label} (${endpointModel})`,
      url: relUrl,
      mimetype: mime,
      promptUsed: prompt
    });

    return {
      success: true,
      asset,
      modelUsed: endpointModel
    };
  } catch (err) {
    return {
      success: false,
      error: `Error generando imagen: ${err.message}`
    };
  }
}

export function getVideoProviderStatus(studioSettings = {}) {
  return {
    provider: studioSettings?.videoGenProvider || 'manual-upload',
    configured: Boolean(process.env.VIDEO_GEN_API_KEY),
    supportedProviders: [
      { id: 'manual-upload', name: 'Subida Manual de Clips (.mp4 / .mov)', ready: true },
      { id: 'gemini-omni-1.2-flash', name: 'Gemini Omni 1.2 Flash (Image-to-Video)', ready: Boolean(process.env.VIDEO_GEN_API_KEY || process.env.GEMINI_API_KEY) },
      { id: 'veo', name: 'Google Veo / Flow', ready: Boolean(process.env.VIDEO_GEN_API_KEY) },
      { id: 'kling', name: 'Kling AI', ready: Boolean(process.env.VIDEO_GEN_API_KEY) },
      { id: 'runway', name: 'Runway Gen', ready: Boolean(process.env.VIDEO_GEN_API_KEY) },
      { id: 'heygen-lipsync', name: 'Lip-Sync / Talking Avatar API', ready: Boolean(process.env.VIDEO_GEN_API_KEY) }
    ]
  };
}
