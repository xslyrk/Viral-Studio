# 🎥 Carpeta de Videos de Referencia

Esta carpeta almacena temporalmente los videos y clips descargados desde YouTube o Instagram con `yt-dlp` para su posterior análisis.

### Comandos rápidos para descargar directamente aquí:

```bash
# 1. Descargar un Reel o video completo en esta carpeta:
yt-dlp -o "Referencias/Videos/%(title)s.%(ext)s" "<URL_DEL_VIDEO>"

# 2. Descargar solo un fragmento de 15 segundos:
yt-dlp --download-sections "*00:10-00:25" -o "Referencias/Videos/clip_referencia.%(ext)s" "<URL_DEL_VIDEO>"

# 3. Descargar solo el audio MP3 para Whisper:
yt-dlp -x --audio-format mp3 -o "Referencias/Videos/audio_referencia.mp3" "<URL_DEL_VIDEO>"
```

> **Nota:** Puedes borrar los videos de esta carpeta cuando ya hayamos extraído su estilo y plantilla en `Referencias/Prompts/Personales/` para ahorrar espacio en disco.
