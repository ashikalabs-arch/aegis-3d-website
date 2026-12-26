// What every scene shares: the one drawing surface, the checking switches, and the flat pictures.
// Every scene of the page is drawn on this one surface, so that two scenes can be blended into each other.
import * as THREE from "three";
import { lighten } from "./view.js";

// stencil: the hidden mask that lets one scene show through a hole in another (change.js)
export const renderer = new THREE.WebGLRenderer({ canvas: document.getElementById("canvas"), antialias: true, alpha: true, stencil: true });
// How sharp the surface is drawn. While working, 1.5 of the screen's pixels at most: on a Retina MacBook that is
// about half the pixels of full sharpness, and the laptop stays cool.
// For the Reel, open the page with ?full and it is drawn at full sharpness (2).
export const fullSharpness = new URLSearchParams(location.search).has("full");
renderer.setPixelRatio(Math.min(window.devicePixelRatio, fullSharpness ? 2 : 1.5));
lighten(renderer); // on a phone every picture at 1600 px at most (view.js)
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.AgXToneMapping; // touches only the cover's gold bolt: every drawing is shown as drawn
renderer.toneMappingExposure = 1.05;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFShadowMap; // soft by default in this three.js; the older "soft" kind was removed
renderer.setClearColor(0x0a1216, 1);

// for checking only, from the browser's console:
//   __check.life = 4        every small movement four times larger, to look for tearing
//   __check.time = 12.5     holds the clock at that second
//   __check.flash = [1, 0]  holds the cover's left bolt lit
//   __check.blink = 1       holds Aeolus's eyes shut
//   __check.p = 0.5         holds the change from the cover into scene I at that point (0 cover, 1 scene I)
//   __check.strike = 1      holds the burst of the change lit
//   __check.grow = 0.6      holds the change's two arms of lightning at that reach
//   __check.longest         reads back the slowest drawing of one frame so far, in ms (set it to 0 to start again)
export const check = (window.__check = { life: 1, time: null, flash: null, blink: null, p: null, strike: null, grow: null, longest: 0 });

export const wave = (t, seconds, shift = 0) => Math.sin((t / seconds) * Math.PI * 2 + shift);
// 0 before `up`, eases to 1 by `top`, holds until `down`, eases back to 0 by `end` (all as shares 0..1 of an act)
export const pulse = (s, up, top, down, end) => THREE.MathUtils.smoothstep(s, up, top) * (1 - THREE.MathUtils.smoothstep(s, down, end));

// ---- flat pictures, drawn on the same surface as the 3D
// A picture used to be an <img> under or over the canvas. Now it is a sheet that fills the surface and reads the
// picture at the same place the <img> had: `box` says where the picture lies on the stage, as shares of the
// stage's width and height (left, top, size; size 1.06 is "106%"). Pictures here are 16:9, like the stage.
export const surfaceSize = { value: new THREE.Vector2(1, 1) }; // the surface's size in real pixels, kept by main.js
export const SHEET_VERTEX = /* glsl */ `void main() { gl_Position = vec4(position.xy, 1.0, 1.0); }`;
// where this pixel falls on the picture (across, down), for a shader that has `surfaceSize` and `box`
export const SHEET_PLACE = /* glsl */ `
  uniform vec2 surfaceSize; uniform vec3 box;
  vec2 onPicture() { vec2 s = gl_FragCoord.xy / surfaceSize; return (vec2(s.x, 1.0 - s.y) - box.xy) / box.z; }
`;
// ---- the hole between two scenes, and the next scene forming inside it
// The hole's place and size live here because two things need them: change.js, which cuts and rims the hole, and
// every material of a scene that arrives through one, which builds itself out of crumbs of light behind the rim.
export const hole = {
  centre: { value: new THREE.Vector2(0.57, 0.46) }, // where it opens on the stage (across, down; 0..1)
  radius: { value: 0 }, // how far it has burnt, in stage heights
  time: { value: 0 },
  forming: { value: 0 }, // 1 while a hole is opening on the arriving scene, 0 otherwise
};
export const formingUniforms = { holeCentre: hole.centre, holeRadius: hole.radius, holeTime: hole.time, forming: hole.forming };
// For any shader of an arriving scene. formFrom(colour, q, grain): q is the pixel's place on the stage (across,
// down), grain the place its crumbs are tied to (the stage for a flat picture, the figure's own body for a
// figure, so its crumbs ride on it). Just inside the burning rim there is nothing yet, only the dark; a little
// further in, scattered crumbs, each white-hot as it arrives; FORM_DEPTH further in, the thing is whole. Used for
// the figure and his wind.
// burnAt() must stay the same as burn() in change.js: it is the same edge.
export const FORM_DEPTH = 0.32; // stage heights
export const FORM_GLSL = /* glsl */ `
  uniform vec2 holeCentre; uniform float holeRadius; uniform float holeTime; uniform float forming;
  float hHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float hCloudy(vec2 p) {
    vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hHash(i), hHash(i + vec2(1.0, 0.0)), f.x), mix(hHash(i + vec2(0.0, 1.0)), hHash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  float hTorn(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * hCloudy(p); p = p * 2.03 + 17.1; a *= 0.5; } return s; }
  float burnAt(vec2 q) {
    vec2 d = (q - holeCentre) * vec2(16.0 / 9.0, 1.0);
    float rag = min(0.26, holeRadius * 0.85);
    float n = hTorn(d * 4.5 + 3.7) + 0.35 * hTorn(d * 14.0 - holeTime * 0.12);
    return length(d) - holeRadius + (n - 0.65) * rag;
  }
  vec3 formFrom(vec3 colour, vec2 q, vec2 grain) {
    if (forming < 0.5) return colour;
    float whole = clamp(-burnAt(q) / ${FORM_DEPTH.toFixed(3)}, 0.0, 1.0);          // 0 at the rim, 1 once well inside
    float n = 0.55 * hCloudy(grain * 5.0 + 3.0) + 0.3 * hHash(floor(grain * 230.0)) + 0.15 * hHash(floor(grain.yx * 97.0 + 0.5));
    float t = whole * 1.3 - 0.14;
    if (n > t) discard;
    return mix(colour, vec3(1.0, 0.97, 0.88) * 1.25, 1.0 - smoothstep(0.0, 0.16, t - n));
  }
`;

// front: false lays the sheet behind everything (a sky); true lays it over everything (a cloud in front);
// forms: true lets the picture build itself out of crumbs when its scene arrives through a hole
export function pictureSheet(url, box, { front = false, forms = false } = {}) {
  const map = new THREE.TextureLoader().load(url);
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.ShaderMaterial({
    transparent: front, depthWrite: false, depthTest: !front,
    uniforms: { map: { value: map }, surfaceSize, box: { value: new THREE.Vector3(box.left, box.top, box.size) }, ...(forms ? formingUniforms : {}) },
    vertexShader: SHEET_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D map;
      ${SHEET_PLACE}
      ${forms ? FORM_GLSL : ""}
      void main() {
        vec2 p = onPicture();
        if (p.x < 0.0 || p.x > 1.0 || p.y < 0.0 || p.y > 1.0) discard;
        gl_FragColor = texture2D(map, vec2(p.x, 1.0 - p.y));
        ${forms ? "vec2 q = vec2(gl_FragCoord.x / surfaceSize.x, 1.0 - gl_FragCoord.y / surfaceSize.y); gl_FragColor.rgb = formFrom(gl_FragColor.rgb, q, q * vec2(16.0 / 9.0, 1.0) * 1.22);" : ""}
        #include <colorspace_fragment>
      }
    `,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  mesh.frustumCulled = false;
  mesh.renderOrder = front ? 100 : -100;
  // slide the picture by a share of the stage, as the mouse leans the view
  const slide = (x, y) => material.uniforms.box.value.set(box.left + x, box.top + y, box.size);
  return { mesh, material, slide };
}
