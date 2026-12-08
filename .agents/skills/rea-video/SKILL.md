---
name: rea-video
description: Descomposición forense plano por plano estilo JuneYaooo/rea-video (estándar VIDEO.md) para analizar plantillas visuales o videos de referencia y convertirlos en código Remotion parametrizado y reutilizable (Plantillas de Escena + Plantillas de Elementos), 100% libre de nicho.
---

# Skill: Ingeniería Inversa `rea-video` → Remotion (`VIDEO.md`)

Basado en el flujo de [`JuneYaooo/rea-video`](https://github.com/JuneYaooo/rea-video), esta habilidad estandariza cómo se analiza una plantilla visual de `Opus-Videos` (o un video de referencia en `referencias/`) por primera vez para convertirla en código **Remotion** reutilizable sin volver a analizarla en futuros videos.

---

## 1. Estándar `VIDEO.md` (Descomposición Plano por Plano)

Cada plantilla analizada por primera vez genera una ficha `VIDEO.md` estructurada en 5 bloques:

1. **Metadatos Técnicos:** Resolución (`1080x1920`), FPS (`30`), duración base de escena, categoría (`motion | explainer | 3d | interactive`) y técnica dominante (`typography | ui-morph | data-grid | split-screen | chart | showcase`).
2. **Clasificación de Plano:**
   - `code_motion`: Tipografía cinética, tarjetas UI, gráficos, grillas o diagramas 2D/3D generables 100% con React + Remotion (`spring`, `interpolate`).
   - `product_overlay`: Capas preparadas para recibir fotos reales del Producto/Servicio del catálogo de marca.
   - `captions_track`: Posición, tipografía y estilo de subtítulos palabra por palabra sincronizados.
3. **Tokens Visuales Agnósticos de Nicho + Inventario Causal (`visual_actors` & `causal_beats`):**
   - `palette`: 5 colores HEX `[fondo, superficie, textoPrincipal, acento1, acento2]`.
   - `typography`: Familia display, cuerpo, monospace y alineación.
   - `layoutVariant`: `data-grid | ui-morph | step-container | collage-manifesto | editorial-cards | split-contrast | flow-nodes | editorial-doc | showcase-3d`.
   - `motionPreset`: `editorial-smooth | precision-curves | kinetic-beat | snappy-contrast | spring-liquid`.
   - **Muestreo 0% → 100%:** extraer **8 fotogramas equidistantes** de toda la duración (FFmpeg o Python `Pillow` en WebP animados; nunca limitar a `fps=1` de los primeros 4s) para no omitir gestos clave.
   - **Separar *Mecánica Visual (fija)* de *Contenido/Nicho (parametrizable)*:** nunca colapsar dos objetos en un solo placeholder (`{{ELEMENTO_CENTRAL}}`). Separar siempre `emitter` (ej. botella que inclina y vacía), `connector` (chorro curvo), `receptor` (vaso que llena) e `internal_prop`, marcando `replaceableWithProduct: true` cuando el usuario pueda cambiar el objeto por la foto de su producto (`bottleImageUrl` / `imageUrl`).
4. **Elementos Detectados (`defaultElements` — Catálogo base de 24+ Elementos Remotion):** Lista de **Plantillas de Elementos** (`el-tiktok-captions`, `el-highlight-headline`, `el-data-grid`, `el-split-comparison`, `el-product-showcase`, `el-benefits-checklist`, `el-cta-store-card`, `el-rorfly-ink-title`, `el-rorfly-step-card`, `el-rorfly-timeline-stepper`, `el-rorfly-liquid-vessel`, `el-rorfly-pouring-bottle-vessel`, etc.) seleccionables e importables por casillas hacia `Referencias/Prompts/remotion_elements.json`.
5. **Mapeo a Código Remotion (`Referencias/Prompts/remotion_scenes/<slug>.jsx`):**
   - Se genera y guarda un componente `.jsx` parametrizado que acepta `{ scene, brand, elements, palette }` y queda marcado en `Referencias/Prompts/remotion_scene_templates.json` con `isRemotionReady: true`.

---

## 2. Regla de Cero Doble Trabajo + Corte Multi-Escena y Extracción de Elementos
- **Primera vez (Plantilla de catálogo 700+):** Al seleccionar en Etapa 4 una plantilla que aún no tiene código Remotion, el servidor (`remotionTemplateService.js`) ejecuta la descomposición `rea-video`, guarda el `VIDEO.md` + configuración + `.jsx` en disco y marca la plantilla como **"⚡ Lista en Remotion"**.
- **Video de referencia con múltiples escenas (`deconstructReferenceVideoWithReaVideo`):**
  1. FFmpeg detecta los **cortes reales de plano** (`select='gt(scene,0.26)',showinfo`) y divide **1 video en N escenas independientes** (`[inicio–fin]`), extrayendo su fotograma PNG y su paleta cromática HEX medida de los píxeles.
  2. Cada corte se guarda como su propia **Plantilla de Escena** en `Referencias/Prompts/remotion_scene_templates.json` (`source: "reference_video_rea"`) + `.jsx` en `remotion_scenes/`, lista para aplicarse de forma individual o en bloque.
  3. De cada escena se desprenden sus **Elementos Remotion reutilizables** (mapeados a componentes reales de `ViralComposition.jsx` con su paleta y props iniciales), guardándose en `Referencias/Prompts/remotion_elements.json` bajo `Extraídos de Referencias` para recombinarlos en cualquier otro video.
- **Siguientes veces:** Tanto las escenas cortadas como los elementos desprendidos aparecen directamente en el módulo **Plantillas** y en **Etapa 6** con demo en vivo.

---

## 3. Reglas de Coreografía y Anti-"AI Slop" (Estándar `open-design`)

Al diseñar o adaptar escenas y elementos en Remotion, aplicar siempre estas reglas de acabado profesional:

1. **Beat Map con Motivo Visual Continuo (cero "efecto diapositivas"):**
   - Mapear cada escena como: `tiempo → idea clave → objeto protagonista → transformación → copy/audio → salida`.
   - Mantener un hilo conductor visual o motivo recurrente entre escenas en vez de tarjetas aisladas sin conexión.
2. **Coreografía de 3 Capas y Jerarquía de Atención:**
   - **Acción primaria:** Transmite la idea principal; solo un protagonista por golpe visual.
   - **Acción secundaria:** Aporta peso físico y causalidad (*blur-before-move*, sombra asentándose o subtítulo desfasado +4–8 frames).
   - **Pausa legible (*Reading Hold*):** Mantener el texto estable el tiempo necesario para leerlo; no animar ni rotar todo a la vez.
3. **Rangos de Timing y Físicas por Rol:**
   - Acentos / puntuación (`kinetic-beat`): `120–220 ms` (golpe decisivo y quietud).
   - Llegada de elementos (`snappy-contrast` / `spring-liquid`): `350–650 ms`.
   - Transformaciones de forma o máscaras `clip-path: inset(...)`: `600–1200 ms`.
   - Recorridos de cámara: `900–1800 ms`.
   - Instrumentos técnicos y tablas (`precision-curves` / `editorial-smooth`) **no rebotan** por defecto (alto *damping*, sin *overshoot*).
4. **Matriz de Auditoría Defecto → Decisión (antes de entregar escena):**
   - *Se siente como presentación de diapositivas* → Conectar un objeto o paleta en transformación continua.
   - *Todo compite por atención* → Elegir un protagonista y retrasar o atenuar el soporte.
   - *Falta sensación de peso* → Ajustar recorrido, *blur-before-move* y tiempo de asentamiento.
   - *Texto difícil de leer* → Acortar copia o ampliar el *reading hold* y contraste sobre zona segura `9:16`.
   - *Aspecto genérico ("AI slop")* → Aplicar un Design System curado (`designSystemsService.js`: `warm-editorial`, `luxury`, `apple`, `linear-app`, etc.) en lugar de gradientes neón por defecto.
