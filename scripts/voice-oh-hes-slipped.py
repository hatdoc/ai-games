"""Records the commentary for Oh, He's Slipped with Kokoro (Apache 2.0, runs locally, free).
   ~/Projects/claude-addons/kokoro/.venv/bin/python scripts/voice-oh-hes-slipped.py
One mp3 per line, named by a hash of speaker+text, so only new or changed lines are recorded and old ones are removed."""
import json, os, re, subprocess, sys, lameenc, numpy as np
from kokoro_onnx import Kokoro
here = os.path.dirname(os.path.abspath(__file__)); game = f'{here}/../games/oh-hes-slipped'; out = f'{game}/voice'; os.makedirs(out, exist_ok=True)
model = os.path.expanduser('~/Projects/claude-addons/kokoro')
js = "globalThis.OHS={};require(process.argv[1]);require(process.argv[2]);console.log(JSON.stringify(OHS.script()))"
lines = json.loads(subprocess.check_output(['node', '-e', js, f'{game}/lines.js', f'{game}/cast.js']))
VOICE = {'P': ('am_fenrir', 0.96, 'en-us'), 'M': ('bf_emma', 1.0, 'en-gb'), 'C': ('bm_george', 0.82, 'en-gb')}
part, parts = (int(a) for a in sys.argv[1:3]) if len(sys.argv) > 2 else (0, 1)
todo = [l for l in lines if not os.path.exists(f"{out}/{l['id']}.mp3")][part::parts]
if todo:
    import onnxruntime as rt
    o = rt.SessionOptions(); o.intra_op_num_threads = max(2, os.cpu_count() // 2); o.inter_op_num_threads = 1  # leave the computer usable
    k = Kokoro.from_session(rt.InferenceSession(f'{model}/kokoro-v1.0.onnx', o, providers=['CPUExecutionProvider']), f'{model}/voices-v1.0.bin')
for l in todo:
    v, sp, lang = VOICE[l['who']]; shout = l['key'] in ('shout', 'win') and l['who'] == 'P'
    a, sr = k.create(l['text'], voice=v, speed=sp * (1.1 if shout else 1), lang=lang)
    loud = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, loud[0] - 480):loud[-1] + 1900]
    a = a / max(np.sqrt(np.mean(a[np.abs(a) > 0.02] ** 2)), 1e-4) * 0.16; a = np.tanh(a * 1.1) / 1.1
    e = lameenc.Encoder(); e.set_bit_rate(40); e.set_in_sample_rate(sr); e.set_channels(1); e.set_quality(2); e.silence()
    open(f"{out}/{l['id']}.mp3", 'wb').write(bytes(e.encode((a * 32767).astype(np.int16).tobytes()) + e.flush()))
if parts == 1:
    keep = {l['id'] + '.mp3' for l in lines}
    for f in os.listdir(out):
        if f not in keep: os.remove(f'{out}/{f}')
print(len(todo), 'recorded,', len(lines), 'lines in total')
