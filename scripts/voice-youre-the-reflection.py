"""Records the watchman for You're the Reflection with Kokoro (Apache 2.0, runs locally, free).
   ~/Projects/claude-addons/kokoro/.venv/bin/python scripts/voice-youre-the-reflection.py"""
import json, os, subprocess, lameenc, numpy as np, onnxruntime as rt
from kokoro_onnx import Kokoro
game = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../games/youre-the-reflection'); model = os.path.expanduser('~/Projects/claude-addons/kokoro')
lines = json.loads(subprocess.check_output(['node', '-e', 'require(process.argv[1]);console.log(JSON.stringify(YR.LINES))', os.path.abspath(f'{game}/lines.js')]))
o = rt.SessionOptions(); o.intra_op_num_threads = max(2, os.cpu_count() // 2); o.inter_op_num_threads = 1
k = Kokoro.from_session(rt.InferenceSession(f'{model}/kokoro-v1.0.onnx', o, providers=['CPUExecutionProvider']), f'{model}/voices-v1.0.bin')
for key, text in lines.items():
    f = f'{game}/voice/{key}.mp3'
    if os.path.exists(f): continue
    a, sr = k.create(text, voice='bm_lewis', speed=0.92, lang='en-gb')
    loud = np.where(np.abs(a) > 0.01)[0]; a = a[max(0, loud[0] - 480):loud[-1] + 1900]
    a = np.tanh(a / max(np.sqrt(np.mean(a[np.abs(a) > 0.02] ** 2)), 1e-4) * 0.176) / 1.1
    e = lameenc.Encoder(); e.set_bit_rate(40); e.set_in_sample_rate(sr); e.set_channels(1); e.set_quality(2); e.silence()
    open(f, 'wb').write(bytes(e.encode((a * 32767).astype(np.int16).tobytes()) + e.flush()))
print(len(lines), 'lines')
