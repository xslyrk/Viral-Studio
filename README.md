# 🎬 Viral Studio — Antigravity Video & Motion Studio

Sistema integral de producción de videos cortos de alta retención (Reels, TikTok, YouTube Shorts) con **Antigravity**, **Remotion**, **ElevenLabs**, **OpenAI Whisper**, **Real SFX**, **Earshot**, **yt-dlp**, **gallery-dl** y **FFmpeg**.

> Para detalles sobre el flujo creativo de 7 fases y reglas de producción, consulta [AGENTS.md](AGENTS.md), [studio/README.md](studio/README.md) y [GUIA_HERRAMIENTAS_VIDEO.md](GUIA_HERRAMIENTAS_VIDEO.md).

---

## 📋 Requisitos Previos (en el nuevo PC)

1. **Git**
2. **Node.js** (v18 o v20+ con `npm`)
3. **Python** (3.10 – 3.12 con `pip`)
4. **FFmpeg** (en el `PATH` del sistema; en Windows: `winget install Gyan.FFmpeg`)
5. **Google Chrome** (opcional, recomendado para cookies automáticas de `yt-dlp` y `gallery-dl`)

---

## 🚀 Instalación en otro PC

### 1. Clonar el repositorio
```bash
git clone https://github.com/xslyrk/Viral-Studio.git
cd Viral-Studio
```

### 2. Configurar variables de entorno
Copia `.env.example` a `.env.local` en la raíz del proyecto y agrega tus API keys:
```powershell
Copy-Item .env.example .env.local
```
Variables principales:
- `ELEVENLABS_API_KEY`: requerida para generar locuciones neuronales (`scripts/generar_locucion.py`).
- `GEMINI_API_KEY`: para copilot de investigación, guiones, estilos visuales e imágenes.
- Otras claves opcionales (`NANO_BANANA_API_KEY`, `VIDEO_GEN_API_KEY`, `INSTAGRAM_ACCESS_TOKEN`, `INSTAGRAM_BUSINESS_ID`).

*(También puedes guardar las claves directamente desde la interfaz web de Viral Studio en **Configuración**).*

### 3. Instalar dependencias de Node.js (Frontend y Backend)
```bash
cd studio/server
npm install

cd ../client
npm install
npm run build
```
> El paso `npm run build` genera `studio/client/dist`, necesario para abrir la app con el lanzador de un clic en `http://localhost:3001`.

### 4. Instalar dependencias de Python y herramientas multimedia
Desde la raíz del repositorio:
```bash
pip install -r requirements.txt
pip install openai-whisper yt-dlp gallery-dl
```
*(Si usas entornos virtuales separados para las herramientas en `tools/`, puedes crear `.venv` dentro de cada carpeta según necesites).*

### 5. Inicializar el banco de efectos de sonido (Real SFX / `uisfx`)
Para contar con la librería base de 936 sonidos reales en `.agents/skills/real-sfx/vendor/node_modules/uisfx`:
```bash
python .agents/skills/real-sfx/scripts/setup.py init --uisfx --index
```
*(Si ya instalaste Node.js, el comando anterior o `npm --prefix .agents/skills/real-sfx/vendor install uisfx --no-save` descarga el paquete `uisfx`).*

---

## ▶️ Cómo Iniciar Viral Studio

### Modo Producción / 1 Clic (Puerto `3001`)
En Windows:
- Doble clic en `start_studio.bat`
- O desde PowerShell:
```powershell
.\start_studio.ps1
```
Se abrirá `http://localhost:3001` sirviendo el backend Express y el frontend compilado.

### Modo Desarrollo (Hot-Reload)
Terminal 1 (Backend en `3001`):
```bash
cd studio/server
npm run dev
```
Terminal 2 (Frontend Vite en `3000`):
```bash
cd studio/client
npm run dev
```
Abre `http://localhost:3000`.

---

## 📁 Estructura del Proyecto
- `studio/server/` — API Express, orquestador de Remotion (`@remotion/bundler`, `@remotion/renderer`), Whisper, ElevenLabs, Real SFX y Earshot.
- `studio/client/` — Interfaz React + Vite + Tailwind + `@remotion/player`.
- `scripts/` — Scripts auxiliares (`generar_locucion.py`, `build_graphify.py`, `optimizar_plantillas_visual.js`).
- `Referencias/` — Biblioteca de formatos virales, manual de copywriting, Design Systems y +700 plantillas/prompts (`Opus-Videos`, `Personales`, `remotion_elements.json`).
- `.agents/skills/` — Skills especializadas (`producir-video`, `guion`, `rea-video`, `real-sfx`, etc.).
- `projects/` — Carpeta local de proyectos, assets y renders (excluida de Git para mantener el repositorio ligero).
