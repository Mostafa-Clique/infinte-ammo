// Voice pilot renderer: the same 10 lines on ElevenLabs (v3 and v4) and Gemini TTS, two takes each.
// Keys come only from the environment and are used only here, never shipped:
//   ELEVENLABS_API_KEY, GEMINI_API_KEY      (either may be missing: that engine is skipped)
// Usage: node tools/vo/render.mjs [outDir]   DRY=1 prints the requests without calling anything.
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const OUT = process.argv[2] || '/home/claude/vo-pilot';
const DRY = !!process.env.DRY;
const TAKES = Number(process.env.TAKES || 2);
const cast = JSON.parse(readFileSync(join(here, 'cast.json'), 'utf8'));
const lines = JSON.parse(readFileSync(join(here, 'pilot.json'), 'utf8'));
const EL = process.env.ELEVENLABS_API_KEY;
const GM = process.env.GEMINI_API_KEY;
const EL_MODELS = (process.env.EL_MODELS || 'eleven_v3,eleven_v4').split(',');
const GM_MODEL = process.env.GM_MODEL || 'gemini-3.8-flash-tts';
const voiceFile = join(here, 'voices.eleven.json'); // ElevenLabs voice ids made by Voice Design (not secret)
mkdirSync(OUT, { recursive: true });
const manifest = { made: new Date().toISOString(), lines: lines.map(({ id, who, text, direction }) => ({ id, who, text, direction })), clips: [] };

async function call(url, init) {
  if (DRY) { console.log('DRY', init.method || 'GET', url, (init.body || '').slice(0, 300)); return null; }
  for (let i = 0; i < 4; i++) {
    const r = await fetch(url, init);
    if (r.ok) return r;
    const body = await r.text();
    if ((r.status === 429 || r.status === 409 || r.status >= 500) && i < 3) { await new Promise((s) => setTimeout(s, 2000 * (i + 1))); continue; }
    throw new Error(`${r.status} ${url}: ${body.slice(0, 300)}`);
  }
}

/** Any audio bytes in, mono AAC .m4a out (plays everywhere incl. older iPhones). */
function toM4a(bytes, ext, name) {
  const tmp = join(OUT, `${name}.src.${ext}`);
  writeFileSync(tmp, bytes);
  const dst = join(OUT, `${name}.m4a`);
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', tmp, '-ac', '1', '-c:a', 'aac', '-b:a', '64k', dst]);
  execFileSync('rm', ['-f', tmp]);
  return `${name}.m4a`;
}

async function elevenVoices() {
  const ids = existsSync(voiceFile) ? JSON.parse(readFileSync(voiceFile, 'utf8')) : {};
  const h = { 'xi-api-key': EL, 'Content-Type': 'application/json' };
  for (const who of new Set(lines.map((l) => l.who))) {
    if (ids[who]) continue;
    console.log('designing ElevenLabs voice for', who);
    const r = await call('https://api.elevenlabs.io/v1/text-to-voice/design', { method: 'POST', headers: h, body: JSON.stringify({ voice_description: cast[who].eleven, model_id: 'eleven_ttv_v3', auto_generate_text: true }) });
    if (!r) { ids[who] = `dry-${who}`; continue; }
    const prev = (await r.json()).previews[0];
    const c = await call('https://api.elevenlabs.io/v1/text-to-voice', { method: 'POST', headers: h, body: JSON.stringify({ voice_name: `IA ${who}`, voice_description: cast[who].eleven, generated_voice_id: prev.generated_voice_id }) });
    ids[who] = (await c.json()).voice_id;
    if (!DRY) writeFileSync(voiceFile, JSON.stringify(ids, null, 2));
  }
  return ids;
}

async function eleven() {
  const ids = await elevenVoices();
  for (const model of EL_MODELS) {
    let ok = true;
    for (const l of lines) {
      if (!ok) break;
      for (let t = 1; t <= TAKES; t++) {
        const name = `el-${model}-${l.id}-${t}`;
        try {
          const r = await call(`https://api.elevenlabs.io/v1/text-to-speech/${ids[l.who]}?output_format=mp3_44100_128`, { method: 'POST', headers: { 'xi-api-key': EL, 'Content-Type': 'application/json' }, body: JSON.stringify({ text: l.eleven, model_id: model }) });
          if (!r) continue;
          manifest.clips.push({ line: l.id, engine: `ElevenLabs ${model}`, take: t, file: toM4a(Buffer.from(await r.arrayBuffer()), 'mp3', name) });
          console.log('ok', name);
        } catch (e) { console.log('FAILED', name, e.message); if (/model|404|400/.test(e.message)) { ok = false; break; } }
      }
    }
  }
}

async function gemini() {
  for (const l of lines) {
    const c = cast[l.who].gemini;
    for (let t = 1; t <= TAKES; t++) {
      const name = `gm-${l.id}-${t}`;
      try {
        const body = { contents: [{ role: 'user', parts: [{ text: l.gemini.text, speech_metadata: { style: `${c.style}; ${l.gemini.style}` } }] }], generationConfig: { responseModalities: ['AUDIO'], speechConfig: { voiceConfig: { voice: c.voice } } } };
        const r = await call(`https://generativelanguage.googleapis.com/v1beta/models/${GM_MODEL}:generateContent`, { method: 'POST', headers: { 'x-goog-api-key': GM, 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
        if (!r) continue;
        const j = await r.json();
        const part = j.candidates?.[0]?.content?.parts?.find((p) => p.inlineData || p.inline_data);
        const data = (part?.inlineData || part?.inline_data)?.data;
        if (!data) throw new Error('no audio in response: ' + JSON.stringify(j).slice(0, 300));
        manifest.clips.push({ line: l.id, engine: `Gemini ${GM_MODEL} (${c.voice})`, take: t, file: toM4a(Buffer.from(data, 'base64'), 'wav', name) });
        console.log('ok', name);
      } catch (e) { console.log('FAILED', name, e.message); }
    }
  }
}

if (EL || DRY) await eleven(); else console.log('ELEVENLABS_API_KEY not set: skipping ElevenLabs');
if (GM || DRY) await gemini(); else console.log('GEMINI_API_KEY not set: skipping Gemini');
writeFileSync(join(OUT, 'manifest.json'), JSON.stringify(manifest, null, 2));
console.log(`${manifest.clips.length} clips -> ${OUT}`);
