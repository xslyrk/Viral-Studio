import fs from 'fs';
import path from 'path';
import { WORKSPACE_ROOT } from '../utils/env.js';

const FORMATS_MD_PATH = path.resolve(
  WORKSPACE_ROOT,
  'Referencias/Formatos Guiones/biblioteca_de_formatos_creativos_y_virales.md'
);

let cachedBundle = null;

export const OBJECTIVE_BLUEPRINTS = [
  {
    id: 'awareness',
    name: 'Awareness',
    subtitle: 'Descubrimiento y Alcance Nuevo',
    description:
      'Atrae audiencias frías rompiendo creencias erróneas, educando sobre el problema invisible y despertando curiosidad sin venta agresiva.',
    defaultStructureId: '3.3',
    alternativeStructureIds: ['3.4'],
    defaultFormatId: '2.1',
    recommendedFormatIds: ['2.1', '2.2', '2.4', '2.8', '2.10', '2.11'],
    attentionElementIds: ['4.5', '4.2'],
    recommendedTemplateCategories: ['explainer', 'motion'],
    durationRange: {
      min: 20,
      sweetSpot: 30,
      max: 48,
      label: '20–48s (Ideal ~30s, ~45s con guía práctica)',
      rationale: 'Maximiza retención completa, moneda social y guardados útiles cuando entrega ejemplos concretos + ganancia visible.'
    },
    copywritingAuthors: [
      'Jonah Berger (Moneda Social & Triggers)',
      'Brendan Kane (Hook Point / Broad Appeal)',
      'Kallaway (Conectores Pero/Por eso)',
      'Hermanos Heath (Especificidad Sin Categorías Vagas)',
      '@mati.boxx (Filtro Anti-Vendedor + CTA en Uso Real)'
    ],
    copywritingDirectives:
      '0% venta directa ni menciones de marca forzadas. Redacta en español neutro (tuteo estándar: tú, tienes, haces, miras; PROHIBIDO voseo argentino). Abre con Broad Appeal (síntoma o hábito universal con hora o número concreto) sin frases de vendedor. Conecta escenas con "Pero..." / "Por eso..." respaldado con fuente clínica verificable si aplica y ejemplos concretos de súper/rutina (NUNCA categorías genéricas como "hojas verdes" o "vitaminas" sin nombrar alimentos exactos). Justo antes del CTA, incluye un Puente de Ganancia Visible ("De esta forma mantendrás..., ayudando a prevenir..."). Cierra con CTA de guardado en situación real + vínculo (@mati.boxx).',
    hookTemplates: [
      'Si haces [hábito cotidiano] por la mañana, estás perdiendo esto.',
      'El 80% de [objeto/etiqueta] es marketing; mira estos 3 detalles.',
      'Nadie te explica por qué te pasa [síntoma diario] a las 3 de la tarde.',
      'Lo mejor que puedes cambiar hoy si quieres mejorar [hábito/área] sin gastar de más.'
    ],
    ctaGuidance: 'CTA viral anclado a uso real + vínculo (@mati.boxx): "Guarda esta guía para tu próxima ida al súper y envíasela a quien..."',
    toneGuidance: 'Curioso, revelador, lenguaje familiar y sensorial (Klarić), conectores "Pero/Por eso" y cortes <= 3s.',
    brandWeight: '90% educación / postura de marca (El Por Qué y Enemigo Común) y 10% mención sutil.'
  },
  {
    id: 'interaction',
    name: 'Interacción',
    subtitle: 'Comunidad, Debate y Comentarios',
    description:
      'Genera identificación cotidiana, conversación genuina en comentarios y cercanía humana desarmando defensas publicitarias.',
    defaultStructureId: '3.2',
    alternativeStructureIds: ['3.4'],
    defaultFormatId: '2.12',
    recommendedFormatIds: ['2.7', '2.9', '2.12', '2.13', '2.14', '2.15'],
    attentionElementIds: ['4.1', '4.3'],
    recommendedTemplateCategories: ['motion', 'interactive'],
    durationRange: {
      min: 15,
      sweetSpot: 22,
      max: 28,
      label: '15–28s (Ideal ~22s)',
      rationale: 'Golpe rápido de identificación y dilema para disparar comentarios sin relleno.'
    },
    copywritingAuthors: [
      'Vanessa Van Edwards (Bucle de Opinión Abierta & Baja Fricción)',
      'Jürgen Klarić (Efecto Espejo & Lenguaje Natural)',
      '@mati.boxx (Tono amigo real & CTA de vínculo)'
    ],
    copywritingDirectives:
      '0% tono comercial y en español neutro (tuteo estándar; PROHIBIDO voseo argentino). Activa el Efecto Espejo (Klarić) con una escena cotidiana reconocible o vulnerabilidad genuina. Plantea un dilema entre dos posturas humanas válidas usando "Pero..." para provocar toma de partido. Cierra con una pregunta de Baja Fricción (Vanessa Van Edwards) que se responda en 2–4 palabras.',
    hookTemplates: [
      'Hay dos tipos de personas cuando toca [situación diaria]: ¿de cuál eres?',
      '¿Soy la única que siente [frustración cotidiana] o a ti también te pasa?',
      'Pensé que hacer [hábito común] era normal, pero mira lo que pasa.',
      'Pásale esto a tu amigo/pareja y fíjate qué te responde.'
    ],
    ctaGuidance: 'Pregunta de baja fricción (respondible en 2–4 palabras): "¿Equipo A o Equipo B? Te leo abajo" o invitación a etiquetar.',
    toneGuidance: 'Cercano, conversacional como audio de WhatsApp, humano, con contraste emocional y cero filtro corporativo.',
    brandWeight: 'Expresa Valores, Personalidad/Tono de Voz y empatía directa con el día a día.'
  },
  {
    id: 'authority',
    name: 'Autoridad',
    subtitle: 'Educación Profunda y Confianza',
    description:
      'Posiciona a la marca como referente mediante análisis lógicos, evidencia verificable y explicación clara del mecanismo único.',
    defaultStructureId: '3.5',
    alternativeStructureIds: ['3.3'],
    defaultFormatId: '2.3',
    recommendedFormatIds: ['2.3', '2.5', '2.6', '2.16', '2.1'],
    attentionElementIds: ['4.6', '4.4'],
    recommendedTemplateCategories: ['explainer', 'motion', '3d'],
    durationRange: {
      min: 35,
      sweetSpot: 45,
      max: 60,
      label: '35–60s (Ideal ~45s)',
      rationale: 'Permite explicar el mecanismo del problema, evidencia (Córtex) y construir autoridad.'
    },
    copywritingAuthors: [
      'Jürgen Klarić (Justificación Córtex Intercalada & Metáforas)',
      'Eugene Schwartz (Doble Mecanismo: Fracaso + Solución)',
      'Dan & Chip Heath (Especificidad Numérica/Temporal)',
      '@mati.boxx (Respuesta experta al ser más querido)'
    ],
    copywritingDirectives:
      'Redacta en español neutro (tuteo estándar; PROHIBIDO voseo argentino). Abre con la perspectiva de asesor honesto (@mati.boxx) sin tono vendedor. Aplica el Doble Mecanismo de Eugene Schwartz: primero explica el Mecanismo del Fracaso (por qué lo tradicional falla sin culpar al usuario) usando "Pero el problema es que...", luego entrega 1 dato lógico o científico para el Córtex traducido a una metáfora visual simple (Klarić + Heath).',
    hookTemplates: [
      '¿Por qué falla casi todo lo que pruebas para [problema]?',
      'Lo mejor que puedes hacer si quieres cuidar [área] con criterio real es entender esto.',
      'La verdad que casi nadie explica sobre [ingrediente/hábito] y su absorción.',
      'Si me preguntas como amigo por qué no ves cambios en [tema], es por esto.'
    ],
    ctaGuidance: 'CTA de consideración / lead: "Comenta la palabra GUÍA abajo y te paso el protocolo completo paso a paso."',
    toneGuidance: 'Estructurado, sereno, didáctico, con 1 cifra/mecanismo claro en lenguaje cotidiano y cero tecnicismos áridos.',
    brandWeight: 'Expresa Misión, Visión, Pilares Narrativos y Mecanismo Único respaldado.'
  },
  {
    id: 'conversion',
    name: 'Conversión / Ads',
    subtitle: 'Venta Directa y Respuesta Directa',
    description:
      'Convierte atención en ventas o leads atacando un dolor específico, revelando la solución, resolviendo objeciones y llamando a la acción.',
    defaultStructureId: '3.1',
    alternativeStructureIds: ['3.3'],
    defaultFormatId: '2.11',
    recommendedFormatIds: ['2.11', '2.1', '2.12', '2.3', '2.6'],
    attentionElementIds: ['4.4', '4.5', '4.2'],
    recommendedTemplateCategories: ['motion', 'explainer'],
    durationRange: {
      min: 28,
      sweetSpot: 35,
      max: 48,
      label: '28–48s (Ideal ~35s)',
      rationale: 'Recorrido completo Reptil → Límbico → Córtex + Mecanismo Único + CTA con oportunidad.'
    },
    copywritingAuthors: [
      'Jürgen Klarić (3 Cerebros: Reptil → Límbico → Córtex + 10 Códigos Reptiles + Verbos de Acción)',
      '@mati.boxx (Filtro Anti-Vendedor + CTA de Oportunidad/Escasez)',
      'Alex Hormozi (Callout de Dolor + Stack de Valor)',
      'Eugene Schwartz (Mecanismo Único)'
    ],
    copywritingDirectives:
      'Redacta en español neutro (tuteo estándar; PROHIBIDO voseo argentino). PROHIBIDO abrir con "Mira lo que te traigo" o "Tenemos promo". Recorrido estricto: Escena 1 (Reptil <=3s) activa Seguridad/Control/Protección con recomendación de amigo; Escena 2 (Límbico) agita el dolor sensorial diario; Escena 3 (Córtex + Schwartz) introduce "Pero cuando aplicas [Mecanismo Único]..." con Verbos de Acción (proteger, activar, sostener) y contraste binario; Escena 4 (CTA @mati.boxx) ofrece oportunidad/beneficio concreto cumpliendo políticas de Meta.',
    hookTemplates: [
      'Si todavía sufres [dolor concreto], deja de probar parches y mira esto.',
      'Lo mejor que puedes elegir hoy si buscas [resultado real] sin complicarte la rutina.',
      'El detalle oculto que separa lo superficial de lo que tu cuerpo sí asimila.',
      'Si hoy tuviera que resolver [dolor] con una sola rutina diaria, elegiría esta.'
    ],
    ctaGuidance: 'CTA de oportunidad (@mati.boxx): "De esto que te mostré, si lo pides hoy desde el botón de abajo sumas [beneficio/envío]."',
    toneGuidance: 'Persuasivo pero cercano (cero televentas), con verbos de acción, contraste claro y 100% compatible con Meta Ads.',
    brandWeight: 'Dolor agudo + Mecanismo Único del producto/servicio + Reglas de cumplimiento + CTA.'
  }
];

const FORMAT_OBJECTIVE_MAP = {};
for (const bp of OBJECTIVE_BLUEPRINTS) {
  for (const fmtId of bp.recommendedFormatIds) {
    if (!FORMAT_OBJECTIVE_MAP[fmtId]) FORMAT_OBJECTIVE_MAP[fmtId] = [];
    if (!FORMAT_OBJECTIVE_MAP[fmtId].includes(bp.id)) {
      FORMAT_OBJECTIVE_MAP[fmtId].push(bp.id);
    }
  }
}

export const INDUSTRY_TOPIC_CATALOG = [
  {
    id: 'wellness-health',
    name: 'Bienestar, Salud Integral y Vida Saludable',
    description: 'Contenido educativo amplio sobre hábitos cotidianos, longevidad, descanso, piel y nutrición basada en evidencia.',
    activeTopics: [
      'Sueño y descanso reparador',
      'Energía celular y fatiga diaria',
      'Piel, colágeno y firmeza Inside-Out',
      'Salud digestiva, microbiota e inflamación',
      'Articulaciones, movilidad y longevidad activa',
      'Lectura de etiquetas y biodisponibilidad',
      'Gestión del estrés urbano y hábitos cotidianos',
      'Mitos vs. ciencia en suplementación y nutrición'
    ],
    notRecommendedTopics: [
      'Rutinas extremas de fisicoculturismo',
      'Dietas restrictivas radicales',
      'Diagnósticos clínicos o patologías médicas',
      'Procedimientos estéticos invasivos',
      'Noticias médicas alarmistas'
    ]
  },
  {
    id: 'skincare-beauty',
    name: 'Skincare, Dermocosmética y Cuidado Personal',
    description: 'Cuidado facial, activos tópicos vs. nutrición profunda, rutina diaria y protección cutánea.',
    activeTopics: [
      'Activos cosméticos con evidencia (retinol, vitamina C, niacinamida)',
      'Barrera cutánea e hidratación real',
      'Cuidado Inside-Out vs. soluciones superficiales',
      'Protección solar y fotoenvejecimiento diario',
      'Errores comunes al armar rutinas de skincare',
      'Mitos de belleza viral vs. criterio científico'
    ],
    notRecommendedTopics: [
      'Cirugías y medicina estética invasiva',
      'Promesas de rejuvenecimiento instantáneo',
      'Recetas caseras abrasivas (limón, bicarbonato)'
    ]
  },
  {
    id: 'fitness-performance',
    name: 'Fitness, Entrenamiento y Rendimiento Deportivo',
    description: 'Fuerza funcional, movilidad, recuperación muscular, prevención de desgaste y hábitos activos.',
    activeTopics: [
      'Entrenamiento de fuerza y longevidad',
      'Recuperación muscular y cuidado articular',
      'Movilidad cotidiana y pausas activas',
      'Proteína, hidratación y rendimiento sostenible',
      'Errores técnicos frecuentes al entrenar'
    ],
    notRecommendedTopics: [
      'Uso de fármacos o esteroides anabólicos',
      'Retos extremos sin progresión ni descanso',
      'Cultura de sobreentrenamiento tóxico'
    ]
  },
  {
    id: 'nutrition-cooking',
    name: 'Nutrición Práctica y Alimentación Consciente',
    description: 'Lectura de etiquetas, densidad nutricional, saciedad, energía estable y cocina simple diaria.',
    activeTopics: [
      'Lectura real de etiquetas en el supermercado',
      'Picos de glucosa y energía estable',
      'Proteína y micronutrientes clave en el día',
      'Ultraprocesados ocultos en productos fitness',
      'Mitos sobre ayuno, grasas y carbohidratos'
    ],
    notRecommendedTopics: [
      'Dietas milagro restrictivas de pocas calorías',
      'Demonización absoluta de grupos de alimentos',
      'Prescripción nutricional para enfermedades'
    ]
  },
  {
    id: 'mindset-psychology',
    name: 'Salud Mental, Psicología y Hábitos',
    description: 'Gestión del estrés, regulación emocional, enfoque, neurociencia cotidiana y hábitos sostenibles.',
    activeTopics: [
      'Regulación del sistema nervioso y estrés diario',
      'Ciencia de los hábitos sostenibles',
      'Higiene digital y fatiga por pantallas',
      'Rutinas de mañana y descanso mental',
      'Psicología práctica de la constancia'
    ],
    notRecommendedTopics: [
      'Diagnósticos psiquiátricos o clínicos',
      'Positivismo tóxico y frases vacías',
      'Consejos terapéuticos sustitutivos de terapia'
    ]
  },
  {
    id: 'business-marketing',
    name: 'Negocios, Emprendimiento y Marketing Digital',
    description: 'Contenido orgánico, marca personal, retención en video corto, posicionamiento y ventas consultivas.',
    activeTopics: [
      'Ganchos y psicología de retención en Reels',
      'Estrategia de contenido orgánico vs. anuncios',
      'Construcción de autoridad y marca personal',
      'Errores comunes al vender en redes sociales',
      'Casos reales y desglose de campañas'
    ],
    notRecommendedTopics: [
      'Promesas de dinero rápido sin trabajo',
      'Esquemas de ingresos garantizados',
      'Tácticas de spam o compra de seguidores'
    ]
  },
  {
    id: 'tech-productivity',
    name: 'Tecnología, IA y Productividad',
    description: 'Automatización de flujos, herramientas prácticas de IA, sistemas personales y ahorro de tiempo.',
    activeTopics: [
      'Flujos de automatización práctica con IA',
      'Herramientas de productividad sin fricción',
      'Prompts y sistemas para ahorrar horas semanales',
      'Análisis crítico de novedades tecnológicas'
    ],
    notRecommendedTopics: [
      'Hype vacío de herramientas sin uso real',
      'Noticias pasajeras sin aplicación práctica',
      'Tutoriales excesivamente técnicos para audiencia fría'
    ]
  }
];

export const OBJECTIVE_MIX_PRESETS = [
  {
    id: 'zero-account',
    name: 'Cuenta desde Cero (Recomendado Día 1)',
    description: '80% alcance viral amplio + 20% autoridad científica. 0% venta directa hasta construir comunidad.',
    awareness: 80,
    interaction: 0,
    authority: 20,
    conversion: 0
  },
  {
    id: 'organic-only',
    name: 'Solo Contenido Orgánico',
    description: 'Crecimiento, debate en comentarios y educación de valor sin anuncios de venta.',
    awareness: 65,
    interaction: 15,
    authority: 20,
    conversion: 0
  },
  {
    id: 'balanced-funnel',
    name: 'Embudo Completo Equilibrado',
    description: 'Ideal cuando la cuenta ya tiene tracción y combina alcance, autoridad y conversión.',
    awareness: 50,
    interaction: 10,
    authority: 20,
    conversion: 20
  },
  {
    id: 'ads-only',
    name: 'Solo Anuncios / Conversión Directa',
    description: '100% enfocado en respuesta directa para productos o servicios del catálogo.',
    awareness: 0,
    interaction: 0,
    authority: 0,
    conversion: 100
  }
];

function cleanLatexArrows(str = '') {
  return String(str)
    .replace(/\$\$/g, '')
    .replace(/\\text\{([^}]+)\}/g, '$1')
    .replace(/\\longrightarrow/g, '→')
    .replace(/\\rightarrow/g, '→')
    .trim();
}

function parseLibraryMarkdown() {
  if (cachedBundle) return cachedBundle;

  if (!fs.existsSync(FORMATS_MD_PATH)) {
    cachedBundle = {
      formats: [],
      narrativeStructures: [],
      attentionElements: [],
      objectiveBlueprints: OBJECTIVE_BLUEPRINTS,
      industryCatalog: INDUSTRY_TOPIC_CATALOG,
      objectiveMixPresets: OBJECTIVE_MIX_PRESETS
    };
    return cachedBundle;
  }

  const content = fs.readFileSync(FORMATS_MD_PATH, 'utf-8');

  // 1. Parse Section 2: Formats (2.1 - 2.16)
  const section2Text = content.split(/\n## 3\./)[0] || content;
  const formatSections = section2Text.split(/\n(?=### 2\.)/);
  const formats = [];

  const icons = {
    'Pantalla dividida': 'Columns2',
    'Pantalla verde': 'Layers',
    'Conferencia breve': 'Mic2',
    'Narrado': 'Volume2',
    'Cine': 'Film',
    'Storytelling visual': 'Sparkles',
    'Experimento social': 'Users',
    'Conflicto situacional': 'Flame',
    'Cajita de preguntas (polémica)': 'HelpCircle',
    'Dinamismo': 'Zap',
    'Comparación': 'GitCompare',
    'Diálogo': 'MessageSquare',
    'Trivial': 'BrainCircuit',
    'The Office': 'Smile',
    'Lo-Fi': 'Smartphone',
    'Detrás de cámaras': 'Video'
  };

  for (const sec of formatSections) {
    if (!sec.startsWith('### 2.')) continue;

    const firstLineEnd = sec.indexOf('\n');
    const header = sec.slice(0, firstLineEnd).trim().replace(/^###\s*/, '');
    const idMatch = header.match(/^2\.(\d+)\s*(.*)$/);
    if (!idMatch) continue;

    const id = `2.${idMatch[1]}`;
    const title = idMatch[2].trim();
    const body = sec.slice(firstLineEnd).trim();

    let whatIsIt = '';
    const whatMatch = body.match(/####\s*¿Qué es (?:el|este) formato\?([\s\S]*?)(?=####|$)/i);
    if (whatMatch) {
      whatIsIt = whatMatch[1].replace(/[*_#]/g, '').trim().split('\n')[0];
    }

    let whyItWorks = '';
    const whyMatch =
      body.match(/####\s*Elementos adictivos[\s\S]*?(?=####|\n---|$)/i) ||
      body.match(/####\s*Elementos que hacen[\s\S]*?(?=####|\n---|$)/i) ||
      body.match(/####\s*¿Por qué funciona[\s\S]*?(?=####|\n---|$)/i);
    if (whyMatch) {
      whyItWorks = whyMatch[0].replace(/####.*?\n/, '').trim();
    }

    let category = 'Retención Visual';
    if (['Conferencia breve', 'Narrado', 'Cine', 'Storytelling visual'].includes(title)) {
      category = 'Autoridad y Narrativa';
    } else if (['Experimento social', 'Conflicto situacional', 'Cajita de preguntas (polémica)'].includes(title)) {
      category = 'Interacción y Polarización';
    } else if (['Dinamismo', 'Comparación', 'Diálogo'].includes(title)) {
      category = 'Comparación y Ritmo';
    } else if (['The Office', 'Lo-Fi', 'Detrás de cámaras'].includes(title)) {
      category = 'Humanización y Comedia';
    }

    formats.push({
      id,
      title,
      category,
      icon: icons[title] || 'Play',
      summary: whatIsIt || 'Formato de alto impacto validado para retención en redes sociales.',
      whyItWorks: whyItWorks || 'Alineación instantánea entre gancho visual y ritmo auditivo.',
      recommendedObjectives: FORMAT_OBJECTIVE_MAP[id] || ['awareness'],
      rawContent: body
    });
  }

  // 2. Parse Section 3: Narrative Structures (3.1 - 3.5)
  const sec3Start = content.indexOf('## 3.');
  const sec4Start = content.indexOf('## 4.');
  const section3Text = sec3Start >= 0 ? content.slice(sec3Start, sec4Start >= 0 ? sec4Start : undefined) : '';
  const structureBlocks = section3Text.split(/\n(?=### 3\.)/);
  const structureMetadata = {
    '3.1': {
      recommendedObjectives: ['conversion'],
      summary: 'Flujo clásico de respuesta directa: captura atención en <=3s, despierta interés, genera deseo y cierra con acción clara.',
      steps: ['Atención (Hook)', 'Interés (Dolor/Contexto)', 'Deseo (Mecanismo/Beneficio)', 'Acción (CTA Directo)']
    },
    '3.2': {
      recommendedObjectives: ['interaction', 'awareness'],
      summary: 'Conecta por identificación cotidiana, desarrolla una historia con conflicto y giro, y planta la idea central o pregunta.',
      steps: ['Identificación (Dolor/Cotidiano)', 'Historia (Conflicto + Giro)', 'Contenido (Insight/Conversación)']
    },
    '3.3': {
      recommendedObjectives: ['awareness', 'conversion', 'authority'],
      summary: 'Muestra el error intuitivo que comete la mayoría, revela el punto de giro y enseña la forma correcta y el cambio.',
      steps: ['Conflicto + Forma Incorrecta', 'Proceso de Giro (Revelación)', 'Forma Correcta', 'Cambio / Resultado']
    },
    '3.4': {
      recommendedObjectives: ['awareness', 'interaction', 'authority'],
      summary: 'Inicia con un caso externo no egocéntrico (Él), pasa a la reflexión propia (Yo), conecta con el espectador (Tú) y proyecta el futuro.',
      steps: ['Él (Caso o Referencia Externa)', 'Yo (Reflexión de la Marca)', 'Tú (Puente a la Audiencia)', 'Futuro (Proyección y Cierre)']
    },
    '3.5': {
      recommendedObjectives: ['authority'],
      summary: 'Toma un conflicto universal o fenómeno conocido, expone resultados concretos, desglosa 3 motivos lógicos y cierra con una moral.',
      steps: ['Conflicto Universal', 'Resultados / Evidencia', '3 Motivos Clave', 'Moral de la Historia']
    }
  };

  const narrativeStructures = [];
  for (const blk of structureBlocks) {
    if (!blk.startsWith('### 3.')) continue;
    const firstLineEnd = blk.indexOf('\n');
    const rawHeader = blk.slice(0, firstLineEnd).trim().replace(/^###\s*/, '');
    const idMatch = rawHeader.match(/^3\.(\d+)\s*(.*)$/);
    if (!idMatch) continue;

    const id = `3.${idMatch[1]}`;
    const title = cleanLatexArrows(idMatch[2]);
    const body = cleanLatexArrows(blk.slice(firstLineEnd).trim());
    const meta = structureMetadata[id] || {
      recommendedObjectives: ['awareness'],
      summary: body.split('\n')[0] || title,
      steps: []
    };

    narrativeStructures.push({
      id,
      title,
      recommendedObjectives: meta.recommendedObjectives,
      summary: meta.summary,
      steps: meta.steps,
      rawContent: body
    });
  }

  // 3. Parse Section 4: Attention Elements (4.1 - 4.6)
  const sec5Start = content.indexOf('## 5.');
  const section4Text = sec4Start >= 0 ? content.slice(sec4Start, sec5Start >= 0 ? sec5Start : undefined) : '';
  const elementBlocks = section4Text.split(/\n(?=### 4\.)/);
  const attentionElements = [];

  for (const blk of elementBlocks) {
    if (!blk.startsWith('### 4.')) continue;
    const firstLineEnd = blk.indexOf('\n');
    const rawHeader = blk.slice(0, firstLineEnd).trim().replace(/^###\s*/, '');
    const idMatch = rawHeader.match(/^4\.(\d+)\s*(.*)$/);
    if (!idMatch) continue;

    const id = `4.${idMatch[1]}`;
    const title = cleanLatexArrows(idMatch[2]);
    const body = cleanLatexArrows(blk.slice(firstLineEnd).trim());
    const summaryLine = body
      .split('\n')
      .map((l) => l.replace(/^[>*\-\s]+/, '').trim())
      .find((l) => l && !l.startsWith('Tarjeta de origen') && !l.startsWith('Referencias')) || title;

    attentionElements.push({
      id,
      title,
      summary: summaryLine,
      rawContent: body
    });
  }

  cachedBundle = {
    formats,
    narrativeStructures,
    attentionElements,
    objectiveBlueprints: OBJECTIVE_BLUEPRINTS,
    industryCatalog: INDUSTRY_TOPIC_CATALOG,
    objectiveMixPresets: OBJECTIVE_MIX_PRESETS
  };
  return cachedBundle;
}

export function getViralFormats() {
  return parseLibraryMarkdown().formats;
}

export function getNarrativeStructures() {
  return parseLibraryMarkdown().narrativeStructures;
}

export function getAttentionElements() {
  return parseLibraryMarkdown().attentionElements;
}

export function getObjectiveBlueprints() {
  return OBJECTIVE_BLUEPRINTS;
}

export function getIndustryCatalog() {
  return INDUSTRY_TOPIC_CATALOG;
}

export function getObjectiveMixPresets() {
  return OBJECTIVE_MIX_PRESETS;
}

export function getObjectiveBlueprint(objectiveId = 'awareness') {
  return OBJECTIVE_BLUEPRINTS.find((b) => b.id === objectiveId) || OBJECTIVE_BLUEPRINTS[0];
}

export function getLibraryBundle() {
  return parseLibraryMarkdown();
}

function formatMMSS(sec = 0) {
  const s = Math.max(0, Math.round(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

function clipCleanPhrase(text = '', maxWords = 8) {
  const cleaned = String(text || '').replace(/[.!?]+$/, '').trim();
  if (!cleaned) return '';
  const words = cleaned.split(/\s+/).filter(Boolean);
  return words.slice(0, maxWords).join(' ').replace(/[,;:\-]+$/, '');
}

export function recommendDurationForVideo({
  objective = 'awareness',
  formatId = '',
  sourceType = '',
  sourceSummary = '',
  preferredDuration = null
} = {}) {
  const bp = getObjectiveBlueprint(objective);
  const range = bp.durationRange || {
    min: 20,
    sweetSpot: 30,
    max: 38,
    label: '20–38s (Ideal ~30s)',
    rationale: 'Ritmo ágil de retención en video corto.'
  };

  const hasManualOverride =
    preferredDuration !== null &&
    preferredDuration !== undefined &&
    preferredDuration !== '' &&
    String(preferredDuration).toLowerCase() !== 'auto' &&
    Number(preferredDuration) > 0;

  if (hasManualOverride) {
    const manualSec = Math.max(10, Math.min(180, Math.round(Number(preferredDuration))));
    return {
      targetDurationSeconds: manualSec,
      min: range.min,
      sweetSpot: range.sweetSpot,
      max: range.max,
      label: range.label,
      rationale: range.rationale,
      isManualOverride: true
    };
  }

  let rec = range.sweetSpot;
  const cleanSummary = String(sourceSummary || '').trim();
  const isComplexSource = sourceType === 'pubmed' || formatId === '2.3' || cleanSummary.length > 220;
  const isQuickFormat = formatId === '2.9' || formatId === '2.11';

  if (sourceType === 'pubmed' && formatId === '2.3') {
    rec += 12;
  } else if (isComplexSource) {
    rec += 12;
  } else if (isQuickFormat) {
    rec -= 4;
  }

  const clamped = Math.max(range.min, Math.min(range.max, Math.round(rec)));
  return {
    targetDurationSeconds: clamped,
    min: range.min,
    sweetSpot: range.sweetSpot,
    max: range.max,
    label: range.label,
    rationale: range.rationale,
    isManualOverride: false
  };
}

export function computeScaledSceneDurations(targetDuration = 30) {
  const safeTarget = Math.max(10, Math.min(180, Math.round(Number(targetDuration) || 30)));
  if (safeTarget === 40) {
    return [3, 12, 15, 10];
  }
  const d1 = safeTarget <= 20 ? 2 : 3;
  const rem = Math.max(6, safeTarget - d1);
  let d2 = Math.max(2, Math.round(rem * 0.3243));
  let d3 = Math.max(2, Math.round(rem * 0.4054));
  if (d1 + d2 + d3 > safeTarget - 2) {
    d3 = Math.max(2, safeTarget - d1 - d2 - 2);
    if (d1 + d2 + d3 > safeTarget - 2) {
      d2 = Math.max(2, safeTarget - d1 - d3 - 2);
    }
  }
  const d4 = Math.max(2, safeTarget - d1 - d2 - d3);
  return [d1, d2, d3, d4];
}

function applyDurationsAndMetrics(rawScenes, durations) {
  let cursor = 0;
  return rawScenes.map((scene, idx) => {
    const dur = Math.max(2, Number(durations[idx]) || 4);
    const start = cursor;
    cursor += dur;
    const wordsCount = (scene.voiceover || '').trim().split(/\s+/).filter(Boolean).length;
    const wps = dur > 0 ? Number((wordsCount / dur).toFixed(1)) : 2.5;
    return {
      ...scene,
      timeRange: `${formatMMSS(start)} - ${formatMMSS(cursor)}`,
      durationSeconds: dur,
      wordsCount,
      wps
    };
  });
}

/**
 * Generates preconfigured scenes in Stage 2 based on Objective + Narrative Structure (3.1 - 3.5)
 * with adaptive duration by objective (~22s Interaction, ~30s Awareness, ~35s Conversion, ~45s Authority)
 * and multi-author copywriting structure (@mati.boxx + Klarić + Kallaway + Schwartz + Berger + Van Edwards).
 */
export function buildDefaultScenesForBlueprint({
  objective = 'awareness',
  narrativeStructureId,
  formatId = '',
  subjectName = 'la marca',
  uniqueMechanism = '',
  mainPain = '',
  commonEnemy = '',
  coreMessage = '',
  targetDuration = null
}) {
  const bp = getObjectiveBlueprint(objective);
  const structId = narrativeStructureId || bp.defaultStructureId;
  const subject = subjectName || 'nuestra marca';
  const mech = clipCleanPhrase(uniqueMechanism, 14) || `el enfoque práctico de ${subject}`;
  const pain = clipCleanPhrase(mainPain, 10) || 'seguir probando parches que no van a la raíz';
  const enemy = clipCleanPhrase(commonEnemy, 12) || 'los consejos superficiales y fórmulas de relleno';
  const durationInfo = recommendDurationForVideo({
    objective,
    formatId,
    preferredDuration: targetDuration
  });
  const durations = computeScaledSceneDurations(durationInfo.targetDurationSeconds);

  const ctaByObj = {
    awareness: `Envíale este video a quien siempre cae en esto y guárdalo para aplicarlo hoy.`,
    interaction: `Cuéntame en 2 palabras abajo: ¿eres del equipo que ya lo probó o recién te enteras?`,
    authority: `Comenta la palabra GUÍA abajo y te paso el protocolo completo paso a paso.`,
    conversion: `De esto que te mostré, si lo pides hoy desde el botón de abajo sumas el beneficio de bienvenida con ${subject}.`
  };

  if (structId === '3.1') {
    // AIDA Universal (Conversión: Reptil -> Límbico -> Córtex -> Oportunidad @mati.boxx)
    return applyDurationsAndMetrics(
      [
        {
          id: 'scene-1',
          sectionType: 'hook',
          name: 'Atención Reptil (Hook <= 3s)',
          visual: 'Titular de contraste en pantalla (3-5 palabras) + corte inmediato',
          voiceover: `Si todavía sufres ${pain.toLowerCase()}, deja de probar parches y mira esto.`,
          sfx: 'uisfx/zen/snap.mp3'
        },
        {
          id: 'scene-2',
          sectionType: 'problem',
          name: 'Interés Límbico (Dolor + Pero...)',
          visual: 'Split-screen contrastando la rutina superficial vs. frustración real',
          voiceover: `El problema es que casi todo se queda en ${enemy.toLowerCase()}, por eso sigues gastando energía sin proteger ni recuperar lo que tu cuerpo necesita.`,
          sfx: 'uisfx/zen/warning.mp3'
        },
        {
          id: 'scene-3',
          sectionType: 'solution',
          name: 'Deseo Córtex (Mecanismo Único)',
          visual: `Demostración visual de ${subject} y su mecanismo bioasimilable`,
          voiceover: `Pero cuando activas ${mech.toLowerCase()} dentro de tu rutina diaria con ${subject}, dejas de tapar síntomas y empiezas a sostener cambios reales desde adentro.`,
          sfx: 'uisfx/zen/success.mp3'
        },
        {
          id: 'scene-4',
          sectionType: 'cta',
          name: 'Acción (CTA de Oportunidad)',
          visual: objective === 'conversion' ? 'Tarjeta de oferta/producto + botón animado con cursor' : 'Cierre limpio de marca con llamado suave',
          voiceover: ctaByObj[objective] || ctaByObj.conversion,
          sfx: 'uisfx/zen/purchase.mp3'
        }
      ],
      durations
    );
  }

  if (structId === '3.2') {
    // I.H.C. (Interacción: Efecto Espejo -> Dilema Pero/Por eso -> Baja Fricción)
    return applyDurationsAndMetrics(
      [
        {
          id: 'scene-1',
          sectionType: 'hook',
          name: 'Identificación Espejo (Hook <= 3s)',
          visual: 'Texto tipo dilema cotidiano en primer plano',
          voiceover: `¿A ti también te pasa que sientes ${pain.toLowerCase()}?`,
          sfx: 'uisfx/zen/snap.mp3'
        },
        {
          id: 'scene-2',
          sectionType: 'problem',
          name: 'Historia (Conflicto + Pero...)',
          visual: 'Escenas cotidianas rápidas contrastando dos posturas',
          voiceover: `Antes pensábamos que bastaba con ${enemy.toLowerCase()}, pero en el día a día te das cuenta de que nada cambia hasta que miras la causa real.`,
          sfx: 'uisfx/zen/warning.mp3'
        },
        {
          id: 'scene-3',
          sectionType: 'solution',
          name: 'Contenido (Insight Compartible)',
          visual: 'Idea central animada alineada al Por Qué de la marca',
          voiceover: coreMessage || `Por eso cuando priorizas ${mech.toLowerCase()} en hábitos diarios simples, la rutina por fin se vuelve sostenible.`,
          sfx: 'uisfx/zen/success.mp3'
        },
        {
          id: 'scene-4',
          sectionType: 'cta',
          name: 'Cierre Baja Fricción (CTA)',
          visual: 'Cajita de pregunta / invitación a votar A vs B',
          voiceover: ctaByObj[objective] || ctaByObj.interaction,
          sfx: 'uisfx/zen/toggle-on.mp3'
        }
      ],
      durations
    );
  }

  if (structId === '3.4') {
    // Él, Yo, Tú y el Futuro (Moneda Social + Triggers cotidianos)
    return applyDurationsAndMetrics(
      [
        {
          id: 'scene-1',
          sectionType: 'hook',
          name: 'Él (Caso Externo / Hook <= 3s)',
          visual: 'Mito común o escena cotidiana en pantalla (3-5 palabras)',
          voiceover: `El 80% sigue cayendo en ${enemy.toLowerCase()} sin saber esto.`,
          sfx: 'uisfx/zen/snap.mp3'
        },
        {
          id: 'scene-2',
          sectionType: 'problem',
          name: 'Yo (Giro Pero/Por eso)',
          visual: 'Declaración de postura / pizarra o tarjeta editorial',
          voiceover: `Pero cuando miras de cerca cómo funciona en realidad, entiendes por qué las modas rápidas fracasan frente a ${mech.toLowerCase()}.`,
          sfx: 'uisfx/zen/toggle-on.mp3'
        },
        {
          id: 'scene-3',
          sectionType: 'solution',
          name: 'Tú (Puente Sensorial)',
          visual: 'Conexión directa con un momento concreto del día',
          voiceover: `Por eso, si hoy notas ${pain.toLowerCase()}, ajustar tu hábito diario desde adentro con criterio claro cambia por completo cómo te sientes.`,
          sfx: 'uisfx/zen/success.mp3'
        },
        {
          id: 'scene-4',
          sectionType: 'cta',
          name: 'Futuro (CTA por Vínculo)',
          visual: 'Escena aspiracional limpia + cierre',
          voiceover: ctaByObj[objective] || ctaByObj.awareness,
          sfx: 'uisfx/zen/purchase.mp3'
        }
      ],
      durations
    );
  }

  if (structId === '3.5') {
    // Análisis Estratégico (Autoridad: Asesor honesto + Mecanismo del Fracaso + Córtex)
    return applyDurationsAndMetrics(
      [
        {
          id: 'scene-1',
          sectionType: 'hook',
          name: 'Conflicto Universal (Hook <= 3s)',
          visual: 'Dato numérico o pregunta de asesor honesto en pantalla',
          voiceover: `¿Por qué falla casi todo lo que pruebas para ${pain.toLowerCase()}?`,
          sfx: 'uisfx/zen/snap.mp3'
        },
        {
          id: 'scene-2',
          sectionType: 'problem',
          name: 'Mecanismo del Fracaso (Sin culpar)',
          visual: 'Gráfico comparativo o diapositiva tipo Conferencia Breve',
          voiceover: `No es falta de constancia tuya: la mayoría se queda en ${enemy.toLowerCase()}, pero el problema real está en que tu cuerpo no logra asimilarlo.`,
          sfx: 'uisfx/zen/warning.mp3'
        },
        {
          id: 'scene-3',
          sectionType: 'solution',
          name: 'Los 3 Pilares (Córtex + Metáfora)',
          visual: `Desglose visual en 3 bloques claros`,
          voiceover: `Por eso el cambio empieza por entender qué bloquea la absorción, activar ${mech.toLowerCase()} y sostener 1 hábito diario medible junto a ${subject}.`,
          sfx: 'uisfx/zen/success.mp3'
        },
        {
          id: 'scene-4',
          sectionType: 'cta',
          name: 'Moral y Lead Sutil (CTA)',
          visual: 'Resumen de tesis + llamado a comentar palabra clave',
          voiceover: ctaByObj[objective] || ctaByObj.authority,
          sfx: 'uisfx/zen/purchase.mp3'
        }
      ],
      durations
    );
  }

  // Default 3.3: Forma Incorrecta vs. Forma Correcta (Recomendación de amigo + Pero/Por eso + Moneda Social)
  return applyDurationsAndMetrics(
    [
      {
        id: 'scene-1',
        sectionType: 'hook',
        name: 'Conflicto Diario (Hook <= 3s)',
        visual: 'Titular corto de choque (3-5 palabras) + contraste visual',
        voiceover: `Lo mejor que puedes cambiar hoy si quieres evitar ${pain.toLowerCase()}.`,
        sfx: 'uisfx/zen/snap.mp3'
      },
      {
        id: 'scene-2',
        sectionType: 'problem',
        name: 'Agitación (Forma Incorrecta + Pero...)',
        visual: 'Lado izquierdo: error cotidiano común y por qué falla',
        voiceover: `Casi todo el mundo insiste con ${enemy.toLowerCase()}, pero el problema es que se queda en la superficie y el desgaste vuelve cada semana.`,
        sfx: 'uisfx/zen/warning.mp3'
      },
      {
        id: 'scene-3',
        sectionType: 'solution',
        name: 'Mecanismo + Forma Correcta (Por eso...)',
        visual: `Lado derecho: revelación visual de ${mech}`,
        voiceover: `Por eso, cuando activas ${mech.toLowerCase()} con un hábito cotidiano simple que tu cuerpo sí asimila, el resultado empieza a sostenerse desde adentro.`,
        sfx: 'uisfx/zen/success.mp3'
      },
      {
        id: 'scene-4',
        sectionType: 'cta',
        name: 'Salida y Cierre (CTA)',
        visual: 'Resultado visual + CTA acorde al objetivo',
        voiceover: ctaByObj[objective] || ctaByObj.awareness,
        sfx: 'uisfx/zen/purchase.mp3'
      }
    ],
    durations
  );
}
