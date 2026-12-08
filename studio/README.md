# 🎬 Viral Studio — Antigravity Motion & Video Studio

**Viral Studio** es una aplicación de escritorio/web local de alto rendimiento diseñada para concebir, guionar, diseñar, sonorizar y renderizar videos virales y animaciones profesionales de alta retención.

Orquesta directamente todas las herramientas multimedia locales instaladas en el sistema:
- **Remotion:** Renderizado determinista fotograma a fotograma en React + `@remotion/player` + `@remotion/renderer` (conversión de plantillas con `rea-video`).
- **ElevenLabs:** Síntesis vocal neuronal de alta fidelidad vía `scripts/generar_locucion.py`.
- **OpenAI Whisper:** Transcripción segundo a segundo, calibración de ritmo (`~2.5 wps`) y auditoría de ganchos en CPU.
- **Real SFX:** Sonorización automática y colocación de efectos de sonido reales de estudio con audio ducking (`.agents/skills/real-sfx`).
- **Earshot:** Auditoría espectral y análisis de nivel sonoro (LUFS) en CPU.
- **yt-dlp & gallery-dl:** Descarga instantánea de referencias de Reels, TikTok y YouTube con cookies automáticas de Chrome.
- **FFmpeg:** Extracción de fotogramas clave y composición audiovisual.

---

## 🍏 Estándar de Diseño de Apple (Skills Activas)
- **`apple-hig-design`:** Dark mode nativo profundo (`#000000`), materiales translúcidos tipo **Liquid Glass** (`backdrop-blur-2xl`), tipografía óptica (SF Pro / Geist), y layouts limpios sin aspectos de plantilla.
- **`apple-fluid-motion`:** Físicas de resorte fluidas (spring damping 25-35, stiffness 350-450), animaciones interrumpibles, feedback táctil inmediato (`whileTap={{ scale: 0.98 }}`).
- **`ask-sonner`:** Notificaciones y alertas elegantes montadas en la raíz con estilo oscuro refinado.

---

## 🧠 Control Granular de Modelos IA & Razonamiento
Cada etapa cuenta con su propio selector contextual sutil en la barra superior:
- **Modelos:** `Gemini 3.8 Flash`, `Argon 4`, `Gemini 3.8 Pro`, `Gemini Flash Lite`.
- **Nivel de Pensamiento:** `Low`, `Medium`, `High`.
- **Preconfiguración inteligente:**
  - **Etapa 1 (Investigación) & Etapa 2 (Guion):** `Gemini 3.8 Flash (High)` por defecto.
  - **Etapa 6 (Composición GSAP / 3D):** `Gemini 3.8 Flash (High)` con conmutador directo a `Argon 4` para Shaders 3D y WebGL.
- **Suscripción Google AI Pro:** Conexión directa a través del puente de Antigravity para utilizar los modelos a **$0 costo de API**.

---

## 🚀 Cómo Iniciar Viral Studio

### Método 1: Lanzador de 1 Clic (Recomendado)
Haz doble clic en:
```text
start_studio.bat
```
o en PowerShell:
```powershell
.\start_studio.ps1
```
Esto abrirá automáticamente `http://localhost:3001` en tu navegador con el backend Express y la aplicación React lista.

### Método 2: Modo Desarrollo (Hot-Reload)
En una terminal:
```bash
cd studio/server
npm run dev
```
En otra terminal:
```bash
cd studio/client
npm run dev
```
Abre `http://localhost:3000` (el cliente Vite se comunica con el backend mediante proxy en el puerto 3001).

---

## 🔄 El Flujo de las 7 Etapas

1. **Investigación Creativa & Ángulos Virales:** Sistema de hojas multi-sugerencia. Genera nuevos ángulos y ganchos magnéticos (< 3s) con IA sin perder las notas previas.
2. **Guion & Locución:** Editor interactivo segundo a segundo, calibrador de ritmo a ~2.5 palabras/segundo, advertencia de gancho > 3s y generación de audio con ElevenLabs.
3. **Formato Viral:** Catálogo visual de los 16 formatos de retención validados por el algoritmo (Pantalla dividida, Conferencia breve, Cine, Storytelling visual, etc.).
4. **Estilo Visual & Prompts:** Explorador con filtros y buscador de más de 700 prompts comunitarios y plantillas personales.
5. **Inventario Inteligente de Assets & SFX:** Zona drag & drop para fotos/logos, prompt de dirección creativa y banco audicionable de 936 sonidos reales con piloto automático de sincronización.
6. **Composición Remotion & Inspector de Elementos:** Previsualización interactiva en vivo con `@remotion/player`, edición por escena de elementos modulares y vista del código JSX generado.
7. **Auditoría QA & Render Final:** Linting automático de sintaxis GSAP, diagnóstico acústico con Earshot y renderizado determinista a MP4 a 60 FPS con reproductor integrado.

---

## 📱 Preparado para Empaquetado Nativo con Tauri
Para compilar como ejecutable `.exe` nativo de escritorio:
```bash
cd studio/client
npx @tauri-apps/cli init
npx @tauri-apps/cli build
```
La aplicación utiliza rutas relativas limpias y APIs desacopladas para funcionar indistintamente en navegador web o como ventana nativa de escritorio con aceleración gráfica por hardware.
