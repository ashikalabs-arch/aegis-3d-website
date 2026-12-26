// The paper page and its torn edges, drawn on the stage.
// How it is done: the paper is not a page element with
// a background. The page's paper content is see-through, and this sheet lays the parchment over the painting,
// through a mask whose edges are torn, alive and lit:
//   1. a broad curve: the line leans around 40% across the window, and the lean flips as it passes the middle;
//   2. big slow tears in 2D, so the edge has bays, headlands and small islands, and it crawls on its own with time;
//   3. fine fibres whose roughness swells and shrinks in a wave that travels along the edge;
//   4. a hot cream rim right on the edge, pulsing in a wave travelling the other way, and (ours) a faint gold
//      light from it falling on the painting next to it, the burning hole's colour.
// The top edge rides with the paper's own top as the page scrolls, and the foot is the same mask turned over. Under the foot, change.js draws the next scene coming out:
// first its own lines on dark, then its colour along a second torn line that follows the foot up.
import * as THREE from "three";
import { surfaceSize, SHEET_VERTEX } from "./stage.js";
import { viewHigh } from "./view.js";

// shared with change.js: where a pixel falls in the WINDOW (across 0..1, down 0..1; the stage is larger than the
// window, so its overhang is taken off), and the torn line's shape, in shares of the window's height
export const TEAR_GLSL = /* glsl */ `
  uniform vec2 surfaceSize; uniform vec2 stageSize; uniform vec2 windowSize; uniform float time;
  float tHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float tCloudy(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(tHash(i), tHash(i + vec2(1.0, 0.0)), f.x), mix(tHash(i + vec2(0.0, 1.0)), tHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float tTorn(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * tCloudy(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
  vec2 onWindow() {
    vec2 s = gl_FragCoord.xy / surfaceSize;
    return vec2(s.x * stageSize.x - (stageSize.x - windowSize.x) * 0.5, (1.0 - s.y) * stageSize.y - (stageSize.y - windowSize.y) * 0.5) / windowSize;
  }
  // how far the torn line strays from its straight place at this pixel (down is positive), for one edge (seed)
  float strays(vec2 w, float seed) {
    float aspect = windowSize.x / windowSize.y;
    float lean = smoothstep(0.6, -0.4, abs(w.x - 0.4)) * 0.3;               // 1. the broad curve
    float bend = lean * (w.x - 1.0 + w.y);
    vec2 p = vec2(w.x * aspect, w.y);
    // 2. the tears, alive on their own even when the page is still: the big ones drift along and up, and a second,
    //    smaller layer drifts the other way, so the edge changes shape rather than only sliding
    float tears = (tTorn(p * 2.3 + vec2(seed - time * 0.12, seed * 0.7 + time * 0.05)) - 0.5) * 0.14
                + (tCloudy(p * 5.5 + vec2(seed + time * 0.2, -time * 0.1)) - 0.5) * 0.05;
    float rough = mix(0.25, 0.75, 0.5 + 0.5 * sin(time * 1.7 - w.x * 10.0)); // 3. fibres, their roughness travelling along
    float fibres = (tTorn(p * vec2(34.0, 58.0) + seed * 3.1 + vec2(time * 0.35, time * 0.2)) - 0.5) * rough * 0.14;
    // and sharp spikes, the torn fibres themselves: narrow across, longer along the tear's crossing; they creep sideways
    float spikes = (pow(tCloudy(p * vec2(150.0, 22.0) + seed * 5.3 + vec2(time * 0.6, 0.0)), 3.0) - 0.12) * rough * 0.05;
    return bend + tears + fibres + spikes;
  }
`;

// the parchment, as the page's CSS had it, #efe5d0, kept in sRGB: this sheet writes its colours out as they are
// (a THREE.Color would have turned it into linear values, and the paper came out tan)
const PAPER = { r: 0xef / 255, g: 0xe5 / 255, b: 0xd0 / 255 };
const material = new THREE.ShaderMaterial({
  uniforms: {
    surfaceSize, stageSize: { value: new THREE.Vector2(1, 1) }, windowSize: { value: new THREE.Vector2(1, 1) },
    time: { value: 0 }, topAt: { value: 2 }, footAt: { value: 3 },
    paper: { value: new THREE.Vector3(PAPER.r, PAPER.g, PAPER.b) },
  },
  transparent: true, depthWrite: false, depthTest: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, // paper over, light added
  vertexShader: SHEET_VERTEX,
  fragmentShader: /* glsl */ `${TEAR_GLSL}
    uniform float topAt; uniform float footAt; uniform vec3 paper;
    void main() {
      vec2 w = onWindow();
      float vh = windowSize.y;
      // crisp: smoothed over about one pixel of the window, not over the fibres' own steepness (that smeared them)
      float soft = fwidth(w.y) * 1.1;
      // The torn line only strays so far from the paper's straight top and foot (REACH, with its light). Far
      // outside the paper nothing is drawn; deep inside it is plain parchment. Only the bands near the two edges
      // work out the tear, which is what costs.
      const float REACH = 0.46; // the same as TEAR_REACH in main.js
      float straightTop = w.y - topAt, straightFoot = footAt - w.y;
      if (straightTop < -REACH || straightFoot < -REACH) discard;
      bool nearTop = straightTop < REACH, nearFoot = straightFoot < REACH;
      // above 0: on the paper's side of each edge (the top edge looks down, the foot looks up)
      float top = nearTop ? w.y - (topAt + strays(w, 1.7)) : straightTop;
      float foot = nearFoot ? (footAt - strays(w, 9.3)) - w.y : straightFoot;
      float on = smoothstep(-soft, soft, top) * smoothstep(-soft, soft, foot);

      // the parchment, as the page's CSS drew it, and tied to the paper so it scrolls with it: a warm light at its
      // upper left, fine diagonal hatching, and (new) a faint mottle of fibres
      vec2 px = vec2(w.x * windowSize.x, (w.y - topAt) * vh);                 // in px, from the paper's top left
      vec3 c = paper;
      float light = 1.0 - smoothstep(0.0, 0.6, length(vec2((w.x - 0.15) / 1.2, (w.y - topAt) / 0.6))); // an ellipse 120vw by 60vh
      c = mix(c, vec3(1.0, 0.988, 0.94), 0.55 * light);
      float hatch = step(mod(dot(px, vec2(0.970, -0.242)), 7.0), 1.0);          // 104deg, 1 px in every 7
      c = mix(c, vec3(0.275, 0.176, 0.039), 0.028 * hatch);
      c *= 1.0 + (tCloudy(px / vec2(140.0, 90.0)) + 0.5 * tCloudy(px / vec2(55.0, 35.0)) - 0.75) * 0.03 + (tHash(floor(px / 2.0)) - 0.5) * 0.012;
      if (!nearTop && !nearFoot) { gl_FragColor = vec4(c, 1.0); return; } // deep inside: no edge near

      // 4. the hot rim on each edge, pulsing in a wave that runs along it, and its gold light on the painting
      float edge = min(abs(top), abs(foot)) * vh;                               // px to the nearer edge
      float pulse = 0.5 + 0.5 * sin(time * 1.3 + w.x * 10.0);
      // our paper is cream, so a white rim alone would not show on it: the rim is a
      // white-hot line with a gold blush just inside it, and gold light spilling onto the painting outside, as the
      // burning hole has
      float rim = exp(-edge / 1.4);
      c = mix(c, vec3(1.0, 0.80, 0.46), exp(-edge / 5.0) * 0.38 * mix(0.6, 1.0, pulse));
      c = mix(c, vec3(1.0, 0.975, 0.9), rim);
      // flecks of paper scattered on the painting just beyond the edge, as torn fibres catch the light
      float fleck = step(0.93, tHash(floor(w * windowSize / 2.0) + floor(time * 0.7))) * exp(-edge / 7.0) * (1.0 - on);
      c = mix(c, vec3(1.0, 0.95, 0.82), fleck);
      on = max(on, fleck * 0.9);
      float outside = 1.0 - on;
      float glow = outside * (exp(-edge / 11.0) * 0.5 + exp(-edge / 2.6) * 0.95) * mix(0.55, 1.0, pulse);
      vec3 gold = vec3(1.0, 0.70, 0.28) * glow;
      gl_FragColor = vec4(c * on + gold, on);
    }`,
});
const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
sheet.frustumCulled = false;
const scene = new THREE.Scene();
scene.add(sheet);
const still = new THREE.Camera();

// Lay the paper over whatever the stage has just drawn. `top` and `foot` are where the paper's own top and foot
// stand in the window now, in shares of its height (they ride with the page's scroll); W, H the stage's size.
// the clock and the sizes, for this sheet and change.js's: set once a frame, before anything is drawn
export function tearFrame(t, W, H) {
  const u = material.uniforms;
  u.time.value = t;
  u.stageSize.value.set(W, H);
  u.windowSize.value.set(window.innerWidth, viewHigh());
}
export function drawPaper(renderer, { top, foot }) {
  const u = material.uniforms;
  u.topAt.value = top;
  u.footAt.value = foot;
  renderer.autoClear = false;
  renderer.render(scene, still);
}
// the same sizes, for change.js's sheets that use TEAR_GLSL
export const tearUniforms = { stageSize: material.uniforms.stageSize, windowSize: material.uniforms.windowSize, time: material.uniforms.time };
