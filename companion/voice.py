"""One resident CPU voice, lazy recognition. Only JSON messages on standard I/O."""
import threading, queue, winsound
import sys, os, json, base64, io, wave
from pathlib import Path
os.environ.update(HF_HUB_OFFLINE='1', OMP_NUM_THREADS='2', OPENBLAS_NUM_THREADS='1')
import numpy as np
from piper import PiperVoice, SynthesisConfig
root = Path(__file__).resolve().parent
voice = recognizer = natural = None

def process(q):
    global voice, recognizer, natural
    if q['op'] == 'hear':
        if recognizer is None:
            from faster_whisper import WhisperModel
            recognizer = WhisperModel(str(root/'asr'), device='cpu', compute_type='int8', cpu_threads=3, local_files_only=True)
        pcm = np.frombuffer(base64.b64decode(q['audio']), dtype='<i2').astype(np.float32)/32768
        segments, _ = recognizer.transcribe(pcm, language='es', beam_size=1, condition_on_previous_text=False)
        return ' '.join(s.text.strip() for s in segments if s.no_speech_prob < .65)
    buf = io.BytesIO()
    speed=max(75,min(135,q['speed']))/100
    if q.get('natural'):
        if natural is None:
            from kokoro_onnx import Kokoro
            natural=Kokoro(str(root/'kokoro-v1.0.onnx'),str(root/'voices-v1.0.bin'))
        samples, rate=natural.create(q['text'],voice='ef_dora',speed=speed,lang='es')
        with wave.open(buf,'wb') as wav:
            wav.setparams((1,2,rate,0,'NONE','NONE'))
            wav.writeframes((np.clip(samples,-1,1)*32767).astype('<i2').tobytes())
    else:
        if voice is None:
            voice = PiperVoice.load(str(root/'es_ES-sharvard-medium.onnx'))
        cfg = SynthesisConfig(length_scale=1/speed,speaker_id=int(q['speaker']))
        with wave.open(buf, 'wb') as wav:
            voice.synthesize_wav(q['text'], wav, syn_config=cfg)
    if q['op'] == 'say':
        if q['epoch'] != epoch:
            return 'Interrumpido'
        winsound.PlaySound(buf.getvalue(), winsound.SND_MEMORY)
        return 'Listo'
    buf.seek(0)
    with wave.open(buf,'rb') as wav:
        data=np.frombuffer(wav.readframes(wav.getnframes()),dtype='<i2')
        pcm=np.interp(np.arange(0,len(data),wav.getframerate()/48000),np.arange(len(data)),data).astype('<i2')
        return base64.b64encode(np.repeat(pcm,2)).decode()

jobs = queue.Queue()
epoch = 0

def receive():
    global epoch
    for line in sys.stdin:
        q = json.loads(line)
        if q['op'] == 'interrupt':
            epoch += 1
            try:
                winsound.PlaySound(None, 0)
            except RuntimeError:
                pass
        else:
            jobs.put(dict(q, epoch=epoch))
    jobs.put(None)

threading.Thread(target=receive, daemon=True).start()
while (q := jobs.get()) is not None:
    try:
        cancelled = q['op'] == 'say' and q['epoch'] != epoch
        result = 'Interrumpido' if cancelled else process(q)
        print(json.dumps(dict(id=q['id'],result=result)),flush=True)
    except Exception as exc:
        print(json.dumps(dict(id=q.get('id'),error=str(exc)[:180])),flush=True)
