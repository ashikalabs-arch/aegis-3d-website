// Chapter III's paper page: one drawn house whose roof is changed as the page scrolls.
// The house is held in the window (position: sticky) while the page scrolls past it. Over each stretch the roof that
// is on comes off from the ridge down, as far as the bare boards, and right behind it the next one is laid from the
// eaves up, piece by piece: the order a real crew works in, and Athena's rule from the flight ("down to the wood").
// Everything is worked out from the scroll's position alone, so scrolling back takes the new roof off again.
// The layers are all WIDE x HIGH and drawn at 0,0.
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { viewHigh } from "./view.js";

const WIDE = 1800, HIGH = 1012, S = WIDE / 1600;
const TOP = Math.floor(350 * S), FOOT = Math.ceil(518 * S);   // the roof's ridge and eaves in the picture
const RIDGE = [298 * S, 1303 * S], EAVES = [159 * S, 1442 * S]; // where its two ends are, at the ridge and at the eaves
// how each roof is cut into pieces: in rows of tiles, or (metal) in panels that run from the ridge to the eaves
const ROOFS = [
  { name: "shingle", rows: 18, across: 40 },
  { name: "metal", panels: 28 },
  { name: "clay", rows: 14, across: 46 },
  { name: "slate", rows: 17, across: 44 },
];
const hash = (a, b) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const clamp = (x) => Math.min(1, Math.max(0, x));
const HOLD = 0.16; // the share of each stretch in which a finished roof is left to be looked at

const loadImage = (src) => new Promise((done) => { const im = new Image(); im.onload = () => done(im); im.onerror = () => done(null); im.src = src; });

function cut(roof) {
  const pieces = [];
  if (roof.panels) {
    for (let k = 0; k < roof.panels; k++) {
      const a = k / roof.panels, b = (k + 1) / roof.panels, at = (u, [l, r]) => l + (r - l) * u;
      const shape = [[at(a, RIDGE), TOP], [at(b, RIDGE), TOP], [at(b, EAVES), FOOT], [at(a, EAVES), FOOT]];
      pieces.push({ shape, x: Math.min(shape[0][0], shape[3][0]), y: TOP, w: Math.max(shape[1][0], shape[2][0]) - Math.min(shape[0][0], shape[3][0]), h: FOOT - TOP, laid: a * 0.94 + hash(k, 3) * 0.03, taken: a * 0.9 + hash(k, 5) * 0.06, dice: hash(k, 1) });
    }
    return pieces;
  }
  for (let r = 0; r < roof.rows; r++) {
    const y0 = Math.round(TOP + ((FOOT - TOP) * r) / roof.rows), y1 = Math.round(TOP + ((FOOT - TOP) * (r + 1)) / roof.rows), up = 1 - (r + 0.5) / roof.rows;
    let x0 = Math.floor(EAVES[0]);
    const end = Math.ceil(EAVES[1]), wide = (end - x0) / roof.across;
    for (let k = 0; k <= roof.across; k++) { // rows broken like brickwork, so a front never shows one straight joint
      const x1 = Math.min(end, Math.round(EAVES[0] + wide * (k + (r % 2 ? 1 : 0.5))));
      if (x1 <= x0) continue;
      const side = Math.abs((k / roof.across) * 2 - 1); // the middle of a row goes first
      pieces.push({ x: x0, y: y0, w: x1 - x0, h: y1 - y0, laid: up * 0.86 + side * 0.05 + hash(r, k) * 0.08, taken: (1 - up) * 0.84 + side * 0.05 + hash(k, r) * 0.1, dice: hash(r + 7, k) });
      x0 = x1;
    }
  }
  return pieces;
}

export function setUpReroof(section, scrollTo) {
  const canvas = section.querySelector("canvas"), pen = canvas.getContext("2d");
  const names = [...section.querySelectorAll(".roofs a")], notes = [...section.querySelectorAll(".roof-note")];
  const cuts = ROOFS.map(cut);
  let images = null, chimney = null, deck = null, drawnAt = -1, shown = -1, at = 0;
  canvas.width = WIDE; canvas.height = HIGH;

  const still = (im, p) => {
    if (!p.shape) return pen.drawImage(im, p.x, p.y, p.w, p.h, p.x, p.y, p.w, p.h);
    pen.save(); outline(p.shape); pen.clip(); pen.drawImage(im, 0, 0); pen.restore();
  };
  const outline = (shape) => { pen.beginPath(); shape.forEach(([x, y], i) => (i ? pen.lineTo(x, y) : pen.moveTo(x, y))); pen.closePath(); };
  // a piece in the air: moved, turned and sized about its own middle
  const flying = (im, p, dx, dy, turn, size, alpha) => {
    pen.save();
    const cx = p.x + p.w / 2, cy = p.y + p.h / 2;
    pen.globalAlpha = alpha; pen.translate(cx + dx, cy + dy); pen.rotate(turn); pen.scale(size, size); pen.translate(-cx, -cy);
    still(im, p); pen.restore();
  };

  function draw(place) { // 0..3: which roof is on, and how far the change to the next one has come
    const from = Math.min(ROOFS.length - 2, Math.floor(place)), u = clamp((place - from - HOLD / 2) / (1 - HOLD));
    pen.clearRect(0, 0, WIDE, HIGH);
    if (u <= 0 || u >= 1) pen.drawImage(images[u <= 0 ? from : from + 1], 0, 0);
    else {
      pen.drawImage(deck, 0, 0);
      const off = u / 0.62, on = (u - 0.26) / 0.74; // the old one is off at 62% of the way; the new one starts at 26%
      const FALL = 0.2, LAND = 0.16;
      const loose = [], coming = [];
      for (const p of cuts[from]) { const k = (off * (1 + FALL) - p.taken) / FALL; if (k <= 0) still(images[from], p); else if (k < 1) loose.push([p, k]); }
      for (const p of cuts[from + 1]) { const k = (on * (1 + LAND) - p.laid) / LAND; if (k >= 1) still(images[from + 1], p); else if (k > 0) coming.push([p, k]); }
      for (const [p, k] of coming) { // down from above the house into its place, turning straight as it comes
        const e = 1 - Math.pow(1 - k, 3), left = 1 - e;
        if (p.shape) flying(images[from + 1], p, left * 60, -left * 330, left * 0.12 * (p.dice - 0.3), 1 + left * 0.1, clamp(k * 5));
        else flying(images[from + 1], p, left * (p.dice - 0.5) * 340, -left * (190 + p.dice * 240), left * (p.dice - 0.5) * 5, 1 + left * 0.9, clamp(k * 5));
      }
      for (const [p, k] of loose) { // lifted off the boards, then dropped past the gutter
        const side = p.dice - 0.5, lift = Math.sin(Math.min(1, k * 2.2) * Math.PI) * 46;
        if (p.shape) flying(images[from], p, side * 60 * k, -lift * 1.4 + k * k * 520, side * 0.5 * k, 1, clamp((1 - k) * 2.4));
        else flying(images[from], p, side * 260 * k, -lift * (0.6 + p.dice) + k * k * 560, side * 7 * k, 1 + 0.35 * k, clamp((1 - k) * 2.4));
      }
    }
    pen.drawImage(chimney, 0, 0);
  }
  function show(place) {
    at = place;
    const now = Math.min(ROOFS.length - 1, Math.floor(place + 0.58)); // the words change as the next roof starts to be laid
    if (now !== shown) { shown = now; names.forEach((a, i) => a.classList.toggle("on", i === now)); notes.forEach((n, i) => n.classList.toggle("on", i === now)); }
    if (!images || Math.abs(place - drawnAt) < 0.0004) return;
    drawnAt = place; draw(place);
  }
  Promise.all([...ROOFS.map((r) => r.name), "deck"].map((n) => loadImage(`/img/paper-roof-${n}.webp`)).concat(loadImage("/img/paper-chimney.webp"))).then((all) => {
    if (all.includes(null)) return; // a layer did not arrive: the house keeps the roof it was drawn with
    chimney = all.pop(); deck = all.pop(); images = all; show(at);
  });

  const trigger = ScrollTrigger.create({ trigger: section, start: "top top", end: () => section.getBoundingClientRect().bottom + window.scrollY - viewHigh() /* by the steady height: view.js */, scrub: true, onUpdate: (self) => show(self.progress * (ROOFS.length - 1)), onRefresh: (self) => show(self.progress * (ROOFS.length - 1)) });
  names.forEach((a, i) => a.addEventListener("click", (e) => {
    e.preventDefault(); e.stopPropagation(); // (Lenis would answer the link too)
    scrollTo(trigger.start + ((trigger.end - trigger.start) * i) / (ROOFS.length - 1));
  }));
}
