// The wax seal on chapter III's warranty: a solid, thick piece of wax wearing the drawing, tossed up from under
// the window like a coin, turning over in front of the page, and struck down onto the sheet.
// The whole toss belongs to the scroll, both ways, and so does the landing: it comes down onto the sheet at exactly the
// scroll where the whole sheet has come into the window (MEETS), so the two meet there at any speed and the page
// just goes on. Nothing is held and nothing waits. Only the jolt of the strike itself runs on the clock.
// At its nearest, face on, the scroll is slowed down for a while (`pace`, used by main.js), never stopped.
// The page's one drawing surface lies UNDER the page's content, and the seal must be over the sheet, so it has a small
// canvas of its own: a square that is carried along the toss by CSS while the wax turns and grows inside it. It is
// a child of the sheet, so once struck it lies still on it and scrolls and jolts with it.
import * as THREE from "three";
import gsap from "gsap";
import { makeYears } from "./years.js";
import { viewHigh, lighten } from "./view.js";

const FRAME = 4.6;          // the square canvas, in widths of the resting seal
const THICK = 0.105, DEEP = 0.2; // half the wax's thickness, and how high its relief stands (the drawing is 2 wide)
const REST_TURN = THREE.MathUtils.degToRad(9);
const AXIS = new THREE.Vector3(Math.cos(0.42), Math.sin(0.42), 0); // it tumbles about a leaning line, as a tossed coin does
const FLIPS = 2.5, TURNS = 2; // turns on the way up, and on the way down to the sheet
// the toss along the scroll, in windows before the landing: up from under the window's foot, near and slow, down
const TOSSED = -1.66, NEAR = -1.04, FALLS = -0.54;
// where the sheet's middle stands in the window when the seal lands on it (0 top, 1 foot): just as the whole sheet has
// come in
const MEETS = 0.615;
const SLOWEST = 0.4; // the scroll's speed while it is near

const picture = (src) => new Promise((done, fail) => { const im = new Image(); im.onload = () => done(im); im.onerror = fail; im.src = src; });
const pixels = (im) => { const c = document.createElement("canvas"); c.width = im.naturalWidth; c.height = im.naturalHeight; const p = c.getContext("2d", { willReadFrequently: true }); p.drawImage(im, 0, 0); return p.getImageData(0, 0, c.width, c.height); };

// the body: rings round the middle, out to the wax's own lobed outline, over the lip, round the edge and across the back
function waxBody(drawing, relief) {
  const ROUND = 288, FRONT = 96, EDGE = 12, BACK = 16, w = drawing.width, rw = relief.width;
  const outline = [];
  for (let k = 0; k < ROUND; k++) { const a = (k / ROUND) * Math.PI * 2; let r = w * 0.3; while (r < w / 2 - 1 && drawing.data[(Math.round(w / 2 - Math.sin(a) * r) * w + Math.round(w / 2 + Math.cos(a) * r)) * 4 + 3] > 128) r += 0.5; outline.push(r / (w / 2)); }
  const reach = outline.map((_, k) => { let s = 0; for (let d = -2; d <= 2; d++) s += outline[(k + d + ROUND) % ROUND]; return s / 5; });
  const high = (x, y) => { // the relief, read between its pixels
    const u = Math.min(rw - 2, Math.max(0, (x * 0.5 + 0.5) * rw - 0.5)), v = Math.min(rw - 2, Math.max(0, (0.5 - y * 0.5) * rw - 0.5)), i = Math.floor(u), j = Math.floor(v), fu = u - i, fv = v - j, at = (a, b) => relief.data[(b * rw + a) * 4] / 255;
    return (at(i, j) * (1 - fu) + at(i + 1, j) * fu) * (1 - fv) + (at(i, j + 1) * (1 - fu) + at(i + 1, j + 1) * fu) * fv;
  };
  const rings = []; // [share of the outline, height, where on the drawing it takes its colour, 1 on the front]
  for (let i = 0; i <= FRONT; i++) rings.push([(i / FRONT) * 0.965, null, (i / FRONT) * 0.955, 1]);
  for (let i = 1; i < EDGE; i++) { const f = (i / EDGE) * Math.PI; rings.push([0.965 + 0.045 * Math.sin(f), (THICK + 0.016) * Math.cos(f) + 0.016, 0.955 - 0.05 * Math.sin(f), 0]); }
  for (let i = 0; i <= BACK; i++) { const r = 0.965 * (1 - i / BACK); rings.push([r, -THICK - 0.05 * Math.sin(Math.min(1, (0.965 - r) / 0.3) * Math.PI * 0.5), 0.78 + 0.17 * r, -1]); }
  const at = [], uv = [], front = [], index = [];
  for (const [r, z, c, f] of rings) for (let k = 0; k < ROUND; k++) {
    const a = (k / ROUND) * Math.PI * 2, x = Math.cos(a) * reach[k], y = Math.sin(a) * reach[k];
    at.push(x * r, y * r, z ?? THICK + DEEP * high(x * r, y * r)); uv.push(x * c * 0.5 + 0.5, y * c * 0.5 + 0.5); front.push(f);
  }
  for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < ROUND; k++) { const a = i * ROUND + k, b = i * ROUND + ((k + 1) % ROUND), c = a + ROUND, d = b + ROUND; index.push(a, c, b, b, c, d); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute("front", new THREE.Float32BufferAttribute(front, 1));
  geo.setIndex(index); geo.computeVertexNormals();
  return geo;
}

export async function setUpSeal(deed) {
  const canvas = deed.querySelector("canvas.seal"), shadow = deed.querySelector(".seal-shadow");
  const [drawn, height] = await Promise.all([picture("/img/paper-seal.webp"), picture("/img/paper-seal-relief.webp")]);
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75)); lighten(renderer);
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(26, 1, 1, 40);
  camera.position.z = FRAME / Math.tan(THREE.MathUtils.degToRad(13));
  const map = new THREE.Texture(drawn), bump = new THREE.Texture(height);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8; map.needsUpdate = bump.needsUpdate = true;
  const around = { value: 0 }, sweep = { value: new THREE.Vector2(-2, 0) };
  const body = waxBody(pixels(drawn), pixels(height));
  const wax = new THREE.Group();
  wax.add(new THREE.Mesh(body, new THREE.ShaderMaterial({
    uniforms: { map: { value: map }, bump: { value: bump }, deep: { value: DEEP }, around, sweep },
    vertexShader: /* glsl */ `
      attribute float front; varying vec2 vUv; varying vec2 vAt; varying float vFront; varying vec3 vN; varying mat3 vTurn;
      void main() { vUv = uv; vAt = position.xy * 0.5 + 0.5; vFront = front; vN = normal; vTurn = normalMatrix; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; uniform sampler2D bump; uniform float deep; uniform float around; uniform vec2 sweep;
      varying vec2 vUv; varying vec2 vAt; varying float vFront; varying vec3 vN; varying mat3 vTurn;
      void main() {
        float cs = cos(around), sn = sin(around);
        vec3 SUN = vec3(mat2(cs, sn, -sn, cs) * vec2(-0.49, 0.58), 0.65);          // the light goes round it while it hangs
        float px = 1.0 / 390.0;                                           // the relief's slope, pixel by pixel, where there is one
        vec2 slope = vec2(texture2D(bump, vAt + vec2(px, 0.0)).r - texture2D(bump, vAt - vec2(px, 0.0)).r, texture2D(bump, vAt + vec2(0.0, px)).r - texture2D(bump, vAt - vec2(0.0, px)).r) * deep / (4.0 * px);
        vec3 n = normalize(vTurn * mix(normalize(vN), normalize(vec3(-slope, 1.0)), step(0.5, vFront)));
        vec3 c = texture2D(map, vUv).rgb;
        if (vFront < -0.5) {                                              // the back: smooth poured wax, with a few of the engraver's rings
          vec2 q = vAt * 2.0 - 1.0; float r = length(q), a = atan(q.y, q.x);
          float ring = sin(r * 46.0 + 1.6 * sin(a * 3.0 + 1.0) + 0.9 * sin(a * 5.0)), fine = smoothstep(0.86, 1.0, ring) * smoothstep(0.1, 0.5, 0.5 + 0.5 * sin(a * 2.0 + r * 5.0));
          vec3 plain = mix(vec3(0.82, 0.175, 0.018), vec3(0.95, 0.27, 0.04), 0.5 + 0.5 * sin(q.x * 2.3 + q.y * 3.1 + 0.8));
          c = mix(plain * (1.0 - 0.5 * fine), c, smoothstep(0.55, 0.9, r));
        }
        // the drawing has its own light and shade; the real light only leans on it, and is nothing when the seal lies flat
        c *= clamp(1.0 + 0.85 * (dot(n, SUN) - SUN.z), 0.34, 1.35);
        float gloss = pow(max(dot(n, normalize(SUN + vec3(0.0, 0.0, 1.0))), 0.0), 46.0);
        c += vec3(1.0, 0.86, 0.66) * max(gloss - 0.02, 0.0) * (vFront < -0.5 ? 0.1 : 0.42); // (the back is nearly flat: full gloss washed all of it out at once)
        // and one band of light crosses its face (sweep: where it is, how strong)
        float band = exp(-pow((dot(vAt * 2.0 - 1.0, vec2(0.83, -0.55)) - sweep.x) / 0.16, 2.0));
        c += vec3(1.0, 0.74, 0.45) * band * sweep.y * (0.25 + 0.75 * clamp(n.z, 0.0, 1.0)) * (0.35 + c.r);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  })));
  // the engraver's line round it: the same body a hair larger, inside out, in ink
  const ink = new THREE.ShaderMaterial({
    side: THREE.BackSide, uniforms: { wide: { value: 0.003 } },
    vertexShader: /* glsl */ `uniform float wide; void main() { gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vec2 o = (normalMatrix * normal).xy; gl_Position.xy += o / max(length(o), 0.001) * wide * gl_Position.w; }`,
    fragmentShader: /* glsl */ `void main() { gl_FragColor = vec4(0.045, 0.012, 0.004, 1.0); \n#include <colorspace_fragment>\n }`,
  });
  wax.add(new THREE.Mesh(body, ink));
  scene.add(wax);

  // ---- where everything lies on the page: measured again only when the page is laid out anew
  const place = { x: 0, y: 0, w: 1, h: 1, size: 1, lands: 0 };
  function measure() {
    let x = 0, y = 0; for (let el = deed; el; el = el.offsetParent) { x += el.offsetLeft; y += el.offsetTop; }
    const w = deed.offsetWidth, h = deed.offsetHeight, size = w * 0.26;
    Object.assign(place, { x, y, w, h, size, lands: y + h / 2 - viewHigh() * MEETS });
    renderer.setSize(size * FRAME, size * FRAME, false);
    Object.assign(canvas.style, { width: `${size * FRAME}px`, height: `${size * FRAME}px` });
    Object.assign(shadow.style, { width: `${size}px`, height: `${size}px` });
    ink.uniforms.wide.value = 2.6 / (size * FRAME);
    place.stretch = y - deed.offsetTop; years.measure(); // (the stretch is the sheet's own offset parent)
    dirty = true;
  }
  const years = makeYears(deed.closest(".deed-place"));
  let dirty = true, struck = false, seen = false, drawnAt = null;
  const state = { squash: 0 };
  const turn = new THREE.Quaternion(), flat = new THREE.Quaternion(), Z = new THREE.Vector3(0, 0, 1);
  const clamp = (v) => Math.min(1, Math.max(0, v)), smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
  const FULL = Math.PI * 2, HUNG = -0.5, PAST = 0.36; // it hangs from a little before face on to a little past it

  function frame(time) {
    const vw = window.innerWidth, vh = viewHigh(), u = (window.scrollY - place.lands) / vh; // windows past the landing
    // a: the way up, b: the time near you, c: the way down, each 0..1
    const a = clamp((u - TOSSED) / (NEAR - TOSSED)), b = clamp((u - NEAR) / (FALLS - NEAR)), c = clamp((u - FALLS) / -FALLS);
    years.draw({ b, c, u, top: place.stretch - window.scrollY, vh });
    if (u <= TOSSED) { if (seen) { canvas.style.visibility = shadow.style.visibility = "hidden"; seen = false; } if (struck) { struck = false; deed.classList.remove("struck"); } return; }
    const down = u >= 0;
    if (down && !struck) {
      struck = true; deed.classList.add("struck");
      if (seen) gsap.fromTo(state, { squash: 1 }, { squash: 0, duration: 0.75, ease: "elastic.out(1.1, 0.35)", overwrite: true });
    } else if (!down && struck) { struck = false; deed.classList.remove("struck"); gsap.killTweensOf(state); state.squash = 0; }
    if (seen && !dirty && down && drawnAt === "down" && state.squash === 0) return; // it lies there: nothing to draw
    drawnAt = down ? "down" : "up";
    dirty = false; seen = true;
    canvas.style.visibility = shadow.style.visibility = "visible";

    const fall = Math.pow(c, 2.7), air = 1 - fall, up = 1 - Math.pow(1 - a, 2.2);
    const restX = place.w - place.size * 0.25, restY = place.h - place.size * 0.31; // (the drips lie round this same place: .drips in reroof.css)
    const nearest = (vh * 0.335) / (place.size * 0.46); // so close that it fills two thirds of the window's height; it stands before the year's "20", which never changes
    const airX = vw * (0.46 - 0.086 * up - 0.04 * Math.sin(Math.PI * up)) - place.x, airY = vh * (1.36 - 0.86 * up - 0.02 * b - 0.03 * Math.sin(Math.PI * Math.min(1, c * 1.5))) - (place.y - window.scrollY);
    const cx = airX * air + restX * fall, cy = airY * air + restY * fall;
    const close = (1 + (nearest - 1) * smooth(0.05, 1, a)) * (1 + 0.07 * b + 0.05 * Math.sin(Math.PI * Math.min(1, c * 1.6)));
    const big = close * air + fall;
    // one turning all the way: quick, then hardly at all while it is near, then quicker and quicker for two whole turns
    const spin = -FULL * FLIPS * Math.pow(1 - a, 2) + HUNG + (PAST - HUNG) * b + (FULL * TURNS - PAST) * (0.12 * c + 0.88 * c * c) + 0.03 * Math.sin(time * 0.9) * air;
    wax.quaternion.copy(flat.setFromAxisAngle(Z, REST_TURN + (1.2 * Math.pow(1 - a, 2) + 0.2 * (1 - b)) * air)).multiply(turn.setFromAxisAngle(AXIS, down ? 0 : spin));
    wax.scale.set(big * (1 + 0.07 * state.squash), big * (1 + 0.07 * state.squash), big * (1 - 0.45 * state.squash));
    around.value = (0.9 - 1.5 * b + 0.1 * Math.sin(time * 0.6)) * air * smooth(0.6, 1, a);
    sweep.value.set(-1.5 + 3 * smooth(0.1, 0.95, b), 0.6 * air * smooth(0.02, 0.2, b) * (1 - smooth(0.85, 1, b)));
    renderer.render(scene, camera);
    const half = (place.size * FRAME) / 2;
    canvas.style.transform = `translate3d(${(cx - half).toFixed(2)}px, ${(cy - half).toFixed(2)}px, 0)`;
    // its shadow: far off, wide and faint while it is high, tight under it once it lies on the sheet
    const lifted = Math.max(0, big - 1) * 0.6 + 0.35 * air;
    shadow.style.opacity = (0.5 / (1 + lifted * 2.4)).toFixed(3);
    shadow.style.transform = `translate3d(${(cx - place.size / 2 + place.size * (0.02 + lifted * 0.5)).toFixed(1)}px, ${(cy - place.size / 2 + place.size * (0.045 + lifted * 0.75)).toFixed(1)}px, 0) scale(${(1.02 + lifted * 0.5).toFixed(3)})`;
  }
  measure();
  renderer.compile(scene, camera); renderer.render(scene, camera); // ready before it is needed, so its first turn does not hang
  canvas.style.visibility = shadow.style.visibility = "hidden";
  gsap.ticker.add(frame);
  // how fast the wheel moves the page at this place down it: 1 everywhere, less while the seal is near
  const pace = (y) => { const u = (y - place.lands) / viewHigh(); return 1 - (1 - SLOWEST) * smooth(NEAR - 0.22, NEAR + 0.08, u) * (1 - smooth(FALLS - 0.08, FALLS + 0.26, u)); };
  // and the fastest the page may travel here, in px a second, however hard it was flung: a soft ceiling that comes down
  // toward the seal and goes up again after it has landed. It only ever slows the page, it never holds it.
  const ceiling = (y) => {
    const vh = viewHigh(), u = (y - place.lands) / vh;
    const low = smooth(TOSSED - 0.5, NEAR, u) * (1 - smooth(0.02, 0.7, u)), hung = smooth(NEAR - 0.25, NEAR + 0.05, u) * (1 - smooth(FALLS - 0.05, FALLS + 0.3, u));
    return low <= 0 ? Infinity : vh * (9 * Math.pow(1 - low, 2) + 1.9 - 0.9 * hung);
  };
  return { measure, pace, ceiling };
}
