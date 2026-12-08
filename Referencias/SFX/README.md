# Biblioteca Real SFX de Antigravity Studio

Esta carpeta es escaneada automáticamente por el motor unificado de sonido (`studio/server/src/services/sfxService.js`).

## Cómo añadir sonidos grabados reales (sin 8-bit)
Coloca archivos `.mp3`, `.wav`, `.ogg`, `.m4a` o `.flac` organizados por subcarpeta estética o de rol:

- `Referencias/SFX/whoosh/` → Transiciones y cortes de escena (`transition_swipe` / `hook_impact`)
- `Referencias/SFX/hit/` → Impactos cinematográficos y golpes de titular (`hook_impact`)
- `Referencias/SFX/organic/` → Foley de cristal, líquidos, papel y madera (`formula_progress`)
- `Referencias/SFX/chime/` → Brillos, alertas suaves y logros (`success_proof`)
- `Referencias/SFX/click/` → Clicks mecánicos de precisión y datos (`data_reveal`)

Cuando existan archivos aquí, Antigravity Studio los **priorizará automáticamente** sobre los packs sintéticos/UI de `uisfx`, manteniendo compatibilidad tanto en el preview en vivo (`<Player />`) como en el render final con `@remotion/renderer`.
