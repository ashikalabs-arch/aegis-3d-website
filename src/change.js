// The change from one scene into the next: a hole that burns open.
// How it is drawn:
//   1. Both scenes are drawn whole, each into a holding picture of its own.
//   2. One sheet then mixes the two on screen. Outside the hole it shows the leaving scene, inside it the next.
//   3. Neither is shown plainly. The leaving scene slides toward its own lines: a dark picture of bright edges,
//      found where its tone changes from one pixel to the next. The next scene STARTS as its own lines and slides
//      toward its true colours as the hole grows. So the next scene is all there from the first moment, under a
//      veil of its own outlines, and clears slowly: that is the "mosaic" look.
//   4. The leaving scene swells a little toward the viewer and the next settles back into place.
// Then our own burning rim is laid over the join, with the lightning that starts the fire.
import * as THREE from "three";
import { surfaceSize, SHEET_VERTEX, hole } from "./stage.js";
import { TEAR_GLSL, tearUniforms } from "./tear.js";
import { LIGHT } from "./view.js";

// what the hole and its rim share. `centre` is where it opens on the stage (across, down; 0..1), `radius` how far
// it has burnt, in stage heights. The edge is torn by cloudy noise, and a finer noise creeps along it with time.
// (the numbers themselves are kept in stage.js, where the arriving scene's materials can reach them too)
const shape = { centre: hole.centre, radius: hole.radius, time: hole.time };
const BURN = /* glsl */ `
  uniform vec2 surfaceSize; uniform vec2 centre; uniform float radius; uniform float time;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float cloudy(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float torn(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * cloudy(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
  vec2 onStage() { vec2 s = gl_FragCoord.xy / surfaceSize; return vec2(s.x, 1.0 - s.y); }
  // below 0: inside the hole. above 0: how far outside its edge, in stage heights
  float burn(vec2 q) {
    vec2 d = (q - centre) * vec2(16.0 / 9.0, 1.0);
    float rag = min(0.26, radius * 0.85);                                // a small hole is nearly round
    float n = torn(d * 4.5 + 3.7) + 0.35 * torn(d * 14.0 - time * 0.12);
    return length(d) - radius + (n - 0.65) * rag;
  }
`;

// The rim, and the lightning that starts the fire. The cover's sky has two painted bolts; each one grows
// an arm toward the same point as the page scrolls (`grow`, 0..1), the two arms meet there just as the menu
// finishes moving aside, and the meeting bursts: a flash, and the hole.
const rimMaterial = new THREE.ShaderMaterial({
  uniforms: {
    surfaceSize, ...shape, strike: { value: 0 }, grow: { value: 0 }, since: { value: 100 },
    tipA: { value: new THREE.Vector2(0.49, 0.27) }, tipB: { value: new THREE.Vector2(0.78, 0.18) },
  },
  transparent: true, depthWrite: false, depthTest: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, // light is added, char darkens
  vertexShader: SHEET_VERTEX,
  fragmentShader: /* glsl */ `${BURN}
    uniform float strike; uniform float grow; uniform float since; uniform vec2 tipA; uniform vec2 tipB;
    // one arm of lightning from a to the hole's centre, drawn as far as grow of the way. Crooked, straight
    // only at its two ends, and it shivers with time so it never looks drawn once and left.
    vec2 arm(vec2 q, vec2 a, float seed) {
      vec2 shape2 = vec2(16.0 / 9.0, 1.0);
      vec2 A = a * shape2, C = centre * shape2, Q = q * shape2;
      float len = length(C - A); vec2 dir = (C - A) / len; vec2 side = vec2(-dir.y, dir.x);
      // the nearest place along the arm to this pixel, never past either end. Measuring from that place gives the
      // glow round ends. (Measuring sideways from the arm's line instead cut the glow off straight across at both
      // ends, and on the dark sky the cut showed as a lit box round the bolt.)
      float s = clamp(dot(Q - A, dir) / len, 0.0, grow);                // 0 at the painted bolt's tip, 1 at the centre
      float crook = ((cloudy(vec2(s * 7.0, seed)) - 0.5) * 0.11 + (cloudy(vec2(s * 25.0, seed + 4.0)) - 0.5) * 0.035
                   + (cloudy(vec2(s * 16.0, time * 9.0 + seed)) - 0.5) * 0.014) * sin(3.1416 * s);
      float off = length(Q - (A + dir * (s * len) + side * crook));
      float head = exp(-(grow - s) * len / 0.05);                       // its leading end burns brightest
      return step(0.001, grow) * vec2(exp(-off / 0.0040) * (1.3 + 0.9 * head), exp(-off / 0.014) * (0.4 + 0.6 * head));
    }
    void main() {
      vec2 q = onStage();
      vec3 light = vec3(0.0); float dark = 0.0;
      if (radius > 0.0) {
        float e = burn(q);
        float out_ = max(e, 0.0), in_ = max(-e, 0.0);
        float flicker = 0.72 + 0.28 * cloudy(q * vec2(70.0, 40.0) + time * 3.0);
        dark = step(0.0, e) * (1.0 - smoothstep(0.0, 0.085, e)) * 0.88;                 // the charred band outside the edge
        light += vec3(1.0, 0.50, 0.10) * step(0.0, e) * exp(-out_ / 0.016) * 0.95 * flicker; // embers
        light += vec3(1.0, 0.84, 0.48) * step(e, 0.0) * exp(-in_ / 0.028) * 0.45;       // the fire's light falling inside
        light += vec3(1.0, 0.96, 0.84) * exp(-abs(e) / 0.0032) * 1.25 * flicker;        // the white-hot line itself
      }
      // the two arms: alive and flickering while they grow, then for the instant of the burst, then gone
      float power = grow < 1.0 ? step(0.001, grow) * (0.72 + 0.28 * cloudy(vec2(time * 17.0, 2.0))) : strike;
      if (power > 0.0) {
        vec2 arms = arm(q, tipA, 3.1) + arm(q, tipB, 8.6);
        light += power * (vec3(1.0, 0.98, 0.95) * arms.x + vec3(0.55, 0.66, 1.0) * arms.y);
      }
      if (strike > 0.0) {
        // where they meet: a burst of light, and the whole sky answering
        float near = length((q - centre) * vec2(16.0 / 9.0, 1.0));
        light += strike * (vec3(1.0, 0.93, 0.78) * exp(-near / 0.13) * 1.5 + vec3(0.50, 0.58, 0.78) * 0.34);
      }
      gl_FragColor = vec4(light, dark);
    }`,
});

const sheet = (material) => {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  const scene = new THREE.Scene();
  scene.add(mesh);
  return scene;
};
const rimScene = sheet(rimMaterial);
const still = new THREE.Camera(); // the sheets place themselves; this camera is only a formality

// The two holding pictures and the sheet that mixes them.
// (on a phone without the four-fold smoothing: each held picture is about 95 MB with it at a phone's size; view.js)
const holding = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: LIGHT ? 0 : 4 });
const heldLeaving = holding(), heldNext = holding();
const mixMaterial = new THREE.ShaderMaterial({
  uniforms: { tLeaving: { value: heldLeaving.texture }, tNext: { value: heldNext.texture }, surfaceSize, ...shape, open: { value: 0 } },
  depthWrite: false, depthTest: false,
  vertexShader: SHEET_VERTEX,
  fragmentShader: /* glsl */ `${BURN}
    uniform sampler2D tLeaving; uniform sampler2D tNext; uniform float open;
    float tone(vec3 c) { return sqrt(dot(c, vec3(0.299, 0.587, 0.114))); } // as the eye reads it
    void main() {
      vec2 uv = gl_FragCoord.xy / surfaceSize, q = vec2(uv.x, 1.0 - uv.y), mid = vec2(centre.x, 1.0 - centre.y);
      // the leaving scene swells toward the viewer; the next begins a little small and settles
      vec3 leaving = texture2D(tLeaving, (uv - mid) * (1.0 - 0.07 * smoothstep(0.15, 1.0, open)) + mid).rgb;
      vec3 next = texture2D(tNext, (uv - mid) * (1.0 + 0.06 * (1.0 - smoothstep(0.0, 0.8, open))) + mid).rgb;
      // each scene's own lines: bright wherever its tone changes from one pixel to its neighbour
      // (our pictures are engravings, hatched all over, so their lines are far denser than a painting's: the gain is
      // kept low and the faintest lines dropped, or the whole frame goes white)
      vec3 leavingLines = vec3(pow(fwidth(tone(leaving)) * mix(3.2, 5.5, open), 1.35));
      vec3 nextLines = vec3(pow(fwidth(tone(next)) * mix(5.5, 3.2, open), 1.35)) * vec3(1.0, 0.93, 0.84);
      float e = burn(q);                                              // below 0: inside the hole
      // the leaving scene sinks into its lines from the moment of the burst
      leaving = mix(leaving, leavingLines + leaving * 0.07, smoothstep(0.0, 0.55, open));
      // the next scene lifts out of its lines: slowly with the hole's growth, and sooner deep inside than at the rim
      float veil = smoothstep(0.0, 0.7, 1.0 - open) * (1.0 - 0.4 * smoothstep(0.15, 0.9, -e));
      next = mix(next, nextLines + next * 0.05, veil);
      float soft = fwidth(e) * 1.5;
      gl_FragColor = vec4(mix(leaving, next, 1.0 - smoothstep(-soft, soft, e)), 1.0);
      #include <colorspace_fragment>
    }`,
});
const mixScene = sheet(mixMaterial);
const into = (renderer, held, part) => {
  if (held.width !== surfaceSize.value.x || held.height !== surfaceSize.value.y) held.setSize(surfaceSize.value.x, surfaceSize.value.y);
  renderer.setRenderTarget(held);
  renderer.clear(true, true, true);
  renderer.render(part.scene, part.camera);
  renderer.setRenderTarget(null);
};

const RADIUS_FULL = 1.5; // by this radius the hole has passed every corner of the stage
// when the bolt flashes: three quick beats
const beat = (u) => (u < 0 ? 0 : u < 0.03 ? u / 0.03 : Math.exp(-(u - 0.03) / 0.1));
export const strikeAt = (u) => Math.min(1, Math.max(beat(u), 0.7 * beat(u - 0.13), 0.5 * beat(u - 0.29)));

// where the hole opens, on the stage (across, down)
export const setCentre = (x, y) => shape.centre.value.set(x, y);

// Draw one frame of the change. `open` is 0 (the hole has not started) to 1 (it has passed every corner);
// `grow` is how far the two arms of lightning have reached (0..1), `strike` the burst's brightness now (0..1),
// `since` the seconds since they met, `tips` where the two painted bolts end on the stage just now.
export function drawChange(renderer, leaving, arriving, { open, strike, grow, since, tips, t, full = RADIUS_FULL }) { // full: the radius at which the hole has passed every corner
  shape.radius.value = full * Math.pow(open, 1.55); // slow to catch, then it runs
  shape.time.value = t;
  hole.forming.value = open > 0 && open < 1 ? 1 : 0; // the next scene's figure builds itself only while the hole is opening
  rimMaterial.uniforms.strike.value = strike;
  rimMaterial.uniforms.grow.value = grow;
  rimMaterial.uniforms.since.value = since;
  rimMaterial.uniforms.tipA.value.copy(tips[0]);
  rimMaterial.uniforms.tipB.value.copy(tips[1]);
  renderer.autoClear = false;
  if (open <= 0 || open >= 1) {
    const only = open <= 0 ? leaving : arriving;
    renderer.clear(true, true, true);
    renderer.render(only.scene, only.camera);
  } else {
    into(renderer, heldLeaving, leaving);
    into(renderer, heldNext, arriving);
    mixMaterial.uniforms.open.value = open;
    renderer.clear(true, true, true);
    renderer.render(mixScene, still);
  }
  if ((open > 0 && open < 1) || strike > 0.002 || (grow > 0 && grow < 1)) renderer.render(rimScene, still);
}

// ---- a scene arriving from under a paper page (every chapter after the first begins this way).
// As the paper's foot scrolls up, the scene under it is first only its own lines, white on dark, like an etching;
// its colour comes in along a second torn line of the same kind that follows the foot up, with a lit edge of its
// own. Between the foot and that line is a narrow dark etched band, closing as the foot rises. `foot` is where the paper's foot stands in the
// window, in shares of its height. The same holding picture and the same way of finding lines as the hole's sheet.
const revealMaterial = new THREE.ShaderMaterial({
  uniforms: { tNext: { value: heldNext.texture }, surfaceSize, ...tearUniforms, foot: { value: 1 } },
  depthWrite: false, depthTest: false,
  vertexShader: SHEET_VERTEX,
  fragmentShader: /* glsl */ `${TEAR_GLSL}
    uniform sampler2D tNext; uniform float foot;
    float tone(vec3 c) { return sqrt(dot(c, vec3(0.299, 0.587, 0.114))); }
    void main() {
      vec3 next = texture2D(tNext, gl_FragCoord.xy / surfaceSize).rgb;
      vec2 w = onWindow();
      // where the colour has come to: a narrow band under the foot, 0.06 of the window high,
      // closing as the foot rises and gone once the foot is half way up; after that the colour runs on ahead under the paper
      float colourAt = foot + 0.06 * smoothstep(0.5, 0.9, foot) - 0.25 * (1.0 - smoothstep(0.05, 0.5, foot));
      float e = w.y - (colourAt + strays(w, 4.2));                            // above 0: in colour
      float soft = fwidth(e) * 2.0;
      vec3 lines = vec3(pow(fwidth(tone(next)) * 5.0, 1.35)) * vec3(0.9, 1.0, 0.98);
      vec3 etched = lines + next * 0.05;
      vec3 c = mix(etched, next, smoothstep(-soft, soft, e));
      c *= 1.0 + 1.4 * exp(-abs(e) * windowSize.y / 3.0) * (0.6 + 0.4 * sin(time * 1.1 - w.x * 9.0)); // the colour's lit edge
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
});
const revealScene = sheet(revealMaterial);
export function drawReveal(renderer, part, foot) {
  renderer.autoClear = false;
  if (foot < -0.42) { // the colour has passed the top: the scene as it is
    renderer.clear(true, true, true);
    renderer.render(part.scene, part.camera);
    return;
  }
  into(renderer, heldNext, part);
  revealMaterial.uniforms.foot.value = foot;
  renderer.clear(true, true, true);
  renderer.render(revealScene, still);
}
// ---- one painting dissolving into the next, with no paper between. There is no line:
//   1. the leaving scene turns, all of it at once, into its own glowing outlines on dark, in the change's first half;
//   2. the next scene comes in as outlines, under a leaving one still in colour, and fills as that one drains, so the
//      window is never all black and white;
//   3. the next one eats the leaving one from the window's lower left corner up, on a slant, through a wide front broken into grains, with
//      sparks only where an outline of either scene crosses the front, so in the middle both drawings are seen at once;
//   4. the bright outlines bloom.
// Two notes. The pictures are engravings, hatched all over, so their outlines are
// looked for in a softened copy, where the hatching has melted and only the shapes' own edges are left. And the
// next scene comes toward the viewer (main.js), because the flight through the temple goes on from it.
const FULL_SHEET = { depthWrite: false, depthTest: false, blending: THREE.NoBlending, vertexShader: SHEET_VERTEX };
const softened = (options) => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, ...options });
const tones = softened({ format: THREE.RGFormat }); // how light each scene is, at half size, with its smaller copies
const mixed = softened();                           // the change itself; its fourth channel is the light of the outlines
const toneMaterial = new THREE.ShaderMaterial({
  ...FULL_SHEET, uniforms: { tLeaving: { value: heldLeaving.texture }, tNext: { value: heldNext.texture }, size: { value: new THREE.Vector2(1, 1) } },
  fragmentShader: /* glsl */ `
    uniform sampler2D tLeaving; uniform sampler2D tNext; uniform vec2 size;
    float tone(vec3 c) { return sqrt(dot(clamp(c, 0.0, 1.0), vec3(0.299, 0.587, 0.114))); }
    void main() { vec2 uv = gl_FragCoord.xy / size; gl_FragColor = vec4(tone(texture2D(tLeaving, uv).rgb), tone(texture2D(tNext, uv).rgb), 0.0, 1.0); }`,
});
const dissolveMaterial = new THREE.ShaderMaterial({
  ...FULL_SHEET,
  uniforms: { tLeaving: { value: heldLeaving.texture }, tNext: { value: heldNext.texture }, tTones: { value: tones.texture }, toneSize: toneMaterial.uniforms.size, surfaceSize, ...tearUniforms, done: { value: 0 } },
  fragmentShader: /* glsl */ `${TEAR_GLSL}
    uniform sampler2D tLeaving; uniform sampler2D tNext; uniform sampler2D tTones; uniform vec2 toneSize; uniform float done;
    // the outlines of both scenes (x: leaving, y: next): how much the tone changes across a small step
    vec2 steps(vec2 uv, float level) {
      vec2 d = exp2(level) / toneSize;
      vec2 a = textureLod(tTones, uv + vec2(d.x, 0.0), level).rg - textureLod(tTones, uv - vec2(d.x, 0.0), level).rg;
      vec2 b = textureLod(tTones, uv + vec2(0.0, d.y), level).rg - textureLod(tTones, uv - vec2(0.0, d.y), level).rg;
      return sqrt(a * a + b * b);
    }
    void main() {
      vec2 uv = gl_FragCoord.xy / surfaceSize, w = onWindow();
      vec3 leaving = texture2D(tLeaving, uv).rgb, next = texture2D(tNext, uv).rgb;
      vec2 fine = steps(uv, 0.0), broad = steps(uv, 0.8);
      vec2 lines = smoothstep(0.16, 0.62, broad) * 1.15 + smoothstep(0.08, 0.7, fine) * 0.30;
      // the front: up from the window's lower left corner on a slant, in slow bays, and broken into grains
      vec2 p = vec2(w.x * windowSize.x / windowSize.y, w.y);
      float up = 1.0 - w.y;
      float at = mix(up, w.x, 0.34); // the slant: the left side leads, half a window ahead of the right
      at = (at - 0.5) / 1.2 + 0.5 + (tTorn(p * 1.7 + vec2(time * 0.03, -time * 0.05)) - 0.47) * 0.34;
      float rough = mix(0.6, 1.0, 0.5 + 0.5 * sin(time - w.x * 10.0));
      float grain = (tTorn(p * 62.0 + 3.0) - 0.47) * 0.24 + (tCloudy(p * 430.0) - 0.5) * 0.20 + (tTorn(p * vec2(120.0, 24.0) + 8.0) - 0.47) * 0.10;
      float eased = mix(done * done * (3.0 - 2.0 * done), done, 0.75) * 1.48 - 0.20; // starts and ends clear of the window
      float edge = eased - at - grain * rough;                                       // above 0: the next scene
      float isNext = smoothstep(-0.012, 0.012, edge);
      // The two trade their colour, so the window is never all black and white: the next scene comes in as lines
      // under a leaving one still in colour, and as that one drains, the next fills. By the time the front is half way
      // up, above it is lines and below it is colour.
      float drawnOld = smoothstep(0.26, 0.45, done), drawnNew = 1.0 - smoothstep(0.34, 0.48, done);
      vec3 old = mix(leaving, vec3(lines.x) + 0.012 + leaving * 0.02, drawnOld);
      vec3 new_ = mix(next, vec3(lines.y) + 0.014 + next * 0.035, drawnNew);
      vec3 c = mix(old, new_, isNext);
      float light = mix(lines.x * drawnOld, lines.y * drawnNew, isNext);
      float spark = exp(-abs(edge) / 0.016);
      c += (vec3(1.0, 0.97, 0.9) * light * 2.2 + c * 0.35) * spark; light *= 1.0 + 2.0 * spark; // only the outlines spark, not every grain's rim
      gl_FragColor = vec4(c, light);
    }`,
});
const bloomMaterial = new THREE.ShaderMaterial({
  ...FULL_SHEET, uniforms: { tMixed: { value: mixed.texture }, surfaceSize, over: { value: 1 } },
  transparent: true, blending: THREE.NormalBlending, // (solid but for the change's last stretch, see drawDissolve)
  fragmentShader: /* glsl */ `
    uniform sampler2D tMixed; uniform vec2 surfaceSize; uniform float over;
    // the smaller copies are read at four places round each pixel, or their squares would show
    float glow(vec2 uv, float level) {
      vec2 d = exp2(level) * 0.5 / surfaceSize;
      return (textureLod(tMixed, uv + d, level).a + textureLod(tMixed, uv - d, level).a + textureLod(tMixed, uv + vec2(d.x, -d.y), level).a + textureLod(tMixed, uv + vec2(-d.x, d.y), level).a) * 0.25;
    }
    void main() {
      vec2 uv = gl_FragCoord.xy / surfaceSize;
      vec3 c = texture2D(tMixed, uv).rgb;
      float g = glow(uv, 2.0) * 0.30 + glow(uv, 3.5) * 0.30 + glow(uv, 5.0) * 0.35;
      c += vec3(1.0, 0.985, 0.95) * g * g * 1.6 + vec3(0.95, 0.98, 1.0) * g * 0.05;
      gl_FragColor = vec4(c, over);
      #include <colorspace_fragment>
    }`,
});
const toneScene = sheet(toneMaterial), dissolveScene = sheet(dissolveMaterial), bloomScene = sheet(bloomMaterial);
function dissolve(renderer) {
  const { x, y } = surfaceSize.value, hx = Math.ceil(x / 2), hy = Math.ceil(y / 2);
  if (mixed.width !== x || mixed.height !== y) { mixed.setSize(x, y); tones.setSize(hx, hy); toneMaterial.uniforms.size.value.set(hx, hy); }
  renderer.setRenderTarget(tones); renderer.render(toneScene, still);
  renderer.setRenderTarget(mixed); renderer.render(dissolveScene, still);
  renderer.setRenderTarget(null); renderer.render(bloomScene, still);
}
// `done`: how far the change has come, 0 (the leaving scene as it is) to 1 (the next)
export function drawDissolve(renderer, leaving, arriving, done) {
  renderer.autoClear = false;
  into(renderer, heldLeaving, leaving);
  into(renderer, heldNext, arriving);
  dissolveMaterial.uniforms.done.value = done;
  renderer.clear(true, true, true);
  // A scene drawn by way of a holding picture is never quite the same as one drawn straight to the screen (its
  // finest see-through lines are blended a little lighter). So over the change's first and last tenth the sheet melts
  // in and away over the scene drawn straight, and nothing jumps on the frame where the change begins or is over.
  bloomMaterial.uniforms.over.value = THREE.MathUtils.smoothstep(done, 0, 0.1) * (1 - THREE.MathUtils.smoothstep(done, 0.88, 1));
  const straight = done < 0.1 ? leaving : done > 0.88 ? arriving : null;
  if (straight) renderer.render(straight.scene, straight.camera);
  dissolve(renderer);
  bloomMaterial.uniforms.over.value = 1;
}
export function drawPlain(renderer, part) {
  renderer.autoClear = false;
  renderer.clear(true, true, true);
  renderer.render(part.scene, part.camera);
}
// make such a scene ready ahead of time, unseen (see prepareChange): call it while something else covers the stage,
// or right before the stage is drawn again in the same frame
export function prepareScene(renderer, part) {
  renderer.autoClear = false;
  into(renderer, heldNext, part);
  renderer.render(revealScene, still);
  into(renderer, heldLeaving, part);
  dissolve(renderer);
  renderer.render(part.scene, part.camera);
}

// The gentle way to the same end, for a scene that is still far down the page: its pictures go to the graphics card one or
// two to a frame, and its shaders are built in the background, so that prepareScene has almost nothing left to do. (Done in
// one go, the last three scenes froze the page for up to 0.7 s each while it was fading in.) `hurry` is asked all the way:
// once it says yes the rest is left to prepareScene at once.
const nextFrame = () => new Promise((done) => requestAnimationFrame(done));
export async function warmScene(renderer, part, hurry) {
  await nextFrame(); let began = performance.now();
  const breathe = async () => { if (performance.now() - began > 5) { await nextFrame(); began = performance.now(); } };
  // the shaders, one thing for each material; each is needed twice over: for the holding pictures and for the screen
  const things = new Map(); part.scene.traverse((o) => { for (const m of [o.material ?? []].flat()) if (!things.has(m)) things.set(m, o); });
  const building = [];
  for (const onto of [heldNext, null]) {
    for (const thing of new Set(things.values())) {
      if (hurry()) return;
      renderer.setRenderTarget(onto); building.push(renderer.compileAsync(thing, part.camera, part.scene)); renderer.setRenderTarget(null);
      await breathe();
    }
    await Promise.all(building);
  }
  // the pictures: every one that any of those shaders reads (once built, three.js knows them all)
  const pictures = new Set(), look = (v) => { if (v?.isTexture && v.image && !v.isRenderTargetTexture) pictures.add(v); };
  for (const m of things.keys()) { Object.values(m).forEach(look); Object.values(renderer.properties.get(m).uniforms ?? m.uniforms ?? {}).forEach((u) => look(u?.value)); }
  for (const picture of pictures) {
    if (hurry()) return;
    await picture.image.decode?.().catch(() => {});
    renderer.initTexture(picture);
    await breathe();
  }
  await nextFrame();
}

// Has every picture a scene uses arrived? (A scene must not be made ready before they have.)
export function picturesArrived(scene) {
  let all = true;
  const look = (v) => {
    if (!v || !v.isTexture) return;
    const img = v.image;
    if (!img || (img.complete === false) || (img.naturalWidth === 0)) all = false;
  };
  scene.traverse((o) => {
    const m = o.material;
    if (!m) return;
    Object.values(m).forEach(look);
    if (m.uniforms) Object.values(m.uniforms).forEach((u) => look(u.value));
  });
  return all;
}

// Make the next scene and the change ready ahead of time. The first time a scene is drawn the browser has to
// build its shaders and send its pictures to the graphics card, and for scene I that took a quarter of a second:
// the burst hung for that long the first time after every reload. So once, while the page is
// still fading in, everything the change will need is drawn for real: both scenes into their holding pictures,
// the mixing sheet and the rim, and the next scene straight to the screen too; then the leaving scene is drawn
// over it all in the same frame. Nothing of it is seen, and nothing is left to build when the scroll gets there.
export function prepareChange(renderer, leaving, arriving) {
  shape.radius.value = 0;
  hole.forming.value = 0;
  rimMaterial.uniforms.strike.value = 0;
  rimMaterial.uniforms.grow.value = 0;
  renderer.autoClear = false;
  into(renderer, heldLeaving, leaving);
  into(renderer, heldNext, arriving);
  renderer.clear(true, true, true);
  renderer.render(mixScene, still);
  renderer.render(arriving.scene, arriving.camera);
  renderer.clear(true, true, true);
  renderer.render(leaving.scene, leaving.camera);
  renderer.render(rimScene, still); // draws nothing: no rim, no lightning yet
}
