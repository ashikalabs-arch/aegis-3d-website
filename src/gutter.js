// Scene II's one loud thing: the safety-orange gutter that rests on Poseidon's open hand, with its downspout, and
// the water that leaves the urn, drops into the gutter, runs along it and spills off its far end.
// Both are drawings, laid on flat
// sheets that stand in his world at the depth of his palm, so his fingers pass in front of the gutter and it
// all leans with the mouse as he does. The first try built them in code; next to the engraved figure they looked
// computer-made.
// Measures are in Poseidon's own space (he is 1.72 tall).
import * as THREE from "three";
import { renderer } from "./stage.js";

// The gutter's drawing is a cut from a 16:9 picture. WIDE is how wide that whole picture would be in his world;
// BOX is the cut (shares of the picture, down from its top); RESTS is the point on the trough's underside that
// sits on his palm.
const WIDE = 2.3, HIGH = (WIDE * 9) / 16;
const BOX = { left: 0.3974, right: 0.9235, top: 0.3771, bottom: 1.0 };
const RESTS = { across: 0.553, down: 0.4929 };
const BELOW = 0.3; // the downspout is carried on this much further down (the foot of its drawing, mirrored), out of sight
// a point of that picture, in the gutter's own space (from the palm)
export const fromPicture = (across, down, into = new THREE.Vector3()) => into.set((across - RESTS.across) * WIDE, (RESTS.down - down) * HIGH, 0);

const loader = new THREE.TextureLoader();
function drawing(url) {
  const map = loader.load(url);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapT = THREE.MirroredRepeatWrapping;
  map.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return map;
}

// ---- the water. Its drawing was made for the scene as it stands when the urn is fully tipped (drawn
// over a capture of the scene), so a point of that drawing is a point of the stage. Places below are
// shares of the stage: across, and down from its top.
// The drawing came with the water lying over the gutter's face instead of in its trough, so it is read through a
// small bend: the stretch along the gutter is lifted by LIFT into the trough, the stream above it is shortened to
// still start at the urn's mouth, and the fall below is drawn out so it still runs off the stage's foot. Below
// the gutter's front rim the water is hidden, as if the rim stood in front of it.
const WATER_BOX = new THREE.Vector4(0.4062, 0.1752, 0.9879, 1.0); // the cut of the drawing: left, top, right, bottom
const SHEET = { left: 0.34, right: 1.0, top: 0.1, bottom: 1.04 }; // the part of the stage the water's sheet covers
// the water's way, for the order it arrives in and the way it flows: urn's mouth, where it lands, the gutter's end, the stage's foot
const WAY = [new THREE.Vector2(0.405, 0.205), new THREE.Vector2(0.47, 0.4), new THREE.Vector2(0.885, 0.49), new THREE.Vector2(0.935, 1.02)];
const waterUniforms = {
  map: { value: null }, box: { value: WATER_BOX }, time: { value: 0 }, front: { value: 0 },
  way: { value: WAY },
  lift: { value: 0.055 }, shift: { value: new THREE.Vector2(0.02, 0) }, // read the drawing this much to the right / lower
  top: { value: new THREE.Vector2(0.185, 0.205) }, // the stream's top: in the drawing, and where the urn's mouth is
  knee: { value: new THREE.Vector2(0.385, 0.201) }, // the top of the water in the gutter at 0.475 across, and its slope
  rim: { value: new THREE.Vector2(0.427, 0.196) }, // the gutter's front rim at 0.563 across, and its slope
  foam: { value: new THREE.Color("#f4fbf6") },
};
const waterMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: waterUniforms,
  vertexShader: /* glsl */ `
    attribute vec2 place; varying vec2 vPlace;
    void main() { vPlace = place; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D map; uniform vec4 box; uniform float time; uniform float front; uniform vec2 way[4];
    uniform float lift; uniform vec2 shift; uniform vec2 top; uniform vec2 knee; uniform vec2 rim; uniform vec3 foam;
    varying vec2 vPlace;
    const vec2 WIDE = vec2(16.0 / 9.0, 1.0);
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float noise(vec2 p) {
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    // the drawing, read at a place on the stage (through the bend described above), colour already times its cover
    vec4 drawn(vec2 q) {
      float k = knee.x + knee.y * (q.x - 0.475);
      float down = q.y < k
        ? top.x + (q.y - top.y) * (k + lift - top.x) / (k - top.y)
        : q.y + lift * (1.0 - clamp((q.y - k - 0.07) / (1.0 - k - 0.07), 0.0, 1.0));
      vec2 s = vec2(q.x, down) + shift;
      vec2 t = vec2((s.x - box.x) / (box.z - box.x), 1.0 - (s.y - box.y) / (box.w - box.y));
      vec4 c = texture2D(map, t);
      c.a *= step(0.0, t.x) * step(t.x, 1.0) * step(0.0, t.y) * step(t.y, 1.0);
      return vec4(c.rgb * c.a, c.a);
    }
    // one stretch of the way: how far along it this place is (0..1) and how far off it
    float onStretch(vec2 q, vec2 a, vec2 b, out float off) {
      vec2 ab = (b - a) * WIDE, aq = (q - a) * WIDE;
      float h = clamp(dot(aq, ab) / dot(ab, ab), 0.0, 1.0);
      off = length(aq - ab * h);
      return h;
    }
    void main() {
      vec2 q = vPlace;
      float off0, off1, off2;
      float h0 = onStretch(q, way[0], way[1], off0), h1 = onStretch(q, way[1], way[2], off1), h2 = onStretch(q, way[2], way[3], off2);
      // how far the water has to come to be here: 0 at the urn, 0.3 where it lands, 1.1 at the gutter's end, 2 at the foot
      float reach = off0 < off1 ? (off0 < off2 ? h0 * 0.3 : 1.1 + h2 * 0.9) : (off1 < off2 ? 0.3 + h1 * 0.8 : 1.1 + h2 * 0.9);
      // which way it runs here, and how fast: each stretch counts the more the nearer it is
      vec3 near = 1.0 / (vec3(off0, off1, off2) * vec3(off0, off1, off2) + 0.0006);
      near /= near.x + near.y + near.z;
      vec2 runs = normalize(near.x * normalize((way[1] - way[0]) * WIDE) + near.y * normalize((way[2] - way[1]) * WIDE) + near.z * normalize((way[3] - way[2]) * WIDE)) / WIDE;
      float speed = dot(near, vec3(1.5, 0.9, 1.9));
      // it runs: the drawing is read twice, each reading sliding along the flow and fading out as the other fades in
      float beat = time * 0.95 + 0.4 * noise(q * vec2(9.0, 6.0));
      float one = fract(beat), other = fract(beat + 0.5);
      vec4 water = mix(drawn(q - runs * (one - 0.5) * 0.034 * speed), drawn(q - runs * (other - 0.5) * 0.034 * speed), abs(one * 2.0 - 1.0));
      if (water.a < 0.004) discard;
      vec3 colour = water.rgb / water.a;
      // light runs down it
      colour *= 0.93 + 0.16 * noise(vec2(reach * 46.0 - time * speed * 2.2, dot(q * WIDE, vec2(-runs.y, runs.x)) * 60.0));
      // the gutter's front rim stands in front of the water that lies in it
      float lying = smoothstep(0.385, 0.4, q.x) * (1.0 - smoothstep(0.868, 0.888, q.x));
      float rimAt = rim.x + rim.y * (q.x - 0.563) + 0.004 * noise(vec2(q.x * 90.0, 2.0));
      water.a *= 1.0 - lying * smoothstep(rimAt + 0.004, rimAt + 0.009, q.y);
      // the water's head, as it comes on: white and torn
      // (in the gutter its foot runs ahead and its top follows, so it comes on as a tongue and not as a wall)
      float wayAt = way[1].y + (way[2].y - way[1].y) * (q.x - way[1].x) / (way[2].x - way[1].x);
      float follows = step(off1, min(off0, off2)) * 2.4 * max(wayAt - q.y, 0.0);
      float head = front - reach - follows + 0.13 * (noise(q * vec2(24.0, 30.0) + time * 0.6) - 0.5) + 0.04 * (noise(q * vec2(90.0, 70.0) - time) - 0.5);
      colour = mix(colour, foam, 0.8 * smoothstep(0.12, 0.0, head));
      gl_FragColor = vec4(colour, water.a * smoothstep(0.0, 0.03, head));
      if (gl_FragColor.a < 0.004) discard;
      #include <colorspace_fragment>
    }`,
});

// `frame` is how the page's camera frames his world: what it aims at, how much it shows, how far it stands
export function makeGutter(frame) {

  const rig = new THREE.Group(); // sits where his palm is, level
  const wide = (BOX.right - BOX.left) * WIDE, high = (BOX.bottom - BOX.top) * HIGH;
  const shape = new THREE.PlaneGeometry(wide, high * (1 + BELOW));
  const uv = shape.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setY(i, uv.getY(i) * (1 + BELOW) - BELOW);
  shape.translate(((BOX.left + BOX.right) / 2 - RESTS.across) * WIDE, (RESTS.down - (BOX.top + BOX.bottom) / 2) * HIGH - (high * BELOW) / 2, 0);
  const gutter = new THREE.Mesh(shape, new THREE.MeshBasicMaterial({ map: drawing("/img/scene2-gutter.webp"), transparent: true, alphaTest: 0.03, depthWrite: false, toneMapped: false }));
  gutter.frustumCulled = false;
  gutter.renderOrder = 2;
  rig.add(gutter);

  // the water's sheet: a part of the stage, standing just in front of the gutter
  const sheet = new THREE.BufferGeometry();
  sheet.setAttribute("position", new THREE.BufferAttribute(new Float32Array(12), 3));
  sheet.setAttribute("place", new THREE.Float32BufferAttribute([SHEET.left, SHEET.bottom, SHEET.right, SHEET.bottom, SHEET.right, SHEET.top, SHEET.left, SHEET.top], 2));
  sheet.setIndex([0, 1, 2, 0, 2, 3]);
  waterUniforms.map.value = drawing("/img/scene2-water.webp");
  waterUniforms.map.value.wrapT = THREE.ClampToEdgeWrapping;
  const water = new THREE.Mesh(sheet, waterMaterial);
  water.frustumCulled = false;
  water.renderOrder = 3;
  rig.add(water);
  // Called once, with his palm where it is in the pose the water was drawn for (urn tipped, no other movement):
  // from then on the water rides with the gutter.
  function settle(palm) {
    const depth = palm.z + 0.004, fits = (frame.distance - depth) / frame.distance; // a sheet nearer the camera is seen larger
    const at = sheet.attributes.position, place = sheet.attributes.place;
    for (let i = 0; i < 4; i++) {
      at.setXYZ(i, frame.aim.x + (place.getX(i) - 0.5) * frame.wide * fits - palm.x, frame.aim.y + (0.5 - place.getY(i)) * frame.high * fits - palm.y, 0.004);
    }
    at.needsUpdate = true;
  }

  // one frame. palm: where his palm is now, in his world. flow: 0 (no water yet) to 1 (it has run the whole way).
  function update({ t, palm, flow }) {
    rig.position.copy(palm);
    waterUniforms.time.value = t;
    waterUniforms.front.value = flow * 2.1;
  }
  return { rig, update, settle, water: waterUniforms };
}
