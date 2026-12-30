# Art and checks • Unit Hunter

## Motion update v0.2

The browser stage now uses public/poses.png with six additional key poses per character and two breath frames each. The 12 light and strike frames are in public/magic.png. The map, home screen and arena share live rendering via public/stage.mjs. The original still-based setup below describes v0.1.

Route B, Codex image_gen host_image, default model, returned model ID and price unknown. No video API. Input plans and generated prompts with numbered reference images are in motion/*-request and motion/*.json. The motion/*-source.png files are the original drawings. Forge painted_motion.cmd_ask prepared the drawing references. Since SciPy was unavailable for the read stage, motion/pack.cjs uses Sharp, measured contact points per drawing and one scale per actor. Breath frames came from video2dsprite pixel_motion.py breath. The light passes are composited from black-matte art. The sound effects in the game are synthesized locally with Web Audio. The preview is silent.

Run node art/motion/pack.cjs with Sharp available to rebuild the atlases. motion/pack.json records SHA-256 hashes and checks for clipped pixels and cell edges. motion/timeline.png shows the five effects above the same boss. tests/motion.cjs uses Playwright to sample key poses and verify hit text goes away before the next action. The timing tests do not measure performance on a physical phone.

## Artwork v0.1

The map and cast use art_source = host_image. The route was Codex image_gen (built-in). The requested model was the host default. No model identifier or price was returned. estimateUsd = null (price unknown). No video generator or paid API key was used. The characters and landscapes are new. UI lettering and controls use SVG and CSS.

| Original | Brief | Use |
|---|---|---|
| ../public/frontier.png | frontier.txt | Main menu and battle |
| ../public/grove.png | Grove.txt with frontier as reference | Exploration, aligned to terrain.png |
| Kael.png | Kael-request/prompt.txt | Rest and guard |
| KaelStride.png | KaelStride.txt with Kael.png | Travel and attack approach |
| KaelStrike.png | KaelStrike.txt with Kael.png | Lunge |
| Thorn.png | Thorn-request/prompt.txt | Wolf |
| Wisp.png | Wisp-request/prompt.txt | Owl |
| Atlas.png | Atlas-request/prompt.txt | Boss |

Each actor folder holds the accepted cutout, transform and original. The artwork was processed with generate2dsprite master_still.py approve. pack.cjs uses Sharp for runtime scaling, a palette per PNG and binary alpha. Three hand-directed hero key poses and one pose per enemy are moved and timed in the browser. No full walk cycle or rendered clips. Side-facing figures appear on the overhead map. Browser verification used desktop Chromium with touch emulation.

## Published QA

Current map — map-qa.json pass, paths/nav-report.json pass, final/preview-qa.json pass. The 640 × 360 scene uses the terrain layer for authoring and the higher-resolution grove image at the same extent in game. The actor's feet use an 8 × 4 ellipse in world units. In final/scene-snapshot.json all three targets have ok true and zeroMotionTicks 0. The interactive preview in final/preview.html checks traversal independently of the story rules.

Earlier map drafts, resolved in the current files
- bundle.json, public/map.json — {"id":"schema","status":"fail","value":{"errors":1,"warnings":0},"threshold":{"errors":0}}. $.world: 'unit' is a required property. Set unit to px.
- validated.json, public/map.json — {"id":"document","status":"warn","value":{"errors":0,"warnings":1},"threshold":{"errors":0}}. $.nav.cell: nav.cell 8 differs from max(1, round(actorRadius/2)) = 4, which map_nav uses. Set cell to 4.

Environment from doctor.json
- deps.scipy WARN — not installed; needed for faster labelling and keying (forge_core falls back to numpy)
- paths.cwd WARN — the working folder has spaces or non-ASCII characters

Master warnings in the accepted actor metadata (no separate ID or threshold field)
- Kael/master.json — the subject is too wide for the hero framing: scaled to fit the width, 775 px tall instead of 788 px
- KaelStride/master.json — the subject is upscaled x1.11 (709 px source height): detail will be soft; ask the route for a larger figure
- KaelStrike/master.json — the subject is too wide for the hero framing: scaled to fit the width, 382 px tall instead of 788 px
- Wisp/master.json — 37.8% of the subject's colours lean to the key #FF00FF (more than 0.5%): check that those parts survive keying; for purple or pink designs use --key green or blue

The exported owl retains purple and gold wings. The runtime uses 96 px standing, 96 px stride, 77 px low thrust with a 200 px horizontal span. The key drawings are individually anchored. These are art framing limits, not collision sizes.

## Tool references

Map traversal code from Agent Sprite Forge, see ../public/Forge-LICENSE.txt. Game Loop and Game Feel guidance was consulted on GitHub. The npx installer did not run successfully in this environment. No files from that collection are bundled.

