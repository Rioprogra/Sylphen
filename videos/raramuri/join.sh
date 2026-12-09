#!/bin/sh
# Las tres partes en un solo video de 3:00.
set -e
cd "$(dirname "$0")"
printf "file 'raramuri_parte1.mp4'\nfile 'raramuri_parte2.mp4'\nfile 'raramuri_parte3.mp4'\n" > out/join.txt
ffmpeg -y -loglevel error -f concat -safe 0 -i out/join.txt -c copy -movflags +faststart raramuri_completo.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 raramuri_completo.mp4
