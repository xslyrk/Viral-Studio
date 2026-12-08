# Directrices del Proyecto Antigravity Video & Motion Studio

## 🔄 Playbook Oficial de Producción de Video
Cada vez que se desarrolle un proyecto de video, seguir estas 7 fases secuenciales:

1. **Investigación Creativa:**
   - Validar datos clave del tema con preguntas de alta retención y sistema de hojas multi-sugerencia con IA.
2. **Guion y Locución (`/guion`):**
   - Aplicar obligatoriamente [`manual_copywriting_hooks_y_neuroventas.md`](file:///c:/Users/hp/Videos/Antigravity/Referencias/Formatos%20Guiones/manual_copywriting_hooks_y_neuroventas.md) (`@mati.boxx` + Jürgen Klarić + Kallaway/Hormozi + Schwartz + Berger/Kane + Van Edwards + Heath) escribiendo segundo a segundo (~2.5 palabras/segundo, gancho <= 3s, duración adaptativa por objetivo: Interacción ~22s, Awareness ~30s, Conversión ~35s, Autoridad ~45s) y generar la locución con ElevenLabs.
3. **Formato Viral:**
   - Seleccionar el formato de retención desde `Referencias/Formatos Guiones/biblioteca_de_formatos_creativos_y_virales.md` (ej. Pantalla dividida, Conferencia breve).
4. **Selección de Plantillas de Escena y Elementos (`rea-video` → Remotion):**
   - Elegir la **Plantilla de Escena** desde `Referencias/Prompts/Opus-Videos/` (convirtiéndola bajo demanda con `.agents/skills/rea-video/SKILL.md` a `Referencias/Prompts/remotion_scenes/` la primera vez) y combinar **Plantillas de Elementos** modulares de Remotion (`Referencias/Prompts/remotion_elements.json`).
5. **Inventario de Assets & SFX:**
   - Reutilizar fotos de Marca/Producto/Servicio y asignar efectos de `Real SFX` (`uisfx`) y dirección sonora.
6. **Composición Remotion & Preview en Vivo:**
   - Ajustar escenas, elementos, textos, fotos y colores en el `<Player />` interactivo de Remotion (`@remotion/player`) con voz y SFX sincronizados.
7. **Auditoría QA y Render Final:**
   - Validar escenas y elementos en Remotion QA, revisar balance sonoro con Earshot (`python -m earshot timeline`), y renderizar el MP4 determinista con `@remotion/renderer`.

---

## 🛠️ Herramientas Multimedia
- **Animaciones y Video:** Usar **Remotion** (`@remotion/player`, `@remotion/bundler`, `@remotion/renderer`) con conversión de referencias mediante **`rea-video`** (`VIDEO.md`).
- **Descargas:** Usar `yt-dlp` (videos/audio) y `gallery-dl` (carruseles/imágenes) con cookies automáticas de Chrome.
- **Subtítulos e IA:** Usar Whisper (`python -m whisper --model base --language es`).
- **Diseño Sonoro:** Usar la habilidad `Real SFX` en `.agents/skills/real-sfx` y `Earshot` para análisis de audio y efectos.
- **Referencias de Estilo:** Consultar `Referencias/Prompts/Opus-Videos/` y guardar nuevas plantillas en `Referencias/Prompts/Personales/`.
- **Estrategia de Modelos:** Usar **Gemini 3.8 Flash (High)** por defecto para mayor profundidad de razonamiento, precisión en código y máxima calidad visual. Reservar **Argon 4** solo para shaders 3D o matemáticas visuales avanzadas.

---

## 🔁 Sincronización Obligatoria de Skills con Cambios en la App
Siempre que se modifiquen o agreguen funcionalidades en la app (`studio/`) que afecten el flujo de producción, herramientas, extracción de referencias, Design Systems, catálogo base de Elementos Remotion (`remotion_elements.json`), análisis causal (`visual_actors` / `causal_beats`), composición (`ViralComposition.jsx`) o render/SFX:
- **Verificar antes de dar por cerrada la tarea** si alguna skill en `.agents/skills/` (`producir-video`, `rea-video`, `guion`, `real-sfx`) quedó desfasada respecto al comportamiento real del código.
- **Actualizar las secciones y contadores afectados en la(s) skill(s)** correspondientes en el mismo bloque de trabajo para que Antigravity reproduzca siempre los mismos flujos y capacidades actualizadas de la app.
