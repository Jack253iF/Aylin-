"""Offline subprocess. Keep the model and the conditioning prompt between phrases."""
import base64
import io
import json
import os
import sys
from pathlib import Path

wire = sys.stdout
sys.stdout = sys.stderr
os.environ.update(HF_HUB_OFFLINE='1', TRANSFORMERS_OFFLINE='1', HF_HUB_DISABLE_TELEMETRY='1')
root = Path(__file__).resolve().parent
model = prompt = stamp = None


def speak(text):
    global model, prompt, stamp
    import torch
    import soundfile as sf
    from qwen_tts import Qwen3TTSModel
    ref = root / 'mi-voz.wav'
    script = ref.with_suffix('.txt')
    version = (ref.stat().st_mtime_ns, script.stat().st_mtime_ns if script.exists() else None)
    info = sf.info(str(ref))
    if info.format != 'WAV' or not 3 <= info.duration <= 15:
        raise ValueError('Usa una muestra WAV de 3 a 15 segundos.')
    if model is None:
        if not torch.cuda.is_available() or torch.cuda.mem_get_info()[0] < 3 * 1024**3:
            raise RuntimeError('Qwen necesita CUDA y al menos 3 GiB de VRAM libre para intentar arrancar.')
        model = Qwen3TTSModel.from_pretrained(str(root / 'qwen-base'), device_map='cuda:0',
                                             dtype=torch.bfloat16, attn_implementation='sdpa')
    if stamp != version:
        transcript = script.read_text(encoding='utf-8-sig').strip() if version[1] else ''
        prompt = model.create_voice_clone_prompt(ref_audio=str(ref), ref_text=transcript or None,
                                                 x_vector_only_mode=not transcript)
        stamp = version
    if text is None:
        return ''
    with torch.inference_mode():
        waves, rate = model.generate_voice_clone(text=text, language='Spanish', voice_clone_prompt=prompt)
    data = io.BytesIO()
    sf.write(data, waves[0], rate, format='WAV', subtype='PCM_16')
    return base64.b64encode(data.getvalue()).decode('ascii')


for line in sys.stdin:
    try:
        response = {'wav': speak(json.loads(line))}
    except Exception as exc:
        response = {'error': str(exc)[:150]}
    print(json.dumps(response), file=wire, flush=True)
