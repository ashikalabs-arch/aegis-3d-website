// The paper pages' small movements. The page itself scrolls on its own (its parchment and torn edges are drawn
// on the stage: tear.js); this adds:
//   each piece of content rising into place the first time it comes into view;
//   the pictures drifting a little inside their frames as they pass;
//   the claim tracker's steps ticking over one by one with the scroll;
//   the rain gauge's gallons running up with the scroll, the water rising in it, then where they go;
//   and a sentence's three pictures blown apart into shingles and laid back (setUpSay, at the end).
// It also serves content that is not on a paper (chapter II's words and panel over the painting): it only
// looks inside the element it is given.
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { viewHigh } from "./view.js";

export function setUpPaper(paper) {
  // content rises into place once, the first time it comes into view
  gsap.utils.toArray(".rise", paper).forEach((el) => {
    gsap.from(el, { y: 46, autoAlpha: 0, duration: 0.95, ease: "power3.out", scrollTrigger: { trigger: el, start: "top 88%", once: true } });
  });

  // pictures drift a little inside their frames as they pass (the frame is 16% smaller than the picture)
  gsap.utils.toArray(".picture", paper).forEach((frame) => {
    if (!frame.querySelector("img")) return; // a picture not made yet
    gsap.fromTo(frame.querySelector("img"), { yPercent: -5 }, {
      yPercent: 5, ease: "none",
      scrollTrigger: { trigger: frame, start: "top bottom", end: "bottom top", scrub: true },
    });
  });

  // the claim tracker: its four steps tick over while it crosses the middle of the window
  const tracker = paper.querySelector(".tracker");
  if (tracker) {
    const steps = gsap.utils.toArray("li", tracker), bar = tracker.querySelector(".tracker-bar i");
    let shown = -1;
    ScrollTrigger.create({
      trigger: tracker, start: "top 72%", end: "top 22%", scrub: true,
      onUpdate(self) {
        const done = Math.min(steps.length, Math.floor(self.progress * (steps.length + 0.6)));
        if (done === shown) return; // write to the page only when a step changes
        shown = done;
        steps.forEach((li, i) => li.classList.toggle("done", i < done));
        bar.style.transform = `scaleX(${done / steps.length})`;
      },
    });
  }

  // the rain gauge: the gallons run up while it crosses the middle of the window, then the two rows say where
  // they go (one inch of rain on 2,000 sq ft is 2,000 x 0.623 = 1,246.8 gallons)
  const gauge = paper.querySelector(".gauge");
  if (gauge) {
    const GALLONS = 1247, number = gauge.querySelector(".gauge-number b"), bar = gauge.querySelector(".tracker-bar i");
    const water = gauge.querySelector(".water"); // the water rising inside the card (chapter II's panel)
    const rows = gsap.utils.toArray("li", gauge);
    let shown = -1;
    ScrollTrigger.create({
      trigger: gauge, start: "top 75%", end: "top 30%", scrub: true,
      onUpdate(self) {
        const p = self.progress, eased = 1 - Math.pow(1 - Math.min(p / 0.8, 1), 2.4); // slows as it fills
        const gallons = Math.round(eased * GALLONS);
        // the rows are checked on their own: the count stops changing at 80% of the stretch, before they show
        rows.forEach((li, i) => li.classList.toggle("shown", p > 0.82 + i * 0.09));
        if (gallons === shown) return; // write the count only when it changes
        shown = gallons;
        number.textContent = gallons.toLocaleString("en-US");
        bar.style.transform = `scaleX(${eased})`;
        if (water) water.style.transform = `translateY(${((1 - eased * 0.62) * 100).toFixed(2)}%)`; // full is 62% of the card's height
      },
    });
  }
}

// ---- a chapter's sentence: its three pictures, blown apart into shingles and laid back.
// The sentence is "When the wind takes your shingles, we put them back", and the pictures act it out. Each picture is cut
// into shingles. From the moment the chapter has burnt open, Aeolus's blower spits them out one after another; they ride
// its gust up and to the left, tumbling and turning over like shingles in a storm (their backs are dark slate), circling
// in the wind; then, picture after picture, they are laid back in their places row by row from the eaves up, the way a
// roof is laid, and the joints close until the picture is whole and the page's own picture takes over.
// Everything is worked out from the scroll alone, both ways, on one flat drawing surface held over the window.
// When:
// the shingles start leaving the blower as the cover's hole has burnt open (Aeolus is whole), swirl over the sea, and
// each is laid as its own place in its picture comes up into the window over the foot, so the pictures come in
// dressed, sitting on the paper's burning edge, and are whole as that edge comes into the window. (It ran from the
// row's top at 205% of the window to 32%, and was laid eaves first while the row stood in the window.)
const STRETCH = { start: () => { const c = document.getElementById("change-1"); return c.offsetTop - viewHigh() + c.offsetHeight * 0.74; } };
const LAND_AT = 0.94; // a shingle is laid when its place has come up to here in the window (0 top, 1 foot)
const DIVE = 0.15, LIFT = 0.13; // how long, along the stretch, a shingle takes to dive into its place, and to leave the mouth
const GRID = { across: 6, down: 5 };
const CROP = 1 / 1.16; // the page shows each print a little enlarged, to crop its own paper margin
const hash = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const clamp01 = (x) => Math.min(1, Math.max(0, x));
const smooth = (a, b, x) => { const t = clamp01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const TAU = Math.PI * 2;

// `mouthNow()` gives where the blower's mouth is in the window at this moment, in px
export function setUpSay(section, mouthNow) {
  const row = section.querySelector(".say-row");
  if (!row) return; // a sentence with no pictures under it
  const cards = gsap.utils.toArray(".card", row), frames = cards.map((c) => c.querySelector(".frame"));
  const imgs = frames.map((f) => f.querySelector("img")), labels = cards.map((c) => c.querySelector("figcaption"));
  // the drawing surface sits in the stage, right over the painting and under the chapter's title, so the flying pieces
  // stay in the background and never cover the title; it was in
  // the page's content, over everything on the stage
  const surface = document.createElement("canvas"); surface.className = "gust";
  const painting = document.getElementById("canvas"); painting.parentNode.insertBefore(surface, painting.nextSibling);
  const pen = surface.getContext("2d");
  // each picture, cropped as the page shows it, in a small copy the shingles are cut from (cheaper than the full print)
  const copies = imgs.map(() => null);
  imgs.forEach((img, k) => {
    const make = () => {
      const c = document.createElement("canvas"); c.width = 720; c.height = 540; const W = img.naturalWidth * CROP, H = img.naturalHeight * CROP;
      c.getContext("2d").drawImage(img, (img.naturalWidth - W) / 2, (img.naturalHeight - H) / 2, W, H, 0, 0, 720, 540); copies[k] = c;
    };
    if (img.complete && img.naturalWidth) make(); else img.addEventListener("load", make, { once: true });
    img.decode?.().catch(() => {}); // decoded early, while it is still unseen
  });

  // the shingles; when each leaves the blower and when it is laid, along the stretch (0..1), are worked out in measure()
  const tiles = [], done = [0, 0, 0];
  cards.forEach((_, k) => {
    for (let r = 0; r < GRID.down; r++) for (let c = 0; c < GRID.across; c++) {
      const n = k * 100 + r * 10 + c;
      tiles.push({ k, c, r, n, emit: 0, land: 1, spin: (hash(n, 5) - 0.5) * 2, flips: hash(n, 6) < 0.45 ? 0 : 1 + Math.floor(hash(n, 6) * 2), up: hash(n, 4), out: hash(n, 3), eddy: hash(n, 7) });
    }
  });

  // where each frame lies down the page: measured only when the page is laid out anew
  const homes = frames.map(() => ({ x: 0, y: 0, w: 1, h: 1 }));
  let dpr = 1, wide = 1, high = 1, drawn = null, whole = [0, 0, 0], shown = [-1, -1, -1];
  function measure() {
    dpr = Math.min(window.devicePixelRatio, 2); wide = window.innerWidth; high = viewHigh();
    // (only when it really changes: setting a canvas's size, even to the same, wipes it, and a phone sends a resize each
    // time Safari's bars move)
    const sw = Math.round(wide * dpr), sh = Math.round(high * dpr);
    if (surface.width !== sw || surface.height !== sh) { surface.width = sw; surface.height = sh; }
    frames.forEach((f, k) => { const b = f.getBoundingClientRect(); Object.assign(homes[k], { x: b.left, y: b.top + window.scrollY, w: b.width, h: b.height, round: parseFloat(getComputedStyle(f).borderTopLeftRadius) || 0 }); });
    // where along the page each shingle is laid: as its place comes up to LAND_AT in the window, the pictures a little
    // one after another from the left; the stretch ends as the last picture is whole (its joints closed)
    const at = tiles.map((t) => homes[t.k].y + (t.r + 0.5) * (homes[t.k].h / GRID.down) - high * LAND_AT + high * (0.02 * t.k + 0.02 * hash(t.n, 1)));
    from = STRETCH.start(); const last = Math.max(...at);
    span = Math.max(high, (last - from) / 0.92);
    done.fill(0);
    tiles.forEach((t, i) => {
      t.land = (at[i] - from) / span;
      t.emit = Math.max(0.01, Math.min(0.02 + 0.4 * hash(t.n, 2), t.land - DIVE - LIFT - 0.08));
      done[t.k] = Math.max(done[t.k], t.land);
    });
    tiles.sort((a, b) => b.land - a.land); // the last to be laid is drawn first: the ones in the air lie over the laid ones
    drawn = null; shown.fill(-1);
  }
  let from = 0, span = 1; // the stretch, in px down the page
  ScrollTrigger.addEventListener("refresh", measure);
  measure();

  function draw() {
    const scrolled = window.scrollY, s = (scrolled - from) / span;
    // each picture: the page's own comes in under the shingles as soon as all of them are laid, and takes over once their
    // joints have closed (so there is never a moment with neither)
    cards.forEach((card, k) => {
      const born = clamp01((s - done[k] - 0.03) / 0.05), laid = s >= done[k], state = laid ? born + 1 : 0;
      if (state !== shown[k]) {
        shown[k] = state; whole[k] = born; imgs[k].style.opacity = laid ? "1" : "0"; // (by opacity on a layer of its own, not visibility: showing it is then free)
        card.style.setProperty("--born", born.toFixed(3)); labels[k].style.opacity = born.toFixed(2);
      }
    });
    const busy = s > 0 && s < Math.max(...done) + 0.09;
    if (!busy) { if (drawn !== "empty") { pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, surface.width, surface.height); drawn = "empty"; } return; }
    drawn = s;
    pen.setTransform(1, 0, 0, 1, 0, 0); pen.clearRect(0, 0, surface.width, surface.height);
    const mouth = mouthNow();
    for (const t of tiles) {
      if (s <= t.emit || whole[t.k] >= 1) continue;
      const copy = copies[t.k]; if (!copy) continue;
      const home = homes[t.k], tw = home.w / GRID.across, th = home.h / GRID.down;
      const hx = home.x + (t.c + 0.5) * tw, hy = home.y - scrolled + (t.r + 0.5) * th;
      const u = clamp01((s - t.emit) / (t.land - t.emit));
      // out of the mouth into the gust, round and round in it, then down into its place (both moves of a fixed length,
      // however long it rides the gust in between)
      const out = smooth(t.emit, t.emit + LIFT, s), back = smooth(t.land - DIVE, t.land, s), turning = (1 - back);
      const swirl = s * TAU * (1.1 + 0.6 * t.eddy) + t.eddy * TAU, reach = high * (0.035 + 0.06 * t.eddy) * turning;
      // the gust: a wide eddy in the open sky over the sea, left of the blower and under the chapter's title, drifting left
      const wx = wide * (0.2 + 0.26 * t.out - 0.08 * s) + Math.cos(swirl) * reach * 1.6;
      const wy = high * (0.36 + 0.26 * t.up) + Math.sin(swirl) * reach;
      const x = (mouth.x + (wx - mouth.x) * out) * (1 - back) + hx * back;
      const y = (mouth.y + (wy - mouth.y) * out) * (1 - back) + hy * back - high * 0.14 * Math.sin(back * Math.PI) * (1 - back * 0.3);
      const angle = t.spin * TAU * 1.2 * turning + 0.25 * Math.sin(swirl * 1.7) * turning;
      const flip = Math.cos(t.flips * Math.PI * turning * turning + (1 - out) * Math.PI * 0.5), size = (0.5 + 0.6 * out) * (1 - back) + back;
      const settle = clamp01((s - t.land) / 0.03);
      pen.setTransform(dpr, 0, 0, dpr, 0, 0); pen.save();
      if (u >= 1) { pen.beginPath(); pen.roundRect(home.x, home.y - scrolled, home.w, home.h, home.round); pen.clip(); } // laid: cut to the frame's own corners
      pen.translate(x, y); pen.rotate(angle); pen.scale(size * Math.max(0.06, Math.abs(flip)), size);
      pen.globalAlpha = clamp01((s - t.emit) / 0.012);
      if (u < 1) { pen.fillStyle = "rgba(20, 12, 30, 0.22)"; pen.fillRect(-tw / 2 + 5 * turning, -th / 2 + 9 * turning, tw, th); } // its shadow, close under it as it is laid
      if (flip < 0) { pen.fillStyle = "#5b6170"; pen.fillRect(-tw / 2, -th / 2, tw, th); pen.fillStyle = "rgba(255, 255, 255, 0.08)"; pen.fillRect(-tw / 2, -th / 2, tw, th * 0.18); } // its back: dark slate
      else {
        pen.drawImage(copy, (t.c / GRID.across) * 720, (t.r / GRID.down) * 540, 720 / GRID.across, 540 / GRID.down, -tw / 2 - 0.4, -th / 2 - 0.4, tw + 0.8, th + 0.8);
      }
      pen.globalAlpha = (1 - settle) * 0.75; pen.strokeStyle = "#1a1220"; pen.lineWidth = 1.4; pen.strokeRect(-tw / 2, -th / 2, tw, th); // its joints, closing as the row is finished
      pen.restore();
    }
    pen.globalAlpha = 1;
  }
  gsap.ticker.add(draw);
  addEventListener("resize", measure);
}
