# 🎨 Plantilla de Estilo: [Nombre o Título de la Referencia]

- **Fecha de análisis:** [AAAA-MM-DD]
- **Fuente original:** [URL de YouTube / Instagram / Archivo local]
- **Categoría:** [Motion Graphics / Explainer / Reel / Lanzamiento de Producto / Kinetic Typography]
- **Técnica recomendada:** [Remotion (React + spring/interpolate) / Canvas 2D / Three.js / SVG]

---

## 🔍 Análisis Visual y Técnico

### 1. Paleta de Colores
- **Fondo:** `#000000` (o gradiente)
- **Texto principal:** `#ffffff`
- **Acentos / Resaltados:** `#38bdf8` (cyan), `#f59e0b` (ámbar)

### 2. Ritmo y Timing
- **Duración sugerida:** [10 a 30 segundos]
- **Frecuencia de cortes:** [Cada 1.5 a 2.5 segundos]
- **Transiciones:** [Zoom-in suave, slide horizontal, fade rápido]
- **Tipografía:** [Bold sans-serif, kinetic text con escalado al entrar]

### 3. Diseño Sonoro (SFX)
- **Efectos recomendados:** [Whoosh rápido en cambio de escena, pop en texto destacado, click en interactivos]
- **Música de fondo sugerida:** [Lo-fi beat suave / Upbeat electrónico minimalista]

---

## 🚀 Prompt Maestro Reutilizable

Copia y pega este prompt cuando quieras crear un nuevo video con esta misma estética:

```text
Crea una animación para Remotion con las siguientes directrices:
- Tema: {{TEMA_DEL_VIDEO}}
- Estilo visual: Minimalista y cinemático, fondo oscuro ({{COLOR_FONDO}}) con acentos en ({{COLOR_ACENTO}}).
- Tipografía: Fuente Sans-serif en negrita, animada con GSAP mediante timeline de entrada escalada (from scale 0.9 a 1 con opacity).
- Estructura de escenas:
  1. Gancho inicial (0-3s): Texto de impacto "{{TITULO_GANCHO}}" con transición dinámica.
  2. Desarrollo (3-10s): Presentación de 3 puntos clave con transiciones limpias cada 2 segundos.
  3. Llamado a la acción (10-15s): Cierre con logo/marca "{{MARCA}}" y botón animado.
- Duración total: {{DURACION_SEGUNDOS}}s a 60 FPS en resolución 1080x1920 (vertical para Reels/TikTok) o 1920x1080 (horizontal).
```
