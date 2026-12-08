import { getActivePrompts } from './settingsService.js';
import {
  getObjectiveBlueprint,
  getAttentionElements,
  recommendDurationForVideo
} from './formatsService.js';
import {
  LEARNING_PHASES,
  getLearningMemory,
  applyConsolidationBatch,
  getPromptMemoryBlock,
  getTemplateRoleStats
} from './learningMemoryService.js';
import {
  getRemotionSceneTemplates,
  getElementTemplates
} from './remotionTemplateService.js';
import { getStyleBlueprints } from './styleBlueprintService.js';

function getApiKey() {
  return process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
}

function resolveModelCode(model = 'Gemini 4 Orchestrator', phase = 'execution') {
  const normalized = String(model || '').toLowerCase();
  if (normalized.includes('orchestrator')) {
    return phase === 'plan' ? 'gemini-4-argon' : 'gemini-4-hydrogen';
  }
  if (normalized.includes('argon')) return 'gemini-4-argon';
  if (normalized.includes('hydrogen')) return 'gemini-4-hydrogen';
  if (normalized.includes('3.8') && normalized.includes('flash')) return 'gemini-3.8-flash';
  if (normalized.includes('3.8') && normalized.includes('pro')) return 'gemini-4-argon';
  if (normalized.includes('flash lite') || normalized.includes('lite')) return 'gemini-3.8-flash';
  return 'gemini-4-hydrogen';
}

function mapThinkingLevel(reasoning = 'High', modelCode = 'gemini-4-hydrogen') {
  const lvl = String(reasoning || 'High').toLowerCase();
  if (lvl === 'low') return 'low';
  if (lvl === 'medium') return 'medium';
  if (lvl === 'xhigh') {
    return modelCode === 'gemini-4-hydrogen' ? 'xhigh' : 'high';
  }
  return 'high';
}

async function callGeminiApi({
  prompt,
  model = 'Gemini 4 Orchestrator',
  reasoning = 'High',
  phase = 'execution',
  responseMimeType = null
}) {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  const modelEndpoint = resolveModelCode(model, phase);
  const thinkingLevel = mapThinkingLevel(reasoning, modelEndpoint);

  const attemptRequest = async (endpoint, includeThinking = true, includeMime = true) => {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${endpoint}:generateContent?key=${apiKey}`;
    const generationConfig = {};
    if (includeThinking) {
      generationConfig.thinkingConfig = { thinkingLevel };
    }
    if (includeMime && responseMimeType) {
      generationConfig.responseMimeType = responseMimeType;
    }

    const body = {
      contents: [{ parts: [{ text: prompt }] }],
      ...(Object.keys(generationConfig).length > 0 ? { generationConfig } : {})
    };

    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    });

    if (!res.ok) {
      const errText = await res.text();
      return { ok: false, status: res.status, errText };
    }
    const data = await res.json();
    const parts = data.candidates?.[0]?.content?.parts || [];
    const textPart = parts.filter(p => typeof p.text === 'string' && !p.thought).map(p => p.text).join('') || parts[0]?.text || null;
    return { ok: true, text: textPart };
  };

  try {
    let result = await attemptRequest(modelEndpoint, true, Boolean(responseMimeType));
    // Retry cleanly if thinkingConfig or responseMimeType isn't supported on a model variant
    if (!result.ok && result.status === 400) {
      console.warn(`Gemini ${modelEndpoint} 400 with config, retrying plain:`, result.errText);
      result = await attemptRequest(modelEndpoint, false, false);
    }
    // Fallback to gemini-3.8-flash if preview model ID returns 404 for this API key
    if (!result.ok && result.status === 404 && modelEndpoint !== 'gemini-3.8-flash') {
      console.warn(`Gemini ${modelEndpoint} returned 404, falling back to gemini-3.8-flash`);
      result = await attemptRequest('gemini-3.8-flash', false, Boolean(responseMimeType));
    }
    if (!result.ok) {
      console.warn('Gemini API status not OK:', result.status, result.errText);
      return null;
    }
    return result.text || null;
  } catch (err) {
    console.warn('Gemini fetch error:', err.message);
    return null;
  }
}

/**
 * Multi-Model Orchestrator (Gemini 4 Argon Planner + Gemini 4 Hydrogen Executor)
 */
export async function runOrchestratedPrompt({
  prompt,
  model = 'Gemini 4 Orchestrator',
  reasoning = 'High',
  orchestrationGoal = 'Redacta contenido de video corto de alta retención sin repetir ideas ni violar reglas de marca.',
  expectJson = false
}) {
  const apiKey = getApiKey();
  if (!apiKey) return null;

  const { systemPrompt } = getActivePrompts();
  const basePrompt = systemPrompt?.content
    ? `DIRECTRICES DE SYSTEM PROMPT ACTIVO (${systemPrompt.name}):\n${systemPrompt.content}\n\n${prompt}`
    : prompt;

  const isOrchestrator = String(model || '').toLowerCase().includes('orchestrator');
  if (!isOrchestrator) {
    return callGeminiApi({
      prompt: basePrompt,
      model,
      reasoning,
      phase: 'execution',
      responseMimeType: expectJson ? 'application/json' : null
    });
  }

  // Phase 1: Gemini 4 Argon — Strategic & Structural Plan (low/medium effort for low latency)
  const planPrompt = `Actúa como Arquitecto Estratega (Planificador Gemini 4 Argon).
Objetivo del flujo: ${orchestrationGoal}

Analiza la solicitud y contexto completo abajo y entrega un PLAN CREATIVO BREVE (máx. 5 bullets concretos) aplicando el Sistema Maestro de Copywriting:
1. Filtro Anti-Vendedor (@mati.boxx) en el Hook (<=3s, máx 7–9 palabras): perspectiva del "ser más querido" / asesor honesto o Moneda Social según el objetivo (PROHIBIDO abrir con "Mira lo que te traigo", promos o tono televentas).
2. Progresión neurobiológica de Jürgen Klarić (Reptil en 0–3s -> Límbico dolor cotidiano -> Córtex 1 dato o fuente clínica verificable intercalada), usando verbos de acción, contrastes binarios y especificidad SIN categorías genéricas (Hermanos Heath: nunca dejes "hojas verdes", "vitaminas" o "minerales" sueltos; nombra alimentos o acciones exactas como espinaca, acelga, pimiento rojo o nueces).
3. Conectores causales de retención "Pero..." / "Por eso..." / "Lo curioso es que..." entre escenas (Kallaway, prohibido "Y además"), Puente de Ganancia Visible justo antes del CTA ("De esta forma mantendrás..., ayudando a prevenir...") para que el usuario sepa exactamente qué gana al aplicarlo y guardarlo en una situación real (ej. próxima ida al súper), respetando el rango adaptativo del objetivo y SIEMPRE en español neutro latinoamericano (tuteo estándar: tú, tienes, haces, sientes, miras — PROHIBIDO el voseo argentino/rioplatense como vos, podés, mirá, sentís, mandale, guardalo; y PROHIBIDO cortar frases).

SOLICITUD BASE:
${basePrompt.slice(0, 6000)}

Responde solo con los bullets del plan (no redactes el JSON final todavía).`;

  const plan = await callGeminiApi({
    prompt: planPrompt,
    model: 'Gemini 4 Orchestrator',
    reasoning: reasoning === 'XHigh' ? 'High' : 'Medium',
    phase: 'plan'
  });

  const executionPrompt = plan
    ? `${basePrompt}

---
DIRECTRICES DEL PLANIFICADOR (GEMINI 4 ARGON):
${plan.trim()}

Ejecuta ahora con máxima fluidez, español natural hablado (sin palabras cortadas ni "..." artificiales) y respetando exactamente el formato solicitado.`
    : basePrompt;

  // Phase 2: Gemini 4 Hydrogen — Fast High-Precision Execution
  return callGeminiApi({
    prompt: executionPrompt,
    model: 'Gemini 4 Orchestrator',
    reasoning,
    phase: 'execution',
    responseMimeType: expectJson ? 'application/json' : null
  });
}

/**
 * Copilot Conversational Chat per Topic in Stage 1
 */
export async function chatWithTopicCopilot({
  topic, // 'niches' | 'audiences' | 'pains' | 'rules'
  message,
  threadHistory = [],
  project,
  activeNicheId,
  model = 'Gemini 4 Orchestrator',
  reasoning = 'High'
}) {
  const brand = project?.brandStrategy || {};
  const productName = brand.productName || project?.name || 'Producto';
  const activeNiche = (brand.niches || []).find(n => n.id === activeNicheId) ||
                      (brand.niches || []).find(n => n.selected) ||
                      brand.niches?.[0];
  const nicheAudiences = (brand.audiences || []).filter(a => a.nicheId === activeNiche?.id);

  const topicPrompts = {
    message: `Eres un Arquitecto de Narrativa de Marca experto en el Círculo Dorado (El Por Qué) y Posicionamiento Estratégico Completo.
Tu objetivo es ayudar al usuario a definir la ESENCIA COMPLETA DE MARCA de "${productName}" ${brand.productDescription ? `(${brand.productDescription})` : ''}:
1. EL POR QUÉ (Causa Central): ¿Por qué existe la marca más allá de vender?
2. MENSAJE CENTRAL (Tesis Narrativa): La idea rectora de la que nacen los guiones.
3. MISIÓN & VISIÓN: Qué hace hoy la marca y qué transformación busca construir.
4. VALORES CENTRALES: 3 a 5 principios innegociables de la marca.
5. PERSONALIDAD & TONO DE VOZ: Cómo habla y se expresa la marca en video.
6. ENEMIGO COMÚN: Contra qué práctica, mito o solución mediocre lucha la marca.
7. PILARES NARRATIVOS: 3 a 5 verdades repetibles en sus videos.
Estado actual guardado: ${JSON.stringify(brand.brandMessage || {})}.
Haz preguntas incisivas o propón opciones claras para ping-ponear con el usuario hasta consolidar toda la identidad narrativa.`,

    radar: `Eres un Estratega de Crecimiento Orgánico y Arquitectura de Contenido Viral para Videos Cortos.
Tu objetivo es ayudar al usuario a calibrar el RUBRO GENERAL, las columnas de TOPICS ACTIVOS vs. TOPICS NO RECOMENDADOS, el MIX DE OBJETIVOS y la DURACIÓN IDEAL para "${productName}".
Configuración actual:
- Rubro general: ${brand.contentRadar?.industryName || 'Bienestar, Salud Integral y Vida Saludable'}
- Topics activos (prioritarios): ${JSON.stringify(brand.contentRadar?.activeTopics || [])}
- Topics no recomendados (en pausa, sin bloqueo): ${JSON.stringify(brand.contentRadar?.notRecommendedTopics || [])}
- Mix de objetivos actual: ${JSON.stringify(brand.contentRadar?.objectiveMix || { awareness: 80, interaction: 0, authority: 20, conversion: 0 })}
- Duración objetivo: ${brand.contentRadar?.targetDurationMode === 'fixed' ? `${brand.contentRadar?.targetDurationSeconds || 30}s fijos` : 'Adaptativa por objetivo (Interacción ~22s, Awareness ~30s, Conversión ~35s, Autoridad ~45s)'} | Cadencia: ${brand.contentRadar?.weeklyCadence || 7} videos/semana.
Ayuda a equilibrar temas amplios de alto alcance (para atraer audiencia fría aunque no mencionen un producto concreto) frente a topics que conviene dejar como "no recomendados" por políticas de Meta o por alejarse del criterio de la marca.`,

    niches: `Eres un Estratega de Posicionamiento de Mercado y Crecimiento Viral.
Tu objetivo es ayudar al usuario a identificar, segmentar y validar los distintos NICHOS / MERCADOS donde su producto "${productName}" puede competir con alta tracción.
Contexto actual de nichos guardados: ${JSON.stringify(brand.niches || [])}.
Guía al usuario haciendo preguntas estratégicas, sugiriendo mercados no evidentes y explicando por qué cada nicho requiere un ángulo y audiencias distintas.`,

    audiences: `Eres un Director Creativo experto en Psicología del Consumidor y Avatares de Venta.
Tu objetivo es definir las AUDIENCIAS OBJETIVO específicamente para el nicho "${activeNiche?.name || 'General'}" del producto "${productName}".
Nicho activo en foco: "${activeNiche?.name || 'General'}".
Audiencias ya guardadas para este nicho: ${JSON.stringify(nicheAudiences.map(a => a.name))}.
IMPORTANTE: Como cada nicho tiene sus propias audiencias, sugiere perfiles demográficos, estilos de vida y motivaciones de compra que pertenezcan exclusiva y coherentemente al nicho "${activeNiche?.name || 'General'}".`,

    pains: `Eres un Maestro en Copywriting y Detección de Dolores Viscerales (Pain Points).
Tu objetivo es identificar los DOLORES, FRUSTRACIONES Y MIEDOS más profundos para las audiencias del nicho "${activeNiche?.name || 'General'}" de "${productName}".
Nicho activo en foco: "${activeNiche?.name || 'General'}".
Audiencias de este nicho: ${JSON.stringify(nicheAudiences)}.
Ayuda al usuario a descubrir dolores concretos (no genéricos), situaciones cotidianas donde sufren el problema y objeciones emocionales para este nicho específico.`,

    rules: `Eres un Director de Marca y Especialista en Políticas de Meta Ads y TikTok Ads.
Tu objetivo es definir las REGLAS & CONSIDERACIONES obligatorias para los videos de "${productName}".
Reglas actuales: ${JSON.stringify(brand.rules || {})}.
Ayuda al usuario a definir:
1. Qué DEBE incluirse obligatoriamente (ingredientes clave, claims legales, tono, llamada a la acción).
2. Qué está PROHIBIDO (palabras baneadas en Meta/TikTok, promesas milagrosas, estilos que arruinan la reputación de la marca).`
  };

  const systemInstruction = topicPrompts[topic] || topicPrompts.niches;

  // Format conversational context
  const conversationContext = threadHistory.map(m => `${m.role === 'user' ? 'Usuario' : 'Estratega IA'}: ${m.content}`).join('\n');

  const fullPrompt = `${systemInstruction}

HISTORIAL DE LA CONVERSACIÓN:
${conversationContext}
Usuario: ${message}

Responde de forma concisa, inspiradora y estratégica en español. Si propones nuevos elementos (nichos, audiencias, dolores o reglas), enuméralos con claridad para que sean fáciles de extraer.`;

  const rawAnswer = await runOrchestratedPrompt({
    prompt: fullPrompt,
    model,
    reasoning,
    orchestrationGoal: `Asesorar estratégicamente al usuario en Etapa 1 (${topic}) para ${productName}.`
  });

  if (rawAnswer) {
    return {
      role: 'assistant',
      content: rawAnswer.trim()
    };
  }

  // Intelligent offline fallback
  const offlineFallbacks = {
    message: `Trabajemos el corazón narrativo de **${productName}** (El Por Qué):
1. **El Por Qué (Causa Central):** Creemos que las personas merecen soluciones transparentes, reales y basadas en evidencia, sin tener que conformarse con parches temporales ni promesas vacías.
2. **Mensaje Central:** *No se trata solo de usar ${productName}; se trata de recuperar el control diario con ciencia aplicada y constancia simple.*
3. **Pilares Narrativos:**
   - Verdad antes que hype (explicar el mecanismo real).
   - Hábitos simples que sí se pueden sostener cada día.
   - Calidad y absorción verificable por encima de ingredientes de relleno.

¿Este Por Qué representa la voz de tu marca o quieres que lo inclinemos hacia un ángulo más disruptivo, emocional o científico?`,

    niches: `Para **${productName}**, te sugiero atacar estos 3 nichos diferenciados:
1. **Belleza & Skincare**: Enfocado en rejuvenecimiento cutáneo, firmeza y brillo natural.
2. **Fitness & Rendimiento Deportivo**: Enfocado en recuperación de tendones y protección de rodillas en entrenamientos pesados.
3. **Salud Articular & Longevidad (Tercera Edad)**: Enfocado en movilidad matutina sin crujidos ni dolor.

¿Te gustaría que añadamos estos 3 nichos a tu proyecto o prefieres enfocarlo en otro sector?`,

    audiences: `Para el nicho activo **"${activeNiche?.name || 'General'}"** de **${productName}**, te sugiero estas 2 audiencias de alta conversión:
1. **Perfil Principal de ${activeNiche?.name || 'este nicho'}**: Personas que sufren el problema de forma aguda y buscan soluciones basadas en ciencia y absorción.
2. **Perfil Preventivo**: Usuarios informados que quieren evitar el deterioro antes de que sea tarde.

¿Quieres que las desglosemos o agregamos ambas a este nicho?`,

    pains: `Aquí tienes los 3 dolores viscerales más comunes para el nicho **"${activeNiche?.name || 'General'}"**:
1. *"He probado alternativas tradicionales para este problema sin notar ningún cambio real."*
2. *"Me frustra gastar dinero en productos genéricos que no especifican su mecanismo de asimilación."*
3. *"Siento que la falta de una solución efectiva me frena en mis metas y actividades cotidianas."*

¿Deseas que activemos estos dolores para el guion?`,

    rules: `Para garantizar que tus videos conviertan y nunca sean bloqueados por el algoritmo:
**✅ Obligatorio incluir:**
- Mencionar que es de absorción optimizada y de origen certificado.
- CTA claro: *"Comenta la palabra STUDIO abajo para enviarte la guía completa"*.

**🚫 Estrictamente prohibido:**
- No afirmar que cura la artrosis o enfermedades degenerativas.
- No decir *"resultados garantizados en 24 horas"*.
- No usar imágenes alarmistas o gráficos médicos sensacionalistas.`,

    radar: `Para calibrar el **Radar de Rubro & Mix** de **${productName}**:
1. **Topics Activos (Viralidad amplia):**
   - Mitos cotidianos vs. lo que dice la evidencia (sueño, energía, hidratación, hábitos).
   - Lectura de etiquetas y absorción real (sin centrarse en un solo producto).
   - Rutinas prácticas sostenibles y descanso reparador.
2. **Topics No Recomendados (en pausa):**
   - Dietas extremas, rutinas agresivas o diagnósticos médicos clínicos (riesgo en Meta).
3. **Mix sugerido Día 1:** 80% Awareness (~30s) / 20% Autoridad (~45s) / 0% Conversión con duración adaptativa según objetivo y densidad de la fuente (editable libremente entre 10–180s).

¿Quieres ajustar alguno de estos topics o cambiar la proporción entre contenido y anuncios?`
  };

  return {
    role: 'assistant',
    content: offlineFallbacks[topic] || offlineFallbacks.niches
  };
}

/**
 * Synthesizes chat conversation into batch-insertable structured items
 */
export async function synthesizeTopicFromChat({
  topic,
  threadHistory = [],
  project,
  activeNicheId,
  model = 'Gemini 4 Orchestrator'
}) {
  const brand = project?.brandStrategy || {};
  const activeNiche = (brand.niches || []).find(n => n.id === activeNicheId) ||
                      (brand.niches || []).find(n => n.selected) ||
                      brand.niches?.[0];
  const conversation = threadHistory.map(m => `${m.role}: ${m.content}`).join('\n');

  const prompt = `Analiza la siguiente conversación entre un creador y un estratega de marketing sobre "${project.name}".
Nicho activo en foco: "${activeNiche?.name || 'General'}" (ID: "${activeNiche?.id || ''}").
Tu tarea es EXTRAER Y SINTETIZAR TODOS los elementos acordados para el topic "${topic}" en formato JSON estricto.

CONVERSACIÓN:
${conversation}

FORMATOS REQUERIDOS SEGÚN EL TOPIC:
- Si topic es "message":
  { "action": "batch_add", "type": "message", "items": { "why": "El Por Qué de la marca", "coreMessage": "Mensaje central rector", "mission": "Misión de la marca", "vision": "Visión de la marca", "values": ["Valor 1", "Valor 2"], "voicePersonality": "Personalidad y tono de voz", "commonEnemy": "Contra qué lucha la marca", "pillars": ["Pilar narrativo 1", "Pilar narrativo 2", "Pilar narrativo 3"] } }
- Si topic es "radar":
  { "action": "batch_add", "type": "radar", "items": { "industryName": "Nombre del Rubro General", "activeTopics": ["Topic activo 1", "Topic activo 2"], "notRecommendedTopics": ["Topic no recomendado 1"] } }
- Si topic es "niches":
  { "action": "batch_add", "type": "niches", "items": [{ "name": "Nombre del Nicho" }, ...] }
- Si topic es "audiences":
  { "action": "batch_add", "type": "audiences", "nicheId": "${activeNiche?.id || ''}", "items": [{ "name": "Descripción de la Audiencia", "pains": ["Dolor 1", "Dolor 2"] }, ...] }
- Si topic es "pains":
  { "action": "batch_add", "type": "pains", "nicheId": "${activeNiche?.id || ''}", "items": [{ "text": "Texto del dolor visceral" }, ...] }
- Si topic es "rules":
  { "action": "batch_add", "type": "rules", "items": { "include": ["Regla 1", "Regla 2"], "avoid": ["Regla prohibida 1", "Regla prohibida 2"] } }

Responde ÚNICAMENTE con el objeto JSON válido.`;

  const rawJson = await callGeminiApi({ prompt, model, responseMimeType: 'application/json' });
  if (rawJson) {
    try {
      const clean = rawJson.replace(/```json/g, '').replace(/```/g, '').trim();
      return JSON.parse(clean);
    } catch {}
  }

  // Smart offline parser / synthesis
  if (topic === 'message') {
    const prod = brand.productName || project?.name || 'nuestra marca';
    return {
      action: 'batch_add',
      type: 'message',
      items: {
        why: `Existimos para que las personas dejen de gastar tiempo y dinero en soluciones superficiales y accedan con ${prod} a resultados reales y transparentes.`,
        coreMessage: `No necesitas fórmulas complicadas; con ${prod} entiendes el porqué de cada paso y recuperas el control diario.`,
        mission: `Educar con claridad y acercar soluciones prácticas con respaldo real para mejorar el bienestar cotidiano.`,
        vision: `Convertirnos en la referencia más transparente y confiable del sector, donde la evidencia y la cercanía van primero.`,
        values: ['Transparencia', 'Evidencia clara', 'Cercanía real', 'Constancia'],
        voicePersonality: 'Cercana, educativa, directa y empática; sin tono agresivo ni promesas vacías.',
        commonEnemy: 'Las soluciones superficiales, las promesas milagrosas y la falta de transparencia en el mercado.',
        pillars: [
          'Transparencia y mecanismo real por encima del hype',
          'Resultados sostenibles desde hábitos diarios simples',
          'Cuidado inteligente pensado para la vida real'
        ]
      }
    };
  } else if (topic === 'radar') {
    return {
      action: 'batch_add',
      type: 'radar',
      items: {
        industryName: brand.contentRadar?.industryName || 'Bienestar, Salud Integral y Vida Saludable',
        activeTopics: [
          'Sueño y descanso reparador',
          'Energía diaria y hábitos cotidianos',
          'Mitos vs. ciencia en cuidado integral',
          'Lectura de etiquetas y biodisponibilidad'
        ],
        notRecommendedTopics: [
          'Dietas restrictivas radicales',
          'Diagnósticos clínicos o promesas curativas'
        ]
      }
    };
  } else if (topic === 'niches') {
    return {
      action: 'batch_add',
      type: 'niches',
      items: [
        { name: 'Belleza & Skincare' },
        { name: 'Fitness & Rendimiento' },
        { name: 'Salud Articular & Longevidad' }
      ]
    };
  } else if (topic === 'audiences') {
    return {
      action: 'batch_add',
      type: 'audiences',
      items: [
        {
          name: 'Mujeres 35-55 con líneas de expresión',
          pains: [
            'Cremas caras que no actúan a nivel celular',
            'Pérdida de elasticidad visible en rostro y cuello'
          ]
        },
        {
          name: 'Atletas y runners con impacto articular',
          pains: [
            'Crujidos y molestias en rodillas tras entrenar',
            'Temor a tener que parar de correr'
          ]
        }
      ]
    };
  } else if (topic === 'pains') {
    return {
      action: 'batch_add',
      type: 'pains',
      items: [
        { text: 'Frustración por gastar dinero en productos sin ver cambios reales' },
        { text: 'Molestia al levantarse por la mañana y rigidez articular' },
        { text: 'Miedo a que el envejecimiento afecte su vida activa cotidiana' }
      ]
    };
  } else {
    return {
      action: 'batch_add',
      type: 'rules',
      items: {
        include: [
          'Mencionar biodisponibilidad y absorción rápida',
          'Llamado a la acción: Comentar STUDIO para recibir el protocolo'
        ],
        avoid: [
          'No prometer curas milagrosas ni resultados en 24h',
          'Evitar tono agresivo o engañoso'
        ]
      }
    };
  }
}

/**
 * Compacts conversation history into a concise summary when reaching >= 80% context
 */
export async function compactTopicChat({
  topic,
  threadHistory = [],
  model = 'Gemini 4 Orchestrator'
}) {
  const conversation = threadHistory.map(m => `${m.role}: ${m.content}`).join('\n');
  const prompt = `Actúa como Director Estratégico.
Resume en un párrafo conciso (< 150 palabras) las decisiones, aprendizajes y acuerdos clave alcanzados en esta conversación sobre el tema "${topic}":

${conversation}

El resumen debe ser directo, claro y servir de base para iniciar una nueva sesión de chat fresca sin perder el contexto previo.`;

  const rawSummary = await callGeminiApi({ prompt, model });
  const summary = rawSummary
    ? rawSummary.trim()
    : `Resumen de sesión previa (${topic}): Se validaron los puntos estratégicos centrales y se acordaron las directrices prioritarias de posicionamiento y reglas para el proyecto.`;

  return {
    summary,
    newThread: {
      id: `thread-${Date.now()}`,
      title: 'Chat (Compactado)',
      messages: [
        {
          role: 'assistant',
          content: `📌 **Contexto Compactado de la Sesión Previa:**\n\n${summary}\n\n*He renovado la ventana de contexto manteniendo vigentes todas las conclusiones previas. ¿En qué deseas profundizar ahora?*`
        }
      ],
      tokenCount: Math.round(summary.length / 4)
    }
  };
}

/**
 * Stage 1: Generate research suggestion sheet with high-retention angle & hooks
 */
export async function generateResearchAngle({
  title,
  niche,
  audience,
  painPoint,
  notes,
  objective = 'awareness',
  model = 'Gemini 4 Orchestrator',
  reasoning = 'High'
}) {
  const apiKey = getApiKey();
  const objectiveBp = getObjectiveBlueprint(objective);
  const hookFormulasText = (objectiveBp.hookTemplates || []).map((h, i) => `${i + 1}. ${h}`).join('\n');

  const prompt = `Actúa como Director Creativo y Estratega de Contenido Viral para Videos Cortos (Reels, TikTok, Shorts).
Proyecto: "${title}"
Objetivo Estratégico: ${objectiveBp.name} (${objectiveBp.subtitle})
Rango de Duración Óptimo: ${objectiveBp.durationRange?.label || '20–38s (Ideal ~30s)'}
Nicho: ${niche || 'General / Estilo de vida / Negocios'}
Audiencia Objetivo: ${audience || 'Personas que buscan resultados reales y aplicables'}
Dolor Central: ${painPoint || 'Frustración por no ver cambios reales ni entender por qué fallan sus intentos'}
Notas / Ideas previas: ${notes || 'Sin notas previas'}

SISTEMA DE COPYWRITING ACTIVO (${(objectiveBp.copywritingAuthors || []).join(' + ')}):
${objectiveBp.copywritingDirectives || ''}

FÓRMULAS DE HOOK DE REFERENCIA (@mati.boxx + Klarić + Berger/Van Edwards/Schwartz):
${hookFormulasText}

REGLAS ESTRICTAS PARA LOS 3 HOOKS:
- Máximo 7 a 9 palabras cada uno (<= 3 segundos a 2.5 pal/seg).
- PROHIBIDO abrir con ego de vendedor ("Mira lo que te traigo", "Nueva promo", "Hola a todos").
- Usa especificidad concreta (horas, números o momentos diarios reales) y español neutro latinoamericano hablado (tuteo estándar; PROHIBIDO voseo argentino como vos, podés, mirá, sentís).

Genera una sugerencia estratégica estructurada en formato JSON estricto con los siguientes campos:
{
  "title": "Nombre del Ángulo",
  "angle": "Explicación del ángulo psicológico disruptivo y su código reptil/social",
  "painPoint": "El dolor visceral o situación cotidiana resumida en 1 frase sensorial",
  "promise": "La promesa o revelación del video",
  "hooks": [
    "Gancho 1 (Perspectiva de asesor/ser más querido @mati.boxx <= 9 palabras)",
    "Gancho 2 (Contraste / Ruptura de creencia o dato numérico concreto <= 9 palabras)",
    "Gancho 3 (Dilema cotidiano / Brecha de curiosidad <= 9 palabras)"
  ],
  "psychologicalTriggers": [
    "Disparador 1 (ej. Moneda Social / Código Reptil de Control)",
    "Disparador 2 (ej. Mecanismo del Fracaso sin culpa)",
    "Disparador 3 (ej. Especificidad sensorial)"
  ]
}
Responde ÚNICAMENTE con el objeto JSON válido.`;

  if (apiKey) {
    try {
      const rawText = await runOrchestratedPrompt({
        prompt,
        model,
        reasoning,
        orchestrationGoal: 'Definir un ángulo psicológico disruptivo y ganchos breves (<3s) usando el sistema multi-autor.',
        expectJson: true
      });
      if (rawText) {
        const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        return JSON.parse(cleanJson);
      }
    } catch (err) {
      console.warn('Gemini API call failed, using intelligent offline generator:', err.message);
    }
  }

  // Smart Offline Viral Synthesizer (aligned with @mati.boxx, Klarić & Heath)
  const anglesDatabase = [
    {
      title: "Filtro Anti-Vendedor: El Consejo al Ser Más Querido",
      angle: "Hablar desde la perspectiva del amigo experto que ahorra dinero y errores, activando el Código Reptil de Seguridad y Control.",
      painPoint: painPoint || "Gastar tiempo y dinero en soluciones superficiales que no muestran cambios reales.",
      promise: "Entender el criterio simple que separa lo superficial de lo que tu cuerpo sí aprovecha.",
      hooks: [
        `Lo mejor que puedes cambiar hoy en ${title || 'tu rutina'} es esto.`,
        `El 80% de lo que ves en ${title || 'esto'} es marketing; mira 3 detalles.`,
        `Si empezara de cero con ${title || 'esto'}, evitaría este error diario.`
      ],
      psychologicalTriggers: ["Recomendación honesta (@mati.boxx)", "Código Reptil: Seguridad y Control", "Especificidad numérica (Heath)"]
    },
    {
      title: "Mecanismo del Fracaso (Sin Culpar al Usuario)",
      angle: "Mostrar por qué lo que probó antes falló por diseño superficial (Schwartz), uniendo escenas con 'Pero / Por eso' y un dato claro para el Córtex.",
      painPoint: "Seguir consejos genéricos de internet que prometen mucho y no atacan la causa real.",
      promise: "Descubrir el mecanismo invisible que explica por qué fallaban tus intentos anteriores.",
      hooks: [
        `¿Por qué falla casi todo lo que pruebas en ${title || 'esto'}?`,
        `El error silencioso que frena tus resultados con ${title || 'este hábito'}.`,
        `Creías que ${title || 'esto'} funcionaba así, pero mira lo que pasa.`
      ],
      psychologicalTriggers: ["Mecanismo del Fracaso (Schwartz)", "Conectores Pero/Por eso (Kallaway)", "Justificación lógica Córtex (Klarić)"]
    },
    {
      title: "Disparador Cotidiano + Moneda Social",
      angle: "Anclar la revelación a un momento concreto del día (ej. a la mañana o a las 3 PM) para disparar recordación y compartidos por vínculo.",
      painPoint: "Normalizar molestias cotidianas en la rutina diaria sin saber cómo revertirlas con pasos simples.",
      promise: "Un ajuste cotidiano concreto que cualquiera puede aplicar mañana mismo.",
      hooks: [
        `Si haces esto en tus primeros 20 minutos, pierdes el efecto.`,
        `Hay dos tipos de personas con ${title || 'este hábito'}: ¿de cuál eres?`,
        `Envíale esto a quien siempre comete este error con ${title || 'esto'}.`
      ],
      psychologicalTriggers: ["Triggers cotidianos y Moneda Social (Berger)", "Efecto Espejo / Dilema (Van Edwards)", "CTA por vínculo (@mati.boxx)"]
    }
  ];

  const pick = anglesDatabase[Math.floor(Math.random() * anglesDatabase.length)];
  return {
    ...pick,
    title: `${pick.title} (${model} • ${reasoning})`
  };
}

/**
 * Stage 2: Script optimization and words-per-second calibration
 */
export async function optimizeScript({
  scenes,
  targetDuration = null,
  voice = 'Roger',
  angle = '',
  promise = '',
  objective = 'awareness',
  brandMessage = {},
  contentRadar = {},
  activeNiche = '',
  activePains = [],
  rules = {},
  chatHistory = [],
  project = null,
  performanceMemory = null,
  model = 'Gemini 4 Orchestrator',
  reasoning = 'High'
}) {
  const apiKey = getApiKey();
  const chatSummary = extractChatSummary(chatHistory);
  const perfMem = performanceMemory || (project ? buildBrandPerformanceMemory(project) : null);
  const brandWhy = brandMessage?.why || '';
  const brandCoreMessage = brandMessage?.coreMessage || '';
  const brandMission = brandMessage?.mission || '';
  const brandValues = Array.isArray(brandMessage?.values) ? brandMessage.values : [];
  const brandVoice = brandMessage?.voicePersonality || '';
  const brandEnemy = brandMessage?.commonEnemy || '';
  const brandPillars = Array.isArray(brandMessage?.pillars) ? brandMessage.pillars : [];
  const objectiveBp = getObjectiveBlueprint(objective);
  const durationRec = recommendDurationForVideo({
    objective,
    formatId: project?.activeVideo?.format?.id || '',
    sourceType: project?.activeVideo?.sourceMeta?.sourceType || '',
    sourceSummary: project?.activeVideo?.sourceMeta?.sourceSummary || '',
    preferredDuration: targetDuration
  });
  const effectiveDuration = durationRec.targetDurationSeconds;
  const activeTopics = Array.isArray(contentRadar?.activeTopics) ? contentRadar.activeTopics : [];
  const notRecTopics = Array.isArray(contentRadar?.notRecommendedTopics) ? contentRadar.notRecommendedTopics : [];
  const isNoSellObjective = objective === 'awareness' || objective === 'interaction';
  const hookFormulasText = (objectiveBp.hookTemplates || []).map((h, i) => `  ${i + 1}. ${h}`).join('\n');

  const prompt = `Actúa como Guionista Élite de TikTok y Reels.
Reescribe y adapta el siguiente guión para que esté 100% alineado con el ÁNGULO elegido, la IDENTIDAD COMPLETA DE LA MARCA, el OBJETIVO (${objectiveBp.name}) y tenga ~${effectiveDuration} segundos de duración (rango óptimo para este objetivo: ${objectiveBp.durationRange?.label || '20–38s'}) a una velocidad óptima de ~2.5 palabras por segundo (total ~${Math.round(effectiveDuration * 2.5)} palabras).

CONTEXTO ESTRATÉGICO DEL VIDEO:
- Objetivo de Etapa: ${objectiveBp.name} (${objectiveBp.toneGuidance} | ${objectiveBp.ctaGuidance})
- Sistema de Copywriting Activo (${(objectiveBp.copywritingAuthors || []).join(' + ')}):
  ${objectiveBp.copywritingDirectives || ''}
- Fórmulas de Hook Recomendadas para este Objetivo:
${hookFormulasText}
- Rubro General: ${contentRadar?.industryName || 'General'}
- Topics Activos Prioritarios: ${activeTopics.join(' | ') || 'Amplio dentro del rubro'}
- Topics No Recomendados (evitar salvo pedido explícito): ${notRecTopics.join(' | ') || 'Ninguno'}
${isNoSellObjective ? '- DIRECTRIZ DE VIRALIDAD SIN VENTA: 0% venta directa ni menciones comerciales forzadas; enfócate en educación amplia, mitos vs. ciencia y retención.' : ''}
- El Por Qué de la Marca: ${brandWhy || 'No especificado'}
- Mensaje Central Rector: ${brandCoreMessage || 'No especificado'}
- Misión: ${brandMission || 'No especificada'}
- Valores: ${brandValues.join(', ') || 'No especificado'}
- Personalidad / Voz: ${brandVoice || 'Natural y cercana'}
- Enemigo Común: ${brandEnemy || 'No especificado'}
- Pilares Narrativos: ${brandPillars.join(' | ') || 'No especificado'}
- Nicho Activo: ${activeNiche || 'General'}
- Dolores Atacados: ${activePains.length > 0 ? activePains.join('; ') : 'No especificado'}
- Ángulo Disruptivo (EJE CENTRAL): ${angle || 'Fórmula de alta retención'}
- Promesa del Video: ${promise || 'Resultado comprobado'}
- Decisiones recientes del chat: ${chatSummary}

REGLAS DE MARCA OBLIGATORIAS:
- ✅ OBLIGATORIO INCLUIR: ${(rules.include || []).join(' | ') || 'Ninguna'}
- 🚫 ESTRICTAMENTE PROHIBIDO: ${(rules.avoid || []).join(' | ') || 'Ninguna'}

APRENDIZAJE HISTÓRICO DE RENDIMIENTO EN REDES:
${perfMem?.promptBlock || 'Sin métricas históricas aún.'}

${getPromptMemoryBlock('02_guion', project.id, { objective: project?.activeVideo?.objective || null, maxChars: 1200 }) || ''}

REGLAS DE ORO DE REDACCIÓN Y EDICIÓN:
1. Gancho (Escena 1): <= 3 segundos (máximo 7 a 9 palabras). PROHIBIDO empezar con "Mira lo que te traigo", "Hola" o tono vendedor (@mati.boxx). En "visual", indica también el titular corto en pantalla de 3–5 palabras distinto al audio (Triple Hook).
2. Conectores "Pero / Por eso" (Kallaway): NO unas escenas con "Y además". Usa micro-giros ("Pero el problema es que...", "Por eso...") cada 6–8s.
3. Especificidad Accionable y Puente de Ganancia Visible (Klarić + Heath): Habla en español neutro latinoamericano (tuteo estándar: tú, tienes, haces, sientes, miras; PROHIBIDO el voseo argentino como vos, podés, mirá, sentís, mandale, guardalo). Nunca uses categorías genéricas ("hojas verdes", "vitaminas", "minerales") sin dar ejemplos concretos de alimentos/acciones (ej. espinaca o acelga, pimiento rojo, nueces) y fuente clínica verificable si aplica. Justo antes del CTA, incluye un Puente de Ganancia Visible ("De esta forma mantendrás..., ayudando a prevenir...") para anclar el guardado a una situación real (ej. próxima ida al súper).

Guión actual (conserva exactamente el mismo número, IDs y roles de escenas):
${scenes.map((s, idx) => `Escena ${idx + 1} [id: ${s.id || `scene-${idx + 1}`}] (${s.name}): "${s.voiceover}"`).join('\n')}

Devuelve ÚNICAMENTE un JSON estricto con el array de escenas optimizadas y alineadas al ángulo:
[
  {
    "id": "id original",
    "name": "nombre original",
    "durationSeconds": 3,
    "visual": "Descripción visual + texto en pantalla de 3-5 palabras",
    "voiceover": "Texto de locución conciso alineado al ángulo",
    "sfx": "uisfx/zen/snap.mp3"
  }
]`;

  if (apiKey) {
    try {
      const rawText = await runOrchestratedPrompt({
        prompt,
        model,
        reasoning,
        orchestrationGoal: 'Alinear y reescribir el guión completo manteniendo el ángulo central y ~2.5 palabras/seg.',
        expectJson: true
      });
      if (rawText) {
        const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsedScenes = JSON.parse(cleanJson);
        if (Array.isArray(parsedScenes) && parsedScenes.length > 0) {
          const merged = scenes.map((orig, idx) => {
            const match = parsedScenes.find(p => p.id && p.id === orig.id) || parsedScenes[idx] || {};
            return {
              ...orig,
              ...match,
              id: orig.id || match.id || `scene-${idx + 1}`,
              name: orig.name || match.name || `Escena ${idx + 1}`,
              sectionType: orig.sectionType,
              voiceover: (match.voiceover || orig.voiceover || '').trim(),
              durationSeconds: Number(match.durationSeconds) || orig.durationSeconds || 3
            };
          });
          return enrichScenes(merged);
        }
      }
    } catch (err) {
      console.warn('Gemini script optimization failed, using local polisher:', err.message);
    }
  }

  // Local rule-based polisher aligned with angle
  const angleKeyPhrase = angle
    ? angle.split(/[:.]/)[0].trim()
    : '';
  const cleanPain = summarizePainCleanly(activePains[0], 10);
  const optimized = scenes.map((s, idx) => {
    let text = (s.voiceover || '').trim();
    if (idx === 0) {
      if (angleKeyPhrase && angleKeyPhrase.split(/\s+/).length <= 8) {
        text = `${angleKeyPhrase}: evita este error hoy.`;
      } else {
        const words = text.split(/\s+/);
        if (words.length > 8) {
          text = words.slice(0, 8).join(' ') + '.';
        }
      }
    } else if (idx === 1 && cleanPain) {
      text = `Mientras sigas igual, ese problema con ${cleanPain} seguirá frenando tus resultados.`;
    }
    const wordsCount = text.split(/\s+/).filter(Boolean).length;
    const dur = Math.max(2, Math.round(wordsCount / 2.5));
    const wps = dur > 0 ? Number((wordsCount / dur).toFixed(1)) : 2.5;

    return {
      ...s,
      voiceover: text,
      durationSeconds: idx === 0 ? Math.min(3, dur) : dur,
      wordsCount,
      wps
    };
  });

  return enrichScenes(optimized);
}

function formatTimeSec(sec) {
  const s = Math.max(0, Math.round(sec));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function enrichScenes(scenes) {
  let cursor = 0;
  return scenes.map((s, idx) => {
    const text = (s.voiceover || '').trim();
    const wordsCount = text.split(/\s+/).filter(Boolean).length;
    const dur = Number(s.durationSeconds) || Math.max(2, Math.round(wordsCount / 2.5)) || 3;
    const wps = dur > 0 ? Number((wordsCount / dur).toFixed(1)) : 2.5;
    const startStr = formatTimeSec(cursor);
    cursor += dur;
    const endStr = formatTimeSec(cursor);

    return {
      id: s.id || `scene-${idx + 1}`,
      name: s.name || `Escena ${idx + 1}`,
      sectionType: s.sectionType,
      timeRange: `${startStr} - ${endStr}`,
      durationSeconds: dur,
      visual: s.visual || 'Animación visual cinética',
      voiceover: text,
      sfx: s.sfx || (idx === 0 ? 'uisfx/zen/snap.mp3' : 'uisfx/zen/toggle-on.mp3'),
      wordsCount,
      wps
    };
  });
}

export function buildBrandPerformanceMemory(project = {}) {
  const videos = Array.isArray(project?.videos) ? project.videos : [];
  const winners = [];
  const solid = [];
  const lowPerformers = [];
  const topicStats = new Map();

  for (const v of videos) {
    const perf = v?.performance || {};
    const rating = perf.rating || 'unrated';
    const hasMetrics = (perf.views || 0) > 0 || (perf.likes || 0) > 0 || (perf.saves || 0) > 0;
    if (rating === 'unrated' && !hasMetrics) continue;

    const topic = v?.sourceMeta?.matchedTopic || v?.brandStrategy?.contentRadar?.activeTopics?.[0] || v?.objective || 'General';
    const storyboardScenes = Array.isArray(v?.composition?.storyboardScenes)
      ? v.composition.storyboardScenes
      : [];
    const ratedScenes = storyboardScenes.filter((sc) => sc.visualRating);
    const visualSummary = storyboardScenes
      .slice(0, 4)
      .map((sc) => `${sc.role || 'scene'}:${sc.sceneTemplateSlug || 'default'}${sc.visualRating ? `(${sc.visualRating}★)` : ''}`)
      .join(', ');

    const entry = {
      videoId: v.id,
      title: v.title || 'Video sin título',
      objective: v.objective || 'awareness',
      topic,
      formatName: v?.format?.name || 'Pantalla dividida',
      hook: v?.script?.scenes?.[0]?.voiceover || '',
      visualSummary,
      ratedScenesCount: ratedScenes.length,
      rating,
      views: Number(perf.views) || 0,
      likes: Number(perf.likes) || 0,
      comments: Number(perf.comments) || 0,
      saves: Number(perf.saves) || 0,
      shares: Number(perf.shares) || 0,
      retentionPct: Number(perf.retentionPct) || 0,
      highlights: Array.isArray(perf.highlights) ? perf.highlights : [],
      notes: perf.notes || ''
    };

    if (!topicStats.has(topic)) {
      topicStats.set(topic, { topic, winners: 0, solid: 0, low: 0, totalViews: 0, count: 0 });
    }
    const ts = topicStats.get(topic);
    ts.count += 1;
    ts.totalViews += entry.views;

    if (rating === 'winner') {
      winners.push(entry);
      ts.winners += 1;
    } else if (rating === 'low') {
      lowPerformers.push(entry);
      ts.low += 1;
    } else {
      solid.push(entry);
      ts.solid += 1;
    }
  }

  const lines = [];
  if (winners.length > 0) {
    lines.push('✅ PATRONES GANADORES EN REDES (REPLICAR ESTOS HOOKS, TEMAS Y RITMOS):');
    winners.slice(0, 4).forEach((w) => {
      const metrics = [
        w.views ? `${w.views} vistas` : '',
        w.saves ? `${w.saves} guardados` : '',
        w.shares ? `${w.shares} compartidos` : '',
        w.retentionPct ? `${w.retentionPct}% retención` : ''
      ]
        .filter(Boolean)
        .join(', ');
      lines.push(
        `  - [Ganador | Topic: ${w.topic} | Formato: ${w.formatName}] "${w.title}" | Hook: "${w.hook}"${w.visualSummary ? ` | Visuales: ${w.visualSummary}` : ''}${metrics ? ` | Métricas: ${metrics}` : ''}${w.highlights.length ? ` | Claves: ${w.highlights.join(', ')}` : ''}${w.notes ? ` | Nota: ${w.notes}` : ''}`
      );
    });
  }
  if (lowPerformers.length > 0) {
    lines.push('⚠️ PATRONES DE BAJO RENDIMIENTO (EVITAR REPETIR ESTOS ERRORES):');
    lowPerformers.slice(0, 4).forEach((l) => {
      lines.push(
        `  - [Flojo | Topic: ${l.topic}] "${l.title}" | Hook: "${l.hook}"${l.highlights.length ? ` | Fallos: ${l.highlights.join(', ')}` : ''}${l.notes ? ` | Nota: ${l.notes}` : ''}`
      );
    });
  }

  const topicRanking = Array.from(topicStats.values())
    .map((t) => ({
      ...t,
      avgViews: t.count > 0 ? Math.round(t.totalViews / t.count) : 0,
      score: t.winners * 3 + t.solid - t.low * 2
    }))
    .sort((a, b) => b.score - a.score || b.avgViews - a.avgViews);

  return {
    totalEvaluated: winners.length + solid.length + lowPerformers.length,
    winners,
    solid,
    lowPerformers,
    topicRanking,
    templateRoleStats: getTemplateRoleStats({ brandId: project?.id || null }),
    promptBlock:
      lines.length > 0
        ? lines.join('\n')
        : 'Sin historial previo calificado aún; prioriza hooks contraintuitivos <= 3s y lenguaje claro.'
  };
}

function buildBrandContext(project) {
  const brand = project?.brandStrategy || {};
  const productName = brand.productName || project?.name || 'Producto';
  const productDesc = brand.productDescription || '';
  const uniqueMechanism = brand.uniqueMechanism || project?.activeCatalogItem?.uniqueMechanism || '';
  const brandMessage = brand.brandMessage || { why: '', coreMessage: '', pillars: [] };
  const contentRadar = brand.contentRadar || project?.brandCore?.contentRadar || {};
  const activeNicheObj = (brand.niches || []).find(n => n.selected) || (brand.niches || [])[0];
  const activeNiche = activeNicheObj?.name || 'General';
  const nicheAudiences = (brand.audiences || []).filter(a => !activeNicheObj?.id || a.nicheId === activeNicheObj.id);
  const activeAudiences = nicheAudiences.filter(a => a.selected);
  const activePains = activeAudiences.flatMap(a => (a.pains || []).filter(p => p.selected).map(p => p.text));
  const rules = brand.rules || { include: [], avoid: [] };

  const objectiveId = project?.activeVideo?.objective || 'awareness';
  const objectiveBp = getObjectiveBlueprint(objectiveId);
  const durationRec = recommendDurationForVideo({
    objective: objectiveId,
    formatId: project?.activeVideo?.format?.id || '',
    sourceType: project?.activeVideo?.sourceMeta?.sourceType || '',
    sourceSummary: project?.activeVideo?.sourceMeta?.sourceSummary || ''
  });
  const allAttention = getAttentionElements();
  const activeAttention = allAttention
    .filter(el => (objectiveBp.attentionElementIds || []).includes(el.id))
    .map(el => `${el.id} ${el.title}: ${el.summary}`);

  return {
    brandName: project?.brandCore?.brandName || project?.name || productName,
    productName,
    productDesc,
    uniqueMechanism,
    brandWhy: brandMessage.why || '',
    brandCoreMessage: brandMessage.coreMessage || '',
    brandMission: brandMessage.mission || '',
    brandVision: brandMessage.vision || '',
    brandValues: Array.isArray(brandMessage.values) ? brandMessage.values : [],
    brandVoice: brandMessage.voicePersonality || '',
    brandEnemy: brandMessage.commonEnemy || '',
    brandPillars: Array.isArray(brandMessage.pillars) ? brandMessage.pillars : [],
    industryName: contentRadar.industryName || 'Bienestar, Salud Integral y Vida Saludable',
    activeTopics: Array.isArray(contentRadar.activeTopics) ? contentRadar.activeTopics : [],
    notRecommendedTopics: Array.isArray(contentRadar.notRecommendedTopics) ? contentRadar.notRecommendedTopics : [],
    objectiveMix: contentRadar.objectiveMix || { awareness: 80, interaction: 0, authority: 20, conversion: 0 },
    targetDurationSeconds:
      Number(project?.script?.totalDuration) ||
      durationRec.targetDurationSeconds ||
      Number(contentRadar.targetDurationSeconds) ||
      30,
    durationRange: objectiveBp.durationRange || durationRec,
    recommendedDurationSeconds: durationRec.targetDurationSeconds,
    objectiveId,
    objectiveName: objectiveBp.name,
    objectiveTone: objectiveBp.toneGuidance,
    objectiveCta: objectiveBp.ctaGuidance,
    objectiveBrandWeight: objectiveBp.brandWeight,
    copywritingAuthors: objectiveBp.copywritingAuthors || [],
    copywritingDirectives: objectiveBp.copywritingDirectives || '',
    hookTemplates: objectiveBp.hookTemplates || [],
    attentionDirectives: activeAttention,
    targetType: project?.activeVideo?.targetType || 'content',
    activeNiche,
    activeAudiences: activeAudiences.map(a => a.name),
    activePains,
    rules,
    performanceMemory: buildBrandPerformanceMemory(project)
  };
}

function formatFullScriptForPrompt(script) {
  const angleText = script?.angle || 'Sin ángulo definido';
  const scenesText = (script?.scenes || [])
    .map((s, idx) => `[${idx + 1}. ${s.name || s.id}]: "${s.voiceover || ''}"`)
    .join('\n');
  return `ÁNGULO DEL VIDEO: "${angleText}"\n\nSECCIONES DEL GUIÓN:\n${scenesText}`;
}

function extractChatSummary(chatHistory = []) {
  if (!chatHistory || chatHistory.length === 0) return 'Sin conversación previa en el chat de guión.';
  return chatHistory
    .slice(-12)
    .map(m => `${m.role === 'user' ? 'Usuario' : 'Copiloto IA'}: ${m.content}`)
    .join('\n');
}

function summarizePainCleanly(pain, maxWords = 8) {
  if (!pain || typeof pain !== 'string') return 'los resultados estancados';
  const cleaned = pain.replace(/[.!?]+$/, '').trim();
  const words = cleaned.split(/\s+/).filter(Boolean);
  const sliced = words.slice(0, maxWords).join(' ').replace(/[,;:\-]+$/, '');
  if (!sliced) return 'los resultados estancados';
  return sliced.charAt(0).toLowerCase() + sliced.slice(1);
}

function buildOfflineAlternative({
  ctx,
  sectionType,
  sectionName,
  currentText,
  existingAlternatives = [],
  chatHistory = []
}) {
  const pain = ctx.activePains[0] || 'no ver los resultados esperados';
  const painShort = summarizePainCleanly(pain, 8);
  const prod = ctx.productName;
  const lastUserMsg = [...chatHistory].reverse().find(m => m.role === 'user')?.content || '';
  const userHint = lastUserMsg ? lastUserMsg.trim() : '';

  const isNoSell = ctx.objectiveId === 'awareness' || ctx.objectiveId === 'interaction';
  const subject = isNoSell ? ctx.activeNiche : prod;

  const hookByObjective = {
    awareness: [
      `Lo mejor que puedes cambiar hoy si notas ${painShort}.`,
      `El 80% sigue haciendo esto en ${ctx.activeNiche}; mira estos 3 detalles.`,
      `Si haces esto cada mañana, estás perdiendo gran parte del efecto.`,
      `Nadie te explica por qué aparece ${painShort} justo a mitad del día.`
    ],
    interaction: [
      `¿A ti también te pasa que sientes ${painShort}?`,
      `Hay dos tipos de personas en ${ctx.activeNiche}: ¿de cuál eres?`,
      `Creía que esto era normal, pero mira lo que pasa en la práctica.`,
      `Pásale esto a quien siempre se queja de ${painShort}.`
    ],
    authority: [
      `¿Por qué falla casi todo lo que pruebas para ${painShort}?`,
      `Lo mejor que puedes hacer por tu ${ctx.activeNiche} es entender esto.`,
      `La verdad sobre absorción que separa parches de resultados reales.`,
      `Si me preguntas como amigo por qué se estanca ${ctx.activeNiche}, mira esto.`
    ],
    conversion: [
      `Si todavía sufres ${painShort}, deja de probar parches y mira esto.`,
      `Lo mejor que puedes elegir hoy con ${prod} para tu rutina diaria.`,
      `El detalle de ${prod} que separa lo superficial de lo bioasimilable.`,
      `Si hoy tuviera que resolver ${painShort} con un solo paso, sería este.`
    ]
  };

  const ctaByObjective = {
    awareness: [
      `Envíale este video a alguien que siempre cae en este error y guárdalo para mañana.`,
      `Guárdalo para aplicarlo en tu rutina de mañana y compártelo con quien lo necesite.`
    ],
    interaction: [
      `Cuéntame en 2 palabras abajo: ¿eres del equipo A o del equipo B? Te leo.`,
      `¿Ya te pasaba esto o recién te enteras? Déjalo en comentarios en 2 palabras.`
    ],
    authority: [
      `Comenta la palabra GUÍA abajo y te paso el protocolo completo paso a paso.`,
      `Guárdalo como referencia y comenta GUÍA si quieres ver los 3 criterios completos.`
    ],
    conversion: [
      `De esto que te mostré, si pides ${prod} hoy desde el botón de abajo sumas el beneficio de bienvenida.`,
      `Toca el botón de abajo para sumar ${prod} hoy mismo a tu rutina antes de que termine esta tanda.`
    ]
  };

  const pools = {
    angle: [
      `Filtro Anti-Vendedor (@mati.boxx + Klarić): hablar como asesor cercano que ahorra errores en ${ctx.activeNiche}, activando el Código Reptil de Control y Seguridad.`,
      `Mecanismo del Fracaso (Schwartz + Heath): explicar sin culpar al usuario por qué ${painShort} persiste pese a probar parches, usando conectores "Pero / Por eso" y un dato concreto.`,
      `Disparador Cotidiano + Moneda Social (Berger): anclar el hábito a un momento específico del día para multiplicar compartidos por vínculo.`
    ],
    hook: hookByObjective[ctx.objectiveId] || hookByObjective.awareness,
    problem: [
      `Casi todo el mundo insiste en soluciones superficiales, pero el problema es que el cuerpo no logra asimilarlas y sigues notando ${painShort} cada semana.`,
      `Puedes repetir consejos genéricos todos los días, pero si ignoras qué bloquea el proceso real, terminas gastando energía sin ver cambios.`,
      `Parece un detalle menor en la rutina diaria, pero a las pocas horas vuelve el desgaste y sientes que nada termina de funcionar.`
    ],
    solution: [
      `Por eso cuando activas un mecanismo claro en ${subject} con pasos simples que el cuerpo sí aprovecha, dejas de tapar síntomas y proteges tu rutina desde adentro.`,
      `Pero aquí cambia todo: cuando reemplazas parches por ${ctx.uniqueMechanism || 'una rutina constante y bioasimilable'}, la diferencia se sostiene sin esfuerzo extra.`,
      `Lo curioso es que con un ajuste concreto de menos de un minuto al día conviertes un hábito pendiente en resultados medibles.`
    ],
    cta: ctaByObjective[ctx.objectiveId] || ctaByObjective.awareness,
    custom: [
      `Por eso la constancia cotidiana en ${ctx.activeNiche} multiplica el efecto sin añadir pasos imposibles ni promesas vacías.`,
      `Pero lo más práctico es que puedes aplicarlo desde mañana mismo con un gesto cotidiano simple.`
    ]
  };

  const candidates = pools[sectionType] || pools.custom;
  const normalizedExisting = new Set([
    (currentText || '').trim().toLowerCase(),
    ...existingAlternatives.map(a => (a || '').trim().toLowerCase())
  ]);

  let chosen = candidates.find(c => !normalizedExisting.has(c.trim().toLowerCase()));
  if (!chosen) {
    const idx = existingAlternatives.length % candidates.length;
    chosen = candidates[idx];
  }

  if (userHint && userHint.length > 4) {
    const lowerHint = userHint.toLowerCase();
    if (lowerHint.includes('cort') || lowerHint.includes('breve') || lowerHint.includes('resum')) {
      const words = chosen.split(/\s+/);
      if (words.length > 10) chosen = words.slice(0, 9).join(' ') + '.';
    } else if (lowerHint.includes('pregunt')) {
      chosen = `¿Sabías por qué falla casi todo en ${ctx.activeNiche}? ${chosen}`;
    } else if (lowerHint.includes('cercan') || lowerHint.includes('amist')) {
      chosen = `Te lo digo directo: ${chosen.charAt(0).toLowerCase()}${chosen.slice(1)}`;
    }
  }

  return chosen;
}

/**
 * Stage 2: Generate a fresh alternative for a specific script section (or angle)
 * influenced by the full script, brand rules, and the script copilot chat.
 */
export async function generateSectionAlternative({
  project,
  sectionType = 'custom',
  sectionName = 'Sección',
  currentText = '',
  existingAlternatives = [],
  script = {},
  chatHistory = [],
  model = 'Gemini 4 Orchestrator',
  reasoning = 'High'
}) {
  const ctx = buildBrandContext(project);
  const fullScriptContext = formatFullScriptForPrompt(script);
  const chatSummary = extractChatSummary(chatHistory);

  const lengthRule =
    sectionType === 'hook'
      ? 'RESTRICCIÓN CRÍTICA DE HOOK: Máximo 7 a 9 palabras (<= 3 segundos a 2.5 pal/seg). Impacto inmediato.'
      : sectionType === 'angle'
      ? 'RESTRICCIÓN DE ÁNGULO: 1 o 2 frases claras que definan el enfoque psicológico disruptivo del video.'
      : 'LONGITUD: Coherente con el ritmo fluido de video corto (~2.5 palabras/segundo), directo y hablado en lenguaje natural.';

  const prompt = `Actúa como Guionista Élite de Videos Cortos (TikTok, Reels, Shorts) con enfoque en retención y objetivo estratégico.

MARCA: "${ctx.brandName}" | ENFOQUE DEL VIDEO (${ctx.targetType.toUpperCase()}): "${ctx.productName}" ${ctx.productDesc ? `— ${ctx.productDesc}` : ''}
${ctx.uniqueMechanism ? `MECANISMO ÚNICO: ${ctx.uniqueMechanism}` : ''}
OBJETIVO DE ETAPA: ${ctx.objectiveName} — ${ctx.objectiveBrandWeight}
DURACIÓN OBJETIVO DEL VIDEO: ~${ctx.targetDurationSeconds}s (Rango óptimo: ${ctx.durationRange?.label || '20–38s'} | ~2.5 pal/seg)
SISTEMA DE COPYWRITING (${(ctx.copywritingAuthors || []).join(' + ')}):
${ctx.copywritingDirectives || ''}
FÓRMULAS DE HOOK DE REFERENCIA: ${(ctx.hookTemplates || []).join(' || ')}
RUBRO GENERAL: ${ctx.industryName}
TOPICS ACTIVOS PRIORITARIOS: ${ctx.activeTopics.join(' | ') || 'Amplio dentro del rubro'}
TOPICS NO RECOMENDADOS (evitar salvo indicación explícita): ${ctx.notRecommendedTopics.join(' | ') || 'Ninguno'}
${(ctx.objectiveId === 'awareness' || ctx.objectiveId === 'interaction') ? 'REGLA DE ENFOQUE ORGÁNICO: 0% venta directa; mantén valor amplio, entretenido o educativo sin forzar menciones comerciales.' : ''}
GUÍA DE TONO Y CTA DEL OBJETIVO: ${ctx.objectiveTone} | ${ctx.objectiveCta}
ELEMENTOS DE ATENCIÓN (.MD): ${ctx.attentionDirectives.join(' || ') || 'Lenguaje familiar y contraste'}
REGLAS DE REDACCIÓN: Cero tono de televentas (@mati.boxx), usa conectores "Pero / Por eso" (Kallaway), verbos de acción e imágenes sensoriales concretas (Klarić + Heath), SIEMPRE en español neutro latinoamericano (tuteo estándar: tú, tienes, haces, sientes, miras; PROHIBIDO el voseo argentino como vos, podés, mirá, sentís, mandale, guardalo).

IDENTIDAD DE MARCA:
- El Por Qué: ${ctx.brandWhy || 'No especificado'}
- Mensaje Central Rector: ${ctx.brandCoreMessage || 'No especificado'}
- Misión / Visión: ${ctx.brandMission || 'No esp.'} / ${ctx.brandVision || 'No esp.'}
- Valores: ${ctx.brandValues.join(', ') || 'No especificado'}
- Personalidad / Voz: ${ctx.brandVoice || 'Natural y cercana'}
- Enemigo Común: ${ctx.brandEnemy || 'No especificado'}
- Pilares Narrativos: ${ctx.brandPillars.join(' | ') || 'No especificado'}
- Nicho Activo: ${ctx.activeNiche}
- Audiencias Activas: ${ctx.activeAudiences.join(' | ') || 'General'}
- Dolores Seleccionados: ${ctx.activePains.join(' | ') || 'No especificado'}

REGLAS DE MARCA OBLIGATORIAS:
- ✅ OBLIGATORIO INCLUIR: ${(ctx.rules.include || []).join(' | ') || 'Ninguna'}
- 🚫 ESTRICTAMENTE PROHIBIDO: ${(ctx.rules.avoid || []).join(' | ') || 'Ninguna'}

APRENDIZAJE HISTÓRICO DE RENDIMIENTO EN REDES:
${ctx.performanceMemory?.promptBlock || 'Sin métricas históricas aún.'}

GUIÓN COMPLETO ACTUAL (CONTEXTO DE COHERENCIA):
${fullScriptContext}

HISTORIAL DEL CHAT CON EL USUARIO (DECISIONES Y AJUSTES QUE DEBEN VERSE REFLEJADOS):
${chatSummary}

TAREA:
Redacta UNA (1) alternativa nueva, creativa y distinta para la sección seleccionada:
- Sección: ${sectionName} (tipo: ${sectionType})
- Texto actual en el guión: "${currentText}"
- Alternativas previas ya vistas (NO las repitas): ${JSON.stringify(existingAlternatives)}

${lengthRule}

Responde ÚNICAMENTE con el texto exacto de la nueva alternativa en español (sin comillas envolventes, sin etiquetas ni explicaciones).`;

  const raw = await runOrchestratedPrompt({
    prompt,
    model,
    reasoning,
    orchestrationGoal: `Crear una alternativa genuinamente nueva para la sección "${sectionName}" (${sectionType}) sin repetir versiones existentes.`
  });
  if (raw) {
    const cleaned = raw.replace(/^["'«»`]+|["'«»`]+$/g, '').trim();
    if (cleaned) return cleaned;
  }

  return buildOfflineAlternative({
    ctx,
    sectionType,
    sectionName,
    currentText,
    existingAlternatives,
    chatHistory
  });
}

function inferServerSectionType(scene, idx) {
  if (scene?.sectionType) return scene.sectionType;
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

/**
 * Stage 2: Conversational Copilot Chat for Script Molding & Angle Ping-Pong.
 * Returns { reply, proposal: { mode: 'single'|'multi', targetSectionId, targetSectionName, text, sections } | null }.
 */
export async function chatWithScriptCopilot({
  project,
  message,
  threadHistory = [],
  selectedSection = {},
  script = {},
  model = 'Gemini 4 Orchestrator',
  reasoning = 'High'
}) {
  const ctx = buildBrandContext(project);
  const fullScriptContext = formatFullScriptForPrompt(script);
  const historyText = extractChatSummary(threadHistory);
  const scenesList = Array.isArray(script?.scenes) ? script.scenes : [];
  const isAngleChat = selectedSection?.type === 'angle' || selectedSection?.id === 'angle';

  const scenesMetadata = scenesList
    .map((s, idx) => `- id: "${s.id}", type: "${inferServerSectionType(s, idx)}", name: "${s.name}", text: "${s.voiceover || ''}"`)
    .join('\n');

  const prompt = isAngleChat
    ? `Eres un Director Creativo y Estratega de Ángulos Virales para Videos Cortos.
Estás haciendo ping-pong de ideas con el usuario para definir el mejor ÁNGULO PSICOLÓGICO del video.

CONTEXTO DE MARCA Y OBJETIVO (ETAPA 1):
- Marca: "${ctx.brandName}" | Producto/Tema: "${ctx.productName}" ${ctx.productDesc ? `(${ctx.productDesc})` : ''}
- Objetivo del Video: ${ctx.objectiveName} (${ctx.objectiveBrandWeight}) | Duración objetivo: ~${ctx.targetDurationSeconds}s (Rango óptimo: ${ctx.durationRange?.label || '20–38s'})
- Sistema de Copywriting (${(ctx.copywritingAuthors || []).join(' + ')}): ${ctx.copywritingDirectives || ''}
- Fórmulas de Hook de Referencia: ${(ctx.hookTemplates || []).join(' || ')}
- Rubro General: ${ctx.industryName} | Topics Activos: ${ctx.activeTopics.join(' | ') || 'Amplio'}
- Topics No Recomendados (evitar salvo pedido explícito): ${ctx.notRecommendedTopics.join(' | ') || 'Ninguno'}
${(ctx.objectiveId === 'awareness' || ctx.objectiveId === 'interaction') ? '- Enfoque Sin Venta: 0% venta directa ni promesas de producto; prioriza alcance masivo y retención.' : ''}
- Guía de Tono y CTA: ${ctx.objectiveTone} | ${ctx.objectiveCta}
- Elementos de Atención: ${ctx.attentionDirectives.join(' | ') || 'Relevancia emocional'}
- El Por Qué: ${ctx.brandWhy || 'No especificado'}
- Mensaje Central: ${ctx.brandCoreMessage || 'No especificado'}
- Valores & Personalidad: ${ctx.brandValues.join(', ') || 'No esp.'} | ${ctx.brandVoice || 'Cercana'}
- Enemigo Común: ${ctx.brandEnemy || 'No especificado'}
- Nicho: ${ctx.activeNiche}
- Dolores activos: ${ctx.activePains.join(' | ') || 'No especificados'}
- Obligatorio incluir: ${(ctx.rules.include || []).join(' | ') || 'Ninguna'}
- Prohibido: ${(ctx.rules.avoid || []).join(' | ') || 'Ninguna'}
- Idioma y acento: Español neutro latinoamericano (tuteo estándar: tú, tienes, haces, sientes, miras; PROHIBIDO voseo argentino/rioplatense).
- Aprendizaje histórico en redes:
${ctx.performanceMemory?.promptBlock || 'Sin historial previo'}

ÁNGULO ACTUAL: "${script?.angle || ''}"
GUIÓN ACTUAL DE REFERENCIA:
${fullScriptContext}

HISTORIAL DE CONVERSACIÓN SOBRE ÁNGULOS:
${historyText}
Usuario: ${message}

INSTRUCCIONES:
1. Responde de forma estratégica, creativa y concisa en español para ayudar al usuario a pulir el ángulo del video.
2. Si propones un nuevo ángulo concreto, colócalo listo para usar dentro de "proposal" (con mode: "single", targetSectionId: "angle", targetSectionName: "Ángulo del Video", text: "..."). Si es solo una pregunta o análisis sin propuesta concreta, pon "proposal": null.

Devuelve ÚNICAMENTE un JSON válido:
{
  "reply": "Tu respuesta conversacional al usuario",
  "proposal": {
    "mode": "single",
    "targetSectionId": "angle",
    "targetSectionName": "Ángulo del Video",
    "text": "Texto propuesto para el ángulo"
  }
}`
    : `Eres un Copiloto Guionista Senior para Videos Cortos (TikTok, Reels, Shorts).
Estás ayudando al usuario a moldear su guión en vivo.

CONTEXTO DE MARCA Y OBJETIVO (ETAPA 1):
- Marca: "${ctx.brandName}" | Producto/Tema: "${ctx.productName}" ${ctx.productDesc ? `(${ctx.productDesc})` : ''}
- Objetivo del Video: ${ctx.objectiveName} (${ctx.objectiveBrandWeight}) | Duración objetivo: ~${ctx.targetDurationSeconds}s (Rango óptimo: ${ctx.durationRange?.label || '20–38s'})
- Sistema de Copywriting (${(ctx.copywritingAuthors || []).join(' + ')}): ${ctx.copywritingDirectives || ''}
- Fórmulas de Hook de Referencia: ${(ctx.hookTemplates || []).join(' || ')}
- Rubro General: ${ctx.industryName} | Topics Activos: ${ctx.activeTopics.join(' | ') || 'Amplio'}
- Topics No Recomendados (evitar salvo pedido explícito): ${ctx.notRecommendedTopics.join(' | ') || 'Ninguno'}
${(ctx.objectiveId === 'awareness' || ctx.objectiveId === 'interaction') ? '- Enfoque Sin Venta: 0% venta directa ni promesas de producto; prioriza alcance masivo y retención.' : ''}
- Guía de Tono y CTA: ${ctx.objectiveTone} | ${ctx.objectiveCta}
- Elementos de Atención: ${ctx.attentionDirectives.join(' | ') || 'Relevancia emocional'}
- El Por Qué: ${ctx.brandWhy || 'No especificado'}
- Mensaje Central: ${ctx.brandCoreMessage || 'No especificado'}
- Valores & Personalidad: ${ctx.brandValues.join(', ') || 'No esp.'} | ${ctx.brandVoice || 'Cercana'}
- Enemigo Común: ${ctx.brandEnemy || 'No especificado'}
- Nicho: ${ctx.activeNiche}
- Dolores activos: ${ctx.activePains.join(' | ') || 'No especificados'}
- Obligatorio incluir: ${(ctx.rules.include || []).join(' | ') || 'Ninguna'}
- Prohibido: ${(ctx.rules.avoid || []).join(' | ') || 'Ninguna'}
- Idioma y acento: Español neutro latinoamericano (tuteo estándar: tú, tienes, haces, sientes, miras; PROHIBIDO voseo argentino/rioplatense).
- Aprendizaje histórico en redes:
${ctx.performanceMemory?.promptBlock || 'Sin historial previo'}

SECCIONES ACTUALES DEL GUIÓN (COLUMNA IZQUIERDA):
Ángulo: "${script?.angle || ''}"
${scenesMetadata}

SECCIÓN ACTUALMENTE SELECCIONADA POR EL USUARIO:
- ID: ${selectedSection.id || 'scene-1'}
- Nombre: ${selectedSection.name || 'Hook'}
- Tipo: ${selectedSection.type || 'hook'}
- Texto actual: "${selectedSection.text || ''}"

HISTORIAL DE CONVERSACIÓN:
${historyText}
Usuario: ${message}

INSTRUCCIONES:
1. Responde al usuario de forma estratégica, cercana y concisa en español, teniendo en cuenta el guión completo y la sección en foco.
2. Cuando el usuario pida mejorar, reescribir o generar texto:
   - Si pide trabajar sobre la sección seleccionada (o una sola parte), devuelve "proposal" con "mode": "single", "targetSectionId", "targetSectionName" y "text".
   - Si pide escribir o reescribir el guión completo o varias secciones a la vez, devuelve "proposal" con "mode": "multi" y "sections": array con cada sección (conservando los "id", "type" y "name" de las secciones existentes que correspondan, o proponiendo nuevas si añade alguna).
   - Si la pregunta es puramente teórica y no hay texto para reemplazar, pon "proposal": null.

Devuelve ÚNICAMENTE un JSON válido con esta estructura:
{
  "reply": "Tu respuesta conversacional al usuario",
  "proposal": {
    "mode": "single",
    "targetSectionId": "${selectedSection.id || ''}",
    "targetSectionName": "${selectedSection.name || ''}",
    "text": "Texto listo para usar (si mode === single)",
    "sections": [
      { "id": "id_existente", "type": "hook", "name": "Gancho (Hook)", "text": "..." }
    ]
  }
}`;

  const raw = await runOrchestratedPrompt({
    prompt,
    model,
    reasoning,
    orchestrationGoal: isAngleChat
      ? 'Hacer ping-pong creativo sobre el ángulo psicológico del video y proponer una versión lista para usar.'
      : 'Moldear el guión completo o la sección en foco respetando el contexto izquierdo, reglas de marca y ritmo viral.',
    expectJson: true
  });
  if (raw) {
    try {
      const cleanJson = raw.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(cleanJson);
      if (parsed && typeof parsed.reply === 'string') {
        let normalizedProposal = null;
        if (parsed.proposal && typeof parsed.proposal === 'object') {
          if (parsed.proposal.mode === 'multi' && Array.isArray(parsed.proposal.sections) && parsed.proposal.sections.length > 0) {
            normalizedProposal = {
              mode: 'multi',
              sections: parsed.proposal.sections
                .filter(s => s && s.text)
                .map((s, idx) => ({
                  id: s.id || scenesList[idx]?.id || `sec-${idx + 1}`,
                  type: s.type || inferServerSectionType(s, idx),
                  name: s.name || scenesList[idx]?.name || `Sección ${idx + 1}`,
                  text: String(s.text).trim()
                }))
            };
          } else if (parsed.proposal.text) {
            normalizedProposal = {
              mode: 'single',
              targetSectionId: parsed.proposal.targetSectionId || selectedSection.id || '',
              targetSectionName: parsed.proposal.targetSectionName || selectedSection.name || 'Sección',
              text: String(parsed.proposal.text).trim()
            };
          }
        } else if (parsed.suggestedAlternative) {
          normalizedProposal = {
            mode: 'single',
            targetSectionId: parsed.targetSectionId || selectedSection.id || '',
            targetSectionName: selectedSection.name || 'Sección',
            text: String(parsed.suggestedAlternative).trim()
          };
        }

        return {
          reply: parsed.reply.trim(),
          proposal: normalizedProposal
        };
      }
    } catch {
      return {
        reply: raw.trim(),
        proposal: null
      };
    }
  }

  // Intelligent offline fallback
  const lowerMsg = (message || '').toLowerCase();
  const wantsFullScript =
    !isAngleChat &&
    (lowerMsg.includes('guion completo') ||
      lowerMsg.includes('guión completo') ||
      lowerMsg.includes('todo el guion') ||
      lowerMsg.includes('todo el guión') ||
      lowerMsg.includes('todas las secciones') ||
      lowerMsg.includes('reescribe todo') ||
      lowerMsg.includes('rehaz el guion') ||
      lowerMsg.includes('rehaz el guión') ||
      lowerMsg.includes('haz el guion') ||
      lowerMsg.includes('haz el guión'));

  if (wantsFullScript && scenesList.length > 0) {
    const updatedHistory = [...threadHistory, { role: 'user', content: message }];
    const generatedSections = scenesList.map((s, idx) => {
      const secType = inferServerSectionType(s, idx);
      const newText = buildOfflineAlternative({
        ctx,
        sectionType: secType,
        sectionName: s.name,
        currentText: s.voiceover || '',
        existingAlternatives: [s.voiceover || ''],
        chatHistory: updatedHistory
      });
      return {
        id: s.id,
        type: secType,
        name: s.name,
        text: newText
      };
    });

    return {
      reply: `Armé una propuesta completa seccionada para **${ctx.productName}** alineada con tu indicación. Puedes copiarla, editar cualquier parte o pulsar **Reemplazar** para aplicarla a las secciones correspondientes (las versiones actuales quedarán guardadas en su historial).`,
      proposal: {
        mode: 'multi',
        sections: generatedSections
      }
    };
  }

  const singleText = buildOfflineAlternative({
    ctx,
    sectionType: selectedSection.type || 'custom',
    sectionName: selectedSection.name || 'Sección',
    currentText: selectedSection.text || '',
    existingAlternatives: selectedSection.existingAlternatives || [],
    chatHistory: [...threadHistory, { role: 'user', content: message }]
  });

  return {
    reply: isAngleChat
      ? `Aquí tienes un nuevo enfoque de ángulo para **${ctx.productName}** considerando tu idea. Puedes copiarlo, ajustarlo manualmente o reemplazar el ángulo actual.`
      : `Tomé en cuenta el guión completo de **${ctx.productName}** y tu indicación sobre **${selectedSection.name || 'esta sección'}**. Puedes copiar, editar o aplicar directamente esta propuesta:`,
    proposal: {
      mode: 'single',
      targetSectionId: selectedSection.id || '',
      targetSectionName: selectedSection.name || 'Sección',
      text: singleText
    }
  };
}

/**
 * Stage 2: Summarize / Condense full script to fit a shorter target duration
 * without losing key message or violating brand rules.
 */
export async function summarizeScriptForDuration({
  project,
  scenes = [],
  targetDuration = 15,
  angle = '',
  chatHistory = [],
  model = 'Gemini 4 Orchestrator',
  reasoning = 'High'
}) {
  const ctx = buildBrandContext(project);
  const safeTarget = Math.max(4, Number(targetDuration) || 15);
  const targetTotalWords = Math.max(6, Math.round(safeTarget * 2.5));
  const chatSummary = extractChatSummary(chatHistory);

  const prompt = `Actúa como Editor Jefe de Guiones Virales.
El usuario quiere acortar la duración total del video a **${safeTarget} segundos** manteniendo un ritmo natural de locución de ~2.5 palabras/segundo (total aproximado: **${targetTotalWords} palabras** entre todas las escenas).

CONTEXTO:
- Producto: "${ctx.productName}"
- El Por Qué / Mensaje: ${ctx.brandCoreMessage || ctx.brandWhy || 'No especificado'}
- Nicho: ${ctx.activeNiche}
- Ángulo: "${angle || 'Enfoque principal'}"
- Obligatorio incluir: ${(ctx.rules.include || []).join(' | ') || 'Ninguna'}
- Prohibido: ${(ctx.rules.avoid || []).join(' | ') || 'Ninguna'}
- Idioma y acento: Español neutro latinoamericano (tuteo estándar: tú, tienes, haces, sientes, miras; PROHIBIDO voseo argentino/rioplatense).
- Decisiones del chat: ${chatSummary}

ESCENAS ACTUALES A RESUMIR:
${scenes.map((s, i) => `${i + 1}. [id: ${s.id}] ${s.name}: "${s.voiceover}"`).join('\n')}

REGLAS:
1. Conserva exactamente la misma cantidad, IDs y nombres de escenas.
2. Resume las frases eliminando relleno para que la suma de palabras de todas las escenas ronde las ${targetTotalWords} palabras y cada "durationSeconds" sume ${safeTarget} segundos en total.
3. Si existe una escena Hook (escena 1), mantenla <= 3 segundos.

Devuelve ÚNICAMENTE un array JSON válido con el mismo orden de escenas:
[
  {
    "id": "id original",
    "name": "nombre original",
    "durationSeconds": 3,
    "voiceover": "texto resumido y directo"
  }
]`;

  const raw = await runOrchestratedPrompt({
    prompt,
    model,
    reasoning,
    orchestrationGoal: `Condensar el guión completo a ${safeTarget} segundos (~2.5 palabras/seg) conservando impacto y reglas de marca.`,
    expectJson: true
  });
  if (raw) {
    try {
      const clean = raw.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(clean);
      if (Array.isArray(parsed) && parsed.length > 0) {
        const merged = scenes.map((orig, idx) => {
          const match = parsed.find(p => p.id === orig.id) || parsed[idx] || {};
          return {
            ...orig,
            voiceover: (match.voiceover || orig.voiceover || '').trim(),
            durationSeconds: Number(match.durationSeconds) || orig.durationSeconds || 3
          };
        });
        return enrichScenes(merged);
      }
    } catch (err) {
      console.warn('Gemini summarizeScript failed, using local condenser:', err.message);
    }
  }

  // Local proportional condenser fallback
  const currentTotalWords = scenes.reduce(
    (sum, s) => sum + (s.voiceover || '').trim().split(/\s+/).filter(Boolean).length,
    0
  ) || 1;
  const ratio = Math.min(1, targetTotalWords / currentTotalWords);

  let remainingSec = safeTarget;
  const condensed = scenes.map((s, idx) => {
    const words = (s.voiceover || '').trim().split(/\s+/).filter(Boolean);
    const isLast = idx === scenes.length - 1;
    const minWords = idx === 0 ? 4 : 3;
    const desiredWords = Math.max(minWords, Math.round(words.length * ratio));
    const trimmedText =
      words.length > desiredWords
        ? words.slice(0, desiredWords).join(' ').replace(/[,;:\-]+$/, '') + '.'
        : (s.voiceover || '').trim();

    let sec;
    if (isLast) {
      sec = Math.max(2, remainingSec);
    } else {
      const proportionalSec = Math.max(2, Math.round((desiredWords / targetTotalWords) * safeTarget));
      sec = idx === 0 ? Math.min(3, proportionalSec) : proportionalSec;
      remainingSec = Math.max(2, remainingSec - sec);
    }

    return {
      ...s,
      voiceover: trimmedText,
      durationSeconds: sec
    };
  });

  return enrichScenes(condensed);
}

/**
 * Copiloto Visual por escena (Etapa 6):
 * Recibe contexto de 3 capas (Capa 1 escena + % scrub, Capa 2 stats Plantilla × Rol, Capa 3 reglas fase 04_visual)
 * y propone cambios aplicables en 1 clic sobre plantilla, layout, texto en pantalla o elementos Remotion.
 */
export async function chatWithVisualCopilot({
  project = {},
  scene = {},
  sceneIndex = 0,
  message = '',
  threadHistory = [],
  scrubPercent = 50,
  model = 'Gemini 4 Orchestrator',
  reasoning = 'High'
}) {
  const apiKey = getApiKey();
  const sceneTemplates = getRemotionSceneTemplates();
  const styleBlueprints = getStyleBlueprints();
  const elementTemplates = getElementTemplates();
  const currentSlug = scene?.sceneTemplateSlug || 'custom-data-grid-renova';
  const sceneRole = scene?.role || 'development';
  const templateRoleStats = getTemplateRoleStats({ brandId: project?.id || null });
  const memoryBlock = getPromptMemoryBlock('04_visual', project?.id || null, {
    role: sceneRole,
    objective: project?.activeVideo?.objective || null,
    maxChars: 1400
  });
  const activeElements = Array.isArray(scene?.elements)
    ? scene.elements.filter((el) => el.enabled !== false)
    : [];

  const sceneTemplateValues = Object.values(sceneTemplates || {});
  const compiledSlugs = new Set(sceneTemplateValues.map((t) => t.slug));

  const templateCatalogSummary = sceneTemplateValues
    .slice(0, 18)
    .map(
      (t) =>
        `- slug: "${t.slug}" [COMPILADA REMOTION] | título: "${t.title}" | layout: ${t.layoutVariant || 'data-grid'} | motion: ${t.motionPreset || 'precision-curves'} | estilo: ${t.aesthetic || t.category || 'motion'}`
    )
    .join('\n');

  const rescuedBlueprintsSummary = Object.values(styleBlueprints || {})
    .filter((bp) => bp && !compiledSlugs.has(bp.slug))
    .sort((a, b) => {
      const aMatch = (a.recommendedRoles || []).includes(sceneRole) ? 1 : 0;
      const bMatch = (b.recommendedRoles || []).includes(sceneRole) ? 1 : 0;
      return bMatch - aMatch;
    })
    .slice(0, 14)
    .map(
      (bp) =>
        `- slug: "${bp.slug}" [RESCATADA · roles: ${(bp.recommendedRoles || []).join(', ') || 'general'}] | ${String(
          bp.layout_structure || bp.context_situation || ''
        )
          .replace(/\s+/g, ' ')
          .slice(0, 140)}`
    )
    .join('\n');

  const elementCatalogSummary = elementTemplates
    .slice(0, 24)
    .map((el) => `- id: "${el.id}" | "${el.name}" (${el.pack || 'General'}): ${el.description}`)
    .join('\n');

  const recentThread = (Array.isArray(threadHistory) ? threadHistory : [])
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'USUARIO' : 'COPILOTO'}: ${m.content}`)
    .join('\n');

  const prompt = `Eres el Director de Motion & Retención Visual de Remotion Studio.
Tu tarea es ayudar al usuario a mejorar UNA escena específica basándote en su inspección cuadro por cuadro (el usuario está mirando actualmente el ${Math.round(Number(scrubPercent) || 50)}% de la escena).

REGLAS ESTRICTAS:
1. Escribe SIEMPRE en español neutro latinoamericano (tuteo estándar: tú, tienes, haces, mira; PROHIBIDO el voseo argentino).
2. NO descartes plantillas por color claro/oscuro: el Design System cambia la paleta dinámicamente. Elige plantillas solo por rol narrativo, claridad visual e impacto.
3. Si el usuario pide cambiar la plantilla, texto visual o agregar/quitar elementos, incluye un objeto "proposal" ejecutable en 1 clic. Si solo hace una pregunta sin pedir cambio, "proposal" puede ser null.

CAPA 1 — ESCENA ACTUAL (#${sceneIndex + 1}):
- ID: ${scene.id || `scene-${sceneIndex + 1}`}
- Etiqueta: ${scene.label || `Escena ${sceneIndex + 1}`}
- Rol narrativo: ${sceneRole}
- Duración real: ${Number(scene.duration || 4).toFixed(2)}s | Progreso observado: ${Math.round(Number(scrubPercent) || 50)}%
- Calificación actual usuario: ${scene.visualRating ? `${scene.visualRating}★` : 'Sin calificación'}${scene.visualRatingNote ? ` ("${scene.visualRatingNote}")` : ''}
- Plantilla actual: "${currentSlug}" (layout: ${scene.layoutVariant || 'data-grid'}, motion: ${scene.motionPreset || 'precision-curves'})
- Texto locución/escena: "${scene.text || ''}"
- Notas visuales: "${scene.notes || ''}"
- Elementos activos en escena: ${JSON.stringify(
    activeElements.map((e) => ({
      instanceId: e.instanceId,
      elementId: e.elementId,
      name: e.name,
      props: e.props
    }))
  )}

CAPA 2 y 3 — MEMORIA DEL ESTUDIO (NO FILTRADA POR COLOR):
${memoryBlock || 'Sin reglas adicionales aún.'}
- Ranking Plantilla × Rol para "${sceneRole}": ${JSON.stringify(
    templateRoleStats.filter((s) => s.role === sceneRole).slice(0, 5)
  )}

CATÁLOGO DE PLANTILLAS DE ESCENA DISPONIBLES (elegibles independientemente de su color original):
${templateCatalogSummary || '- slug: "custom-data-grid-renova"'}

OTRAS PLANTILLAS RESCATADAS DEL ESTUDIO COMPATIBLES CON "${sceneRole}" (disponibles en Referencias/Prompts/style_blueprints.json para recomendar al usuario compilar):
${rescuedBlueprintsSummary || '- (Aún sin plantillas adicionales fuera de las compiladas)'}

CATÁLOGO DE ELEMENTOS MODULARES DISPONIBLES:
${elementCatalogSummary}

HISTORIAL RECIENTE DEL CHAT:
${recentThread || '(Primer mensaje sobre esta escena)'}

MENSAJE DEL USUARIO:
"${message}"

Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "reply": "Respuesta breve, accionable y directa al usuario (máx 3 párrafos cortos).",
  "proposal": {
    "mode": "scene_update",
    "targetSceneId": "${scene.id || `scene-${sceneIndex + 1}`}",
    "summary": "Resumen corto de la mejora en 1 línea",
    "patch": {
      "sceneTemplateSlug": "opcional: slug exacto del catálogo si conviene cambiar plantilla",
      "layoutVariant": "opcional",
      "motionPreset": "opcional",
      "addElementId": "opcional: id exacto de elemento modular a agregar",
      "addElementProps": { "opcional": "props iniciales para addElementId" },
      "updateFirstElementProps": { "opcional": "props a actualizar en el elemento principal de la escena" }
    }
  },
  "suggestedRule": {
    "phase": "04_visual",
    "text": "opcional o null: regla general reutilizable <= 180 caracteres si este feedback enseña un patrón valioso para futuros videos"
  }
}`;

  if (apiKey) {
    try {
      const rawText = await runOrchestratedPrompt({
        prompt,
        model,
        reasoning,
        orchestrationGoal: `Diagnosticar la escena ${sceneIndex + 1} (${sceneRole}) observada al ${Math.round(
          Number(scrubPercent) || 50
        )}% y proponer mejora ejecutable en Remotion.`,
        expectJson: true
      });
      if (rawText) {
        const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanJson);
        if (parsed && typeof parsed.reply === 'string') {
          let validProposal = parsed.proposal || null;
          if (validProposal?.patch?.sceneTemplateSlug) {
            const exists = sceneTemplateValues.find((t) => t.slug === validProposal.patch.sceneTemplateSlug);
            if (!exists) {
              delete validProposal.patch.sceneTemplateSlug;
            } else {
              validProposal.patch.layoutVariant = validProposal.patch.layoutVariant || exists.layoutVariant;
              validProposal.patch.motionPreset = validProposal.patch.motionPreset || exists.motionPreset;
            }
          }
          if (validProposal?.patch?.addElementId) {
            const elExists = elementTemplates.find((e) => e.id === validProposal.patch.addElementId);
            if (!elExists) {
              delete validProposal.patch.addElementId;
            }
          }
          const suggestedRule =
            parsed.suggestedRule && typeof parsed.suggestedRule.text === 'string' && parsed.suggestedRule.text.trim()
              ? { phase: parsed.suggestedRule.phase || '04_visual', text: parsed.suggestedRule.text.trim() }
              : null;
          return {
            reply: parsed.reply.trim(),
            proposal: validProposal,
            suggestedRule
          };
        }
      }
    } catch (err) {
      console.warn('chatWithVisualCopilot Gemini error, using local advisor:', err.message);
    }
  }

  // Fallback determinista útil si no hay API key o falla la red
  const altTemplate =
    sceneTemplateValues.find((t) => t.slug !== currentSlug) || sceneTemplateValues[0] || { slug: currentSlug, title: currentSlug };
  const wantsStatsOrChart = /dato|cifra|n[uú]mero|porcent|estad/i.test(message);
  const wantsList = /paso|lista|punto|check/i.test(message);
  const addElementId = wantsStatsOrChart
    ? 'el-stat-counter'
    : wantsList
    ? 'el-checklist-animated'
    : activeElements.length === 0
    ? 'el-tiktok-captions'
    : '';

  return {
    reply: `Revisando la Escena ${sceneIndex + 1} (${sceneRole}) alrededor del ${Math.round(
      Number(scrubPercent) || 50
    )}% de avance: conviene probar la plantilla "${altTemplate.title || altTemplate.slug}" (conservando la paleta de tu Design System) ${
      addElementId ? `y sumar el elemento "${addElementId}" para dar mayor claridad visual sin recargar la pantalla.` : 'ajustando el peso tipográfico principal para mejorar la lectura en 1 segundo.'
    }`,
    proposal: {
      mode: 'scene_update',
      targetSceneId: scene.id || `scene-${sceneIndex + 1}`,
      summary: `Cambiar a "${altTemplate.title || altTemplate.slug}"${addElementId ? ` + ${addElementId}` : ''}`,
      patch: {
        sceneTemplateSlug: altTemplate.slug,
        layoutVariant: altTemplate.layoutVariant || 'split-card',
        motionPreset: altTemplate.motionPreset || 'apple-spring',
        ...(addElementId ? { addElementId } : {})
      }
    },
    suggestedRule: null
  };
}

/**
 * Auto-Consolidación estilo AutoDream (MIRIX-2.0):
 * analiza episodios evaluados (estrellas + fixes + métricas Instagram) y reglas vigentes,
 * proponiendo hasta 3 reglas nuevas pendientes de aprobación con provenance (evidenceEpisodeIds)
 * y opcionalmente fusionando duplicados en Capa 3.
 */
export async function consolidateLearningMemoryWithAI({
  brandId = null,
  model = 'Gemini 4 Orchestrator',
  reasoning = 'High'
} = {}) {
  const apiKey = getApiKey();
  const memory = getLearningMemory();
  const relevantEpisodes = memory.episodes.filter((ep) => (brandId ? ep.brandId === brandId : true));
  const stats = getTemplateRoleStats({ brandId });
  const validEpIds = new Set(relevantEpisodes.map((e) => e.id));
  const validPhaseIds = new Set(LEARNING_PHASES.map((p) => p.id));

  if (relevantEpisodes.length === 0) {
    const applied = applyConsolidationBatch({ newRules: [], mergeGroups: [] });
    return {
      summary: 'No hay episodios evaluados todavía para consolidar. Califica escenas (1–5★) o vincula métricas de Reels primero.',
      added: [],
      mergedCount: 0,
      memory: applied.memory,
      templateRoleStats: stats
    };
  }

  if (apiKey) {
    try {
      const compactEpisodes = relevantEpisodes.slice(-25).map((ep) => ({
        id: ep.id,
        role: ep.role,
        template: ep.sceneTemplateSlug,
        stars: ep.stars,
        fix: ep.fixApplied || '',
        note: ep.note || '',
        ig: ep.socialMetrics
          ? {
              rating: ep.socialMetrics.rating,
              ret: ep.socialMetrics.retentionPct,
              saves: ep.socialMetrics.saves
            }
          : null
      }));

      const compactRules = {};
      for (const ph of LEARNING_PHASES) {
        compactRules[ph.id] = (memory.rulesByPhase[ph.id] || []).map((r) => ({
          id: r.id,
          text: r.text,
          approved: r.approved
        }));
      }

      const prompt = `Eres el Motor de Consolidación AutoDream de Cerebro IA.
Analiza episodios reales de evaluación visual/redes y las reglas actuales de Capa 3 para extraer patrones reutilizables con trazabilidad exacta.

REGLAS:
1. Español neutro latinoamericano (tú, tienes, haces).
2. No menciones ni filtres por color claro/oscuro.
3. Propón como máximo 3 reglas NUEVAS y concretas (<= 170 caracteres), cada una citando sus IDs exactos de episodio en "evidenceEpisodeIds". No repitas reglas que ya existan.
4. Si detectas 2+ reglas redundantes en una misma fase, agrúpalas en "mergeGroups".

EPISODIOS REALES (${compactEpisodes.length}):
${JSON.stringify(compactEpisodes)}

ESTADÍSTICAS (PLANTILLA × ROL):
${JSON.stringify(stats.slice(0, 10))}

REGLAS ACTUALES DE CAPA 3:
${JSON.stringify(compactRules)}

Devuelve ÚNICAMENTE un JSON estricto:
{
  "summary": "Resumen breve en 1-2 líneas de los patrones detectados.",
  "newRules": [
    {
      "phase": "04_visual",
      "text": "Regla accionable y concisa",
      "role": "hook o null",
      "evidenceEpisodeIds": ["id_exacto_del_episodio"]
    }
  ],
  "mergeGroups": [
    {
      "phase": "04_visual",
      "keepRuleId": "id_regla_a_conservar",
      "removeRuleIds": ["id_regla_duplicada"],
      "mergedText": "Texto unificado mejorado"
    }
  ]
}`;

      const rawText = await runOrchestratedPrompt({
        prompt,
        model,
        reasoning,
        orchestrationGoal: 'Consolidar aprendizajes episódicos en reglas reutilizables de Capa 3 con trazabilidad.',
        expectJson: true
      });
      if (rawText) {
        const cleanJson = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
        const parsed = JSON.parse(cleanJson);
        if (parsed && typeof parsed === 'object') {
          const cleanNew = (Array.isArray(parsed.newRules) ? parsed.newRules : [])
            .slice(0, 3)
            .filter((r) => r && r.text && validPhaseIds.has(r.phase || '04_visual'))
            .map((r) => ({
              phase: r.phase || '04_visual',
              text: String(r.text).trim(),
              brandId: brandId || null,
              role: r.role || null,
              source: 'autodream',
              approved: false,
              evidenceEpisodeIds: (Array.isArray(r.evidenceEpisodeIds) ? r.evidenceEpisodeIds : []).filter((id) =>
                validEpIds.has(id)
              )
            }));
          const cleanMerges = Array.isArray(parsed.mergeGroups) ? parsed.mergeGroups : [];
          const applied = applyConsolidationBatch({ newRules: cleanNew, mergeGroups: cleanMerges });
          return {
            summary: parsed.summary || `Consolidación lista: ${applied.added.length} reglas propuestas y ${applied.mergedCount} fusionadas.`,
            added: applied.added,
            mergedCount: applied.mergedCount,
            memory: applied.memory,
            templateRoleStats: getTemplateRoleStats({ brandId })
          };
        }
      }
    } catch (err) {
      console.warn('consolidateLearningMemoryWithAI Gemini fallback:', err.message);
    }
  }

  // Fallback determinista sin gastar LLM: detecta mejores/peores pares (Plantilla × Rol) con respaldo exacto
  const existingTexts = new Set(
    LEARNING_PHASES.flatMap((ph) => (memory.rulesByPhase[ph.id] || []).map((r) => r.text.toLowerCase()))
  );
  const candidateRules = [];
  for (const row of stats) {
    if (candidateRules.length >= 2) break;
    if (row.ratedCount >= 1 && row.avgStars >= 4) {
      const evIds = relevantEpisodes
        .filter((e) => e.sceneTemplateSlug === row.sceneTemplateSlug && e.role === row.role && (e.stars || 0) >= 4)
        .map((e) => e.id);
      const text = `Priorizar "${row.sceneTemplateSlug}" para rol "${row.role}" (promedio ${row.avgStars}★ en ${evIds.length} escena(s)).`;
      if (!existingTexts.has(text.toLowerCase())) {
        candidateRules.push({
          phase: '04_visual',
          text,
          brandId: brandId || null,
          role: row.role,
          source: 'autodream',
          approved: false,
          evidenceEpisodeIds: evIds
        });
      }
    } else if (row.lowRatingsCount >= 1) {
      const evIds = relevantEpisodes
        .filter((e) => e.sceneTemplateSlug === row.sceneTemplateSlug && e.role === row.role && (e.stars || 5) <= 2)
        .map((e) => e.id);
      const text = `Evitar o ajustar "${row.sceneTemplateSlug}" en rol "${row.role}" cuando baje de 3★; revisar densidad y ritmo visual.`;
      if (!existingTexts.has(text.toLowerCase())) {
        candidateRules.push({
          phase: '04_visual',
          text,
          brandId: brandId || null,
          role: row.role,
          source: 'autodream',
          approved: false,
          evidenceEpisodeIds: evIds
        });
      }
    }
  }

  const applied = applyConsolidationBatch({ newRules: candidateRules, mergeGroups: [] });
  return {
    summary:
      applied.added.length > 0
        ? `Auto-consolidación completada: ${applied.added.length} regla(s) propuesta(s) con respaldo directo para tu aprobación.`
        : 'Sin nuevos patrones para proponer respecto a las reglas vigentes.',
    added: applied.added,
    mergedCount: 0,
    memory: applied.memory,
    templateRoleStats: getTemplateRoleStats({ brandId })
  };
}
