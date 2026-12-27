# Production credits

**Five More Meters** is an original game from nearbycoder, made with OpenAI Codex. The simulation was written for [Blood](https://blood-lang.org/) 0.0.24. Canvas 2D, semantic HTML, standard browser controls and Web Audio handle presentation. The deployed site has no runtime package dependencies, third-party trackers or remote font services.

## Pictures

The [art book](ART.md) records the ImageGen workflow, the prompts and the shipped images. All illustration inputs came from original imagery for this game. The renderer supplies the flowing strip, numerical markings, illuminated digits, highlights, folds, shadows, shifting clothes, dial, fan animation and moving contacts. SVG interface drawings, stars, Sir Clove and his dental patient were drawn directly in source. Screens from the OpenGame Game UI Database informed the study of sparse HUDs and paper menus. No reference screenshots are bundled.

## Recordings

OpenAI Sound generated the original music, ambience, effects and the fictional mother's voice. The part was cast using Sound's synthetic voice catalog. All dialogue is original. No real person's voice was supplied. The same part narrates the trailer. The downloadable audio files contain final, edited performances for use in the game or film.

| Material | Use |
| --- | --- |
| [Measure](../docs/sounds/measure.mp3) | Main play loop, plucked strings and clockwork rhythm |
| [House](../docs/sounds/house.mp3) | Ending cue for two people at a kitchen table |
| [Trailer score](../docs/sounds/trailer-score.mp3) | Original 48-second instrumental, scored around the mug strike |
| [Sound effects](../docs/sounds) | Dawn room tone, two ceramic strikes, feed motor, spring reel, latch, crease, fold, cloth, wood, alarm and switch |
| [24 game lines](../docs/voice) | The [caption and duration table](../docs/play/lines.js) and [story director](../docs/play/story.js) select speech at runtime |
| [Seven film lines](../docs/takes) | The selected voice clips used in [the mix](../tools/soundtrack.mjs) along with the in-game line “The tape says five. The clock says no.” |

Audio was reviewed by ear, edited, faded and levelled with FFmpeg, then encoded to MP3 for web use. Game audio goes through separate music, effects and speech buses. The [original 1080p trailer](../docs/media/trailer.mp4) is H.264 video with stereo AAC, internal English timed text and a [WebVTT sidecar](../docs/media/trailer.en.vtt). The [720p edition](../docs/media/trailer-720.mp4) uses the same film, an unchanged copy of the AAC audio and the external captions. The source clips in this repository are sufficient to re-edit the finished mix.

The [media grant](../MEDIA-LICENSE.md) covers original media to the extent applicable. See also the [OpenAI Terms of Use](https://openai.com/policies/terms-of-use/) and [Service Terms](https://openai.com/policies/service-terms/).

## Third-party notices

| Component | Terms |
| --- | --- |
| Blood compiler and linked runtime code | [MIT, Anomaly](BLOOD-LICENSE.txt). The compiler itself is installed separately. |
| Fraunces, by the Fraunces Project Authors | [SIL Open Font License 1.1](../docs/fonts/fraunces-OFL.txt) |
| DM Sans, by the DM Sans Project Authors | [SIL Open Font License 1.1](../docs/fonts/sans-OFL.txt) |
| IBM Plex Mono, by IBM Corp. | [SIL Open Font License 1.1](../docs/fonts/mono-OFL.txt) |
| Fontsource | The three unmodified Latin WOFF2 files and notices come from the versions in [package-lock.json](../package-lock.json). |
| Playwright | [Apache 2.0](https://github.com/microsoft/playwright/blob/main/LICENSE). Test and capture tool only. |
| FFmpeg and libx264 | External editor and encoder installed by the person making the film. No editor, encoder or codec binaries are included. |
