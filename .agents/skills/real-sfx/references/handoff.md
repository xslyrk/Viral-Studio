# Handing the result to an editor

The skill's main result: a new MP4 and a separate WAV (`*_sfx_track.wav`, 48 kHz, 24 bit, the track starts at the video's
0:00). The WAV always sits next to it so it can be dropped into any project without re-encoding. Optionally:

- `--stems`: `*_stem_impacts.wav`, `_motion.wav`, `_interface.wav`, `_atmos.wav`, to remix the groups separately without
  rebuilding everything
- `--export-clips DIR`: each sound as its own WAV with the processing and loudness already applied, `sfx_clips.json` with
  timecodes, and `sfx_clips_remotion.jsx` (`<Sequence>` + `<Audio>` JSX tags to paste)

Before calling another skill or a paid or installing tool, ask the user: name the skill and why it is needed. Local checks
need no question.

## The source was made in Remotion

**First check whether the project has its own event list** (`docs/cues.json`, `scripts/cues.json`): a project written for
a synthesized score usually keeps one, and then the `from_cues.py` path (SKILL.md, step 2) is more precise than anything
else: the event kinds are named, not guessed, and the script handles baked-in synthesis itself.

**No list: the moments come from the composition itself**, with no frame analysis and no render.
```
python scripts/from_remotion.py path/to/project --out work/moments.json [--video render.mp4]
python scripts/suggest_cues.py work/moments.json --out work/cues.json
```
`from_remotion.py` reads `<Sequence from={...} durationInFrames={...}>`, `spring()`, `interpolate()`, and `RAW_SCENES` / `storyboardScenes` directly. Scenes after t=0 give `cut`, elements/springs appearing give `onset`, fast interpolations/clicks give `burst`; `hint` carries scene/element ids and labels, from which a uisfx signal or library role is chosen. Unresolved expressions are written into `warnings` instead of guessing.

Then two options:
1. **Mix over the render** (as with any MP4): render via `@remotion/renderer` (or `npx.cmd remotion render`), then `mix.py` with `video` = the render.
2. **Sounds inside the Remotion project** (survive a re-render, editable in `@remotion/player` / Studio):
   `mix.py cues.json --out work/x.mp4 --export-clips work/clips`, then copy the `clips/` folder into `remotion/public/sfx/` and
   paste the contents of `sfx_clips_remotion.jsx` inside `<AbsoluteFill>` in `Root.jsx` / `ViralComposition.jsx` (using `staticFile("sfx/...")`).
   The processing (pitch, reverse, filters, level balance) is already baked into the exported WAV files.
   **Remove any old synthesized `<Audio ...>` SFX tracks if the project had a synthesized score:** otherwise real sounds land on top of the synthesis and cause doubling. Keep voice and music tracks (`locucion.mp3`, `music.wav`).
After pasting: validate in Remotion QA / `@remotion/player`, then run the final render with the user's consent.

## After Effects
Import `*_sfx_track.wav` (or the stems) into the project and put it as a layer in the root composition starting at 0.
Through the `after-effects` MCP: `run-script` with `app.project.importFile(new ImportOptions(File(path)))`, then
`comp.layers.add(footageItem)`. To edit sound by sound: `--export-clips` and `sfx_clips.json` (it has each clip's `start`
and `duration`).

## Premiere Pro
First `verify_premiere_connection`. Then use `search_tools` to find the tool for importing and placing on an audio track
(`import_media`, then the clip on A2 with zero offset) and put `*_sfx_track.wav` on a track above the main one. If one
sound per clip is more convenient, take `sfx_clips.json` (`file`, `start`, `duration`) and lay out the clips.

## MP4 only
Nothing is needed: the file is ready. The WAV can be handed over so the client can rebalance it themselves.
