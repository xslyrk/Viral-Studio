import fs from 'fs';
import path from 'path';
import { WORKSPACE_ROOT } from '../utils/env.js';
import { optimizeTemplateStyle, getBlueprintForSlug } from './styleBlueprintService.js';
import { recommendSfxForElement, recommendSfxForScene, isLegacyOrGenericSfx } from './sfxService.js';
import { resolveAspectRatioDimensions, normalizeSceneHybridConfig } from './avatarService.js';

const PROMPTS_DIR = path.resolve(WORKSPACE_ROOT, 'Referencias/Prompts');
const ELEMENTS_JSON_PATH = path.resolve(PROMPTS_DIR, 'remotion_elements.json');
const SCENE_TEMPLATES_JSON_PATH = path.resolve(PROMPTS_DIR, 'remotion_scene_templates.json');
const SCENES_JSX_DIR = path.resolve(PROMPTS_DIR, 'remotion_scenes');

export const ELEMENT_TEMPLATES = [
  // Pack 1 — Subtítulos y Texto Cinético
  {
    id: 'el-tiktok-captions',
    name: 'Subtítulos Palabra por Palabra',
    pack: 'Subtítulos y Texto Cinético',
    description: 'Subtítulos estilo TikTok/Reels sincronizados al progreso de la escena con caja de resalte dinámica.',
    defaultSfx: '',
    defaultProps: {
      position: 'top', // 'top' | 'center' | 'bottom'
      fontSize: 54,
      highlightColor: '#FF6B2C',
      textColor: '#FFFFFF',
      highlightWords: ''
    },
    propSchema: [
      { key: 'position', label: 'Posición', type: 'select', options: ['top', 'center', 'bottom'] },
      { key: 'fontSize', label: 'Tamaño fuente (px)', type: 'number', min: 28, max: 86 },
      { key: 'highlightColor', label: 'Color de resalte', type: 'color' },
      { key: 'highlightWords', label: 'Palabras destacadas (coma)', type: 'text' }
    ]
  },
  {
    id: 'el-highlight-headline',
    name: 'Titular con Caja de Resalte',
    pack: 'Subtítulos y Texto Cinético',
    description: 'Titular display de alto impacto con palabra clave subrayada o resaltada en bloque de color.',
    defaultSfx: 'uisfx/cinematic/open.mp3',
    defaultProps: {
      headline: 'El detalle que cambia todo',
      highlightWord: 'cambia todo',
      fontSize: 72,
      accentColor: '#FBBF24'
    },
    propSchema: [
      { key: 'headline', label: 'Titular', type: 'textarea' },
      { key: 'highlightWord', label: 'Palabra a resaltar', type: 'text' },
      { key: 'fontSize', label: 'Tamaño (px)', type: 'number', min: 36, max: 110 },
      { key: 'accentColor', label: 'Color resalte', type: 'color' }
    ]
  },
  {
    id: 'el-spring-pop-text',
    name: 'Texto Spring Pop',
    pack: 'Subtítulos y Texto Cinético',
    description: 'Bloque central con kicker superior, texto protagonista con resorte y bajada explicativa.',
    defaultSfx: 'uisfx/studio/focus.mp3',
    defaultProps: {
      kicker: 'MECANISMO REAL',
      title: 'Actúa desde adentro',
      subtitle: 'Absorción directa sin capas superficiales.'
    },
    propSchema: [
      { key: 'kicker', label: 'Etiqueta superior', type: 'text' },
      { key: 'title', label: 'Texto principal', type: 'text' },
      { key: 'subtitle', label: 'Subtítulo', type: 'textarea' }
    ]
  },
  {
    id: 'el-top-badge',
    name: 'Badge / Píldora Superior',
    pack: 'Subtítulos y Texto Cinético',
    description: 'Píldora flotante en la zona segura superior con punto indicador de estado o tema.',
    defaultSfx: '',
    defaultProps: {
      label: 'DATO CLAVE',
      accentColor: '#38BDF8'
    },
    propSchema: [
      { key: 'label', label: 'Texto de píldora', type: 'text' },
      { key: 'accentColor', label: 'Color indicador', type: 'color' }
    ]
  },

  // Pack 2 — Producto y Comparación
  {
    id: 'el-product-showcase',
    name: 'Foto Flotante de Producto',
    pack: 'Producto y Comparación',
    description: 'Muestra la foto real del producto/servicio heredada de su ficha con flotación suave, glow y etiqueta.',
    defaultSfx: 'uisfx/glass/reward.mp3',
    defaultProps: {
      imageUrl: '',
      productTitle: 'Colágeno RENÖVA+',
      badge: 'FÓRMULA PURA',
      caption: 'Uso cotidiano simple'
    },
    propSchema: [
      { key: 'imageUrl', label: 'URL Imagen (heredable)', type: 'image' },
      { key: 'productTitle', label: 'Nombre visible', type: 'text' },
      { key: 'badge', label: 'Etiqueta', type: 'text' },
      { key: 'caption', label: 'Pie descriptivo', type: 'text' }
    ]
  },
  {
    id: 'el-split-comparison',
    name: 'Split-Screen (Incorrecto vs. Correcto)',
    pack: 'Producto y Comparación',
    description: 'División en dos tarjetas contrastantes para mostrar el error común frente al método correcto.',
    defaultSfx: 'uisfx/studio/swipe.mp3',
    defaultProps: {
      leftLabel: '✗ LO COMÚN',
      leftText: 'Soluciones superficiales que no se absorben',
      rightLabel: '✓ MÉTODO REAL',
      rightText: 'Señal activa desde adentro cada día'
    },
    propSchema: [
      { key: 'leftLabel', label: 'Etiqueta Error', type: 'text' },
      { key: 'leftText', label: 'Texto Error', type: 'textarea' },
      { key: 'rightLabel', label: 'Etiqueta Acierto', type: 'text' },
      { key: 'rightText', label: 'Texto Acierto', type: 'textarea' }
    ]
  },
  {
    id: 'el-benefits-checklist',
    name: 'Checklist Animada de Beneficios',
    pack: 'Producto y Comparación',
    description: 'Lista secuencial con aparición escalonada (stagger) y checkmarks animados.',
    defaultSfx: 'uisfx/soft/check.mp3',
    defaultProps: {
      title: 'Beneficios en tu rutina',
      itemsText: 'Firmeza e hidratación de la piel\nCuidado de cabello y uñas\nSoporte articular diario'
    },
    propSchema: [
      { key: 'title', label: 'Título de lista', type: 'text' },
      { key: 'itemsText', label: 'Ítems (uno por línea)', type: 'textarea' }
    ]
  },

  // Pack 3 — Datos y Autoridad
  {
    id: 'el-data-grid',
    name: 'Grilla Celular de Datos (Grid 1%)',
    pack: 'Datos y Autoridad',
    description: 'Matriz de celdas iluminadas progresivamente para visualizar porcentajes, años o pérdidas.',
    defaultSfx: 'uisfx/mechanical/progress-step.mp3',
    defaultProps: {
      rows: 5,
      cols: 10,
      litCount: 32,
      caption: 'Reserva activa por año',
      litColor: '#FBBF24',
      alertColor: '#FF5A4E'
    },
    propSchema: [
      { key: 'rows', label: 'Filas', type: 'number', min: 2, max: 10 },
      { key: 'cols', label: 'Columnas', type: 'number', min: 4, max: 12 },
      { key: 'litCount', label: 'Celdas activas', type: 'number', min: 1, max: 100 },
      { key: 'caption', label: 'Leyenda inferior', type: 'text' },
      { key: 'litColor', label: 'Color activo', type: 'color' }
    ]
  },
  {
    id: 'el-animated-bars',
    name: 'Gráfico de Barras Animado',
    pack: 'Datos y Autoridad',
    description: 'Barras comparativas horizontales con crecimiento interpolado suave.',
    defaultSfx: '',
    defaultProps: {
      title: 'Comparativa de Absorción',
      bar1Label: 'Método tradicional',
      bar1Value: 22,
      bar2Label: 'Protocolo optimizado',
      bar2Value: 88
    },
    propSchema: [
      { key: 'title', label: 'Título gráfica', type: 'text' },
      { key: 'bar1Label', label: 'Barra 1', type: 'text' },
      { key: 'bar1Value', label: 'Valor 1 (%)', type: 'number', min: 5, max: 100 },
      { key: 'bar2Label', label: 'Barra 2', type: 'text' },
      { key: 'bar2Value', label: 'Valor 2 (%)', type: 'number', min: 5, max: 100 }
    ]
  },
  {
    id: 'el-stat-counter',
    name: 'Contador Numérico Tabular',
    pack: 'Datos y Autoridad',
    description: 'Cifra grande animada con números tabulares que cuenta desde 0 hasta el valor objetivo.',
    defaultSfx: 'uisfx/studio/checkpoint.mp3',
    defaultProps: {
      prefix: '',
      targetValue: 80,
      suffix: '%',
      label: 'Diferencia clave en tu rutina'
    },
    propSchema: [
      { key: 'prefix', label: 'Prefijo (ej. +, $)', type: 'text' },
      { key: 'targetValue', label: 'Valor final', type: 'number', min: 1, max: 999999 },
      { key: 'suffix', label: 'Sufijo (ej. %, x, días)', type: 'text' },
      { key: 'label', label: 'Descripción', type: 'text' }
    ]
  },

  // Pack 4 — Interacción y Conversión
  {
    id: 'el-question-box',
    name: 'Cajita de Pregunta / Comentario',
    pack: 'Interacción y Conversión',
    description: 'Sticker social estilo Instagram/TikTok ideal para ganchos de interacción y respuestas.',
    defaultSfx: 'uisfx/soft/mention.mp3',
    defaultProps: {
      headerText: 'Duda frecuente de la comunidad',
      questionText: '¿En qué momento del día conviene tomarlo?'
    },
    propSchema: [
      { key: 'headerText', label: 'Cabecera sticker', type: 'text' },
      { key: 'questionText', label: 'Pregunta', type: 'textarea' }
    ]
  },
  {
    id: 'el-cta-store-card',
    name: 'Tarjeta CTA con Botón y Cursor',
    pack: 'Interacción y Conversión',
    description: 'Tarjeta de cierre Meta Ads friendly con botón de acción y cursor vectorial haciendo clic.',
    defaultSfx: 'uisfx/glass/purchase.mp3',
    defaultProps: {
      brandLabel: 'DORA VÉLIZ • TIENDA OFICIAL',
      productTitle: 'Colágeno RENÖVA+',
      buttonText: 'Ver en tienda online',
      accentColor: '#FBBF24'
    },
    propSchema: [
      { key: 'brandLabel', label: 'Subtítulo marca', type: 'text' },
      { key: 'productTitle', label: 'Título oferta/producto', type: 'text' },
      { key: 'buttonText', label: 'Texto botón', type: 'text' },
      { key: 'accentColor', label: 'Color botón', type: 'color' }
    ]
  },
  {
    id: 'el-segmented-progress',
    name: 'Barra de Progreso Segmentada',
    pack: 'Interacción y Conversión',
    description: 'Indicador superior tipo Stories/Reels dividido por escenas para retener hasta el final.',
    defaultSfx: '',
    defaultProps: {
      accentColor: '#FBBF24',
      height: 8
    },
    propSchema: [
      { key: 'accentColor', label: 'Color progreso', type: 'color' },
      { key: 'height', label: 'Grosor (px)', type: 'number', min: 4, max: 16 }
    ]
  },

  // Pack 5 — VFX & Coreografía Editorial (Open Design)
  {
    id: 'el-vfx-text-cursor',
    name: 'VFX Text Cursor (Revelado Cinematográfico)',
    pack: 'Subtítulos y Texto Cinético',
    description: 'Escritura carácter por carácter con cursor luminoso, aberración cromática binaria al aparecer y haces de luz direccionales.',
    defaultSfx: 'uisfx/mechanical/typing.mp3',
    defaultProps: {
      frameLabel: 'FRAME 01 · APERTURA',
      quote: 'No necesitas más cremas si la señal empieza adentro.',
      subtitle: 'Mecanismo de absorción real',
      accentColor: '#FF3B6F',
      chromaticColor: '#00D4FF',
      speedCharsPerSec: 18
    },
    propSchema: [
      { key: 'frameLabel', label: 'Etiqueta superior', type: 'text' },
      { key: 'quote', label: 'Frase protagonista', type: 'textarea' },
      { key: 'subtitle', label: 'Subtítulo inferior', type: 'text' },
      { key: 'accentColor', label: 'Color cursor / rastro', type: 'color' },
      { key: 'chromaticColor', label: 'Color aberración 2ª', type: 'color' },
      { key: 'speedCharsPerSec', label: 'Velocidad (chars/seg)', type: 'number', min: 6, max: 35 }
    ]
  },
  {
    id: 'el-clip-reveal-mask',
    name: 'Revelado con Máscara Clip-Path',
    pack: 'Producto y Comparación',
    description: 'Cortina de revelado acelerada por hardware (clip-path inset) con blur-before-move y foto o titular.',
    defaultSfx: 'uisfx/organic/expand.mp3',
    defaultProps: {
      direction: 'bottom',
      kicker: 'REVELACIÓN CLAVE',
      headline: 'Biopéptidos que sí cruzan la barrera',
      imageUrl: '',
      accentColor: '#38BDF8'
    },
    propSchema: [
      { key: 'direction', label: 'Dirección cortina', type: 'select', options: ['bottom', 'left', 'center'] },
      { key: 'kicker', label: 'Etiqueta superior', type: 'text' },
      { key: 'headline', label: 'Titular revelado', type: 'textarea' },
      { key: 'imageUrl', label: 'Foto opcional', type: 'image' },
      { key: 'accentColor', label: 'Color acento', type: 'color' }
    ]
  },
  {
    id: 'el-editorial-rule-callout',
    name: 'Tarjeta Editorial con Línea Animada',
    pack: 'Datos y Autoridad',
    description: 'Tarjeta limpia con trazo progresivo horizontal, número de capítulo tabular y lectura estable (reading hold).',
    defaultSfx: 'uisfx/organic/open.mp3',
    defaultProps: {
      chapterNumber: '01',
      kicker: 'EVIDENCIA CLÍNICA',
      headline: 'La constancia supera al exceso',
      body: 'Una dosis diaria sostenida activa tus propias células de colágeno sin picos vacíos.',
      accentColor: '#9B5B32'
    },
    propSchema: [
      { key: 'chapterNumber', label: 'Número capítulo', type: 'text' },
      { key: 'kicker', label: 'Etiqueta técnica', type: 'text' },
      { key: 'headline', label: 'Titular', type: 'text' },
      { key: 'body', label: 'Párrafo de lectura', type: 'textarea' },
      { key: 'accentColor', label: 'Color línea/acento', type: 'color' }
    ]
  },

  // Pack 6 — Bloques Universales de Reels & Social Proof
  {
    id: 'el-notification-pill',
    name: 'Notificación Flotante Estilo iOS',
    pack: 'Interacción y Conversión',
    description: 'Banner tipo notificación en vivo de móvil ideal para hooks de alerta, recordatorios o resultados.',
    defaultSfx: 'uisfx/minimal/notification.mp3',
    defaultProps: {
      appLabel: 'RECORDATORIO',
      timeLabel: 'ahora',
      title: 'Tu rutina diaria lista',
      message: '1 dosis al día marca la diferencia a las 4 semanas.',
      accentColor: '#38BDF8'
    },
    propSchema: [
      { key: 'appLabel', label: 'Nombre app / etiqueta', type: 'text' },
      { key: 'timeLabel', label: 'Marca temporal', type: 'text' },
      { key: 'title', label: 'Título alerta', type: 'text' },
      { key: 'message', label: 'Mensaje', type: 'textarea' },
      { key: 'accentColor', label: 'Color acento', type: 'color' }
    ]
  },
  {
    id: 'el-social-proof-card',
    name: 'Tarjeta de Reseña / Prueba Social',
    pack: 'Producto y Comparación',
    description: 'Bloque de testimonio con estrellas animadas secuencialmente y sello de verificación.',
    defaultSfx: 'uisfx/minimal/notification.mp3',
    defaultProps: {
      stars: 5,
      authorName: 'Camila R.',
      verifiedLabel: 'Compra verificada',
      quote: 'Noté mi piel mucho más hidratada y firme desde el primer mes.',
      accentColor: '#FBBF24'
    },
    propSchema: [
      { key: 'stars', label: 'Estrellas (1-5)', type: 'number', min: 1, max: 5 },
      { key: 'authorName', label: 'Autor', type: 'text' },
      { key: 'verifiedLabel', label: 'Etiqueta verificación', type: 'text' },
      { key: 'quote', label: 'Cita / Testimonio', type: 'textarea' },
      { key: 'accentColor', label: 'Color estrellas', type: 'color' }
    ]
  },
  {
    id: 'el-radial-meter',
    name: 'Medidor Radial de Porcentaje',
    pack: 'Datos y Autoridad',
    description: 'Arco circular SVG animado desde 0 hasta el porcentaje objetivo con cifra central tabular.',
    defaultSfx: 'uisfx/minimal/complete.mp3',
    defaultProps: {
      percent: 87,
      label: 'Tasa de absorción',
      sublabel: 'Comparado frente a fórmulas estándar',
      accentColor: '#10B981'
    },
    propSchema: [
      { key: 'percent', label: 'Porcentaje (0-100)', type: 'number', min: 1, max: 100 },
      { key: 'label', label: 'Título indicador', type: 'text' },
      { key: 'sublabel', label: 'Subtítulo', type: 'text' },
      { key: 'accentColor', label: 'Color anillo', type: 'color' }
    ]
  },

  // Pack 7 — Elementos capturados de ror-fly-880547 (Editorial Ink & Step Formula)
  {
    id: 'el-rorfly-ink-title',
    name: 'Título Editorial con Contorno de Tinta',
    pack: 'Editorial Ink (ror-fly-880547)',
    description: 'Titular display grueso redondeado con contorno de tinta #1E1E1E, sombra dura desplazada y subtítulo separado por puntos medios (·).',
    sourceSceneSlug: 'ror-fly-880547',
    palette: ['#FAF6F0', '#FFFFFF', '#1E1E1E', '#D6453A', '#8C857B'],
    defaultSfx: 'uisfx/organic/start.mp3',
    defaultProps: {
      title: 'FÓRMULA PURA',
      subtitle: 'desde adentro · constante · medible',
      fontSize: 88,
      accentColor: '#D6453A',
      inkColor: '#1E1E1E'
    },
    propSchema: [
      { key: 'title', label: 'Título principal', type: 'text' },
      { key: 'subtitle', label: 'Subtítulo (separado por ·)', type: 'text' },
      { key: 'fontSize', label: 'Tamaño (px)', type: 'number', min: 44, max: 120 },
      { key: 'accentColor', label: 'Color relleno', type: 'color' },
      { key: 'inkColor', label: 'Color contorno tinta', type: 'color' }
    ]
  },
  {
    id: 'el-rorfly-step-card',
    name: 'Tarjeta Ilustrada de Paso + Barra Medida',
    pack: 'Editorial Ink (ror-fly-880547)',
    description: 'Tarjeta con borde tinta negro y sombra sólida desplazada, cifra con contorno y barra de progreso encapsulada.',
    sourceSceneSlug: 'ror-fly-880547',
    palette: ['#FAF6F0', '#FFFFFF', '#1E1E1E', '#D6453A', '#8C857B'],
    defaultSfx: 'uisfx/organic/progress-step.mp3',
    defaultProps: {
      stepLabel: 'STEP 2 OF 6',
      measureHeadline: '10 G',
      concept: 'BIOPÉPTIDOS',
      detail: 'Absorción diaria · 1 medida',
      targetAmount: 1.0,
      unit: 'dosis',
      accentColor: '#D6453A'
    },
    propSchema: [
      { key: 'stepLabel', label: 'Cabecera paso', type: 'text' },
      { key: 'measureHeadline', label: 'Cifra protagonista', type: 'text' },
      { key: 'concept', label: 'Concepto bold', type: 'text' },
      { key: 'detail', label: 'Detalle inferior', type: 'text' },
      { key: 'targetAmount', label: 'Valor máximo barra', type: 'number', min: 1, max: 500 },
      { key: 'unit', label: 'Unidad', type: 'text' },
      { key: 'accentColor', label: 'Color acento', type: 'color' }
    ]
  },
  {
    id: 'el-rorfly-timeline-stepper',
    name: 'Línea de Tiempo con Nodos y Checkmarks',
    pack: 'Editorial Ink (ror-fly-880547)',
    description: 'Secuencia horizontal de pasos numerados conectados que se rellenan con checkmarks animados progresivamente.',
    sourceSceneSlug: 'ror-fly-880547',
    palette: ['#FAF6F0', '#FFFFFF', '#1E1E1E', '#D6453A', '#8C857B'],
    defaultSfx: 'uisfx/organic/checkpoint.mp3',
    defaultProps: {
      stepsText: 'PREPARAR,MEDIR,MEZCLAR,ACTIVAR,CONSTANCIA',
      accentColor: '#D6453A'
    },
    propSchema: [
      { key: 'stepsText', label: 'Pasos (separados por coma)', type: 'text' },
      { key: 'accentColor', label: 'Color progreso', type: 'color' }
    ]
  },
  {
    id: 'el-rorfly-liquid-vessel',
    name: 'Contenedor Ilustrado con Llenado Progresivo',
    pack: 'Editorial Ink (ror-fly-880547)',
    description: 'Recipiente vectorial bocetado con flujo vertido, onda líquida sinusoidal y cota técnica lateral de nivel.',
    sourceSceneSlug: 'ror-fly-880547',
    palette: ['#FAF6F0', '#FFFFFF', '#1E1E1E', '#D6453A', '#8C857B'],
    defaultSfx: 'uisfx/organic/drop.mp3',
    defaultProps: {
      kicker: 'PROCESO EN CAPAS',
      label: 'Absorción progresiva',
      caption: 'Cada paso suma sobre el anterior sin cortes bruscos.',
      fillPercent: 68,
      levelMark: '1 dose',
      accentColor: '#D6453A',
      baseLiquidColor: '#CFE6EE'
    },
    propSchema: [
      { key: 'kicker', label: 'Etiqueta superior', type: 'text' },
      { key: 'label', label: 'Título lateral', type: 'text' },
      { key: 'caption', label: 'Descripción', type: 'textarea' },
      { key: 'fillPercent', label: 'Nivel llenado (%)', type: 'number', min: 15, max: 90 },
      { key: 'levelMark', label: 'Cota lateral', type: 'text' },
      { key: 'accentColor', label: 'Color líquido activo', type: 'color' },
      { key: 'baseLiquidColor', label: 'Color líquido base', type: 'color' }
    ]
  },
  {
    id: 'el-rorfly-pouring-bottle-vessel',
    name: 'Botella Vertiendo en Recipiente (Emisor + Vaso)',
    pack: 'Editorial Ink (ror-fly-880547)',
    description: 'Botella emisora (intercambiable por la foto de tu producto) que se inclina -55°, vacía su nivel interno y vierte un chorro curvo mientras llena el recipiente medido.',
    sourceSceneSlug: 'ror-fly-880547',
    palette: ['#FAF6F0', '#FFFFFF', '#1E1E1E', '#D6453A', '#8C857B'],
    defaultSfx: 'uisfx/organic/connect.mp3',
    defaultProps: {
      bottleImageUrl: '',
      bottleLabel: 'COLÁGENO',
      bottleSublabel: '30 ml',
      kicker: 'DOSIS EXACTA',
      label: 'Absorción paso a paso',
      caption: 'La botella se inclina, se vacía y llena el recipiente medido.',
      unitLabel: '30 ml',
      startBottleLevel: 90,
      endBottleLevel: 25,
      startVesselLevel: 18,
      endVesselLevel: 78,
      liquidColor: '#D6453A',
      baseLiquidColor: '#CFE6EE',
      showIceCubes: 'si'
    },
    propSchema: [
      { key: 'bottleImageUrl', label: 'Foto producto / botella (reemplaza boceto)', type: 'image' },
      { key: 'bottleLabel', label: 'Etiqueta botella boceto', type: 'text' },
      { key: 'bottleSublabel', label: 'Sub-etiqueta botella', type: 'text' },
      { key: 'kicker', label: 'Etiqueta superior derecha', type: 'text' },
      { key: 'label', label: 'Título lateral', type: 'text' },
      { key: 'caption', label: 'Descripción', type: 'textarea' },
      { key: 'unitLabel', label: 'Cota de medida en vaso', type: 'text' },
      { key: 'startBottleLevel', label: 'Nivel inicial botella (%)', type: 'number', min: 30, max: 100 },
      { key: 'endBottleLevel', label: 'Nivel final botella (%)', type: 'number', min: 5, max: 70 },
      { key: 'startVesselLevel', label: 'Nivel inicial vaso (%)', type: 'number', min: 5, max: 60 },
      { key: 'endVesselLevel', label: 'Nivel final vaso (%)', type: 'number', min: 30, max: 92 },
      { key: 'liquidColor', label: 'Color chorro / líquido activo', type: 'color' },
      { key: 'baseLiquidColor', label: 'Color cristal / líquido base', type: 'color' },
      { key: 'showIceCubes', label: 'Cubos internos en vaso', type: 'select', options: ['si', 'no'] }
    ]
  },

  // Pack 8 — Módulos Rescatados de Opus-Videos (Paso 2)
  {
    id: 'el-myth-vs-truth-cards',
    name: 'Comparativa Mito vs Forma Correcta',
    pack: 'Datos y Autoridad',
    description: 'Dos bloques editoriales conectados verticalmente: error común subrayado en rojo vs práctica correcta destacada en verde.',
    sourceSceneSlug: 'henkvaness-975279',
    defaultSfx: 'uisfx/studio/warning.mp3',
    defaultProps: {
      chapterKicker: 'MITO VS EVIDENCIA',
      wrongLabel: 'LO QUE SE HACE MAL',
      wrongText: 'Tomar suplementos al azar sin verificar su absorción diaria.',
      wrongHighlight: 'sin verificar su absorción',
      wrongOutcome: 'Terminas perdiendo dinero sin ver cambios reales.',
      rightLabel: 'HAZ ESTO EN SU LUGAR',
      rightText: 'Prioriza péptidos bioactivos combinados con vitamina C diaria.',
      rightOutcome: 'De esta forma tus células aprovechan la dosis completa.',
      wrongColor: '#DC2626',
      rightColor: '#16A34A'
    },
    propSchema: [
      { key: 'chapterKicker', label: 'Etiqueta superior', type: 'text' },
      { key: 'wrongLabel', label: 'Título bloque error', type: 'text' },
      { key: 'wrongText', label: 'Texto del error', type: 'textarea' },
      { key: 'wrongHighlight', label: 'Frase subrayada en rojo', type: 'text' },
      { key: 'wrongOutcome', label: 'Consecuencia del error', type: 'text' },
      { key: 'rightLabel', label: 'Título bloque acierto', type: 'text' },
      { key: 'rightText', label: 'Texto forma correcta', type: 'textarea' },
      { key: 'rightOutcome', label: 'Resultado / Ganancia visible', type: 'text' },
      { key: 'wrongColor', label: 'Color marcador error', type: 'color' },
      { key: 'rightColor', label: 'Color marcador acierto', type: 'color' }
    ]
  },
  {
    id: 'el-phone-fan-carousel',
    name: 'Abanico 9:16 con Cifra y 3 Tarjetas',
    pack: 'Interacción y Conversión',
    description: 'Cifra animada protagonista arriba + abanico de 3 tarjetas verticales con píldoras flotantes encima y fotos intercambiables.',
    sourceSceneSlug: 'redpersongpt-284430',
    defaultSfx: 'uisfx/minimal/swipe.mp3',
    defaultProps: {
      heroNumber: 63,
      heroLabel: 'casos y escenarios comprobados',
      headline: 'Tu fórmula en cada escena.',
      card1Tag: 'Antes',
      card1Title: 'Desgaste invisible',
      card1Image: '',
      card2Tag: 'Mecanismo',
      card2Title: 'Absorción celular',
      card2Image: '',
      card3Tag: 'Resultado',
      card3Title: 'Firmeza visible',
      card3Image: '',
      accentColor: '#B95043'
    },
    propSchema: [
      { key: 'heroNumber', label: 'Cifra animada superior', type: 'number', min: 1, max: 9999 },
      { key: 'headline', label: 'Titular principal', type: 'text' },
      { key: 'heroLabel', label: 'Subtítulo descriptivo', type: 'text' },
      { key: 'card1Tag', label: 'Píldora tarjeta 1', type: 'text' },
      { key: 'card1Title', label: 'Título tarjeta 1', type: 'text' },
      { key: 'card1Image', label: 'Foto tarjeta 1', type: 'image' },
      { key: 'card2Tag', label: 'Píldora tarjeta 2 (central)', type: 'text' },
      { key: 'card2Title', label: 'Título tarjeta 2 (central)', type: 'text' },
      { key: 'card2Image', label: 'Foto tarjeta 2', type: 'image' },
      { key: 'card3Tag', label: 'Píldora tarjeta 3', type: 'text' },
      { key: 'card3Title', label: 'Título tarjeta 3', type: 'text' },
      { key: 'card3Image', label: 'Foto tarjeta 3', type: 'image' },
      { key: 'accentColor', label: 'Color acento', type: 'color' }
    ]
  },
  {
    id: 'el-carousel-3d',
    name: 'Carrusel Curvo 3D con Reflejo',
    pack: 'Producto y Comparación',
    description: '5 tarjetas verticales orbitando en arco 3D con perspectiva real, reflejo inferior en piso y titular contador superior.',
    sourceSceneSlug: 'twoclipping-000267',
    defaultSfx: 'uisfx/glass/forward.mp3',
    defaultProps: {
      counterLabel: 'VALIDANDO 5 / 5',
      headline: 'Evidencia real en cada toma',
      item1Label: 'Dosis 1',
      item2Label: 'Hidratación',
      item3Label: 'Firmeza',
      item4Label: 'Elasticidad',
      item5Label: 'Resultados',
      cardImageUrl: '',
      orbitSpeed: 1,
      accentColor: '#10B981'
    },
    propSchema: [
      { key: 'counterLabel', label: 'Etiqueta contadora superior', type: 'text' },
      { key: 'headline', label: 'Titular principal', type: 'text' },
      { key: 'cardImageUrl', label: 'Foto compartida en tarjetas', type: 'image' },
      { key: 'item1Label', label: 'Etiqueta tarjeta 1', type: 'text' },
      { key: 'item2Label', label: 'Etiqueta tarjeta 2', type: 'text' },
      { key: 'item3Label', label: 'Etiqueta tarjeta 3', type: 'text' },
      { key: 'item4Label', label: 'Etiqueta tarjeta 4', type: 'text' },
      { key: 'item5Label', label: 'Etiqueta tarjeta 5', type: 'text' },
      { key: 'orbitSpeed', label: 'Velocidad orbital (0.5 - 2)', type: 'number', min: 0.5, max: 3 },
      { key: 'accentColor', label: 'Color acento foco', type: 'color' }
    ]
  },
  {
    id: 'el-chaos-to-one-lockup',
    name: 'Caos de Dolores → 1 Solución',
    pack: 'Interacción y Conversión',
    description: 'Abre con cifra problema rodeada de objeciones flotando y corta a 1 sola cápsula limpia de solución.',
    sourceSceneSlug: '0xfemyn-137833',
    defaultSfx: 'uisfx/cinematic/collapse.mp3',
    defaultProps: {
      problemNumber: '12',
      problemLabel: 'pasos que complican tu rutina',
      chaosTags: 'Piel opaca, Cero firmeza, Rutina larga, Cremas caras, Poca absorción, Falta constancia',
      solutionTitle: 'Una sola rutina.',
      solutionPill: '1 dosis bioactiva al día',
      solutionCta: 'LISTO',
      problemColor: '#EF4444',
      accentColor: '#F97316'
    },
    propSchema: [
      { key: 'problemNumber', label: 'Cifra problema inicial', type: 'text' },
      { key: 'problemLabel', label: 'Título del problema', type: 'text' },
      { key: 'chaosTags', label: 'Píldoras de dolor (separadas por coma)', type: 'textarea' },
      { key: 'solutionTitle', label: 'Titular solución (Fase 2)', type: 'text' },
      { key: 'solutionPill', label: 'Texto cápsula única', type: 'text' },
      { key: 'solutionCta', label: 'Etiqueta botón', type: 'text' },
      { key: 'problemColor', label: 'Color fase problema', type: 'color' },
      { key: 'accentColor', label: 'Color fase solución', type: 'color' }
    ]
  }
];

function ensureDirs() {
  fs.mkdirSync(PROMPTS_DIR, { recursive: true });
  fs.mkdirSync(SCENES_JSX_DIR, { recursive: true });
}

export function getElementTemplates() {
  ensureDirs();
  const coreById = new Map(ELEMENT_TEMPLATES.map((e) => [e.id, e]));
  let savedList = [];
  let needsWrite = !fs.existsSync(ELEMENTS_JSON_PATH);

  if (!needsWrite) {
    try {
      const parsed = JSON.parse(fs.readFileSync(ELEMENTS_JSON_PATH, 'utf-8'));
      if (Array.isArray(parsed)) {
        savedList = parsed;
      } else {
        needsWrite = true;
      }
    } catch {
      needsWrite = true;
    }
  }

  // Merge: keep all latest core templates in canonical order, plus any dynamically extracted elements
  // Upgrade any stale 8-bit `uisfx/zen/` defaultSfx from older persisted JSON
  let migrated = false;
  const extracted = savedList
    .filter((item) => item && item.id && !coreById.has(item.id))
    .map((item) => {
      if (isLegacyOrGenericSfx(item.defaultSfx)) {
        migrated = true;
        return { ...item, defaultSfx: recommendSfxForElement(item.baseElementId || item.id) };
      }
      return item;
    });

  const merged = [...ELEMENT_TEMPLATES, ...extracted];
  const hasStaleCoreSfx = savedList.some((item) => coreById.has(item?.id) && isLegacyOrGenericSfx(item?.defaultSfx) && coreById.get(item.id)?.defaultSfx);

  if (needsWrite || migrated || hasStaleCoreSfx || savedList.length !== merged.length) {
    fs.writeFileSync(ELEMENTS_JSON_PATH, JSON.stringify(merged, null, 2), 'utf-8');
  }
  return merged;
}

export function getElementTemplateById(elementId) {
  return getElementTemplates().find((e) => e.id === elementId) || null;
}

export function saveExtractedReferenceArtifacts({ sceneTemplates = [], elementTemplates = [] } = {}) {
  ensureDirs();

  // 1. Persist extracted Remotion Elements (merge by id so re-analyzing updates cleanly)
  const existingElements = getElementTemplates();
  const elMap = new Map(existingElements.map((e) => [e.id, e]));
  const savedElements = [];

  for (const el of elementTemplates) {
    if (!el || !el.id) continue;
    const baseTpl = el.baseElementId ? elMap.get(el.baseElementId) : null;
    const hydrated = {
      ...el,
      pack: el.pack || 'Extraídos de Referencias',
      isExtracted: true,
      propSchema:
        Array.isArray(el.propSchema) && el.propSchema.length > 0
          ? el.propSchema
          : baseTpl?.propSchema || [],
      defaultProps: {
        ...(baseTpl?.defaultProps || {}),
        ...(el.defaultProps || {})
      },
      extractedAt: el.extractedAt || new Date().toISOString()
    };
    elMap.set(hydrated.id, hydrated);
    savedElements.push(hydrated);
  }
  fs.writeFileSync(ELEMENTS_JSON_PATH, JSON.stringify(Array.from(elMap.values()), null, 2), 'utf-8');

  // 2. Persist extracted Scene Templates into remotion_scene_templates.json + remotion_scenes/<slug>.jsx
  const currentSceneMap = getRemotionSceneTemplates();
  const nextSceneMap = { ...currentSceneMap };
  const savedScenes = [];

  for (const sc of sceneTemplates) {
    if (!sc || !sc.slug) continue;
    const compiled = {
      ...sc,
      isRemotionReady: true,
      source: sc.source || 'reference_video_rea',
      compiledAt: sc.compiledAt || new Date().toISOString()
    };
    compiled.videoMd =
      sc.videoMd ||
      buildVideoMdReport({
        ...compiled,
        contextSituation: sc.contextSituation || '',
        typography: sc.typography || '',
        motionStyle: sc.motionStyle || ''
      });

    const jsxFile = path.join(SCENES_JSX_DIR, `${compiled.slug}.jsx`);
    fs.writeFileSync(jsxFile, buildSceneComponentSource(compiled), 'utf-8');
    compiled.jsxPath = `Referencias/Prompts/remotion_scenes/${compiled.slug}.jsx`;

    nextSceneMap[compiled.slug] = compiled;
    savedScenes.push(compiled);
  }
  fs.writeFileSync(SCENE_TEMPLATES_JSON_PATH, JSON.stringify(nextSceneMap, null, 2), 'utf-8');

  return { savedScenes, savedElements };
}

function buildSceneComponentSource({ slug, title, layoutVariant, motionPreset, palette, defaultElements }) {
  const safeName = slug.replace(/[^a-zA-Z0-9]/g, '_');
  return `// Auto-generated Remotion Scene Template via rea-video (VIDEO.md)
// Slug: ${slug}
// Layout: ${layoutVariant} | Motion: ${motionPreset}
import React from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig, spring } from 'remotion';

export const SCENE_CONFIG_${safeName} = ${JSON.stringify(
    { slug, title, layoutVariant, motionPreset, palette, defaultElements },
    null,
    2
  )};

export const Scene_${safeName} = ({ scene, renderElement, palette = ${JSON.stringify(palette)} }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const entrance = spring({ frame, fps, config: { damping: 16, stiffness: 120 } });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: palette[0] || '#080B10',
        color: palette[2] || '#FFFFFF',
        transform: \`scale(\${0.97 + 0.03 * entrance})\`
      }}
    >
      {(scene.elements || []).filter((el) => el.enabled !== false).map((el) => renderElement(el))}
    </AbsoluteFill>
  );
};
`;
}

function buildVideoMdReport({ slug, title, category, palette, layoutVariant, motionPreset, contextSituation, typography, motionStyle, defaultElements }) {
  return `# VIDEO.md — Descomposición rea-video para "${title || slug}"

## 1. Metadatos Técnicos
- **Slug:** \`${slug}\`
- **Resolución / FPS:** 1080x1920 @ 30fps
- **Categoría:** ${category || 'motion'}
- **Layout Remotion:** \`${layoutVariant}\`
- **Preset de Movimiento:** \`${motionPreset}\`

## 2. Clasificación de Plano (Shot-by-Shot)
- \`code_motion\`: Composición React/Remotion determinista (\`spring\`, \`interpolate\`).
- \`captions_track\`: Subtítulos palabra por palabra sincronizados al progreso de la escena.
- \`product_overlay\`: Slots preparados para recibir fotos de Producto/Servicio del catálogo.

## 3. Tokens Visuales Libres de Nicho
- **Paleta HEX:** ${palette.join(' | ')}
- **Situación Visual:** ${contextSituation || 'Escena modular adaptable al mensaje de marca.'}
- **Tipografía:** ${typography || 'Inter / Geist + JetBrains Mono'}
- **Coreografía de Movimiento:** ${motionStyle || 'Curvas deterministas spring/interpolate.'}

## 4. Plantillas de Elementos Asignadas
${defaultElements.map((id) => `- \`${id}\``).join('\n')}
`;
}

const PILOT_SCENE_TEMPLATES = {
  'custom-data-grid-renova': {
    slug: 'custom-data-grid-renova',
    title: 'Data Grid Matrix & Kinetic Subtitles',
    category: 'explainer',
    layoutVariant: 'data-grid',
    motionPreset: 'precision-curves',
    palette: ['#080B10', '#131924', '#FFFFFF', '#FBBF24', '#FF5A4E'],
    defaultElements: ['el-segmented-progress', 'el-tiktok-captions', 'el-data-grid'],
    isRemotionReady: true,
    source: 'pilot_remotion',
    compiledAt: '2026-11-17T14:30:00.000Z'
  },
  'twoclipping-402193': {
    slug: 'twoclipping-402193',
    title: 'Liquid Glass UI Morph',
    category: 'motion',
    layoutVariant: 'ui-morph',
    motionPreset: 'spring-liquid',
    palette: ['#EAE8E3', '#141416', '#FFFFFF', '#FF6B35', '#7C3AED'],
    defaultElements: ['el-segmented-progress', 'el-top-badge', 'el-spring-pop-text', 'el-tiktok-captions'],
    isRemotionReady: true,
    source: 'pilot_remotion',
    compiledAt: '2026-11-17T14:30:00.000Z'
  },
  'ror-fly-880547': {
    slug: 'ror-fly-880547',
    title: 'Editorial Step Formula',
    category: 'explainer',
    layoutVariant: 'step-container',
    motionPreset: 'editorial-smooth',
    palette: ['#FAF6F0', '#FFFFFF', '#1E1E1E', '#D6453A', '#8C857B'],
    defaultElements: [
      'el-rorfly-ink-title',
      'el-rorfly-pouring-bottle-vessel',
      'el-rorfly-step-card',
      'el-rorfly-timeline-stepper',
      'el-tiktok-captions'
    ],
    pilotRev: 3,
    isRemotionReady: true,
    source: 'pilot_remotion',
    compiledAt: '2026-11-17T18:55:00.000Z'
  },
  'anabology-491441': {
    slug: 'anabology-491441',
    title: 'Manifesto Collage & Kinetic Beat',
    category: 'motion',
    layoutVariant: 'collage-manifesto',
    motionPreset: 'kinetic-beat',
    palette: ['#E6EAE4', '#18181B', '#111111', '#F59E0B', '#D946EF'],
    defaultElements: ['el-top-badge', 'el-highlight-headline', 'el-tiktok-captions'],
    isRemotionReady: true,
    source: 'pilot_remotion',
    compiledAt: '2026-11-17T14:30:00.000Z'
  },
  'moritzkremb-466494': {
    slug: 'moritzkremb-466494',
    title: 'Light Floating Value Cards',
    category: 'motion',
    layoutVariant: 'editorial-cards',
    motionPreset: 'editorial-smooth',
    palette: ['#F8FAFC', '#FFFFFF', '#0F172A', '#3B82F6', '#64748B'],
    defaultElements: ['el-highlight-headline', 'el-product-showcase', 'el-benefits-checklist'],
    isRemotionReady: true,
    source: 'pilot_remotion',
    compiledAt: '2026-11-17T14:30:00.000Z'
  },
  'deedydas-252537': {
    slug: 'deedydas-252537',
    title: 'High-Contrast Split Comparison',
    category: 'explainer',
    layoutVariant: 'split-contrast',
    motionPreset: 'snappy-contrast',
    palette: ['#FFFFFF', '#F4F4F5', '#09090B', '#2563EB', '#10B981'],
    defaultElements: ['el-split-comparison', 'el-animated-bars', 'el-tiktok-captions'],
    isRemotionReady: true,
    source: 'pilot_remotion',
    compiledAt: '2026-11-17T14:30:00.000Z'
  },
  'melvynx-638493': {
    slug: 'melvynx-638493',
    title: 'Dark Flow Nodes & Stats',
    category: 'motion',
    layoutVariant: 'flow-nodes',
    motionPreset: 'spring-liquid',
    palette: ['#09090B', '#18181B', '#F4F4F5', '#F97316', '#38BDF8'],
    defaultElements: ['el-top-badge', 'el-stat-counter', 'el-tiktok-captions'],
    isRemotionReady: true,
    source: 'pilot_remotion',
    compiledAt: '2026-11-17T14:30:00.000Z'
  },
  'ajith-io-208546': {
    slug: 'ajith-io-208546',
    title: 'Live Editorial Document',
    category: 'motion',
    layoutVariant: 'editorial-doc',
    motionPreset: 'editorial-smooth',
    palette: ['#F9FAFB', '#FFFFFF', '#111827', '#3B82F6', '#6B7280'],
    defaultElements: ['el-question-box', 'el-highlight-headline', 'el-tiktok-captions'],
    isRemotionReady: true,
    source: 'pilot_remotion',
    compiledAt: '2026-11-17T14:30:00.000Z'
  }
};

function initializePilotSceneTemplates() {
  ensureDirs();
  let current = {};
  if (fs.existsSync(SCENE_TEMPLATES_JSON_PATH)) {
    try {
      current = JSON.parse(fs.readFileSync(SCENE_TEMPLATES_JSON_PATH, 'utf-8'));
    } catch {}
  }

  let changed = false;
  for (const [slug, tpl] of Object.entries(PILOT_SCENE_TEMPLATES)) {
    const jsxFile = path.join(SCENES_JSX_DIR, `${slug}.jsx`);
    const needsPilotUpdate =
      !current[slug] ||
      !fs.existsSync(jsxFile) ||
      (tpl.pilotRev && (current[slug].pilotRev || 0) < tpl.pilotRev);
    if (needsPilotUpdate) {
      const bp = getBlueprintForSlug(slug);
      const videoMd = buildVideoMdReport({
        ...tpl,
        contextSituation: bp?.context_situation || '',
        typography: bp?.typography || '',
        motionStyle: bp?.motion_style || ''
      });
      const jsxSource = buildSceneComponentSource(tpl);
      fs.writeFileSync(jsxFile, jsxSource, 'utf-8');
      current[slug] = {
        ...tpl,
        videoMd,
        jsxPath: `Referencias/Prompts/remotion_scenes/${slug}.jsx`
      };
      changed = true;
    }
  }

  if (changed || !fs.existsSync(SCENE_TEMPLATES_JSON_PATH)) {
    fs.writeFileSync(SCENE_TEMPLATES_JSON_PATH, JSON.stringify(current, null, 2), 'utf-8');
  }
  return current;
}

export function getRemotionSceneTemplates() {
  return initializePilotSceneTemplates();
}

export function getRemotionSceneTemplateBySlug(slug) {
  const all = getRemotionSceneTemplates();
  return all[slug] || null;
}

function inferLayoutAndElementsFromBlueprint(templateItem, blueprint) {
  const cat = String(templateItem.category || 'motion').toLowerCase();
  const tags = (templateItem.tech_tags || []).map((t) => t.toLowerCase());
  const textBlob = `${blueprint?.context_situation || ''} ${blueprint?.layout_structure || ''} ${templateItem.prompt || ''}`.toLowerCase();

  let layoutVariant = 'ui-morph';
  let motionPreset = 'spring-liquid';
  let defaultElements = ['el-segmented-progress', 'el-top-badge', 'el-highlight-headline', 'el-tiktok-captions'];

  if (textBlob.includes('grid') || textBlob.includes('matriz') || textBlob.includes('celda')) {
    layoutVariant = 'data-grid';
    motionPreset = 'precision-curves';
    defaultElements = ['el-segmented-progress', 'el-data-grid', 'el-tiktok-captions'];
  } else if (textBlob.includes('split') || textBlob.includes('compar') || textBlob.includes('antes') || textBlob.includes('lado a lado')) {
    layoutVariant = 'split-contrast';
    motionPreset = 'snappy-contrast';
    defaultElements = ['el-segmented-progress', 'el-split-comparison', 'el-tiktok-captions'];
  } else if (textBlob.includes('chart') || textBlob.includes('gráf') || textBlob.includes('bar') || textBlob.includes('metric')) {
    layoutVariant = 'flow-nodes';
    motionPreset = 'editorial-smooth';
    defaultElements = ['el-segmented-progress', 'el-stat-counter', 'el-animated-bars', 'el-tiktok-captions'];
  } else if (cat === '3d' || tags.includes('threejs') || tags.includes('shader')) {
    layoutVariant = 'showcase-3d';
    motionPreset = 'spring-liquid';
    defaultElements = ['el-segmented-progress', 'el-top-badge', 'el-spring-pop-text', 'el-tiktok-captions'];
  } else if (cat === 'explainer') {
    layoutVariant = 'step-container';
    motionPreset = 'editorial-smooth';
    defaultElements = ['el-segmented-progress', 'el-highlight-headline', 'el-benefits-checklist', 'el-tiktok-captions'];
  } else if (cat === 'interactive' || textBlob.includes('pregunt')) {
    layoutVariant = 'editorial-doc';
    motionPreset = 'snappy-contrast';
    defaultElements = ['el-segmented-progress', 'el-question-box', 'el-tiktok-captions'];
  }

  return { layoutVariant, motionPreset, defaultElements };
}

/**
 * Converts a visual template (from the 700+ catalog) into a reusable Remotion Scene Template
 * using the rea-video VIDEO.md decomposition standard on first use, and caches it permanently.
 */
export async function compileSceneTemplateWithReaVideo(templateItem, { force = false } = {}) {
  if (!templateItem || !templateItem.slug) {
    throw new Error('Template item with slug is required');
  }

  ensureDirs();
  const currentMap = getRemotionSceneTemplates();
  if (!force && currentMap[templateItem.slug]) {
    return currentMap[templateItem.slug];
  }

  // Step 1: Run visual / blueprint extraction (rea-video style niche-free breakdown)
  const blueprint = await optimizeTemplateStyle(templateItem, { force: Boolean(force), section: 'all' });

  const palette =
    Array.isArray(blueprint?.palette) && blueprint.palette.length >= 4
      ? blueprint.palette
      : ['#080B10', '#131924', '#FFFFFF', '#0A84FF', '#38BDF8'];

  const { layoutVariant, motionPreset, defaultElements } = inferLayoutAndElementsFromBlueprint(
    templateItem,
    blueprint
  );

  const compiled = {
    slug: templateItem.slug,
    title: templateItem.title || templateItem.slug,
    category: templateItem.category || 'motion',
    layoutVariant,
    motionPreset,
    palette,
    defaultElements,
    isRemotionReady: true,
    source: `rea-video:${blueprint?.source || 'deterministic'}`,
    compiledAt: new Date().toISOString()
  };

  compiled.videoMd = buildVideoMdReport({
    ...compiled,
    contextSituation: blueprint?.context_situation || '',
    typography: blueprint?.typography || '',
    motionStyle: blueprint?.motion_style || ''
  });

  const jsxFile = path.join(SCENES_JSX_DIR, `${templateItem.slug}.jsx`);
  const jsxSource = buildSceneComponentSource(compiled);
  fs.writeFileSync(jsxFile, jsxSource, 'utf-8');
  compiled.jsxPath = `Referencias/Prompts/remotion_scenes/${templateItem.slug}.jsx`;

  const nextMap = {
    ...currentMap,
    [templateItem.slug]: compiled
  };
  fs.writeFileSync(SCENE_TEMPLATES_JSON_PATH, JSON.stringify(nextMap, null, 2), 'utf-8');

  return compiled;
}

/**
 * Inspects a Scene Template (via rea-video blueprint + PILOT/compiled data)
 * and proposes reusable Remotion Elements that the user can selectively check & import.
 */
export async function detectElementsForSceneTemplate(templateItem) {
  if (!templateItem || !templateItem.slug) {
    throw new Error('Scene template with slug is required');
  }

  ensureDirs();
  const existingElements = getElementTemplates();
  const existingById = new Map(existingElements.map((e) => [e.id, e]));
  const existingBySourceSlug = new Set(
    existingElements.filter((e) => e.sourceSceneSlug === templateItem.slug).map((e) => e.baseElementId || e.id)
  );

  // Use compiled/pilot metadata if present, or extract blueprint
  const compiledScene = getRemotionSceneTemplateBySlug(templateItem.slug);
  const bp =
    getBlueprintForSlug(templateItem.slug) ||
    (await optimizeTemplateStyle(templateItem, { force: false, section: 'all' }));

  const palette =
    (Array.isArray(compiledScene?.palette) && compiledScene.palette.length >= 4 && compiledScene.palette) ||
    (Array.isArray(bp?.palette) && bp.palette.length >= 4 && bp.palette) ||
    ['#080B10', '#131924', '#FFFFFF', '#0A84FF', '#38BDF8'];

  const { layoutVariant, motionPreset, defaultElements } = compiledScene
    ? compiledScene
    : inferLayoutAndElementsFromBlueprint(templateItem, bp);

  const candidates = [];

  // Special case: if scene already points to rich dedicated elements (like ror-fly-880547)
  if (compiledScene && Array.isArray(compiledScene.defaultElements)) {
    compiledScene.defaultElements.forEach((elId, idx) => {
      const tpl = existingById.get(elId);
      if (!tpl) return;
      const isCoreSceneSpecific = tpl.sourceSceneSlug === templateItem.slug;
      const importId = isCoreSceneSpecific ? tpl.id : `el-scene-${templateItem.slug}-${idx + 1}`;
      const baseId = tpl.baseElementId || tpl.id;
      const acceptsProductSwap =
        baseId === 'el-rorfly-pouring-bottle-vessel' ||
        baseId === 'el-product-showcase' ||
        baseId === 'el-clip-reveal-mask';
      candidates.push({
        tempId: `${templateItem.slug}-cand-${idx + 1}`,
        id: importId,
        name: isCoreSceneSpecific ? tpl.name : `${tpl.name} (${templateItem.title || templateItem.slug})`,
        description: tpl.description,
        baseElementId: baseId,
        palette,
        defaultSfx: tpl.defaultSfx || recommendSfxForElement(baseId),
        defaultProps: { ...(tpl.defaultProps || {}) },
        sourceSceneSlug: templateItem.slug,
        replaceableWithProduct: acceptsProductSwap,
        alreadyImported: existingById.has(importId) || isCoreSceneSpecific
      });
    });
  }

  // Primary causal pass: read structured visual_actors + causal_beats extracted by Vision
  const seenBase = new Set(candidates.map((c) => c.baseElementId));
  const visualActors = Array.isArray(bp?.visual_actors) ? bp.visual_actors : [];
  const causalBeats = Array.isArray(bp?.causal_beats) ? bp.causal_beats : [];
  const causalBlob = [
    ...visualActors.map((a) => `${a.role || ''} ${a.shape || ''} ${a.actionSummary || ''} ${a.animationMechanics || ''}`),
    ...causalBeats.map((b) => `${b.verb || ''} ${b.trajectory || ''}`)
  ]
    .join(' ')
    .toLowerCase();

  const mapActorToElement = (actor) => {
    const role = String(actor?.role || '').toLowerCase();
    const shapeBlob = `${actor?.shape || ''} ${actor?.actionSummary || ''} ${actor?.animationMechanics || ''}`.toLowerCase();
    if (role === 'emitter' || /pour|vierte|inclin|botella|bottle|gotero|dropper/.test(shapeBlob)) {
      return 'el-rorfly-pouring-bottle-vessel';
    }
    if (role === 'receptor' || /vessel|vaso|cup|glass|llenad|fill/.test(shapeBlob)) {
      return /vierte|pour|inclin|botella|emisor/.test(causalBlob)
        ? 'el-rorfly-pouring-bottle-vessel'
        : 'el-rorfly-liquid-vessel';
    }
    if (role === 'stepper' || /timeline|nodo|paso|step/.test(shapeBlob)) {
      return 'el-rorfly-timeline-stepper';
    }
    if (role === 'text_card' && /step|progress|barra|contorno|ink/.test(shapeBlob)) {
      return 'el-rorfly-step-card';
    }
    if (actor?.replaceableWithProduct) {
      return 'el-product-showcase';
    }
    return null;
  };

  for (const actor of visualActors) {
    const targetBaseId = mapActorToElement(actor);
    if (!targetBaseId || seenBase.has(targetBaseId)) continue;
    const baseTpl = existingById.get(targetBaseId);
    if (!baseTpl) continue;
    seenBase.add(targetBaseId);
    const importId = `el-scene-${templateItem.slug}-${targetBaseId.replace(/^el-/, '')}`;
    candidates.push({
      tempId: `${templateItem.slug}-actor-${targetBaseId}`,
      id: importId,
      name: `${baseTpl.name} (${templateItem.slug})`,
      description: `${actor.actionSummary || baseTpl.description}${actor.replaceableWithProduct ? ' [Intercambiable por foto de tu producto]' : ''}`,
      baseElementId: targetBaseId,
      palette,
      defaultSfx: baseTpl.defaultSfx || recommendSfxForElement(targetBaseId),
      defaultProps: { ...(baseTpl.defaultProps || {}) },
      sourceSceneSlug: templateItem.slug,
      replaceableWithProduct: Boolean(actor.replaceableWithProduct),
      alreadyImported: existingById.has(importId) || existingBySourceSlug.has(targetBaseId)
    });
  }

  // Secondary text pass: infer blocks from sanitized blueprint narratives + original prompt
  const textBlob = `${bp?.context_situation || ''} ${bp?.layout_structure || ''} ${bp?.motion_style || ''} ${causalBlob} ${templateItem.prompt || ''}`.toLowerCase();
  const extraRules = [
    {
      match: /pour|bottle|botella|gotero|dropper|envase|emisor|vierte|inclina/,
      baseElementId: 'el-rorfly-pouring-bottle-vessel',
      name: `Botella / Envase Vertiendo en Recipiente (${templateItem.slug})`,
      description: 'Emisor inclinado con flujo animado que vacía el envase mientras llena el recipiente; admite foto de producto.',
      replaceableWithProduct: true
    },
    {
      match: /cursor|type|typing|escrib|caret/,
      baseElementId: 'el-vfx-text-cursor',
      name: `VFX Text Cursor (${templateItem.slug})`,
      description: 'Revelado de frase carácter por carácter con cursor luminoso y aberración cromática.'
    },
    {
      match: /vessel|cup|glass|fill|liquid|vaso|recipiente|llenado/,
      baseElementId: 'el-rorfly-liquid-vessel',
      name: `Contenedor con Llenado Progresivo (${templateItem.slug})`,
      description: 'Recipiente ilustrado con llenado líquido progresivo y cota lateral graduada.'
    },
    {
      match: /step|timeline|nodo|node|paso/,
      baseElementId: 'el-rorfly-timeline-stepper',
      name: `Línea de Tiempo por Pasos (${templateItem.slug})`,
      description: 'Barra de pasos secuenciales numerados con checkmarks animados.'
    },
    {
      match: /chart|bar|porcent|percent|metric|gráf/,
      baseElementId: 'el-radial-meter',
      name: `Indicador Circular / Métrica (${templateItem.slug})`,
      description: 'Medidor porcentual circular heredando los colores exactos de la plantilla.'
    },
    {
      match: /split|compar|antes|después|vs/,
      baseElementId: 'el-split-comparison',
      name: `Comparativa Bipolar (${templateItem.slug})`,
      description: 'Dos tarjetas contrastantes antes/después con entrada escalonada.'
    },
    {
      match: /toast|notif|alert|isla|dynamic island/,
      baseElementId: 'el-notification-pill',
      name: `Notificación / Píldora UI (${templateItem.slug})`,
      description: 'Banner tipo notificación móvil con física spring de la escena.'
    },
    {
      match: /blur|clip|mask|máscara|reveal/,
      baseElementId: 'el-clip-reveal-mask',
      name: `Revelado Clip-Path (${templateItem.slug})`,
      description: 'Cortina de revelado clip-path inset con efecto blur-before-move.',
      replaceableWithProduct: true
    }
  ];

  for (const r of extraRules) {
    if (r.match.test(textBlob) && !seenBase.has(r.baseElementId)) {
      const baseTpl = existingById.get(r.baseElementId);
      if (!baseTpl) continue;
      seenBase.add(r.baseElementId);
      const importId = `el-scene-${templateItem.slug}-${r.baseElementId.replace(/^el-/, '')}`;
      candidates.push({
        tempId: `${templateItem.slug}-${r.baseElementId}`,
        id: importId,
        name: r.name,
        description: r.description,
        baseElementId: r.baseElementId,
        palette,
        defaultSfx: baseTpl.defaultSfx || recommendSfxForElement(r.baseElementId),
        defaultProps: { ...(baseTpl.defaultProps || {}) },
        sourceSceneSlug: templateItem.slug,
        replaceableWithProduct: Boolean(r.replaceableWithProduct),
        alreadyImported: existingById.has(importId) || existingBySourceSlug.has(r.baseElementId)
      });
    }
  }

  // Fallback: ensure every scene template yields at least its inferred Remotion blocks
  if (candidates.length === 0) {
    (defaultElements || ['el-top-badge', 'el-highlight-headline', 'el-tiktok-captions']).forEach((elId, idx) => {
      const baseTpl = existingById.get(elId);
      if (!baseTpl) return;
      const importId = `el-scene-${templateItem.slug}-${idx + 1}`;
      candidates.push({
        tempId: `${templateItem.slug}-def-${idx + 1}`,
        id: importId,
        name: `${baseTpl.name} (${templateItem.slug})`,
        description: baseTpl.description,
        baseElementId: baseTpl.id,
        palette,
        defaultSfx: baseTpl.defaultSfx || recommendSfxForElement(baseTpl.id),
        defaultProps: { ...(baseTpl.defaultProps || {}) },
        sourceSceneSlug: templateItem.slug,
        alreadyImported: existingById.has(importId)
      });
    });
  }

  return {
    slug: templateItem.slug,
    layoutVariant,
    motionPreset,
    palette,
    candidates
  };
}

/**
 * Imports the user-checked elements from a Scene Template into remotion_elements.json.
 */
export function importSelectedElementsFromSceneTemplate(templateItem, selectedElements = []) {
  if (!Array.isArray(selectedElements) || selectedElements.length === 0) {
    return { savedElements: [], totalElements: getElementTemplates().length };
  }

  const coreIds = new Set(ELEMENT_TEMPLATES.map((e) => e.id));
  const toPersist = selectedElements
    .filter((el) => el && !coreIds.has(el.id))
    .map((el, idx) => ({
      id: el.id || `el-scene-${templateItem.slug}-${Date.now()}-${idx}`,
      name: el.name,
      pack: `Extraídos de Escenas (${templateItem.slug})`,
      description: el.description,
      baseElementId: el.baseElementId || 'el-highlight-headline',
      palette: Array.isArray(el.palette) ? el.palette : undefined,
      defaultSfx: el.defaultSfx || recommendSfxForElement(el.baseElementId || 'el-highlight-headline'),
      defaultProps: el.defaultProps || {},
      sourceSceneSlug: templateItem.slug,
      previewImageUrl: templateItem.poster_url || ''
    }));

  const res = saveExtractedReferenceArtifacts({ elementTemplates: toPersist });
  return {
    savedElements: res.savedElements,
    alreadyCoreCount: selectedElements.length - toPersist.length,
    totalElements: getElementTemplates().length
  };
}

export function createElementInstance(elementId, overrides = {}, idx = 0) {
  const tpl = getElementTemplateById(elementId);
  if (!tpl) return null;
  return {
    instanceId: overrides.instanceId || `el-${elementId}-${Date.now()}-${idx}`,
    elementId: tpl.id,
    ...(tpl.baseElementId ? { baseElementId: tpl.baseElementId } : {}),
    ...(Array.isArray(overrides.palette || tpl.palette) ? { palette: overrides.palette || tpl.palette } : {}),
    name: overrides.name || tpl.name,
    enabled: overrides.enabled !== false,
    props: {
      ...(tpl.defaultProps || {}),
      ...(overrides.props || {})
    }
  };
}

function defaultElementsForScene(scene, idx, totalScenes, project) {
  const brandName = project?.brandCore?.brandName || project?.name || 'Dora Véliz';
  const productName = project?.brandStrategy?.productName || project?.name || 'Producto';
  const objective = project?.activeVideo?.objective || 'awareness';
  const targetType = project?.activeVideo?.targetType || 'content';
  const isCommercialAllowed =
    objective === 'conversion' ||
    (objective === 'authority' && (targetType === 'product' || targetType === 'service'));
  const badgeLabel = (targetType === 'content' ? brandName : productName).toUpperCase();

  const text = scene.text || scene.voiceover || '';
  const nameLower = String(scene.label || scene.name || '').toLowerCase();
  const isFirst = idx === 0;
  const isLast = idx === totalScenes - 1;

  const inheritedImgs = (project?.assetsInventory?.inheritedAssets || []).filter((a) =>
    a.mimetype?.startsWith('image/')
  );
  const uploadedImgs = (project?.assetsInventory?.uploadedAssets || []).filter((a) =>
    a.mimetype?.startsWith('image/')
  );
  const firstImgUrl = uploadedImgs[0]?.url || inheritedImgs[0]?.url || '';

  const list = [
    createElementInstance('el-segmented-progress', { instanceId: `${scene.id}-prog` }, 0),
    createElementInstance('el-tiktok-captions', { instanceId: `${scene.id}-cap` }, 1)
  ];

  if (isFirst || nameLower.includes('hook') || nameLower.includes('gancho')) {
    list.push(
      createElementInstance(
        'el-top-badge',
        { instanceId: `${scene.id}-badge`, props: { label: badgeLabel } },
        2
      )
    );
    if (text.toLowerCase().includes('cuadrito') || text.toLowerCase().includes('colágeno')) {
      list.push(
        createElementInstance(
          'el-data-grid',
          {
            instanceId: `${scene.id}-grid`,
            props: { rows: 5, cols: 10, litCount: 38, caption: 'Reserva activa de colágeno' }
          },
          3
        )
      );
    } else {
      list.push(
        createElementInstance(
          'el-highlight-headline',
          {
            instanceId: `${scene.id}-hl`,
            props: { headline: text || scene.label, highlightWord: text.split(/\s+/).slice(-2).join(' ') }
          },
          3
        )
      );
    }
  } else if (isLast || /\bcta\b/i.test(nameLower) || nameLower.includes('acción') || nameLower.includes('cierre')) {
    if (objective === 'conversion') {
      list.push(
        createElementInstance(
          'el-cta-store-card',
          {
            instanceId: `${scene.id}-cta`,
            props: {
              brandLabel: `${brandName.toUpperCase()} • TIENDA OFICIAL`,
              productTitle: productName,
              buttonText: 'Ver en tienda online'
            }
          },
          2
        )
      );
    } else if (objective === 'interaction') {
      list.push(
        createElementInstance(
          'el-question-box',
          {
            instanceId: `${scene.id}-qbox`,
            props: {
              headerText: `${brandName} • Comunidad`,
              questionText: text || '¿Te ha pasado esto o qué hábito aplicas hoy?'
            }
          },
          2
        )
      );
    } else if (objective === 'authority') {
      list.push(
        createElementInstance(
          'el-editorial-rule-callout',
          {
            instanceId: `${scene.id}-callout-cta`,
            props: {
              chapterNumber: 'CTA',
              kicker: 'PROTOCOLO PRÁCTICO',
              headline: 'Comenta GUÍA abajo',
              body: text || 'Te compartimos el paso a paso basado en evidencia.'
            }
          },
          2
        )
      );
    } else {
      list.push(
        createElementInstance(
          'el-notification-pill',
          {
            instanceId: `${scene.id}-pill`,
            props: {
              appLabel: brandName.toUpperCase(),
              timeLabel: 'ahora',
              title: 'Guarda este video',
              message: text || 'Síguenos para más ciencia simple aplicada a tu día a día.'
            }
          },
          2
        )
      );
    }
  } else if (
    nameLower.includes('superficie') ||
    nameLower.includes('incorrect') ||
    nameLower.includes('agitación') ||
    nameLower.includes('agitacion') ||
    nameLower.includes('compar')
  ) {
    list.push(
      createElementInstance(
        'el-split-comparison',
        {
          instanceId: `${scene.id}-split`,
          props: {
            leftLabel: '✗ LO COMÚN',
            leftText: 'Soluciones superficiales sin absorción real',
            rightLabel: '✓ CRITERIO REAL',
            rightText: text.slice(0, 90) || 'Hábitos sostenibles basados en evidencia'
          }
        },
        2
      )
    );
  } else if (
    nameLower.includes('beneficio') ||
    nameLower.includes('rutina') ||
    nameLower.includes('soluci') ||
    nameLower.includes('mecanismo') ||
    nameLower.includes('giro')
  ) {
    if (isCommercialAllowed) {
      if (firstImgUrl) {
        list.push(
          createElementInstance(
            'el-product-showcase',
            {
              instanceId: `${scene.id}-prod`,
              props: { imageUrl: firstImgUrl, productTitle: productName, badge: 'RUTINA DIARIA' }
            },
            2
          )
        );
      }
      list.push(
        createElementInstance(
          'el-benefits-checklist',
          {
            instanceId: `${scene.id}-chk`,
            props: {
              title: `Rutina con ${productName}`,
              itemsText: 'Piel firme e hidratada\nCabello y uñas fortalecidos\nSoporte articular diario'
            }
          },
          3
        )
      );
    } else {
      list.push(
        createElementInstance(
          'el-editorial-rule-callout',
          {
            instanceId: `${scene.id}-callout`,
            props: {
              chapterNumber: '01',
              kicker: `${brandName.toUpperCase()} • MECANISMO`,
              headline: 'Evidencia aplicada a tu rutina',
              body: text || 'Hábitos simples desde adentro que tu cuerpo sí aprovecha.'
            }
          },
          2
        )
      );
    }
  } else if (nameLower.includes('25') || nameLower.includes('declive')) {
    list.push(
      createElementInstance(
        'el-data-grid',
        {
          instanceId: `${scene.id}-grid2`,
          props: { rows: 5, cols: 10, litCount: 25, caption: 'A partir de los 25 años (-1% anual)' }
        },
        2
      )
    );
  } else {
    list.push(
      createElementInstance(
        'el-spring-pop-text',
        {
          instanceId: `${scene.id}-pop`,
          props: {
            kicker: (scene.label || 'CLAVE').toUpperCase(),
            title: isCommercialAllowed ? productName : brandName,
            subtitle: text
          }
        },
        2
      )
    );
  }

  return list.filter(Boolean);
}

function inferSceneNarrativeRole(index, total, label = '', sectionType = '') {
  const hint = `${label} ${sectionType}`.toLowerCase();
  if (index === 0 || hint.includes('gancho') || hint.includes('hook')) return 'hook';
  if (index === total - 1 || hint.includes('cta') || hint.includes('cierre')) return 'cta';
  if (hint.includes('error') || hint.includes('mito') || hint.includes('problem') || hint.includes('dolor')) {
    return 'conflict';
  }
  if (hint.includes('dato') || hint.includes('mecan') || hint.includes('ciencia') || hint.includes('estudio') || hint.includes('prueba')) {
    return 'proof';
  }
  if (hint.includes('puente') || hint.includes('ganancia') || hint.includes('soluc')) return 'payoff';
  return 'development';
}

export function buildRemotionCompositionState(project) {
  const defaultSlug = project?.visualStyle?.selectedPromptId || 'custom-data-grid-renova';
  const sceneTpl = getRemotionSceneTemplateBySlug(defaultSlug);
  const defaultPalette =
    (Array.isArray(project?.visualStyle?.palette) && project.visualStyle.palette.length >= 4
      ? project.visualStyle.palette
      : sceneTpl?.palette) || ['#080B10', '#131924', '#FFFFFF', '#FBBF24', '#FF5A4E'];

  const rawStoryboard = project?.composition?.storyboardScenes;
  const scriptScenes = project?.script?.scenes || [];

  const baseScenes =
    Array.isArray(rawStoryboard) && rawStoryboard.length > 0
      ? rawStoryboard
      : scriptScenes.map((s, idx) => {
          const role = s.role || inferSceneNarrativeRole(idx, scriptScenes.length, s.name, s.sectionType);
          return {
            id: s.id || `scene-${idx + 1}`,
            label: s.name || `Escena ${idx + 1}`,
            role,
            duration: Number(s.durationSeconds) || 4,
            text: s.voiceover || '',
            notes: s.visual || '',
            sfx: s.sfx && !isLegacyOrGenericSfx(s.sfx)
              ? s.sfx
              : recommendSfxForScene({
                  role,
                  designSystemId: project?.visualStyle?.designSystemId || '',
                  motionPreset: project?.visualStyle?.motionStyle || '',
                  layoutVariant: project?.visualStyle?.layoutVariant || '',
                  sourceSceneSlug: defaultSlug,
                  sceneIndex: idx,
                  label: s.name || '',
                  text: s.voiceover || ''
                })
          };
        });

  const prodMode = project?.productionMode || project?.activeVideo?.productionMode || 'motion-only';
  const activeAvatarId = project?.avatarId || project?.activeVideo?.avatarId || '';

  let cursor = 0;
  return baseScenes.map((sc, idx) => {
    const dur = Math.max(1, Number(sc.duration) || 3);
    const start = sc.start !== undefined ? Number(sc.start) : cursor;
    const end = sc.end !== undefined ? Number(sc.end) : start + dur;
    cursor = end;

    const scSlug = sc.sceneTemplateSlug || defaultSlug;
    const scTpl = getRemotionSceneTemplateBySlug(scSlug);
    const matchedScript = scriptScenes[idx];
    const resolvedLabel = sc.label || matchedScript?.name || `Escena ${idx + 1}`;
    const resolvedRole =
      sc.role ||
      matchedScript?.role ||
      inferSceneNarrativeRole(idx, baseScenes.length, resolvedLabel, matchedScript?.sectionType);

    const hybridConfig = normalizeSceneHybridConfig(
      sc.hybridConfig ||
        (prodMode === 'avatar-only'
          ? { mode: 'avatar-full', avatarId: activeAvatarId }
          : { mode: 'motion-full', avatarId: activeAvatarId })
    );

    const keepExplicitEmpty =
      prodMode === 'avatar-only' ||
      hybridConfig.mode === 'avatar-full' ||
      Boolean(sc.elementsExplicitEmpty) ||
      (Array.isArray(sc.elements) && sc.elements.length === 0 && sc.hybridConfig !== undefined);

    const resolvedElements =
      Array.isArray(sc.elements) && sc.elements.length > 0
        ? sc.elements
        : keepExplicitEmpty
        ? []
        : defaultElementsForScene(sc, idx, baseScenes.length, project);

    const resolvedDsId = sc.designSystemId || project?.visualStyle?.designSystemId || '';
    const resolvedMotion = sc.motionPreset || scTpl?.motionPreset || 'precision-curves';
    const resolvedLayout = sc.layoutVariant || scTpl?.layoutVariant || 'data-grid';
    const rawSfx = sc.sfx || matchedScript?.sfx || '';
    const shouldResolveSfx = !rawSfx || (!sc.sfxManual && isLegacyOrGenericSfx(rawSfx));
    const resolvedSfx = shouldResolveSfx
      ? recommendSfxForScene({
          role: resolvedRole,
          designSystemId: resolvedDsId,
          motionPreset: resolvedMotion,
          layoutVariant: resolvedLayout,
          sourceSceneSlug: scSlug,
          elements: resolvedElements,
          sceneIndex: idx,
          label: resolvedLabel,
          text: sc.text ?? matchedScript?.voiceover ?? ''
        })
      : rawSfx;

    return {
      id: sc.id || `scene-${idx + 1}`,
      label: resolvedLabel,
      role: resolvedRole,
      duration: dur,
      start,
      end,
      text: sc.text ?? matchedScript?.voiceover ?? '',
      notes: sc.notes ?? matchedScript?.visual ?? '',
      sfx: resolvedSfx,
      ...(sc.sfxManual ? { sfxManual: true } : {}),
      sceneTemplateSlug: scSlug,
      layoutVariant: resolvedLayout,
      motionPreset: resolvedMotion,
      designSystemId: resolvedDsId,
      fontFamily: sc.fontFamily || project?.visualStyle?.fontFamily || '',
      palette: Array.isArray(sc.palette) && sc.palette.length >= 4 ? sc.palette : scTpl?.palette || defaultPalette,
      visualRating: sc.visualRating ?? null,
      visualRatingNote: sc.visualRatingNote || '',
      ratedAt: sc.ratedAt || null,
      ...(keepExplicitEmpty && resolvedElements.length === 0 ? { elementsExplicitEmpty: true } : {}),
      hybridConfig,
      elements: resolvedElements
    };
  });
}

export function generateRemotionProjectCode(project) {
  const scenes = buildRemotionCompositionState(project);
  const totalSec = scenes.reduce((sum, s) => sum + (Number(s.duration) || 3), 0);
  const fps = project?.composition?.fps || 30;
  const totalFrames = Math.max(30, Math.round(totalSec * fps));
  const arDims = resolveAspectRatioDimensions(
    project?.aspectRatio || project?.activeVideo?.aspectRatio || project?.composition?.aspectRatio || '9:16'
  );

  return `// Remotion Composition — ${project?.activeVideo?.title || project?.name || 'Viral Studio'}
// Engine: Remotion 4.0 | ${arDims.width}x${arDims.height} (${arDims.aspectRatio}) @ ${fps}fps | ${totalSec.toFixed(1)}s (${totalFrames} frames)
import React from 'react';
import { Composition } from 'remotion';
import { ViralComposition } from './ViralComposition';

export const VIDEO_SCENES = ${JSON.stringify(scenes, null, 2)};

export const RemotionRoot = () => {
  return (
    <Composition
      id="ViralVideo"
      component={ViralComposition}
      durationInFrames={${totalFrames}}
      fps={${fps}}
      width={${arDims.width}}
      height={${arDims.height}}
      defaultProps={{
        scenes: VIDEO_SCENES,
        audioUrl: ${JSON.stringify(project?.script?.audioUrl || '')},
        showSafeZoneGuide: false
      }}
    />
  );
};
`;
}
