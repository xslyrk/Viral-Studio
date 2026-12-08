#!/usr/bin/env python3
"""Generador de Locuciones con ElevenLabs para Remotion.

Uso:
  python scripts/generar_locucion.py --listar-voces
  python scripts/generar_locucion.py --texto "Hola mundo" --salida "locucion.mp3" [--voz "Roger"]
  python scripts/generar_locucion.py --archivo-guion "guion.txt" --salida "locucion.mp3"
"""
import argparse
import os
import sys
from pathlib import Path
from dotenv import load_dotenv
from elevenlabs.client import ElevenLabs

# Carga automática de .env.local
load_dotenv(".env.local")

def cargar_api_key():
    key = os.environ.get("ELEVENLABS_API_KEY")
    if not key:
        sys.exit("Error: No se encontró ELEVENLABS_API_KEY en el entorno ni en .env.local")
    return key

def get_client():
    key = cargar_api_key()
    return ElevenLabs(api_key=key)

def listar_voces():
    client = get_client()
    voces = client.voices.get_all()
    print(f"\n🎙️ Voces disponibles en tu cuenta ({len(voces.voices)}):")
    print("-" * 65)
    for v in voces.voices:
        labels = v.labels or {}
        accent = labels.get("accent", "")
        desc = labels.get("description", "") or labels.get("use case", "")
        print(f"• {v.name:15s} | Acento: {accent:12s} | ID: {v.voice_id}")
    print("-" * 65)

def generar_audio(texto: str, salida: str, nombre_voz: str = "Roger", model_id: str = "eleven_multilingual_v2"):
    client = get_client()
    voces = client.voices.get_all().voices
    voz_seleccionada = None
    for v in voces:
        if v.name.lower() == nombre_voz.lower() or v.voice_id == nombre_voz:
            voz_seleccionada = v
            break
    
    if not voz_seleccionada:
        voz_seleccionada = voces[0]
        print(f"Aviso: No se encontró la voz '{nombre_voz}'. Usando '{voz_seleccionada.name}'.")

    print(f"Generando locución con la voz '{voz_seleccionada.name}' ({model_id})...")
    audio = client.text_to_speech.convert(
        voice_id=voz_seleccionada.voice_id,
        text=texto,
        model_id=model_id,
        output_format="mp3_44100_128",
    )

    out_path = Path(salida)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "wb") as f:
        for chunk in audio:
            f.write(chunk)
    print(f"✅ Locución guardada exitosamente en: {out_path.resolve()}")

def main():
    parser = argparse.ArgumentParser(description="Generador de locución con ElevenLabs")
    parser.add_argument("--listar-voces", action="store_true", help="Listar las voces disponibles")
    parser.add_argument("--texto", type=str, help="Texto a narrar")
    parser.add_argument("--archivo-guion", type=str, help="Ruta al archivo de texto con el guion")
    parser.add_argument("--voz", type=str, default="Roger", help="Nombre o ID de la voz a usar")
    parser.add_argument("--salida", type=str, default="locucion.mp3", help="Ruta del archivo de salida")
    parser.add_argument("--modelo", type=str, default="eleven_multilingual_v2", help="Modelo de ElevenLabs")
    args = parser.parse_args()

    if args.listar_voces:
        listar_voces()
        return

    texto = args.texto
    if args.archivo_guion:
        p = Path(args.archivo_guion)
        if not p.exists():
            sys.exit(f"Archivo no encontrado: {p}")
        texto = p.read_text(encoding="utf-8")

    if not texto:
        parser.print_help()
        sys.exit(1)

    generar_audio(texto, args.salida, args.voz, args.modelo)

if __name__ == "__main__":
    main()
