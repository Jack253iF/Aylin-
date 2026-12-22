from pathlib import Path
from huggingface_hub import hf_hub_download, snapshot_download
import shutil
root=Path(__file__).resolve().parent
for suffix in ['.onnx','.onnx.json']:
    name='es_ES-sharvard-medium'+suffix
    source=hf_hub_download('rhasspy/piper-voices','es/es_ES/sharvard/medium/'+name)
    shutil.copyfile(source,root/name)
snapshot_download('Systran/faster-whisper-base',local_dir=root/'asr',allow_patterns=['model.bin','config.json','tokenizer.json','vocabulary.*','preprocessor_config.json'])
