#!/bin/sh
# Writes tools/vo/lines.json: every scripted line with its voice key.
set -e
cd "$(dirname "$0")/../.."
npx vite build --ssr tools/vo/extract.ts --outDir /tmp/vo-extract --emptyOutDir >/dev/null
node /tmp/vo-extract/extract.js > tools/vo/lines.json
node -e "const l=require('./tools/vo/lines.json');console.log(l.length+' lines, '+new Set(l.map(x=>x.base)).size+' speakers, '+l.reduce((a,x)=>a+x.spoken.length,0)+' chars')"
