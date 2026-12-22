from pathlib import Path
from huggingface_hub import hf_hub_download, snapshot_download
import shutil
root=Path(__file__).resolve().parent
for suffix in ['.onnx','.onnx.json']:
    name='es_ES-sharvard-medium'+suffix
    source=hf_hub_download('rhasspy/piper-voices','es/es_ES/sharvard/medium/'+name)
    shutil.copyfile(source,root/name)
snapshot_download('Systran/faster-whisper-base',local_dir=root/'asr',allow_patterns=['model.bin','config.json','tokenizer.json','vocabulary.*','preprocessor_config.json'])
from urllib.request import urlopen
try:
    for name in ['kokoro-v1.0.onnx','voices-v1.0.bin']:
        target=root/name
        if target.exists(): continue
        temp=root/(name+'.part')
        with urlopen('https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.1/'+name, timeout=100) as source, temp.open('wb') as out:
            shutil.copyfileobj(source,out)
        if temp.stat().st_size < 1000000: raise ValueError('Descarga incompleta')
        temp.replace(target)
except Exception as exc:
    print('Kokoro no disponible. Piper permanece disponible.',exc)
