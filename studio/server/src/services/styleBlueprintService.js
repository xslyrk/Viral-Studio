import fs from 'fs';
import os from 'os';
import path from 'path';
import { WORKSPACE_ROOT, runCommand } from '../utils/env.js';

const BLUEPRINTS_DIR = path.resolve(WORKSPACE_ROOT, 'Referencias/Prompts');
const BLUEPRINTS_PATH = path.resolve(BLUEPRINTS_DIR, 'style_blueprints.json');

const PILOT_BLUEPRINTS = {
  'ror-fly-880547': {
    slug: 'ror-fly-880547',
    palette: ['#FAF6F0', '#FFFFFF', '#1E1E1E', '#D6453A', '#8C857B'],
    context_situation:
      '1. Situación Visual en Escena (Actor → Acción → Receptor):\n' +
      '- Construcción causal paso a paso de una fórmula o mezcla: un envase emisor ({{ENVASE_EMISOR}} — botella/gotero/dispensador, reemplazable por la foto del producto del usuario) entra por la esquina superior izquierda, se inclina ~55°, vierte un chorro líquido curvo hacia un recipiente receptor central con hielos ({{RECIPIENTE_RECEPTOR}}), vaciando progresivamente el emisor mientras sube el nivel medido en el vaso, y luego se endereza a su posición vertical de reposo.\n\n' +
      '2. Variables y Actores Reemplazables del Proyecto:\n' +
      '- {{ENVASE_EMISOR}} (replaceableWithProduct: true): Botella o envase protagonista que el usuario puede sustituir por la foto real de su producto conservando la rotación y el vertido animado.\n' +
      '- {{RECIPIENTE_RECEPTOR}}: Vaso o contenedor medido que recibe cada ingrediente/beneficio por capas.\n' +
      '- {{PASOS_GUIÓN}}: Cada etapa del guion actualiza el paso numerado (STEP X OF N) en la tarjeta derecha y avanza el nodo correspondiente de la línea de tiempo inferior.\n' +
      '- {{MÉTRICAS}}: Dosis, mililitros o porcentajes junto a las cotas laterales de medición (- 1 dose / 30 ml).\n\n' +
      '3. Adaptabilidad por Escena:\n' +
      '- Ideal para demostrar dosificación, preparación o absorción real de un producto en 1 o varios pasos consecutivos manteniendo la estética editorial de papel crema (#FAF6F0) y contorno de tinta (#1E1E1E).',
    typography:
      '1. Titular Principal / Display: Letras redondeadas tipo cómic técnico / retro editorial (estilo Fredoka / Varela Round / Nunito Black) en color coral #D6453A con contorno de tinta negra 2px (#1E1E1E) y ligera sombra desplazada; usado en título superior y cifras clave ({{CIFRA_PASO}}).\n' +
      '2. Subtítulos y Cifras Destacadas: Sans geométrica bold en negro tinta (#1E1E1E) para el concepto de la tarjeta ("{{CONCEPTO}}") y subtítulo editorial fino centrado debajo del título con separadores de punto medio (·).\n' +
      '3. Etiquetas Técnicas / Micro-copy: Tipografía compacta mayúscula de bajo peso (#8C857B) para encabezados de paso ("STEP X OF 6"), cotas numéricas junto a líneas guía y etiquetas debajo de cada nodo de la línea de tiempo.\n' +
      '4. Alineación y Contraste: Título centrado arriba; cifras y cuerpo alineados a la izquierda dentro de tarjeta blanca bordeada (#FFFFFF con borde 1.5px #1E1E1E); alto contraste tinta sobre papel cálido (#FAF6F0).',
    layout_structure:
      'Composición asimétrica horizontal sobre lienzo crema: emisor vertical arriba a la izquierda ({{ENVASE_EMISOR}}) que se inclina hacia el recipiente receptor medido en el tercio izquierdo-centro; tarjeta informativa con borde y sombra dura a la derecha; línea de tiempo de nodos numerados en el borde inferior.',
    motion_style:
      '1. Movimiento de Cámara y Escena:\n' +
      '- Cámara 100% fija en plano general editorial, manteniendo título superior y línea de pasos inferior como marco anclado constante.\n\n' +
      '2. Coreografía Causal y Física de Actores (Canvas/Remotion):\n' +
      '- Fase Entrada (0–16%): Botella emisora y vaso receptor entran con amortiguación limpia.\n' +
      '- Fase Vertido e Interacción (16–72%): El envase emisor se traslada sobre la boca del vaso e inclina -55°, dibujando un chorro Bézier continuo hacia el líquido interior; el nivel del líquido dentro de la botella desciende mientras el nivel dentro del recipiente sube con onda sinusoidal.\n' +
      '- Fase Asentamiento (72–88%): El chorro se corta limpiamente de arriba hacia abajo, la botella se endereza a 0° en la esquina izquierda y brota la cota lateral (- 30 ml).\n' +
      '- Tarjeta derecha y nodos inferiores avanzan sincronizados con barra de progreso y checkmarks en #D6453A.',
    visual_actors: [
      {
        id: 'actor-bottle-emitter',
        role: 'emitter',
        shape: 'Botella / envase vertical con etiqueta frontal',
        labelPlaceholder: '{{ENVASE_EMISOR}}',
        replaceableWithProduct: true,
        defaultAssetKind: 'bottle',
        actionSummary: 'Entra vertical arriba-izquierda, se inclina ~55° sobre la boca del vaso mientras se vacía y regresa vertical.',
        animationMechanics: 'translate + rotate(-55deg → 0deg) + drenado interno sincronizado (90% → 25%)'
      },
      {
        id: 'actor-pour-stream',
        role: 'connector',
        shape: 'Chorro líquido curvo Bézier con contorno de tinta',
        labelPlaceholder: '{{LIQUIDO_ACTIVO}}',
        replaceableWithProduct: false,
        defaultAssetKind: 'none',
        actionSummary: 'Conecta la boquilla inclinada de la botella con la superficie ascendente del recipiente durante el vertido.',
        animationMechanics: 'path_stroke_dashoffset + destello de impacto mientras dura el giro'
      },
      {
        id: 'actor-measured-vessel',
        role: 'receptor',
        shape: 'Vaso / recipiente trapezoidal con contorno de tinta, hielos internos y cota lateral',
        labelPlaceholder: '{{RECIPIENTE_RECEPTOR}}',
        replaceableWithProduct: false,
        defaultAssetKind: 'cup',
        actionSummary: 'Recibe el chorro, sube su nivel líquido con onda sinusoidal, mece bloques internos y muestra la cota lateral.',
        animationMechanics: 'fill_level(15% → 78%) + sin_wave + marker_fade_in'
      },
      {
        id: 'actor-step-card',
        role: 'text_card',
        shape: 'Tarjeta blanca redondeada con borde 2.5px #1E1E1E, sombra dura y barra de progreso',
        labelPlaceholder: '{{PASO_Y_DOSIS}}',
        replaceableWithProduct: false,
        defaultAssetKind: 'none',
        actionSummary: 'Muestra STEP X OF N, cifra de medida con contorno coral y barra de progreso que completa al finalizar el paso.',
        animationMechanics: 'card_entrance + pill_progress_width'
      },
      {
        id: 'actor-timeline-stepper',
        role: 'stepper',
        shape: 'Línea horizontal de nodos circulares numerados',
        labelPlaceholder: '{{SECUENCIA_PASOS}}',
        replaceableWithProduct: false,
        defaultAssetKind: 'none',
        actionSummary: 'Activa secuencialmente los nodos con relleno coral #D6453A y checkmark blanco.',
        animationMechanics: 'staggered_node_activation'
      }
    ],
    causal_beats: [
      { window: '0%-16%', primaryActor: 'actor-bottle-emitter', targetActor: 'actor-measured-vessel', verb: 'entra y se posiciona', trajectory: 'Entrada izquierda superior + vaso anclado' },
      { window: '16%-72%', primaryActor: 'actor-bottle-emitter', targetActor: 'actor-measured-vessel', verb: 'se inclina -55°, se vacía y vierte chorro', trajectory: 'Boquilla → chorro curvo → ascenso líquido en vaso' },
      { window: '72%-88%', primaryActor: 'actor-bottle-emitter', targetActor: 'actor-measured-vessel', verb: 'corta flujo, se endereza y revela cota', trajectory: 'Retorno a 0° + aparición de marca técnica lateral' }
    ],
    style_prompt: `<direction>
Estilo de animación explainer ilustrado tipo boceto técnico editorial, completamente limpio y agnóstico de nicho.
</direction>
<palette_hex>
Fondo lienzo: #FAF6F0 | Superficie tarjeta: #FFFFFF | Tinta/Contornos: #1E1E1E | Acento líquido/progreso: #D6453A | Cotas secundarias: #8C857B
</palette_hex>
<typography>
Titulares retro redondeados extra-bold en coral (#D6453A) con contorno negro de 2px (#1E1E1E), subtítulos centrados separados por punto medio (·) y micro-etiquetas técnicas mayúsculas en #8C857B.
</typography>
<layout>
- Escena asimétrica editorial: envase emisor ({{ENVASE_EMISOR}}) arriba a la izquierda que vierte hacia el recipiente medido central ({{RECIPIENTE_RECEPTOR}}) mientras la tarjeta con borde de tinta ({{PASO_Y_DOSIS}}) y la línea de nodos inferiores sincronizan el paso.
</layout>
<motion_choreography>
1. Cámara fija editorial.
2. Envase emisor se inclina -55°, proyecta chorro curvo hacia el recipiente y se vacía progresivamente mientras el recipiente se llena por capas con onda suave.
3. Corte del chorro, retorno del envase a vertical, aparición de cota lateral y avance de checkmark en el stepper inferior.
</motion_choreography>`,
    source: 'pilot_vision',
    optimizedAt: '2026-11-17T18:55:00.000Z'
  },
  'twoclipping-402193': {
    slug: 'twoclipping-402193',
    palette: ['#EAE8E3', '#141416', '#FFFFFF', '#FF6B35', '#7C3AED'],
    context_situation:
      '1. Situación Visual en Escena:\n' +
      '- Un único módulo o tarjeta de interfaz central que muta de forma continua sin cortes, pasando por 6 a 8 micro-estados interactivos guiados por un cursor real.\n\n' +
      '2. Variables que Conecta del Proyecto:\n' +
      '- {{ESTADOS_PRODUCTO}}: Cada transición del módulo representa un beneficio, paso del guion o prueba del mensaje central de la marca.\n' +
      '- {{DATO_GRAFICA}}: Indicadores numéricos o barras de resultado dentro del estado de gráfica.\n\n' +
      '3. Adaptabilidad por Escena:\n' +
      '- Funciona perfecto para demos digitales, recorridos de producto o desglose de beneficios en un solo flujo continuo. Se puede combinar con otras escenas en contextos distintos conservando el estilo de tarjetas y físicas de resorte.',
    typography:
      '1. Titular Principal / Display: Una sola familia UI geométrica limpia (Geist / SF Pro Display, peso 600–700, tracking -0.02em) en blanco puro sobre tarjetas oscuras (#141416) o tinta negra sobre botones claros.\n' +
      '2. Subtítulos y Cifras Destacadas: Números tabulares (`font-variant-numeric: tabular-nums`) para contadores de tiempo, volumen y ejes de gráficas.\n' +
      '3. Etiquetas Técnicas / Micro-copy: Etiquetas compactas 11–13px con opacidad 60–70% para estados de interfaz, atajos (⌘K) y tooltips.\n' +
      '4. Alineación y Contraste: Alineación estricta a grilla UI dentro de un único módulo que se transforma; sin glows ni sombras borrosas sobre texto.',
    layout_structure:
      'Lienzo gris cálido minimalista (#EAE8E3) con un único contenedor UI central que se transforma continuamente entre estados (botón, cargador, reproductor, deslizador, pestañas, gráfica y paleta de comandos).',
    motion_style:
      '1. Movimiento de Cámara y Escena:\n' +
      '- Cámara dinámica virtual que hace zoom continuo (scale/translate) para que cada estado metamórfico llene exactamente el encuadre sin cortes duros.\n' +
      '- Loop perfecto: la posición, escala y velocidad de la cámara en el último fotograma coinciden exactamente con el primero.\n\n' +
      '2. Movimiento de Elementos Internos y Física (SVG/GSAP):\n' +
      '- Todo calculado mediante función pura de tiempo seek(t) usando respuestas al escalón de resortes amortiguados (closed-form springs) con mínimo overshoot.\n' +
      '- Un único contenedor cambia ancho, alto, border-radius y color de fondo mientras el texto interno hace cross-blur de entrada y salida sin superponerse.\n' +
      '- Cursor vectorial real guiando cada interacción: los indicadores de pestañas y toggles estiran su borde delantero con un resorte más rápido que el borde trasero (efecto líquido).',
    style_prompt: `<direction>
Motion UI de nivel Dribbble basado en un único contenedor metamórfico: nunca hay cortes duros, el mismo bloque cambia tamaño, radio y color mientras su contenido hace cross-blur limpio.
</direction>
<palette_hex>
Lienzo: #EAE8E3 | Superficie UI oscura: #141416 | Texto/Superficie clara: #FFFFFF | Acento principal: #FF6B35 | Gradiente secundario: #7C3AED
</palette_hex>
<typography>
Una sola familia UI geométrica (Geist / Inter), pesos 500–700, números tabulares en indicadores y micro-etiquetas nítidas sin glows ni sombras sucias.
</typography>
<layout>
- Un único módulo centrado que escala con la cámara para llenar el encuadre en cada fase ({{ESTADO_1}} → {{ESTADO_2}} → {{ESTADO_3}}).
- Cursor vectorial visible ejecutando clics y arrastres reales sobre controles de la interfaz.
</layout>
<motion_choreography>
1. Todo animado desde función pura de tiempo seek(t) sin transiciones CSS ni timers aleatorios.
2. Resortes físicos con mínimo overshoot; los indicadores de pestañas/toggles estiran su borde delantero antes que el trasero.
3. Loop perfecto: el último fotograma coincide exactamente en posición, escala y cursor con el primero.
</motion_choreography>`,
    source: 'pilot_vision',
    optimizedAt: '2026-11-16T19:53:00.000Z'
  },
  'anabology-491441': {
    slug: 'anabology-491441',
    palette: ['#E6EAE4', '#18181B', '#111111', '#F59E0B', '#D946EF'],
    context_situation:
      '1. Situación Visual en Escena:\n' +
      '- Narrativa tipo manifiesto audiovisual en collage rápido: recortes visuales expresivos acompañan frases rítmicas gigantes que golpean al ritmo del audio.\n\n' +
      '2. Variables que Conecta del Proyecto:\n' +
      '- {{POR_QUE_MARCA}}: La tesis provocadora y el propósito de la marca aparecen como titulares recortados protagonistas.\n' +
      '- {{DOLORES_Y_PRUEBAS}}: Escenas intercaladas de contraste rápido mostrando frustraciones y revelación de la solución.\n\n' +
      '3. Adaptabilidad por Escena:\n' +
      '- Ideal para ganchos emocionales o manifiestos de marca. Cada escena puede cambiar de situación visual (primer plano de personaje, tablero de notas, tipografía gigante) manteniendo la textura papelera y los colores de acento.',
    typography:
      '1. Titular Principal / Display: Tipografía editorial brutalista de alto peso (sans condensada ultra-bold / grotesca pesada) en negro #111111 con bloques recortados tipo collage e inclinación ligera.\n' +
      '2. Subtítulos y Cifras Destacadas: Frases rítmicas de alto tamaño ocupando el tercio despejado del encuadre para lectura inmediata al ritmo del audio.\n' +
      '3. Etiquetas Técnicas / Micro-copy: Rótulos tipo sticker o recorte de periódico con fondos amarillos (#F59E0B) y magenta (#D946EF) de alto contraste.\n' +
      '4. Alineación y Contraste: Asimetría intencional entre personaje/gráfico a un lado y bloques de texto masivos en el opuesto sobre textura papelera (#E6EAE4).',
    layout_structure:
      'Composición tipo collage en capas con textura papelera, recortes visuales asimétricos y titulares cinéticos gigantes ocupando zonas despejadas del encuadre.',
    motion_style:
      '1. Movimiento de Cámara y Escena:\n' +
      '- Cortes rápidos sincronizados al beat cada 0.8–1.5 segundos, alternando planos cerrados con texto gigante y escenas multipanel en collage.\n' +
      '- Micro-sacudidas de cámara sutiles en golpes rítmicos fuertes y desplazamientos tipo transición de papel.\n\n' +
      '2. Movimiento de Elementos Internos y Física (Canvas/GSAP):\n' +
      '- Animación tipo stop-motion / papery feel (24fps o escalonado) con rotación leve (2°–4°) en recortes y tarjetas.\n' +
      '- Texto cinético que entra palabra por palabra o por bloques al beat con cambio brusco de escala y opacidad sin suavizados blandos.',
    style_prompt: `<direction>
Estética collage papelera e internet brutalism de alto impacto rítmico, evitando acabados plásticos genéricos y priorizando textura orgánica y tipografía protagonista.
</direction>
<palette_hex>
Base papel: #E6EAE4 | Bloques oscuros: #18181B | Tinta principal: #111111 | Acento cálido: #F59E0B | Acento vibrante: #D946EF
</palette_hex>
<typography>
Titulares gigantes en negrita extrema con contraste de escala frente a subtítulos flotantes dinámicos integrados en zonas limpias del fondo.
</typography>
<layout>
- Separación clara entre protagonista visual a un lado y bloques tipográficos masivos ({{TITULAR_GANCHO}}, {{FRASE_CLAVE}}) en el tercio opuesto.
- Capas superpuestas con bordes recortados, grano sutil y tarjetas insertadas tipo recorte editorial.
</layout>
<motion_choreography>
1. Entradas secas por golpe de ritmo cada 0.8–1.5s con micro-desplazamiento papelero y rotación leve (2°–4°).
2. Alternancia entre planos cerrados con texto gigante y composiciones multipanel con ritmo acelerado.
</motion_choreography>`,
    source: 'pilot_vision',
    optimizedAt: '2026-11-16T19:53:00.000Z'
  },
  'moritzkremb-466494': {
    slug: 'moritzkremb-466494',
    palette: ['#F8FAFC', '#FFFFFF', '#0F172A', '#3B82F6', '#64748B'],
    context_situation:
      '1. Situación Visual en Escena:\n' +
      '- Presentación limpia de propuesta de valor: una promesa central aparece en pantalla seguida de tarjetas flotantes que muestran el "cómo funciona" y sus beneficios tangibles.\n\n' +
      '2. Variables que Conecta del Proyecto:\n' +
      '- {{MENSAJE_CENTRAL}}: Titular principal en contraste sans + itálica serif respondiendo al Por Qué de la empresa.\n' +
      '- {{BENEFICIOS_GUION}}: Tarjetas UI modulares alimentadas por las escenas de desarrollo y prueba del guion.\n\n' +
      '3. Adaptabilidad por Escena:\n' +
      '- Excelente para lanzamientos, anuncios de conversión y explicaciones de valor. Otras escenas pueden introducir contexto de cliente real o demostración física conservando el lienzo claro y tarjetas limpias.',
    typography:
      '1. Titular Principal / Display: Combinación editorial moderna: sans-serif geométrica semi-bold (#0F172A, tracking -0.03em) mezclada con una palabra clave en serif itálica elegante (estilo Instrument Serif / Playfair Italic) para crear énfasis visual.\n' +
      '2. Subtítulos y Cifras Destacadas: Texto secundario limpio en gris pizarra (#64748B) con jerarquía de tarjetas UI claras.\n' +
      '3. Etiquetas Técnicas / Micro-copy: Badges redondeados tipo píldora en azul suave (#3B82F6) dentro de maquetas de producto.\n' +
      '4. Alineación y Contraste: Titulares centrados en la cabecera seguidos de tarjetas alineadas en retícula limpia sobre fondo luminoso #F8FAFC.',
    layout_structure:
      'Lienzo claro luminoso con titular centrado arriba y tarjetas de interfaz flotantes en perspectiva sutil mostrando métricas, flujos y beneficios clave.',
    motion_style:
      '1. Movimiento de Cámara y Escena:\n' +
      '- Cámara fluida con zooms suaves hacia la tarjeta o función protagonista mientras el fondo luminoso mantiene aire negativo alrededor.\n' +
      '- Transición ordenada por capítulos (Gancho → Problema → Maqueta de solución → CTA) sin saturación visual.\n\n' +
      '2. Movimiento de Elementos Internos y Física (SVG/GSAP):\n' +
      '- Entrada del titular con GSAP power3.out (desplazamiento vertical corto de 24px + opacidad) y resaltado secuencial de la palabra en itálica.\n' +
      '- Aparición en cascada (stagger 0.08s) de tarjetas UI elevadas (#FFFFFF) con sombras suaves y enfoque dinámico sobre indicadores activos.',
    style_prompt: `<direction>
Video de presentación de producto moderno y pulido sobre fondo claro luminoso con tarjetas UI flotantes de alta nitidez y jerarquía tipográfica editorial.
</direction>
<palette_hex>
Fondo: #F8FAFC | Tarjetas elevadas: #FFFFFF | Tinta titular: #0F172A | Acento interactivo: #3B82F6 | Texto secundario: #64748B
</palette_hex>
<typography>
Titular protagonista en gris pizarra profundo (#0F172A) combinando sans geométrica semi-bold con una palabra clave en itálica serif para dar ritmo visual.
</typography>
<layout>
- Cabecera con promesa concisa ({{TITULAR_PRINCIPAL}}) seguida de maquetas modulares de producto ({{MODULO_1}}, {{MODULO_2}}) con sombras suaves y bordes finos.
- Transición por capítulos: Problema → Solución en tarjetas → Cierre con llamado a la acción ({{CTA}}).
</layout>
<motion_choreography>
1. Entrada rápida con GSAP power3.out (desplazamiento Y + opacidad) y resaltado progresivo de la palabra en cursiva.
2. Stagger elegante de tarjetas UI (0.08s entre elementos) con zoom sutil de enfoque sobre el beneficio activo.
</motion_choreography>`,
    source: 'pilot_vision',
    optimizedAt: '2026-11-16T19:53:00.000Z'
  },
  'deedydas-252537': {
    slug: 'deedydas-252537',
    palette: ['#FFFFFF', '#F4F4F5', '#09090B', '#2563EB', '#10B981'],
    context_situation:
      '1. Situación Visual en Escena:\n' +
      '- Comparativa visual de alto contraste ("Antes con fricción vs. Después optimizado") donde elementos lentos o redundantes desaparecen dejando el mecanismo ganador.\n\n' +
      '2. Variables que Conecta del Proyecto:\n' +
      '- {{DOLOR_ACTUAL}}: Bloque o diagrama inicial mostrando el desperdicio o frustración de la audiencia.\n' +
      '- {{MECANISMO_UNICO}}: Transformación visual hacia la solución de la marca y su Por Qué central.\n\n' +
      '3. Adaptabilidad por Escena:\n' +
      '- Perfecta para ganchos disruptivos y argumentos lógicos en menos de 20s. Puedes combinar esta situación comparativa en la escena 2 con otro contexto (ej. testimonio o fórmula) en la escena 3.',
    typography:
      '1. Titular Principal / Display: Sans-serif geométrica ultra-nítida en negro puro (#09090B, peso 800, tracking -0.035em) con frases cortas de 3 a 6 palabras centradas sobre lienzo blanco puro.\n' +
      '2. Subtítulos y Cifras Destacadas: Contadores numéricos y porcentajes comparativos en peso bold azul (#2563EB) o verde éxito (#10B981).\n' +
      '3. Etiquetas Técnicas / Micro-copy: Rótulos vectoriales mínimos en gris neutro (#71717A) conectados a nodos SVG.\n' +
      '4. Alineación y Contraste: Máximo contraste blanco/negro con abundante espacio negativo para lectura instantánea en menos de 1 segundo.',
    layout_structure:
      'Lienzo blanco minimalista con diagramas vectoriales limpios, comparativas visuales antes/después y frases breves de máximo 4–6 palabras por golpe.',
    motion_style:
      '1. Movimiento de Cámara y Escena:\n' +
      '- Cortes directos y quirúrgicos entre escenas cada 1.5–2 segundos con transiciones de escala centrada o barrido limpio.\n' +
      '- Cámara estable con énfasis en claridad esquemática tipo keynote.\n\n' +
      '2. Movimiento de Elementos Internos y Física (SVG/GSAP):\n' +
      '- Aparición veloz de frases con GSAP back.out(1.4) y compresión/eliminación animada de bloques redundantes.\n' +
      '- Dibujo dinámico de conectores SVG entre nodos y barras de rendimiento que crecen hacia su meta final con easing expo.out.',
    style_prompt: `<direction>
Explainer ultra-limpio y directo de estilo minimalista de alto impacto: cero relleno visual, frases cortas y metáforas geométricas en SVG sobre blanco puro.
</direction>
<palette_hex>
Lienzo puro: #FFFFFF | Bloques sutiles: #F4F4F5 | Tipografía principal: #09090B | Acento técnico: #2563EB | Indicador éxito: #10B981
</palette_hex>
<typography>
Titulares cortos de alto contraste (#09090B) centrados, tracking cerrado (-0.03em) y etiquetas numéricas limpias.
</typography>
<layout>
- Frases de impacto centradas ({{GANCHO_CORTO}}) que se transforman en diagramas de nodos o barras comparativas ({{COMPARATIVA}}).
- Generoso espacio negativo alrededor para garantizar lectura instantánea en menos de 1 segundo por escena.
</layout>
<motion_choreography>
1. Aparición instantánea con GSAP back.out(1.4) y barridos geométricos limpios entre conceptos.
2. Animación de elementos redundantes colapsando o desvaneciéndose mientras el dato ganador escala al centro.
</motion_choreography>`,
    source: 'pilot_vision',
    optimizedAt: '2026-11-16T19:53:00.000Z'
  },
  'melvynx-638493': {
    slug: 'melvynx-638493',
    palette: ['#09090B', '#18181B', '#F4F4F5', '#F97316', '#38BDF8'],
    context_situation:
      '1. Situación Visual en Escena:\n' +
      '- Mapa de flujo o sistema conectado en tiempo real: un problema entra por la izquierda, atraviesa nodos de transformación animados y entrega el resultado medible a la derecha.\n\n' +
      '2. Variables que Conecta del Proyecto:\n' +
      '- {{PROBLEMA_ENTRADA}} → {{SOLUCION_PROCESO}} → {{RESULTADO_SALIDA}} extraídos directamente del guion.\n' +
      '- {{ALERTAS_DOLOR}}: Píldoras naranjas resaltando qué ocurre si no se resuelve.\n\n' +
      '3. Adaptabilidad por Escena:\n' +
      '- Ideal para explicar mecanismos complejos de forma rápida (15s). Cada escena puede enfocar un nodo distinto o pasar a otro contexto visual manteniendo el tema oscuro y conectores luminosos.',
    typography:
      '1. Titular Principal / Display: UI sans moderna (Inter / Geist, peso 700) en blanco roto (#F4F4F5) para afirmaciones cortas de impacto sobre fondo oscuro.\n' +
      '2. Subtítulos y Cifras Destacadas: Tipografía monoespaciada (JetBrains Mono / SF Mono) dentro de paneles modulares técnicos y tarjetas de flujo.\n' +
      '3. Etiquetas Técnicas / Micro-copy: Píldoras de estado destacadas en naranja eléctrico (#F97316) y azul cian (#38BDF8) con texto en negrita.\n' +
      '4. Alineación y Contraste: Paneles oscuros (#18181B) con bordes finos 1px sobre lienzo #09090B y alto contraste en acentos cálidos.',
    layout_structure:
      'Interfaz oscura de estudio con paneles modulares interconectados mediante flechas SVG curvas y badges de estado flotantes.',
    motion_style:
      '1. Movimiento de Cámara y Escena:\n' +
      '- Cámara enérgica tipo showreel de 15 segundos: paneos suaves y acercamientos rápidos (zoom-in) siguiendo el flujo de izquierda a derecha entre nodos.\n' +
      '- Atenuación sutil de módulos inactivos para dirigir la mirada exactamente al bloque protagonista.\n\n' +
      '2. Movimiento de Elementos Internos y Física (Canvas/SVG/GSAP):\n' +
      '- Trazado animado en tiempo real de flechas curvas Bezier SVG (stroke-dashoffset) conectando entradas y salidas.\n' +
      '- Aparición escalonada (stagger rápido) de tarjetas y píldoras de alerta (#F97316) usando curvas GSAP power4.out sin tiempos muertos.',
    style_prompt: `<direction>
Motion graphics dinámico en modo oscuro técnico con paneles conectados por trazos vectoriales luminosos y ritmo vertiginoso de 15 segundos.
</direction>
<palette_hex>
Fondo oscuro: #09090B | Paneles: #18181B | Texto: #F4F4F5 | Acento cálido/alerta: #F97316 | Conectores/Tech: #38BDF8
</palette_hex>
<typography>
Mezcla de sans display limpia para afirmaciones breves y monoespaciada para bloques técnicos, métricas y badges de estado.
</typography>
<layout>
- Flujo izquierda-a-derecha conectando {{BLOQUE_ENTRADA}} hacia {{BLOQUE_RESULTADO}} mediante curvas Bezier SVG animadas.
- Tarjetas compactas con bordes sutiles 1px y pastillas de acento naranja (#F97316) para resaltar puntos críticos.
</layout>
<motion_choreography>
1. Timeline GSAP de alta densidad (15s) sin pausas muertas: cada 1.2s entra un nuevo nodo o conector SVG dibujado en tiempo real.
2. Enfoque de cámara dinámico acercándose al bloque activo mientras el resto atenúa ligeramente su opacidad.
</motion_choreography>`,
    source: 'pilot_vision',
    optimizedAt: '2026-11-16T19:53:00.000Z'
  },
  'ajith-io-208546': {
    slug: 'ajith-io-208546',
    palette: ['#F9FAFB', '#FFFFFF', '#111827', '#3B82F6', '#6B7280'],
    context_situation:
      '1. Situación Visual en Escena:\n' +
      '- Metáfora de "edición y corrección en vivo": un documento o lista muestra mitos/errores comunes que un cursor selecciona, tacha y reemplaza con la verdad de la marca.\n\n' +
      '2. Variables que Conecta del Proyecto:\n' +
      '- {{MITO_O_ERROR}}: Frases derivadas de los dolores de la audiencia que se tachan en pantalla.\n' +
      '- {{VERDAD_MARCA}}: Reemplazo con el Mensaje Central y Por Qué de la marca.\n\n' +
      '3. Adaptabilidad por Escena:\n' +
      '- Excelente para videos de "Deja de hacer esto / Haz esto en su lugar" o desmentir objeciones. Puede combinarse con otras escenas de demostración o CTA manteniendo la estética de documento editorial claro.',
    typography:
      '1. Titular Principal / Display: Tipografía editorial nítida en negro carbón (#111827, peso 700–800) simulando un documento vivo de alta legibilidad.\n' +
      '2. Subtítulos y Cifras Destacadas: Líneas de texto editables con selección azul translúcida (#3B82F6) y tachado/reemplazo animado.\n' +
      '3. Etiquetas Técnicas / Micro-copy: Indicadores de cursor, botones de acción y anotaciones en gris medio (#6B7280).\n' +
      '4. Alineación y Contraste: Alineación izquierda estilo editor de texto limpio dentro de tarjetas blancas elevadas sobre lienzo claro #F9FAFB.',
    layout_structure:
      'Lienzo claro con tarjetas de documento/texto en primer plano, selección de líneas en tiempo real y transiciones tipo showreel de interfaz.',
    motion_style:
      '1. Movimiento de Cámara y Escena:\n' +
      '- Entrada cinematográfica con plano ligeramente inclinado/en perspectiva 3D CSS que se endereza frontalmente hacia el lector mediante GSAP power3.out.\n' +
      '- Zoom progresivo sobre la línea de texto que está siendo editada o destacada.\n\n' +
      '2. Movimiento de Elementos Internos y Física (Canvas/SVG/GSAP):\n' +
      '- Escritura rápida tipo typewriter limpio, barrido de marcador azul (#3B82F6) sobre frases clave y tachado o sustitución instantánea de texto.\n' +
      '- Aparición escalonada de tarjetas de cierre y micro-rebotes sutiles al confirmar cambios.',
    style_prompt: `<direction>
Showreel de diseño de movimiento editorial e interactivo: simula un documento o interfaz viva donde las ideas se escriben, subrayan y transforman en tiempo real.
</direction>
<palette_hex>
Lienzo claro: #F9FAFB | Tarjeta documento: #FFFFFF | Texto principal: #111827 | Selección/Acento: #3B82F6 | Texto secundario: #6B7280
</palette_hex>
<typography>
Titular editorial claro de alto contraste (#111827) y cuerpo legible con resaltados azules (#3B82F6) sobre frases clave.
</typography>
<layout>
- Tarjeta central de proporción amplia simulando un lienzo de trabajo limpio con líneas de texto interactivas ({{LINEA_1}}, {{LINEA_2}}).
- Subtítulos y anotaciones flotantes que aparecen al ritmo del cursor o selector de estado.
</layout>
<motion_choreography>
1. Entrada con cámara en ángulo sutil que se alinea al frente mediante GSAP power3.out.
2. Selección progresiva de frases clave, tachado o reemplazo instantáneo de texto y transición escalonada hacia la escena de cierre.
</motion_choreography>`,
    source: 'pilot_vision',
    optimizedAt: '2026-11-16T19:53:00.000Z'
  }
};

function ensureDir() {
  if (!fs.existsSync(BLUEPRINTS_DIR)) {
    fs.mkdirSync(BLUEPRINTS_DIR, { recursive: true });
  }
}

function writeBlueprints(map) {
  ensureDir();
  fs.writeFileSync(BLUEPRINTS_PATH, JSON.stringify(map, null, 2), 'utf-8');
  return map;
}

let blueprintWriteQueue = Promise.resolve();

/**
 * Persiste un blueprint leyendo el disco justo al momento de escribir dentro de una cola secuencial.
 * Evita que lotes concurrentes (concurrency > 1) sobrescriban avances de otras plantillas.
 */
export function upsertStyleBlueprint(slug, blueprint) {
  const run = blueprintWriteQueue.then(() => {
    const freshMap = getStyleBlueprints();
    const updated = {
      ...freshMap,
      [slug]: blueprint
    };
    writeBlueprints(updated);
    return blueprint;
  });
  blueprintWriteQueue = run.catch(() => {});
  return run;
}

/**
 * Selecciona un lote curado balanceado entre categorías prioritarias (has_remake + prompt completo).
 */
export function selectCuratedOpusBatch(allItems = [], existingMap = {}, { limit = 40, force = false } = {}) {
  const candidates = allItems.filter((item) => item?.slug && (force || !existingMap[item.slug]));
  const categories = ['explainer', 'motion', 'interactive', '3d'];
  const tier1 = candidates.filter((c) => c.has_remake && !c.prompt_partial);
  const tier2 = candidates.filter((c) => !(c.has_remake && !c.prompt_partial));

  const picked = [];
  const pickedSlugs = new Set();

  const pickRoundRobin = (pool) => {
    const byCat = Object.fromEntries(categories.map((cat) => [cat, []]));
    const other = [];
    for (const item of pool) {
      const cat = String(item.category || '').toLowerCase();
      if (byCat[cat]) byCat[cat].push(item);
      else other.push(item);
    }
    let addedInPass = true;
    while (picked.length < limit && addedInPass) {
      addedInPass = false;
      for (const cat of categories) {
        if (picked.length >= limit) break;
        const next = byCat[cat].shift();
        if (next && !pickedSlugs.has(next.slug)) {
          picked.push(next);
          pickedSlugs.add(next.slug);
          addedInPass = true;
        }
      }
    }
    for (const item of other) {
      if (picked.length >= limit) break;
      if (!pickedSlugs.has(item.slug)) {
        picked.push(item);
        pickedSlugs.add(item.slug);
      }
    }
  };

  pickRoundRobin(tier1);
  if (picked.length < limit) pickRoundRobin(tier2);
  return picked.slice(0, limit);
}

export function getStyleBlueprints() {
  if (!fs.existsSync(BLUEPRINTS_PATH)) {
    return writeBlueprints({ ...PILOT_BLUEPRINTS });
  }
  try {
    const raw = fs.readFileSync(BLUEPRINTS_PATH, 'utf-8').replace(/^\uFEFF/, '');
    const parsed = JSON.parse(raw);
    const merged = { ...PILOT_BLUEPRINTS };
    for (const [slug, item] of Object.entries(parsed || {})) {
      const pilot = PILOT_BLUEPRINTS[slug];
      if (!pilot) {
        merged[slug] = item;
      } else {
        const parsedTime = new Date(item?.optimizedAt || 0).getTime();
        const pilotTime = new Date(pilot.optimizedAt || 0).getTime();
        merged[slug] = parsedTime > pilotTime ? item : pilot;
      }
    }
    return merged;
  } catch (err) {
    console.error('Error reading style_blueprints.json:', err.message);
    return { ...PILOT_BLUEPRINTS };
  }
}

export function getBlueprintForSlug(slug) {
  if (!slug) return null;
  const all = getStyleBlueprints();
  return all[slug] || null;
}

function sanitizeOriginalPromptText(text = '') {
  return String(text || '')
    .replace(/https?:\/\/\S+/gi, '{{URL_REFERENCIA}}')
    .replace(/@[a-zA-Z0-9_]+/g, '{{MARCA}}')
    .replace(/<[^>]*url[^>]*>/gi, '{{MARCA}}')
    .replace(/\s+/g, ' ')
    .trim();
}

function buildDeterministicBlueprint(item) {
  const cat = String(item.category || 'motion').toLowerCase();
  const tags = (item.tech_tags || []).map((t) => t.toLowerCase());
  const is3D = cat === '3d' || tags.includes('threejs') || tags.includes('shader') || tags.includes('webgl');
  const isExplainer = cat === 'explainer';
  const isInteractive = cat === 'interactive' || tags.includes('playable');

  let palette = ['#09090B', '#18181B', '#F5F5F7', '#0A84FF', '#38BDF8'];
  let typography =
    '1. Titular Principal / Display: Sans-serif geométrica de alto contraste (pesos 700–900, tracking -0.02em) para frases gancho.\n' +
    '2. Subtítulos y Cifras Destacadas: Pesos 500–600 con acentos en color primario sobre tarjetas de apoyo.\n' +
    '3. Etiquetas Técnicas / Micro-copy: Monoespaciada o sans condensada compacta para indicadores de estado.\n' +
    '4. Alineación y Contraste: Jerarquía centrada o en retícula limpia con contraste alto sobre el lienzo base.';
  let layoutStructure =
    'Encuadre limpio de alto contraste con foco central en {{ELEMENTO_CENTRAL}} y tarjetas modulares para {{DATO_CLAVE}}.';
  let motionStyle =
    '1. Movimiento de Cámara y Escena:\n' +
    '- Transiciones fluidas de escala y enfoque entre escenas cada 1.5–2.5 segundos sin tiempos muertos.\n\n' +
    '2. Movimiento de Elementos Internos y Física (GSAP/Canvas):\n' +
    '- Entradas deterministas con curvas GSAP back.out / power3.out y aparición escalonada de elementos secundarios.';
  let contextSituation =
    '1. Situación Visual en Escena:\n' +
    '- Secuencia visual dinámica donde un concepto clave se transforma mediante tarjetas o bloques en movimiento.\n\n' +
    '2. Variables que Conecta del Proyecto:\n' +
    '- {{MENSAJE_MARCA}}: Propósito central y Por Qué de la marca en el titular.\n' +
    '- {{ESCENAS_GUION}}: Puntos de dolor y solución distribuidos por ritmo.\n\n' +
    '3. Adaptabilidad por Escena:\n' +
    '- Puede usarse como escena principal o variar de contexto en otras escenas manteniendo la misma estética.';

  if (is3D) {
    palette = ['#050814', '#0F172A', '#F8FAFC', '#38BDF8', '#A855F7'];
    typography =
      '1. Titular Principal / Display: Display futurista geométrica limpia en blanco frío (#F8FAFC) con peso 700–800.\n' +
      '2. Subtítulos y Cifras Destacadas: Números tabulares y datos espaciales en cian luminoso (#38BDF8).\n' +
      '3. Etiquetas Técnicas / Micro-copy: Monoespaciada HUD en overlays translúcidos sobre la escena WebGL.\n' +
      '4. Alineación y Contraste: Capas HUD ligeras flotando en los tercios exteriores sin tapar la geometría 3D central.';
    layoutStructure =
      'Escena espacial 3D/WebGL en primer plano con iluminación volumétrica y capa superior de tarjetas HUD con {{TITULAR}}.';
    motionStyle =
      '1. Movimiento de Cámara y Escena:\n' +
      '- Órbita de cámara suave y continua en Three.js/WebGL con cambios sutiles de profundidad focal.\n\n' +
      '2. Movimiento de Elementos Internos y Física (Three.js/GLSL):\n' +
      '- Rotación constante de mallas, partículas o shaders reactivos combinados con entradas GSAP limpias en la capa UI.';
    contextSituation =
      '1. Situación Visual en Escena:\n' +
      '- Escenario inmersivo 3D/WebGL que ilustra el mecanismo interno o magnitud de la propuesta con capas HUD informativas.\n\n' +
      '2. Variables que Conecta del Proyecto:\n' +
      '- {{OBJETO_3D}}: Metáfora visual del producto o beneficio.\n' +
      '- {{POR_QUE_MARCA}}: Frases de propósito y datos clave superpuestos.\n\n' +
      '3. Adaptabilidad por Escena:\n' +
      '- Ideal para ganchos visuales de alto impacto; otras escenas pueden cambiar a planos informativos o comparativos con la misma paleta oscura.';
  } else if (isExplainer) {
    palette = ['#F8FAFC', '#FFFFFF', '#0F172A', '#2563EB', '#10B981'];
    typography =
      '1. Titular Principal / Display: Titulares editoriales nítidos en negro grafito (#0F172A, peso 800) orientados a lectura instantánea.\n' +
      '2. Subtítulos y Cifras Destacadas: Cifras tabulares destacadas en azul (#2563EB) o verde (#10B981) para comparativas.\n' +
      '3. Etiquetas Técnicas / Micro-copy: Rótulos esquemáticos finos junto a flechas y conectores de diagrama.\n' +
      '4. Alineación y Contraste: Jerarquía clara arriba-abajo o izquierda-derecha sobre lienzo despejado.';
    layoutStructure =
      'Lienzo despejado orientado a claridad didáctica: diagrama explicativo paso a paso ({{PASO_1}} → {{PASO_2}}) con conectores visuales.';
    motionStyle =
      '1. Movimiento de Cámara y Escena:\n' +
      '- Cámara estable tipo presentación editorial con transiciones limpias entre bloques explicativos.\n\n' +
      '2. Movimiento de Elementos Internos y Física (SVG/Canvas):\n' +
      '- Revelado progresivo de diagramas SVG/Canvas, dibujo de líneas guía (stroke-dashoffset) y escalado suave sincronizado al guion.';
    contextSituation =
      '1. Situación Visual en Escena:\n' +
      '- Demostración didáctica paso a paso que explica por qué ocurre un problema y cómo actúa la solución.\n\n' +
      '2. Variables que Conecta del Proyecto:\n' +
      '- {{PASO_1}} → {{PASO_N}}: Argumentos del guion vinculados al Por Qué de la marca.\n\n' +
      '3. Adaptabilidad por Escena:\n' +
      '- Se puede combinar con otras situaciones en escenas de apertura o cierre manteniendo la tipografía editorial y paleta.';
  } else if (isInteractive) {
    palette = ['#0B0F19', '#111827', '#F9FAFB', '#22C55E', '#F59E0B'];
    typography =
      '1. Titular Principal / Display: UI condensada de respuesta inmediata en blanco (#F9FAFB) sobre controles oscuros.\n' +
      '2. Subtítulos y Cifras Destacadas: Marcadores numéricos e indicadores de progreso en verde (#22C55E) y ámbar (#F59E0B).\n' +
      '3. Etiquetas Técnicas / Micro-copy: Badges interactivos compactos y tooltips junto al cursor.\n' +
      '4. Alineación y Contraste: Centrado en el módulo interactivo con lectura inmediata de estados.';
    layoutStructure =
      'Escenario interactivo centrado con controles visibles, retroalimentación de estado y cursor o indicador de acción.';
    motionStyle =
      '1. Movimiento de Cámara y Escena:\n' +
      '- Seguimiento sutil hacia el área interactiva activa con cortes o zooms de respuesta al clic.\n\n' +
      '2. Movimiento de Elementos Internos y Física (Canvas/WebGL):\n' +
      '- Micro-interacciones físicas con resortes elásticos al clic, partículas de confirmación y transiciones rápidas.';
    contextSituation =
      '1. Situación Visual en Escena:\n' +
      '- Simulación interactiva donde un cursor o usuario prueba una acción y observa la respuesta inmediata en pantalla.\n\n' +
      '2. Variables que Conecta del Proyecto:\n' +
      '- {{ACCION_USUARIO}} y {{RESULTADO_MARCA}} tomados del guion.\n\n' +
      '3. Adaptabilidad por Escena:\n' +
      '- Útil para escenas demostrativas; puede alternar con otras situaciones manteniendo los controles y estética de interfaz.';
  }

  const sanitizedSummary = sanitizeOriginalPromptText(item.prompt || '').slice(0, 140);
  const techLabel = tags.length > 0 ? tags.join(' · ') : 'HTML · CSS · GSAP';

  const stylePrompt = `<direction>
Dirección de arte ${cat.toUpperCase()} (${techLabel}) completamente libre de nicho. Replica únicamente la estética visual, jerarquía espacial y ritmo de animación observados en la plantilla para adaptarlos a {{PRODUCTO_ACTUAL}}.
</direction>
<palette_hex>
Fondo: ${palette[0]} | Superficie: ${palette[1]} | Texto principal: ${palette[2]} | Acento primario: ${palette[3]} | Acento secundario: ${palette[4]}
</palette_hex>
<typography>
${typography}
</typography>
<layout>
- ${layoutStructure}
- Estructura adaptable al guion del proyecto activo ({{GANCHO}} → {{DESARROLLO}} → {{CTA}}).
</layout>
<motion_choreography>
${motionStyle}
- Referencia técnica base (sanitizada): ${sanitizedSummary || 'Composición visual de alto impacto'}.
</motion_choreography>`;

  const defaultRoles = is3D
    ? ['hook', 'proof']
    : isExplainer
    ? ['proof', 'development']
    : isInteractive
    ? ['proof', 'payoff']
    : ['hook', 'development'];

  return {
    slug: item.slug,
    palette,
    recommendedRoles: defaultRoles,
    context_situation: contextSituation,
    typography,
    layout_structure: layoutStructure,
    motion_style: motionStyle,
    visual_actors: [],
    causal_beats: [],
    frameCoverage: { count: 0, labels: [], coverageType: 'text_only' },
    style_prompt: stylePrompt,
    source: 'deterministic_sanitized',
    optimizedAt: new Date().toISOString()
  };
}

function sampleEquidistantFiles(files, maxCount = 8) {
  if (files.length <= maxCount) return files;
  const sampled = [];
  for (let i = 0; i < maxCount; i++) {
    const idx = Math.round((i * (files.length - 1)) / (maxCount - 1));
    if (!sampled.includes(files[idx])) sampled.push(files[idx]);
  }
  return sampled;
}

async function fetchMediaBuffer(url, timeoutMs = 15000) {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(timeoutMs),
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AntigravityStudio/1.0'
      }
    });
    if (!res.ok) return null;
    const arrayBuffer = await res.arrayBuffer();
    if (!arrayBuffer || arrayBuffer.byteLength < 100) return null;
    const contentType = res.headers.get('content-type') || 'image/webp';
    return {
      buffer: Buffer.from(arrayBuffer),
      mimeType: contentType.split(';')[0].trim()
    };
  } catch {
    return null;
  }
}

async function extractKeyframesFromAnimatedWebp(item, { maxFrames = 4, outDir = null } = {}) {
  const previewUrl = item.isPersonal
    ? ''
    : `https://media.skillry.dev/opus-5-5/${item.slug}/preview.webp`;
  const candidates = [previewUrl, item.poster_url].filter(Boolean);

  for (const url of candidates) {
    const media = await fetchMediaBuffer(url);
    if (!media) continue;

    // Extract frames across 0% -> 100% of the animation and sample `maxFrames` equidistant keyframes
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'vs-frames-'));
    const inputPath = path.join(tmpDir, 'input.webp');
    const outPattern = path.join(tmpDir, 'frame_%03d.png');

    try {
      fs.writeFileSync(inputPath, media.buffer);
      let totalSourceFrames = 0;

      // 1) Try Python Pillow first (handles animated WebP natively without Windows cmd %03d quirks)
      const pyScript = [
        'import json, sys',
        'from PIL import Image',
        'im = Image.open(sys.argv[1])',
        'n = getattr(im, "n_frames", 1)',
        'max_f = max(1, int(sys.argv[3]))',
        'if n <= max_f:',
        '    indices = list(range(n))',
        'else:',
        '    indices = []',
        '    for i in range(max_f):',
        '        idx = round(i * (n - 1) / (max_f - 1))',
        '        if idx not in indices:',
        '            indices.append(idx)',
        'for order, idx in enumerate(indices):',
        '    im.seek(idx)',
        '    fr = im.convert("RGB")',
        '    fr.thumbnail((640, 640))',
        '    fr.save(f"{sys.argv[2]}/pyframe_{order:03d}.png")',
        'print(json.dumps({"n_frames": n, "saved": len(indices)}))'
      ].join('\n');
      const pyPath = path.join(tmpDir, 'extract.py');
      fs.writeFileSync(pyPath, pyScript, 'utf-8');
      const pyRes = await runCommand('python', [pyPath, inputPath, tmpDir, String(maxFrames)], {
        allowNonZero: true,
        timeout: 15000,
        useCmd: false
      });

      let frameFiles = fs
        .readdirSync(tmpDir)
        .filter((f) => f.startsWith('pyframe_') && f.endsWith('.png'))
        .sort();

      try {
        const parsedPy = JSON.parse(String(pyRes.stdout || '{}').trim().split(/\r?\n/).pop() || '{}');
        if (parsedPy.n_frames) totalSourceFrames = Number(parsedPy.n_frames) || frameFiles.length;
      } catch {}

      // 2) Fallback to FFmpeg if Pillow produced <= 1 frame
      if (frameFiles.length <= 1) {
        await runCommand(
          'ffmpeg',
          ['-y', '-i', inputPath, '-vf', 'scale=640:-1:flags=lanczos', outPattern],
          { allowNonZero: true, timeout: 15000, useCmd: false }
        );
        const ffFrames = fs
          .readdirSync(tmpDir)
          .filter((f) => f.startsWith('frame_') && f.endsWith('.png'))
          .sort();
        if (ffFrames.length > frameFiles.length) {
          totalSourceFrames = Math.max(totalSourceFrames, ffFrames.length);
          frameFiles = sampleEquidistantFiles(ffFrames, maxFrames);
        }
      }

      if (frameFiles.length > 0) {
        if (outDir) {
          fs.mkdirSync(outDir, { recursive: true });
        }
        return frameFiles.map((f, idx) => {
          const pct = frameFiles.length === 1 ? 0 : Math.round((idx / Math.max(1, frameFiles.length - 1)) * 100);
          const buf = fs.readFileSync(path.join(tmpDir, f));
          let filePath = null;
          if (outDir) {
            filePath = path.join(outDir, `frame_${idx}_${pct}pct.png`);
            fs.writeFileSync(filePath, buf);
          }
          return {
            label: `t${idx} (${pct}%)`,
            pct,
            mimeType: 'image/png',
            filePath,
            totalSourceFrames: totalSourceFrames || frameFiles.length,
            sourceUrl: url,
            data: outDir ? undefined : buf.toString('base64')
          };
        });
      }
    } catch {
      // Fallback to raw single image if decoding fails
    } finally {
      try {
        fs.rmSync(tmpDir, { recursive: true, force: true });
      } catch {}
    }

    let rawFilePath = null;
    if (outDir) {
      fs.mkdirSync(outDir, { recursive: true });
      const ext = media.mimeType?.includes('png') ? 'png' : media.mimeType?.includes('jpeg') ? 'jpg' : 'webp';
      rawFilePath = path.join(outDir, `poster_0pct.${ext}`);
      fs.writeFileSync(rawFilePath, media.buffer);
    }
    return [
      {
        label: 't0 (0%)',
        pct: 0,
        mimeType: media.mimeType,
        filePath: rawFilePath,
        totalSourceFrames: 1,
        sourceUrl: url,
        data: outDir ? undefined : media.buffer.toString('base64')
      }
    ];
  }

  return [];
}

/**
 * Helper compartido (Opción A): descarga keyframes reales a disco sin invocar LLM externo.
 */
export async function extractTemplateKeyframesForBatch(item, { maxFrames = 3, outDir } = {}) {
  if (!outDir) throw new Error('outDir es requerido para extractTemplateKeyframesForBatch');
  const slugDir = path.join(outDir, item.slug);
  const frames = await extractKeyframesFromAnimatedWebp(item, { maxFrames, outDir: slugDir });
  return {
    slug: item.slug,
    category: item.category || 'motion',
    tech_tags: item.tech_tags || [],
    author: item.author || '',
    has_remake: Boolean(item.has_remake),
    prompt_partial: Boolean(item.prompt_partial),
    prompt: item.prompt || '',
    poster_url: item.poster_url || '',
    coverageType:
      frames.length > 1 ? 'animated_keyframes' : frames.length === 1 ? 'static_poster' : 'text_only',
    totalSourceFrames: frames[0]?.totalSourceFrames || frames.length,
    frames: frames.map((f) => ({
      label: f.label,
      pct: f.pct,
      filePath: f.filePath,
      sourceUrl: f.sourceUrl
    }))
  };
}

async function analyzeWithGeminiVision(item, section = 'all', { maxFrames = 4 } = {}) {
  const apiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '';
  if (!apiKey) return null;

  const imageParts = await extractKeyframesFromAnimatedWebp(item, { maxFrames });

  const sectionFocus =
    section === 'context'
      ? 'Pon especial profundidad en el campo "context_situation", "visual_actors" y "causal_beats" explicando quién actúa sobre qué desde 0% hasta 100%.'
      : section === 'typography'
      ? 'Pon especial profundidad forense en el campo "typography" detallando (1) Titular Principal/Display, (2) Subtítulos y Cifras, (3) Micro-copy/Etiquetas y (4) Alineación/Contraste.'
      : section === 'motion'
      ? 'Pon especial profundidad forense en "motion_style" y "causal_beats" dividiendo: (1) Movimiento de Cámara y Escena y (2) Coreografía Causal entre actores (rotaciones, trayectorias, chorros, transferencias de nivel).'
      : section === 'style'
      ? 'Pon especial profundidad forense en "style_prompt", "palette", "layout_structure" y "visual_actors" preservando la geometría de cada actor.'
      : 'Analiza todos los campos con máximo detalle visual, causal y mecánico.';

  const frameLabels = imageParts.map((f) => f.label).join(', ');
  const instruction = `Eres un Director de Arte y Motion Designer experto en ingeniería inversa para Remotion.
Analiza los ${imageParts.length} fotogramas cronológicos adjuntos (${frameLabels}, cubriendo del 0% al 100% del video) y sus etiquetas técnicas (${(item.tech_tags || []).join(', ') || item.category}).
${sectionFocus}

REGLA CRÍTICA — SEPARAR MECÁNICA VISUAL (FIJA) DE NICHO (PARAMETRIZABLE) + AGNOSTICISMO DE COLOR:
El prompt histórico del autor fue: "${String(item.prompt || '').slice(0, 500)}"
1. NUNCA colapses dos objetos físicos distintos en un solo placeholder genérico (por ej. si una botella inclinada vierte en un vaso, NUNCA digas solo "un recipiente se llena"; separa SIEMPRE al Emisor, al Conector/Chorro y al Receptor).
2. Preserva intacta la GEOMETRÍA y FÍSICA real observada en los cuadros (ej. botella en esquina superior izquierda inclinándose -55°, chorro curvo Bézier, botella vaciándose mientras el vaso se llena).
3. Parametriza ÚNICAMENTE la identidad/etiqueta del nicho mediante placeholders y marca con "replaceableWithProduct": true aquellos objetos que el usuario podría reemplazar fácilmente por la foto real de su producto (ej. botella, frasco, gotero, caja, pantalla).
4. La paleta de colores observada es solo referencial (el Design System la cambia dinámicamente). Clasifica los roles narrativos reales donde mejor funciona ("hook", "conflict", "proof", "payoff", "cta", "development") por su impacto y narrativa.

Devuelve ÚNICAMENTE un JSON válido con esta estructura exacta:
{
  "palette": ["#HEX_FONDO", "#HEX_SUPERFICIE", "#HEX_TEXTO", "#HEX_ACENTO_1", "#HEX_ACENTO_2"],
  "recommendedRoles": ["hook", "proof"],
  "context_situation": "1. Situación Visual Causal (Actor → Acción → Receptor)... 2. Variables y Actores Reemplazables... 3. Adaptabilidad por Escena...",
  "typography": "Análisis estructurado en 4 puntos: 1. Titular Principal/Display... 2. Subtítulos y Cifras... 3. Etiquetas/Micro-copy... 4. Alineación y Contraste...",
  "layout_structure": "descripción espacial exacta de cada zona y relación emisor-receptor",
  "motion_style": "1. Movimiento de Cámara y Escena... 2. Coreografía Causal y Física de Actores (fases 0%→100%)...",
  "visual_actors": [
    {
      "id": "actor-emisor",
      "role": "emitter | connector | receptor | internal_prop | text_card | stepper",
      "shape": "descripción geométrica concreta (ej. botella inclinada -55°)",
      "labelPlaceholder": "{{ENVASE_EMISOR}}",
      "replaceableWithProduct": true,
      "defaultAssetKind": "bottle | dropper | pouch | jar | cup | card | none",
      "actionSummary": "qué hace visualmente y con qué objeto interactúa",
      "animationMechanics": "rotación, trayectoria, drenado/llenado, muelle"
    }
  ],
  "causal_beats": [
    {
      "window": "0%-30%",
      "primaryActor": "id_actor",
      "targetActor": "id_objetivo",
      "verb": "acción exacta (ej. se inclina -55°, se vacía y vierte)",
      "trajectory": "origen → trayecto → destino"
    }
  ],
  "style_prompt": "bloque completo con etiquetas <direction>, <palette_hex>, <typography>, <layout> y <motion_choreography>"
}`;

  const parts = [{ text: instruction }];
  for (const img of imageParts) {
    parts.push({
      inlineData: {
        mimeType: img.mimeType,
        data: img.data
      }
    });
  }

  const endpoints = ['gemini-3.8-flash', 'gemini-4-hydrogen'];
  for (const modelCode of endpoints) {
    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${modelCode}:generateContent?key=${apiKey}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      });
      if (!res.ok) continue;
      const json = await res.json();
      const rawText = json.candidates?.[0]?.content?.parts?.map((p) => p.text || '').join('') || '';
      if (!rawText) continue;
      const clean = rawText.replace(/```json/g, '').replace(/```/g, '').trim();
      const parsed = JSON.parse(clean);
      if (parsed && parsed.style_prompt) {
        const validRoles = new Set(['hook', 'conflict', 'proof', 'payoff', 'cta', 'development']);
        const roles = Array.isArray(parsed.recommendedRoles)
          ? parsed.recommendedRoles.map((r) => String(r).trim().toLowerCase()).filter((r) => validRoles.has(r))
          : ['hook', 'development'];
        return {
          slug: item.slug,
          palette:
            Array.isArray(parsed.palette) && parsed.palette.length > 0
              ? parsed.palette.slice(0, 5)
              : ['#09090B', '#18181B', '#F5F5F7', '#0A84FF', '#38BDF8'],
          recommendedRoles: roles.length > 0 ? roles : ['hook', 'development'],
          context_situation: String(parsed.context_situation || ''),
          typography: String(parsed.typography || ''),
          layout_structure: String(parsed.layout_structure || ''),
          motion_style: String(parsed.motion_style || ''),
          visual_actors: Array.isArray(parsed.visual_actors) ? parsed.visual_actors : [],
          causal_beats: Array.isArray(parsed.causal_beats) ? parsed.causal_beats : [],
          frameCoverage: {
            count: imageParts.length,
            labels: imageParts.map((f) => f.label),
            coverageType:
              imageParts.length > 1
                ? 'animated_keyframes'
                : imageParts.length === 1
                ? 'static_poster'
                : 'text_only'
          },
          style_prompt: String(parsed.style_prompt),
          source: imageParts.length > 0 ? 'gemini_vision' : 'gemini_text',
          optimizedAt: new Date().toISOString()
        };
      }
    } catch {
      // Fall through to next model or deterministic fallback
    }
  }
  return null;
}

export async function optimizeTemplateStyle(templateItem, { force = false, section = 'all', maxFrames = 4 } = {}) {
  if (!templateItem || !templateItem.slug) {
    throw new Error('Template item with slug is required');
  }

  const existingMap = getStyleBlueprints();
  const existing = existingMap[templateItem.slug] || null;
  if (!force && existing && section === 'all') {
    return existing;
  }

  let generated = await analyzeWithGeminiVision(templateItem, section, { maxFrames });
  if (!generated) {
    generated = buildDeterministicBlueprint(templateItem);
  }

  let finalBlueprint = generated;
  if (existing && section !== 'all') {
    const mergedActors =
      Array.isArray(generated.visual_actors) && generated.visual_actors.length > 0
        ? generated.visual_actors
        : existing.visual_actors || [];
    const mergedBeats =
      Array.isArray(generated.causal_beats) && generated.causal_beats.length > 0
        ? generated.causal_beats
        : existing.causal_beats || [];

    if (section === 'context') {
      finalBlueprint = {
        ...existing,
        context_situation: generated.context_situation,
        visual_actors: mergedActors,
        causal_beats: mergedBeats,
        source: generated.source,
        optimizedAt: new Date().toISOString()
      };
    } else if (section === 'typography') {
      finalBlueprint = {
        ...existing,
        typography: generated.typography,
        source: generated.source,
        optimizedAt: new Date().toISOString()
      };
    } else if (section === 'motion') {
      finalBlueprint = {
        ...existing,
        motion_style: generated.motion_style,
        visual_actors: mergedActors,
        causal_beats: mergedBeats,
        source: generated.source,
        optimizedAt: new Date().toISOString()
      };
    } else if (section === 'style') {
      finalBlueprint = {
        ...existing,
        palette: generated.palette,
        layout_structure: generated.layout_structure,
        style_prompt: generated.style_prompt,
        visual_actors: mergedActors,
        causal_beats: mergedBeats,
        source: generated.source,
        optimizedAt: new Date().toISOString()
      };
    }
  }

  await upsertStyleBlueprint(templateItem.slug, finalBlueprint);
  return finalBlueprint;
}
