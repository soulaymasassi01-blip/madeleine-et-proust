#!/usr/bin/env bash
# Tire du film de la maison la boucle du hero et les images du site.
# Aucun plan n'est retouché : seuls les passages sans sous-titres sont retenus.
# Usage : scripts/extraire-film.sh film.mp4
set -euo pipefail
V="$1"; D=public/film; T="$(mktemp -d)"
# début, fin, centre horizontal du cadrage téléphone (0 à 1)
PLANS="134.30 135.18 .42
89.26 89.72 .50
87.66 88.58 .45
90.84 91.36 .50
92.72 94.82 .52
94.94 95.92 .48
97.26 98.28 .52
138.00 138.74 .40
138.86 139.62 .55
148.84 150.00 .45
151.90 154.60 .50
155.60 158.60 .52"
monter(){ # $1 sortie, $2 recadrage, $3 qualité
  local n=0 f="" sortie="" total=0; local -a e=()
  while read -r a b x; do
    local c="${2//X/$x}"; ffmpeg -v error -y -ss "$a" -to "$b" -i "$V" -an -vf "setpts=1.45*PTS,minterpolate=fps=25:mi_mode=blend,$c,setsar=1" -c:v libx264 -crf 12 -preset fast "$T/$n.mp4" </dev/null
    e+=(-i "$T/$n.mp4"); n=$((n+1)); done <<<"$PLANS"
  # fondus de 0,3 s ; le dernier plan rejoint le premier pour une boucle sans saut
  local off=0 prev="[0:v]" d; d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$T/0.mp4"); off=$(awk "BEGIN{printf \"%.3f\",$d-0.3}")
  for ((i=1;i<n;i++)); do f+="${prev}[$i:v]xfade=transition=fade:duration=0.3:offset=$off[v$i];"; prev="[v$i]"; d=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$T/$i.mp4"); off=$(awk "BEGIN{printf \"%.3f\",$off+$d-0.3}"); done
  ffmpeg -v error -y "${e[@]}" -filter_complex "${f%;}" -map "$prev" -an -c:v libx264 -crf "$3" -preset slow -pix_fmt yuv420p -movflags +faststart "$D/$1" </dev/null
}
monter hero.mp4 "null" 25
monter hero-telephone.mp4 "crop=480:720:'min(max(iw*X-240,0),iw-480)':0" 26
img(){ ffmpeg -v error -y -ss "$2" -i "$V" -frames:v 1 -vf "${3:-null}" -c:v libwebp -q:v 84 "$D/$1.webp" </dev/null; }
img hero 134.31
img solaire 134.75; img solaire-glacage 95.5; img solaire-coupe 99.85
img obsession 153.6; img obsession-coupe 149.3; img obsession-vitrine 137.2
img alchimie 139.45; img alchimie-demoulage 89.5; img artichauts 88.9; img graines-de-courge 86.8
img vitrine 138.3; img coffret 157.6; img coffret-ouvert 154.4
img boutique 136.4; img accueil 140.9; img clients 144.2; img partage 148.0
img cheffe 133.7 "crop=1080:636:0:0"; img cheffe-atelier 2.8; img cheffe-goute 99.0
img equipe 101.4; img degustation 97.6; img moule 94.1; img creme 91.0; img chocolat 88.0; img dessin 20.5 "crop=1080:636:0:0"; img moule-zealous 31.4
ffmpeg -v error -y -i "$V" -c:v libx264 -crf 27 -preset slow -pix_fmt yuv420p -c:a aac -b:a 64k -movflags +faststart "$D/film.mp4" </dev/null
rm -rf "$T"; ls -l "$D" | awk '{print $5,$9}'
