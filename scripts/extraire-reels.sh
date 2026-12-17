#!/usr/bin/env bash
# Prépare les trois vidéos verticales de la maison et de la cheffe, et en tire quelques images.
# Usage : scripts/extraire-reels.sh carte-ete.mp4 nectar.mp4 mariage.mp4
set -euo pipefail
E="$1"; N="$2"; M="$3"; D=public/film; T="$(mktemp -d)"
enc(){ ffmpeg -v error -y -i "$1" -vf "scale=720:-2" -c:v libx264 -crf "$3" -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -movflags +faststart "$D/$2" </dev/null; }
enc "$E" reel-ete.mp4 27; enc "$N" reel-nectar.mp4 27
# Mariage : montage muet, uniquement le gâteau et les gestes de la cheffe, sans les invités
n=0; : >"$T/l"; for s in "8.2 1.4" "22.2 1.2" "38.1 1.5" "40.2 1.4" "70.1 1.6" "78.2 1.6"; do read -r a d <<<"$s"; ffmpeg -v error -y -ss "$a" -t "$d" -i "$M" -an -vf "setpts=1.5*PTS,scale=720:1280,fps=25,setsar=1" -c:v libx264 -crf 14 -preset fast "$T/$n.mp4" </dev/null; echo "file '$T/$n.mp4'" >>"$T/l"; n=$((n+1)); done
ffmpeg -v error -y -f concat -safe 0 -i "$T/l" -an -c:v libx264 -crf 27 -preset slow -pix_fmt yuv420p -movflags +faststart "$D/boucle-mariage.mp4" </dev/null
img(){ ffmpeg -v error -y -ss "$2" -i "$1" -frames:v 1 -vf "scale=1080:-2" -c:v libwebp -q:v 80 "$D/$3.webp" </dev/null; }
img "$E" 24.4 ete-framboise; img "$E" 6.6 ete-peche; img "$E" 8.5 ete-table; img "$E" 31.3 ete-cheffe; img "$E" 16.2 ete-poulpe
img "$N" 17.4 nectar; img "$N" 15.3 nectar-detail; img "$N" 10.2 nectar-geste
img "$M" 70.6 mariage; img "$M" 78.6 mariage-individuels
rm -rf "$T"
