// Scene III, roof replacement: Athena's temple on a hill above Los Angeles at noon, its roof half done.
// This is the site's "room": the one scene the scroll flies through. The flight: the temple
// from the front, in between its columns, down its painted hall to Athena, a giant on her marble base (athena.js), up past her face
// through the open rafters, and out above the roof, looking back down along it with the city beyond.
// How it is made (the roof builds itself in roofing.js):
//   the shapes are plain ones built here in code (boxes, fluted drums, a gable), sized in metres;
//   every surface is a drawing: pieces cut from seven Nano Banana 3 sheets in the site's engraving medium,
//     shown as drawn, unlit;
//   the noon sun's shadows are the one thing worked out: one light casts them, and where a surface is in shadow
//     or turned from the sun the drawing is washed with a cool blue, as a hand-coloured engraving shades;
//   ink lines run along the shapes' edges, and round the columns, as an engraver would draw them.
// Size and place: x across the front, y up, z toward the viewer at the start; the temple's floor is at y 0.9.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { renderer, check, surfaceSize } from "./stage.js";
import { makeAthena } from "./athena.js";
import { makeRoof, FAR, NEAR } from "./roofing.js";
import { makeNailgun } from "./nailgun.js";
import { LIGHT } from "./view.js";

// ---- the temple's measures
const BAY = 2.4, ACROSS = 6, ALONG = 9; // columns: 6 across the front, 9 down each side, 2.4 m apart
const FLOOR = 0.9, COLUMN = 5.6, SHAFT = 5.15;
const BEAM_Y = FLOOR + COLUMN; // where the entablature starts: 6.5
const FRIEZE = 1.33, CORNICE = 0.37, EAVE_Y = BEAM_Y + FRIEZE + CORNICE; // 8.2
const HALF_W = 7.05, HALF_L = 10.65, RISE = 1.68; // the roof's half width at the eaves, half length, and its rise to the ridge (the drawn gable's own slope)
const PITCH = Math.atan(RISE / HALF_W), SLOPE = Math.hypot(HALF_W, RISE) + 0.3; // the slope's length, with its overhang
const HALL = { half: 4.6, front: 4.2, back: -8, high: COLUMN }; // the inner room: open toward the front
const SUN = new THREE.Vector3(-0.5, 1.0, 0.55).normalize(); // from the upper left, a little in front: as in the key picture

let shown;
const ready = new Promise((done) => (shown = done)); // settles when every drawing has loaded
const manager = new THREE.LoadingManager(() => shown());
const loader = new THREE.TextureLoader(manager);
const anisotropy = renderer.capabilities.getMaxAnisotropy();
// wrap: "repeat" tiles the drawing, "mirror" tiles it turned over each time (hides the join of a drawing that
// was not made to repeat), per direction
function drawing(name, wrapS = "mirror", wrapT = "mirror") {
  const map = loader.load(`/img/scene3-${name}.webp`);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  const kind = { repeat: THREE.RepeatWrapping, mirror: THREE.MirroredRepeatWrapping, clamp: THREE.ClampToEdgeWrapping };
  map.wrapS = kind[wrapS]; map.wrapT = kind[wrapT];
  return map;
}

// ---- one material for every drawn surface: the drawing as it is, washed blue where the sun does not reach.
// Built on three's own shadow-only material, which already knows the light's shadows; the drawing is added to it.
//   round: shades off softly toward its dark side      cut: a cut-out drawing, seen through where it is empty
//   lit:   for cut-outs, how much sun they stand in (0..1), since a flat card cannot work it out for itself
//   figure: a god, drawn with his own shading
//   flame: its upper part flickers                      grass: two turns of the same drawing, mixed in patches
const WASH = new THREE.Color(0.52, 0.6, 0.8); // what shadow does to a colour (multiplied in)
const clock = { value: 0 };
function drawn(map, { round = false, cut = false, lit = null, flame = false, grass = false, figure = false } = {}) {
  const material = new THREE.ShadowMaterial({ transparent: false, toneMapped: false, side: cut ? THREE.DoubleSide : THREE.FrontSide });
  Object.assign(material, { polygonOffset: !cut, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); // lets the ink lines lie on top
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { drawnMap: { value: map }, wash: { value: WASH }, clock });
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "varying vec2 vDrawnUv; varying vec3 vDrawnNormal;\nvoid main() {")
      .replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\n vDrawnNormal = normalize(transformedNormal); vDrawnUv = uv;");
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", /* glsl */ `uniform sampler2D drawnMap; uniform vec3 wash; uniform float clock; varying vec2 vDrawnUv; varying vec3 vDrawnNormal;
        float gHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float gCloudy(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(gHash(i), gHash(i + vec2(1, 0)), f.x), mix(gHash(i + vec2(0, 1)), gHash(i + vec2(1, 1)), f.x), f.y); }
        void main() {`)
      .replace("gl_FragColor = vec4( color, opacity * ( 1.0 - getShadowMask() ) );", /* glsl */ `
        vec2 at = vDrawnUv;
        ${flame ? "float up = smoothstep(0.748, 0.86, at.y); at.x += up * (0.0035 * sin(clock * 9.0 + at.y * 150.0) + 0.002 * sin(clock * 14.0 - at.y * 90.0));" : ""}
        vec4 drawnHere = texture2D(drawnMap, at);
        ${cut ? "if (drawnHere.a < 0.45) discard;" : ""}
        vec3 ink = drawnHere.rgb;
        ${grass ? `vec3 other = texture2D(drawnMap, mat2(0.8, -0.6, 0.6, 0.8) * at * 0.83 + 0.37).rgb;
        float patchy = gCloudy(at * 2.7) * 0.7 + gCloudy(at * 9.0) * 0.3 + (ink.r - other.r) * 0.12;
        ink = mix(ink, other, smoothstep(0.46, 0.54, patchy));` : ""}
        float facing = dot(normalize(vDrawnNormal), directionalLights[0].direction);
        float sunlit = ${lit !== null ? lit.toFixed(2) : "facing > 0.02 ? getShadowMask() : 0.0"};   // turned from the sun: in shade, whatever the map says
        ${round ? "sunlit = min(sunlit, smoothstep(0.02, 0.6, facing));" : ""}
        ${figure ? "sunlit = mix(0.42, 1.0, getShadowMask() * smoothstep(-0.15, 0.35, facing));" : ""}   // a figure: its drawing has its own shading, so the hall's is laid on it lightly
        gl_FragColor = vec4(ink * mix(wash, vec3(1.0), sunlit), 1.0);`);
  };
  material.customProgramCacheKey = () => ["drawn", round, cut, lit, flame, grass, figure].join();
  return material;
}
function flat(colour) { // a plain wash of one colour, for thin things with no room for a drawing (the scaffold's tubes)
  const c = new THREE.Color(colour).getRGB({}, THREE.SRGBColorSpace);
  const map = new THREE.DataTexture(new Uint8Array([c.r * 255, c.g * 255, c.b * 255, 255]), 1, 1);
  map.colorSpace = THREE.SRGBColorSpace; map.needsUpdate = true;
  return map;
}

const PROPS = drawing("props", "clamp", "clamp");
const maps = {
  strip: drawing("entablature", "repeat", "clamp"), ashlar: drawing("ashlar", "repeat", "repeat"), paving: drawing("paving", "repeat", "repeat"),
  flutes: drawing("flutes", "repeat", "mirror"), wood: drawing("wood"), timber: drawing("timber"), key: drawing("meander", "repeat", "clamp"),
  wall: drawing("wall", "repeat", "clamp"), floor: drawing("floor", "repeat", "clamp"), gable: drawing("gable", "clamp", "clamp"), metopes: drawing("metopes", "clamp", "clamp"),
  oldTiles: drawing("oldtiles"), deck: drawing("deck"), underlay: drawing("underlay"), shingles: drawing("shingles"), flags: drawing("flags"),
};
const stuff = Object.fromEntries(Object.entries(maps).map(([name, map]) => [name, drawn(map)]));
stuff.flutesRound = drawn(maps.flutes, { round: true });
stuff.stripRound = drawn(maps.strip, { round: true });
stuff.orange = drawn(flat("#ef6a1a"), { round: true });
stuff.grass = drawn(drawing("grass", "repeat", "repeat"), { grass: true });
stuff.base = drawn(drawing("base", "clamp", "clamp"));
stuff.props = drawn(PROPS); // pieces of the objects' own drawings, laid on solid shapes
stuff.propsRound = drawn(PROPS, { round: true });
stuff.underlayRound = drawn(maps.underlay, { round: true });
stuff.dark = drawn(flat("#5d564c"), { round: true });
stuff.embers = drawn(flat("#b8451a"));

const scene = new THREE.Scene();

// ---- helpers for the shapes
// lay a drawing on a box by its own measures: one tile of the drawing is tileU x tileV metres. On the box's
// top and bottom the drawing's rows run along the box's z (rows: "z") or along its x (rows: "x").
function box(sx, sy, sz, tileU, tileV, rows = "x") {
  const geo = new THREE.BoxGeometry(sx, sy, sz);
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    if (Math.abs(n.getX(i)) > 0.5) uv.setXY(i, z / tileU, y / tileV);
    else if (Math.abs(n.getY(i)) > 0.5) rows === "z" ? uv.setXY(i, z / tileU, x / tileV) : uv.setXY(i, x / tileU, z / tileV);
    else uv.setXY(i, x / tileU, y / tileV);
  }
  return geo;
}
// a beam of the entablature: the strip drawing runs along its length on its two long sides, between v0 and v1
// of the strip's height; its top, bottom and ends show the strip's plain marble
const TRIGLYPH = 0.8, STRIP_REPEATS_EVERY = TRIGLYPH * 10; // metres: the strip holds ten triglyphs, one in the middle of every beam
function beam(length, high, thick, along, v0, v1) {
  const geo = along === "x" ? new THREE.BoxGeometry(length, high, thick) : new THREE.BoxGeometry(thick, high, length);
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const run = along === "x" ? p.getX(i) : p.getZ(i), across = along === "x" ? p.getZ(i) : p.getX(i);
    const side = along === "x" ? Math.abs(n.getZ(i)) > 0.5 : Math.abs(n.getX(i)) > 0.5;
    if (side) uv.setXY(i, run / STRIP_REPEATS_EVERY, v0 + (p.getY(i) / high + 0.5) * (v1 - v0));
    else uv.setXY(i, run / STRIP_REPEATS_EVERY, 0.04 + (across / thick + 0.5) * 0.14);
  }
  return geo;
}
// a flat panel showing the part of a drawing between (u0, v0) and (u1, v1), turned about y to face a side
function panel(w, h, u0 = 0, v0 = 0, u1 = 1, v1 = 1, turn = 0) {
  const geo = new THREE.PlaneGeometry(w, h), uv = geo.attributes.uv;
  for (let i = 0; i < 4; i++) uv.setXY(i, u0 + uv.getX(i) * (u1 - u0), v0 + uv.getY(i) * (v1 - v0));
  return geo.rotateY(turn);
}
const KEY_TILE = 892 / 187; // the key pattern's length for its height
const keyBand = (length, high, turn) => panel(length, high, 0, 0, length / (high * KEY_TILE), 1, turn);
// keep a shape's drawing inside the strip's plain marble band
function plain(geo, acrossTiles = 0.3) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * acrossTiles, 0.04 + uv.getY(i) * 0.14);
  return geo;
}

// Everything that stands still is gathered by its material and becomes one mesh for each, and its sharp edges
// become one set of ink lines: a few hundred pieces, about fifteen things for the graphics card to draw.
const gathered = new Map(), inkAt = [];
const place = new THREE.Object3D(), frame = new THREE.Matrix4();
function put(geo, material, x, y, z, { turnX = 0, turnY = 0, turnZ = 0, ink = true, sharp = 35 } = {}) {
  place.position.set(x, y, z); place.rotation.set(turnX, turnY, turnZ, "YXZ"); place.updateMatrix();
  const whole = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const name of Object.keys(whole.attributes)) if (!["position", "normal", "uv"].includes(name)) whole.deleteAttribute(name);
  whole.applyMatrix4(place.matrix).applyMatrix4(frame);
  if (!gathered.has(material)) gathered.set(material, []);
  gathered.get(material).push(whole);
  if (ink) inkAt.push(...new THREE.EdgesGeometry(whole, sharp).attributes.position.array);
}
// a thing made of several pieces: while `build` runs, everything put is measured from the thing's own foot
function thing(x, y, z, turnY, build, size = 1) {
  frame.makeRotationY(turnY).scale(new THREE.Vector3(size, size, size)).setPosition(x, y, z);
  build();
  frame.identity();
}
let seed = 11;
const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const either = (by) => (chance() - 0.5) * 2 * by; // a small human unevenness, up to `by` either way

// ---- contact shadows: the soft dark where a thing touches what it stands on. The sun's shadow alone is not
// enough, least of all in the shade of the hall, and without it things look as if they hover.
const touching = { at: [], local: [], half: [], look: [] };
function contact(wide, deep, x, y, z, { turnY = 0, soft = 0.35, dark = 0.6, round = 0 } = {}) {
  const w = wide / 2 + soft, d = deep / 2 + soft, c = Math.cos(turnY), n = Math.sin(turnY);
  for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, 1], [1, -1], [-1, -1]]) {
    const lx = a * w, lz = b * d;
    touching.at.push(x + lx * c + lz * n, y + 0.022, z - lx * n + lz * c);
    touching.local.push(lx, lz); touching.half.push(wide / 2, deep / 2, round); touching.look.push(soft, dark);
  }
}

// ---- cut-out objects from the props sheet: only for what is far off or flat by nature (trees, shrubs, flames,
// ornaments). Everything that stands near the flight is solid, further down. Where each one lies on the sheet: shares of 1500 px, as the sheet was read
const ON_SHEET = {
  olive: [45, 105, 375, 413], cypress: [400, 68, 500, 413], shrub: [535, 255, 772, 412], rocks: [800, 268, 1040, 416],
  flame: [1097, 120, 1186, 210.5], palmette: [1262, 165, 1448, 410], lion: [1078, 543, 1270, 740],
};
const SHEET_TALL = (1500 * 1530) / 2720;
const cutouts = {};
const cutout = (lit, flame = false) => (cutouts[`${lit}${flame}`] ??= drawn(PROPS, { cut: true, lit, flame }));
const cutShadow = new THREE.MeshDepthMaterial({ map: PROPS, alphaTest: 0.45, side: THREE.DoubleSide });
// a card that turns to the camera must not turn its shadow with it: in the sun's view it always faces the sun
const turnShadow = new THREE.MeshDepthMaterial({ map: PROPS, alphaTest: 0.45, side: THREE.DoubleSide });
turnShadow.onBeforeCompile = (shader) => {
  const a = Math.atan2(SUN.x, SUN.z);
  shader.vertexShader = shader.vertexShader.replace("#include <project_vertex>", `vec4 mvPosition = viewMatrix * vec4(modelMatrix[3].xyz + vec3(${Math.cos(a).toFixed(4)} * transformed.x, transformed.y, ${(-Math.sin(a)).toFixed(4)} * transformed.x), 1.0);
    gl_Position = projectionMatrix * mvPosition;`);
};
const turning = []; // the ones that keep facing the camera (trees, heaps): they turn about their own foot
function prop(name, high, x, y, z, { lit = 1, turn = null, flip = false, shadow = true } = {}) {
  const [x0, y0, x1, y1] = ON_SHEET[name], wide = (high * (x1 - x0)) / (y1 - y0);
  const geo = panel(wide, high, (flip ? x1 : x0) / 1500, 1 - y1 / SHEET_TALL, (flip ? x0 : x1) / 1500, 1 - y0 / SHEET_TALL);
  geo.translate(0, high / 2, 0);
  const mesh = new THREE.Mesh(geo, cutout(lit, name === "flame"));
  mesh.position.set(x, y, z);
  mesh.castShadow = shadow;
  mesh.customDepthMaterial = turn === null ? turnShadow : cutShadow;
  if (turn === null) turning.push(mesh); else mesh.rotation.y = turn;
  scene.add(mesh);
  return mesh;
}
// an ornament with thickness: its drawing in several layers one behind the other
function ornament(name, high, x, y, z, turn, thick, options = {}) {
  for (let k = 0; k < 7; k++) {
    const back = (thick * k) / 6;
    prop(name, high, x - Math.sin(turn) * back, y, z - Math.cos(turn) * back, { ...options, turn, shadow: k === 3 && options.shadow !== false });
  }
}
// lay a piece of the sheet over a shape's own 0..1 coordinates
function fromSheet(geo, x0, y0, x1, y1, tall = SHEET_TALL, wide = 1500) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / wide, 1 - (y1 + uv.getY(i) * (y0 - y1)) / tall);
  return geo;
}

// ---- the solid things: the new roof's materials, the old tiles, the fire bowls, rocks. Each wears pieces of the
// drawings, stands in the same sun as the temple, and darkens what it stands on.
const SLATES = [[1512, 92, 1570, 122], [1600, 60, 1656, 88], [1452, 160, 1506, 190], [1540, 195, 1596, 224], [1640, 262, 1698, 292], [1420, 330, 1476, 360]]; // single shingles on the roof sheet (read at 1800 px)
function slate(w, h, d) {
  const [x0, y0, x1, y1] = SLATES[Math.floor(chance() * SLATES.length)];
  return fromSheet(new THREE.BoxGeometry(w, h, d), x0 - 1372, y0 - 26, x1 - 1372, y1 - 26, 398, 404);
}
function pallet(x, y, z, turnY, size = 1) {
  thing(x, y, z, turnY, () => {
    for (const k of [-0.56, 0, 0.56]) put(box(1.56, 0.1, 0.1, 3.4, 0.3), stuff.wood, 0, 0.075, k);
    for (let k = 0; k < 6; k++) put(box(0.2, 0.025, 1.26, 3.4, 0.3, "z"), stuff.wood, -0.68 + k * 0.272, 0.1375, 0);
    for (const k of [-0.68, 0, 0.68]) put(box(0.18, 0.025, 1.26, 3.4, 0.3, "z"), stuff.wood, k, 0.0125, 0);
    for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) for (let k = 0; k < 9; k++)
      put(slate(0.47, 0.066, 0.59), stuff.shingles, (a - 1) * 0.5 + either(0.014), 0.184 + k * 0.069, (b - 0.5) * 0.615 + either(0.014), { turnY: either(0.02) });
    const top = 0.15 + 9 * 0.069 + 0.008;
    for (const k of [-0.3, 0.3]) { // the orange straps, along and across
      put(new THREE.BoxGeometry(1.51, 0.014, 0.055), stuff.orange, 0, top, k);
      for (const e of [-1, 1]) put(new THREE.BoxGeometry(0.014, top - 0.1, 0.055), stuff.orange, e * 0.757, (top + 0.1) / 2, k);
      put(new THREE.BoxGeometry(0.055, 0.014, 1.25), stuff.orange, k * 0.85, top + 0.006, 0);
      for (const e of [-1, 1]) put(new THREE.BoxGeometry(0.055, top - 0.1, 0.014), stuff.orange, k * 0.85, (top + 0.1) / 2, e * 0.627);
    }
  }, size);
  contact(1.5 * size, 1.2 * size, x, y, z, { turnY, soft: 0.3 * size, dark: 0.75 });
}
function boards(x, y, z, turnY) {
  thing(x, y, z, turnY, () => {
    for (const k of [-0.85, 0.85]) put(box(0.1, 0.09, 0.98, 3.4, 0.3, "z"), stuff.wood, k, 0.045, 0);
    for (let row = 0; row < 4; row++) for (let k = 0; k < (row === 3 ? 2 : 3); k++)
      put(box(2.7, 0.115, 0.27, 1.6, 0.22), stuff.timber, either(0.09), 0.15 + row * 0.122, (k - 1) * 0.3 + either(0.02), { turnY: either(0.012) });
  });
  contact(2.6, 0.9, x, y, z, { turnY, soft: 0.28, dark: 0.7 });
}
function rolls(x, y, z, turnY, size = 1) {
  const R = 0.18, LONG = 1.5;
  thing(x, y, z, turnY, () => {
    for (const [at, up, slip] of [[-R * 1.02, R, 0], [R * 1.02, R, 0.06], [0, R * 2.73, -0.05]]) {
      const tube = new THREE.CylinderGeometry(R, R, LONG, 28, 1, true);
      for (let i = 0, uv = tube.attributes.uv; i < uv.count; i++) uv.setXY(i, uv.getY(i) * 0.5, 0.1 + uv.getX(i) * 0.2);
      put(tube.rotateX(Math.PI / 2), stuff.underlayRound, at, up, slip, { ink: false });
      for (const e of [-1, 1]) {
        const end = new THREE.CircleGeometry(R, 28);
        for (let i = 0, uv = end.attributes.uv; i < uv.count; i++) uv.setXY(i, (621.8 + (uv.getX(i) - 0.5) * 37) / 1500, 1 - (655.4 - (uv.getY(i) - 0.5) * 44) / SHEET_TALL);
        put(end.rotateY(e > 0 ? 0 : Math.PI), stuff.props, at, up, slip + (e * LONG) / 2);
        put(new THREE.CylinderGeometry(R + 0.004, R + 0.004, 0.04, 28, 1, true).rotateX(Math.PI / 2), stuff.dark, at, up, slip + e * 0.42, { ink: false });
      }
    }
  }, size);
  contact(R * 4 * size, LONG * size, x, y, z, { turnY, soft: 0.25, dark: 0.75 });
}
// one curved clay tile, wearing one tile of the old roof's drawing
const CLAY = [[64, 176], [166, 228], [216, 280], [364, 330], [64, 330], [314, 180], [114, 228], [264, 332]];
function clay(long) {
  const arc = new THREE.Shape().absarc(0, 0, 0.2, 0.25, Math.PI - 0.25, false).absarc(0, 0, 0.172, Math.PI - 0.25, 0.25, true);
  const geo = new THREE.ExtrudeGeometry(arc, { depth: long, bevelEnabled: false, curveSegments: 8 }).translate(0, -0.09, -long / 2);
  const [x, y] = CLAY[Math.floor(chance() * CLAY.length)], p = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, (x - 26 + (0.5 + p.getX(i) / 0.42) * 46) / 402, 1 - (y - 26 + (0.5 + p.getZ(i) / long) * 44) / 398);
  return geo;
}
function oldTiles(x, y, z, wide, high, count) {
  thing(x, y, z, 0, () => {
    for (let i = 0; i < count; i++) {
      const turn = i * 2.4, out = Math.sqrt((i + 0.5) / count), up = Math.max(0, 1 - out) * high * (0.75 + 0.25 * chance()); // a mound: the first ones high in the middle, the last low at the rim
      put(clay(chance() < 0.22 ? 0.3 : 0.62 + chance() * 0.1), stuff.oldTiles, Math.cos(turn) * out * wide, up + 0.1, Math.sin(turn) * out * wide * 0.8, { turnX: either(0.45), turnY: chance() * 6.28, turnZ: either(0.6), sharp: 45 });
    }
  });
  put(new THREE.SphereGeometry(1, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2).scale(wide * 0.8, high * 0.72, wide * 0.62), stuff.dark, x, y, z, { ink: false }); // the dark between them
  contact(wide * 1.9, wide * 1.5, x, y, z, { soft: 0.5, dark: 0.7, round: 1 });
}
const BRONZE = [1094, 272, 1104, 356]; // a leg of the drawn bowl
function rod(a, b, thick, material = stuff.propsRound, sheet = BRONZE, sides = 8) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), long = from.distanceTo(to);
  const geo = fromSheet(new THREE.CylinderGeometry(thick, thick, long, sides, 1), ...sheet);
  geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()));
  const mid = from.add(to).multiplyScalar(0.5);
  put(geo, material, mid.x, mid.y, mid.z, { ink: false });
}
function bowl(x, y, z, size = 1, turnY = 0) {
  thing(x, y, z, turnY, () => {
    const body = (points, sheet) => {
      const geo = new THREE.LatheGeometry(points.map(([a, b]) => new THREE.Vector2(a, b)), 48), uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) { const t = (uv.getX(i) * 8) % 2; uv.setX(i, t > 1 ? 2 - t : t); } // the drawing goes round eight times, turned over each time
      put(fromSheet(geo, ...sheet), stuff.propsRound, 0, 0, 0, { ink: false });
    };
    body([[0.02, 1.1], [0.2, 1.12], [0.33, 1.19], [0.41, 1.3], [0.44, 1.42]], [1114, 215, 1169, 254]);
    body([[0.44, 1.42], [0.49, 1.45], [0.505, 1.47], [0.49, 1.49], [0.455, 1.485]], [1114, 217, 1169, 221]);
    put(new THREE.CircleGeometry(0.455, 40).rotateX(-Math.PI / 2), stuff.embers, 0, 1.45, 0, { ink: false });
    const leg = [0, 1, 2].map((k) => (k * Math.PI * 2) / 3 + 0.52), on = (a, out, up) => [Math.cos(a) * out, up, Math.sin(a) * out];
    for (const a of leg) {
      rod(on(a, 0.37, 1.3), on(a, 0.41, 0.06), 0.034);
      for (const up of [1.12, 0.36, 0.14]) rod(on(a, 0.376 + (1.3 - up) * 0.032, up - 0.02), on(a, 0.376 + (1.3 - up) * 0.032, up + 0.02), 0.047);
      put(fromSheet(new THREE.BoxGeometry(0.17, 0.07, 0.1), ...BRONZE), stuff.props, ...on(a, 0.46, 0.035), { turnY: -a });
    }
    leg.forEach((a, k) => {
      const b = leg[(k + 1) % 3];
      rod(on(a, 0.385, 1.08), on(b, 0.4, 0.4), 0.013); rod(on(b, 0.385, 1.08), on(a, 0.4, 0.4), 0.013);
    });
  }, size);
  contact(0.85 * size, 0.85 * size, x, y, z, { round: 1, soft: 0.3, dark: 0.6 });
  prop("flame", 0.82 * size, x, y + 1.43 * size, z, { shadow: false });
}
function rocks(x, y, z, size) {
  for (const [dx, dz, by] of [[0, 0, 1], [0.95, 0.35, 0.55], [0.25, 0.85, 0.42]]) {
    const geo = new THREE.IcosahedronGeometry(0.62 * size * by, 1), p = geo.attributes.position, bump = new Map();
    for (let i = 0; i < p.count; i++) {
      const key = [p.getX(i), p.getY(i), p.getZ(i)].map((v) => v.toFixed(3)).join();
      if (!bump.has(key)) bump.set(key, 0.78 + chance() * 0.42);
      p.setXYZ(i, p.getX(i) * bump.get(key) * 1.25, p.getY(i) * bump.get(key) * 0.85, p.getZ(i) * bump.get(key));
    }
    geo.computeVertexNormals(); // (no shared corners: each face stays flat, as the drawn rocks' faces are)
    for (let i = 0; i < p.count; i += 3) { const u = 828 + chance() * 45, v = 325 + chance() * 25; [[0, 28], [28, 24], [14, 0]].forEach(([a, b], k) => geo.attributes.uv.setXY(i + k, (u + a) / 1500, 1 - (v + b) / SHEET_TALL)); }
    put(geo, stuff.props, x + dx * size, y + 0.28 * size * by, z + dz * size, { turnY: chance() * 6, sharp: 18 });
    contact(1.0 * size * by, 0.85 * size * by, x + dx * size, y, z + dz * size, { round: 1, soft: 0.35 * size, dark: 0.6 });
  }
}

// ---- the platform: three steps and the floor
for (let s = 0; s < 3; s++) {
  const grow = (2 - s) * 0.45; // each lower step stands further out
  put(box(13.6 + grow * 2, 0.3, 20.8 + grow * 2, 4, 4), stuff.paving, 0, 0.15 + s * 0.3, 0);
}

// ---- the columns: 26 round the outside, and eight slighter ones down the hall; each a fluted shaft, a round
// cushion and a square slab
const FLUTES = 20, FLUTES_DRAWN = 13; // the drawing holds thirteen flutes
function shaft() {
  const around = FLUTES * 6, rings = 12, positions = [], uvs = [], index = [];
  for (let r = 0; r <= rings; r++) {
    const s = r / rings, radius = THREE.MathUtils.lerp(0.5, 0.4, s) + 0.014 * Math.sin(Math.PI * s); // narrows upward, with a slight swell
    for (let a = 0; a <= around; a++) {
      const turn = a / around, hollow = 0.03 * Math.sin(Math.PI * ((turn * FLUTES) % 1));
      const angle = turn * Math.PI * 2, rad = radius - hollow;
      positions.push(Math.sin(angle) * rad, s * SHAFT, Math.cos(angle) * rad);
      uvs.push((turn * FLUTES) / FLUTES_DRAWN, (s * SHAFT) / 2.2); // the drawing is 2.2 m tall on the column
    }
  }
  for (let r = 0; r < rings; r++) for (let a = 0; a < around; a++) {
    const i = r * (around + 1) + a;
    index.push(i, i + 1, i + around + 1, i + 1, i + around + 2, i + around + 1);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2));
  geo.setIndex(index);
  geo.computeVertexNormals();
  return geo;
}
const columns = []; // [x, z, how thick]
for (let i = 0; i < ACROSS; i++) for (let j = 0; j < ALONG; j++) {
  if (i > 0 && i < ACROSS - 1 && j > 0 && j < ALONG - 1) continue; // only the outer ring
  columns.push([(i - (ACROSS - 1) / 2) * BAY, (j - (ALONG - 1) / 2) * BAY, 1]);
}
const HALL_COLUMN_X = 3.0;
for (const z of [3.0, 0.6, -1.8, -4.2]) for (const side of [1, -1]) columns.push([side * HALL_COLUMN_X, z, 0.56]);
// an ink line round a rounded thing's outline: the same shape a hair larger, turned inside out, in ink
const outline = new THREE.ShaderMaterial({
  side: THREE.BackSide, uniforms: { surfaceSize, wide: { value: 1.5 } },
  vertexShader: /* glsl */ `
    uniform vec2 surfaceSize; uniform float wide;
    void main() {
      mat4 place = modelViewMatrix;
      #ifdef USE_INSTANCING
        place = place * instanceMatrix;
      #endif
      gl_Position = projectionMatrix * place * vec4(position, 1.0);
      vec2 out2 = (mat3(place) * normal).xy;
      gl_Position.xy += out2 / max(length(out2), 0.001) * wide * 2.0 / surfaceSize * gl_Position.w;
    }`,
  // (the ink as light, turned into the screen's own values at the end like every other drawing. It used to write the
  // screen's values straight away, so in the holding picture of a change the outlines came out grey, and jumped to
  // black on the frame the change ended)
  fragmentShader: /* glsl */ `void main() {
    gl_FragColor = vec4(0.0220, 0.0152, 0.0116, 1.0);
    #include <colorspace_fragment>
  }`,
});
{
  const cushion = plain(new THREE.LatheGeometry([[0.4, 0], [0.43, 0.07], [0.54, 0.19], [0.6, 0.25]].map(([r, y]) => new THREE.Vector2(r, y)), 40));
  const slab = plain(new THREE.BoxGeometry(1.25, 0.2, 1.25));
  const at = new THREE.Matrix4(), size = new THREE.Vector3();
  // (the slabs are only ever turned by quarters. The first version turned them freely, like the drums, and every
  // capital looked broken)
  for (const [geo, material, lift, free] of [[shaft(), stuff.flutesRound, 0, true], [cushion, stuff.stripRound, SHAFT, true], [slab, stuff.strip, SHAFT + 0.35, false]]) {
    const many = new THREE.InstancedMesh(geo, material, columns.length);
    columns.forEach(([x, z, thick], k) => many.setMatrixAt(k, at.makeRotationY(free ? k * 1.7 : (k * Math.PI) / 2).scale(size.set(thick, 1, thick)).setPosition(x, FLOOR + lift, z)));
    many.castShadow = many.receiveShadow = true;
    many.frustumCulled = false;
    scene.add(many);
    if (!free) continue;
    const line = new THREE.InstancedMesh(geo, outline, columns.length);
    line.instanceMatrix = many.instanceMatrix;
    line.frustumCulled = false;
    scene.add(line);
  }
  const slabInk = new THREE.EdgesGeometry(new THREE.BoxGeometry(1.25, 0.2, 1.25));
  for (const [x, z, thick] of columns) inkAt.push(...slabInk.clone().scale(thick, 1, thick).translate(x, FLOOR + SHAFT + 0.35, z).attributes.position.array);
}

// ---- the entablature: a ring of four beams (architrave and frieze), and the cornice standing out over it
const SPLIT = 0.78; // of the strip's height: below it architrave and frieze, above it the cornice
const ring = (halfW, halfL, thick, high, y, v0, v1) => {
  for (const side of [1, -1]) {
    put(beam(halfW * 2, high, thick, "x", v0, v1), stuff.strip, 0, y, side * (halfL - thick / 2));
    put(beam((halfL - thick) * 2, high, thick, "z", v0, v1), stuff.strip, side * (halfW - thick / 2), y, 0);
  }
};
const BEAM = { halfW: 6.65, halfL: 10.25 };
ring(BEAM.halfW, BEAM.halfL, 1.2, FRIEZE, BEAM_Y + FRIEZE / 2, 0, SPLIT);
ring(HALF_W, HALF_L, 1.6, CORNICE, EAVE_Y - CORNICE / 2, SPLIT, 1);

// on its four outer faces: a painted key pattern along the architrave, and a carved panel between every two triglyphs
const FACES = [ // [turn about y, how far out the face stands, half its length]
  [0, BEAM.halfL, BEAM.halfW], [Math.PI, BEAM.halfL, BEAM.halfW], [Math.PI / 2, BEAM.halfW, BEAM.halfL], [-Math.PI / 2, BEAM.halfW, BEAM.halfL],
];
const onFace = (turn, out, run) => [Math.sin(turn) * out + Math.cos(turn) * run, Math.cos(turn) * out - Math.sin(turn) * run]; // -> x, z
let carved = 0;
for (const [turn, out, half] of FACES) {
  let [x, z] = onFace(turn, out + 0.012, 0);
  put(keyBand(half * 2, 0.3, turn), stuff.key, x, BEAM_Y + 0.25, z);
  for (let run = -Math.floor(half / TRIGLYPH) * TRIGLYPH - TRIGLYPH / 2; run < half - 0.3; run += TRIGLYPH) {
    if (run < -half + 0.3) continue;
    const k = (carved++ * 7) % 10, u0 = (2 + 141.3 * k) / 1396; // ten panels on the sheet, dealt out so no two neighbours match
    [x, z] = onFace(turn, out + 0.016, run);
    put(panel(0.47, 0.53, u0, 0.02, u0 + 120 / 1396, 0.98, turn), stuff.metopes, x, BEAM_Y + 0.9, z, { ink: false });
  }
}
// lions' heads along the two eaves, where the rain would leave the roof
for (const side of [1, -1]) for (let z = -9.6; z <= 9.61; z += 2.4) ornament("lion", 0.52, side * (HALF_W + 0.08), EAVE_Y - 0.44, z, (side * Math.PI) / 2, 0.07, { lit: side < 0 ? 1 : 0.5, shadow: false });

// ---- the gables, front and back: the carved triangle with its roofers, its own drawn moulding round it, a thin
// slab of marble along its top, and palmettes on its peak and corners
const GABLE_SCALE = HALF_W / 730; // metres for each px of the sheet as it was read
const gableAt = (sx, sy) => new THREE.Vector2((sx - 750) * GABLE_SCALE, (222 - sy) * GABLE_SCALE);
const gableFace = new THREE.Shape([gableAt(32, 222), gableAt(1468, 222), gableAt(1480, 192), gableAt(750, 18.5), gableAt(20, 192)]);
for (const front of [1, -1]) {
  const geo = new THREE.ExtrudeGeometry(gableFace, { depth: 0.5, bevelEnabled: false }).translate(0, 0, -0.25);
  const p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
  const faces = [], sides = [];
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(n.getZ(i)) > 0.5) { faces.push(i); uv.setXY(i, ((p.getX(i) / GABLE_SCALE) * Math.sign(n.getZ(i)) + 750 - 18) / 1464, 1 - (222 - p.getY(i) / GABLE_SCALE - 14) / 210); }
    else { sides.push(i); uv.setXY(i, p.getX(i) / STRIP_REPEATS_EVERY, 0.06 + p.getZ(i) * 0.1); }
  }
  const part = (list) => {
    const g = new THREE.BufferGeometry();
    for (const name of ["position", "normal", "uv"]) { const a = geo.attributes[name]; g.setAttribute(name, new THREE.Float32BufferAttribute(list.flatMap((i) => Array.from({ length: a.itemSize }, (_, k) => a.getComponent(i, k))), a.itemSize)); }
    return g;
  };
  const z = front * (HALF_L - 0.28);
  put(part(faces), stuff.gable, 0, EAVE_Y, z, { ink: false });
  put(part(sides), stuff.strip, 0, EAVE_Y, z);
  const rake = Math.atan(173.5 / 730), long = Math.hypot(730, 173.5) * GABLE_SCALE;
  for (const side of [1, -1]) put(plain(new THREE.BoxGeometry(long + 0.1, 0.1, 0.8)), stuff.strip, (side * HALF_W) / 2, EAVE_Y + (222 - 105) * GABLE_SCALE + 0.05, z, { turnZ: -side * rake });
  const faceTurn = front > 0 ? 0 : Math.PI;
  ornament("palmette", 1.25, 0, EAVE_Y + 203 * GABLE_SCALE + 0.06, z + front * 0.1, faceTurn, 0.07);
  for (const side of [1, -1]) ornament("palmette", 0.95, side * (HALF_W - 0.25), EAVE_Y + 35 * GABLE_SCALE + 0.06, z + front * 0.1, faceTurn, 0.07);
}

// ---- the hall: open toward the front, its two long walls painted, columns down each side, inlaid floor, and at
// its far end the marble base she stands on, with a great star behind her head
const wallY = FLOOR + HALL.high / 2, hallLong = HALL.front - HALL.back, hallMid = (HALL.front + HALL.back) / 2;
for (const side of [1, -1]) {
  put(box(0.5, HALL.high, hallLong, 3.3, 3.3), stuff.ashlar, side * (HALL.half + 0.25), wallY, hallMid);
  // the same painting on both walls, but the right one starts from its middle, so facing walls never show the same thing
  const from = side > 0 ? 0.5 : 0;
  put(panel(hallLong, HALL.high, from, 0, from + 1, 1, (-side * Math.PI) / 2), stuff.wall, side * (HALL.half - 0.012), wallY, hallMid);
  put(box(0.16, HALL.high, 0.6, 3.3, 3.3), stuff.ashlar, side * (HALL.half - 0.08), wallY, hallMid); // a flat pillar over the painting's join
  put(box(0.66, HALL.high, 0.7, 3.3, 3.3), stuff.ashlar, side * (HALL.half + 0.2), wallY, HALL.front); // the wall's finished end
  // a beam over the hall's columns, with the key pattern on both its faces
  const beamLong = HALL.front - HALL.back;
  put(beam(beamLong, 0.5, 0.6, "z", 0.02, 0.28), stuff.strip, side * HALL_COLUMN_X, BEAM_Y + 0.25, hallMid);
  for (const face of [1, -1]) put(keyBand(beamLong, 0.26, (face * Math.PI) / 2), stuff.key, side * HALL_COLUMN_X + face * 0.312, BEAM_Y + 0.25, hallMid);
  put(keyBand(0.6, 0.26, 0), stuff.key, side * HALL_COLUMN_X, BEAM_Y + 0.25, HALL.front + 0.012);
}
const BACK_HIGH = 7.1; // the end wall stands higher than the sides, to carry the star behind her head
put(box(HALL.half * 2 + 1, BACK_HIGH, 0.5, 3.3, 3.3), stuff.ashlar, 0, FLOOR + BACK_HIGH / 2, HALL.back - 0.25);
put(keyBand(HALL.half * 2 + 1, 0.4, 0), stuff.key, 0, FLOOR + BACK_HIGH - 0.24, HALL.back + 0.015);
for (const [v0, v1] of [[0.712, 0.8], [0.146, 0.234]]) { // the side walls' two key patterns, carried across the back at the same heights
  const high = (v1 - v0) * HALL.high;
  put(keyBand(HALL.half * 2, high, 0), stuff.key, 0, FLOOR + ((v0 + v1) / 2) * HALL.high, HALL.back + 0.015);
}
put(panel(HALL.half * 2, 0.146 * HALL.high, 0.05, 0.01, 0.8, 0.14), stuff.wall, 0, FLOOR + 0.073 * HALL.high, HALL.back + 0.014); // and their red base
const STAR = { radius: 1.6, y: FLOOR + 5.15 };
const star = new THREE.CircleGeometry(STAR.radius, 64); // the floor's star again, as a great shield of the sun behind her head
for (let i = 0, uv = star.attributes.uv; i < uv.count; i++) uv.setXY(i, 0.5 + (uv.getX(i) - 0.5) * 0.782, 0.5 + (uv.getY(i) - 0.5) * 0.782);
put(star, stuff.floor, 0, STAR.y, HALL.back + 0.17);
put(plain(new THREE.CylinderGeometry(STAR.radius, STAR.radius, 0.15, 64, 1, true), 4).rotateX(Math.PI / 2), stuff.stripRound, 0, STAR.y, HALL.back + 0.09, { ink: false });

const inlay = new THREE.PlaneGeometry(4.3, 4.3).rotateX(-Math.PI / 2);
for (const z of [1.9, -2.5]) put(inlay, stuff.floor, 0, FLOOR + 0.014, z);

let baseTop = 0;
// the statue's base, solid: six courses from the drawing (plinth, carved moulding, the owl, carved moulding, ledge,
// top), each the right width, the drawing on all four sides
{
  const PX = 2.9 / 688, MID = 1114, HOW_DEEP = 0.84, LOW = 0.8; // metres for each px of the sheet; LOW: how much of its drawn height it is built to
  let up = FLOOR;
  for (const [bottom, top, wideBelow, wideAbove] of [[1271, 1211, 671, 671], [1211, 1146, 648, 592], [1146, 925, 585, 585], [925, 872, 598, 634], [872, 832, 675, 675], [832, 782, 585, 585]]) {
    const geo = new THREE.BoxGeometry(1, 1, 1), p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv, high = (bottom - top) * PX * LOW, half = Math.min(wideBelow, wideAbove) / 2 - 4;
    for (let i = 0; i < p.count; i++) {
      const w = (p.getY(i) > 0 ? wideAbove : wideBelow) * PX;
      p.setXYZ(i, p.getX(i) * w, p.getY(i) * high, p.getZ(i) * w * HOW_DEEP);
      const level = Math.abs(n.getY(i)) > 0.5, sx = MID + (uv.getX(i) - 0.5) * 2 * half, sy = level ? 1222 + uv.getY(i) * 40 : bottom + uv.getY(i) * (top - bottom);
      uv.setXY(i, (sx - 770) / 688, 1 - (sy - 774) / 503);
    }
    put(geo, stuff.base, 0, up + high / 2, -6.5);
    up += high;
  }
  contact(2.82, 2.36, 0, FLOOR, -6.5, { soft: 0.5, dark: 0.75 });
  contact(1.7, 1.2, 0, up, -6.5, { soft: 0.35, dark: 0.6 });
  baseTop = up;
}
const athena = makeAthena({ parent: scene, at: new THREE.Vector3(0, baseTop, -6.5), tall: 4.5, paint: (map) => drawn(map, { figure: true }), manager });

// what stands in the hall: two fire bowls by the base, and the new roof's materials, waiting
for (const side of [1, -1]) bowl(side * 2.1, FLOOR, -5.3, 1, side * 0.4);
pallet(1.95, FLOOR, 2.5, 0.32);
boards(-2.0, FLOOR, 1.3, 1.25);
rolls(1.95, FLOOR, -1.5, -0.35);
// where the hall's walls, its columns and the temple's own columns meet the floor, and the temple meets its terrace
for (const side of [1, -1]) contact(0.5, hallLong, side * (HALL.half + 0.25), FLOOR, hallMid, { soft: 0.55, dark: 0.5 });
contact(HALL.half * 2, 0.5, 0, FLOOR, HALL.back - 0.25, { soft: 0.55, dark: 0.5 });
for (const [x, z, thick] of columns) contact(0.94 * thick, 0.94 * thick, x, FLOOR, z, { round: 1, soft: 0.32 * thick + 0.06, dark: 0.55 });
contact(13.6 + 1.8, 20.8 + 1.8, 0, 0, 0, { soft: 0.7, dark: 0.5 });

// ---- the roof's timbers: a ridge beam, seventeen pairs of rafters, purlins under them, ties across
const onSlope = (side, down, lift) => { // a point `down` metres from the ridge along the slope, `lift` above the rafters' tops
  const x = side * (Math.cos(PITCH) * down + Math.sin(PITCH) * lift);
  return [x, EAVE_Y + RISE - Math.sin(PITCH) * down + Math.cos(PITCH) * lift];
};
for (let z = -9.6; z <= 9.61; z += 1.2) {
  for (const side of [1, -1]) {
    if (side > 0 && Math.abs(z + 3.6) < 0.1) continue; // one rafter not yet up: the gap the flight leaves by (with it there, it filled the whole frame in passing)
    const [x, y] = onSlope(side, SLOPE / 2, -0.14);
    put(box(SLOPE, 0.28, 0.16, 3.4, 0.3), stuff.wood, x, y, z, { turnZ: -side * PITCH });
  }
  if (Math.round(z / 1.2) % 2 === 0) put(box(HALF_W * 2 - 2.6, 0.22, 0.18, 3.4, 0.3), stuff.wood, 0, EAVE_Y + 0.11, z); // (short of the eaves, or their ends come out through the new roof)
}
put(box(0.2, 0.34, HALF_L * 2 - 0.9, 3.4, 0.3, "z"), stuff.wood, 0, EAVE_Y + RISE - 0.2, 0);
for (const side of [1, -1]) for (const down of [SLOPE * 0.36, SLOPE * 0.7]) {
  const [x, y] = onSlope(side, down, -0.36);
  put(box(0.16, 0.16, HALF_L * 2 - 0.9, 3.4, 0.3, "z"), stuff.wood, x, y, 0, { turnZ: -side * PITCH });
}

// ---- the new roof: it builds itself over the rafters as the flight looks down on it (roofing.js). Only the last of
// the old tiles, at the very back, are laid here.
for (const side of [1, -1]) {
  const [x, y] = onSlope(side, SLOPE / 2, 0.07);
  put(box(SLOPE, 0.14, 0.9, 2.4, 2.4, "z"), stuff.oldTiles, x, y, -9.65, { turnZ: -side * PITCH });
}
const roofing = makeRoof({ scene, drawn, stuff, maps, onSlope, SLOPE, PITCH });

// ---- the orange scaffold against the right side, with its boards and a ladder
{
  const X = [8.15, 9.95], Z = [2.6, 5.2, 7.8, 10.4], LEVELS = [2.1, 4.3, 6.5, 8.7], TOP = 9.7;
  const tube = (a, b, r = 0.05) => {
    const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b), long = from.distanceTo(to);
    const geo = new THREE.CylinderGeometry(r, r, long, 8, 1);
    geo.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.clone().sub(from).normalize()));
    const mid = from.add(to).multiplyScalar(0.5);
    put(geo, stuff.orange, mid.x, mid.y, mid.z, { ink: false });
  };
  for (const x of X) for (const z of Z) tube([x, 0, z], [x, TOP, z], 0.055);
  for (const y of LEVELS) {
    for (const x of X) tube([x, y, Z[0] - 0.2], [x, y, Z[3] + 0.2]);
    for (const z of Z) tube([X[0] - 0.15, y, z], [X[1] + 0.15, y, z]);
    tube([X[1], y + 0.95, Z[0] - 0.1], [X[1], y + 0.95, Z[3] + 0.1], 0.035); // the hand rail
    if (y > 3) put(box(X[1] - X[0] - 0.15, 0.06, Z[3] - Z[0] + 0.3, 2.7, 2.7, "z"), stuff.deck, (X[0] + X[1]) / 2, y + 0.08, (Z[0] + Z[3]) / 2);
  }
  for (let i = 0; i < 3; i++) for (const [k, y] of [0, ...LEVELS].slice(0, 4).entries()) { // the crossed braces on its outer side
    const up = LEVELS[k];
    (i + k) % 2 ? tube([X[1] + 0.06, y, Z[i]], [X[1] + 0.06, up, Z[i + 1]], 0.03) : tube([X[1] + 0.06, up, Z[i]], [X[1] + 0.06, y, Z[i + 1]], 0.03);
  }
  for (const [k, y] of [0, ...LEVELS].slice(0, 4).entries()) k % 2 ? tube([X[0], y, Z[3] + 0.06], [X[1], LEVELS[k], Z[3] + 0.06], 0.03) : tube([X[1], y, Z[3] + 0.06], [X[0], LEVELS[k], Z[3] + 0.06], 0.03);
  thing(9.0, 0, 11.55, 0, () => { // a ladder leaning on its second deck
    const lean = -0.2, on = (up) => [up * Math.cos(lean), up * Math.sin(lean)];
    for (const side of [1, -1]) { const [y, z] = on(2.45); put(box(0.07, 4.9, 0.05, 0.3, 3.4), stuff.wood, side * 0.27, y, z, { turnX: lean }); }
    for (let k = 0; k < 13; k++) { const [y, z] = on(0.35 + k * 0.36); put(box(0.54, 0.045, 0.045, 3.4, 0.3), stuff.wood, 0, y, z, { turnX: lean }); }
  });
  for (const x of X) for (const z of Z) contact(0.22, 0.22, x, 0, z, { round: 1, soft: 0.22, dark: 0.6 });
  contact(0.7, 0.1, 9.0, 0, 11.55, { soft: 0.15, dark: 0.5 });
}

// ---- the ground. A terrace of old flagstones round the temple, with a straight path to it from the front; round
// it dry golden grass; then the hill falls away, gently enough that its far slope reaches up to the drawn city.
const FLAGS = [5.2, 7.07]; // metres: one piece of the flagstones' drawing
const flagstones = (wide, long, z, drop) => {
  const geo = box(wide, 0.5, long, ...FLAGS), p = geo.attributes.position, uv = geo.attributes.uv, n = geo.attributes.normal;
  for (let i = 0; i < p.count; i++) if (n.getY(i) > 0.5) uv.setXY(i, p.getX(i) / FLAGS[0] + 0.31, (p.getZ(i) + z) / FLAGS[1]);
  put(geo, stuff.flags, 0, -0.25 - drop, z, { ink: false });
};
flagstones(25, 34, 1.5, 0);
flagstones(5.6, 30, 33.5, 0); // the drawing runs on from one to the other, so they are one floor
for (const s of [1, -1]) inkAt.push(s * 12.5, 0, -15.5, s * 12.5, 0, 18.5, s * 12.5, 0, 18.5, s * 2.8, 0, 18.5, s * 2.8, 0, 18.5, s * 2.8, 0, 48.5, 0, 0, -15.5, s * 12.5, 0, -15.5);
const hill = new THREE.LatheGeometry([[260, -48], [90, -14], [50, -3.2], [34, -0.45], [0, -0.3]].map(([r, y]) => new THREE.Vector2(r, y)), 72); // (given from the far edge inward: that makes its upper side the one that is drawn)
for (let i = 0, p = hill.attributes.position, uv = hill.attributes.uv; i < p.count; i++) uv.setXY(i, p.getX(i) / 19, -p.getZ(i) / 19);
hill.computeVertexNormals();
const ground = new THREE.Mesh(hill, stuff.grass);
ground.receiveShadow = true;
scene.add(ground);
const groundAt = (r) => (r < 34 ? -0.35 : r < 50 ? THREE.MathUtils.mapLinear(r, 34, 50, -0.45, -3.2) : THREE.MathUtils.mapLinear(r, 50, 90, -3.2, -14));

// what stands on it: by the path and the terrace placed by hand, further out scattered
for (const side of [1, -1]) bowl(side * 5.6, 0, 12.7, 1.1, side * 0.4); // (off to the sides: nearer the path they stood in front of the way in)
oldTiles(-9.8, 0, 9.4, 1.45, 0.95, 62);
oldTiles(-10.7, 0, 5.4, 0.95, 0.55, 26);
pallet(7.2, 0, 14.7, -0.35, 1.15);
pallet(9.4, 0, 13.3, 0.25, 1.15);
rolls(11.2, 0, 9.6, 0.5, 1.15);
rocks(-15.2, -0.32, 14.5, 1.3);
rocks(15.4, -0.32, 16.6, 1.0);
const tree = (name, high, x, y, z, options) => { prop(name, high, x, y, z, options); contact(high * (name === "shrub" ? 0.9 : 0.16), high * (name === "shrub" ? 0.7 : 0.16), x, y, z, { round: 1, soft: high * (name === "shrub" ? 0.35 : 0.2), dark: 0.6 }); };
for (const [name, high, x, z, flip] of [
  ["olive", 6.4, -17.5, 8.5, false], ["cypress", 8.6, -15.8, -6, false], ["cypress", 7.4, -18.6, -9.5, true], ["olive", 5.6, 18.6, 3.5, true],
  ["cypress", 9.0, 16.4, -8, false], ["cypress", 7.8, 19, -12.5, true],
  ["shrub", 0.9, 8.4, 20.2, true], ["shrub", 1.2, 13.8, 19.5, false], ["olive", 5.2, -9, -23, true], ["cypress", 8, 7.5, -22.5, false],
  ["shrub", 1.0, -13.2, 11.5, false], ["shrub", 0.8, -12.9, -3.5, true], ["shrub", 1.1, 13.1, 7.5, true], ["shrub", 0.9, -13.4, 4.2, false],
]) tree(name, high, x, -0.33, z, { flip });
{
  for (let i = 0; i < 64; i++) {
    const turn = Math.PI * (0.5 + chance() * 2 * 0.82 + 0.18), r = 26 + Math.pow(chance(), 0.8) * 62; // (none straight in front, where the flight begins and ends)
    const kind = chance(), x = Math.cos(turn) * r, z = Math.sin(turn) * r;
    if (z > 12 && Math.abs(x) < 24) continue;
    const [name, high] = kind < 0.34 ? ["olive", 4 + chance() * 2.4] : kind < 0.58 ? ["cypress", 6 + chance() * 4] : kind < 0.85 ? ["shrub", 0.9 + chance()] : ["rocks", 1 + chance()];
    if (name === "rocks") rocks(x, groundAt(r), z, high * 0.8);
    else tree(name, high, x, groundAt(r) - 0.02, z, { flip: chance() < 0.5, shadow: r < 34 });
  }
}

// ---- now make the meshes of everything gathered, and the ink lines along their edges
for (const [material, list] of gathered) {
  const mesh = new THREE.Mesh(mergeGeometries(list), material);
  mesh.castShadow = mesh.receiveShadow = true;
  scene.add(mesh);
  if ([stuff.orange, stuff.propsRound, stuff.underlayRound].includes(material)) scene.add(new THREE.Mesh(mesh.geometry, outline));
}
{ // the contact shadows, all in one mesh
  const geo = new THREE.BufferGeometry();
  for (const [name, size, list] of [["position", 3, touching.at], ["local", 2, touching.local], ["halfSize", 3, touching.half], ["look", 2, touching.look]]) geo.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    vertexShader: /* glsl */ `attribute vec2 local; attribute vec3 halfSize; attribute vec2 look; varying vec2 vAt; varying vec3 vHalf; varying vec2 vLook;
      void main() { vAt = local; vHalf = halfSize; vLook = look; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `varying vec2 vAt; varying vec3 vHalf; varying vec2 vLook;
      void main() {
        float away = vHalf.z > 0.5 ? (length(vAt / vHalf.xy) - 1.0) * min(vHalf.x, vHalf.y) : length(max(abs(vAt) - vHalf.xy, 0.0)); // how far outside the thing's foot
        float a = 1.0 - clamp(away / vLook.x, 0.0, 1.0);
        gl_FragColor = vec4(0.10, 0.10, 0.17, vLook.y * a * a);
      }`,
  }));
  mesh.frustumCulled = false;
  mesh.renderOrder = -50; // after the far city, before anything else see-through
  scene.add(mesh);
}
const ink = new THREE.BufferGeometry().setAttribute("position", new THREE.Float32BufferAttribute(inkAt, 3));
scene.add(new THREE.LineSegments(ink, new THREE.LineBasicMaterial({ color: "#2a211c", transparent: true, opacity: 0.6, toneMapped: false })));

// ---- the sun: only its shadows are used. They are worked out again only while the roof is building.
const sun = new THREE.DirectionalLight(0xffffff, 1);
sun.position.copy(SUN).multiplyScalar(70);
sun.castShadow = true;
sun.shadow.mapSize.set(LIGHT ? 2048 : 4096, LIGHT ? 2048 : 4096); // (a quarter of the memory on a phone: view.js)
Object.assign(sun.shadow.camera, { left: -26, right: 26, top: 26, bottom: -26, near: 1, far: 160 });
sun.shadow.bias = -0.0006;
sun.shadow.normalBias = 0.05;
sun.shadow.autoUpdate = false;
sun.shadow.needsUpdate = true; // once now, so the shadow's picture exists from the first frame (drawing without it is an error)
scene.add(sun, sun.target);
ready.then(() => (sun.shadow.needsUpdate = true)); // and once more when everything has loaded

// ---- the sky: a dome of deep blue with the engraver's fine level lines, and the drawn panorama of the city
// standing far off all round the back. Both travel with the camera, as things very far away do.
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(900, 48, 24),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, depthTest: false,
    uniforms: { high: { value: new THREE.Color("#2c5fa6") }, low: { value: new THREE.Color("#5391be") } }, // low: the panorama's own top edge
    vertexShader: /* glsl */ `varying vec3 vDir; void main() { vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 high; uniform vec3 low; varying vec3 vDir;
      float hash(vec3 p) { return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }
      float cloudy(vec3 p) {
        vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
        return mix(mix(mix(hash(i), hash(i + vec3(1, 0, 0)), f.x), mix(hash(i + vec3(0, 1, 0)), hash(i + vec3(1, 1, 0)), f.x), f.y),
                   mix(mix(hash(i + vec3(0, 0, 1)), hash(i + vec3(1, 0, 1)), f.x), mix(hash(i + vec3(0, 1, 1)), hash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
      }
      void main() {
        vec3 d = normalize(vDir);
        float up = asin(clamp(d.y, -1.0, 1.0)) / 1.5708;                         // 0 at the horizon, 1 straight up
        vec3 c = mix(low, high, smoothstep(0.2, 0.85, up));
        c *= 0.95 + 0.1 * cloudy(d * 5.0);                                        // the wash, laid unevenly by hand
        float broken = smoothstep(0.25, 0.6, cloudy(d * vec3(9.0, 60.0, 9.0)));  // the lines break off here and there
        c *= 1.0 - 0.07 * step(0.7, fract(up * 260.0 + 0.4 * cloudy(d * 3.0))) * broken;   // the engraved lines, a little uneven
        c *= 0.97 + 0.06 * hash(floor(d * 900.0));                                // the paper's grain
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }),
);
sky.renderOrder = -100;
sky.frustumCulled = false;
scene.add(sky);
const PANO = { radius: 300, arc: THREE.MathUtils.degToRad(140), horizon: 0.6 }; // horizon: how far down the drawing its horizon lies
PANO.high = (PANO.radius * PANO.arc) / 4; // the drawing is four times as wide as it is tall
const panorama = new THREE.Mesh(
  new THREE.CylinderGeometry(PANO.radius, PANO.radius, PANO.high, 96, 1, true, Math.PI - PANO.arc / 2, PANO.arc),
  new THREE.ShaderMaterial({
    side: THREE.BackSide, transparent: true, depthWrite: false, // (see-through things are drawn last, so it must still give way to what stands in front of it)
    uniforms: { map: { value: drawing("pano", "clamp", "clamp") } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D map; varying vec2 vUv;
      void main() {
        vec4 c = texture2D(map, vec2(1.0 - vUv.x, vUv.y));                        // seen from inside the drum, so turned over
        float edge = smoothstep(0.0, 0.03, vUv.x) * smoothstep(1.0, 0.97, vUv.x);
        gl_FragColor = vec4(c.rgb, smoothstep(1.0, 0.86, vUv.y) * edge);          // its top and its two ends melt into the dome
        #include <colorspace_fragment>
      }`,
  }),
);
panorama.rotation.y = THREE.MathUtils.degToRad(-12); // the flight looks further to the right than to the left
panorama.renderOrder = -90;
panorama.frustumCulled = false;
scene.add(panorama);

// ---- the flight. Each stop: where the camera is and what it looks at. The camera travels through them at one
// steady speed, by the scroll, never stopping (the site's rule: one continuous move).
const STOPS = [
  { at: [-8.5, 3.2, 27], look: [0, 5.2, 0] },       // the whole temple from the front, a little from the left
  { at: [-1.8, 3.0, 17.5], look: [0, 4.6, 2] },     // coming to the middle of the front
  { at: [0, 2.9, 10.8], look: [0, 4.1, -4] },       // in between the two middle columns
  { at: [0, 2.9, 5.6], look: [0, 4.5, -6.5] },      // into the hall: Athena at its end, painted walls on both sides
  { at: [0, 3.6, 1.0], look: [0, 5.1, -6.5] },      // toward her, the eye climbing
  { at: [0.35, 5.6, -2.9], look: [-0.1, 6.0, -6.4] }, // face to face with her
  { at: [1.1, 7.6, -3.3], look: [0.2, 8.1, -7.2] }, // up past her, the eye going on into the timbers
  { at: [1.3, 9.6, -3.3], look: [0.4, 11.2, -8] },  // out by the gap in the rafters, into the sun
  { at: [0.5, 12.8, 1.5], look: [0, 9.3, -6] },     // above the roof: from here on it builds itself
  { at: [-4.5, 15, 10], look: [0.2, 8.8, -4] },     // drawing back along it
  { at: [-11, 16.5, 17], look: [0.5, 8.2, -2] },    // round the front corner
  { at: [-4.5, 18.5, 22.5], look: [0.5, 8.0, -1] }, // and to the front: the finished roof, the city beyond
];
const route = new THREE.CatmullRomCurve3(STOPS.map((s) => new THREE.Vector3(...s.at)), false, "centripetal");
const gaze = new THREE.CatmullRomCurve3(STOPS.map((s) => new THREE.Vector3(...s.look)), false, "centripetal");
const camera = new THREE.PerspectiveCamera(48, 16 / 9, 0.1, 2000); // a wide eye: a room needs one
const MOUSE = { across: 0.35, up: 0.2 };
// how far along the flight (0..1) a stop lies, so the moves below are tied to places and not to numbers
const PARTS = 60, lengths = route.getLengths((STOPS.length - 1) * PARTS);
const flyAt = (stop) => lengths[Math.round(stop * PARTS)] / lengths[lengths.length - 1];
const LIFT = [flyAt(3.6), flyAt(5.6)]; // Athena raises the nail gun
const BUILD = [flyAt(7.75), flyAt(STOPS.length - 1.25)]; // the roof builds itself
// the nail gun leaves her hand as soon as that hand is out of the frame: the place is found by flying up to it once
const GUN = { leaves: 1, comes: flyAt(6.9), works: flyAt(8.3), done: BUILD[1], lies: BUILD[1] + 0.035 };
for (let k = 0; k <= 60 && GUN.leaves === 1; k++) {
  const f = flyAt(5) + ((flyAt(6.6) - flyAt(5)) * k) / 60, u = route.getUtoTmapping(f);
  camera.position.copy(route.getPoint(u)); camera.lookAt(gaze.getPoint(u)); camera.updateMatrixWorld(); camera.updateProjectionMatrix();
  if (athena.hand.clone().add(new THREE.Vector3(0, 0.5, 0)).project(camera).y < -1.03) GUN.leaves = f;
}
const nailgun = makeNailgun({
  scene, outline, manager, FAR, NEAR, at: GUN, paint: (map) => drawn(map, { figure: true }),
  surface: (x) => EAVE_Y + RISE - Math.tan(PITCH) * Math.abs(x) + 0.15, rest: new THREE.Vector3(8.95, 9.15, 7.2),
});
// before its first stop the flight goes back in a straight line, the way it was heading: the camera is already coming
// along it while the scene before dissolves into this one (main.js), so the change and the flight are one move
const ROLL = 0.004, rolling = route.getUtoTmapping(ROLL);
const comesFrom = route.getPoint(rolling).sub(route.getPoint(0)).divideScalar(ROLL), looksFrom = gaze.getPoint(rolling).sub(gaze.getPoint(0)).divideScalar(ROLL);
// and past its last stop it goes on the same way
const ended = route.getUtoTmapping(1 - ROLL);
const goesTo = route.getPoint(1).sub(route.getPoint(ended)).divideScalar(ROLL), looksTo = gaze.getPoint(1).sub(gaze.getPoint(ended)).divideScalar(ROLL);
let flewAt = -1;
const eye = new THREE.Vector3(), aim = new THREE.Vector3(), rightward = new THREE.Vector3(), upward = new THREE.Vector3(), back = new THREE.Vector3();

// one frame: t the clock, eased the mouse (-1..1) smoothed, fly how far along the flight (0..1; below 0, the run-up to it)
function update({ t = 0, eased, fly = 0 }) {
  clock.value = t;
  const runUp = Math.min(0, check.fly ?? fly), runOut = Math.max(0, (check.fly ?? fly) - 1);
  fly = THREE.MathUtils.clamp(check.fly ?? fly, 0, 1);
  athena.update({ t, armed: fly < GUN.leaves, lift: THREE.MathUtils.smoothstep(fly, LIFT[0], LIFT[1]), eye: camera.position });
  const built = THREE.MathUtils.clamp(check.build ?? (fly - BUILD[0]) / (BUILD[1] - BUILD[0]), 0, 1);
  if (roofing(built) || (fly > GUN.comes && Math.abs(fly - flewAt) > 0.0003)) { sun.shadow.needsUpdate = true; flewAt = fly; }
  const along = route.getUtoTmapping(fly); // the same share of the way for the eye and for what it looks at
  route.getPoint(along, eye);
  gaze.getPoint(along, aim);
  if (runOut > 0) { eye.addScaledVector(goesTo, runOut); aim.addScaledVector(looksTo, runOut); }
  if (runUp < 0) { eye.addScaledVector(comesFrom, runUp); aim.addScaledVector(looksFrom, runUp); }
  camera.position.copy(eye);
  camera.lookAt(aim);
  camera.updateMatrixWorld();
  camera.matrixWorld.extractBasis(rightward, upward, back);
  camera.position.addScaledVector(rightward, eased.x * MOUSE.across).addScaledVector(upward, -eased.y * MOUSE.up);
  camera.lookAt(aim);
  camera.updateMatrixWorld(); // (and with it matrixWorldInverse)
  nailgun({ fly, b: built, t, camera });
  for (const mesh of turning) mesh.rotation.y = Math.atan2(camera.position.x - mesh.position.x, camera.position.z - mesh.position.z);
  if (typeLayer) typeLayer.style.transform = `translate3d(${eased.x * 14}px, ${eased.y * 8}px, 0)`;
  sky.position.copy(camera.position);
  // the far city: always round the camera, its horizon just under the eye's own height
  panorama.position.set(camera.position.x, camera.position.y * 0.9 + PANO.high * (PANO.horizon - 0.5), camera.position.z);
}

const typeLayer = document.getElementById("type-roof");
export const roof = { name: "roof", scene, camera, typeLayer, ready, resize() {}, update, tally: roofing.tally };
