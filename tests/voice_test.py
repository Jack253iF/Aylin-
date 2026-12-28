"""Exercise voice.py over real stdin/stdout using deterministic fake audio devices."""
import json
import os
from pathlib import Path
import queue
import subprocess
import sys
import tempfile
import threading
import unittest

WORKER = Path(__file__).resolve().parents[1] / 'companion' / 'voice.py'


class PlaybackTest(unittest.TestCase):
    def test_recognition_during_playback_and_cancellation(self):
        with tempfile.TemporaryDirectory() as folder:
            root = Path(folder)
            (root / 'winsound.py').write_text("""
import threading
import sys
stop = threading.Event()
SND_MEMORY = 4
def PlaySound(data, flags):
    if data is None:
        stop.set()
    else:
        print('PLAYING', file=sys.stderr, flush=True)
        if not stop.wait(6):
            raise RuntimeError('Playback was not interrupted')
""")
            (root / 'piper.py').write_text("""
class PiperVoice:
    @classmethod
    def load(cls, path): return cls()
    def synthesize_wav(self, text, wav, syn_config):
        wav.setparams((1,2,16000,0,'NONE','NONE'))
        wav.writeframes(bytes(320))
def SynthesisConfig(**kwargs): return kwargs
""")
            (root / 'numpy.py').write_text("""
int16 = float32 = None
class Samples:
    def astype(self, dtype): return self
    def __truediv__(self, scale): return self
def frombuffer(buf, dtype): return Samples()
""")
            (root / 'faster_whisper.py').write_text("""
from types import SimpleNamespace
class WhisperModel:
    def __init__(self,*args,**kwargs): pass
    def transcribe(self,*args,**kwargs):
        return [SimpleNamespace(text='Aylin, silencio',no_speech_prob=0)], None
""")
            env = dict(os.environ, PYTHONPATH=folder)
            with subprocess.Popen([sys.executable, '-u', str(WORKER)], env=env,
                                  stdin=subprocess.PIPE, stdout=subprocess.PIPE,
                                  stderr=subprocess.STDOUT, text=True) as child:
                lines = queue.Queue()
                def listen():
                    for line in child.stdout:
                        lines.put(line.strip())
                reader = threading.Thread(target=listen, daemon=True)
                reader.start()
                def send(**data):
                    child.stdin.write(json.dumps(data) + '\n')
                    child.stdin.flush()
                try:
                    send(id=0,op='warm',qwen=False)
                    self.assertEqual(json.loads(lines.get(timeout=4)),{'id':0,'result':'Whisper listo.'})
                    send(id=1,op='say',text='Hola',speed=100,speaker=0)
                    self.assertEqual(lines.get(timeout=4),'PLAYING')
                    send(id=2,op='hear',audio='AAAA')
                    self.assertEqual(json.loads(lines.get(timeout=3)),{'id':2,'result':'Aylin, silencio'})
                    send(op='interrupt')
                    self.assertEqual(json.loads(lines.get(timeout=3)),{'id':1,'result':'Interrumpido'})
                finally:
                    child.stdin.close()
                    try:
                        child.wait(timeout=3)
                    except subprocess.TimeoutExpired:
                        child.kill()
                    reader.join(timeout=2)


if __name__ == '__main__':
    unittest.main()
