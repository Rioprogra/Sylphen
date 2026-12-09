#!/bin/sh
# Construye todo: voz -> línea de tiempo -> música y ambiente -> mezcla -> cuadros 4K -> 3 partes + completo.
# Requisitos: Node + Playwright (Chromium), ffmpeg, Python con numpy/scipy/soundfile/soxr/edge-tts,
# y una copia de lemo-opuscar con las muestras (sh tools/fetch.sh instruments vsco2ce vcsl freepats) en $LEMO.
set -e
cd "$(dirname "$0")"
FR=${FRAMES:-out/frames}
python3 voice.py                       # necesita conexión (speech.platform.bing.com)
python3 tools/timeline.py
python3 tools/srt.py
LEMO=${LEMO:?define LEMO=/ruta/a/lemo-opuscar} python3 music.py
python3 mix.py
NODE_PATH=$(npm root -g) node render.mjs --frames "$FR" --workers 4
sh tools/encode.sh "$FR"
