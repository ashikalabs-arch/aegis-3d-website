// Chapter I's paper page: the page takes the damage. The paper is the roof, seen from above, and is held in the window
// (position: sticky, as chapter III's house is) while the page scrolls through one night:
//   the wind tears a hole in the paper, and through it we look down into a living room in the rain;
//   an orange tarp flies in and is laid over the hole;
//   in the morning it comes off, and shingles are laid over the hole row by row until the roof is whole.
// Everything is worked out from the scroll's position alone, so scrolling back undoes it.
// The tarp is a real sheet of cloth on a small drawing surface of its own, over the
// page; the shingles are pieces of one drawing of a roof, cut along its own drawn joints, on a flat canvas.
import * as THREE from "three";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { viewHigh, lighten } from "./view.js";

// the night, along the stretch of scrolling (0..1)
const TEAR = [0.05, 0.22], COVER = [0.34, 0.5], UNCOVER = [0.62, 0.74], LAY = [0.66, 0.93];
const SAYS = [0.07, 0.31, 0.47, 0.62, 0.88]; // where the words change
const clamp = (x) => Math.min(1, Math.max(0, x)), span = (p, [a, b]) => clamp((p - a) / (b - a));
const hash = (a, b = 0) => { const s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); };
const loadImage = (src) => new Promise((done) => { const im = new Image(); im.onload = () => done(im); im.onerror = () => done(null); im.src = src; });

// ---- the shingles: one drawing of a slate roof (919 x 906, twelve rows), laid twice across, the second time turned over,
// and cut along its own joints
const SHEET = { w: 919, h: 906, row: 75.5, tile: 140.1, starts: [36, 105] }, ROOF = { w: 1838, h: 1283, rows: 17 };
function cutShingles() {
  const pieces = [];
  for (let r = 0; r < ROOF.rows; r++) {
    const joints = [0]; for (let x = SHEET.starts[r % 2]; x < SHEET.w - 20; x += SHEET.tile) joints.push(x);
    const all = [...joints, ...joints.slice(1).map((x) => ROOF.w - x).reverse(), ROOF.w];
    const v = (r + 0.5) / ROOF.rows, half = 0.5 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(v - 0.5) * 2, 2.6))); // the patch is a rounded shape, with stepped sides
    for (let k = 0; k < all.length - 1; k++) {
      const x = all[k], w = all[k + 1] - x, u = (x + w / 2) / ROOF.w;
      if (Math.abs(u - 0.5) > half - 0.02 * hash(r, k)) continue;
      // laid from the eaves (the bottom) up, the middle of a row a little before its ends
      pieces.push({ x, y: r * SHEET.row, w, h: SHEET.row, laid: (1 - v) * 0.86 + Math.abs(u - 0.5) * 0.1 + hash(k, r) * 0.07, dice: hash(r + 7, k) });
    }
  }
  return pieces;
}

// ---- the tarp: a sheet of cloth that wears the drawing. Where it is, how it is turned and how loose it hangs:
// [across, up, toward the eye: in widths of the roof's box | turned about three lines, in degrees | loose 0..1]
const FAR = [0.98, 0.8, 0.6, 62, -28, -24, 1], LAID = [0, 0, 0.004, 0, 0, 0, 0], GONE = [1.05, 0.62, 0.55, 50, 34, 18, 1];
const CLOTH_VERTEX = /* glsl */ `
  uniform float time; uniform float loose; varying vec2 vUv; varying float vSlope;
  // how far the cloth stands off its own flat sheet: bellied like a sail, its far corners trailing, and waves running through it,
  // largest at its edges
  float lift(vec2 q) {
    float edge = 1.0 - (1.0 - 4.0 * q.x * q.x) * (1.0 - 10.5 * q.y * q.y);
    float belly = 0.26 * (1.0 - 4.0 * q.x * q.x) * (1.0 - 10.5 * q.y * q.y) - 0.55 * q.x * q.x - 0.9 * q.y * q.y + 0.22 * q.x * q.y * 3.0;
    float waves = 0.060 * sin(q.x * 8.0 + time * 6.5 + q.y * 3.0) + 0.045 * sin(q.y * 14.0 - time * 8.0 + q.x * 5.0) + 0.026 * sin((q.x - q.y) * 23.0 + time * 12.0);
    return belly + waves * (0.45 + 1.1 * edge);
  }
  void main() {
    vUv = uv; vec3 q = position;
    // its edges are drawn in a little as it bellies, and flutter
    q.xy *= 1.0 - loose * 0.07 * (1.0 - 4.0 * q.x * q.x);
    q.xy += loose * 0.018 * vec2(sin(q.y * 17.0 + time * 9.0), sin(q.x * 13.0 - time * 7.0));
    q.z += loose * lift(position.xy);
    vSlope = loose * (lift(position.xy + vec2(0.012, 0.0)) - lift(position.xy - vec2(0.012, 0.0)) + lift(position.xy + vec2(0.0, 0.012)) - lift(position.xy - vec2(0.0, 0.012))) / 0.024;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(q, 1.0);
  }`;

export function setUpGale(section) {
  const box = section.querySelector(".roofview"), torn = box.querySelector(".torn"), room = box.querySelector(".see");
  const words = [...section.querySelectorAll(".gale-word")];
  const rain = box.querySelector(".rain"), drops = rain.getContext("2d"); rain.width = 600; rain.height = 400;
  const patch = box.querySelector(".patch"), pen = patch.getContext("2d"); patch.width = ROOF.w; patch.height = ROOF.h;
  const shingles = cutShingles();
  let roof = null, at = 0, said = -1, laidAt = -1, wet = 0, near = false;

  // the roof's drawing, laid twice across (the second turned over, so the two meet without a seam) and so many rows down
  loadImage("/img/scene3-shingles.webp").then((im) => {
    if (!im) return;
    roof = document.createElement("canvas"); roof.width = ROOF.w; roof.height = ROOF.h; const c = roof.getContext("2d");
    for (const [y, turned] of [[0, false], [SHEET.h, true]]) {
      c.save(); if (turned) { c.translate(0, y * 2 + SHEET.h); c.scale(1, -1); }
      c.drawImage(im, 0, y); c.translate(ROOF.w, 0); c.scale(-1, 1); c.drawImage(im, 0, y); c.restore();
    }
    show(at);
  });

  // ---- the cloth's own surface, over the page
  const surface = section.querySelector(".cloth");
  const renderer = new THREE.WebGLRenderer({ canvas: surface, alpha: true, antialias: true, powerPreference: "low-power" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5)); renderer.setClearColor(0, 0); lighten(renderer);
  const scene = new THREE.Scene(), EYE = 1700, camera = new THREE.PerspectiveCamera(40, 1, 10, 6000);
  // (the drawing and the cloth's shader are made ready as soon as the drawing arrives, so its first frame in the air does not hang)
  const drawing = new THREE.TextureLoader().load("/img/storm-tarp.webp", () => { renderer.initTexture(drawing); renderer.compile(scene, camera); clothAt = -1; cloth(at, 0); });
  drawing.colorSpace = THREE.SRGBColorSpace; drawing.anisotropy = 4;
  const blow = { time: { value: 0 }, loose: { value: 0 } };
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(1, 1113 / 1800, 60, 38), new THREE.ShaderMaterial({
    uniforms: { ...blow, map: { value: drawing } }, side: THREE.DoubleSide, transparent: true, vertexShader: CLOTH_VERTEX,
    fragmentShader: /* glsl */ `uniform sampler2D map; varying vec2 vUv; varying float vSlope;
      void main() { vec4 c = texture2D(map, vUv); if (c.a < 0.03) discard;
        c.rgb *= clamp(1.0 + 0.30 * vSlope, 0.5, 1.32) * (gl_FrontFacing ? 1.0 : 0.62);        // the folds catch the light; its underside is darker
        gl_FragColor = c;
        #include <colorspace_fragment>
      }`,
  }));
  const shade = { soft: { value: 0.1 }, dark: { value: 0.3 } };
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(1, 1113 / 1800), new THREE.ShaderMaterial({
    uniforms: shade, transparent: true, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform float soft; uniform float dark; varying vec2 vUv;
      void main() { vec2 e = min(vUv, 1.0 - vUv); gl_FragColor = vec4(0.16, 0.08, 0.02, dark * smoothstep(0.0, soft, e.x) * smoothstep(0.0, soft, e.y)); }`,
  }));
  shadow.renderOrder = -1; scene.add(shadow, sheet);
  let wide = 1, high = 1, home = new THREE.Vector3(), size = 1, clothAt = -1;
  function measure() { // the page is laid out anew: the surface's size, and where the roof's box lies on it
    const frame = surface.getBoundingClientRect(), b = box.getBoundingClientRect(); wide = frame.width; high = frame.height;
    if (!wide || !high) return;
    renderer.setSize(wide, high, false); camera.aspect = wide / high; camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(high / 2 / EYE)); camera.position.set(0, 0, EYE); camera.updateProjectionMatrix();
    size = b.width; home.set(b.left - frame.left + b.width / 2 - wide / 2, high / 2 - (b.top - frame.top + b.height / 2), 0); clothAt = -1;
  }
  const pose = new Array(7), turn = new THREE.Euler();
  function cloth(p, t) {
    const comes = span(p, COVER), goes = span(p, UNCOVER), there = comes > 0 && goes < 1;
    surface.style.visibility = there ? "visible" : "hidden";
    if (!there) return;
    const flying = (comes < 1 || goes > 0);
    if (!flying && clothAt === p) return; // lying still: drawn once
    clothAt = p;
    const land = 1 - Math.pow(1 - comes, 3), lift = goes * goes * goes;
    for (let i = 0; i < 7; i++) pose[i] = FAR[i] + (LAID[i] - FAR[i]) * land + (GONE[i] - LAID[i]) * lift;
    const tw = size * 0.9; // the tarp's width on the page
    sheet.position.set(home.x + pose[0] * size, home.y + pose[1] * size, pose[2] * EYE); sheet.scale.setScalar(tw);
    sheet.rotation.copy(turn.set(THREE.MathUtils.degToRad(pose[3]), THREE.MathUtils.degToRad(pose[4]), THREE.MathUtils.degToRad(pose[5])));
    // it hangs loose in the air and is pulled tight as it lands; a last ripple runs out of it as it settles
    blow.loose.value = Math.min(1, Math.pow(1 - comes, 0.55) + Math.pow(goes, 0.6) + 0.05 * Math.sin(comes * Math.PI) * (1 - goes)); blow.time.value = t;
    // its shadow on the page: under it, further off and softer the higher it is
    const up = pose[2]; shadow.position.set(sheet.position.x - up * size * 0.55 - 6, sheet.position.y - up * size * 0.7 - 10, 0);
    shadow.scale.setScalar(tw * (1 + up * 0.5)); shadow.rotation.z = sheet.rotation.z; shade.soft.value = 0.03 + up * 0.7; shade.dark.value = 0.42 * (1 - Math.min(1, up * 1.5)) + 0.06;
    renderer.render(scene, camera);
  }

  // ---- one frame of the page
  function show(p) {
    at = p;
    // the words
    const now = SAYS.filter((s) => p >= s).length;
    if (now !== said) { said = now; words.forEach((w, i) => w.classList.toggle("on", i === now)); }
    // the hole tears open: it grows out of one point, turning a little as it rips
    const open = span(p, TEAR), ripped = 1 - Math.pow(1 - open, 3);
    torn.style.visibility = open > 0 ? "visible" : "hidden";
    torn.style.opacity = (1 - span(p, [LAY[1] - 0.1, LAY[1] - 0.02])).toFixed(3); // under the finished roof the torn paper is gone
    torn.style.transform = `scale(${(0.02 + 0.98 * ripped).toFixed(4)}) rotate(${((1 - ripped) * -9).toFixed(2)}deg)`;
    // rain comes in until the tarp is on; when it comes off again it is morning
    wet = open > 0 ? 1 - span(p, [COVER[0] + 0.1, COVER[1]]) : 0;
    room.style.setProperty("--day", span(p, UNCOVER).toFixed(3));
    // the shingles
    const lay = span(p, LAY);
    patch.style.visibility = lay > 0 ? "visible" : "hidden";
    if (roof && lay > 0 && Math.abs(lay - laidAt) > 0.0005) {
      laidAt = lay; pen.clearRect(0, 0, ROOF.w, ROOF.h);
      const LAND = 0.16, coming = [];
      for (const s of shingles) { const k = (lay * (1 + LAND) - s.laid) / LAND; if (k >= 1) pen.drawImage(roof, s.x, s.y, s.w, s.h, s.x, s.y, s.w, s.h); else if (k > 0) coming.push([s, k]); }
      for (const [s, k] of coming) { // down from above into its place, turning straight as it comes; its shadow closes under it
        const e = 1 - Math.pow(1 - k, 3), left = 1 - e, cx = s.x + s.w / 2, cy = s.y + s.h / 2;
        pen.save(); pen.globalAlpha = clamp(k * 5); pen.translate(cx + left * (s.dice - 0.5) * 420, cy - left * (260 + s.dice * 300)); pen.rotate(left * (s.dice - 0.5) * 5); pen.scale(1 + left * 0.9, 1 + left * 0.9);
        pen.shadowColor = "rgba(30, 18, 8, 0.45)"; pen.shadowBlur = 6 + 30 * left; pen.shadowOffsetY = 4 + 46 * left;
        pen.drawImage(roof, s.x, s.y, s.w, s.h, -s.w / 2, -s.h / 2, s.w, s.h); pen.restore();
      }
    }
    cloth(p, gsap.ticker.time);
  }
  const trigger = ScrollTrigger.create({
    trigger: section, start: "top top", end: () => section.getBoundingClientRect().bottom + window.scrollY - viewHigh() /* by the steady height: view.js */, scrub: true,
    onUpdate: (self) => show(self.progress), onRefresh: (self) => { measure(); show(self.progress); }, onToggle: (self) => (near = self.isActive),
  });
  measure(); show(trigger.progress);

  // on the clock: the rain falling in, and the cloth flapping while it is in the air
  const streaks = Array.from({ length: 90 }, (_, i) => ({ x: hash(i), y: hash(i, 3), fast: 0.5 + hash(i, 5), born: hash(i, 7) }));
  let dry = true;
  gsap.ticker.add((time) => {
    if (!near) return;
    if (wet > 0.01) {
      dry = false; drops.clearRect(0, 0, 600, 400); drops.lineCap = "round";
      for (const d of streaks) { // each drop falls away from the eye, toward the middle of the room, and is gone
        const life = (time * d.fast * 1.7 + d.born) % 1, far = 0.1 + 0.5 * life, x = 300 + (d.x - 0.5) * 600 * (1 - far), y = 200 + (d.y - 0.5) * 400 * (1 - far), tail = 0.05;
        drops.strokeStyle = `rgba(232, 240, 247, ${(wet * 0.95 * Math.sin(life * Math.PI)).toFixed(3)})`; drops.lineWidth = 2.4 * (1 - life) + 0.5;
        drops.beginPath(); drops.moveTo(x, y); drops.lineTo(x - (x - 300) * tail, y - (y - 200) * tail); drops.stroke();
      }
    } else if (!dry) { dry = true; drops.clearRect(0, 0, 600, 400); }
    const comes = span(at, COVER), goes = span(at, UNCOVER);
    if ((comes > 0 && comes < 1) || (goes > 0 && goes < 1)) cloth(at, time);
  });
}
