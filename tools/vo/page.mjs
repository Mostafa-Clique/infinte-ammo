// Builds the pilot listening page (index.html) next to the rendered clips: node tools/vo/page.mjs [outDir]
import { readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const OUT = process.argv[2] || '/home/claude/vo-pilot';
const m = JSON.parse(readFileSync(join(OUT, 'manifest.json'), 'utf8'));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const engines = [...new Set(m.clips.map((c) => c.engine))];
const rows = m.lines.map((l) => {
  const cells = engines.map((e) => {
    const takes = m.clips.filter((c) => c.line === l.id && c.engine === e).sort((a, b) => a.take - b.take);
    return `<div class="eng"><div class="en">${esc(e)}</div>${takes.map((c) => `<label>${esc(c.label || `take ${c.take}`)}<audio controls preload="none" src="${esc(c.file)}"></audio></label>`).join('') || '<em>not rendered</em>'}</div>`;
  }).join('');
  return `<section><h2>${esc(l.who)}</h2><p class="line">${esc(l.text)}</p><p class="dir">Direction: ${esc(l.direction)}</p>
  <div class="eng"><div class="en">Current game (browser voice)</div><button data-text="${esc(l.text.replace(/\*[^*]*\*/g, '').replace(/^\(|\)$/g, ''))}">Play</button></div>${cells}</section>`;
}).join('\n');
writeFileSync(join(OUT, 'index.html'), `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Infinite Ammo voice pilot</title>
<meta name="claude:search" content="A listening page comparing voice-over takes for ten lines of a comedic game script. Each line shows the script text, the acting direction and audio players for each voice engine next to a button for the current browser voice. Dark page with gold character names.">
<style>
body{font:16px/1.45 system-ui,sans-serif;background:#0d0d14;color:#e8e4d8;margin:0;padding:24px;max-width:1100px;margin:auto}
h1{color:#f0c040;margin:0 0 4px} .sub{color:#9a96a0;margin:0 0 24px}
section{background:#17151f;border:1px solid #3a3446;border-radius:10px;padding:16px 18px;margin:0 0 16px}
h2{margin:0;color:#f0c040;font-size:18px} .line{font-size:18px;margin:6px 0} .dir{color:#9ad0ff;font-size:14px;margin:0 0 10px}
.eng{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:6px 0;border-top:1px solid #2a2634}
.en{width:260px;color:#c8c0a0;font-size:14px} label{display:flex;align-items:center;gap:6px;font-size:13px;color:#9a96a0}
audio{height:34px;max-width:260px} button{background:#2a2a3a;color:#fff;border:1px solid #f0c040;border-radius:6px;padding:6px 14px;cursor:pointer}
</style></head><body>
<h1>Voice pilot</h1>
<p class="sub">The same 10 lines on each engine, next to the voice the game uses today. Use headphones. In the game, effects come on top (radio crackle for Malvane, robot SYSTEM, temple echo for the Monument). Rendered ${esc(m.made.slice(0, 10))}.</p>
${rows}
<script>
for (const b of document.querySelectorAll('button[data-text]')) b.onclick = () => { speechSynthesis.cancel(); speechSynthesis.speak(new SpeechSynthesisUtterance(b.dataset.text)); };
for (const a of document.querySelectorAll('audio')) a.addEventListener('play', () => { for (const o of document.querySelectorAll('audio')) if (o !== a) o.pause(); });
</script>
</body></html>`);
console.log('page ->', join(OUT, 'index.html'));
