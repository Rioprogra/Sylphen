#!/usr/bin/env bash
# Mezcla: voz al frente (con un poco de sala), música abajo y bajando sola bajo la voz, efectos encima. -14 LUFS.
set -e; cd "$(dirname "$0")/out"
ffmpeg -v error -y -i voice.wav -i music.wav -i sfx.wav -filter_complex "\
[0:a]aformat=channel_layouts=stereo,highpass=f=70,acompressor=threshold=0.1:ratio=3:attack=5:release=120:makeup=2,treble=g=3:f=4500,aecho=0.9:0.9:35:0.06,volume=2dB,asplit=2[v][vsc];\
[1:a]highpass=f=38,volume=-15dB[mu];[mu][vsc]sidechaincompress=threshold=0.03:ratio=6:attack=20:release=400[mud];\
[2:a]volume=-15dB[fx];\
[v][mud][fx]amix=inputs=3:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[out]" -map "[out]" -ar 48000 mix.wav
echo "mix.wav listo"
