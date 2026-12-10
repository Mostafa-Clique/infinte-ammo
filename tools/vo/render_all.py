# Records every scripted line (tools/vo/lines.json) with Kokoro-82M (Apache-2.0) into public/vo/<key>.m4a.
# Each line is split into phrases; each phrase gets its own pace and the silences between them follow the
# punctuation and the drama (ellipsis beats, a held beat before a short punchline, slow ancient beings,
# fast announcers). Character effects (radio, robot, temple echo, monster pitch) are baked into the file.
# Usage: python3 -I tools/vo/render_all.py [--only KEY,KEY] [--force]   (model files in /home/claude/kokoro)
import hashlib, json, os, re, shutil, subprocess, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
MODEL = os.environ.get('KOKORO_DIR', '/home/claude/kokoro')
OUT = os.path.join(ROOT, 'public', 'vo')
SR = 24000
lines = json.load(open(os.path.join(ROOT, 'tools', 'vo', 'lines.json')))
k = Kokoro(f'{MODEL}/kokoro-v1.0.onnx', f'{MODEL}/voices-v1.0.bin')

ROOM = 'aecho=0.8:0.5:40|75:0.2|0.1'
TEMPLE = 'aecho=0.8:0.75:140|290|430:0.45|0.3|0.2'
CAVE = 'aecho=0.8:0.7:110|230:0.4|0.25'
ROBOT = 'chorus=0.6:0.9:20|35:0.5|0.4:0.25|0.4:2|2.3,aecho=0.8:0.6:12:0.35'
SHIMMER = 'chorus=0.7:0.9:30:0.3:0.2:1.5'
PA = 'highpass=f=180,aecho=0.8:0.5:90|180:0.25|0.12'
RADIO = 'highpass=f=380,lowpass=f=3000,acompressor=threshold=0.1:ratio=6,volume=1.6'
def pitch(f): return f'asetrate={SR}*{f},aresample={SR}'
# speaker: (voice, lang, speed, pitch factor, effect chain, pause scale)
CAST = {
  'Jin': ('am_michael', 'en-us', 0.98, 1, '', 1.0),
  'Echo of Jin': ('am_michael', 'en-us', 0.9, 0.9, CAVE, 1.3),
  'Uncle Harlow': ('bm_george', 'en-gb', 0.85, 0.92, ROOM, 1.25),
  'Aunt Vera': ('bf_emma', 'en-gb', 0.95, 1, ROOM, 1.1),
  'Celeste': ('af_bella', 'en-us', 1.04, 1, '', 0.9),
  'SYSTEM': ('am_fenrir', 'en-us', 1.08, 1, ROBOT, 0.7),
  'Monument': ('am_onyx', 'en-us', 0.8, 0.78, TEMPLE, 1.8),
  'Foreman Skeeve': ('am_puck', 'en-us', 1.1, 1, '', 0.8),
  'Goblin Commander': ('am_onyx', 'en-us', 0.95, 0.72, 'aecho=0.8:0.4:25:0.3', 1.0),
  'Grave Warden': ('bm_fable', 'en-gb', 0.82, 0.7, CAVE, 1.6),
  'Brax Tolle': ('am_liam', 'en-us', 1.05, 1, '', 0.9),
  'Announcer': ('am_eric', 'en-us', 1.1, 1, PA, 0.7),
  'Examiner Vos': ('bm_daniel', 'en-gb', 0.9, 0.95, '', 1.15),
  'Director Malvane': ('bm_lewis', 'en-gb', 0.9, 1, '', 1.2),
  'Association': ('af_nova', 'en-us', 1.0, 1, PA, 0.9),
  'The Administrator': ('am_echo', 'en-us', 0.86, 0.95, SHIMMER, 1.4),
  'QA Tester #4': ('am_adam', 'en-us', 1.12, 1.03, '', 0.8),
  'Pharaoh Ankhet': ('bm_george', 'en-gb', 0.8, 0.8, TEMPLE, 1.5),
  'Old Wang': ('bm_fable', 'en-gb', 0.88, 0.95, '', 1.2),
  'The Rift Herald': ('am_onyx', 'en-us', 0.85, 0.85, SHIMMER + ',' + CAVE, 1.4),
  'Shadow Assassin': ('am_echo', 'en-us', 1.02, 0.95, 'lowpass=f=4500', 1.0),
  'Iron Tiger': ('am_onyx', 'en-us', 0.95, 0.88, '', 1.0),
  'Blood Raven': ('af_kore', 'en-us', 0.95, 0.95, 'aecho=0.8:0.5:60:0.25', 1.0),
  'Ghost Hand': ('am_liam', 'en-us', 0.9, 0.9, CAVE, 1.1),
  'Night Crow Spy': ('am_puck', 'en-us', 1.05, 1, 'lowpass=f=3500,volume=0.8', 0.9),
  'The Rift Tyrant': ('am_onyx', 'en-us', 0.78, 0.65, TEMPLE, 1.7),
  'The Patch Daemon': ('af_sky', 'en-us', 1.12, 1.12, ROBOT, 0.8),
  'Ophan, the Firewall': ('af_heart', 'en-us', 0.9, 1.02, SHIMMER + ',' + TEMPLE, 1.3),
  'Chen Hao': ('am_adam', 'en-us', 1.0, 1, '', 1.0),
  'Crowd': ('am_eric', 'en-us', 1.1, 1, 'chorus=0.5:0.9:50|60|40:0.4|0.32|0.3:0.25|0.4|0.3:2|2.3|1.3,' + PA, 0.8),
  'War God Recruiter': ('am_fenrir', 'en-us', 0.95, 0.9, '', 1.0),
  'Military Recruiter': ('am_eric', 'en-us', 1.02, 0.97, '', 0.9),
  'Longdu Recruiter': ('af_sarah', 'en-us', 1.05, 1, '', 0.9),
  'All recruiters': ('am_eric', 'en-us', 1.08, 1, 'chorus=0.5:0.9:50|60:0.4|0.32:0.25|0.4:2|2.3', 0.8),
}
DEFAULT = ('af_heart', 'en-us', 1.0, 1, '', 1.0)

# Hand-timed lines from the pilot (spoken text -> phrases with pace and pause after, ms).
HAND = {
  'An F-rank Gunslinger. Ten years we fed you, Jin. This family is not a charity.': [('An F-rank Gunslinger.', 0.8, 700), ('Ten years we fed you, Jin.', 0.82, 550), ('This family', 0.8, 350), ('is not a charity.', 0.76, 0)],
  'Our Celeste awakened S-rank. You awakened... trash. Here is 2,000. Be gone before sunrise.': [('Our Celeste awakened S-rank.', 0.95, 450), ('You awakened', 0.9, 650), ('trash.', 0.78, 700), ('Here is two thousand.', 0.95, 300), ('Be gone before sunrise.', 0.9, 0)],
  'My parents died saving his life. I get a coupon for the door. Fair trade.': [('My parents died saving his life.', 0.88, 500), ('I get a coupon for the door.', 0.9, 750), ('Fair trade.', 0.82, 0)],
  'DING! Emotional rock bottom detected. Cheat System online. Say "draw" to spin the wheel.': [('Ding!', 1.0, 300), ('Emotional rock bottom detected!', 1.1, 220), ('Cheat System online!', 1.1, 400), ('Say "draw" to spin the wheel!', 1.05, 0)],
  'Draw?': [('', 1, 700), ('Draw?', 0.85, 0)],
  "Another rookie? Here. A shotgun. Five shells. Don't waste them, they cost more than you.": [('Another rookie?', 1.1, 350), ('Here.', 1.05, 250), ('A shotgun.', 1.08, 200), ('Five shells.', 1.08, 400), ("Don't waste them,", 1.12, 150), ('they cost more than you.', 1.05, 0)],
  'Jin, I saved you a pity spot on my team... you can carry our bags!': [('Jin', 0.9, 400), ('I saved you a pity spot', 0.92, 250), ('on my team', 0.9, 800), ('you can carry our bags!', 1.12, 0)],
  'SEEKER. THREE TRIALS FOR THE INHERITANCE OF THE ANCIENT SPIRIT GUNNER. FAIL, AND DIE.': [('Seeker.', 0.75, 1100), ('Three trials', 0.75, 400), ('for the inheritance of the Ancient Spirit Gunner.', 0.76, 1100), ('Fail', 0.72, 600), ('and die.', 0.7, 0)],
  'Excellent work, Mr. Rowe. Do keep going. We will be right behind you. Respectfully.': [('Excellent work, Mr. Rowe.', 0.92, 450), ('Do keep going.', 0.92, 500), ('We will be right behind you.', 0.86, 1000), ('Respectfully.', 0.8, 0)],
  'Closing ticket number one: "INFINITE AMMO". Resolution: WON\'T FIX.': [('', 1, 300), ('Closing ticket number one.', 0.86, 400), ('Infinite Ammo.', 0.84, 700), ('Resolution.', 0.84, 750), ("Won't fix.", 0.76, 0)],
}

KEEP_CAPS = {'OK', 'QA', 'HP', 'AI', 'XP', 'VR', 'CEO', 'ID', 'HQ'}
def speakable(s):
    # Kokoro may spell out words in capitals: shout in words, not letters (names keep their capital).
    s = re.sub(r"\b[A-Z][A-Z'\-]+\b(?![a-z\-])", lambda m: m.group(0) if m.group(0) in KEEP_CAPS else m.group(0).capitalize() if m.group(0).capitalize() in NAMES else m.group(0).lower(), s)
    s = s.replace('#', ' number ').replace('&', ' and ')
    # A stutter "Y-you" is read as the letter Y: say the word twice instead, "You, you".
    s = re.sub(r"\b([A-Za-z])-(\1[a-z']*)", lambda m: m.group(1).upper() + m.group(2)[1:] + ', ' + m.group(2).lower() if m.group(1).isupper() else m.group(2) + ', ' + m.group(2), s, flags=re.I)
    return s[:1].upper() + s[1:]

NAMES = {'Rowe', 'Ankhet', 'Grukk', 'Jin', 'Ghost', 'Hand', 'Infinite', 'Ammo', 'System', 'Administrator', 'Ancient', 'Spirit', 'Gunner', 'Bone', 'Guardian', 'Lord', 'Trial', 'Starter', 'Pistol', 'Commander', 'Soul', 'Slaughter', 'Instinctive', 'Shot', 'Bloodthirst', 'Frenzy'}
ABBR = re.compile(r'\b(Mr|Mrs|Ms|Dr|St|vs)\.')

def opens_with_ellipsis(raw, thought):
    """The spoken text drops a leading '...'; the recording keeps it as a beat of silence."""
    t = re.sub(r'\*[^*]*\*', ' ', raw).strip()
    t = t[1:].lstrip() if thought and t.startswith('(') else re.sub(r'^\([^)]*\)\s*', '', t)
    return t.startswith('..') or t.startswith('\u2026')

def phrases(text, scale, thought, lead=0):
    """Split at sentence ends, ellipses and dashes. Returns [(phrase, pace factor, pause after ms)]."""
    out = []
    t = ABBR.sub(lambda m: m.group(1) + '\u2024', text.strip())  # keep "Mr." inside its phrase
    # tokens: phrase + its closing punctuation
    parts = re.findall(r'.+?(?:\.\.\.|[.!?]+["\')]*(?=\s|$)|\s[-–—]\s|$)', t)
    parts = [p for p in (x.strip() for x in parts) if p]
    for i, p in enumerate(parts):
        last = i == len(parts) - 1
        if p.endswith('...'): gap = 650; p = p[:-3].rstrip() + ','
        elif re.search(r'\s[-–—]$', ' ' + p): gap = 300; p = p[:-1].rstrip()
        elif p.rstrip('"\')').endswith('?'): gap = 420
        elif p.rstrip('"\')').endswith('!'): gap = 330
        else: gap = 380
        p = p.replace('\u2024', '.')
        if not re.search(r'[A-Za-z0-9]', p):  # a bare "..." or dash: it is only a pause
            if out: out[-1][2] += gap
            continue
        out.append([p, 1.0, 0 if last else gap])
    # A short punchline after a longer setup gets a held beat before it.
    if len(out) >= 2 and len(out[-1][0].split()) <= 3 and len(' '.join(x[0] for x in out[:-1]).split()) >= 5:
        out[-2][2] += 250; out[-1][1] = 0.92
    for x in out: x[2] = int(x[2] * scale * (1.15 if thought else 1))
    if lead: out.insert(0, ['', 1, lead])
    return out

TARGET_LUFS = -17
def loudness(path):
    """Integrated loudness (LUFS). Very short lines are padded with copies of themselves so the meter can gate them."""
    a, sr = sf.read(path, dtype='float32')
    if a.ndim > 1: a = a.mean(axis=1)
    while len(a) < 3 * sr: a = np.concatenate([a, a])
    tmp = path + '.meter.wav'
    sf.write(tmp, a, sr)
    err = subprocess.run(['ffmpeg', '-hide_banner', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(tmp)
    m = re.findall(r'I:\s+(-?[\d.]+) LUFS', err)
    return float(m[-1]) if m else TARGET_LUFS

def trim(a, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx): return a
    pad = int(0.03 * SR)
    return a[max(0, idx[0] - pad): idx[-1] + pad]

def render(l):
    who = l['base']
    voice, lang, speed, pf, fx, scale = CAST.get(who, DEFAULT)
    radio = '(radio)' in l['who']
    thought = l['thought']
    radio = radio or 'on the radio' in l['text']
    said = l['spoken']
    # Asides in someone else's line stay on screen only: stage directions "(burns ten years of lifespan)" and a
    # narrator's closing remark "AGAIN. (The monument is patient. It has had 3,000 years of practice.)".
    if who != 'Jin' and not thought:
        said = re.sub(r'\s*\([a-z][^)]*\)', '', said)
        said = re.sub(r'\s*\([^)]*[.!?][^)]*\)\s*$', '', said).strip() or l['spoken']
    lead = 500 if opens_with_ellipsis(l['text'], thought) else 0
    plan = HAND.get(l['spoken']) or [(p, r, g) for p, r, g in phrases(said, scale, thought, lead)]
    shout = sum(c.isupper() for c in l['spoken']) > 0.6 * sum(c.isalpha() for c in l['spoken'])
    chunks = []
    for text, pace, gap in plan:
        if text:
            s = speed * pace * (0.92 if thought else 1) * (1.04 if shout else 1)
            a, sr = k.create(speakable(text), voice=voice, speed=max(0.5, min(1.6, s)), lang=lang)
            chunks.append(trim(a))
        chunks.append(np.zeros(int(gap / 1000 * SR), dtype=np.float32))
    raw = f"/tmp/vo-{l['key']}.wav"
    sf.write(raw, np.concatenate(chunks), SR)
    chain = [c for c in [pitch(pf) if pf != 1 else '', fx, RADIO if radio else '', 'lowpass=f=6500,volume=0.85' if thought else ''] if c]
    # Two passes: measure the loudness after the effects, then one fixed gain to -17 LUFS and a peak limiter.
    # (Single-pass loudnorm left short lines several dB quieter than long ones.)
    fx_wav = f"/tmp/vo-{l['key']}-fx.wav"
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', ','.join(chain + [f'aresample={SR}']) if chain else f'aresample={SR}', fx_wav], check=True)
    gain = max(-20, min(24, TARGET_LUFS - loudness(fx_wav)))
    tmp = f"/tmp/vo-{l['key']}.m4a"
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', fx_wav, '-af', f'volume={gain:.2f}dB,alimiter=limit=0.79:attack=2:release=40:level=false,apad=pad_dur=0.25', '-ac', '1', '-c:a', 'aac', '-b:a', '56k', '-map_metadata', '-1', '-fflags', '+bitexact', tmp], check=True)
    os.remove(raw); os.remove(fx_wav)
    d = float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', tmp], capture_output=True, text=True).stdout)
    # The file name carries a hash of its bytes, so a re-recorded line never comes from an old cache.
    name = f"{l['key']}.{hashlib.md5(open(tmp, 'rb').read()).hexdigest()[:6]}.m4a"
    old = man['clips'].get(l['key'])
    if old and old['f'] != name and os.path.exists(os.path.join(OUT, old['f'])): os.remove(os.path.join(OUT, old['f']))
    shutil.move(tmp, os.path.join(OUT, name))
    return {'f': name, 'd': round(d, 2)}

os.makedirs(OUT, exist_ok=True)
manifest_path = os.path.join(OUT, 'manifest.json')
man = json.load(open(manifest_path)) if os.path.exists(manifest_path) else {'v': 1, 'clips': {}}
def save(): json.dump({'v': 1, 'clips': dict(sorted(man['clips'].items()))}, open(manifest_path, 'w'), separators=(',', ':'))
# Every hand-timed line must still be in the script (a renamed line would silently lose its timing).
gone = [h for h in HAND if h not in {l['spoken'] for l in lines}]
assert not gone, f'HAND lines not in the script: {gone}'
only = set(sys.argv[sys.argv.index('--only') + 1].split(',')) if '--only' in sys.argv else None
force = '--force' in sys.argv
keys = {l['key'] for l in lines}
for i, l in enumerate(lines):
    if only and l['key'] not in only: continue
    if not force and not only and l['key'] in man['clips'] and os.path.exists(os.path.join(OUT, man['clips'][l['key']]['f'])): continue
    man['clips'][l['key']] = render(l)
    save()  # after every line, so a stopped run never leaves files the manifest does not name
    if i % 20 == 0: print(f"{i}/{len(lines)} {l['base']}: {l['spoken'][:60]}", flush=True)
# Drop recordings of lines that no longer exist.
for key in [x for x in man['clips'] if x not in keys]:
    try: os.remove(os.path.join(OUT, man['clips'][key]['f']))
    except FileNotFoundError: pass
    del man['clips'][key]
save()
print(len(man['clips']), 'clips,', round(sum(c['d'] for c in man['clips'].values())), 's total')
