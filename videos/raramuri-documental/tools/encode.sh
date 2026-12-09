#!/bin/sh
# Cuadros JPEG 4K + out/mix.wav -> raramuri_parte{1,2,3}_4k.mp4 (60 s exactos cada una) y raramuri_completo_4k.mp4 (concatenadas sin recodificar).
set -e
cd "$(dirname "$0")/.."
FR=${1:-out/frames}
for p in 1 2 3; do
  s=$(( (p - 1) * 1800 ))
  ffmpeg -v error -y -framerate 30 -start_number $s -i "$FR/f%05d.jpg" -ss $(( (p - 1) * 60 )) -t 60 -i out/mix.wav \
    -frames:v 1800 -c:v libx264 -preset medium -crf ${CRF:-21} -tune animation -profile:v high -level 5.1 -pix_fmt yuv420p \
    -c:a aac -b:a 192k -ar 48000 -t 60 -movflags +faststart "raramuri_parte${p}_4k.mp4"
  echo "parte $p lista"
done
printf "file '../raramuri_parte1_4k.mp4'\nfile '../raramuri_parte2_4k.mp4'\nfile '../raramuri_parte3_4k.mp4'\n" > out/concat.txt
ffmpeg -v error -y -f concat -safe 0 -i out/concat.txt -c copy -movflags +faststart raramuri_completo_4k.mp4
ls -la raramuri_*.mp4
