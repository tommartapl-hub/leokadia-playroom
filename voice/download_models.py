"""Download and cache the voice models locally, so generation works offline.

    voice/.venv/Scripts/python voice/download_models.py chatterbox
    voice/.venv-neutts/Scripts/python voice/download_models.py neutts

Models go to the normal Hugging Face cache (~/.cache/huggingface/hub)."""
import sys
from huggingface_hub import snapshot_download

which = sys.argv[1:] or ['chatterbox']
if 'chatterbox' in which:
    # Exactly the files ChatterboxMultilingualTTS.from_pretrained() in chatterbox-tts 0.1.7 loads (~3.2 GB).
    p = snapshot_download('ResembleAI/chatterbox', allow_patterns=[
        've.pt', 't3_mtl23ls_v2.safetensors', 's3gen.pt', 'grapheme_mtl_merged_expanded_v1.json', 'conds.pt', 'Cangjie5_TC.json'])
    print('chatterbox ->', p)
if 'neutts' in which:
    p = snapshot_download('shefowl/neutts-nano-polish', allow_patterns=['*.json', '*.safetensors', '*.py', '*.wav', 'LICENCE', 'NOTICE', 'README.md'])
    print('neutts-nano-polish ->', p)
    p = snapshot_download('neuphonic/neucodec')
    print('neucodec ->', p)
