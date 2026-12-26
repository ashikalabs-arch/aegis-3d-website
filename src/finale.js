// The finale: the same night over Los Angeles as the cover, calm now. Zeus leans on the ridge of the house as on a
// garden wall and has set his gold bolt on it; the roofer sits with his coffee. With the scroll the bolt lights up and its
// light runs down the roof, one row of shingles after another, and the page's footer, which is printed on the shingles,
// lights up as it arrives; the last headline comes up from behind the ridge.
// Nobody makes a big move here:
// they breathe, and the wind is in his hair and cloak. So there are no 3D bodies: it is one sheet that lays the drawing's
// own layers over one another, and what moves is light.
import * as THREE from "three";
import { renderer, surfaceSize, SHEET_VERTEX } from "./stage.js";

const manager = new THREE.LoadingManager();
const ready = new Promise((done) => { manager.onLoad = done; });
const loader = new THREE.TextureLoader(manager);
const picture = (name) => { const map = loader.load(`/img/scene5-${name}.webp`); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy()); return map; };
const { smoothstep } = THREE.MathUtils;

// where the layers lie on the drawing (across and down, 0..1): left, top, right, bottom
const ZEUS = [0, 0.1516, 0.5379, 0.7144], ROOFER = [0.7577, 0.4876, 0.9151, 0.8098], BOLT = [0.48272, 0.37908, 0.53382, 0.70654];
const FOOT = new THREE.Vector2(0.4934, 0.7), RIDGE = 0.6915; // where the bolt stands; the height of the ridge
// the drawing is shown a little larger than the stage, round this point, so that its edges stay out of sight as it slides
const GROW = 1.05, ROUND = new THREE.Vector2(0.5, 0.66);
const SQUASH = 0.62; // the light runs further along the roof than down it
const box = ([a, b, c, d]) => ({ value: new THREE.Vector4(a, b, c, d) });
const uniforms = {
  night: { value: picture("night") }, zeus: { value: picture("zeus") }, roofer: { value: picture("roofer") }, bolt: { value: picture("bolt") },
  zeusBox: box(ZEUS), rooferBox: box(ROOFER), boltBox: box(BOLT), surfaceSize, time: { value: 0 },
  near: { value: new THREE.Vector2() }, far: { value: new THREE.Vector2() }, // how far the roof and its people, and the sky, have slid
  lit: { value: 0 }, run: { value: 0 }, // the bolt's light, 0..1; how far it has run over the roof, in heights of the drawing
};
const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  uniforms, depthWrite: false, depthTest: false, vertexShader: SHEET_VERTEX,
  fragmentShader: /* glsl */ `
    uniform sampler2D night; uniform sampler2D zeus; uniform sampler2D roofer; uniform sampler2D bolt;
    uniform vec4 zeusBox; uniform vec4 rooferBox; uniform vec4 boltBox; uniform vec2 surfaceSize; uniform vec2 near; uniform vec2 far;
    uniform float time; uniform float lit; uniform float run;
    const float RIDGE = ${RIDGE.toFixed(4)}; const vec2 FOOT = vec2(${FOOT.x}, ${FOOT.y.toFixed(3)});
    const vec3 GOLD = vec3(1.0, 0.62, 0.20);
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float cloudy(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
    // a layer of the drawing at p; nothing outside its own box. (Always read, and masked after: read only inside the box, the
    // graphics card guessed the wrong size of copy along the box's edge and a thin line showed there.)
    vec4 layer(sampler2D map, vec4 b, vec2 p, float blur) {
      vec2 q = (p - b.xy) / (b.zw - b.xy); vec4 c = texture2D(map, vec2(q.x, 1.0 - q.y), blur);
      return c * step(0.0, q.x) * step(0.0, q.y) * step(q.x, 1.0) * step(q.y, 1.0);
    }
    float tone(vec3 c) { return dot(c, vec3(0.3, 0.59, 0.11)); }
    void main() {
      vec2 s = gl_FragCoord.xy / surfaceSize; s.y = 1.0 - s.y;
      const vec2 ROUND = vec2(${ROUND.x}, ${ROUND.y}); vec2 p = (s - ROUND - near) / ${GROW} + ROUND, sky = (s - ROUND - far) / ${GROW} + ROUND;
      vec2 wide = vec2(16.0 / 9.0, 1.0);
      // how far this place is from the bolt, as the light falls through the air
      vec2 a = vec2(0.5215, 0.40) * wide, ba = FOOT * wide - a; float along = clamp(dot(p * wide - a, ba) / dot(ba, ba), 0.0, 1.0), air = length(p * wide - a - ba * along);
      float flicker = 0.94 + 0.06 * cloudy(vec2(time * 5.0, 3.0)); float shine = lit * flicker;
      vec3 c;
      if (p.y < RIDGE) {                                                         // the night: stars and the city's lights, each on its own rhythm
        vec2 q = vec2(sky.x, min(sky.y, RIDGE - 0.004)); c = texture2D(night, vec2(q.x, 1.0 - q.y)).rgb;
        vec3 haze = texture2D(night, vec2(q.x, 1.0 - q.y), 4.0).rgb; float point = smoothstep(0.02, 0.14, tone(c) - tone(haze));
        bool city = q.y > 0.60;
        float swell = city ? cloudy(q * vec2(250.0, 141.0) + vec2(time * 0.9, -time * 0.55)) * 0.6 + cloudy(q * vec2(150.0, 84.0) - vec2(time * 0.45, time * 0.7)) * 0.4
                           : cloudy(q * vec2(190.0, 107.0) + time * 0.5);
        c *= mix(1.0, (city ? 0.45 : 0.40) + 1.5 * smoothstep(0.25, 0.75, swell), point);
        c += GOLD * shine * (0.30 * exp(-air * 15.0) + 0.022 * exp(-air * 5.0));
      } else {                                                                   // the roof
        c = texture2D(night, vec2(p.x, 1.0 - p.y)).rgb;
        float low = p.y - RIDGE; c *= 1.0 - 0.40 * smoothstep(0.03, 0.11, low);    // quieter where the footer is printed
        // their shadows on it
        float shadow = max(layer(roofer, rooferBox, p - vec2(0.006, 0.008), 4.0).a, 0.8 * layer(zeus, zeusBox, p - vec2(0.003, 0.012), 4.0).a); c *= 1.0 - 0.62 * shadow;
        // the light runs over it row by row: a bright front, and behind it a warm light that stays, strongest near the bolt
        float row = floor(low / 0.0283); vec2 tile = vec2(floor(p.x / 0.036 + 0.5 * mod(row, 2.0)), row);
        float d = length(vec2((p.x - FOOT.x) * wide.x * ${SQUASH}, low)), step_ = length(vec2((tile.x * 0.036 - FOOT.x) * wide.x * ${SQUASH}, row * 0.0283));
        d = mix(d, step_, 0.45) + (hash(tile) - 0.5) * 0.03;
        float passed = smoothstep(0.0, 0.05, run - d) * step(0.001, run), front = passed * exp(-max(0.0, run - d) * 7.0);
        float stays = passed * (1.05 * exp(-d * 6.5) + 0.05);
        c += (c * 3.4 + 0.010) * GOLD * (stays * flicker + 1.7 * front * (1.0 - smoothstep(0.75, 1.35, run)));
      }
      // Zeus: he breathes, and the night wind is in his hair, his beard and his cloak. His hand, the bolt and the arm on the ridge hold still.
      float body = (1.0 - smoothstep(0.30, 0.43, p.x)) * (1.0 - smoothstep(0.52, 0.67, p.y));
      float hair = (1.0 - smoothstep(0.20, 0.30, p.x)) * (1.0 - smoothstep(0.34, 0.44, p.y)), beard = exp(-dot((p - vec2(0.262, 0.45)) * vec2(16.0, 13.0), (p - vec2(0.262, 0.45)) * vec2(16.0, 13.0)));
      float cloak = (1.0 - smoothstep(0.02, 0.13, p.x)) * smoothstep(0.36, 0.48, p.y) * (1.0 - smoothstep(0.60, 0.69, p.y));
      vec2 z = p; z.y += 0.0016 * sin(time * 1.15) * body;
      z += hair * vec2(0.0022 * sin(time * 1.3 + p.y * 24.0 + p.x * 10.0), 0.0013 * sin(time * 1.0 + p.x * 34.0)) + beard * vec2(0.0012 * sin(time * 1.1 + p.y * 30.0), 0.0);
      z += cloak * vec2(0.0035 * sin(time * 1.5 + p.y * 22.0 + p.x * 16.0), 0.0035 * sin(time * 1.2 + p.x * 30.0));
      vec4 him = layer(zeus, zeusBox, z, 0.0); him.rgb += him.rgb * GOLD * shine * 1.15 * exp(-air * 7.5); c = mix(c, him.rgb, him.a);
      vec4 man = layer(roofer, rooferBox, p, 0.0); c = mix(c, man.rgb, man.a);
      // the bolt: dull gold, then white-gold
      vec4 b = layer(bolt, boltBox, p, 0.0); vec3 dull = tone(b.rgb) * vec3(0.46, 0.40, 0.34); c = mix(c, mix(dull, b.rgb * (1.05 + 0.35 * flicker), lit), b.a);
      c += GOLD * shine * 0.10 * exp(-air * 22.0);
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
}));
sheet.frustumCulled = false;
const scene = new THREE.Scene(), camera = new THREE.Camera(); scene.add(sheet); // (the sheet places itself)

// ---- the words: a layer over the stage, the same size as it (index.html, #last; src/last.css)
const layer = document.getElementById("last"), words = layer.querySelector(".up"), risen = words.firstElementChild, man = layer.querySelector(".man");
const printed = [...layer.querySelectorAll("footer [data-lit]")].map((el) => ({ el, d: 0, was: -1 }));
const onStage = (u, v) => [ROUND.x + (u - ROUND.x) * GROW, ROUND.y + (v - ROUND.y) * GROW];
{
  const [l, t] = onStage(ROOFER[0], ROOFER[1]), [r, b] = onStage(ROOFER[2], ROOFER[3]), ridge = onStage(0, RIDGE + 0.004)[1];
  Object.assign(man.style, { left: `${l * 100}%`, top: `${t * 100}%`, width: `${(r - l) * 100}%`, height: `${(b - t) * 100}%` });
  layer.style.setProperty("--ridge", `${ridge * 100}%`);
}
let size = null; document.fonts.ready.then(() => size && resize(...size));
function resize(W, H) { size = [W, H]; // how far each word of the footer is from the bolt, as the light runs
  const at = layer.getBoundingClientRect(), [fx, fy] = onStage(FOOT.x, RIDGE);
  for (const word of printed) { const b = word.el.getBoundingClientRect(); word.d = Math.hypot(((b.left - at.left + Math.min(b.width, 90) / 2) / W - fx) * (16 / 9) * SQUASH, (b.top + b.height / 2 - at.top) / H - fy) / GROW; }
}

// f: windows of scrolling since the hole began to open
const LIT = [1.1, 1.5], RUN = [1.5, 2.45], RISE = [1.45, 2.4];
export const LASTS = 2.65; // where the page ends
function update({ t, eased, W, H, f = 0 }) {
  uniforms.time.value = t;
  uniforms.near.value.set((-eased.x * 18) / W, (-eased.y * 8) / H); uniforms.far.value.set((-eased.x * 8) / W, (-eased.y * 3) / H);
  const lit = smoothstep(f, ...LIT), run = THREE.MathUtils.clamp((f - RUN[0]) / (RUN[1] - RUN[0]), 0, 1) * 1.4;
  uniforms.lit.value = lit; uniforms.run.value = run;
  for (const word of printed) { const on = Math.round(smoothstep(run - word.d, 0, 0.12) * 100) / 100; if (on !== word.was) { word.was = on; word.el.style.opacity = on; } }
  // the headline comes up from behind the ridge at the scroll's own pace and settles in the sky
  const x = THREE.MathUtils.clamp((f - RISE[0]) / (RISE[1] - RISE[0]), 0, 1); risen.style.transform = `translate3d(0, ${((1 - (1.5 * x - 0.5 * x * x * x)) * 100).toFixed(3)}%, 0)`;
  const slide = `translate3d(${uniforms.near.value.x * W}px, ${uniforms.near.value.y * H}px, 0)`; man.style.transform = slide; layer.querySelector("footer").style.transform = slide;
}
// shown only once the hole has passed every corner (the drawn roofer then stands in front of the headline)
let open = null;
const show = (on) => { if (on !== open) { open = on; layer.classList.toggle("on", on); layer.inert = !on; } };
show(false);
export const finale = { name: "finale", scene, camera, ready, resize, update, show };
