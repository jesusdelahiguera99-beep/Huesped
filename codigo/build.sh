#!/bin/bash
set -e
cd "$(dirname "$0")"
GL=../repos/three128/examples/js/loaders/GLTFLoader.js
AD=""; [ -f src/assets_data.js ] && AD="src/assets_data.js src/assets_extra.js"
JS="src/engine.js src/steps_data.js src/breath_data.js src/amb_data.js src/npc_data.js $AD src/assets.js src/audio.js src/world.js src/portera.js src/game.js src/world2.js src/pizzeria.js src/story2.js src/npc.js"
{ cat src/head.html; echo '<script>'; cat three-src/build/three.min.js; echo '</script>'; echo '<script>'; cat $GL; echo '</script>'; echo '<script>'; cat $JS; echo '</script>'; echo '</body></html>'; } > test.html
{ cat src/head.html; echo '<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>'; echo '<script src="https://cdn.jsdelivr.net/npm/three@0.128.0/examples/js/loaders/GLTFLoader.js"></script>'; echo '<script>'; cat $JS; echo '</script>'; echo '</body></html>'; } > bloque13.html
for f in $JS; do node --check "$f" || exit 1; done
ls -la test.html bloque13.html
python3 - <<'PY'
s=open('bloque13.html').read()
for t in ['<!doctype html>\n','<html lang="es">\n','<head>\n','<meta charset="utf-8">\n','<meta name="viewport" content="width=device-width, initial-scale=1">\n','</head>\n','<body>\n','</body></html>\n']:
    s=s.replace(t,'',1)
open('publish/bloque13.html','w').write(s)
PY
