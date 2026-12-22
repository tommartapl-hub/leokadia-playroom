"""The two speech engines behind one small interface:  eng = load_engine(name, voice); eng.synth(text, lang, wav_path).

voice=None means the engine's own default voice. Otherwise voice is a cleaned reference WAV (see audio_tools.clean_reference).
Everything runs on the CPU here (no NVIDIA GPU on this machine); set VOICE_DEVICE=cuda on a machine that has one."""
import json
import os
import sys

HERE = os.path.dirname(os.path.abspath(__file__))
DEVICE = os.environ.get('VOICE_DEVICE', 'cpu')


class Chatterbox:
    """Resemble AI Chatterbox Multilingual (MIT). 23 languages incl. Polish and English; zero-shot cloning from a short clip."""
    name = 'chatterbox'
    languages = ('pl', 'en')
    ref_rate = 24000

    # Child-directed defaults: a touch more expression than neutral, and lower cfg for slower, calmer pacing
    # (both per the Chatterbox README's tips). Tuned further once we hear the real voices.
    def __init__(self, voice=None, exaggeration=0.55, cfg_weight=0.35, temperature=0.75, seed=1234):
        import torch
        from chatterbox.mtl_tts import ChatterboxMultilingualTTS
        torch.set_num_threads(max(1, (os.cpu_count() or 4) - 2))
        self.torch = torch
        # The PyPI release (0.1.7) loads the v2 multilingual checkpoint; the v3 option exists only in the unreleased repo code.
        self.model = ChatterboxMultilingualTTS.from_pretrained(device=DEVICE)
        self.voice, self.seed = voice, seed
        self.kw = dict(exaggeration=exaggeration, cfg_weight=cfg_weight, temperature=temperature)

    def synth(self, text, lang, wav_path):
        import soundfile as sf
        self.torch.manual_seed(self.seed)
        wav = self.model.generate(text, language_id=lang, audio_prompt_path=self.voice, **self.kw)
        sf.write(wav_path, wav.squeeze(0).cpu().numpy(), self.model.sr)
        return wav_path


class NeuTTSPolish:
    """shefowl/neutts-nano-polish on NeuTTS Nano (NeuTTS Open License 1.0). Polish only. It always clones: the default
    voice is the reference clip that ships with the model, with its transcript. A family voice needs a transcript too
    (voice/refs/<name>.txt: exactly the words spoken in the clip)."""
    name = 'neutts'
    languages = ('pl',)
    ref_rate = 16000

    def __init__(self, voice=None, ref_text=None, seed=1234):
        espeak = os.path.join(HERE, '.tools', 'espeak-ng', 'eSpeak NG')
        os.environ.setdefault('PHONEMIZER_ESPEAK_LIBRARY', os.path.join(espeak, 'libespeak-ng.dll'))
        os.environ.setdefault('ESPEAK_DATA_PATH', os.path.join(espeak, 'espeak-ng-data'))
        from huggingface_hub import snapshot_download
        repo = snapshot_download('shefowl/neutts-nano-polish', allow_patterns=['*.json', '*.safetensors', '*.py', '*.wav', 'LICENCE', 'NOTICE', 'README.md'])
        sys.path.insert(0, repo)
        from polish_phonemes import patch_neutts  # ships with the model; without it Polish is phonemised wrongly
        patch_neutts()
        from neutts import NeuTTS
        self.tts = NeuTTS(backbone_repo='shefowl/neutts-nano-polish', backbone_device=DEVICE,
                          codec_repo='neuphonic/neucodec', codec_device=DEVICE, language='pl', seed=seed)
        if voice is None:
            voice = os.path.join(repo, 'reference.wav')
            ref_text = default_ref_text(repo)
        if not ref_text:
            raise SystemExit('neutts needs the words spoken in the reference clip: put them in voice/refs/<voice>.txt')
        self.ref_codes = self.tts.encode_reference(voice)
        self.ref_text = ref_text

    def synth(self, text, lang, wav_path):
        import soundfile as sf
        wav = self.tts.infer(text, self.ref_codes, self.ref_text)
        sf.write(wav_path, wav, 24000)
        return wav_path


def default_ref_text(repo):
    """The model's own reference transcript: from reference.json if it has one, else the text on the model card."""
    try:
        with open(os.path.join(repo, 'reference.json'), encoding='utf-8') as f:
            d = json.load(f)
        for k in ('text', 'ref_text', 'transcript'):
            if isinstance(d.get(k), str):
                return d[k]
    except (OSError, ValueError):
        pass
    return ('nazwa prawdopodobnie bierze się stąd iż te niewielkie domy przypominały '
            'prawdziwe budy budowane dla psów')


def load_engine(name, voice=None, **kw):
    if name == 'chatterbox':
        return Chatterbox(voice, **kw)
    if name == 'neutts':
        return NeuTTSPolish(voice, **kw)
    raise SystemExit(f'unknown engine {name}')
