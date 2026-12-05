#!/usr/bin/env bash
# Mezcla final: voz al frente, música baja con "ducking" bajo la voz, efectos encima. -14 LUFS (estándar de redes).
set -e; cd "$(dirname "$0")/out"
ffmpeg -v error -y -i voice.wav -i music.wav -i sfx.wav -filter_complex "\
[0:a]aformat=channel_layouts=stereo,volume=1.0,asplit=2[v][vsc];\
[1:a]volume=-15dB[mu];[mu][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=350[mud];\
[2:a]volume=-9dB[fx];\
[v][mud][fx]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[out]" -map "[out]" -ar 48000 mix.wav
echo "mix.wav listo"
