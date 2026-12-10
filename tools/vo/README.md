# Voice pilot

Ten script lines rendered on ElevenLabs (v3 and v4, Voice Design voices) and Gemini TTS, two takes each, for choosing an engine by ear.

- `cast.json`: casting bible (voice descriptions, Gemini voice + base style, in-game effects).
- `pilot.json`: the lines, acting directions, and each engine's directed text (ElevenLabs audio tags, Gemini `speech_metadata.style` + `<sigh>`/`<short pause>` tags).
- `render.mjs`: `ELEVENLABS_API_KEY=... GEMINI_API_KEY=... node tools/vo/render.mjs /home/claude/vo-pilot` (either key may be absent; `DRY=1` prints requests). Keys are read from the environment only and never reach the game. Output: mono AAC `.m4a` + `manifest.json`.
- `page.mjs`: `node tools/vo/page.mjs /home/claude/vo-pilot` builds the listening page.
