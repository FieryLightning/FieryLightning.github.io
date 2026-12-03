# Profile site with two modes

A personal profile site for showing projects, themed around sabre fencing.
Static files only (HTML, CSS, ES modules, SVG), so it runs on GitHub Pages as is. No build step, no dependencies.

## Two versions

- **Home** (`/`): the landing page. Warm paper, serif type, and a single ink line that draws down the page as you read, threading through hand-drawn sketches of each build. Ends in a sabre and a vermillion seal. A pill top right (and a link by the sabre) leads to On the Piste.
- **On the Piste** (`/piste.html`): the fencing-themed version. Neon HUD, GPU particle field, sound, terminal. Opens straight on the projects; the sabre closes the page.

Old links still work: `/off/` and `/?mode=off` land on the home page, `/?mode=piste` on `piste.html`. Cross-page View Transitions smooth the change where supported.

## What's inside

| Piece | How it works |
|---|---|
| GPU particle field | WebGL2 **transform feedback**: particle state ping-pongs between two GPU buffers, updated in a vertex shader with the rasterizer off. Curl noise (3D simplex) keeps the flow divergence-free. Particles render as instanced streaks that lengthen with speed. Shaders compile in the background via `KHR_parallel_shader_compile`. When the frame rate drops, the particle count is reduced automatically. |
| Sabre cuts | Canvas 2D overlay. Fast swipes become cuts with sparks and wake the particle field along the blade path (coalesced pointer events for smooth trails). Click to parry: a shock ring. |
| Sound | Web Audio synthesis, no audio files: blade "shing", parry clank, scoring-box buzzer. Off by default; toggle **SND** in the HUD. |
| Piste navigation | The page is a 14 m fencing strip (correct en garde lines, centre line and warning zones). A fencer marker advances as you scroll and lunges while you move. |
| Terminal | Press <kbd>`</kbd>. Try `help`, `ls`, `open <project id>`, `info <project id>`, `allez`, `home`. Tab completes, ↑/↓ for history. |
| Filters | View Transitions API animates the grid when you filter LIVE / PRIVATE. |
| Easter eggs | Konami code. `sudo` in the terminal. |

Respects `prefers-reduced-motion` (calmer field, no reveal animations). Without WebGL2 it falls back to a static background. Without JavaScript it shows a plain list of the builds.

## Edit the content

Everything lives in **`js/data.js`**:

- `profile`: name, handle, links, education, bio. Set `email` to show a mail button.
- `loadout`: the skills grid.
- `home`: the wording used only by the home page (headline, closing line). `index.html` repeats it as static text for no-JS visitors.
- `projects`: one entry per build. **Give a project a `url` and it shows as LIVE (green lamp, clickable). Leave `url` out and it shows as text only (red lamp).** `source` adds an optional public repo link.

Logos go in `assets/logos/`. Each project also gets an ink drawing on the home page: `assets/ink/<project id>.svg` (240×180, strokes only, one `class="accent"` path in vermillion; paths draw in document order). Counts, headings and the terminal all update from the data.

## Cache versions

GitHub Pages lets browsers reuse files for 10 minutes, so right after a deploy a visitor can get the new HTML with an old script. Every CSS/JS link and import carries the same version number (`?v=N` in the `.html` and `.js` files). After changing any CSS or JS, raise it by one everywhere in one go, for example from 15 to 16:

```bash
grep -rl '?v=15' --include='*.html' --include='*.js' . | xargs sed -i '' 's/?v=15/?v=16/g'
```

## Preview locally

ES modules don't load from `file://`, so serve the folder:

```bash
python3 -m http.server 8000
# open http://localhost:8000
```

## Deploy to GitHub Pages

**User site (recommended)**, served at `https://<username>.github.io/`:

```bash
git init -b main
git add .
git commit -m "Profile site"
gh repo create <username>.github.io --public --source . --push
gh api -X POST repos/<username>/<username>.github.io/pages -f "source[branch]=main" -f "source[path]=/"
```

**Project site** (any repo name), served at `https://<username>.github.io/<repo>/`: same steps with a different repo name. Then set `HOME = '/<repo>/'` in `404.html`. All other paths are relative, so nothing else changes.

If you move it to a project site, update the absolute `og:image`, `og:url` and canonical URLs in `index.html`, `piste.html` and `off/index.html`.

## Files

```
index.html          home page (landing)
piste.html          On the Piste
404.html            page-not-found page
off/index.html      redirect from the old /off/ address
css/home.css        home page styles
css/style.css       On the Piste styles
js/home.js          home page: content, ink thread, drawings
js/main.js          On the Piste wiring: pointer, cards, nav, loop
js/field.js         WebGL2 transform-feedback particle field
js/blade.js         Canvas 2D sabre trail, cuts, sparks
js/audio.js         Web Audio synthesis
js/terminal.js      in-page terminal
js/data.js          profile + projects  ← edit this
assets/             logos, brand mark, art, ink drawings, icon sprite, social card
```

Sabre, fencers, piste, ink drawings and icon sprite: original SVGs drawn by Codex from a design brief. Brand mark (a standing sabreur, sabre in one hand, mask under the other arm): original SVG drawn by Claude; it also appears in `favicon.svg`, `assets/brand/apple-touch-icon.png` and the social card. App logos come from each app's own repo.
