# Five More Meters

[![A yellow tape measure stretches over a mug toward the red snooze button of an alarm clock](docs/media/cover.jpg)](https://nearbycoder.github.io/five-more-meters/play/)

**[Play in your browser](https://nearbycoder.github.io/five-more-meters/play/)** · [The room](https://nearbycoder.github.io/five-more-meters/) · [720p trailer](https://nearbycoder.github.io/five-more-meters/media/trailer-720.mp4) · [1080p original](https://nearbycoder.github.io/five-more-meters/media/trailer.mp4) · [English captions](https://nearbycoder.github.io/five-more-meters/media/trailer.en.vtt)

The alarm is 4.80 meters away. You have five meters of spring steel and absolutely no intention of getting up.

Kit moves out at seven. In the hour before he goes, his mother has one last job for her tape measure. Steer the hook over a stack of books, through a draft and onto the big red bar. Touching it silences the beep for a moment. **Brake and lower the case until it clicks.**

## Controls

| Action | Mouse | Keyboard | Touch | Standard gamepad |
| --- | --- | --- | --- | --- |
| Tilt | Move vertically | ↑ ↓ or W S | Left dial or slide vertically | Left stick or D-pad |
| Feed | Hold left | Space or Z | Hold Feed | A or RT |
| Brake | Hold right | Shift or X | Tap Brake to latch | B or LT |
| Flick | Sweep up | F | Swipe up | X |
| Pause | Pause button | Esc or P | Pause button | Start |
| Retry | Circular arrow | R | Circular arrow | Y |
| Menus | Click | Arrows or Tab, Enter, Esc | Tap | D-pad, A, B |

Release both controls to reel in. On touch, feeding again releases the latch. Use B on a keyboard to toggle the brake one-handed. M toggles mute. The settings sheet has separate master, music, effects and narration levels, captions with sound cues, hint visibility and reduced motion.

* Lift slowly to steer. A quick upward flick sends a much stronger bend. When the steel whitens and ticks, brake and steer the hook clear.
* The safe route through the mug handle spends more tape. Pause and open the bend diagram to see where it went. Once the hook is past the mug, brake and hold high to pull the loop free.
* The cuff rises and falls in time with the fan. On the way back, brake low at the open drawer. Feed into the catch to vault over the gap.
* The red line below the switch stays visible until the latch closes. Wait for the full click.
* A win unlocks Headwind. Beat your time, use fewer supports or try to keep the mug silent. After a clink, start a new attempt with Retry.

The player stores an in-progress run, personal records and settings locally. Reload and choose Continue to resume on the brake. If storage is unavailable, play still works in the current tab. Some browsers require a tap, click or keystroke for audio even when using a controller.

## Run locally

This is a static site. A ready-to-play build lives in [docs](docs), including the compiled WebAssembly. Serve that directory over HTTP, or from the repository root use Node.js 22 or later.

```sh
npm run dev
```

Open [the site](http://localhost:4880/five-more-meters/) or [the player](http://localhost:4880/five-more-meters/play/). The server listens on loopback and honors the `PORT` environment variable.

## Build from Blood

Install [Blood](https://blood-lang.org/) **0.0.24**, Clang and LLVM's `wasm-ld`. The tested macOS toolchain uses LLVM and LLD 22. The [build script](tools/blood.sh) looks under `~/.blood/toolchains/v0.0.24`, then on PATH. You can also set `BLOOD_BIN`, `BLOOD_CC` and `BLOOD_WASM_LD` to absolute executable paths. The compiler store is private to this checkout under the user's cache directory.

```sh
npm ci
npm run check
npm run build
npm test
```

The deployment has no JS build step. The Blood build emits a WebAssembly library for `wasm32-unknown-unknown`. The bridge derives [the host layout](docs/play/layout.js) from Blood source and checks it against the compiled record size. The game refuses to start if the WASM fails to load. The checked-in fonts can be copied again with `npm run fonts`.

| File | What it does |
| --- | --- |
| [game/lib.blood](game/lib.blood) | Owns the run record, stage surfaces, 120 Hz tick, input pulse and deterministic fan phase |
| [game/beam.blood](game/beam.blood) | Computes the delayed strip shape on a 2.5 cm mesh, rounds it against contacts, pays for actual arc length and reports the per-span bend costs |
| [game/spool.blood](game/spool.blood) | Runs the motor, spring, brake, fold warnings, drawer catch, vault, full return, progress, bell count, false snooze and click |
| [docs/play/engine.js](docs/play/engine.js) | Instantiates the import-free module and reads its memory. Saves include the travelling signal history. |
| [docs/play/room.js](docs/play/room.js) | Paints the parallax bedroom and the hook and ribbon at the solved coordinates |
| [docs/play/story.js](docs/play/story.js) | Reacts to Blood events with a short-lived queue of voice lines, then plays the ending |

## Browser and media tests

Install the Chromium build for Playwright with `npx playwright install chromium` or set `CHROME_BIN` to an existing installation. On macOS the test runner can use installed Chrome directly.

```sh
npm run test:web
npm run test:site
npm run test:real
npm run test:release
```

* Native Blood tests and Node tests exercise the shipped WASM, successful and failed runs, the handle route, fan phase, replay, arclength accounting, restores and random controls.
* The player suite drives the real UI with pointer events, key presses, Chromium multi-touch input and a simulated standard gamepad. It verifies a byte match with the compiled module, plays through the ending, exercises saved runs and launches a cross-origin frame with storage blocked. Its recording clock advances animation time without editing game state. The suite also removes the Blood module and checks that the game cannot start.
* The site suite checks layouts, gallery and secrets, playback and seeking, caption cues, CORS, byte ranges and a direct launch. The real-time suite plays by watching the on-screen meter at normal browser speed.
* The release suite compares the bytes of every public file with this checkout. A page on a separate origin plays both movies, measures decoded audio, seeks to the mug strike, checks for a single English caption and plays the standalone [voice preview](https://nearbycoder.github.io/five-more-meters/voice/stop-time.mp3).
* Set `TEST_URL=https://nearbycoder.github.io/five-more-meters/` to run against the public release. Set `SHOTS` to an output directory for inspection. Set `ENGINE=webkit` or `ENGINE=firefox` with the matching Playwright browser installed to check another engine. The two simultaneous touch tests use the Chromium protocol.

## Capture the release media

```sh
npm run stills
npm run trailer
```

The [camera inputs](tools/footage.mjs) control the same player that ships. Each shot uses the real canvas or a full gameplay screenshot. The [edit](tools/trailer.mjs) controls shot boundaries, editorial crops, retiming and the title card. The [mix](tools/soundtrack.mjs) builds the WebVTT file, ducks the original score and measures the final output. Trailer production needs FFmpeg with libx264, AAC, mov_text and loudnorm. Use `npm run trailer -- --remix` to keep the picture cut in the ignored working directory and rebuild the soundtrack.

For a release, publish the contents of `docs/` at any subpath. Keep `play/` intact, serve WASM as `application/wasm`, and support byte ranges and cross-origin GET requests for the video and caption files. The player can be framed with `allow="autoplay; fullscreen; gamepad"`. It never navigates the top window.

## Stream the trailer

**Watch trailer** opens the 720p version. The native controls handle play, pause, volume, seeking, captions and fullscreen. **Download original (1080p)** keeps the first release available in full quality. A transcript and a WebVTT download are under the player.

Run these from the repository root after `npm ci` with FFmpeg, FFprobe and Chromium installed. The first command takes the existing film as input. It only replaces `docs/media/trailer-720.mp4`.

```sh
npm run trailer:web
npm run test:trailer
npm run test:stream
```

The [encoder](tools/web-trailer.sh) scales the original to 1280 × 720 at 30 fps, then uses two-pass H.264 High Profile 3.1 with 4:2:0 chroma and a fast-start MP4 container. It limits the opening shot’s bandwidth while images load, places keyframes on cuts and keeps gaps under two seconds. The stereo AAC is copied directly. The 720p player uses the [original WebVTT](docs/media/trailer.en.vtt) as its sole caption source. The 1080p download keeps its embedded English subtitles.

The [file test](tests/trailer.mjs) checks video timing, bitrate, seek points, AAC packets and timestamps, and all 19 cues. The [stream test](tests/stream.mjs) plays the entire film on a cold Chromium phone viewport at 512 KiB/s and 90 ms added latency. It checks rebuffering, stereo output and caption changes, then seeks on a second cold connection. Use `TEST_URL=https://nearbycoder.github.io/five-more-meters/ npm run test:stream` to test the public player.

## Credits

A game by nearbycoder, made with OpenAI Codex, Blood, built-in ImageGen and Sound. The illustrations, narration, music and effects are AI-generated for this project. The mother's voice is fictional.

[Art book and prompts](notes/ART.md) · [Audio and third-party notices](notes/CREDITS.md) · [MIT code license](LICENSE) · [CC BY 4.0 media grant](MEDIA-LICENSE.md)
