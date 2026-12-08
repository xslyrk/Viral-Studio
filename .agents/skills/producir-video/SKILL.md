---
name: producir-video
description: Flujo integral paso a paso para producir videos cortos de alta retención directamente desde Antigravity (sin depender de la web app ni APIs externas de Gemini). Verifica o define primero el Mensaje de Marca y El Por Qué; soporta 3 modos de producción (100% Avatar, 100% Motion Graphics e Híbrido con 6 layouts incluyendo Split-Screen, Pantalla Verde, Avatar Centrado+Apoyos y PiP), relación de aspecto configurable (9:16 por defecto, 4:5, 1:1, 16:9), Zonas Seguras RRSS, Avatar & UGC Studio (prompts agnósticos de 7 bloques + Nano Banana Pro tras Guion y Audio), deconstrucción de referencias multi-escena (yt-dlp + Whisper + FFmpeg 0%→100%), locución ElevenLabs, Design Systems, Plantillas Remotion (28+ Elementos), @remotion/player, Real SFX + Earshot y render MP4 con @remotion/renderer. Se activa con /producir-video o al pedir crear un video completo.
---

# Skill: Producción Integral de Video en Antigravity (`/producir-video`)

Orquesta todo el ciclo de producción audiovisual directamente en el workspace usando las herramientas locales instaladas y tu suscripción actual de Antigravity, con **puntos de control obligatorios** para definir el mensaje de marca, aprobar el guión, elegir ruta/alcance de plantilla y revisar fotogramas clave antes de renderizar.

> **Regla de oro de Windows / PowerShell:** Ejecutar comandos npm/Remotion con `npm.cmd` o `npx.cmd` (no `npm`/`npx` sin extensión si PowerShell bloquea scripts `.ps1`). El motor de video oficial es **Remotion** (`@remotion/player`, `@remotion/bundler`, `@remotion/renderer`).

---

## Compuertas Obligatorias (NO saltar fases)
1. **Compuerta 0 (Modo de Trabajo, Marca, Rubro/Mix, Objetivo y Catálogo):**
   - **Paso Inicial Obligatorio (`/producir-video`):** Preguntar siempre primero qué modo prefiere el usuario:
     - **Opción A — Modo Automático (Radar + Fuente + Guion):** Escanear fuentes reales del rubro (`PubMed`, `RSS`, `YouTube` via `yt-dlp`) filtrando por `activeTopics` vs. `notRecommendedTopics` y aprendiendo de `videos[].performance` (`🔥 Ganador` vs. `💤 Flojo`). Antes de crear carpetas o renderizar, **mostrar obligatoriamente lado a lado la Fuente original (título, link verificable y resumen) + la Tabla completa del Guion propuesto** (por defecto `1` video de prueba con **duración adaptativa por objetivo y fuente**: Interacción `~22s`, Awareness `~30s`, Conversión `~35s`, Autoridad `~45s`, editable `10–180s`, o lote según `objectiveMix`). Solo al recibir aprobación del usuario se avanza a Fase 3 (voz) y Remotion.
     - **Opción B — Modo Manual:** Flujo guiado tradicional definiendo ángulo, formato y guión desde cero junto con el usuario.
   - Verificar la Marca en `projects/<Marca>/project.json` (ej. `projects/Dora Véliz/project.json`): su **`brandCore.brandMessage`**, su **`brandCore.contentRadar`** (*Rubro general, Topics Activos vs. Topics No Recomendados sin bloqueo, Mix de Objetivos editable con default 80% Awareness / 20% Authority / 0% Conversión, cadencia semanal y duración adaptativa por objetivo o fija editable*), la memoria de rendimiento en redes (`performance`) y la rama (**Producto**, **Servicio** o **Contenido**). **Si la esencia de marca no está configurada, definirla primero en conjunto con el usuario** antes de avanzar.
   - **Dashboard y Conexión Instagram en la App (`studio/`):** El **Dashboard** ocupa la **1ª opción de la Sidebar** y concentra: (1) Exploración de **Temas y Fuentes Posibles** (`discoveredTopics`) con revisión **Fuente + Guion**, y (2) **Métricas de Instagram & Calificación (`🔥 Ganador` / `👍 Sólido` / `💤 Flojo`)** con extracción directa por link de Reel (`yt-dlp`, sin API key) o sincronización oficial vía **Instagram Graph API** (`INSTAGRAM_ACCESS_TOKEN` + `INSTAGRAM_BUSINESS_ID` para Guardados, Compartidos, Alcance y Retención).
2. **Compuerta 1 (Guión y Voz antes de Imágenes Finales / Video / Código Visual):** No generar voz definitiva sin aprobación explícita del guión (y en Modo Automático, tras mostrar **Fuente + Guion**). **Regla de Orden Estricto:** `Avatar + Guion + Audio (locucion.mp3 + timestamps) → Prompts/Imágenes por escena (Nano Banana Pro o externo) → Video / Composición Remotion`. Así cada imagen/clip y escena Remotion nace ya con la duración exacta del audio aprobado.
3. **Compuerta de Modo Maestro, Aspect Ratio, Ruta Visual y Zona Segura RRSS (Pre-código):**
   - Elegir **Modo de Producción (`productionMode`):** `100% Avatar` (`avatar-only`, cero motion graphics forzados — el usuario o agente elige si añade subtítulos o overlays), `100% Motion Graphics` (`motion-only`), o `Híbrido` (`hybrid`, combinando `avatar-full`, `motion-full`, `split-screen`, `green-screen`, `avatar-center-surround` y `pip`).
   - Confirmar **Aspect Ratio (`aspectRatio`):** `9:16` (`1080×1920`, por defecto), `4:5` (`1080×1350`), `1:1` (`1080×1080`) o `16:9` (`1920×1080`).
   - Respetar **Zonas Seguras RRSS (`safeZones.js`):** ninguna pieza crítica (titulares, subtítulos, PiP o apoyos) debe invadir los márgenes de UI de TikTok/Reels/Shorts (`top: 210px`, `right: 170px`, `bottom: 380px` en `9:16`), validable en preview con `showSafeZoneGuide` (siempre `false` en el MP4 final).
   - Si elige usar plantilla visual en escenas con motion graphics, definir si aplica a 1, algunas o todas las escenas.
4. **Compuerta 2 (Fotogramas clave pre-render):** No lanzar el render final de Remotion (`@remotion/renderer`) ni cerrar el `.mp4` sin que el usuario haya revisado y aprobado los fotogramas o previsualización clave de cada escena (en `@remotion/player` o PNGs exportados).

---

## Fase 1: Selección de Modo, Marca, Objetivo, Catálogo y Referencias

Al iniciar `/producir-video`, sigue este orden estricto:

0. **Selección de Modo (`Automático` vs. `Manual`):**
   - Pregunta explícitamente:
     > *"¿Quieres producir este video en **Modo Automático** (busco una fuente actual de tu rubro y te muestro primero **Fuente + Guion completo** para aprobar) o prefieres hacerlo en **Modo Manual** paso a paso?"*
   - Si el usuario elige **Modo Automático**:
     1. Lee `projects/<Marca>/project.json` (verificando `contentRadar`, `brandMessage`, `rules` y el historial de aprendizaje `videos[].performance` con `🔥 Ganador` / `💤 Flojo`).
     2. Ejecuta exploración del Radar (`discoverRadarTopics` / `PubMed` + `RSS` + `YouTube`) respetando `activeTopics` vs. `notRecommendedTopics` (y `objectiveMix` o el objetivo pedido, calculando la **duración adaptativa** según objetivo y densidad de la fuente — Interacción `~22s`, Awareness `~30s`, Conversión `~35s`, Autoridad `~45s` — editable `10–180s`).
     3. **Presenta al usuario antes de generar audio/video:**
        - **Bloque Fuente:** Fuente exacta (`PubMed / RSS / YouTube`), título, link directo y resumen en español.
        - **Bloque Guion:** Tabla completa con tiempos escalados a la duración adaptativa (`00:00–00:03` Hook `<= 3s` + desarrollo con conectores *"Pero / Por eso"* + cierre acorde al objetivo), pista visual (Triple Hook), locución redactada con [`manual_copywriting_hooks_y_neuroventas.md`](file:///c:/Users/hp/Videos/Antigravity/Referencias/Formatos%20Guiones/manual_copywriting_hooks_y_neuroventas.md) y SFX, replicando los patrones de los videos marcados como `🔥 Ganador`.
     4. Espera aprobación (o ajustes de guion/objetivo/duración) antes de pasar a Fase 3 (Voz) y Fase 4 (Remotion).

1. **Marca / Carpeta de trabajo:** Pregunta sobre qué Marca en `projects/` trabajamos (ej. `projects/Dora Véliz`) o si creamos una nueva.
   - Si existe `projects/<Marca>/project.json`, léelo con `read_file` para conocer `brandCore`, `brandTemplates`, `catalog.products`, `catalog.services` y `videos`.
2. **Compuerta 0 — Verificación de `brandCore.brandMessage` (Esencia Completa):**
   - Comprueba si `brandCore.brandMessage` (`why`, `coreMessage`, `mission`, `vision`, `values`, `voicePersonality`, `commonEnemy`, `pillars`) tiene contenido real.
   - **Si falta definir:** detente aquí y **defínelo en conjunto con el usuario** mediante un ping-pong estratégico breve hasta acordar la esencia de la marca y guardarla en `projects/<Marca>/project.json`.
   - **Overrides por video:** Si este video requiere salirse de los valores o reglas habituales de la marca, guarda la variación únicamente dentro del objeto del video (`videos[].brandStrategy`) sin sobrescribir `brandCore` salvo que el usuario pida explícitamente guardarlo como plantilla (`brandTemplates`) o reemplazar la base.
3. **Objetivo de Etapa y Rama (`Producto` / `Servicio` / `Contenido`):**
   - Confirma el **Objetivo**: `Awareness`, `Interacción`, `Autoridad` o `Conversión / Ads`.
   - Confirma si el video es de un **Producto** (reutilizando su ficha y fotos en `projects/<Marca>/assets/products/<id>/`), un **Servicio** (`projects/<Marca>/assets/services/<id>/`) o **Contenido** orgánico de ese objetivo.
   - Crea o selecciona la carpeta del video en `projects/<Marca>/videos/<videoId>/`.
4. **Referencias visuales / narrativas (Opcional):** Pregunta explícitamente:
   > *"¿Quieres añadir links o archivos de videos/carruseles de referencia antes de armar el guión?"*

### Si el usuario entrega referencias:
Guardar en `projects/<Proyecto>/referencias/`:
- **Videos / Reels / TikTok / YouTube:**
  ```powershell
  yt-dlp -f "bv*+ba/b" --merge-output-format mp4 -o "projects/<Proyecto>/referencias/ref_%(id)s.mp4" "<URL>"
  ```
  *(Nota: `yt-dlp` ya usa cookies automáticas de Google Chrome según `GUIA_HERRAMIENTAS_VIDEO.md`.)*
- **Carruseles / Imágenes de Instagram:**
  ```powershell
  gallery-dl -d "projects/<Proyecto>/referencias" "<URL>"
  ```
- **Análisis multimodal y deconstrucción `rea-video` del video de referencia:**
  1. Transcribir con Whisper:
     ```powershell
     python -m whisper "projects/<Proyecto>/referencias/<archivo>.mp4" --model base --language es --output_format txt --output_dir "projects/<Proyecto>/referencias"
     ```
  2. **Detectar cortes multi-escena y muestrear del 0% al 100% del video (NO quedarse solo en `fps=1` / primeros segundos):**
     - Si el video tiene múltiples escenas, detectar cambios de plano con FFmpeg (`-vf "select='gt(scene,0.26)',showinfo"`) para cortar **1 video en N escenas independientes** y extraer **8 fotogramas equidistantes (0% → 100%)** por escena o clip (en WebP animado usar FFmpeg o Python `Pillow` si FFmpeg extrae ≤ 1 cuadro):
       ```powershell
       ffmpeg -y -i "projects/<Proyecto>/referencias/<archivo>.mp4" -vf "scale=640:-1:flags=lanczos" "projects/<Proyecto>/referencias/frame_%03d.png"
       ```
  3. Leer los `frame_*.png` equidistantes (inicio, mitad, pico de acción y cierre) con `read_file` aplicando **Separación Mecánica Visual vs. Nicho**:
     - Inventariar por separado los **actores causales (`visual_actors`)**: **Emisor** (ej. botella/envase que entra e inclina `-55°`..`114°`), **Conector** (chorro Bézier/partículas), **Receptor** (vaso/contenedor que se llena) y **Controles UI** (`step-card`, `timeline-stepper`), anotando qué actores aceptan foto real del producto (`replaceableWithProduct`).
     - Nunca colapsar un emisor + receptor en un único placeholder genérico ni perder la física de movimiento al quitar el nicho.
  4. **Guardar dualmente como Plantilla de Escena + Elementos Remotion:** registrar cada escena cortada en `Referencias/Prompts/remotion_scene_templates.json` + `.jsx` en `Referencias/Prompts/remotion_scenes/` (`source: "reference_video_rea"`), y desprender los bloques modulares reutilizables en `Referencias/Prompts/remotion_elements.json` (o guardando notas de estilo en `Referencias/Prompts/Personales/`).

---

## Fase 2: Desarrollo Paso a Paso del Ángulo y Guión

1. Leer `.agents/skills/guion/SKILL.md` y consultar **ambos** documentos de referencia: [`biblioteca_de_formatos_creativos_y_virales.md`](file:///c:/Users/hp/Videos/Antigravity/Referencias/Formatos%20Guiones/biblioteca_de_formatos_creativos_y_virales.md) (Sección 2: 16 Formatos `2.1–2.16`, Sección 3: 5 Estructuras Narrativas `3.1–3.5`, Sección 4: 6 Elementos de Atención `4.1–4.6`) y [`manual_copywriting_hooks_y_neuroventas.md`](file:///c:/Users/hp/Videos/Antigravity/Referencias/Formatos%20Guiones/manual_copywriting_hooks_y_neuroventas.md) (Filtro Anti-Vendedor `@mati.boxx`, 3 Cerebros y Códigos Reptiles de Jürgen Klarić, Conectores *"Pero/Por eso"* de Kallaway, Doble Mecanismo de Schwartz, Moneda Social de Berger/Kane, Baja Fricción de Van Edwards, Especificidad de Heath y rangos adaptativos de duración: Interacción `~22s`, Awareness `~30s`, Conversión `~35s`, Autoridad `~45s`), priorizando la estructura y formatos preconfigurados para el **Objetivo** elegido (`Awareness` -> `3.3/3.4`, `Interacción` -> `3.2/3.4`, `Autoridad` -> `3.5/3.3`, `Conversión` -> `3.1/3.3`).
2. Leer de `projects/<Marca>/project.json` el `brandStrategy` del video activo (esencia de marca, mecanismo único del producto/servicio si aplica, nicho activo, dolores seleccionados y reglas obligatorias/prohibidas).
3. Proponer al usuario:
   - **2–3 ángulos psicológicos** diferenciados alineados con el Mensaje de Marca y el Objetivo del video (sin clichés ni frases cortadas con `...`).
   - **2 formatos recomendados** de la biblioteca `2.1–2.16` acordes al Objetivo.
   - **3 alternativas distintas de `Hook`** (<= 3 segundos, máximo 7–9 palabras a ~2.5 palabras/segundo).
4. Redactar el guión completo por bloques siguiendo la estructura narrativa elegida del `.md` en formato tabla audiovisual (`Tiempo estimado`, `Pista Visual`, `Locución exacta`, `Audio/SFX`), calculando la duración total según las palabras reales (~2.5 pal/seg).
   - Si el usuario pide un video más corto o más largo, explicar si basta con ajustar ritmo/pausas de animación o si exige condensar el texto del guión.
5. **Compuerta 1:** Iterar sobre secciones concretas o alternativas con el usuario hasta que apruebe explícitamente el texto final.
6. Guardar el guión aprobado en `projects/<Marca>/videos/<videoId>/guion/guion.md` y actualizar `videos[]` en `projects/<Marca>/project.json`.

---

## Fase 3: Locución Real (ElevenLabs), Aprobación de Voz y Timestamps Base

> **Regla de flujo:** Hasta que el usuario apruebe la voz generada (o su audio propio) y se extraigan los timestamps reales, **no se escribe código Remotion ni se fijan cortes visuales definitivos**.

1. Consultar si desea generar la locución con ElevenLabs (o usar un archivo de audio propio).
2. Proponer voz (`python scripts/generar_locucion.py --listar-voces` si necesita elegir) y generar el MP3 real sobre el texto limpio aprobado:
   ```powershell
   python scripts/generar_locucion.py --archivo-guion "projects/<Proyecto>/guion/locucion_texto.txt" --salida "projects/<Proyecto>/audio/locucion.mp3" --voz "<Voz>"
   ```
3. **Aprobación de voz y extracción de timestamps reales (Whisper):**
   - Confirmar que el ritmo y pronunciación de `locucion.mp3` gustan al usuario.
   - Medir duración exacta y extraer `word_timestamps` para calcular los cortes exactos (`start` / `end` en segundos y frames a 30fps) que usará la Fase 4 **desde el inicio**:
   ```powershell
   ffprobe -v error -show_entries format=duration -of default=noprint_wrappers=1:nokey=1 "projects/<Proyecto>/audio/locucion.mp3"
   python -m whisper "projects/<Proyecto>/audio/locucion.mp3" --model base --language es --word_timestamps True --output_format json --output_dir "projects/<Proyecto>/audio"
   ```

---

## Fase 4: Plantillas de Escena (`rea-video` → Remotion), Design System y Plantillas de Elementos

**Construida directamente sobre los timestamps reales de la Fase 3 (sin recalibrar código previo):** antes de armar el video final, combina el sistema visual completo en Remotion usando desde el principio las duraciones exactas de cada frase en `locucion.json`:
1. **Design System de Marca (`designSystemsService.js` — 12 sistemas curados):** Elegir un sistema visual coherente con el Mensaje y la Marca (`warm-editorial`, `apple`, `luxury`, `linear-app`, `stripe`, `editorial`, `atelier-zero`, `bold`, `glassmorphism`, `duolingo`, `nike`, `notion`) para fijar paleta, tipografía y físicas (`editorial-smooth` / `precision-curves` sin rebote vs. `kinetic-beat` / `spring-liquid`), evitando estilos genéricos.
2. **Plantillas de Escena (Opus 700+ o Multi-Escena de Referencias):**
   - Si el usuario elige una plantilla de `Referencias/Prompts/Opus-Videos/` que aún no está compilada en `Referencias/Prompts/remotion_scene_templates.json`, usar `.agents/skills/rea-video/SKILL.md` (`compileSceneTemplateWithReaVideo`) para generar su `VIDEO.md` + componente `.jsx` en `Referencias/Prompts/remotion_scenes/<slug>.jsx` agnóstico de nicho (con muestreo `0%→100%` y `visual_actors` + `causal_beats`) y marcarla como **"⚡ Lista en Remotion"**.
   - Se puede aplicar a **todas las escenas** o a **escenas específicas**. Además, desde el catálogo o modal de cualquier escena es posible **seleccionar con casillas qué elementos detectados importar** a `remotion_elements.json` (`detectElementsForSceneTemplate` / `importSelectedElementsFromSceneTemplate`).
3. **Plantillas de Elementos (`Referencias/Prompts/remotion_elements.json` — 28+ bloques modulares en `studio/client/src/remotion/elements/` agrupados en `categories/`) y Regla por Objetivo:**
   - Al editar o agregar un elemento nuevo, trabajar **solo en su archivo individual `elements/<elementId>.jsx`** y registrarlo en su maestro de categoría (`categories/hookAndImpact.js`, `proofAndData.js`, `storyAndFormula.js`, `conversionAndSocial.js`), sin engrosar `ViralComposition.jsx`.
   - Añadir, quitar o ajustar props en vivo (`<Player />` + laboratorio de props): subtítulos palabra por palabra (`el-tiktok-captions`), titular resaltado (`el-highlight-headline`), texto pop (`el-spring-pop-text`), badge (`el-top-badge`), foto 3D (`el-product-showcase`), comparativa (`el-split-comparison`), checklist (`el-benefits-checklist`), grilla (`el-data-grid`), barras (`el-animated-bars`), contador (`el-stat-counter`), pregunta (`el-question-box`), CTA (`el-cta-store-card`), progreso (`el-segmented-progress`), VFX cursor (`el-vfx-text-cursor`), máscara clip-path (`el-clip-reveal-mask`), tarjeta editorial (`el-editorial-rule-callout`), notificación (`el-notification-pill`), prueba social (`el-social-proof-card`), medidor radial (`el-radial-meter`), familia **Editorial Ink (`ror-fly-880547`)** (`el-rorfly-ink-title`, `el-rorfly-step-card`, `el-rorfly-timeline-stepper`, `el-rorfly-liquid-vessel`, `el-rorfly-pouring-bottle-vessel`), y módulos **Opus Rescatados** (`el-myth-vs-truth-cards`, `el-phone-fan-carousel`, `el-carousel-3d`, `el-chaos-to-one-lockup`).
   - **Coherencia visual por Objetivo (sin bloqueo rígido):** en `Awareness` e `Interacción` (`targetType: "content"`), **no auto-inyectar** `el-cta-store-card` ni `el-product-showcase` (priorizar `el-split-comparison`, `el-editorial-rule-callout`, `el-question-box`, `el-notification-pill`). Si el usuario los añade manualmente en Etapa 6, se muestran con aviso de *"No recomendado"* sin bloquearlos.
4. **Reemplazo rápido con el Producto del Usuario (`replaceableWithProduct`):**
   - Cuando una escena o elemento tenga slot de imagen intercambiable (`bottleImageUrl` en `el-rorfly-pouring-bottle-vessel`, o `imageUrl` en `el-product-showcase` / `el-clip-reveal-mask`), conectarlo directamente con las fotos reales del catálogo (`projects/<Marca>/assets/products/<id>/` o `assetsInventory`) y nombre del producto (`bottleLabel`), manteniendo intacta la coreografía y física de la plantilla.
5. **Previsualización por escena, Scrub `0%–100%`, Calificación `1–5★` y Copiloto Visual (Etapa 6):**
   - Cada escena se previsualiza en su tarjeta con mini `<Player />` silenciado, botón Play/Pause individual (máx. 1 escena reproduciendo) y barra deslizadora `0%–100%` con indicador vivo `XX% · Y.Ys`.
   - Calificar la estética visual de cada escena con **estrellas editables `1–5★`** (`rateCompositionScene`): actualiza la Capa 2 (`Referencias/Prompts/learning_memory.json`) por clave única `(brandId, videoId, sceneId)` sin duplicar votos.
   - Si una escena requiere ajuste, hacer clic sobre ella y usar el **Copiloto Visual** (`chatWithVisualCopilot`), aplicando mejoras en 1 clic (con opción *Deshacer*) y opcionalmente fijando nuevas reglas en **Capa 3**; luego alternar a *Player Completo* para validar voz + SFX integrados.
6. **Avatar & UGC Studio (`avatarService.js` / `AvatarStudioView.jsx`) — Flujo Agent-Ready:**
   - **Perfiles & Variantes (`brandCore.avatars`):** gestiona personajes consistentes por marca (*Identity Lock*, *Realism Lock*, voz ElevenLabs por defecto, retrato principal, *Turnaround Sheet* y variantes de cuerpo/etapas/outfits).
   - **Banco de Medios (`brandCore.avatarMedia`):** organiza imágenes/clips subidos o generados en `projects/<Marca>/assets/avatars/<avatarId>/` filtrados por tipo de escena y tipo de plano (`talking-head` para lip-sync vs. `b-roll` para voz en off), vinculados al catálogo real (`catalog.products`).
   - **Prompts Agnósticos de 7 Bloques & Nano Banana Pro:** genera prompts conscientes del layout (`avatar-center-surround` con espacio libre alrededor de la cara, `green-screen` con fondo chroma uniforme, `split-screen`, `pip`) y del `shotType`; soporta `NANO_BANANA_API_KEY` (`gemini-3-pro-image` / `gemini-nano-banana-2.1`) y slot futuro `VIDEO_GEN_API_KEY` en `Configuración`.
   - **Compositor Multi-Modo en Remotion (`ViralComposition.jsx`):** renderiza nativamente los 6 layouts (`avatar-full` sin overlays hardcodeados, `motion-full`, `split-screen`, `green-screen`, `avatar-center-surround`, `pip`) adaptados al `aspectRatio` elegido y a las Zonas Seguras RRSS.

---

## Fase 5: Clasificación Unificada de Sonido, Auditoría QA y Render Final Remotion

1. **Sistema Unificado de Clasificación y Armonización SFX (`sfxService.js`):**
   - Antigravity clasifica las **12 estéticas sonoras de `uisfx`** (`studio`, `organic`, `soft`, `minimal`, `glass`, `cinematic`, `dreamy`, `mechanical`, `rubber`, `scifi`, separando explícitamente los packs **8-bit / Retro** `zen` y `arcade`) y cualquier grabación real ubicada en **`Referencias/SFX/<categoria>/`** (o `library_index.json` de `real-sfx`), etiquetándolos por **Estética Material** e **Intención Narrativa** (`hook_impact`, `transition_swipe`, `data_reveal`, `formula_progress`, `success_proof`, `alert_friction`, `interaction_ui`, `cta_conversion`).
   - Al aplicar un **Design System** (`applyDesignSystemToVideo`), asignar una **Plantilla de Escena** o pulsar **"Armonizar SFX"** en Etapa 5 / Etapa 6 (`harmonizeProjectSfx`), las escenas no bloqueadas heredan automáticamente sonidos coherentes con la estética y rol sin caer en efectos 8-bit repetitivos (`warm-editorial`/`editorial` → `organic`/`soft`; `apple`/`atelier-zero` → `minimal`/`studio`; `luxury`/`glassmorphism` → `glass`/`cinematic`; o grabaciones reales en `Referencias/SFX/` con prioridad automática).
2. Extraer automáticamente los momentos sonoros desde la composición Remotion si no hay lista manual:
   ```powershell
   python .agents/skills/real-sfx/scripts/from_remotion.py "projects/<Marca>/videos/<videoId>" --out work/moments.json
   ```
   Y verificar que los efectos `Real SFX` (`uisfx/...` o `library/...`) y `locucion.mp3` queden sincronizados por escena dentro de la composición Remotion (`remotion/Root.jsx` + `ViralComposition.jsx` usando `<Audio />` y `<Sequence>`, copiando todos los assets al `publicDir` mediante `resolveSfxDiskPath`).
3. Auditar con Remotion QA + `python -m earshot timeline` y renderizar el MP4 final mediante `@remotion/bundler` + `@remotion/renderer` hacia `projects/<Marca>/videos/<videoId>/renders/`.

---

## Fase 6: Post-Publicación — Conexión Instagram, Calificación y Aprendizaje IA

1. Una vez publicado el video en Instagram Reels, registrar su enlace o métricas en el **Dashboard (1ª opción en Sidebar)** mediante cualquiera de las 2 vías:
   - **Vía 1 (Inmediata con `yt-dlp`):** Pegar la URL del Reel (`fetchReelMetricsWithYtDlp`) para importar automáticamente vistas, likes y comentarios sin tokens de Meta.
   - **Vía 2 (Instagram Graph API Oficial):** Conectar `INSTAGRAM_ACCESS_TOKEN` + `INSTAGRAM_BUSINESS_ID` en `Configuración` / `Dashboard` (`syncInstagramAccountMetrics`) para importar también **Guardados, Compartidos, Alcance y Tiempo medio de reproducción**.
2. Calificar el desempeño (`🔥 Ganador`, `👍 Sólido`, `💤 Flojo`) y etiquetas de diagnóstico en `videos[].performance` (`updateVideoPerformance`). Esto sincroniza automáticamente retención, guardados y vistas con los episodios visuales de cada par `(Plantilla × Rol)` en **Capa 2** (`learning_memory.json`, independiente del color claro/oscuro).
3. Revisar, editar, aprobar o exportar (`Referencias/APRENDIZAJES.md`) el ranking `(Plantilla × Rol)` y las reglas consolidadas de **Capa 3** desde la pestaña **`3. Cerebro IA`** del Dashboard (`learningMemoryService.js`), incluyendo **`Auto-Consolidar (AutoDream)`** (consolidación periódica con trazabilidad `evidenceEpisodeIds[]`) e inyección acotada por relevancia (`Budgeted Retrieval`) en Guiones y Copiloto Visual.
