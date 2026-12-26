# Aegis 3D website

A one-page scroll site for a made-up roofing company in Los Angeles. One storm, told in scenes: each service is a Greek god doing the job. Given away free by Ashika Lab (@ashikalab). The person you are helping may never have built a website: explain in plain words, and do the terminal work for them.

## Run

- `npm install` once, then `npm run dev` (opens `http://localhost:5185`). `npm run build` writes `dist/`.
- Needs Node 22.12 or newer. No framework: plain ES modules, three.js, GSAP ScrollTrigger, Lenis, Vite.
- Address switches: `?full` draws at full sharpness (the default is lighter, to keep a laptop cool), `?light` shows the phone's lighter version, `?journey` walks down the whole page by itself after one swipe, for filming.

## How the page works

- One fixed 16:9 stage (`#stage`) covers the window. **One** three.js renderer draws every scene on it (`src/stage.js`). The page scrolls over it.
- `src/main.js` is the conductor: it decides by scroll position which scene is drawn and when one changes into the next.
- Each scene is worked out from the scroll position alone, so scrolling back undoes everything. Keep it that way: no one-time triggers.
- `src/change.js` holds the changes between scenes: the burning hole, and the slanted dissolve into the temple. `src/tear.js` draws the parchment pages with their torn edges.
- A god is a flat drawing laid on a rigged 3D shape. The drawing carries its own shading, so it is shown unlit. Lights must not touch it.
- Text on the stage is sized in `cqw` (hundredths of the stage's width), text on the paper pages in `vw` / `vh`. A phone held upright has its own places and sizes in `src/phone-layout.css`, which must stay the last style file imported.

## Where things are

| What | Where |
|---|---|
| Every word on the page, the title, the phone number | `index.html` |
| Cover: Zeus, the roofer, the house round the menu | `src/cover.js`, `src/type.css` |
| Chapter I, Storm Damage: Aeolus and his leaf blower | `src/storm.js` |
| Its paper page: the hole, the tarp, the shingles | `src/gale.js`, `src/gale.css` |
| Chapter II, Leaks & Gutters: Poseidon | `src/leaks.js`; gutter and water in `src/gutter.js` |
| Chapter III, Roof Replacement: the flight through the temple | `src/temple.js`, `src/athena.js`, `src/roofing.js`, `src/nailgun.js` |
| Its paper page: the house that changes roofs, the seal, the warranty | `src/reroof.js`, `src/seal.js`, `src/years.js`, `src/deed.js` |
| Chapter IV, Solar: Helios | `src/solar.js`, `src/helios.js` |
| The last screen and footer | `src/finale.js`, `src/last.css` |
| The booking card (sends nothing yet) | `src/book.js`, `src/book.css` |
| The loading screen | `src/enter.js` |
| Type and colours | `src/type.css`, `src/paper.css`, `src/scale.css`, `src/ashika-type.css` |
| Pictures and models | `public/img`, `public/models` |
| The prompts behind the pictures | `prompts/PROMPTS.md` |

## Common requests

- **Another company or city:** the texts in `index.html` (also `<title>`, the meta tags, the header, the footer and the `alt` texts). `public/share.jpg` is the picture shown when a link is shared. Check that new words fit: the giant titles and the words inside the cover's house have little room to spare.
- **Another accent colour:** the orange is `#f26a12`, `#ff7a1f` in `src/type.css`, and `#ef6a1a` in `src/temple.js`. Search `src` for all three. Orange things inside the drawings (the blower, the gutter, the cord, the hard hat) are part of the pictures and need new pictures.
- **Another picture:** same file name, same proportions, WebP. Places in the scenes are given as shares of the picture, so a picture composed differently also needs its numbers changed.
- **Another god:** follow "How a god is made" in `prompts/PROMPTS.md`. The bone names must match the ones the scene's file moves.
- **Taking a chapter out:** its sections in `index.html`, its scene in the `scenes` list in `src/main.js`, its part of the ruler and of the menu, and the change that leads into it. Do it step by step and scroll the whole page after each step.
- **Going online:** connect the booking form at the marked line in `src/book.js`, remove the "This is a showcase site" line, give `og:image` its full address, then `npm run build`.

## Check your work

After any change scroll the whole page from top to bottom and back up, at 1512 x 768 and at a phone's size, and look for errors in the console. `three.js` runs heavy scenes here: after adding pictures or models, check that a phone still loads the page.

## Licence

Free to use and change, also for clients. Not to be resold or passed on as a template. `public/models/zeus.glb` must keep its credit to Meshy (CC BY 4.0). Details in `LICENSE.md`.
