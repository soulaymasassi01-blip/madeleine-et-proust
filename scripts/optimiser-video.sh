#!/usr/bin/env bash
# Prépare la boucle du hero à partir du MP4 original fourni par la maison.
# Usage : scripts/optimiser-video.sh original.mp4 [début en secondes] [durée en secondes]
set -euo pipefail
src="$1"; debut="${2:-0}"; duree="${3:-20}"; nom="$(basename "${src%.*}")"
ffmpeg -y -ss "$debut" -t "$duree" -i "$src" -an -vf "scale='min(1920,iw)':-2" -c:v libx264 -crf 25 -preset slow -pix_fmt yuv420p -movflags +faststart "$nom-ordinateur.mp4"
ffmpeg -y -ss "$debut" -t "$duree" -i "$src" -an -vf "crop='min(iw,ih*9/16)':ih,scale=720:-2" -c:v libx264 -crf 27 -preset slow -pix_fmt yuv420p -movflags +faststart "$nom-telephone.mp4"
ffmpeg -y -ss "$debut" -i "$src" -frames:v 1 -vf "scale='min(1920,iw)':-2" -q:v 80 "$nom-couverture.webp"
ls -lh "$nom"-*
