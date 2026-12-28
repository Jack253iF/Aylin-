"""One resident CPU voice, lazy recognition. Only JSON messages on standard I/O."""
import threading, queue, winsound
import sys, os, json, base64, io, wave
from pathlib import Path
os.environ.update(HF_HUB_OFFLINE='1', OMP_NUM_THREADS='2', OPENBLAS_NUM_THREADS='1')
import numpy as np
from piper import PiperVoice, SynthesisConfig
root = Path(__file__).resolve().parent
voice = recognizer = natural = None

qworker = idle_timer = generating = None
gpu_lock = threading.Lock()


def release_gpu():
    global qworker
    with gpu_lock:
        if threading.current_thread() is idle_timer and qworker:
            qworker.kill()
            qworker = None


def cloned(text, turn=None):
    global qworker, idle_timer, generating
    import subprocess
    exe = root / 'qwen-env' / 'Scripts' / 'python.exe'
    if not exe.exists():
        raise RuntimeError('Falta instalar -ConVozQwen.')
    with gpu_lock:
        if idle_timer:
            idle_timer.cancel()
        if not qworker or qworker.poll() is not None:
            qworker = subprocess.Popen([str(exe), '-u', str(root/'qwen_worker.py')],
                stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                creationflags=subprocess.CREATE_NO_WINDOW)
        watchdog = threading.Timer(48, qworker.kill)
        watchdog.start()
        try:
            if turn is not None:
                generating = qworker
                if turn != epoch:
                    raise RuntimeError('Interrumpido')
            qworker.stdin.write((json.dumps(text)+'\n').encode())
            qworker.stdin.flush()
            raw = qworker.stdout.readline()
            if not raw:
                raise RuntimeError('Qwen se cerró o tardó demasiado. Revisa CUDA y la memoria disponible.')
            packet = json.loads(raw)
            if 'error' in packet:
                raise RuntimeError(packet['error'])
            return base64.b64decode(packet['wav'], validate=True)
        except Exception:
            qworker.kill()
            raise
        finally:
            generating = None
            watchdog.cancel()
            idle_timer = threading.Timer(180, release_gpu)
            idle_timer.daemon = True
            idle_timer.start()


def process(q):
    global voice, recognizer, natural
    if q['op'] in ('hear','warm'):
        if recognizer is None:
            from faster_whisper import WhisperModel
            recognizer = WhisperModel(str(root/'asr'), device='cpu', compute_type='int8', cpu_threads=3, local_files_only=True)
        if q['op'] == 'warm':
            if q.get('qwen'):
                try:
                    cloned(None)
                    return 'Whisper y Qwen-TTS preparados.'
                except Exception as exc:
                    return 'Whisper listo. Revisa Qwen-TTS: '+str(exc)[:140]
            return 'Whisper listo.'
        pcm = np.frombuffer(base64.b64decode(q['audio']), dtype='<i2').astype(np.float32)/32768
        segments, _ = recognizer.transcribe(pcm, language='es', beam_size=1, condition_on_previous_text=False)
        return ' '.join(s.text.strip() for s in segments if s.no_speech_prob < .65)
    buf = io.BytesIO()
    speed=max(75,min(135,q['speed']))/100
    if q.get('qwen') and q['op']=='say':
        buf.write(cloned(q['text'], q['epoch']))
    elif q.get('natural'):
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
        playback.put((q, buf.getvalue()))
        return None
    buf.seek(0)
    with wave.open(buf,'rb') as wav:
        data=np.frombuffer(wav.readframes(wav.getnframes()),dtype='<i2')
        pcm=np.interp(np.arange(0,len(data),wav.getframerate()/48000),np.arange(len(data)),data).astype('<i2')
        return base64.b64encode(np.repeat(pcm,2)).decode()

# Keep a single inference worker. Playback must not block the next ASR request.
jobs = queue.Queue()
playback = queue.Queue()
output_lock = threading.Lock()
epoch = 0

def reply(q, result=None, error=None):
    packet = dict(id=q['id'], result=result) if error is None else dict(id=q['id'], error=str(error)[:180])
    with output_lock:
        print(json.dumps(packet), flush=True)

def play():
    while (job := playback.get()) is not None:
        q, wave_bytes = job
        try:
            if q['epoch'] == epoch:
                winsound.PlaySound(wave_bytes, winsound.SND_MEMORY)
            reply(q, 'Listo' if q['epoch'] == epoch else 'Interrumpido')
        except Exception as exc:
            reply(q, error=exc)


def receive():
    global epoch
    for line in sys.stdin:
        q = json.loads(line)
        if q['op'] == 'interrupt':
            epoch += 1
            active = generating
            if active is not None:
                try:
                    active.kill()
                except OSError:
                    pass
            try:
                winsound.PlaySound(None, 0)
            except RuntimeError:
                pass
        else:
            jobs.put(dict(q, epoch=epoch))
    jobs.put(None)

speaker = threading.Thread(target=play, daemon=True)
speaker.start()
threading.Thread(target=receive, daemon=True).start()
while (q := jobs.get()) is not None:
    try:
        cancelled = q['op'] == 'say' and q['epoch'] != epoch
        result = 'Interrumpido' if cancelled else process(q)
        if result is not None:
            reply(q, result)
    except Exception as exc:
        reply(q, error=exc)
playback.put(None)
speaker.join()
