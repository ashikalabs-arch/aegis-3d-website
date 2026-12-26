// The roof that builds itself (scene III, temple.js), by the scroll, seen from above. Four trades follow one
// another from the back of the temple to the front, so all of them are at work at once, as in the key picture:
//   boards       fall into place on the rafters;
//   underlayment unrolls over them, a roll running ahead of each strip;
//   shingles     come down course by course, from the eaves up to the ridge, as roofers lay them;
//   the ridge    is capped last, piece after piece.
// Every piece wears its own part of one drawing, so once they are all down the roof is the drawing again.
// The pieces are drawn in a few sweeps (instances) and fly in the graphics card: `build` is the only number that
// changes. 0 is the roof as the flight first finds it (its far end already done), 1 the finished roof.
import * as THREE from "three";

export const FAR = -9.2, NEAR = 10.1; // where the new roof runs, along z
const STARTED = { deck: -5.0, underlay: -6.6, shingles: -7.8 }; // how far each trade has come before we arrive
const FALL = 0.075; // how much of the building one piece's flight takes

export function makeRoof({ scene, drawn, stuff, maps, onSlope, SLOPE, PITCH }) {
  const build = { value: 0 }, set = new THREE.Object3D();
  const share = (z) => (z - FAR) / (NEAR - FAR); // 0 at the back, 1 at the front
  let seed = 5;
  const chance = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  // in the piece's own space: x down or up the slope, y out of the roof, z along the ridge
  const FLY = /* glsl */ `
    attribute float aAt; attribute vec4 aFrom; attribute vec3 aUv; uniform float build;
`;
  const FLYING = /* glsl */ `#include <begin_vertex>
    float fell = clamp((build - aAt) / ${FALL.toFixed(3)}, 0.0, 1.0), left = pow(1.0 - fell, 2.2);
    float a1 = left * aFrom.w, c1 = cos(a1), s1 = sin(a1);
    transformed.xy = mat2(c1, s1, -s1, c1) * transformed.xy;
    transformed.yz = mat2(c1, s1, -s1, c1) * transformed.yz;
    transformed = (transformed + aFrom.xyz * left) * step(0.0001, fell);`;
  function flying(map) {
    const material = drawn(map), was = material.onBeforeCompile, key = material.customProgramCacheKey();
    material.onBeforeCompile = (shader) => {
      was(shader);
      shader.uniforms.build = build;
      shader.vertexShader = (FLY + shader.vertexShader).replace("#include <begin_vertex>", FLYING).replace("vDrawnUv = uv;", "vDrawnUv = vec2(uv.x + aUv.x, uv.y * aUv.z + aUv.y);");
    };
    material.customProgramCacheKey = () => key + "flying";
    return material;
  }
  const shade = new THREE.MeshDepthMaterial();
  shade.onBeforeCompile = (shader) => {
    shader.uniforms.build = build;
    shader.vertexShader = (FLY + shader.vertexShader).replace("#include <begin_vertex>", FLYING);
  };

  // pieces: [{ side, down, z, lift, at, uv: [u, v, sign] }], all of one size
  const landed = {}; // for each trade, when each of its pieces comes to rest, in order
  function lay(name, geo, map, pieces, { tilt = 0, high = 5, spin = 1.6 } = {}) {
    landed[name] = pieces.map((p) => p.at + FALL * 0.8).sort((a, b) => a - b);
    const mesh = new THREE.InstancedMesh(geo, flying(map), pieces.length);
    const at = [], from = [], uv = [];
    pieces.forEach((p, k) => {
      const [x, y] = onSlope(p.side, p.down, p.lift);
      // (a ridge cap, `flat`, lies a little tipped, on the one behind it)
      set.position.set(x, y, p.z); set.rotation.set(p.flat ? 0.085 : 0, 0, p.flat ? 0 : -p.side * (PITCH - tilt)); set.updateMatrix();
      mesh.setMatrixAt(k, set.matrix);
      at.push(p.at);
      from.push((chance() - 0.5) * 2.4, high * (0.75 + chance() * 0.6), 1.5 + chance() * 2.5, (chance() - 0.5) * 2 * spin);
      uv.push(...p.uv);
    });
    geo.setAttribute("aAt", new THREE.InstancedBufferAttribute(new Float32Array(at), 1));
    geo.setAttribute("aFrom", new THREE.InstancedBufferAttribute(new Float32Array(from), 4));
    geo.setAttribute("aUv", new THREE.InstancedBufferAttribute(new Float32Array(uv), 3));
    mesh.customDepthMaterial = shade;
    mesh.castShadow = mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    scene.add(mesh);
  }
  // one piece's shape, its drawing laid by its own measures: rows run along the ridge
  function piece(down, thick, along, tile) {
    const geo = new THREE.BoxGeometry(down, thick, along), p = geo.attributes.position, n = geo.attributes.normal, uv = geo.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, p.getZ(i) / tile, (Math.abs(n.getX(i)) > 0.5 ? p.getX(i) * 0.96 : p.getX(i)) / tile);
    return geo;
  }
  // the pieces that cover both slopes between FAR and NEAR
  function cover({ down, along, tile, lift, started, starts, climbs, stagger = 0, wobble = 0.015 }) {
    const list = [], rows = Math.ceil(SLOPE / down - 0.01), cols = Math.ceil((NEAR - FAR) / along) + (stagger ? 1 : 0), fit = (NEAR - FAR) / Math.ceil((NEAR - FAR) / along);
    for (const side of [1, -1]) for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const at = (r + 0.5) * down, z = FAR + (c + 0.5 - (stagger && r % 2 ? 0.5 : 0)) * fit;
      if (z < FAR || z > NEAR + 0.01) continue;
      const own = side * (at - SLOPE / 2); // where it lies along the slope, in the drawing's own direction
      const done = z < started;
      list.push({ side, down: at, z, lift, at: done ? -1 : starts[0] + (starts[1] - starts[0]) * share(z) + (1 - r / rows) * -climbs + climbs + (chance() - 0.5) * wobble, uv: [z / tile, (-side * own) / tile, -side] });
    }
    return list;
  }

  const boards = 0.2697; // ten boards to the drawing's 2.7 m
  lay("boards", piece(boards * 0.985, 0.05, 2.41, 2.7), maps.deck, cover({ down: boards, along: 2.42, tile: 2.7, lift: 0.025, started: STARTED.deck, starts: [0.0, 0.5], climbs: 0.06 }), { spin: 1.1, high: 4 });
  const course = 0.2; // twelve courses to the drawing's 2.4 m
  lay("shingles", piece(course + 0.035, 0.028, 0.697, 2.4), maps.shingles, cover({ down: course, along: 0.7, tile: 2.4, lift: 0.1, started: STARTED.shingles, starts: [0.2, 0.72], climbs: 0.1, stagger: 1 }), { tilt: 0.06, high: 4, spin: 2.4 });

  // the ridge caps: bent over the top, each lapping the one behind it
  {
    const long = 0.36, wide = 0.3, parts = [];
    const half = new THREE.BoxGeometry(wide, 0.03, long);
    for (const side of [1, -1]) parts.push(half.clone().translate(wide / 2, 0, 0).rotateZ(side > 0 ? -PITCH : Math.PI + PITCH));
    const geo = parts[0].toNonIndexed(), other = parts[1].toNonIndexed(), joined = new THREE.BufferGeometry();
    for (const name of ["position", "normal", "uv"]) { const a = geo.attributes[name], b = other.attributes[name]; joined.setAttribute(name, new THREE.Float32BufferAttribute([...a.array, ...b.array], a.itemSize)); }
    for (let i = 0, uv = joined.attributes.uv; i < uv.count; i++) uv.setXY(i, 0.345 + uv.getX(i) * 0.16, 0.752 + uv.getY(i) * 0.092); // one shingle of the drawing, with its ink outline
    const caps = [];
    for (let z = FAR + 0.15; z < NEAR; z += 0.3) caps.push({ side: 1, down: 0, z, lift: 0.155, flat: true, at: z < STARTED.shingles ? -1 : 0.8 + 0.12 * share(z), uv: [0, 0, 1] });
    lay("caps", joined, maps.shingles, caps, { high: 3, spin: 0.8 });
  }

  // the underlayment: eight strips on each side, each shown as far as its roll has come
  const STRIPS = 8, wide = SLOPE / STRIPS, strips = [];
  const paper = drawn(maps.underlay), was = paper.onBeforeCompile;
  paper.onBeforeCompile = (shader) => {
    was(shader);
    shader.vertexShader = ("attribute float aFront; varying float vPast;\n" + shader.vertexShader).replace("#include <begin_vertex>", `#include <begin_vertex>\n vPast = position.z + ${((FAR + NEAR) / 2).toFixed(3)} - aFront;`);
    shader.fragmentShader = ("varying float vPast;\n" + shader.fragmentShader).replace("vec2 at = vDrawnUv;", "if (vPast > 0.0) discard; vec2 at = vDrawnUv;");
  };
  paper.customProgramCacheKey = () => "underlay";
  for (const side of [1, -1]) for (let r = 0; r < STRIPS; r++) strips.push({ side, down: (r + 0.5) * wide, late: (1 - r / STRIPS) * 0.07 + (chance() - 0.5) * 0.03 });
  const sheet = new THREE.BoxGeometry(wide, 0.016, NEAR - FAR);
  for (let i = 0, p = sheet.attributes.position, uv = sheet.attributes.uv; i < p.count; i++) uv.setXY(i, p.getZ(i) / 3.1, p.getX(i) / 3.0 + 0.16);
  const sheets = new THREE.InstancedMesh(sheet, paper, strips.length), fronts = new THREE.InstancedBufferAttribute(new Float32Array(strips.length), 1);
  sheet.setAttribute("aFront", fronts);
  strips.forEach(({ side, down }, k) => {
    const [x, y] = onSlope(side, down, 0.06);
    set.position.set(x, y, (FAR + NEAR) / 2); set.rotation.set(0, 0, -side * PITCH); set.updateMatrix(); sheets.setMatrixAt(k, set.matrix);
  });
  sheets.receiveShadow = true; sheets.frustumCulled = false;
  scene.add(sheets);
  const tube = new THREE.CylinderGeometry(1, 1, wide * 0.98, 24, 1).rotateZ(Math.PI / 2);
  const rolls = new THREE.InstancedMesh(tube, stuff.underlayRound, strips.length);
  rolls.castShadow = true; rolls.receiveShadow = true; rolls.frustumCulled = false;
  scene.add(rolls);

  // how much is on the roof now: boards, shingles and ridge caps by the piece, underlayment in square feet
  let rolled = 0;
  const down = (name) => { const list = landed[name]; let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; list[m] <= build.value ? (lo = m + 1) : (hi = m); } return lo; };
  const tally = () => ({ boards: down("boards"), shingles: down("shingles"), caps: down("caps"), paper: Math.round(rolled * wide * 10.764) });
  let last = -1;
  // returns true when the roof has changed, so the sun's shadows are worked out again
  function update(b) {
    if (Math.abs(b - last) < 0.0004) return false;
    last = b;
    build.value = b;
    rolled = 0;
    strips.forEach(({ side, down, late }, k) => {
      const gone = THREE.MathUtils.clamp((b - 0.1 - late) / 0.52, 0, 1), front = STARTED.underlay + (NEAR - STARTED.underlay) * gone, thick = gone >= 1 ? 0.0001 : 0.06 + 0.12 * (1 - gone);
      fronts.setX(k, front);
      rolled += front - FAR;
      const [x, y] = onSlope(side, down, 0.07 + thick);
      set.position.set(x, y, front); set.rotation.set(0, 0, -side * PITCH); set.scale.set(gone >= 1 ? 0.0001 : 1, thick, thick); set.updateMatrix();
      rolls.setMatrixAt(k, set.matrix);
    });
    set.scale.set(1, 1, 1);
    fronts.needsUpdate = rolls.instanceMatrix.needsUpdate = true;
    return true;
  }
  return Object.assign(update, { tally });
}
