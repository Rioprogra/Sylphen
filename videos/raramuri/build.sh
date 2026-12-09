#!/bin/sh
# Reconstruye las tres partes y el video completo de 3:00.
# Requiere: node + playwright (con Chromium), ffmpeg, python3 con numpy, scipy, soundfile, edge-tts, aiohttp.
# INSTR = carpeta con los samples CC0 (vsco2ce/, freepats/, vcsl/) de los paquetes "instruments-*" de lemo-opuscar.
set -e
cd "$(dirname "$0")"
python3 voice.py                       # voz -> audio/voz/
python3 audio/music.py "$INSTR"        # música + ambiente
python3 audio/mix.py                   # mezcla + subtítulos -> out/
for p in 1 2 3; do
  node render.mjs $p --workers 3       # imagen -> out/p$p_video.mp4
  sh mux.sh $p                         # imagen + mezcla a -14 LUFS -> raramuri_parte$p.mp4
done
sh join.sh                             # raramuri_completo.mp4 (3:00)
