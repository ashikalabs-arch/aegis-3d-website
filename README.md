# Aegis: a roofing website, if Zeus ran the company

**[Download the project (ZIP)](https://github.com/ashikalabs-arch/aegis-3d-website/archive/refs/heads/main.zip)** · **[How to open it](#how-to-download-and-open-it)** · **[Read the prompts](prompts/PROMPTS.md)**

![The cover: Zeus over Los Angeles at night, and a roofer on the ridge looking back at him](docs/cover.jpg)

This is the whole project behind the Reel: the site, the 3D gods, the pictures and the prompts. It's free. Take it apart, change it, build your own.

Made by [Ashika Lab](https://www.instagram.com/ashikalab/), a design studio for immersive websites.

![Aeolus with a leaf blower, Poseidon and the gutter, Athena's temple, the roof building itself, a house changing roofs, Helios plugging in the sun](docs/scenes.jpg)

## How to download and open it

You need a computer. On a phone you can read this page and the [prompts](prompts/PROMPTS.md), but not run the project. You don't need a GitHub account.

1. **[Download the project (ZIP)](https://github.com/ashikalabs-arch/aegis-3d-website/archive/refs/heads/main.zip)**, about 48 MB. When it's done, double-click the file to unzip it (on Windows: right-click, *Extract All*).
2. **Install Node.js**, the free program that runs the site on your computer: [nodejs.org](https://nodejs.org), the version marked LTS, and click through the installer.
3. **Open a terminal in the unzipped folder** (`aegis-3d-website-main`). On a Mac: right-click the folder, then *Services*, *New Terminal at Folder*. On Windows: open the folder, right-click an empty spot, then *Open in Terminal*.
4. Type these two lines, pressing Enter after each:

```bash
npm install
```

```bash
npm run dev
```

The site opens in your browser at `http://localhost:5185`. Scroll slowly.

To stop it, press `Ctrl + C` in the terminal.

## Make it yours

**With Claude Code (the easy way).** Open the folder in [Claude Code](https://claude.com/claude-code) and just ask. The file `CLAUDE.md` already explains the project to it. For example:

> Change the company to a plumbing business called Triton in Miami. Rewrite all the texts, keep the scenes.

> Make the orange a deep red everywhere, on the page and in the 3D scenes.

> Rename the four services and rewrite the text under each one for my business.

**By hand.** All the words are in `index.html`. The colours are in `src/type.css` and `src/paper.css`.

**The pictures.** Every picture prompt is in [`prompts/PROMPTS.md`](prompts/PROMPTS.md), 55 of them, word for word, with a short explanation of how a flat drawing becomes a god that moves.

To swap a picture, save yours over the old one in `public/img` with the same name and the same proportions. The gods are harder: each one is a 3D model with a drawing laid on it, so a new god means a new model. The prompts file shows the steps.

## Before you put it online

- The company, the phone number and the claims in the text are made up. Replace them with real ones.
- The booking form sends nothing. The place to connect it is marked in `src/book.js`.
- `npm run build` makes a `dist` folder. That folder is the finished site, ready for any static host.
- It was designed for a computer screen. There is a phone layout, with lighter pictures, but test it on a real phone.

## What it is built with

[three.js](https://threejs.org), [GSAP](https://gsap.com), [Lenis](https://lenis.darkroom.engineering) and [Vite](https://vite.dev). Pictures by Nano Banana 3 and GPT Image 2.6 in Higgsfield, 3D shapes by Meshy and Rodin, rigged and painted in Blender, built with Claude Code.

## Using it

Free to learn from, change and use, for yourself or for a client. Please don't resell it or pass it on as a template. The details and the credits are in [`LICENSE.md`](LICENSE.md).

Built something with it? Send it to [@ashikalab](https://www.instagram.com/ashikalab/). We want to see it.
