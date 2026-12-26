// The entrance: "the roof blueprint".
//   1. on the night's dark, thin drafting lines draw themselves: the eave line and the centre line, the roof's two
//      slopes run on across the window, the wall lines, a compass circle through the eaves, the pitch marked at an eave;
//   2. over the name a roof's outline draws itself as the page loads: up one slope, over the ridge, down the other.
//      That is the loading meter;
//   3. when the roof closes, a spark at its ridge, and the dark burns open from there with an ember edge, onto the cover.
// Everything is drawn for the window's own size. The burn is a 2D canvas: the dark with a ragged hole cut in it.
const NS = "http://www.w3.org/2000/svg";
const PITCH = (24 * Math.PI) / 180; // the roof's pitch
const BURN_MS = 1500, SPARK_MS = 320;

export function setUpEntrance(root) {
  const svg = root.querySelector("svg.plan"), roof = svg.querySelector(".roof"), dark = root.querySelector("canvas.dark");
  const pen = dark.getContext("2d");
  let W = 1, H = 1, apex = { x: 0, y: 0 }, shown = 0, opening = false;

  function line(cls, d, delay, extra = {}) {
    const p = document.createElementNS(NS, "path");
    p.setAttribute("d", d); p.setAttribute("pathLength", "1"); p.setAttribute("class", cls);
    p.style.setProperty("--d", `${delay}s`);
    for (const [k, v] of Object.entries(extra)) p.setAttribute(k, v);
    svg.insertBefore(p, roof);
    return p;
  }
  function draw() {
    W = window.innerWidth; H = window.innerHeight;
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.querySelectorAll("path:not(.roof), circle, text").forEach((e) => e.remove());
    // the name stands exactly where the cover's own name will be, so when the dark burns away it stays where it is
    // and the painting comes in round it; the roof is drawn over it
    const cover = document.querySelector("#type-cover .name"), box = cover?.getBoundingClientRect();
    const has = box && box.width > 0 && box.top > H * 0.12 && box.top < H * 0.7;
    const nameX = has ? box.left + box.width / 2 : W / 2, nameTop = has ? box.top : H * 0.5;
    if (has) { const cs = getComputedStyle(cover); root.style.setProperty("--name-size", cs.fontSize); root.style.setProperty("--name-left", `${box.left}px`); }
    root.classList.toggle("on-cover", !!has);
    // the roof is the cover's house's roof (cover.js, HOUSE; its box is #type-cover .house): the same eaves, the same
    // ridge, so that when the dark burns away the house goes on standing where its roof was drawn
    const house = document.querySelector("#type-cover .house")?.getBoundingClientRect();
    const onHouse = has && house && house.width > 0;
    const cx = onHouse ? house.left + house.width / 2 : nameX, eave = onHouse ? house.top : nameTop - H * 0.045;
    const half = onHouse ? house.width / 2 : Math.min(W * 0.17, H * 0.36), rise = half * Math.tan(PITCH);
    apex = { x: cx, y: eave - rise };
    const L = { x: cx - half, y: eave }, R = { x: cx + half, y: eave };
    const far = Math.max(W, H) * 2, run = (a, b, k) => ({ x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k });
    // the construction, in the order it is drawn
    line("guide dashed", `M${-far} ${eave}H${far}`, 0.0); // the eave line
    line("guide dashed", `M${cx} ${-far}V${far}`, 0.12); // the centre line, through the ridge
    for (const [a, b] of [[L, apex], [R, apex]]) { const s = run(b, a, -far / half), e = run(a, b, -far / half); line("guide", `M${e.x} ${e.y}L${s.x} ${s.y}`, 0.24); } // the slopes, run on
    line("guide", `M${L.x} ${-far}V${far}`, 0.36); line("guide", `M${R.x} ${-far}V${far}`, 0.36); // the walls
    const r = half / Math.cos(PITCH); // the rafter's length: a compass from the ridge through both eaves
    line("guide faint", `M${cx - r} ${apex.y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`, 0.48);
    line("guide faint", `M${L.x} ${eave}a${half} ${half} 0 0 0 ${2 * half} 0`, 0.58); // and from the eave's middle, under it
    const foot = eave + H * 0.17; line("guide dashed", `M${-far} ${foot}H${far}`, 0.66); // where the name stands
    const ar = Math.min(W, H) * 0.075, ax = L.x + ar, ay = eave, bx = L.x + ar * Math.cos(PITCH), by = eave - ar * Math.sin(PITCH);
    line("guide mark", `M${ax} ${ay}A${ar} ${ar} 0 0 0 ${bx} ${by}`, 0.78); // the pitch, at the left eave
    const t = document.createElementNS(NS, "text"); t.setAttribute("x", `${L.x + ar * 1.12}`); t.setAttribute("y", `${eave - ar * 0.2}`); t.setAttribute("class", "pitch"); t.textContent = "24°"; svg.insertBefore(t, roof);
    for (const [x, y] of [[L.x, eave], [R.x, eave], [apex.x, apex.y]]) { // small crosses at the three corners of the roof
      const k = Math.min(W, H) * 0.012; line("guide mark", `M${x - k} ${y}H${x + k}M${x} ${y - k}V${y + k}`, 0.9);
    }
    roof.setAttribute("d", `M${L.x} ${L.y}L${apex.x} ${apex.y}L${R.x} ${R.y}`);
    root.style.setProperty("--name-top", `${nameTop}px`);
    root.style.setProperty("--apex-x", `${apex.x}px`); root.style.setProperty("--apex-y", `${apex.y}px`);
    dark.width = Math.round(W * Math.min(2, window.devicePixelRatio)); dark.height = Math.round(H * Math.min(2, window.devicePixelRatio));
    if (!opening) { paintDark(0, 0); root.classList.add("drawn"); }
  }

  // the dark, with a ragged hole burnt in it around the ridge (r in px; 0 = whole)
  const hash = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  const wobble = (a, t) => { let s = 0, amp = 1, f = 3; for (let o = 0; o < 4; o++) { const n = a * f + o * 17 + t * (0.6 + o * 0.4); const i = Math.floor(n), u = n - i, w = u * u * (3 - 2 * u); s += amp * (hash(i + o * 31) * (1 - w) + hash(i + 1 + o * 31) * w - 0.5); amp *= 0.5; f *= 2.1; } return s; };
  function paintDark(radius, t) {
    const k = dark.width / W; pen.setTransform(k, 0, 0, k, 0, 0);
    pen.globalCompositeOperation = "source-over"; pen.clearRect(0, 0, W, H);
    pen.fillStyle = "#0a1216"; pen.fillRect(0, 0, W, H);
    if (radius <= 0) return;
    const pts = [], N = 960;
    for (let i = 0; i < N; i++) {
      const a = (i / N) * Math.PI * 2, u = i / N;
      // big slow bays and headlands, a middle layer, and fine torn fibres that flicker
      const big = wobble(u, t * 0.6) * 0.5, mid = wobble(u * 3.3 + 7, t * 1.4) * 0.2, fine = wobble(u * 7 + 3, t * 3.2) * 0.045;
      const rr = radius * (1 + big + mid + fine + 0.12 * Math.sin(a * 2 + 0.6));
      pts.push([apex.x + Math.cos(a) * rr, apex.y + Math.sin(a) * rr * 0.9]);
    }
    const path = new Path2D(); pts.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y))); path.closePath();
    const islands = new Path2D();
    for (let i = 0; i < 9; i++) {
      const a = hash(i * 13.7) * Math.PI * 2, d = radius * (1.08 + 0.35 * hash(i * 3.1)), s = radius * (0.06 + 0.1 * hash(i * 5.3)) * Math.min(1, radius / 120);
      const x = apex.x + Math.cos(a) * d, y = apex.y + Math.sin(a) * d * 0.9;
      for (let j = 0; j <= 24; j++) { const b = (j / 24) * Math.PI * 2, q = s * (1 + 0.45 * wobble(j / 24 + i, t)); const px = x + Math.cos(b) * q, py = y + Math.sin(b) * q * 0.7; j ? islands.lineTo(px, py) : islands.moveTo(px, py); }
      islands.closePath();
    }
    path.addPath(islands);
    pen.globalCompositeOperation = "destination-out"; pen.fill(path);
    pen.globalCompositeOperation = "source-over"; pen.lineJoin = "round";
    // the ember edge: a wide soft glow, a hot band, a near-white line
    pen.strokeStyle = "rgba(255, 106, 18, 0.22)"; pen.lineWidth = 22; pen.stroke(path);
    pen.strokeStyle = "rgba(255, 140, 50, 0.55)"; pen.lineWidth = 9; pen.stroke(path);
    pen.strokeStyle = "rgba(255, 214, 150, 0.95)"; pen.lineWidth = 2.4; pen.stroke(path);
    // sparks thrown off the edge
    pen.fillStyle = "rgba(255, 190, 110, 0.9)";
    for (let i = 0; i < 40; i++) { const [x, y] = pts[(i * 37 + Math.floor(t * 30)) % N]; const d = 6 + 26 * hash(i + Math.floor(t * 12)); const a = Math.atan2(y - apex.y, x - apex.x); pen.fillRect(x + Math.cos(a) * d, y + Math.sin(a) * d, 2, 2); }
  }

  draw();
  window.addEventListener("resize", () => { if (!opening) draw(); });
  requestAnimationFrame(() => root.classList.add("drawing")); // the construction starts drawing itself

  return {
    // how much of the page is ready, 0..1: the roof's outline follows it
    progress(p) { if (p > shown) { shown = p; roof.style.strokeDashoffset = (1 - p).toFixed(3); } },
    // the roof closes, a spark at its ridge, and the dark burns open onto the page; `done` once it is gone
    open(done) {
      if (opening) return; opening = true;
      roof.style.strokeDashoffset = "0"; root.classList.add("closing");
      const far = Math.hypot(Math.max(apex.x, W - apex.x), Math.max(apex.y, H - apex.y)) * 1.45;
      const nameBox = root.querySelector(".name b").getBoundingClientRect();
      const reach = 1.5 * Math.hypot(Math.max(Math.abs(nameBox.left - apex.x), Math.abs(nameBox.right - apex.x)), nameBox.bottom - apex.y);
      setTimeout(() => {
        root.classList.add("burning");
        const t0 = performance.now();
        const step = (now) => {
          const u = Math.min(1, (now - t0) / BURN_MS), eased = u < 0.5 ? 2 * u * u * u * 2 : 1 - Math.pow(-2 * u + 2, 3) / 2;
          const radius = Math.max(2, eased * far); paintDark(radius, now / 1000);
          if (radius > reach) root.classList.add("passed"); // the hole has uncovered the cover's own name
          if (u < 1) requestAnimationFrame(step);
          else { root.classList.add("open"); done?.(); }
        };
        requestAnimationFrame(step);
      }, 380 + SPARK_MS);
    },
  };
}
