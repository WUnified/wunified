#!/bin/sh
# Makes an Expo web export uploadable to Cloudflare Pages.
#
#   sh scripts/web/prepare-pages.sh dist
#
# Expo writes package assets (the Google Fonts .ttf files) under
# <out>/assets/node_modules/..., and Cloudflare Pages never uploads a folder named
# node_modules. Without this step the fonts 404 to index.html and the app stops on
# "Font loading error". The folder is renamed and every reference in the export is
# rewritten to match. Other hosts (nginx image, Netlify) don't need it.
set -eu
OUT="${1:?usage: prepare-pages.sh <export dir>}"
[ -d "$OUT/assets/node_modules" ] || { echo "[pages] no assets/node_modules in $OUT; nothing to do"; exit 0; }
mv "$OUT/assets/node_modules" "$OUT/assets/vendor"
grep -rl '/assets/node_modules/' "$OUT" --include='*.js' --include='*.html' --include='*.json' --include='*.css' \
  | while read -r file; do
      sed 's#/assets/node_modules/#/assets/vendor/#g' "$file" > "$file.tmp" && mv "$file.tmp" "$file"
    done
if grep -rq '/assets/node_modules/' "$OUT"; then
  echo "[pages] references to /assets/node_modules/ remain" >&2
  exit 1
fi
echo "[pages] moved package assets to $OUT/assets/vendor"
