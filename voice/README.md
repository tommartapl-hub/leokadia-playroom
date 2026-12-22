# Voices

Everything here runs on this PC, offline, at build time. Nothing is generated in the browser.

## What's installed

| | Chatterbox Multilingual | neutts-nano-polish |
|---|---|---|
| Environment | `voice/.venv` (Python 3.11, torch 2.6 CPU) | `voice/.venv-neutts` (Python 3.11, torch 2.8 CPU) |
| Languages | Polish and English (23 languages) | Polish only |
| Default voice | built-in voice | the sample voice that ships with the model |
| Cloning | from the clip alone | from the clip **plus its exact transcript** (`refs/<voice>.txt`) |
| Licence | MIT. Note: the project was retired in August 2026 and is no longer maintained | NeuTTS Open License 1.0: personal use fine; don't clone anyone's voice without their consent |
| Models | `ResembleAI/chatterbox` (v2 multilingual, ~3.2 GB) in `~/.cache/huggingface` | `shefowl/neutts-nano-polish` + `neuphonic/neucodec` |
| Watermark | inaudible Perth watermark on every clip | inaudible Perth watermark |

This PC has **no NVIDIA GPU**, so generation runs on the CPU. See `test/compare.html` for real timings.
espeak-ng 1.52 (needed by neutts for Polish phonemes) is unpacked in `voice/.tools/` without a system install.

## Tomorrow: family voices

1. Put the recordings in `voice/refs/` as `marta-pl.<anything>` and `tom-en.<anything>` (m4a, mp3, wav… all fine). See `refs/README.md` for recording tips.
2. From the project folder:
   ```
   voice\gen --voice marta-pl --voice tom-en
   ```
   This cleans each clip (trim, mono, 24 kHz, level), clones the voice, and generates every line into `public/audio/marta-pl/` and `public/audio/tom-en/` as trimmed, loudness-normalised AAC (`.m4a`), with a `manifest.json`. Re-running only redoes lines whose words, settings or recording changed. A trial on a few lines first: add `--limit 10`.
3. The Piper clips in `public/audio/piper/` are never touched. They stay the fallback until the new voices are approved.

Other forms:
```
voice\gen --voice chatterbox-pl --voice chatterbox-en     the default voices
voice\gen --voice marta-pl --engine neutts                Polish with neutts (needs refs\marta-pl.txt)
voice\gen --voice marta-pl --keys n16,n17,n18             just these lines
voice\gen --voice marta-pl --review review-notes.json     redo every line Marta marked wrong
```

## Files
- `gen.py`: the generator. `gen.cmd` runs it in the right environment (there's no `python` on this PC's PATH).
- `engines.py`: both engines behind one interface.
- `audio_tools.py`: reference clean-up and clip finishing (ffmpeg from imageio-ffmpeg).
- `try_engines.py`, `make_compare.py`: the 10-line comparison in `test/`.
- `download_models.py`: re-download the models if the cache is ever cleared.
- `manifest-piper.json`: what each Piper clip says (used by `npm run check-content`).
