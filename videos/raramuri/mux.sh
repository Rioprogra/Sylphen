#!/bin/sh
# mux.sh <parte>: une out/p<N>_video.mp4 con out/mix_p<N>.wav, normalizado a -14 LUFS (dos pasadas), 60.0 s exactos.
set -e
cd "$(dirname "$0")"; P=$1
J=$(ffmpeg -hide_banner -nostats -i out/mix_p$P.wav -af loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 | sed -n '/{/,/}/p')
g() { echo "$J" | grep "\"$1\"" | sed 's/.*: "\(.*\)".*/\1/'; }
LN="loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=$(g input_i):measured_TP=$(g input_tp):measured_LRA=$(g input_lra):measured_thresh=$(g input_thresh):offset=$(g target_offset):linear=true"
ffmpeg -y -loglevel error -i out/p${P}_video.mp4 -i out/mix_p$P.wav -filter_complex "[1:a]$LN,aresample=48000[a]" -map 0:v -map "[a]" \
  -c:v libx264 -preset slow -crf 20 -maxrate 9M -bufsize 18M -pix_fmt yuv420p -r 24 -c:a aac -b:a 256k -t 60 -movflags +faststart out/.parte$P.tmp.mp4 && mv out/.parte$P.tmp.mp4 raramuri_parte$P.mp4
ffmpeg -hide_banner -nostats -i raramuri_parte$P.mp4 -af ebur128=peak=true -f null - 2>&1 | grep -E "^\s+(I|Peak):"
