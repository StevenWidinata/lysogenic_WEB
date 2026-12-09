# Lysogenic website

The download page for [Lysogenic](https://github.com/StevenWidinata/Lysogenic), a 3D exploration adventure where you play a germ inside a living body.

It's a plain static site (HTML, CSS and JavaScript, no build step), hosted on Vercel. Every push to `main` deploys automatically.

## Releasing a download

The download buttons read their links from the top of `js/main.js`:

```js
const DOWNLOADS = {
  web: null,
  windows: null,
  macos: null,
  mobile: null,
};
```

Put a URL in place of `null` and that platform's "Coming soon" button turns into a live download. `PROGRESS` just below it sets the build-progress bar.

## Lyso, the mascot

Lyso is drawn in code by `js/mascot.js`, ported from `docs/art/virus-concept.html` in the game repo, so it stays in step with the game's design. The logo, footer mark, favicon and the dizzy Lyso on the 404 page are static copies (no script needed). After changing the drawing, regenerate them with:

```
node tools/gen_logo.js .
python tools/render_og.py
```

`gen_logo.js` writes `favicon.svg`, the 404 Lyso and `tools/logo-inner.svg.txt` (paste that into the two `brand-mark` SVGs in `index.html`). `render_og.py` redraws the share image and the home-screen icon.

## Running it locally

```
python -m http.server 5180
```

Then open http://localhost:5180.

## What's in it

- `index.html`: the page
- `styles.css`: all styles
- `js/field.js`: the animated bloodstream behind the page. Grey cells turn mint when the germ gets close, and moving fast raises the immune alert.
- `js/main.js`: download links, the hide/burst and mutate demos, and the scroll animations
- `js/mascot.js`: Lyso, the mascot (the germ you play), ported from the game's concept sheet. It draws every Lyso on the site: logo, hero, the Meet Lyso moods and poses, the mutate demo and the creatures
- `js/fun.js`: smooth scrolling (Lenis), the 3D specimens that pop in, card tilt, jelly buttons, cell division between sections, the progress rail and swarm bursts
- `vendor/`: GSAP 3.15.1 (with ScrollTrigger and SplitText) and Lenis 1.3.30, pinned
- `vercel.json`: security headers and caching
