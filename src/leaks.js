// Scene II, leaks and gutters: Poseidon, god of the sea, on a rainy morning over Los Angeles.
// Layers: the flat picture of the rainy sky and the roofs, then Poseidon (a drawing on a 3D shape), then the
// rain falling in front of him, all drawn on the page's one surface (stage.js); the chapter's type floats in front.
// His one move: he tips the urn as the page scrolls, and the water leaves it, drops into the orange gutter that
// rests on his open hand, runs along it and spills off its far end (gutter.js).
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { renderer, check, wave, pictureSheet, surfaceSize, SHEET_VERTEX } from "./stage.js";
import { makeGutter } from "./gutter.js";

// ---- the framing: seen from straight in front (that is how he was drawn), cut at the thighs, left of centre,
// the urn's rim just under the top of the picture
const LENS = 85, SENSOR_H = (36 * 9) / 16;
const FRAME_H = 1.36; // how much of his world the picture's height shows (he is 1.72 tall)
const BODY_U = 0.3; // where the middle of his body sits across the picture
const BODY_X = -0.07; // the middle of his body, in his own space
const URN_TOP = 0.862, TOP_GAP = 0.03; // the urn's highest point, and the gap above it as a share of the height
const MOUSE = { camera: 0.22, cameraUp: 0.1, sky: 40, type: 14 };

const typeLayer = document.getElementById("type-leaks");
let shown;
const ready = new Promise((done) => (shown = done)); // settles when Poseidon has loaded

const scene = new THREE.Scene();
const vfov = THREE.MathUtils.radToDeg(2 * Math.atan(SENSOR_H / 2 / LENS));
const camera = new THREE.PerspectiveCamera(vfov, 16 / 9, 0.1, 50);
const FRAME_W = (FRAME_H * 16) / 9;
const aim = new THREE.Vector3(BODY_X - (BODY_U - 0.5) * FRAME_W, URN_TOP + TOP_GAP * FRAME_H - FRAME_H / 2, 0);
const distance = FRAME_H / 2 / Math.tan(THREE.MathUtils.degToRad(vfov) / 2);
const cameraHome = aim.clone().add(new THREE.Vector3(0, 0, distance));
const viewDir = new THREE.Vector3(0, 0, 1), right = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3(0, 1, 0);

// ---- small life (the same helper as in the other scenes): turns given the way they look on screen
//   roll  tips the part in the picture's plane (+ is anticlockwise)
//   nod   tips its top toward the viewer (+) or away (-)
//   turn  swings its front to the viewer's right (+) or left (-)
function drive(root, name) {
  const bone = root.getObjectByName(name);
  if (!bone) { console.warn("no bone called", name); return { set() {}, bone: null }; }
  root.updateWorldMatrix(true, true);
  const restLocal = bone.quaternion.clone();
  const parentWorld = bone.parent.getWorldQuaternion(new THREE.Quaternion());
  const parentWorldInv = parentWorld.clone().invert();
  const world = new THREE.Quaternion(), step = new THREE.Quaternion();
  return {
    bone,
    // `whole` turns are not scaled by __check.life: they are the scene's move, not its small life
    set(roll = 0, nod = 0, turn = 0, whole = 0) {
      world.setFromAxisAngle(viewDir, roll * check.life + whole);
      world.premultiply(step.setFromAxisAngle(right, nod * check.life));
      world.premultiply(step.setFromAxisAngle(up, turn * check.life));
      bone.quaternion.copy(parentWorldInv).multiply(world).multiply(parentWorld).multiply(restLocal);
    },
  };
}

// ---- the sky: the rainy morning over the roofs, a little larger than the stage so it can slide with the mouse
const sky = pictureSheet("/img/scene2-sky.webp", { left: -0.03, top: -0.03, size: 1.06 });
scene.add(sky.mesh);

// ---- the rain, falling in front of him: thin slanted strokes of pale ink, in three depths (near ones longer,
// brighter and faster). The sky picture has its own painted rain, which stands still; this is what moves.
const rainMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: false,
  blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, // light is only added
  uniforms: { surfaceSize, time: { value: 0 }, strength: { value: 1 } },
  vertexShader: SHEET_VERTEX,
  fragmentShader: /* glsl */ `
    uniform vec2 surfaceSize; uniform float time; uniform float strength;
    float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
    // one depth of rain: columns across the frame, each with one stroke falling down it at its own moment
    float fall(vec2 q, float columns, float speed, float length_, float seed) {
      q.x += q.y * 0.22;                                          // the slant: it drives in from the upper right
      float column = floor(q.x * columns);
      float inColumn = fract(q.x * columns) - 0.5;
      float start = hash(column + seed), rate = speed * (0.75 + 0.5 * hash(column * 1.7 + seed));
      float along = fract(q.y * (0.6 + 0.3 * hash(column * 3.1 + seed)) - time * rate - start);
      float stroke = smoothstep(0.0, 0.02, along) * (1.0 - smoothstep(length_ * 0.6, length_, along));
      return stroke * (1.0 - smoothstep(0.06, 0.16, abs(inColumn))) * step(0.35, hash(column * 2.3 + seed));
    }
    void main() {
      vec2 q = vec2(gl_FragCoord.x / surfaceSize.x * 16.0 / 9.0, 1.0 - gl_FragCoord.y / surfaceSize.y);
      float rain = fall(q, 46.0, 1.5, 0.13, 1.0) * 0.5 + fall(q, 78.0, 1.1, 0.09, 7.0) * 0.32 + fall(q, 120.0, 0.8, 0.06, 13.0) * 0.2;
      gl_FragColor = vec4(vec3(0.80, 0.90, 0.92) * rain * 0.42 * strength, 0.0);
    }
  `,
});
const rain = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), rainMaterial);
rain.frustumCulled = false;
rain.renderOrder = 90;
scene.add(rain);

// ---- Poseidon: a drawing laid on a 3D shape, shown exactly as drawn (no lights)
// How far the urn tips over the scene's move, in radians (+ is anticlockwise as seen; its mouth is at the right,
// so to pour it turns clockwise), and how far the raised arm comes down with it.
// (measured: tipped further than this, the urn's lip comes down into the gutter)
const POUR = { urn: -0.24, arm: 0 };
const REACH_DOWN = -0.3; // the open hand is held lower than it was drawn, to give the water a fall
// the scene's move along its scroll (0..1): the urn tips over the first part, then the water runs the whole way
const TIPPED_BY = 0.36, WATER_FROM = 0.34, WATER_BY = 0.94;
const gutter = makeGutter({ aim, wide: FRAME_W, high: FRAME_H, distance });
scene.add(gutter.rig);
window.__water = gutter.water; // (for checks)
let life = null, riders = null;
const palmNow = new THREE.Vector3();
new GLTFLoader().loadAsync("/models/poseidon.glb").then((gltf) => {
  const model = gltf.scene;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    o.material.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
    o.material = new THREE.MeshBasicMaterial({ map: o.material.map, toneMapped: false });
  });
  scene.add(model);
  life = Object.fromEntries(["upper", "chest", "head", "arm", "urn", "reach", "cloak", "skirt"].map((n) => [n, drive(model, n)]));
  // a point that rides on his open palm (measured on the model as it stands at rest): the gutter rests there
  model.updateWorldMatrix(true, true);
  const rider = (bone, x, y, z) => {
    const point = new THREE.Object3D(), carries = model.getObjectByName(bone);
    carries.add(point);
    point.position.copy(carries.worldToLocal(new THREE.Vector3(x, y, z)));
    return point;
  };
  riders = { palm: rider("reach", 0.5, 0.372, 0.06) };
  // the water was drawn for the scene as it stands with the urn tipped and nothing else moving: tell it where
  // his palm is then
  life.reach.set(0, 0, 0, REACH_DOWN);
  model.updateMatrixWorld(true);
  gutter.settle(riders.palm.getWorldPosition(new THREE.Vector3()));
  window.__poseidon = model;
  shown();
});

// one frame: t is the clock in seconds, eased the mouse (-1..1) smoothed, pour how far the urn has tipped (0..1)
function update({ t, eased, W, H, pour = 0 }) {
  pour = check.pour ?? pour;
  const tip = THREE.MathUtils.smoothstep(pour, 0, TIPPED_BY);
  rainMaterial.uniforms.time.value = t;
  rain.visible = check.rain !== false; // (a check can take the rain off, to see what is behind it)
  if (life) {
    // the storm's last gusts: the cloth follows them, and he stands against them
    const gust = 0.6 + 0.25 * wave(t, 5.3) + 0.15 * wave(t, 1.7, 1);
    if (life.chest.bone) life.chest.bone.scale.setScalar(1 + 0.022 * (wave(t, 5.0) * 0.5 + 0.5) * check.life);
    life.upper.set(0.008 * wave(t, 6.4), 0.01 * wave(t, 5.1, 1), 0.012 * wave(t, 7.7));
    life.head.set(0.02 * wave(t, 5.6, 0.4) - 0.05 * tip, 0.015 * wave(t, 6.9), 0.03 * wave(t, 8.3) + 0.06 * tip); // he watches the water
    life.cloak.set(0.09 * gust * wave(t, 2.1) + 0.04 * wave(t, 0.9, 1), 0.05 * wave(t, 2.7, 2), 0.07 * gust * wave(t, 1.5, 0.7));
    life.skirt.set(0.05 * gust * wave(t, 2.5, 1), 0.03 * wave(t, 3.1), 0.04 * gust * wave(t, 1.9, 2));
    // the move: the urn turns over in his hand, and the arm that holds it comes down a little with it
    life.arm.set(0.012 * wave(t, 4.3), 0.008 * wave(t, 5.9, 2), 0, POUR.arm * tip);
    life.urn.set(0.014 * wave(t, 3.1, 1) * (1 - tip), 0, 0, POUR.urn * tip);
    life.reach.set(0.004 * wave(t, 6.1, 1), 0, 0, REACH_DOWN); // almost still: the gutter rests on this hand
    window.__poseidon.updateMatrixWorld(true); // his bones as they stand this frame
    gutter.update({ t, flow: THREE.MathUtils.clamp((pour - WATER_FROM) / (WATER_BY - WATER_FROM), 0, 1), palm: riders.palm.getWorldPosition(palmNow) });
  }
  camera.position.copy(cameraHome).addScaledVector(right, eased.x * MOUSE.camera).addScaledVector(up, -eased.y * MOUSE.cameraUp);
  camera.lookAt(aim);
  sky.slide(-eased.x * Math.min(MOUSE.sky / W, 0.027), -eased.y * Math.min((MOUSE.sky * 0.6) / H, 0.027));
  typeLayer.style.transform = `translate3d(${eased.x * MOUSE.type}px, ${eased.y * MOUSE.type * 0.6}px, 0)`;
}

export const leaks = { name: "leaks", scene, camera, typeLayer, ready, resize() {}, update };
