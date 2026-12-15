# jadhav.dev

Karan Jadhav’s portfolio, notebook and workshop, set on the Navi Mumbai waterfront. Built with Next.js, React, and MDX through Contentlayer.

## Run locally

```sh
pnpm install
pnpm dev
```

To check the production build, run the following commands.

```sh
pnpm lint
pnpm build
pnpm start
```

## Keep it current

- `src/app/page.tsx` renders the portfolio. Edit the five stops in `prototype/profile.html`.
- `src/app/now/page.tsx` is the dated Now page. Update `site.nowUpdated` in `src/lib/site.ts` when its content changes.
- `src/app/about/page.tsx` contains the longer introduction and career background.
- `src/lib/site.ts` contains contact details and workshop project links.
- `content/posts/` contains the MDX articles. Posts marked `published: false` or `noindex: true` are excluded from the public archive and sitemap. Unpublished posts are not accessible; noindex posts can still be opened directly.

The Notebook at `/blog` uses two optional fields in each post’s frontmatter. Use `excerpt` for the short summary and `illustration` for a public image path such as `/notebook/harbour.svg`. Posts without them use their search description and the desk illustration.

Article pages render as static HTML at their existing URLs. The Contents menu uses second-level headings from the MDX, with section IDs generated at build time. The writing archive supports topic filters and text search. Article titles have shared element transitions. Motion is disabled when the reader requests reduced motion. This installed Next.js version supports `Link` transition types without an experimental configuration flag.

## Interactive pieces

The drawing at the end of Workshop uses deterministic SVG paths from `src/lib/drawings.ts`. Visitors can choose a style, generate a new variation, and download the current drawing as a standalone SVG. The artwork is an abstract coastal study, not a geographic map.

The Workshop's PgBouncer explorer uses the exact published medians from the 256-client experiment, with a fixed pool budget of 128 connections. It displays recorded results, not a live benchmark. Update its data alongside the source article if those results change.

## Interactive portfolio

The homepage and portable edition share the templates, renderer and story. Next.js renders the portfolio text on the server and loads the interactive scenes in the browser. The recordings load on demand.

For an offline copy, run `pnpm prototype` and open `build/karan-jadhav.html`. The file includes the scenes, fonts, effects and speech for offline use. The separate `build/karan-jadhav.inline.html` adapts to the inline viewer. Open `build/next-stop.html` to start at the train story.

The portfolio opens on the Navi Mumbai skyline at dusk. Choose a stop on the line or use the left and right arrow keys to move through Home, About, Work, Notebook and Explore. With the 3D canvas focused, arrow keys pan the view. Escape returns to Home from a portfolio section. Direct links use `#home`, `#about`, `#work`, `#notebook` and `#explore`. Older `#experiments` and `#writing` links both open Notebook.

Select **My desk** on Home to fly through the lit apartment window. The shortcut follows the window as the camera moves and stays within reach on narrow screens. From the desk, select **Portfolio** or press Escape to fly back out through the same window. Escape during entry reverses the flight midair. With motion paused or reduced, both trips are instant.

Moving between Work and either Home or About uses one clock for the sunset, camera, sunrise and chart. Pausing the scene or requesting reduced motion skips the transition. Run `node --test prototype/daybreak.test.mjs` to check the timing in both directions.

The chart in Work and the light above the creek use the same fictional series from `prototype/market.js`. Drag across the monitor in Work to inspect the chart. The PgBouncer desk controls and article chart read the same 256-client results from the MDX table at build time. Run `node --test src/lib/pgbouncer.test.mjs` to check all three metrics. Without WebGL, the portfolio and train story still work and use `public/portfolio-dusk.webp`, a still from the opening scene.

### Optional scenes

**Walk or swing through Vashi** opens `/play` in a separate document. The homepage links to it with a plain anchor so it doesn't prefetch the map or renderer. For offline use, keep `build/vashi.html` beside `build/karan-jadhav.html`. This scene requires WebGL 2.

Drag to orbit, scroll to zoom, and select a landmark or pick a street and choose **Walk here**. Use WASD to walk, Shift to run, and drag to look around. Touch screens have a joystick. M toggles the map and R resets the view.

Choose **Swing** or open `/play#swing` to start on a high-rise avenue east of Vashi. Hold Space or the on-screen **Swing** button to catch successive rooftops. Use A/D, the arrow keys, a drag or the joystick to turn. W pumps the swing and S slows it down. Let go during the climb to carry your momentum upward. Press W in free fall to dive. Land on a street or roof to walk, then hold again to launch.

**Skyline** is a fictional extension around the mapped district. It generates 144-metre blocks from their grid coordinates. The 3D scene, collision checks, anchor selection and mini-map share the same footprints. A fixed cache reuses rendering buffers as the player moves, and returning to a block produces the same streets. Use M to see the local map or R to return to the Vashi overview.

Direct links to street level use `/play#station`, `/play#vishwaroop`, `/play#raghuleela`, `/play#inorbit` or `/play#four-points`. The station forecourt, retail frontage and road furniture are hand-built approximations. The scene does not fetch imagery or map tiles. The street axes in `prototype/vashi/streets.mjs` align the painted roads, raised shop steps, planting and pedestrian crossings with the map.

The local map in `public/vashi-map.json` is adapted from [© OpenStreetMap contributors](https://www.openstreetmap.org/copyright) under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Coordinates are metres east and north of the origin recorded in the file. The art, traffic and missing floor counts are estimates. To refresh the geometry, download the XML extract for the bounds in `scripts/extract-vashi.py` and run `uv run scripts/extract-vashi.py district.osm`. Check entrances against the updated footprints with `node --test prototype/vashi/*.test.mjs` and inspect landmark signs after any change to wall order.

Explore opens **Next Stop, Home**. With WebGL 2 it also opens the city views and room. The `#city`, `#desk`, `#codex`, `#loop` and `#train` fragments open these scenes directly. Escape backs out of a scene. The Portfolio button returns to the last portfolio section.

Select **Codex** at the desk to watch Karan type and hear the exchange. The gold and blue waveform buttons replay Karan and Codex individually. **Skip** reveals the choices immediately. Muted playback keeps the same pacing, and paused or reduced motion shows the complete exchange. Run `node --test prototype/dialogue.test.mjs` to check the sequence and, with FFprobe installed, the gap between recordings.

Choose **Get Karan off the train** or open `/#train` and press Play. The 56-second story waits at Home until the visitor activates the button. The arrival and final joke play once. Replay starts a fresh ride. Pause, mute, captions and reduced motion work throughout. The desk adventure has its own ending. See `prototype/train-story.md` for the script. Run `node --test prototype/*.test.mjs` to check the timing, voice clips and Home interaction.

### Audio

Playback and builds need no ElevenLabs key. The standalone preview includes its own copy of the audio. To regenerate the source clips, set `ELEVENLABS_API_KEY` in the gitignored root `.env`. Each generation uses credits.

- `pnpm sound:generate` replaces the three-second effect in `public/sounds/machine-awakening.mp3`.
- `pnpm voice:karan locals` records Karan’s opening line using Aarav, an Indian English voice from the ElevenLabs Voice Library. The clips in `public/sounds/karan/` are a fictional performance.
- `pnpm voice:generate wake memory` records two Codex lines using Callum. Both voice commands mix locally with FFmpeg and accept line names from `scripts/generate-codex-voice.mjs`. Omitting names replaces all clips for the selected speaker.
- `pnpm voice:train home` regenerates the Marathi announcement. Choose line IDs from `prototype/manifest.mjs` or omit them to regenerate all 14 recordings. The train uses Aarav and Callum. Web Audio synthesizes the effects and chime locally. Rebuild the portable files after changing the clips.

## Type and assets

Instrument Serif and DM Sans are served locally. Their Open Font Licenses are in `public/fonts/`. WOFF2 files are used in the browser; the regular TTF files are used for generated social images. Illustrations and the favicon are original SVG drawings. The dark palette applies regardless of system theme, including social images and downloaded drawings.
