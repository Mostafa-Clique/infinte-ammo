# Free pilot: Kokoro-82M (Apache-2.0) voices per character, then the in-game effect chain via ffmpeg.
import json, subprocess, sys, soundfile as sf
from kokoro_onnx import Kokoro
OUT = sys.argv[1]
lines = json.load(open('/home/claude/ia/tools/vo/pilot.json'))
k = Kokoro('/home/claude/kokoro/kokoro-v1.0.onnx', '/home/claude/kokoro/voices-v1.0.bin')
# voice, speed, lang, effect (ffmpeg -af chain), spoken text (pauses written as punctuation)
CAST = {
  'Uncle Harlow': ('bm_george', 0.82, 'en-gb', 'asetrate=24000*0.92,aresample=24000,aecho=0.8:0.5:40|75:0.22|0.12'),
  'Aunt Vera': ('bf_emma', 0.95, 'en-gb', 'aecho=0.8:0.5:40|75:0.2|0.1'),
  'Jin': ('am_michael', 0.98, 'en-us', 'volume=1.1'),
  'Jin (thought)': ('am_michael', 0.9, 'en-us', 'lowpass=f=6500,volume=0.85'),
  'SYSTEM': ('am_fenrir', 1.08, 'en-us', 'chorus=0.6:0.9:20|35:0.5|0.4:0.25|0.4:2|2.3,aecho=0.8:0.6:12:0.35,volume=1.3'),
  'Foreman Skeeve': ('am_puck', 1.12, 'en-us', 'aecho=0.8:0.6:70|140:0.3|0.18'),
  'Celeste': ('af_bella', 1.04, 'en-us', 'highpass=f=150,aecho=0.8:0.5:90|180:0.25|0.12'),
  'Monument': ('am_onyx', 0.8, 'en-us', 'asetrate=24000*0.78,aresample=24000,aecho=0.8:0.75:140|290|430:0.45|0.3|0.2,volume=1.4'),
  'Director Malvane': ('bm_lewis', 0.9, 'en-gb', 'highpass=f=380,lowpass=f=3000,acompressor=threshold=0.1:ratio=6,volume=1.6'),
  'The Administrator': ('bm_daniel', 0.86, 'en-gb', 'chorus=0.7:0.9:30:0.3:0.2:1.5'),
}
SPOKEN = {
  'harlow-charity': 'An F-rank Gunslinger... Ten years we fed you, Jin. This family... is not a charity.',
  'vera-trash': 'Our Celeste awakened S-rank. You awakened... trash. Here is two thousand. Be gone before sunrise.',
  'jin-coupon': 'My parents died saving his life. I get a coupon for the door... Fair trade.',
  'system-ding': 'Ding! Emotional rock bottom detected! Cheat System online! Say "draw" to spin the wheel!',
  'jin-draw': '...Draw?',
  'skeeve-shells': 'Another rookie? Here. A shotgun. Five shells. Don\'t waste them, they cost more than you.',
  'celeste-pity': 'Jin... I saved you a pity spot on my team... you can carry our bags!',
  'monument-seeker': 'Seeker... Three trials, for the inheritance of the Ancient Spirit Gunner... Fail... and die.',
  'malvane-respect': 'Excellent work, Mr. Rowe. Do keep going. We will be right behind you... Respectfully.',
  'admin-wontfix': '...Closing ticket number one. Infinite Ammo. Resolution... won\'t fix.',
}
man = {'made': __import__('datetime').datetime.now(__import__('datetime').UTC).isoformat(), 'lines': [{k2: l[k2] for k2 in ('id', 'who', 'text', 'direction')} for l in lines], 'clips': []}
for l in lines:
    key = 'Jin (thought)' if l.get('thought') else l['who']
    voice, speed, lang, fx = CAST[key]
    samples, sr = k.create(SPOKEN[l['id']], voice=voice, speed=speed, lang=lang)
    raw = f"{OUT}/kk-{l['id']}-raw.wav"; sf.write(raw, samples, sr)
    for take, (label, chain) in enumerate([('plain', 'anull'), ('with game effects', fx)], 1):
        pre = []
        if l['who'] == 'SYSTEM' and take == 2:
            # the DING the game plays before SYSTEM speaks
            pre = ['-f', 'lavfi', '-i', 'sine=f=988:d=0.25,afade=t=out:st=0.05:d=0.2', '-f', 'lavfi', '-i', 'sine=f=1318:d=0.5,afade=t=out:st=0.1:d=0.4']
        name = f"kk-{l['id']}-{take}.m4a"
        if pre:
            cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, *pre, '-filter_complex', f"[0:a]{chain}[v];[1:a][2:a]concat=n=2:v=0:a=1,aresample={sr},volume=0.5[d];[d][v]concat=n=2:v=0:a=1,loudnorm=I=-18:TP=-2:LRA=11,aresample=24000,apad=pad_dur=0.6[o]", '-map', '[o]', '-ac', '1', '-c:a', 'aac', '-b:a', '64k', f"{OUT}/{name}"]
        else:
            cmd = ['ffmpeg', '-y', '-loglevel', 'error', '-i', raw, '-af', f"{chain},loudnorm=I=-18:TP=-2:LRA=11,aresample=24000,apad=pad_dur=0.6", '-ac', '1', '-c:a', 'aac', '-b:a', '64k', f"{OUT}/{name}"]
        subprocess.run(cmd, check=True)
        man['clips'].append({'line': l['id'], 'engine': f'Kokoro (free) {voice}', 'take': take, 'label': label, 'file': name})
    subprocess.run(['rm', '-f', raw])
    print('ok', l['id'], voice)
json.dump(man, open(f'{OUT}/manifest.json', 'w'), indent=1)
