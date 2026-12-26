// Scene IV, Solar: late afternoon over Los Angeles. A safety-orange plug swings down out of the sky, past the
// viewer, into the socket on the near roof; the panels wake and turn over in a wave that runs to the horizon, and the
// windows light behind it; then the sun goes down and the windows stay lit. Helios does it all (helios.js): the sun hangs
// from one of his fists, and the cord runs out of it, through the other, to the plug.
// Everything near is solid and wears the drawings. Nothing is lit: the drawings
// are already in the evening's shade, and one small piece of shader (AIR) grades every surface alike, from the golden
// hour to the night. The whole scene is worked out from `s`, windows of scrolling since it began.
import * as THREE from "three";
import { check, renderer } from "./stage.js";
import { makeHelios } from "./helios.js";

const manager = new THREE.LoadingManager();
export const ready = new Promise((done) => { manager.onLoad = done; });
const loader = new THREE.TextureLoader(manager), anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
function drawing(file, repeat = false) {
  const map = loader.load(`/img/${file}.webp`);
  map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = anisotropy;
  if (repeat) map.wrapS = map.wrapT = THREE.MirroredRepeatWrapping;
  return map;
}
const maps = { far: drawing("scene4-far"), front: drawing("scene4-front"), garage: drawing("scene4-garage"), side: drawing("scene4-side"), flats: drawing("scene4-flats"), panel: drawing("scene4-panel"), socket: drawing("scene4-socket"), trees: drawing("scene4-trees"), shingles: drawing("scene3-shingles", true), grass: drawing("scene3-grass", true) };

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.1, 4000);
const { clamp, smoothstep, lerp } = THREE.MathUtils;
const rand = (a, b = 0) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };

// ---- shared by every surface: how far the wave has run (m from the socket), how far the day has gone (0..1), the clock
const heart = new THREE.Vector3();
const air = { reach: { value: 0 }, dusk: { value: 0 }, time: { value: 0 }, heart: { value: heart } };
const AIR = /* glsl */ `
  uniform float reach; uniform float dusk; uniform float time; uniform vec3 heart;
  float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  // a drawn colour at this hour and this distance
  vec3 atHour(vec3 c, float far) {
    vec3 tint = mix(mix(vec3(1.0), vec3(1.0, 0.60, 0.72), smoothstep(0.0, 0.45, dusk)), vec3(0.17, 0.19, 0.46), smoothstep(0.35, 1.0, dusk));
    vec3 haze = mix(mix(vec3(0.46, 0.30, 0.29), vec3(0.42, 0.17, 0.22), smoothstep(0.0, 0.45, dusk)), vec3(0.030, 0.030, 0.095), smoothstep(0.4, 1.0, dusk));
    return mix(c * tint, haze, 0.72 * (1.0 - exp(-far / 330.0)));
  }
  // the wave's bright front as it goes over a thing that stands d metres from the socket
  float front(float d) { float w = 2.2 + d * 0.09; return step(0.01, reach) * exp(-pow((reach - d) / w, 2.0)); }
`;
const surface = (options) => new THREE.ShaderMaterial({ ...options, uniforms: { ...air, ...options.uniforms }, toneMapped: false });
const VERT = /* glsl */ `#ifdef USE_INSTANCING
    mat4 place = modelMatrix * instanceMatrix;
  #else
    mat4 place = modelMatrix;
  #endif`;

// ---- geometry by hand: flat faces, each with its own drawing (kind: 0 front wall, 1 right side, 2 left side, 3 roof, 4 trim)
function faces() {
  const at = [], uv = [], kind = [], index = [];
  return {
    add(points, uvs, k) { const n = at.length / 3; points.forEach((p) => at.push(...p)); uvs.forEach((q) => uv.push(...q)); points.forEach(() => kind.push(k)); for (let i = 1; i < points.length - 1; i++) index.push(n, n + i, n + i + 1); return this; },
    box([x0, y0, z0], [x1, y1, z1], k) {
      const U = [[0, 0], [1, 0], [1, 1], [0, 1]];
      return this.add([[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], U, k).add([[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], U, k)
        .add([[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], U, k).add([[x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]], U, k);
    },
    done() { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(at, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute("kind", new THREE.Float32BufferAttribute(kind, 1)); g.setIndex(index); g.computeVertexNormals(); return g; },
  };
}
const HOUSE = { w: 7.4, d: 7.2, h: 3.3, rise: 2.15, over: 0.45 };
const SLOPE = Math.atan(HOUSE.rise / (HOUSE.d / 2)), RUN = Math.hypot(HOUSE.rise, HOUSE.d / 2);
const TILE = 3.1; // metres one copy of the shingle drawing covers
function gabled({ w, d, h, rise, over }, backToo = false) {
  const g = faces(), x = w / 2, z = d / 2, top = h + rise, down = (over / z) * rise, X = x + over, Z = z + over, run = Math.hypot(rise + down, Z) / TILE;
  g.add([[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z]], [[0, 0], [1, 0], [1, 0.6], [0, 0.6]], 0);
  for (const s of [1, -1]) g.add([[s * x, 0, s * z], [s * x, 0, -s * z], [s * x, h, -s * z], [s * x, top, 0], [s * x, h, s * z]], [[0, 0], [1, 0], [1, h / top], [0.5, 1], [0, h / top]], s > 0 ? 1 : 2);
  g.add([[-X, h - down, Z], [X, h - down, Z], [X, top, 0], [-X, top, 0]], [[0, 0], [(2 * X) / TILE, 0], [(2 * X) / TILE, run], [0, run]], 3);
  if (backToo) g.add([[X, h - down, -Z], [-X, h - down, -Z], [-X, top, 0], [X, top, 0]], [[0, 0], [(2 * X) / TILE, 0], [(2 * X) / TILE, run], [0, run]], 3);
  // the gable's board along the two slopes, and the eaves' board under the front slope
  for (const s of [1, -1]) g.add([[s * X, h - down - 0.2, Z], [s * X, top - 0.2, 0], [s * X, top + 0.02, 0], [s * X, h - down + 0.02, Z]], [[0, 0], [1, 0], [1, 1], [0, 1]], 4).add([[s * X, top - 0.2, 0], [s * X, h - down - 0.2, -Z], [s * X, h - down + 0.02, -Z], [s * X, top + 0.02, 0]], [[0, 0], [1, 0], [1, 1], [0, 1]], 4);
  g.add([[-X, h - down - 0.2, Z], [X, h - down - 0.2, Z], [X, h - down + 0.02, Z], [-X, h - down + 0.02, Z]], [[0, 0], [1, 0], [1, 1], [0, 1]], 4);
  g.box([-X, top - 0.05, -0.16], [X, top + 0.13, 0.16], 5); // the ridge, which the low sun catches
  return g.done();
}
function flatRoofed(w, d, h) {
  const g = faces(), x = w / 2, z = d / 2;
  g.add([[-x, 0, z], [x, 0, z], [x, h, z], [-x, h, z]], [[0, 0], [1, 0], [1, 1], [0, 1]], 0);
  for (const s of [1, -1]) g.add([[s * x, 0, s * z], [s * x, 0, -s * z], [s * x, h, -s * z], [s * x, h, s * z]], [[0, 0], [1, 0], [1, 0.7], [0, 0.7]], s > 0 ? 1 : 2);
  g.add([[-x, h, z], [x, h, z], [x, h, -z], [-x, h, -z]], [[0, 0], [w / TILE, 0], [w / TILE, d / TILE], [0, d / TILE]], 3);
  g.box([-x - 0.12, h - 0.1, z - 0.1], [x + 0.12, h + 0.28, z + 0.12], 4).box([x - 0.12, h + 0.0, -z], [x + 0.12, h + 0.3, z], 5);
  return g.done();
}
const houseMaterial = (frontMap, { near = false, cells = new THREE.Vector2(2, 1) } = {}) => // (cells: how its front's windows divide, so that each lights whole)
  surface({
  uniforms: { cells: { value: cells }, frontMap: { value: frontMap }, sideMap: { value: maps.side }, roofMap: { value: maps.shingles } },
  side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    attribute float kind; varying vec2 vUv; varying float vKind; varying float vFar; varying float vAway; varying vec3 vSeed; varying vec3 vWorld;
    uniform vec3 heart;
    void main() {
      ${VERT}
      vec4 w = place * vec4(position, 1.0); vWorld = w.xyz;
      vUv = uv; vKind = kind; vFar = distance(w.xyz, cameraPosition); vAway = distance(place[3].xz, heart.xz);
      vec2 q = floor(place[3].xz * 3.0); vSeed = fract(sin(vec3(dot(q, vec2(12.9, 78.2)), dot(q, vec2(39.3, 11.1)), dot(q, vec2(73.1, 52.2)))) * 43758.5);
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */ `${AIR}
    uniform sampler2D frontMap; uniform sampler2D sideMap; uniform sampler2D roofMap; uniform vec2 cells;
    varying vec2 vUv; varying float vKind; varying float vFar; varying float vAway; varying vec3 vSeed; varying vec3 vWorld;
    void main() {
      vec3 c; float glow = 0.0; float away = ${near ? "distance(vWorld.xz, heart.xz)" : "vAway"};
      if (vKind < 2.5) {                                                          // a wall, with its windows
        vec4 d = vKind < 0.5 ? texture2D(frontMap, vUv) : texture2D(sideMap, vUv);
        vec3 paint = mix(vec3(0.92, 0.86, 1.0), mix(vec3(1.05, 0.88, 0.86), vec3(0.78, 0.86, 1.06), vSeed.y), 0.8) * (0.72 + 0.34 * vSeed.x);
        c = d.rgb * paint * vec3(0.62, 0.56, 0.74);
        if (vKind > 0.5) c *= vKind < 1.5 ? vec3(1.55, 1.12, 0.74) : vec3(0.62, 0.60, 0.78);   // the side the sun is on, and the other
        float pane = 1.0 - d.a;
        if (pane > 0.02) {
          float which = hash((vKind < 0.5 ? floor(vUv * cells * 0.999) : vec2(5.0, vKind)) + vSeed.xy * 37.0);
          float on = smoothstep(0.0, 1.0, (reach - away - 3.0) / (3.0 + away * 0.10) - which * 1.6) * max(step(0.30, hash(vec2(which, vSeed.z))), smoothstep(0.35, 0.75, dusk) * step(0.10, hash(vec2(which, vSeed.z))));
          vec3 dark = mix(vec3(0.075, 0.06, 0.16), vec3(0.52, 0.33, 0.16), 0.35 * vUv.y), warm = mix(vec3(1.0, 0.50, 0.10), vec3(1.0, 0.74, 0.32), which);
          c = mix(c, mix(dark, warm, on * (0.72 + 0.28 * dusk)), pane); glow = pane * on;
        }
      } else if (vKind < 3.5) {                                                    // shingles, or a flat roof
        vec3 hue = mix(mix(vec3(0.60, 0.50, 0.98), vec3(0.98, 0.56, 0.78), vSeed.x), vec3(0.50, 0.60, 1.10), step(0.62, vSeed.z));
        c = texture2D(roofMap, vUv).rgb * hue * ${near ? "0.92" : "0.98"};
        c *= 0.9 + 0.2 * vSeed.y;
      } else if (vKind < 4.5) c = vec3(0.40, 0.35, 0.52) * (0.8 + 0.3 * vSeed.x) * mix(0.35, 1.0, step(0.14, vUv.y));
      else { float g = dot(texture2D(roofMap, vec2(vWorld.x * 0.42 + vWorld.z * 0.2, vUv.y * 0.34 + 0.1)).rgb, vec3(0.3, 0.6, 0.1)); c = mix(vec3(0.20, 0.085, 0.05), vec3(1.0, 0.56, 0.14), smoothstep(0.02, 0.30, g)); } // the ridge caps, gold with the last sun
      vec3 shown = atHour(c, vFar);
      if (vKind > 4.5) shown = mix(shown, atHour(vec3(0.25, 0.2, 0.36), vFar), smoothstep(0.1, 0.5, dusk));
      shown = mix(shown, mix(c, atHour(c, vFar), 0.25 * (1.0 - dusk)), glow);         // a lit window keeps its own light
      shown += (dot(shown, vec3(0.3, 0.5, 0.2)) * vec3(4.2, 2.0, 0.10) + vec3(0.10, 0.04, 0.0)) * front(away) * ${near ? "0.4" : "1.0"} * (1.0 - 0.7 * dusk);
      gl_FragColor = vec4(shown, 1.0);
      #include <colorspace_fragment>
    }`,
});

// ---- the panels. One mesh of them all: each lies dull on its roof until the wave comes, stands up on its edge, goes
// over once, and comes to rest tilted up to the sun, blazing.
const PANEL = { w: 1.5, h: 1.22, thick: 0.07 };
const panelMaterial = surface({
  uniforms: { map: { value: maps.panel } }, side: THREE.DoubleSide,
  vertexShader: /* glsl */ `
    uniform float reach; uniform vec3 heart;
    varying vec2 vUv; varying float vFar; varying float vAway; varying float vWake; varying float vTurn; varying float vFace; varying float vSeed;
    void main() {
      vec3 spot = (modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
      vSeed = fract(sin(dot(floor(spot.xz * 7.0), vec2(12.9898, 78.233))) * 43758.5453);
      vAway = distance(spot.xz, heart.xz);
      float takes = 7.0 + vAway * 0.30, p = clamp((reach - vAway - vSeed * takes * 0.35) / takes, 0.0, 1.0);
      float turn = p * p * (3.0 - 2.0 * p), back = 1.0 + 0.35 * sin(p * 3.1416) * (1.0 - p);
      float angle = -6.2832 * min(1.0, turn * back) - 0.5 * smoothstep(0.55, 1.0, p);   // over once, and up to the sun
      float c = cos(angle), s = sin(angle);
      vec3 q = vec3(position.x, position.y * c - position.z * s, position.y * s + position.z * c);
      q.z += sin(min(1.0, turn * back) * 3.1416) * 0.75 + 0.30 * smoothstep(0.55, 1.0, p);  // it needs room to turn
      vec4 w = modelMatrix * instanceMatrix * vec4(q, 1.0);
      vUv = uv; vFar = distance(w.xyz, cameraPosition); vWake = smoothstep(0.45, 0.95, p); vTurn = p; vFace = normal.z;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */ `${AIR}
    uniform sampler2D map;
    varying vec2 vUv; varying float vFar; varying float vAway; varying float vWake; varying float vTurn; varying float vFace; varying float vSeed;
    void main() {
      vec3 c, blaze = vec3(0.0); float lit = 0.0;
      if (vFace > 0.5) {
        vec3 d = texture2D(map, vUv).rgb; float lines = smoothstep(0.10, 0.42, dot(d, vec3(0.3, 0.6, 0.1)));
        c = d * vec3(0.80, 0.78, 1.15) + vec3(0.012, 0.010, 0.03);
        float g = vUv.x * 0.55 + vUv.y * 0.75 + vSeed * 0.7 - 0.45 + 0.05 * sin(time * 0.6 + vSeed * 9.0);   // the sun's reflection, lying aslant
        blaze = mix(vec3(0.98, 0.27, 0.012), vec3(1.0, 0.60, 0.07), smoothstep(-0.15, 0.6, g));
        blaze = mix(blaze, vec3(1.0, 0.93, 0.62), exp(-pow((g - 0.55) / 0.15, 2.0)));
        float fresh = exp(-max(0.0, reach - vAway - 8.0 - vAway * 0.3) / (12.0 + vAway * 0.5));
        blaze = mix(blaze, vec3(1.0, 0.90, 0.52), 0.55 * fresh);
        blaze *= 1.0 - 0.62 * lines;
        lit = vWake * (1.0 - smoothstep(0.12, 0.62, dusk));
        c = mix(c, vec3(0.10, 0.10, 0.34) * (1.0 - 0.5 * lines) + d * 0.5, smoothstep(0.3, 0.8, dusk) * vWake);   // after sunset: the deep blue of the sky in them
      } else if (vFace < -0.5) c = vec3(0.13, 0.11, 0.21) * (0.8 + 0.4 * step(0.06, min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y))));
      else c = vec3(0.50, 0.46, 0.62);
      vec3 shown = mix(atHour(c, vFar), blaze, lit);
      float mid = exp(-pow((vTurn - 0.5) / 0.22, 2.0)) * step(0.001, vTurn) * step(vTurn, 0.999);
      shown += (vFace > 0.5 ? vec3(1.0, 0.74, 0.32) * 0.6 : vec3(0.75, 0.26, 0.03) * 0.5) * mid * (1.0 - 0.8 * dusk);             // it flashes as it goes over
      gl_FragColor = vec4(shown, 1.0);
      #include <colorspace_fragment>
    }`,
});
const panelShape = (() => {
  const g = new THREE.BoxGeometry(PANEL.w, PANEL.h, PANEL.thick); return g;
})();
const panelSpots = [], glintSpots = []; // matrices; [position, size]
const dummy = new THREE.Object3D(), onHouse = new THREE.Matrix4();
function panelsOn(matrix, { cols, rows, scale = 1, tilt = -(Math.PI / 2 - SLOPE), base }) {
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    dummy.position.set(base.x + (c - (cols - 1) / 2) * (PANEL.w * scale + 0.09), base.y, base.z); dummy.rotation.set(tilt, 0, 0); dummy.scale.setScalar(scale); dummy.updateMatrix();
    const up = (r - (rows - 1) / 2) * (PANEL.h * scale + 0.09);
    onHouse.copy(dummy.matrix); onHouse.setPosition(dummy.position.x, base.y + up * Math.cos(tilt) + 0.09 * -Math.sin(tilt), base.z + up * Math.sin(tilt) + 0.09 * Math.cos(tilt));
    panelSpots.push(matrix.clone().multiply(onHouse));
  }
}

// ---- the near house, coming in from the lower left corner, with the socket on its ridge
const nearHouse = new THREE.Group();
const NEAR = { w: 12, d: 9.4, h: 2.6, rise: 2.6, over: 0.5 };
const nearBody = new THREE.Mesh(gabled(NEAR, true), houseMaterial(maps.front, { near: true })); nearBody.position.x = -1.55; nearHouse.add(nearBody); // (its gable end stops just short of Helios's leg)
nearHouse.rotation.y = -0.49;
nearHouse.position.set(-5.45, 0, -3.2);
scene.add(nearHouse);
nearHouse.updateMatrixWorld(true);
const RIDGE = NEAR.h + NEAR.rise, NEAR_SLOPE = Math.atan(NEAR.rise / (NEAR.d / 2));
const plateMaterial = surface({
  uniforms: { map: { value: maps.socket } },
  vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vN; varying float vFar; void main() { vUv = uv; vN = normal; vec4 w = modelMatrix * vec4(position, 1.0); vFar = distance(w.xyz, cameraPosition); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */ `${AIR}
    uniform sampler2D map; varying vec2 vUv; varying vec3 vN; varying float vFar;
    void main() {
      vec3 c = vN.y > 0.5 ? texture2D(map, vUv.yx).rgb : vec3(0.36, 0.19, 0.045) * (0.7 + 0.5 * vUv.y);
      vec3 shown = atHour(c, vFar) + vec3(1.0, 0.78, 0.4) * front(0.0) * 0.5;
      gl_FragColor = vec4(shown, 1.0);
      #include <colorspace_fragment>
    }`,
});
const PLATE = { w: 1.5, d: 1.05, high: 0.2 };
const plate = new THREE.Mesh(new THREE.BoxGeometry(PLATE.w, PLATE.high, PLATE.d), plateMaterial);
plate.position.set(4.0, RIDGE + 0.34, 0.24); plate.rotation.x = 0.72;
nearHouse.add(plate);
plate.updateMatrixWorld(true);
const HOLE = new THREE.Vector3(-0.31, PLATE.high / 2, 0).applyMatrix4(plate.matrixWorld); // the left one of its two sockets
heart.copy(HOLE);
const OUT = new THREE.Vector3(0, 1, 0).transformDirection(plate.matrixWorld); // straight out of the plate
{ // its own panels, large: four along the slope that faces us
  const z = NEAR.d / 4 + 0.15, y = NEAR.h + NEAR.rise / 2 - 0.08;
  panelsOn(nearHouse.matrixWorld, { cols: 4, rows: 1, scale: 2.05, tilt: -(Math.PI / 2 - NEAR_SLOPE), base: { x: -1.95, y, z } });
}

// ---- the city: rows of houses behind one another, each row wider than the one before it, as far as the drawing of
// the far city takes over
const kinds = [
  { geo: gabled(HOUSE), map: maps.front, spots: [] }, { geo: gabled(HOUSE), map: maps.garage, spots: [], cells: new THREE.Vector2(1.3, 1) }, { geo: flatRoofed(9, 7.5, 6.3), map: maps.flats, spots: [], flat: true, cells: new THREE.Vector2(4, 2) },
];
const trees = []; // [which cut-out, x, z, height, flip]
const ROWS = 40, DEEP = 13.6, START = -18;
const DROP = 12.5; // how far below the near house the city lies: it stands on a hill, so the whole city is in view with the eye hardly moving
for (let k = 0; k < ROWS; k++) {
  const z = START - k * DEEP, half = 14 + 0.8 * (12 - z), step = 9.7;
  for (let x = -half + rand(k, 1) * step; x < half; x += step * (0.92 + 0.2 * rand(x, k))) {
    const a = rand(x * 1.3, k + 3), b = rand(x * 2.1, k + 9), jx = x + (b - 0.5) * 1.4, jz = z + (a - 0.5) * 4.2;
    if (a < 0.035 && k > 2) { trees.push([4, jx, jz, 5 + b * 2, b > 0.5]); continue; }
    const kind = b > 0.9 && k > 1 ? kinds[2] : a > 0.55 ? kinds[1] : kinds[0];
    dummy.position.set(jx, -DROP, jz); dummy.rotation.set(0, (rand(x, k + 5) - 0.5) * 0.22, 0); dummy.scale.set(0.95 + 0.22 * b, 0.94 + 0.2 * a, 1); dummy.updateMatrix();
    const m = dummy.matrix.clone(); kind.spots.push(m);
    const sleeps = rand(x * 0.7, k + 21) > 0.93; // a few roofs have none
    if (!sleeps) {
      const base = kind.flat ? { x: 0, y: 6.85, z: 0.6 } : { x: 0, y: HOUSE.h + HOUSE.rise / 2 + 0.03, z: HOUSE.d / 4 };
      const tilt = kind.flat ? -0.95 : undefined;
      if (k > 17) panelsOn(m, { cols: 2, rows: 1, scale: 2.35, base, ...(tilt && { tilt }) });
      else panelsOn(m, kind.flat ? { cols: 5, rows: 1, base, tilt } : { cols: 3 + (a > 0.4), rows: 2, scale: 1.16, base });
      glintSpots.push([new THREE.Vector3(base.x + (a - 0.5) * 3, base.y + 0.9, base.z + 0.4).applyMatrix4(m), 1]);
    }
    // what grows and stands between them
    if (k < 22) {
      const clear = k < 5 && Math.abs(jx - 1) < 13 + k * 3, which = Math.floor(rand(x, k + 33) * 2.35);
      if (rand(x, k + 31) > (clear ? 1 : 0.66)) trees.push([which, jx + 4.9, jz + 3.2 + a * 2, which === 2 ? 5.5 + 2 * rand(x, k + 35) : 8 + 5.5 * rand(x, k + 35), a > 0.5]);
      if (rand(x, k + 41) > 0.58) trees.push([4 + Math.floor(rand(x, k + 43) * 2), jx - 4.9, jz - 3.6 - b * 1.6, 3.6 + 2 * a, b > 0.5]);
      if (rand(x, k + 51) > 0.45) trees.push([6, jx + 1.2 - 3 * a, jz + 5.6, 1.5 + 0.5 * b, a > 0.5]);
      if (k % 2 && k > 3 && rand(x, k + 61) > 0.72) trees.push([3, jx + 5.2, jz + 7.4, 9.2, false]);
      if (!(k % 2) && k > 1 && rand(x, k + 71) > 0.8) trees.push([7, jx + 5.0, jz + 7.2, 6.4, b > 0.5]);
    }
  }
}
// the hillside's own trees, right under the near house
for (let i = 0; i < 46; i++) { const x = -34 + i * 1.6 + rand(i, 3); trees.push([4 + (i % 2), x, -9 - 4 * rand(i, 5), 3.4 + 2.4 * rand(i, 7), rand(i, 9) > 0.5]); }
for (const { geo, map, spots, cells } of kinds) {
  const many = new THREE.InstancedMesh(geo, houseMaterial(map, { cells }), spots.length); spots.forEach((m, i) => many.setMatrixAt(i, m)); many.frustumCulled = false; scene.add(many);
}
const panels = new THREE.InstancedMesh(panelShape, panelMaterial, panelSpots.length);
panelSpots.forEach((m, i) => panels.setMatrixAt(i, m)); panels.frustumCulled = false; scene.add(panels);

// ---- trees, poles and lamps: drawings standing in the rows, facing us. (x0, y0, x1, y1 on their sheet)
const CUTS = [[0.0824, 0.4967, 0.1665, 0.9418], [0.3206, 0.498, 0.4276, 0.9418], [0.5188, 0.5007, 0.7316, 0.9105], [0.832, 0.4974, 0.9136, 0.9209], [0.0132, 0.0673, 0.2375, 0.4026], [0.2824, 0.0673, 0.4662, 0.4013], [0.5125, 0.0686, 0.736, 0.2059], [0.8533, 0.0647, 0.907, 0.4288]];
const treeGeo = new THREE.PlaneGeometry(1, 1).translate(0, 0.5, 0), cutAt = new Float32Array(trees.length * 4);
const wood = new THREE.InstancedMesh(treeGeo, surface({
  uniforms: { map: { value: maps.trees } }, side: THREE.DoubleSide, alphaToCoverage: true,
  vertexShader: /* glsl */ `attribute vec4 cut; varying vec2 vUv; varying float vFar; varying float vAway; varying float vLamp; uniform vec3 heart; uniform float time;
    void main() { vUv = mix(cut.xy, cut.zw, uv); vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
      w.x += sin(time * 0.9 + instanceMatrix[3].x) * 0.012 * w.y * position.y * step(cut.x, 0.8);
      vFar = distance(w.xyz, cameraPosition); vAway = distance(w.xz, heart.xz); vLamp = step(0.85, cut.x); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */ `${AIR}
    uniform sampler2D map; varying vec2 vUv; varying float vFar; varying float vAway; varying float vLamp;
    void main() {
      vec4 d = texture2D(map, vUv); float a = clamp((d.a - 0.5) / max(fwidth(d.a), 0.0001) + 0.5, 0.0, 1.0); if (a < 0.05) discard;
      vec3 c = atHour(d.rgb * vec3(0.86, 0.88, 1.05), vFar) ;
      c += c * vec3(3.0, 1.6, 0.5) * front(vAway) * (1.0 - 0.7 * dusk);
      float bulb = vLamp * smoothstep(0.35, 0.6, d.r) * smoothstep(0.3, 0.5, d.g); c = mix(c, vec3(1.0, 0.82, 0.48), bulb * smoothstep(0.3, 0.6, dusk));
      gl_FragColor = vec4(c, a);
      #include <colorspace_fragment>
    }`,
}), trees.length);
trees.sort((p, q) => p[2] - q[2]).forEach(([which, x, z, tall, flip], i) => {
  const [x0, y0, x1, y1] = CUTS[which], wide = ((x1 - x0) * 16) / ((y1 - y0) * 9);
  cutAt.set(flip && which < 3 + 4 && which !== 3 ? [x1, y0, x0, y1] : [x0, y0, x1, y1], i * 4);
  dummy.position.set(x, -DROP, z); dummy.rotation.set(0, 0, 0); dummy.scale.set(tall * wide, tall, 1); dummy.updateMatrix(); wood.setMatrixAt(i, dummy.matrix);
});
treeGeo.setAttribute("cut", new THREE.InstancedBufferAttribute(cutAt, 4)); wood.frustumCulled = false; scene.add(wood);

// ---- the ground: yards and streets, mostly hidden
const ground = new THREE.Mesh(new THREE.PlaneGeometry(2400, 900).rotateX(-Math.PI / 2).translate(0, -DROP, -380), surface({
  uniforms: { map: { value: maps.grass } },
  vertexShader: /* glsl */ `varying vec3 vW; varying float vFar; void main() { vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */ `${AIR}
    uniform sampler2D map; varying vec3 vW;
    void main() {
      float far = distance(vW, cameraPosition), row = mod(-vW.z - ${(-START).toFixed(1)} + 8.6, ${(DEEP * 2).toFixed(1)});
      float street = smoothstep(0.0, 0.3, row) * (1.0 - smoothstep(6.2, 6.5, row)), kerb = smoothstep(0.0, 0.2, row + 0.5) * (1.0 - smoothstep(6.7, 6.95, row)) - street;
      vec3 g = texture2D(map, vW.xz / 9.0).rgb;
      vec3 c = mix(dot(g, vec3(0.3, 0.6, 0.1)) * vec3(0.17, 0.21, 0.36), vec3(0.105, 0.09, 0.185) * (0.8 + 0.5 * g.r), street); c = mix(c, vec3(0.25, 0.21, 0.36), clamp(kerb, 0.0, 1.0));
      float d = distance(vW.xz, heart.xz);
      vec3 shown = atHour(c, far); shown += (dot(shown, vec3(0.3, 0.5, 0.2)) * vec3(4.2, 2.0, 0.10) + vec3(0.06, 0.022, 0.0)) * front(d) * (1.0 - 0.6 * dusk);
      gl_FragColor = vec4(shown, 1.0);
      #include <colorspace_fragment>
    }`,
}));
scene.add(ground);

// ---- the far view: the drawing, hung far off with its horizon always at the eye's own height. It is graded through the
// evening here, and the wave and the night's lights go on in it where the solid houses end.
const FAR = { away: 1500, horizon: 0.407 };
FAR.wide = 2 * Math.tan(THREE.MathUtils.degToRad(20)) * (16 / 9) * FAR.away * 1.3; FAR.high = (FAR.wide * 1489) / 2611;
const sunAt = { value: new THREE.Vector3(0.3, 0.2, 1) }; // across and up from the middle of the horizon, in heights of the drawing; how bright
const backdrop = new THREE.Mesh(new THREE.PlaneGeometry(FAR.wide, FAR.high * 1.3), surface({
  uniforms: { map: { value: maps.far }, sunAt }, depthWrite: false, depthTest: false,
  vertexShader: /* glsl */ `varying vec2 vP; void main() { vP = vec2((uv.x - 0.5) * ${(2611 / 1489).toFixed(4)}, uv.y * 1.3 - ${(1 - FAR.horizon).toFixed(4)}); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `${AIR}
    uniform sampler2D map; uniform vec3 sunAt; varying vec2 vP;                       // vP: from the middle of the horizon, in heights of the drawing, up is more
    const float HORIZON = ${(1 - FAR.horizon).toFixed(4)};
    void main() {
      vec2 at = vec2(vP.x / ${(2611 / 1489).toFixed(4)} + 0.5, vP.y + HORIZON); float over = max(0.0, at.y - 0.992); at.y = at.y > 0.992 ? 0.992 - over * 0.35 : at.y;
      vec3 d = texture2D(map, clamp(at, 0.002, 0.998)).rgb; float light = dot(d, vec3(0.3, 0.59, 0.11));
      vec3 c;
      float sky = smoothstep(0.0, 0.004, vP.y);
      float gold = sky * smoothstep(0.02, 0.16, d.r - d.b);                           // the sky itself, not the hills and towers that stand in it
      { // above: gold, then coral under violet, then night
        float up = clamp(vP.y / 0.5, 0.0, 1.0);
        vec3 ember = mix(vec3(1.0, 0.33, 0.10), vec3(0.36, 0.10, 0.30), pow(up, 0.55)), night = mix(vec3(0.085, 0.052, 0.155), vec3(0.005, 0.013, 0.062), pow(up, 0.4));
        vec3 late = mix(ember, night, smoothstep(0.42, 1.0, dusk)) * (0.45 + 1.0 * light);
        c = mix(d, late, smoothstep(0.02, 0.5, dusk));
        c = mix(atHour(d, 0.0), c, gold);
        float star = step(0.9965, hash(floor(vP * 330.0))) * smoothstep(0.75, 1.0, dusk) * smoothstep(0.08, 0.3, up) * smoothstep(0.35, 0.1, length(fract(vP * 330.0) - 0.5));
        c += vec3(0.8, 0.85, 1.0) * star * (0.6 + 0.4 * sin(time * 2.0 + vP.x * 400.0));
      }
      // the sun's light on the sky: an engraver's rays round wherever he holds it
      vec2 q = vP - sunAt.xy; float r = length(q), a = atan(q.y, q.x);
      vec3 heat = mix(vec3(1.0, 0.30, 0.07), vec3(1.0, 0.86, 0.46), smoothstep(0.02, 0.22, sunAt.y));
      float rays = 0.5 + 0.5 * sin(a * 48.0 + 2.0 * sin(a * 7.0)); rays = smoothstep(0.55, 1.0, rays) * exp(-r * 9.0) * smoothstep(0.05, 0.075, r);
      c += sky * sunAt.z * heat * (0.55 * exp(-r * 7.5) + 0.35 * rays);
// (the ball itself is in Helios's hand)
      if (vP.y < 0.0) {                                                               // below: the far city's carpet
        float depth = ${FAR.away.toFixed(1)} * 0.0 + 14.0 / max(0.0025, -vP.y * ${(FAR.high / FAR.away).toFixed(4)});   // how far off this part of it is, on the ground
        vec2 cell = vec2(vP.x * 260.0 / (0.35 + 6.0 * -vP.y), log(max(0.003, -vP.y)) * 46.0); vec2 id = floor(cell); float pick = hash(id), dot_ = smoothstep(0.42, 0.12, length(fract(cell) - 0.5));
        float passed = step(depth, reach);
        float late = smoothstep(0.15, 0.8, dusk);
        c = atHour(mix(d, light * vec3(0.62, 0.60, 0.80), late), 700.0 * late);                    // after dark the far strip is the colour of the air before it
        c += vec3(1.0, 0.72, 0.28) * dot_ * step(0.45, pick) * passed * (1.0 - smoothstep(0.1, 0.5, dusk)) * 0.9;        // panels, too far to see as panels
        c += vec3(1.0, 0.70, 0.28) * front(depth) * 0.5 * (1.0 - dusk);
        c += mix(vec3(1.0, 0.55, 0.16), vec3(1.0, 0.82, 0.5), pick) * dot_ * step(0.90, hash(id + 7.0)) * smoothstep(pick * 0.5 + 0.2, pick * 0.5 + 0.45, dusk) * smoothstep(-0.028, -0.034, vP.y) * 1.1; // and the night's windows
        float path = exp(-pow((vP.x - sunAt.x) / (0.03 + 1.5 * -vP.y), 2.0)) * smoothstep(-0.03, -0.004, vP.y);      // the sun on the water
        c += heat * path * sunAt.z * 0.55 * (0.6 + 0.4 * sin(vP.y * 2400.0 + time * 3.0));
      }
      gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`,
}));
backdrop.renderOrder = -100; backdrop.frustumCulled = false; scene.add(backdrop);

// ---- glints: an engraver's four-pointed star on each roof as the wave goes over it, and at night the windows' glow
const glints = new THREE.Points(new THREE.BufferGeometry().setFromPoints(glintSpots.map(([p]) => p)), surface({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */ `uniform float reach; uniform float time; uniform float dusk; uniform vec3 heart; varying float vBright; varying float vSeed;
    void main() {
      vec4 w = modelMatrix * vec4(position, 1.0); float away = distance(w.xz, heart.xz); vSeed = fract(sin(dot(position.xz, vec2(12.9, 78.2))) * 43758.5);
      float since = (reach - away - 3.0) / (6.0 + away * 0.22) - vSeed * 0.5;
      float struck = smoothstep(0.0, 0.22, since) * exp(-max(0.0, since - 0.2) * 1.1), twinkle = step(0.6, since) * pow(max(0.0, sin(time * (0.5 + vSeed) + vSeed * 40.0)), 18.0) * 0.75;
      vBright = (struck + twinkle) * (1.0 - smoothstep(0.1, 0.5, dusk));
      vec4 v = viewMatrix * w; gl_Position = projectionMatrix * v; gl_Position.z -= 0.002 * gl_Position.w;
      gl_PointSize = vBright < 0.01 ? 0.0 : clamp(4200.0 / -v.z, 20.0, 230.0) * (0.55 + 0.6 * vSeed) * (0.5 + 0.5 * vBright);
    }`,
  fragmentShader: /* glsl */ `varying float vBright; varying float vSeed;
    void main() { vec2 q = gl_PointCoord * 2.0 - 1.0; float r = length(q);
      float star = max(0.0, 1.0 - abs(q.x) * 14.0 * (0.25 + r)) * (1.0 - smoothstep(0.1, 1.0, abs(q.y))) + max(0.0, 1.0 - abs(q.y) * 14.0 * (0.25 + r)) * (1.0 - smoothstep(0.1, 1.0, abs(q.x)));
      float g = star * 0.9 + exp(-r * 7.0) * 1.1;
      gl_FragColor = vec4(mix(vec3(1.0, 0.66, 0.2), vec3(1.0, 0.96, 0.8), exp(-r * 3.0)) * g * vBright * 1.5, 1.0);
      #include <colorspace_fragment>
    }`,
}));
glints.frustumCulled = false; scene.add(glints);

// after dark each house also throws a soft amber light on the air round its front
const glow = new THREE.Points(new THREE.BufferGeometry().setFromPoints(kinds.flatMap(({ spots, flat }) => spots.map((m) => new THREE.Vector3(0, flat ? 3 : 1.7, 4.6).applyMatrix4(m)))), surface({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  vertexShader: /* glsl */ `uniform float dusk; varying float vB; void main() { float seed = fract(sin(dot(position.xz, vec2(12.9, 78.2))) * 43758.5); vB = smoothstep(0.35 + seed * 0.25, 0.7 + seed * 0.25, dusk) * (0.35 + 0.65 * seed);
    vec4 v = modelViewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * v; gl_Position.z -= 0.004 * gl_Position.w; vB *= 1.0 - smoothstep(60.0, 190.0, -v.z); gl_PointSize = vB < 0.01 ? 0.0 : min(9000.0 / -v.z, 420.0); }`,
  fragmentShader: /* glsl */ `varying float vB; void main() { float r = length(gl_PointCoord * 2.0 - 1.0); gl_FragColor = vec4(vec3(1.0, 0.46, 0.12) * pow(max(0.0, 1.0 - r), 2.6) * vB * 0.055, 1.0);\n#include <colorspace_fragment>\n }`,
}));
glow.frustumCulled = false; scene.add(glow);

// ---- the plug and its cord, solid, in safety orange: a first body for them (Helios's hand comes to it later)
const ORANGE = /* glsl */ `
  vec3 orange(vec3 n, vec3 at) {
    float lit = dot(n, normalize(vec3(0.62, 0.62, 0.38)));
    vec3 c = mix(vec3(0.34, 0.030, 0.012), vec3(0.93, 0.115, 0.018), smoothstep(-0.55, 0.45, lit)); c = mix(c, vec3(1.0, 0.36, 0.11), smoothstep(0.62, 0.95, lit));
    float hatch = smoothstep(0.55, 0.9, sin((at.x + at.y * 1.4 + at.z * 0.6) * 60.0)); c *= 1.0 - 0.30 * hatch * smoothstep(0.25, -0.35, lit); return c;
  }`;
const solidMaterial = (body, extra = {}) => surface({
  ...extra,
  vertexShader: /* glsl */ `varying vec3 vN; varying vec3 vAt; varying float vFar; void main() { vN = normalize(mat3(modelMatrix) * normal); vAt = position; vec4 w = modelMatrix * vec4(position, 1.0); vFar = distance(w.xyz, cameraPosition); gl_Position = projectionMatrix * viewMatrix * w; }`,
  fragmentShader: /* glsl */ `${AIR} ${ORANGE} varying vec3 vN; varying vec3 vAt; varying float vFar; void main() { vec3 n = normalize(vN); vec3 c = ${body}; gl_FragColor = vec4(atHour(c, vFar * 0.4), 1.0);
    #include <colorspace_fragment>
  }`,
});
const rubber = solidMaterial("orange(n, vAt)"), brass = solidMaterial("mix(vec3(0.20, 0.09, 0.02), vec3(1.0, 0.72, 0.28), smoothstep(-0.4, 0.8, dot(n, normalize(vec3(0.62, 0.62, 0.38)))))");
const ink = new THREE.ShaderMaterial({ side: THREE.BackSide,
  vertexShader: /* glsl */ `void main() { vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); vec2 o = (normalMatrix * normal).xy; p.xy += o / max(length(o), 0.001) * 0.0026 * vec2(0.5625, 1.0) * p.w; gl_Position = p; }`,
  fragmentShader: /* glsl */ `void main() { gl_FragColor = vec4(0.018, 0.008, 0.012, 1.0);\n#include <colorspace_fragment>\n}` });
const plug = new THREE.Group(); // it points down its own -y; its origin is the face the prongs stand on
{
  const add = (geo, material, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); const o = new THREE.Mesh(geo, ink); o.position.copy(m.position); plug.add(m, o); return m; };
  const outline = new THREE.Shape(); const W = 0.30, D = 0.22, R = 0.12;
  outline.moveTo(-W + R, -D); outline.lineTo(W - R, -D); outline.quadraticCurveTo(W, -D, W, -D + R); outline.lineTo(W, D - R); outline.quadraticCurveTo(W, D, W - R, D); outline.lineTo(-W + R, D); outline.quadraticCurveTo(-W, D, -W, D - R); outline.lineTo(-W, -D + R); outline.quadraticCurveTo(-W, -D, -W + R, -D);
  const slab = (depth, bevel, scale = 1) => { const g = new THREE.ExtrudeGeometry(outline, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel * 0.8, bevelSegments: 3, curveSegments: 10 }); g.scale(scale, scale, 1).rotateX(-Math.PI / 2); return g; };
  add(slab(0.07, 0.03, 1.04), rubber, 0, 0.03); add(slab(0.30, 0.05, 0.84), rubber, 0, 0.16);
  add(new THREE.LatheGeometry([[0.20, 0], [0.19, 0.08], [0.13, 0.2], [0.115, 0.22]].map(([r, y]) => new THREE.Vector2(r, y)), 28), rubber, 0, 0.5);
  for (let k = 0; k < 4; k++) add(new THREE.TorusGeometry(0.098 - k * 0.006, 0.026, 10, 24).rotateX(Math.PI / 2), rubber, 0, 0.75 + k * 0.062);
  add(new THREE.CylinderGeometry(0.07, 0.085, 0.3, 20), rubber, 0, 0.83);
  add(new THREE.BoxGeometry(0.035, 0.34, 0.13), brass, -0.11, -0.17, 0.05); add(new THREE.BoxGeometry(0.035, 0.34, 0.13), brass, 0.11, -0.17, 0.05); add(new THREE.CapsuleGeometry(0.036, 0.3, 6, 14), brass, 0, -0.19, -0.11);
}
plug.scale.setScalar(1.45);
scene.add(plug);
const CORD = { along: 130, round: 12, r: 0.1 };
const cordGeo = new THREE.BufferGeometry(); {
  const n = (CORD.along + 1) * (CORD.round + 1); cordGeo.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); cordGeo.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const index = []; for (let i = 0; i < CORD.along; i++) for (let j = 0; j < CORD.round; j++) { const a = i * (CORD.round + 1) + j, b = a + CORD.round + 1; index.push(a, a + 1, b, b, a + 1, b + 1); } cordGeo.setIndex(index);
}
const cord = new THREE.Mesh(cordGeo, rubber), cordInk = new THREE.Mesh(cordGeo, ink); cord.frustumCulled = cordInk.frustumCulled = false; scene.add(cord, cordInk);
const tail = new THREE.Vector3(), up = new THREE.Vector3(), way = new THREE.CubicBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
function drawCord(outlet) {
  up.set(0, 1, 0).applyQuaternion(plug.quaternion); tail.copy(plug.position).addScaledVector(up, 0.96 * plug.scale.x);
  way.v0.copy(tail); way.v1.copy(tail).addScaledVector(up, 1.5).add(new THREE.Vector3(1.3, 0.1, 0.5)); way.v3.copy(outlet); way.v2.copy(outlet).add(new THREE.Vector3(-1.2, -4.6, 1.6));
  const P = cordGeo.attributes.position.array, N = cordGeo.attributes.normal.array, p = new THREE.Vector3(), t = new THREE.Vector3(), side = new THREE.Vector3(), over = new THREE.Vector3(); let k = 0;
  for (let i = 0; i <= CORD.along; i++) {
    const u = i / CORD.along; way.getPoint(u, p); way.getTangent(u, t); side.set(0, 0, 1).cross(t).normalize(); over.crossVectors(t, side);
    for (let j = 0; j <= CORD.round; j++) { const a = (j / CORD.round) * Math.PI * 2, c = Math.cos(a), q = Math.sin(a); for (const e of ["x", "y", "z"]) { const n = side[e] * c + over[e] * q; N[k] = n; P[k++] = p[e] + n * CORD.r; } }
  }
  cordGeo.attributes.position.needsUpdate = cordGeo.attributes.normal.needsUpdate = true;
}

// ---- the moves, all along s (windows of scrolling). Smooth curves through a few places.
const key = (marks) => (s) => { // a cubic through [s, value...] marks, passing each at the mean speed of its neighbours
  if (s <= marks[0][0]) return marks[0].slice(1); const last = marks[marks.length - 1]; if (s >= last[0]) return last.slice(1);
  let i = 0; while (s > marks[i + 1][0]) i++;
  const a = marks[i], b = marks[i + 1], d = b[0] - a[0], t = (s - a[0]) / d, t2 = t * t, t3 = t2 * t, before = marks[i - 1], after = marks[i + 2];
  return a.slice(1).map((v, k) => { const q = k + 1, m0 = before ? (b[q] - before[q]) / (b[0] - before[0]) : (b[q] - v) / d, m1 = after ? (after[q] - v) / (after[0] - a[0]) : (b[q] - v) / d; return (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * d * m0 + (3 * t2 - 2 * t3) * b[q] + (t3 - t2) * d * m1; });
};
export const IN = 1.35, RAN = 3.0, DUSK = 3.7, SET = 5.35; // the plug is in; the wave has reached the sea; the sun begins to go down; it is night
// The camera turns round Helios and never comes nearer to him: he stays in one place in the frame and one size, from the
// first frame to the last, and only the city behind him comes into view as the eye rises.
// marks: [s, how far the eye looks down, how far it is turned to the right], in degrees
const turnAt = key([[0, 0, 3.0], [1.35, 0.8, 2.7], [3.0, 6.4, 2.2], [5.7, 5.4, 1.9]]);
const HE = { at: new THREE.Vector3(1.05, 5.72, -0.45), seen: new THREE.Vector3(1.69, -1.95, -12.45) }; // his middle: in the world (STAND in helios.js), and from the eye, always
const gaze = new THREE.Euler(0, 0, 0, "YXZ"), facing = new THREE.Quaternion();
const S = HOLE, seated = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.72, -0.49, 0, "YXZ"));
const helios = makeHelios({ scene, manager, surface, AIR, key, grip: S.clone().addScaledVector(OUT, 0.86), out: OUT, pressed: IN });
const ember = new THREE.Vector2(0.86, 0.9); // where his sun is on the stage (across, down): the finale's hole opens from it
const toSun = new THREE.Vector3(), held = new THREE.Vector3(), tilt = new THREE.Quaternion(), lean = new THREE.Euler();
const eye = new THREE.Vector3(), aim = new THREE.Vector3(), right = new THREE.Vector3(), upward = new THREE.Vector3(), back = new THREE.Vector3();

// one frame: t the clock, eased the mouse (-1..1) smoothed, s windows of scrolling since the scene began
function update({ t = 0, eased, s = 0 }) {
  s = check.s ?? s;
  air.time.value = t;
  const w = clamp((s - IN) / (RAN - IN), 0, 1);
  air.reach.value = w <= 0 ? 0 : 1 + 22 * Math.min(1, w * 9) + 110 * w + 900 * Math.pow(w, 2.5) + 9000 * Math.pow(w, 9);
  const d = clamp((s - DUSK) / (SET - DUSK), 0, 1); air.dusk.value = d;

  const [down, turned] = turnAt(s), DEG = THREE.MathUtils.DEG2RAD;
  facing.setFromEuler(gaze.set(-down * DEG, -turned * DEG, 0));
  eye.copy(HE.seen).applyQuaternion(facing).negate().add(HE.at); aim.set(0, 0, -32).applyQuaternion(facing).add(eye);
  camera.position.copy(eye); camera.lookAt(aim); camera.updateMatrixWorld();
  camera.matrixWorld.extractBasis(right, upward, back);
  camera.position.addScaledVector(right, eased.x * 0.35).addScaledVector(upward, -eased.y * 0.18);
  camera.lookAt(aim); camera.updateMatrixWorld();
  backdrop.position.set(camera.position.x * 0.9, camera.position.y + FAR.high * (0.65 - (1 - FAR.horizon)), camera.position.z - FAR.away);

  helios.update({ t, s });
  // his sun's light in the sky: where the line from the eye through it meets the far drawing
  toSun.copy(helios.sun).sub(camera.position); const k = FAR.away / Math.max(1, -toSun.z);
  sunAt.value.set((camera.position.x + toSun.x * k - backdrop.position.x) / FAR.high, (toSun.y * k) / FAR.high, 1 - smoothstep(d, 0.45, 0.85));

  toSun.copy(helios.sun).project(camera); ember.set((toSun.x + 1) / 2, (1 - toSun.y) / 2);

  // the plug: in his fist until he has pushed it home; from then on it stays in the socket
  const home = smoothstep(s, 0.62, 1.06); // (lined up with the socket before it goes in)
  if (s < IN) {
    tilt.setFromEuler(lean.set(-0.35 + 0.05 * Math.sin(t * 1.1), 0.25, 0.28 + 0.04 * Math.sin(t * 0.9), "YXZ")).slerp(seated, home);
    plug.quaternion.copy(tilt); up.set(0, 1, 0).applyQuaternion(tilt); held.copy(helios.hand).addScaledVector(up, -0.86);
    plug.position.copy(held);
  } else { plug.quaternion.copy(seated); plug.position.copy(S); }
  drawCord(helios.outlet);
  if (typeLayer) typeLayer.style.transform = `translate3d(${eased.x * 14}px, ${eased.y * 8}px, 0)`;
}
// how many panels the wave has gone over so far, for the count in the chapter's words
const at3 = new THREE.Vector3(), reached = panelSpots.map((m) => { at3.setFromMatrixPosition(m); return Math.hypot(at3.x - heart.x, at3.z - heart.z) * 1.16 + 4; }).sort((a, b) => a - b);
const awake = () => { let lo = 0, hi = reached.length; while (lo < hi) { const m = (lo + hi) >> 1; reached[m] <= air.reach.value ? (lo = m + 1) : (hi = m); } return lo; };
const typeLayer = document.getElementById("type-solar");
export const solar = { name: "solar", scene, camera, typeLayer, ready, resize() {}, update, awake, dusk: () => air.dusk.value, ember };
