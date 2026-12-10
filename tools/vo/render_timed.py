# Kokoro pilot v2: each line is split into phrases, each phrase rendered at its own pace, then joined with
# hand-set silences (ms). Edge silence of each phrase is trimmed first so the pauses are exactly as written.
import json, subprocess, sys, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
OUT = sys.argv[1]
k = Kokoro('/home/claude/kokoro/kokoro-v1.0.onnx', '/home/claude/kokoro/voices-v1.0.bin')
lines = json.load(open('/home/claude/ia/tools/vo/pilot.json'))
CAST = {
  'Uncle Harlow': ('bm_george', 'en-gb', 'asetrate=24000*0.92,aresample=24000,aecho=0.8:0.5:40|75:0.22|0.12'),
  'Aunt Vera': ('bf_emma', 'en-gb', 'aecho=0.8:0.5:40|75:0.2|0.1'),
  'Jin': ('am_michael', 'en-us', 'volume=1.1'),
  'Jin (thought)': ('am_michael', 'en-us', 'lowpass=f=6500,volume=0.85'),
  'SYSTEM': ('am_fenrir', 'en-us', 'chorus=0.6:0.9:20|35:0.5|0.4:0.25|0.4:2|2.3,aecho=0.8:0.6:12:0.35,volume=1.3'),
  'Foreman Skeeve': ('am_puck', 'en-us', 'aecho=0.8:0.6:70|140:0.3|0.18'),
  'Celeste': ('af_bella', 'en-us', 'highpass=f=150,aecho=0.8:0.5:90|180:0.25|0.12'),
  'Monument': ('am_onyx', 'en-us', 'asetrate=24000*0.78,aresample=24000,aecho=0.8:0.75:140|290|430:0.45|0.3|0.2,volume=1.4'),
  'Director Malvane': ('bm_lewis', 'en-gb', 'highpass=f=380,lowpass=f=3000,acompressor=threshold=0.1:ratio=6,volume=1.6'),
  'The Administrator': ('bm_daniel', 'en-gb', 'chorus=0.7:0.9:30:0.3:0.2:1.5'),
}
# (phrase, speed, pause after in ms). Pauses follow the acting direction: the beat before a punchline,
# a breath between sentences, a held silence before the cruel word.
TIMED = {
  'harlow-charity': [  # slow contempt; exhale first; let "F-rank Gunslinger" hang; a beat before "not a charity"
    ('An F-rank Gunslinger.', 0.8, 700), ('Ten years we fed you, Jin.', 0.82, 550), ('This family', 0.8, 350), ('is not a charity.', 0.76, 0)],
  'vera-trash': [  # proud, then the cold drop: a held beat before "trash", then brisk dismissal
    ('Our Celeste awakened S-rank.', 0.95, 450), ('You awakened', 0.9, 650), ('trash.', 0.78, 700), ('Here is two thousand.', 0.95, 300), ('Be gone before sunrise.', 0.9, 0)],
  'jin-coupon': [  # inner thought: flat, slower; the joke lands after a dry pause
    ('My parents died saving his life.', 0.88, 500), ('I get a coupon for the door.', 0.9, 750), ('Fair trade.', 0.82, 0)],
  'system-ding': [  # fast, excited, tight gaps; a showman's beat before the instruction
    ('Ding!', 1.0, 300), ('Emotional rock bottom detected!', 1.1, 220), ('Cheat System online!', 1.1, 400), ('Say "draw" to spin the wheel!', 1.05, 0)],
  'jin-draw': [  # bewildered: a long silence first, then a small question
    ('Draw?', 0.85, 0)],
  'skeeve-shells': [  # bored and quick, choppy little stops as he hands things over; the insult tossed off
    ('Another rookie?', 1.1, 350), ('Here.', 1.05, 250), ('A shotgun.', 1.08, 200), ('Five shells.', 1.08, 400), ("Don't waste them,", 1.12, 150), ('they cost more than you.', 1.05, 0)],
  'celeste-pity': [  # fake tears: hesitant, sniffly gaps; then a sudden bright snap on the punchline
    ('Jin', 0.9, 400), ('I saved you a pity spot', 0.92, 250), ('on my team', 0.9, 800), ('you can carry our bags!', 1.12, 0)],
  'monument-seeker': [  # ancient proclamation: very slow, long silences between statements
    ('Seeker.', 0.75, 1100), ('Three trials', 0.75, 400), ('for the inheritance of the Ancient Spirit Gunner.', 0.76, 1100), ('Fail', 0.72, 600), ('and die.', 0.7, 0)],
  'malvane-respect': [  # polite and measured, then the menace; the longest pause sits before the sign-off
    ('Excellent work, Mr. Rowe.', 0.92, 450), ('Do keep going.', 0.92, 500), ('We will be right behind you.', 0.86, 1000), ('Respectfully.', 0.8, 0)],
  'admin-wontfix': [  # weary: reads the ticket, a tired beat, then the flat stamp
    ('Closing ticket number one.', 0.86, 400), ('Infinite Ammo.', 0.84, 700), ('Resolution.', 0.84, 750), ("Won't fix.", 0.76, 0)],
}
LEAD = {'jin-draw': 700, 'harlow-charity': 350, 'admin-wontfix': 300}  # silence before the first word (a breath, a hesitation)

def trim(a, sr, thr=0.012):
    idx = np.where(np.abs(a) > thr)[0]
    if not len(idx): return a
    pad = int(0.03 * sr)
    return a[max(0, idx[0] - pad): idx[-1] + pad]

man = {'made': '', 'lines': [], 'clips': []}
import datetime; man['made'] = datetime.datetime.now(datetime.UTC).isoformat()
for l in lines:
    key = 'Jin (thought)' if l.get('thought') else l['who']
    voice, lang, fx = CAST[key]
    parts = []; sr = 24000
    parts.append(np.zeros(int(LEAD.get(l['id'], 0) / 1000 * sr), dtype=np.float32))
    for text, speed, gap in TIMED[l['id']]:
        a, sr = k.create(text, voice=voice, speed=speed, lang=lang)
        parts.append(trim(a, sr)); parts.append(np.zeros(int(gap / 1000 * sr), dtype=np.float32))
    raw = f"{OUT}/kt-{l['id']}-raw.wav"; sf.write(raw, np.concatenate(parts), sr)
    timing = ' | '.join(f"{t} [{g} ms]" if g else t for t, _, g in TIMED[l['id']])
    man['lines'].append({'id': l['id'], 'who': l['who'], 'text': l['text'], 'direction': l['direction'] + '. Timing: ' + timing})
    for take, (label, chain) in enumerate([('plain', 'anull'), ('with game effects', fx)], 1):
        name = f"kt-{l['id']}-{take}.mp3"
        if l['who'] == 'SYSTEM' and take == 2:
            cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-f', 'lavfi', '-i', 'sine=f=988:d=0.25,afade=t=out:st=0.05:d=0.2', '-f', 'lavfi', '-i', 'sine=f=1318:d=0.5,afade=t=out:st=0.1:d=0.4',
                   '-filter_complex', f"[0:a]{chain}[v];[1:a][2:a]concat=n=2:v=0:a=1,aresample={sr},volume=0.5[d];[d][v]concat=n=2:v=0:a=1,loudnorm=I=-18:TP=-2:LRA=11,aresample=24000,apad=pad_dur=0.6[o]",
                   '-map', '[o]', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '80k', f"{OUT}/{name}"]
        else:
            cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', f"{chain},loudnorm=I=-18:TP=-2:LRA=11,aresample=24000,apad=pad_dur=0.6", '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '80k', f"{OUT}/{name}"]
        subprocess.run(cmd, check=True)
        man['clips'].append({'line': l['id'], 'engine': f'Kokoro (free) {voice}, timed pauses', 'take': take, 'label': label, 'file': name})
    subprocess.run(['rm', '-f', raw])
    print('ok', l['id'])
json.dump(man, open(f'{OUT}/manifest.json', 'w'), indent=1)
