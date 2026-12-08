# 🎬 Guía Completa de Herramientas Multimedia: Remotion, Whisper, Real SFX, Earshot, yt-dlp, gallery-dl y FFmpeg

Esta guía reúne todos los comandos, flujos de trabajo y mejores prácticas para crear videos, animaciones, sonorización automática con efectos de sonido (SFX), análisis de audio en CPU con IA, descargar contenido (incluyendo Reels y Carruseles de Instagram) y generar subtítulos automáticos utilizando el stack de herramientas instalado en tu sistema.

> 🍪 **Cookies de Google Chrome:**  
> Ya están configuradas por defecto en el sistema para `yt-dlp` y `gallery-dl`. Esto significa que puedes descargar contenido de cuentas privadas a las que sigues o contenido restringido de Instagram sin tener que pasar comandos extra.

> 💡 **Organización de Referencias y Prompts:**  
> - **Biblioteca de Guiones Virales:** Fórmulas y formatos validados en [`Referencias/Formatos Guiones/`](file:///c:/Users/hp/Videos/Antigravity/Referencias/Formatos%20Guiones/biblioteca_de_formatos_creativos_y_virales.md) (activable con `/guion`).
> - **Prompts Comunitarios:** Más de 700 plantillas en [`Referencias/Prompts/Opus-Videos/`](file:///c:/Users/hp/Videos/Antigravity/Referencias/Prompts/Opus-Videos/README.md).
> - **Prompts Personales:** Plantillas extraídas de videos analizados en [`Referencias/Prompts/Personales/`](file:///c:/Users/hp/Videos/Antigravity/Referencias/Prompts/Personales/).
> - **Videos de Referencia:** Carpeta temporal para descargas en [`Referencias/Videos/`](file:///c:/Users/hp/Videos/Antigravity/Referencias/Videos/).

---

## 📑 Tabla de Contenidos
1. [yt-dlp: Descarga de Video y Audio (YouTube, Instagram Reels)](#1-yt-dlp-descarga-de-video-y-audio-youtube-instagram-reels)
2. [gallery-dl: Carruseles e Imágenes de Instagram](#2-gallery-dl-carruseles-e-imágenes-de-instagram)
3. [OpenAI Whisper: Transcripción y Captions con IA](#3-openai-whisper-transcripción-y-captions-con-ia)
4. [Remotion + rea-video: Animaciones y Video con React](#4-remotion--rea-video-animaciones-y-video-con-react)
5. [Real SFX: Sonorización Automática de Videos con IA](#5-real-sfx-sonorización-automática-de-videos-con-ia)
6. [Earshot: Análisis y Síntesis de Audio con CPU](#6-earshot-análisis-y-síntesis-de-audio-con-cpu)
7. [FFmpeg: Procesamiento Multimedia y Subtítulos](#7-ffmpeg-procesamiento-multimedia-y-subtítulos)
8. [Flujos de Trabajo Combinados (End-to-End)](#8-flujos-de-trabajo-combinados-end-to-end)
9. [Cómo Convertir este Archivo Markdown a PDF](#9-cómo-convertir-este-archivo-markdown-a-pdf)
10. [Skills de UI/UX, Animación y Diseño Estilo Apple](#10-skills-de-uiux-animación-y-diseño-estilo-apple)

---

## 1. yt-dlp: Descarga de Video y Audio (YouTube, Instagram Reels)

`yt-dlp` permite descargar video, audio o metadatos desde YouTube, Instagram Reels, TikTok y cientos de plataformas sin requerir esfuerzo de CPU.

### A. Descargar Reels o videos de Instagram
Como las cookies de Chrome ya están configuradas automáticamente, solo necesitas la URL:
```bash
yt-dlp "https://www.instagram.com/reel/C-xxxxxxxxx/"
```

### B. Descargar solo el audio (Recomendado para Whisper)
Extrae únicamente la pista de audio en MP3 de forma ultrarrápida:
```bash
yt-dlp -x --audio-format mp3 -o "audio.mp3" "<URL_DEL_VIDEO>"
```

### C. Descargar subtítulos ya existentes (Sin gastar CPU)
Si el video ya cuenta con subtítulos oficiales o autogenerados en YouTube, puedes descargarlos en formato `.srt` o `.vtt` sin descargar el video:
```bash
yt-dlp --write-auto-sub --sub-lang "es,en" --skip-download -o "subtitulos" "<URL_DEL_VIDEO>"
```

### D. Descargar solo un fragmento o clip de referencia
Ideal para analizar una animación, intro o parte específica sin bajar el video completo:
```bash
yt-dlp --download-sections "*00:10-00:25" -o "clip.mp4" "<URL_DEL_VIDEO>"
```

### E. Descargar video completo en máxima calidad
```bash
yt-dlp -f "bv*+ba/b" --merge-output-format mp4 -o "video_completo.mp4" "<URL_DEL_VIDEO>"
```

---

## 2. gallery-dl: Carruseles e Imágenes de Instagram

`gallery-dl` es la herramienta hermana de `yt-dlp`, especializada en descargar galerías de imágenes, carruseles de fotos y publicaciones multislide en su máxima resolución original.

### A. Descargar un carrusel completo de Instagram
Descarga todas las diapositivas (fotos y videos en orden):
```bash
gallery-dl "https://www.instagram.com/p/C-xxxxxxxxx/"
```
*Los archivos se guardan organizados en una carpeta con el nombre del usuario y el ID de la publicación.*

### B. Descargar todas las fotos/publicaciones de un perfil
```bash
gallery-dl "https://www.instagram.com/nombre_de_usuario/"
```

### C. Descargar historias (Stories) de Instagram
```bash
gallery-dl "https://www.instagram.com/stories/nombre_de_usuario/"
```

---

## 3. OpenAI Whisper: Transcripción y Captions con IA

Whisper utiliza inteligencia artificial para transcribir audio a texto con marcas de tiempo exactas. Está configurado con la versión optimizada para **CPU** y el modelo **`base`**.

> **Nota para Windows PowerShell:**  
> Si ejecutas Whisper desde consola, se recomienda activar UTF-8 para evitar errores de caracteres:
> ```powershell
> $env:PYTHONIOENCODING = "utf-8"; $env:PYTHONUTF8 = "1"
> ```

### A. Transcribir un archivo y generar subtítulos (`.srt` / `.vtt`)
```bash
# Genera subtítulos en formato .srt en español
python -m whisper audio.mp3 --model base --language es --output_format srt
```
*Formatos disponibles para `--output_format`:* `srt`, `vtt`, `txt`, `json`, `tsv`, `all`.

### B. Transcribir un video directamente (sin convertir a audio antes)
FFmpeg se encarga automáticamente de procesar el audio del video:
```bash
python -m whisper video.mp4 --model base --language es --output_format srt
```

### C. Traducir el audio a inglés automáticamente
Whisper puede escuchar en español (u otro idioma) y generar los subtítulos directamente traducidos al inglés:
```bash
python -m whisper audio.mp3 --model base --task translate --output_format srt
```

### D. Modelos recomendados para CPU
- `--model tiny`: El más rápido (segundos), ideal para pruebas rápidas.
- `--model base`: **Recomendado por defecto** (excelente equilibrio entre velocidad y precisión en CPU).
- `--model small`: Mayor precisión gramatical si el audio tiene ruido.

---

## 4. Remotion + rea-video: Animaciones y Video con React

Remotion permite construir videos profesionales usando componentes React (`@remotion/player`, `spring()`, `interpolate()`), animando de forma determinista fotograma a fotograma y renderizando MP4 reales con `@remotion/bundler` y `@remotion/renderer`.

### A. Previsualización en tiempo real en Studio (`@remotion/player`)
Viral Studio embebe `<Player />` directamente en la **Etapa 6** para editar escenas, plantillas modulares y sincronizar voz y efectos `Real SFX` en vivo a 30/60 FPS.

### B. Analizar o previsualizar por terminal (CLI de Remotion)
```bash
npx.cmd remotion studio
```

### C. Renderizar el video final a MP4
Exporta la composición `ViralVideo` desde Viral Studio (Etapa 7) o mediante CLI:
```bash
npx.cmd remotion render ViralVideo salida.mp4
```

### D. Convertir referencias visuales a Plantillas de Escena (`rea-video`)
Cada plantilla de `Referencias/Prompts/Opus-Videos/` se analiza fotograma a fotograma siguiendo `.agents/skills/rea-video/SKILL.md` (`VIDEO.md`) y se guarda parametrizada en `Referencias/Prompts/remotion_scenes/`.

---

## 5. Real SFX: Sonorización Automática de Videos con IA

**Real SFX** es una habilidad instalada en Antigravity (`.agents/skills/real-sfx`) especializada en analizar videos y composiciones (especialmente proyectos **Remotion**) e insertar automáticamente efectos de sonido (*whooshes, pops, clicks, hits*) sincronizados con precisión de fotograma.

Incluye una biblioteca con más de **900 efectos de sonido con licencia CC0** (uisfx).

### A. Sonorizar un video automáticamente desde Antigravity
Puedes pedirle directamente a Antigravity:
> *"Agrégale efectos de sonido a este video `video.mp4` para cada corte y texto que aparece"*

### B. Extraer momentos desde Remotion y sonorizar por terminal
```bash
# Extrae cortes de <Sequence> y elementos animándose en Remotion (sin render previo)
python .agents/skills/real-sfx/scripts/from_remotion.py mi-video/ --out work/moments.json
```

### C. Características principales:
* **Frame-Accurate:** Alinea el sonido exactamente en el fotograma donde comienza la animación o transición.
* **Audio Ducking:** Si tu video tiene voz en off o narración, baja automáticamente el volumen de la música/efectos para que la voz no se opaque.
* **Pista independiente:** Genera tanto el MP4 terminado como un archivo `.wav` limpio con solo los efectos de sonido para llevarlo a Premiere o DaVinci si lo deseas.

---

## 6. Earshot: Análisis y Síntesis de Audio con CPU

**Earshot** (`Leonxlnx/earshot`) dota al agente de "oídos" para analizar archivos de sonido, verificar el ritmo y generar efectos de sonido sintéticos directamente con código matemático en **CPU** sin necesidad de GPU ni modelos pesados.

### A. Diagnóstico y estado del entorno
```bash
python -m earshot doctor
```

### B. Describir y analizar qué contiene un audio
Permite al agente entender el contenido sonoro, timbre y etiquetas acústicas:
```bash
python -m earshot describe mi_audio.wav
```

### C. Analizar la línea de tiempo sonora de un video (Timeline & Beats)
Mide eventos, volumen (LUFS), silencios, golpes de sonido y sincronización:
```bash
python -m earshot timeline video.mp4
```

### D. Generar efectos de sonido sintéticos por código (SFX Bank)
Earshot incluye un banco de más de 250 sonidos sintetizados matemáticamente (*whooshes, risers, clicks, impacts*):
```bash
python -m earshot sfx --list
```

### E. Modo Servidor MCP (Opcional)
Si deseas que Earshot quede disponible como servidor de herramientas en vivo para el agente:
```bash
python -m earshot mcp
```

---

## 7. FFmpeg: Procesamiento Multimedia y Subtítulos

FFmpeg es la herramienta fundamental para manipular, cortar y unir pistas de audio y video.

### A. Pegar subtítulos ("quemar" captions en el video)
Aplica los subtítulos generados por Whisper directamente sobre el video para que se vean en cualquier reproductor o red social:
```bash
ffmpeg -i video.mp4 -vf "subtitles=subtitulos.srt" -c:a copy video_con_subtitulos.mp4
```

### B. Cortar un fragmento de video sin perder calidad
```bash
# Corta desde el minuto 00:30 durante 15 segundos
ffmpeg -ss 00:00:30 -i video.mp4 -t 00:00:15 -c copy fragmento.mp4
```

### C. Extraer un fotograma para análisis visual (PNG)
Útil para capturar una imagen exacta y pedirle a la IA analizar colores, diseño o tipografías:
```bash
ffmpeg -ss 00:00:05 -i video.mp4 -vframes 1 captura.png
```

### D. Extraer el audio de cualquier video a MP3
```bash
ffmpeg -i video.mp4 -vn -q:a 2 audio_extraido.mp3
```

---

## 8. Flujos de Trabajo Combinados y Playbook Oficial

### 🏆 El Playbook Maestro de Producción (Paso a Paso)
Para producir cualquier video de principio a fin sin errores, seguimos este ciclo de 6 etapas:

1. **Investigación:**
   * Definir el tema y seleccionar el **Formato Narrativo** de retención desde [`Referencias/Formatos Guiones/`](file:///c:/Users/hp/Videos/Antigravity/Referencias/Formatos%20Guiones/biblioteca_de_formatos_creativos_y_virales.md) (ej. Pantalla dividida, Conferencia breve).
2. **Guion (`/guion`):**
   * Redactar la puesta en escena con la skill `/guion` respetando el límite de palabras/segundo y el gancho en los primeros 3 segundos.
3. **Selección del Estilo Visual (Prompts):**
   * Elegir la dirección de arte visual en [`Referencias/Prompts/Opus-Videos/`](file:///c:/Users/hp/Videos/Antigravity/Referencias/Prompts/Opus-Videos/README.md) o [`Personales/`](file:///c:/Users/hp/Videos/Antigravity/Referencias/Prompts/Personales/) (paleta de color, tipografía cinética, animaciones).
4. **Inventario de Assets:**
   * Preparar en la carpeta del proyecto las imágenes, logos, pista de locución y efectos de sonido.
5. **Composición en Remotion:**
   * Armar `Root.jsx` + `ViralComposition.jsx` combinando Plantillas de Escena (`rea-video`) y Plantillas de Elementos (`remotion_elements.json`). Previsualizar en tiempo real con `@remotion/player`.
6. **Auditoría QA y Render Final:**
   * Verificar escenas y audio con Remotion QA + `python -m earshot timeline` y renderizar a MP4 determinista con `@remotion/renderer`.

---

### Flujo Práctico 1: Crear subtítulos a partir de un video de YouTube o Instagram
1. **Descargar audio en MP3:**
   ```bash
   yt-dlp -x --audio-format mp3 -o "audio.mp3" "<URL_VIDEO_O_REEL>"
   ```
2. **Generar archivo de subtítulos `.srt` con Whisper:**
   ```bash
   python -m whisper audio.mp3 --model base --language es --output_format srt
   ```
3. El archivo `audio.srt` o JSON de palabras resultante se puede importar a Remotion (`TiktokCaptionsElement`), Premiere, DaVinci o quemar en el video con FFmpeg.

---

### Flujo 2: Recrear una animación de referencia con Remotion y sonorizarla
1. **Bajar los 5 segundos de la animación de referencia:**
   ```bash
   yt-dlp --download-sections "*00:05-00:10" -o "referencia.mp4" "<URL_VIDEO>"
   ```
2. **Extraer los fotogramas clave:**
   ```bash
   ffmpeg -i referencia.mp4 -vf "fps=1" fotograma_%02d.png
   ```
3. Pedirle a **Antigravity**: *"Analiza estas capturas con `rea-video` (`VIDEO.md`) y genera el componente JSX en Remotion para replicar esta plantilla de escena libre de nicho"*.
4. **Previsualizar y compilar:**
   ```bash
   npx.cmd remotion studio
   npx.cmd remotion render ViralVideo mi_animacion.mp4
   ```
5. **Aplicar efectos de sonido automáticos con Real SFX o Earshot:**
   ```bash
   python .agents/skills/real-sfx/scripts/from_remotion.py . --out work/moments.json
   ```

---

## 9. Cómo Convertir este Archivo Markdown a PDF

Existen librerías gratuitas y de código abierto que convierten documentos `.md` a `.pdf` conservando el estilo, las tablas y los bloques de código.

### Opción Recomendada: `md-to-pdf` (vía npx, sin instalaciones extra)
Dado que ya tienes **Node.js** instalado, puedes usar directamente `md-to-pdf`. Utiliza el motor de Chromium para generar un PDF limpio con estilo GitHub:

```bash
npx md-to-pdf GUIA_HERRAMIENTAS_VIDEO.md
```
*Esto generará automáticamente el archivo `GUIA_HERRAMIENTAS_VIDEO.pdf` en la misma carpeta.*

### Opción Alternativa con Node: `marp-cli` (Para documentos y diapositivas)
```bash
npx @marp-team/marp-cli GUIA_HERRAMIENTAS_VIDEO.md --pdf -o GUIA_HERRAMIENTAS_VIDEO.pdf
```

---

## 10. Skills de UI/UX, Animación y Diseño Estilo Apple

Instaladas en `.agents/skills/` para asistir en el diseño y programación de interfaces web, componentes y animaciones:

### 🍏 Estándar Apple (Diseño y Físicas)
* **`apple-hig-design`** (de Dick Wu): Auditoría UI/UX y diseño basado en las *Human Interface Guidelines* de Apple (123 páginas de componentes, contrastes, modo oscuro, Liquid Glass, tipografía y layouts no plantilleros).
* **`apple-fluid-motion`** (de Emil Kowalski): Principios de las conferencias WWDC de Apple (*Designing Fluid Interfaces*) para la web: física de resortes (*springs*), gestos táctiles fluidos, transiciones interrumpibles y profundidad.

### ✨ Suite de Animación y Frontend (Emil Kowalski)
* **`animate` / `animate-expo`**: Implementación de animaciones web con Motion/GSAP y React Native/Expo.
* **`animation-performance`**: Diagnóstico de caídas de frames, optimización GPU y capas compuestas.
* **`animation-vocabulary`**: Lenguaje y glosario técnico de curvas bézier, timings y coreografía.
* **`choreograph`**: Secuenciación y coreografía visual de múltiples elementos en pantalla.
* **`gestures`**: Manejo de interacciones por arrastre, deslizamiento (swipe) y hojas modales (bottom sheets).
* **`improve-animations`**: Refinamiento y pulido de animaciones existentes para darles acabado premium.
* **`find-animation-opportunities`**: Auditoría para detectar qué partes de una interfaz cobran vida con movimiento útil.
* **`break-ui` / `prototype`**: Estrategias de prototipado rápido y pruebas de estrés visual.
* **`ask-sonner`**: Consultas y recetas para el componente de notificaciones toasts más popular de la web (*Sonner*).
* **`pick-ui-library`**: Asesoría para escoger librerías de componentes según el stack.

