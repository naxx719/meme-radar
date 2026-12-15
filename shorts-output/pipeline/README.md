# Shorts pipeline (all local, no paid tools)

1. `script.json`: narration lines grouped by scene
2. `tts.py`: Kokoro neural TTS (voice `am_michael`, speed 1.05) → one WAV per phrase
3. `timeline.py`: places phrases with dramatic pauses → `timeline.json` (scene cuts follow the narration)
4. `scenes.html` + `render.js`: three.js scenes rendered frame by frame in headless Chromium → MP4 chunks (`runall.sh` runs 3 in parallel)
5. `audio.py`: synthesized suspense score, SFX and ambience; ducking under the narration
6. `subs.py`: word timings from pauses in the narration audio → karaoke ASS captions
7. ffmpeg: concat + burn-in captions + loudnorm (−14 LUFS) → final MP4

Model files (`kokoro-v1.0.onnx`, `voices-v1.0.bin`) come from the kokoro-onnx GitHub releases; three.js is installed from npm.
