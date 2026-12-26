// The page's conductor. One stage held in place, one drawing surface, and the scenes that take turns on it
// as the page scrolls:
//   cover.js   Zeus over Los Angeles at night
//   storm.js   I, Storm Damage: Aeolus at dawn
//   leaks.js   II, Leaks & Gutters: Poseidon on a rainy morning
//   temple.js  III, Roof Replacement: the flight through Athena's temple at noon, and the roof that builds itself
//   solar.js   IV, Solar: Helios plugs the sun in, and lets it down
//   finale.js  the cover's night again, calm: Zeus sets his bolt on the roof, and the footer is printed on its shingles
//   change.js  the hole that burns from the cover into scene I, and a scene coming out from under a paper page
// The page itself is only empty lengths to scroll through (index.html); the scroll's position decides what
// the stage shows. Lenis smooths the scroll, GSAP's ScrollTrigger turns it into a number from 0 to 1.
import { viewHigh, PHONE } from "./view.js"; // first: the window's steady height, before anything measures by it
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import "lenis/dist/lenis.css";
import "./type.css";
import "./paper.css";
import "./over.css";
import "./aloft.css";
import { renderer, check, surfaceSize } from "./stage.js";
import { cover } from "./cover.js";
import { storm } from "./storm.js";
import { leaks } from "./leaks.js";
import { roof } from "./temple.js";
import { solar } from "./solar.js";
import { finale, LASTS } from "./finale.js";
import "./sunny.css";
import "./last.css";
import { drawChange, strikeAt, prepareChange, picturesArrived, setCentre, drawReveal, prepareScene, warmScene, drawDissolve, drawPlain } from "./change.js";
import { setUpPaper, setUpSay } from "./paper.js";
import { drawPaper, tearFrame } from "./tear.js";
import "./reroof.css";
import { setUpReroof } from "./reroof.js";
import { setUpSeal } from "./seal.js";
import { drawDeed } from "./deed.js";
import { setUpBooking } from "./book.js";
import { setUpGale } from "./gale.js";
import { setUpEntrance } from "./enter.js";
import "./gale.css";
import "./scale.css"; // the site's one type scale, over the single files
import "./phone.css"; // phones and touch: no tap flash, presses for fingers, the notch (stage 1 of the phone layout)
import "./ashika-type.css"; // the type by Ashika Lab's rules (html.ashika; ?classic shows the first type)
import "./phone-layout.css"; // last of all: a phone held upright gets its own places and sizes

gsap.registerPlugin(ScrollTrigger);
ScrollTrigger.config({ ignoreMobileResize: true }); // on a phone, Safari's bars coming and going is not a new layout
const asked = new URLSearchParams(location.search);
const scenes = [cover, storm, leaks, roof, solar, finale];
const stage = document.getElementById("stage");
const front = document.getElementById("front"); // the menu's level: the same size and place as the stage, over the paper pages
const last = document.getElementById("last"); // the last screen's words: the same size and place as the stage
const bar = document.getElementById("bar"); // the header across the top of the window

// ---- size: the stage covers the window and keeps 16:9
// It is measured by the window's steady height (view.js) and pinned to the window's top, so on a phone nothing
// moves or changes size when Safari's bars come and go; a resize that changes nothing is let go at once.
let W = 1, H = 1, sizedFor = "";
function resize() {
  const high = viewHigh(), key = `${window.innerWidth}x${high}`;
  if (key === sizedFor) return;
  sizedFor = key;
  W = Math.max(window.innerWidth, (high * 16) / 9);
  H = (W * 9) / 16;
  for (const level of [stage, front, last]) Object.assign(level.style, { width: `${W}px`, height: `${H}px`, marginLeft: `${-W / 2}px`, top: "0px", marginTop: `${(high - H) / 2}px` });
  renderer.setSize(W, H, false);
  renderer.getDrawingBufferSize(surfaceSize.value);
  // what the window cuts off the stage, top and bottom, and at its sides: type on these levels is placed from the window's
  // own edges with them (on a phone all of it: phone-layout.css)
  for (const level of [stage, front, last]) { level.style.setProperty("--crop-y", `${Math.max(0, (H - high) / 2)}px`); level.style.setProperty("--crop-x", `${Math.max(0, (W - window.innerWidth) / 2)}px`); }
  for (const s of scenes) s.resize(W, H);
}
window.addEventListener("resize", resize);
resize();

// ---- mouse: the view leans a little toward the pointer; nearer layers slide further
const pointer = { x: 0, y: 0 };
const eased = { x: 0, y: 0 };
window.addEventListener("pointermove", (e) => {
  if (e.pointerType === "touch") return; // a finger scrolling the page is not a pointer looking around: the view stays square
  pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
  pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
});

// ---- the scroll. One driver only: GSAP's ticker moves Lenis, and Lenis tells ScrollTrigger where the page is.
let seal = null; // the wax seal tossed onto the warranty (seal.js), once it has loaded
let entered = false; // has the entrance opened (below)
let byWheel = false; // was the page last moved by the wheel, or by a link
addEventListener("click", () => (byWheel = false), true);
const lenis = new Lenis({
  autoRaf: false, anchors: true,
  // while the wax seal is near (seal.js) the wheel moves the page more slowly: its step is walked along the page a
  // little at a time, each part at that place's own pace, so a hard flick slows there just as a gentle one does
  virtualScroll(step) {

    if (!entered) { if (step.event.cancelable) step.event.preventDefault(); return false; } // the page waits behind the entrance
    // on the journey (?journey, below) the fingers only start it: one swipe down and the page walks the whole route at the
    // route's own pace, however fast or slowly the fingers go on. A clear swipe up stops it and goes back while it lasts;
    // the small push the other way of fingers lifting off the trackpad does nothing.
    if (JOURNEY) {
      if (step.event.cancelable) step.event.preventDefault();
      if (step.deltaY > 0) { journeyUp = 0; if (performance.now() > journeyHeld) journeyPlaying = true; }
      else if (step.deltaY < 0) {
        journeyUp -= step.deltaY;
        if (journeyUp > 80) { journeyPlaying = false; journeyHeld = performance.now() + 300; }
      }
      return false;
    }
    byWheel = true;
    if (!seal || step.event.ctrlKey || !step.deltaY) return true;
    const way = Math.sign(step.deltaY); let left = Math.abs(step.deltaY), at = lenis.targetScroll;
    while (left > 0) { const part = Math.min(left, 24); at += way * part * seal.pace(at); left -= part; }
    step.deltaY = at - lenis.targetScroll;
    return true;
  },
});
lenis.on("scroll", ScrollTrigger.update);
let rafAt = 0;
gsap.ticker.add((time) => {
  // while the wax seal is near, a page that was flung hard is eased along no faster than the seal's ceiling there
  // (Lenis moves a share of the distance left at each frame; the share is made smaller, so it glides and never halts)
  const dt = Math.min(0.1, Math.max(0.001, time - rafAt)), far = Math.abs(lenis.targetScroll - lenis.animatedScroll), glide = lenis.animate;
  rafAt = time;
  if (seal && byWheel && glide?.lerp) {
    const most = seal.ceiling(lenis.animatedScroll) * dt, share = most / Math.max(1, far);
    glide.lerp = share < 1 ? Math.min(lenis.options.lerp, -Math.log(1 - share) / (60 * dt)) : lenis.options.lerp;
  }
  if (JOURNEY) walkRoute(Math.min(0.2, Math.max(0.001, time - journeyClock))); // its own clock: after a long frame it catches up rather than stalling
  journeyClock = time;
  lenis.raf(time * 1000);
});
gsap.ticker.lagSmoothing(0);
// a font that arrives late moves the words, so every place measured from them is measured again
document.fonts.ready.then(() => ScrollTrigger.refresh());
setUpBooking({ hold: () => lenis.stop(), letGo: () => lenis.start() });

// ---- the change from the cover into scene I, laid out along the scroll (p runs 0..1 over the length of #change-1)
//   0.00 - 0.12  the cover's name and sentence slide aside and go
//   0.01 - 0.20  the menu leaves the cover one line after another, travels to the window's left edge, every
//                line landing at 0.20 exactly, and stays
//                there for the rest of the page
//   0.02 - 0.20  the sky's two painted bolts each grow an arm toward the middle, with the scroll
//   0.20         the arms meet, exactly as the menu lands, and burst (the burst plays on the clock, not on the
//                scroll, so it can never freeze half lit)
//   0.02 - 0.20  Zeus throws himself forward with the scroll; his fingertip is where the arms meet
//   0.20 - 0.72  the hole burns open with the scroll: the cover sinks into its own lines, scene I lifts out of
//                its own lines into colour, and Aeolus and his wind build from crumbs of light (change.js)
//   from 0.30    scene I's title comes up from under the frame, over both scenes, and keeps travelling with the
//                scroll, past the end of the change, until it has left by the top (its own line, below)
const STRIKE_AT = 0.2, BURNT_BY = 0.72;
const change = { p: 0 };
const menu = document.querySelector("#type-cover .menu");
const links = gsap.utils.toArray("#type-cover .menu a");
// where the menu comes to rest: a short column at the window's left edge, a little below the middle.
// Measured from the window, not from the stage, because the stage is wider or taller than the window.
// Each line turns about its own top left corner (transform-origin 0 0, type.css) and is placed so that its name, not
// its picture, lands on the edge: the picture has folded away by then. (Measured before the line has moved:
// ScrollTrigger puts the timeline back to its start before it measures again.)
const ASHIKA = document.documentElement.classList.contains("ashika"); // the version set by Ashika Lab's typography: its menu names are small capitals, so they shrink less
const RAIL = { size: ASHIKA ? 1 : 0.82, left: () => (PHONE ? 8 : Math.max(18, window.innerWidth * 0.016)) }; // (on a phone close to the edge, the ruler thin: phone-layout.css)
// The ruler down the side (index.html #ruler): from under the header to near the window's foot, in four equal parts,
// one to a chapter. Each name lands just right of its chapter's long mark, centred on it.
const RULER = { top: () => Math.round(viewHigh() * (PHONE ? 0.12 : 0.14)), height: () => Math.round(viewHigh() * (PHONE ? 0.7 : 0.8)), parts: 4, label: 50 }; // (on a phone it ends above where Safari's bars come)
const markY = (i) => RULER.top() + (i * RULER.height()) / RULER.parts;
const railX = (i, el) => {
  const line = el.getBoundingClientRect(), name = el.querySelector(".title").getBoundingClientRect();
  return RAIL.left() + RULER.label - line.left - RAIL.size * (name.left - line.left);
};
const railY = (i, el) => {
  const line = el.getBoundingClientRect(), name = el.querySelector(".title").getBoundingClientRect();
  return markY(i) - line.top - RAIL.size * (name.top + name.height / 2 - line.top);
};
const ruler = document.getElementById("ruler"), rulerDraw = ruler.querySelector(".ruler-draw");
const rulerLit = ruler.querySelector(".lit"), rulerDim = ruler.querySelector(".dim"), needle = ruler.querySelector(".ruler-needle");
let rulerH = 0;
// the marks, drawn once for the window's height as a picture the ruler uses as its mask: a long mark at each part's top
// and at the foot, a middle mark at its half, a small one every tenth; all of them thick
function layRuler() {
  rulerH = RULER.height(); const per = 10, step = rulerH / RULER.parts / per; let marks = "", edges = "";
  for (let i = 0; i <= RULER.parts * per; i++) {
    const long = i % per === 0, middle = i % 5 === 0, w = long ? 32 : middle ? 20 : 12, th = long ? 4 : middle ? 3 : 2.5;
    const y = Math.min(rulerH - th, Math.max(0, Math.round(i * step * 2) / 2 - th / 2));
    marks += `<rect x="0" y="${y}" width="${w}" height="${th}"/>`;
    edges += `<rect x="0" y="${y - 1.5}" width="${w + 1.5}" height="${th + 3}"/>`; // the same mark a pixel and a half larger all round
  }
  const picture = (rects) => `url("data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="52" height="${rulerH}" viewBox="0 0 52 ${rulerH}">${rects}</svg>`)}")`;
  ruler.style.setProperty("--marks", picture(marks)); ruler.style.setProperty("--edges", picture(edges));
  Object.assign(rulerDraw.style, { left: `${RAIL.left()}px`, top: `${RULER.top()}px`, height: `${rulerH}px` });
  rulerAt = -1; // draw the pointer again
}
let rulerAt = -1, rulerNeedleY = 0;
const changeLine = gsap.timeline({
  // invalidateOnRefresh: the places measured above are measured again when the window changes size
  // (start and end in px of scroll, by the window's steady height: ScrollTrigger's own "top bottom" takes the height
  // with Safari's bars out, which on a phone is shorter than the vh the page is laid out in)
  scrollTrigger: {
    trigger: "#change-1", scrub: true, invalidateOnRefresh: true,
    start: () => document.getElementById("change-1").offsetTop - viewHigh(),
    end: () => { const c = document.getElementById("change-1"); return c.offsetTop + c.offsetHeight - viewHigh(); },
  },
})
  .to(change, { p: 1, duration: 1, ease: "none" }, 0)
  .to("#type-cover .name, #type-cover .trade, #type-cover .does", { autoAlpha: 0, xPercent: -8, duration: 0.12, ease: "power2.in" }, 0)
  // each god's name goes as its line sets off for the side (the house folds into the ruler meanwhile: cover.js, below)
  .to("#type-cover .menu small", { autoAlpha: 0, duration: 0.04, ease: "power1.in", stagger: 0.014 }, 0)
  // the ruler draws itself down the side from its top while the names travel, and is whole as they land
  .fromTo(rulerDraw, { clipPath: "inset(0% 0% 100% 0%)" }, { clipPath: "inset(0% 0% 0% 0%)", duration: STRIKE_AT - 0.07, ease: "power2.inOut" }, 0.07)
  ;
// The menu's four lines set off one after another but all land at the same instant, STRIKE_AT, and they are
// still gathering speed as they land: the landing and the burst are one moment.
links.forEach((link, i) => {
  const leaves = 0.01 + i * 0.014;
  changeLine.to(link, { x: () => railX(i, link), y: () => railY(i, link), scale: RAIL.size, duration: STRIKE_AT - leaves, ease: "power2.in" }, leaves);
});

// ---- scene I's type, on lines of its own, because it lives past the end of the change.
// The title travels straight through the frame at a steady 0.6 of the scroll's speed, never stopping: it comes up
// from under the frame when the hole is still small and leaves by the top a while after the change is done.
const changeLength = () => document.getElementById("change-1").offsetHeight;
const TITLE = { from: 0.3, below: 0.45, above: -1.02, speed: 0.6 }; // from: where along the change scene I's starts; below/above: in stage heights
function travel(title, startsAt) {
  gsap.fromTo(title, { y: () => TITLE.below * H }, {
    y: () => TITLE.above * H, ease: "none",
    scrollTrigger: {
      start: startsAt, end: () => startsAt() + ((TITLE.below - TITLE.above) * H) / TITLE.speed,
      scrub: true, invalidateOnRefresh: true,
    },
  });
}
travel("#type-storm .title", () => TITLE.from * changeLength());
// scene II's title sets off when the paper's foot is half way up the window
const reveal2 = document.getElementById("reveal-2");
travel("#type-leaks .title", () => reveal2.offsetTop - viewHigh() * 0.5);
// ---- chapter III. The painting behind chapter II's panel dissolves into the temple (change.js) while the panel is
// still scrolling away over it. The flight is already moving before the change is through, and goes on without a
// stop to the end of the page, the sentence coming up over its last stretch.
const leaksAfter = document.getElementById("leaks-after"), roofSay = document.getElementById("roof-say"), shade = document.getElementById("shade");
const riseFrom = () => leaksAfter.offsetTop - viewHigh() * 0.02; // where the chapter is measured from
// the change starts this much before it, and lasts this long (in windows). It is already under way when the foot of
// chapter II's panel comes into the window. Tied to the height of #leaks-after: move one, move the other.
const DISSOLVE = { before: 1.44, length: 2.4 };
const flyFrom = () => riseFrom() + viewHigh() * 0.5;
const flyTo = () => roofSay.offsetTop + roofSay.offsetHeight - viewHigh();
// How far along the flight the camera is (0..1). It is on its way from the first moment of the change: below 0 is the
// run-up, gathering speed from a third of the flight's own to all of it exactly where the flight begins, so nothing
// starts or stops there.
function flown(scroll) {
  const share = (scroll - flyStart) / (flyEnd - flyStart);
  // past the end the camera keeps drawing back, slower and slower, while the paper comes up over it
  if (share > 1) { const left = viewHigh() * 1.3 / (flyEnd - flyStart), x = Math.min(1, (share - 1) / left); return 1 + left * (x - 0.4 * x * x); }
  if (share >= 0) return share;
  const length = flyStart - (riseAt - viewHigh() * DISSOLVE.before), x = THREE.MathUtils.clamp((scroll - flyStart) / length + 1, 0, 1), SLOW = 0.35;
  return (length / (flyEnd - flyStart)) * (SLOW * x + ((1 - SLOW) * x * x) / 2 - (1 + SLOW) / 2);
}
let riseAt = riseFrom(), flyStart = flyFrom(), flyEnd = flyTo();
travel("#type-roof .title", () => riseFrom() + viewHigh() * 0.62);

// ---- chapter I's paper page (it scrolls up over the stage by itself; paper.js gives it its small movements)
// the sentence's three pictures fly out of Aeolus's blower: paper.js needs to know where its mouth is in the window
setUpSay(document.getElementById("storm"), () => ({
  x: (window.innerWidth - W) / 2 + storm.mouth.x * W,
  y: (viewHigh() - H) / 2 + storm.mouth.y * H,
}));
const paper = document.getElementById("paper-1");
setUpPaper(paper);
setUpGale(paper.querySelector(".gale"));
let paperTop = paper.offsetTop, paperEnd = paperTop + paper.offsetHeight; // where the paper starts and ends down the page; measured again whenever the page is laid out anew
let revealLength = reveal2.offsetHeight;
// chapter II has no paper page: its words and its panel scroll over the live painting. They rise into place and run the rain gauge the same way the paper's content does.
setUpPaper(document.getElementById("leaks-words"));
setUpPaper(document.getElementById("leaks-panel"));
// chapter III's paper page
const paper3 = document.getElementById("paper-3");
setUpReroof(paper3.querySelector(".pick"), (y) => lenis.scrollTo(y, { duration: 1.6 }));
drawDeed(paper3.querySelector(".deed svg"));
setUpSeal(paper3.querySelector(".deed")).then((made) => (seal = made), (why) => console.error("the seal did not load", why));
setUpPaper(paper3);
let paper3Top = paper3.offsetTop, paper3End = paper3Top + paper3.offsetHeight;
// ---- chapter IV. Helios comes out from under that paper's foot, first as lines, then in colour, as Poseidon did. His
// title sets off when the foot is half way up the window, and his own moves begin when most of the title has passed.
const SOLAR = 0.62; // windows of scrolling from the paper's end to the first of his moves
// His moves run this much faster along the scroll than they were made for, and the chapter is that much shorter
// solar.js keeps its own timings in the windows they were made in; the scroll is scaled into them here.
const SOLAR_PACE = 1.4;
travel("#type-solar .title", () => paper3.offsetTop + paper3.offsetHeight - viewHigh() * 0.5);
// ---- the finale. Helios's sun is an ember at the foot of the window, and from it the same burning hole opens that opened
// the page on the cover; inside it is the cover's night again, calm. `BURN` is where that starts, in windows of scrolling
// from chapter III's foot, and BURNS how long it takes. The lengths of #solar and #finale (index.html) end the page at BURN + LASTS (9.8 windows in all).
const BURN = SOLAR + (6.15 - SOLAR) / SOLAR_PACE, BURNS = 1.3, // (6.15 windows before the chapter was shortened; now about 4.57)
  nowhere = [new THREE.Vector2(), new THREE.Vector2()], coverHole = new THREE.Vector2(0.5, 0.5);
const awakeEl = document.querySelector("#solar [data-awake]"); let awakeWas = -1;
ScrollTrigger.addEventListener("refresh", () => {
  paperTop = paper.offsetTop; paperEnd = paperTop + paper.offsetHeight; revealLength = reveal2.offsetHeight;
  riseAt = riseFrom(); flyStart = flyFrom(); flyEnd = flyTo();
  paper3Top = paper3.offsetTop; paper3End = paper3Top + paper3.offsetHeight;
  seal?.measure();
  measureRuler();
  measureRoute();
});
// The ruler's four parts are the four chapters, each as long as the others on the rule whatever its length down the
// page. They are measured where the menu says the page enters each chapter (the same lines as .here below), and the
// last ends where the finale's hole takes the menu away.
const change1 = document.getElementById("change-1");
let rulerFrom = [0, 1, 2, 3, 4];
function measureRuler() {
  const vh = viewHigh();
  rulerFrom = [change1.offsetTop - vh + change1.offsetHeight * 0.5, paperEnd - vh * 0.55, riseAt + vh * 0.6, paper3End - vh * 0.55, paper3End + (BURN + 0.35 * BURNS) * vh];
  layRuler();
}
measureRuler();

// ---- the journey (?journey): a route down the page at a pace set for each part, for filming the site. One swipe down starts it and it walks the whole route by itself to the footer; what the fingers
// do after that changes nothing, except a clear swipe up, which stops it and goes back while it lasts.
// The route, in px of page a second: slower where the most happens (the cover's change, the shingles, the change into
// the temple, the seal), faster through the long stretches; about 29 seconds from the cover to the footer.
const JOURNEY = asked.has("journey");
const JOURNEY_PACE = 1.07; // all of it a little quicker
let journeyClock = 0;
let journeyUp = 0, journeyHeld = 0, journeyPlaying = false, journeySpeed = 0, journeyAt = 0, route = [[0, 700]];
function measureRoute() {
  const vh = viewHigh(), end = Math.max(1, document.documentElement.scrollHeight - vh);
  const holeDone = change1.offsetTop - vh + change1.offsetHeight * 0.74; // the cover's hole has burnt open
  route = [
    [0, 640],                         // the cover, its menu going aside, the burn
    [holeDone, 560],                  // chapter I: the title and the shingles in the gust
    [paperTop - vh * 0.85, 1050],     // (the shingles keep their time: it gathers speed only once the paper is in)
    [paperTop + vh * 0.15, 1850],     // chapter I's paper: the page takes the damage
    [paperEnd - vh * 0.7, 880],       // chapter II: Poseidon, his words, the gutter panel
    [riseAt - vh * DISSOLVE.before, 800],                          // the change into the temple begins
    [riseAt + vh * (DISSOLVE.length - DISSOLVE.before), 1050],     // and is done
    [riseAt + vh * (DISSOLVE.length - DISSOLVE.before + 1.6), 1500], // chapter III: the flight through the temple
    [paper3Top - vh * 0.3, 1450],     // its paper: the roofs, the years, the seal (slowed further by the seal itself)
    [paper3End - vh * 0.6, 960],      // chapter IV: Helios
    [paper3End + BURN * vh, 760],     // the finale
    [end, 760],
  ];
}
measureRoute();
function routeSpeed(at) {
  let k = 0; while (k < route.length - 2 && at >= route[k + 1][0]) k++;
  const [a, va] = route[k], [b, vb] = route[k + 1], u = Math.min(1, Math.max(0, (at - a) / Math.max(1, b - a)));
  return (va + (vb - va) * u * u * (3 - 2 * u)) * JOURNEY_PACE * (viewHigh() / 768) * (seal ? seal.pace(at) : 1); // the page is as long as the window is tall, so the pace follows it: the paces above were set at 768 (full screen took 35 s)
}
function walkRoute(dt) {
  if (!entered) return;
  const want = journeyPlaying ? 1 : performance.now() < journeyHeld ? -1 : 0;
  if (!want && Math.abs(journeySpeed) < 2) { journeySpeed = 0; journeyAt = lenis.animatedScroll; return; } // at rest: follow anything else that moved the page
  journeySpeed += (want * routeSpeed(journeyAt) - journeySpeed) * (1 - Math.exp(-dt * 5));
  journeyAt = Math.min(lenis.limit, Math.max(0, journeyAt + journeySpeed * dt));
  if (journeyAt >= lenis.limit) journeyPlaying = false;
  lenis.scrollTo(journeyAt, { immediate: true, force: true });
}
addEventListener("keydown", (e) => {
  if (!JOURNEY || e.target.closest?.("input, textarea, select, button, [contenteditable]")) return;
  if (["Space", "ArrowDown", "ArrowUp", "PageDown", "PageUp", "Home", "End"].includes(e.code)) e.preventDefault();
});
// where the pointer stands on the rule for a place on the page, from 0 at the top to 1 at the foot, and back
function rulerOf(scroll) {
  const b = rulerFrom; if (scroll <= b[0]) return 0; if (scroll >= b[4]) return 1;
  let k = 0; while (k < 3 && scroll >= b[k + 1]) k++;
  return (k + (scroll - b[k]) / (b[k + 1] - b[k])) / RULER.parts;
}
function pageOf(at) {
  const b = rulerFrom, k = Math.min(3, Math.max(0, Math.floor(at * RULER.parts))), f = Math.min(1, Math.max(0, at * RULER.parts - k));
  return b[k] + f * (b[k + 1] - b[k]);
}
// on the ruler the hidden names show, and a click takes the page to that place
rulerDraw.addEventListener("pointerenter", (e) => { if (e.pointerType !== "touch") menu.classList.add("peek"); }); // a finger has no hover
rulerDraw.addEventListener("pointerleave", () => menu.classList.remove("peek"));
rulerDraw.addEventListener("click", (e) => {
  const box = rulerDraw.getBoundingClientRect();
  lenis.scrollTo(pageOf((e.clientY - box.top) / box.height), { duration: 1.8 });
});
// the live counts in chapter III's words: what is on the roof at this moment (six nails to a shingle)
const counts = gsap.utils.toArray("#roof [data-count]").map((el) => ({ el, of: el.dataset.count, was: -1 }));
function count() {
  const on = roof.tally();
  on.nails = on.shingles * 6;
  for (const c of counts) if (on[c.of] !== c.was) { c.was = on[c.of]; c.el.textContent = c.was.toLocaleString("en-US"); }
}
const rulerPaper = [null, null, null, null], PAPER_VARS = ["--a1", "--b1", "--a3", "--b3"]; // the paper pages' top and foot on the ruler, as last written
let shadeCut = null; // where the shade behind the menu is cut off by chapter III's paper, in px from the window's top
const linkRests = () => links.map((_, i) => markY(i));

// an old link to scene I (?scene=1) opens the page already there
if (asked.get("scene") === "1") lenis.scrollTo("#storm", { immediate: true, force: true });

// ---- the entrance (#enter in index.html): the name and a thread of light, while every scene of the page is loaded and made
// ready behind it, so that nothing is left to build once it opens (the page used to open after the first two scenes, and
// stuttered for its first two seconds while it built the rest). On a slow line it does not wait for them all: it opens
// after 8 seconds if the first two are ready, after 14 in any case, and the others are warmed gently (warmScene).
let coverLoaded = false, stormLoaded = false, prepared = false, leaksLoaded = false, leaksPrepared = false, roofLoaded = false, roofPrepared = false, solarLoaded = false, solarPrepared = false, finaleLoaded = false, finalePrepared = false;
cover.ready.then(() => (coverLoaded = true));
storm.ready.then(() => (stormLoaded = true));
leaks.ready.then(() => (leaksLoaded = true));
solar.ready.then(() => (solarLoaded = true));
finale.ready.then(() => (finaleLoaded = true));
roof.ready.then(() => (roofLoaded = true));
// the scenes further down are warmed first, a little to each frame (change.js), unless the page is already near them
const warmed = new Map();
function isWarm(part, startsAt) {
  const near = () => !entered || lenis.targetScroll > startsAt() - viewHigh() * 2.5;
  if (!warmed.has(part)) { warmed.set(part, false); warmScene(renderer, part, near).catch((why) => console.error(why)).then(() => warmed.set(part, true)); }
  return warmed.get(part) || near();
}
const show = () => { stage.classList.add("ready"); front.classList.add("ready"); bar.classList.add("ready"); };
const entranceView = setUpEntrance(document.getElementById("enter")); let come = 0; // the roof blueprint (enter.js)
function open() {
  if (entered) return; entered = true; show(); entranceView.open();
  // the house: the opening's roof is its roof; as the dark burns away its walls come down, and its words come in
  gsap.to(cover.house, { walls: 2, duration: 1.9, delay: 0.75, ease: "power2.inOut" });
  setTimeout(() => cover.typeLayer.classList.add("standing"), 1500);
}
setTimeout(open, 14000);
function entrance() { // once a frame until it has opened
  const steps = [coverLoaded, stormLoaded, leaksLoaded, roofLoaded, solarLoaded, finaleLoaded, prepared, leaksPrepared, roofPrepared, solarPrepared, finalePrepared], done = steps.filter(Boolean).length;
  if (done > come) { come = done; entranceView.progress(done / steps.length); }
  if (done === steps.length || (prepared && performance.now() > 8000)) open();
}

const TEAR_REACH = 0.46; // how far the torn edges and their light reach from the paper's straight top and foot, in window heights
const coveredAt = { scroll: -1, w: 0, h: 0 }; // where the page was when the covering paper was last drawn
const timer = new THREE.Timer();
timer.connect(document);
let barAway = false, barTurn = 0; // the header: is it away, and where the page last turned round
let struckAt = -100, wasBefore = true;
// drawn from GSAP's ticker, after Lenis has moved the page in the same frame, so the picture never trails the scroll
gsap.ticker.add(() => {
  timer.update();
  const delta = timer.getDelta();
  const t = check.time ?? timer.getElapsed();
  eased.x = THREE.MathUtils.damp(eased.x, pointer.x, 3.8, delta);
  eased.y = THREE.MathUtils.damp(eased.y, pointer.y, 3.8, delta);

  if (!entered) entrance();
  tearFrame(t, W, H);
  if (check.p !== null) changeLine.progress(check.p); // held for checking: the type follows too
  const p = change.p;
  // the house folds flat onto the ruler's line as the menu leaves for the side, and lands with it (cover.js)
  cover.house.fold = THREE.MathUtils.smoothstep(p, 0.0, STRIKE_AT);
  cover.house.rail.x = RAIL.left() + (W - window.innerWidth) / 2;
  cover.house.rail.top = RULER.top() + (H - viewHigh()) / 2; cover.house.rail.bottom = cover.house.rail.top + RULER.height();
  // the paper: where its torn edge stands in the window now. Each menu line turns to ink as the edge passes it,
  // and once the paper covers the whole window the paintings under it are no longer drawn at all.
  const vh = viewHigh();
  const edge = paperTop - lenis.scroll, foot = paperEnd - lenis.scroll; // the paper's top and its foot, in the window
  const edge3 = paper3Top - lenis.scroll, foot3 = paper3End - lenis.scroll; // and chapter III's paper
  const onPaper = (y, above, below) => ((edge - above < y && foot + below > y) || (edge3 - above < y && foot3 + below > y));
  linkRests().forEach((y, i) => links[i].classList.toggle("on-paper", onPaper(y, vh * 0.05, vh * 0.05)));
  const burnt = (-foot3 / vh - BURN) / BURNS; // how far the finale's hole has come
  bar.classList.toggle("on-paper", onPaper(vh * 0.045, vh * 0.015, -vh * 0.015) || (foot3 < vh * 0.045 && burnt < 0 && solar.dusk() < 0.42)); // (and on the golden sky, until the evening)
  // the header steps away while the page scrolls down, so nothing runs into it, and comes back on the way up; it stays
  // at the very top and on the last screen
  if (lenis.scroll > barTurn && !barAway) { if (lenis.scroll - barTurn > 70) { barAway = true; barTurn = lenis.scroll; } }
  else if (lenis.scroll < barTurn && barAway) { if (barTurn - lenis.scroll > 70) { barAway = false; barTurn = lenis.scroll; } }
  else barTurn = lenis.scroll;
  bar.classList.toggle("away", barAway && lenis.scroll > vh * 0.12 && burnt < 1);
  bar.classList.toggle("at-cover", lenis.scroll < vh * 0.25); // on the cover the trade under the name is left out: Zeus's bolt is there
  const fourth = foot3 < vh * 0.55; // the page is in chapter IV
  const third = lenis.scroll > riseAt + vh * 0.6 && !fourth; // in chapter III
  const second = foot < vh * 0.55 && !third && !fourth; // in chapter II
  links[0].classList.toggle("here", p > 0.5 && !second && !third && !fourth); // the menu marks the chapter the page is in
  links[1].classList.toggle("here", second);
  links[2].classList.toggle("here", third);
  menu.classList.toggle("in-temple", third);
  links[3].classList.toggle("here", fourth);
  menu.classList.toggle("over-city", fourth);
  menu.classList.toggle("gone", burnt > 0.35); finale.show(finalePrepared && burnt >= 1);
  // the ruler: the pointer and the lit marks follow the page, and the marks turn to ink where the paper lies under them
  ruler.classList.toggle("gone", burnt > 0.35);
  const at = Math.round(rulerOf(lenis.scroll) * rulerH * 2) / 2;
  if (at !== rulerAt) {
    rulerAt = at; needle.style.transform = `translateY(${at}px)`;
    rulerNeedleY = RULER.top() + at;
    rulerLit.style.clipPath = `inset(0px 0px ${rulerH - at}px 0px)`; rulerDim.style.clipPath = `inset(${at}px 0px 0px 0px)`;
  }
  const top = RULER.top(), inRule = (y) => Math.round(Math.max(-9, Math.min(rulerH + 9, y - top)));
  const papers = [inRule(edge), inRule(foot), inRule(edge3), inRule(foot3)];
  papers.forEach((v, i) => { if (v !== rulerPaper[i]) { rulerPaper[i] = v; ruler.style.setProperty(PAPER_VARS[i], `${v}px`); } });
  needle.classList.toggle("on-paper", onPaper(rulerNeedleY, 0, 0));
  // the soft dark behind the menu and the header in chapter III comes in with the scroll, over most of a window, and
  // not on the clock at one moment: nothing may switch while the change turns into the flight
  // (and the chapter's paper pushes it up and out: it must not dirty the parchment)
  shade.style.opacity = THREE.MathUtils.smoothstep((lenis.scroll - riseAt) / vh, 0.05, 1.0).toFixed(3);
  const cut = Math.round(Math.max(-0.2, Math.min(1.3, edge3 / vh)) * vh);
  if (cut !== shadeCut) { shadeCut = cut; shade.style.setProperty("--cut", `${cut}px`); }
  // (set before the paper's early return below, so a page opened or reloaded further down still gets it)
  menu.classList.toggle("aside", p > 0.19);
  menu.classList.toggle("settled", p > 0.5); // from here on only the chapter the page is in shows its name
  // scene II is made ready, unseen, as soon as it has loaded and the first two are ready
  if (prepared && !leaksPrepared && leaksLoaded && picturesArrived(leaks.scene) && isWarm(leaks, () => paperEnd)) {
    leaksPrepared = true;
    leaks.update({ t, delta, eased, W, H });
    prepareScene(renderer, leaks); // the frame is drawn over again just below
  }
  // and then scene III, one heavy thing at a time
  else if (leaksPrepared && !roofPrepared && roofLoaded && isWarm(roof, () => riseAt)) {
    roofPrepared = true;
    roof.update({ t, delta, eased, W, H, fly: 0 });
    prepareScene(renderer, roof);
  }
  // and scene IV, the last and the largest
  else if (roofPrepared && !solarPrepared && solarLoaded && isWarm(solar, () => paper3End)) {
    solarPrepared = true;
    solar.update({ t, delta, eased, W, H, s: 0 });
    prepareScene(renderer, solar);
    coveredAt.scroll = -1; // (a paper covering the window must be drawn again after this)
  }
  else if (solarPrepared && !finalePrepared && finaleLoaded && isWarm(finale, () => paper3End + vh * BURN)) {
    finalePrepared = true;
    finale.update({ t, delta, eased, W, H, f: 0 });
    prepareScene(renderer, finale);
    coveredAt.scroll = -1;
  }
  // The paper itself is drawn on the stage, over the paintings, with its torn edges (tear.js); the page's paper
  // content is see-through over it. Its edges (with their gold light) stray up to about 0.46 of the window's height
  // from the paper's own top and foot, hence the margins below (TEAR_REACH).
  const paperOver = () => drawPaper(renderer, { top: edge / vh, foot: foot / vh });
  // Once the paper covers the window the paintings under it change over: when its foot comes up, it is scene II
  // that comes out from under it, first as its own lines, then in colour, and Poseidon tips his urn as it goes.
  // chapter III: first Poseidon's scene dissolves into the temple, then the flight has the stage to itself
  const done = (lenis.scroll - riseAt) / vh / DISSOLVE.length + DISSOLVE.before / DISSOLVE.length;
  if (prepared && roofPrepared && done > 0) {
    const paper3Over = () => drawPaper(renderer, { top: edge3 / vh, foot: foot3 / vh });
    // chapter IV, once the paper's foot comes up
    if (solarPrepared && foot3 < vh * (1 + TEAR_REACH)) {
      coveredAt.scroll = -1;
      if (finalePrepared && burnt > 0) { // the finale
        finale.update({ t, delta, eased, W, H, f: burnt * BURNS });
        if (burnt >= 1) { drawPlain(renderer, finale); return; }
        solar.update({ t, delta, eased, W, H, s: (-foot3 / vh - SOLAR) * SOLAR_PACE });
        setCentre(solar.ember.x, solar.ember.y);
        drawChange(renderer, solar, finale, { open: burnt, strike: 0, grow: 1, since: 100, tips: nowhere, t, full: 2.2 });
        return;
      }
      solar.update({ t, delta, eased, W, H, s: (-foot3 / vh - SOLAR) * SOLAR_PACE });
      drawReveal(renderer, solar, foot3 / vh);
      if (foot3 > -vh * TEAR_REACH) paper3Over();
      const awake = solar.awake(); if (awake !== awakeWas) { awakeWas = awake; awakeEl.textContent = awake.toLocaleString("en-US"); }
      return;
    }
    if (edge3 < -vh * TEAR_REACH) { // it covers the window: drawn again only when the page moves, as with chapter I's
      const still = Math.abs(lenis.scroll - coveredAt.scroll) < 0.25 && coveredAt.w === W && coveredAt.h === vh;
      if (still) return;
      coveredAt.scroll = lenis.scroll; coveredAt.w = W; coveredAt.h = vh;
      renderer.autoClear = false; renderer.clear(true, true, true);
      paper3Over();
      return;
    }
    coveredAt.scroll = -1;
    roof.update({ t, delta, eased, W, H, fly: flown(lenis.scroll) });
    count();
    if (done < 1) {
      leaks.update({ t, delta, eased, W, H, pour: 1 });
      drawDissolve(renderer, leaks, roof, done);
    } else drawPlain(renderer, roof);
    if (edge3 < vh * (1 + TEAR_REACH)) paper3Over();
    return;
  }
  if (prepared && edge < -vh * TEAR_REACH) {
    // While the paper covers the whole window nothing on it moves by itself (its torn edges are off the window),
    // so it is drawn again only when the page has moved or the window changed size.
    if (foot > vh * (1 + TEAR_REACH)) {
      const still = Math.abs(lenis.scroll - coveredAt.scroll) < 0.25 && coveredAt.w === W && coveredAt.h === vh;
      if (still) return;
      coveredAt.scroll = lenis.scroll; coveredAt.w = W; coveredAt.h = vh;
    } else coveredAt.scroll = -1;
    if (foot < vh * (1 + TEAR_REACH) && leaksPrepared) {
      const pour = THREE.MathUtils.smoothstep((lenis.scroll - paperEnd + vh * 0.4) / revealLength, 0, 1);
      leaks.update({ t, delta, eased, W, H, pour });
      drawReveal(renderer, leaks, foot / vh);
    } else {
      renderer.autoClear = false;
      renderer.clear(true, true, true); // the paper covers the window: nothing under it is drawn
    }
    if (foot > -vh * TEAR_REACH) paperOver();
    return;
  }
  coveredAt.scroll = -1;
  const before = p < STRIKE_AT;
  if (wasBefore && !before) struckAt = timer.getElapsed(); // crossed the line going down the page: the bolt falls
  wasBefore = before;
  const strike = check.strike ?? strikeAt(timer.getElapsed() - struckAt);
  const open = THREE.MathUtils.clamp((p - STRIKE_AT) / (BURNT_BY - STRIKE_AT), 0, 1);
  const reach = THREE.MathUtils.clamp((p - 0.02) / (STRIKE_AT - 0.02), 0, 1);
  const grow = check.grow ?? reach * reach * (3 - 2 * reach) * (0.25 + 0.75 * reach); // slow to leave the clouds, quick to close
  const since = timer.getElapsed() - struckAt;
  const lunge = reach * reach * (3 - 2 * reach);

  if (!prepared && coverLoaded && stormLoaded && picturesArrived(storm.scene) && picturesArrived(cover.scene)) {
    prepared = true;
    cover.update({ t, delta, eased, W, H });
    storm.update({ t, delta, eased, W, H });
    prepareChange(renderer, cover, storm);
    drawPaper(renderer, { top: 5, foot: 6 }); // builds the paper's shader now, unseen (it lies below the window)
    return;
  }
  const frame = { t, delta, eased, W, H, strike, lunge, charge: grow > 0 && grow < 1 ? 0.55 + 0.45 * grow : 0 };
  if (open < 1) cover.update(frame);
  if (open > 0) storm.update(frame);
  const began = performance.now();
  // the hole opens at Zeus's fingertip: followed until the arms meet there, then held where it was
  if (before) coverHole.set(cover.fingertip.x + 0.012, cover.fingertip.y - 0.006);
  setCentre(coverHole.x, coverHole.y); // (the finale's hole has a centre of its own)
  drawChange(renderer, cover, storm, { open, strike, grow, since, tips: cover.tips, t });
  if (edge < vh * (1 + TEAR_REACH)) paperOver(); // the paper coming up over scene I
  check.longest = Math.max(check.longest, performance.now() - began); // the slowest drawing of a frame so far, in ms
});
