// Scene I, storm damage: Aeolus, keeper of the winds, with an orange leaf blower.
// Layers: the flat picture of the coast at dawn, then Aeolus (a drawing on a 3D shape) and the wind that pours
// from his blower, all drawn on the page's one surface (stage.js); the chapter's type floats in front.
import * as THREE from "three";
import { renderer, check, wave, pictureSheet, surfaceSize, formingUniforms, FORM_GLSL } from "./stage.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

// ---- the framing: he is seen from straight in front (that is how he was drawn), half-length, right of centre
const LENS = 85, SENSOR_H = (36 * 9) / 16;
const FRAME_H = 1.22; // how much of his world the picture's height shows (he is 1.70 tall: cut at the hips)
const FIGURE_U = 0.74; // where his middle sits across the picture
const HEAD_GAP = 0.07; // gap above his hair, as a share of the picture's height
const HEAD_TOP = 0.838, FIGURE_MID_X = 0.04;
// the middle of the blower's mouth, in his own space. Measured on the model (the mouth runs from its lower
// corner at -0.52, 0.48 to its top at -0.48, 0.54, depth 0.15), then set a touch inside the tube so the wind
// covers the tube's end. The first guess sat on the lower corner, and the wind missed the mouth.
const NOZZLE = new THREE.Vector3(-0.487, 0.505, 0.16); // (kept as a note; the wind now follows the mouth itself)
const MOUSE = { camera: 0.22, cameraUp: 0.1, sky: 40, type: 14 };

const typeLayer = document.getElementById("type-storm");
let shown;
const ready = new Promise((done) => (shown = done)); // settles when Aeolus has loaded

const scene = new THREE.Scene();
const vfov = THREE.MathUtils.radToDeg(2 * Math.atan(SENSOR_H / 2 / LENS));
const camera = new THREE.PerspectiveCamera(vfov, 16 / 9, 0.1, 50);
const FRAME_W = (FRAME_H * 16) / 9;
const aim = new THREE.Vector3(FIGURE_MID_X - (FIGURE_U - 0.5) * FRAME_W, HEAD_TOP + HEAD_GAP * FRAME_H - FRAME_H / 2, 0);
const distance = FRAME_H / 2 / Math.tan(THREE.MathUtils.degToRad(vfov) / 2);
const cameraHome = aim.clone().add(new THREE.Vector3(0, 0, distance));
const viewDir = new THREE.Vector3(0, 0, 1), right = new THREE.Vector3(1, 0, 0), up = new THREE.Vector3(0, 1, 0);

// ---- small life (the same helper as on the cover): turns given the way they look on screen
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
    set(roll = 0, nod = 0, turn = 0) {
      world.setFromAxisAngle(viewDir, roll * check.life);
      world.premultiply(step.setFromAxisAngle(right, nod * check.life));
      world.premultiply(step.setFromAxisAngle(up, turn * check.life));
      bone.quaternion.copy(parentWorldInv).multiply(world).multiply(parentWorld).multiply(restLocal);
    },
  };
}

// ---- the sky: the coast of Los Angeles at dawn, a little larger than the stage so it can slide with the mouse
const sky = pictureSheet("/img/scene1-sky.webp", { left: -0.03, top: -0.03, size: 1.06 });
scene.add(sky.mesh);

// ---- the wind: the gale drawn on the picked picture itself, lifted out onto black and set in motion.
// The picture of the wind is laid on a flat sheet so that its starting point sits on the blower's mouth.
// A shader then (1) makes it see-through where the picture is black, (2) slides the drawing outward from the
// mouth in two overlapping waves, so the ink seems to stream without ever leaving, and (3) lets it sway.
const WIND = {
  mouth: new THREE.Vector2(0.4452, 0.5507), // the middle of the gale's base on the wind picture (across, up; 0..1)
  stream: 0.02, // how far the ink slides outward in each wave
  speed: 0.3, // waves per second
};
const windTex = new THREE.TextureLoader().load("/img/scene1-wind.webp");
windTex.colorSpace = THREE.SRGBColorSpace;
const windMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: true, // drawn behind him: the tube's end covers the join
  uniforms: {
    map: { value: windTex }, time: { value: 0 }, gust: { value: 1 }, surfaceSize, ...formingUniforms,
    mouth: { value: WIND.mouth }, stream: { value: WIND.stream }, speed: { value: WIND.speed },
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }
  `,
  fragmentShader: /* glsl */ `
    uniform sampler2D map; uniform float time; uniform float gust; uniform vec2 mouth; uniform float stream; uniform float speed; uniform vec2 surfaceSize;
    ${FORM_GLSL}
    varying vec2 vUv;
    float brightness(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
    // one reading of the picture, pulled back toward the mouth by 'slide' so the ink appears further out
    vec4 reading(vec2 uv, vec2 outward, float far, float slide) {
      vec2 p = uv - outward * stream * slide * far * gust;
      vec3 c = texture(map, p).rgb;
      float body = smoothstep(0.16, 0.42, brightness(textureLod(map, p, 3.0).rgb)); // the plume's body, blurred
      float a = max(body, smoothstep(0.10, 0.36, brightness(c)));
      // at the plume's rim the picture turns black: keep the rim pale instead of a dark halo
      c = mix(vec3(0.93, 0.90, 0.87), c, smoothstep(0.0, 0.9, body) * 0.85 + 0.15 * step(0.3, brightness(c)));
      return vec4(c, a);
    }
    void main() {
      vec2 shape = vec2(16.0 / 9.0, 1.0);                              // the sheet is wider than it is tall
      vec2 fromMouth = (vUv - mouth) * shape;
      float far = length(fromMouth);                                   // distance from the mouth
      // Near the mouth the wind runs straight along the tube; out in the open it fans away from the mouth.
      // 'open' is 0 at the mouth and 1 out in the open. Everything that stretches or swells the drawing is
      // scaled by it, so the wind leaves the tube at the tube's own width and never spills past its edges.
      float open = smoothstep(0.10, 0.50, far);
      vec2 flow = normalize(mix(vec2(-0.849, 0.529), fromMouth / max(far, 1e-4), open)); // (-0.849, 0.529): the tube's line
      vec2 side = vec2(-flow.y, flow.x);
      // a slow sway, stronger the further from the mouth
      vec2 push = open * far * (0.022 * vec2(sin(vUv.y * 13.0 + time * 1.1), cos(vUv.x * 11.0 - time * 0.9))
                              + 0.008 * vec2(sin(vUv.y * 41.0 - time * 2.3), cos(vUv.x * 37.0 + time * 2.0)));
      // the blast: waves that race outward and push the drawing along with them (only out in the open)
      push -= flow * open * (0.011 * sin(far * 15.0 - time * 6.0) + 0.006 * sin(far * 34.0 - time * 10.0 + vUv.y * 18.0));
      // at the mouth itself only a light ripple: the stream snakes a little from side to side as it leaves,
      // starting from nothing at the tube's end
      push += side * 0.0035 * smoothstep(0.012, 0.16, far) * sin(far * 26.0 - time * 5.0);
      vec2 uv = vUv + push / shape;
      vec2 outward = flow / shape;
      float reach = smoothstep(0.02, 0.45, far);                       // the ink slides along the flow, least at the mouth
      // and brighter gusts that travel out through the plume, one after another
      float band = 0.5 + 0.5 * sin(far * 7.5 - time * 3.4 + sin(vUv.x * 9.0 + vUv.y * 6.0) * 1.4);
      float a = fract(time * speed), b = fract(time * speed + 0.5);
      vec4 first = reading(uv, outward, reach, a - 0.5);
      vec4 second = reading(uv, outward, reach, b - 0.5);
      vec4 ink = mix(first, second, abs(a - 0.5) * 2.0);               // each wave fades as the other takes over
      // the picture was cut straight where its paper border was: fade those two edges away
      float cut = smoothstep(0.040, 0.105, vUv.x) * (1.0 - smoothstep(0.865, 0.930, vUv.y));
      vec2 q = vec2(gl_FragCoord.x / surfaceSize.x, 1.0 - gl_FragCoord.y / surfaceSize.y);
      gl_FragColor = vec4(formFrom(ink.rgb * (0.98 + 0.14 * band), q, q * vec2(16.0 / 9.0, 1.0) * 1.22 + 9.0), ink.a * cut * (0.80 + 0.2 * gust) * mix(0.84, 1.0, band));
      #include <colorspace_fragment>
    }
  `,
});
// The sheet is one unit wide; every frame it is turned, sized and placed so that the two ends of the gale's
// base (measured on the wind picture) land on the two corners of the blower's mouth (found on the model and
// followed as he moves). The wind is as wide as the tube, as on the picked picture, and never slides off it.
const wind = new THREE.Mesh(new THREE.PlaneGeometry(1, 9 / 16), windMaterial);
const BASE_TOP = new THREE.Vector2(0.4522 - 0.5, (0.5708 - 0.5) * (9 / 16)); // the base's two ends, on the sheet
const BASE_LOW = new THREE.Vector2(0.4381 - 0.5, (0.5305 - 0.5) * (9 / 16));
const WIND_BEHIND = 0.12; // the sheet stands this far behind the mouth, so the tube's end covers the join
const WIND_INTO = 0.2; // and reaches this far into the tube, as a share of the mouth's width
const WIND_FIT = 0.94; // a touch narrower than the mouth, so no strand peeks past the tube's outline
const mouth = new THREE.Vector2(0.47, 0.36), spot = new THREE.Vector3(); // the mouth on the stage (across, down)
let mouthOf = null; // set when the model has loaded: gives the mouth's two corners as he stands now
const cornerTop = new THREE.Vector3(), cornerLow = new THREE.Vector3(), mid = new THREE.Vector3(), baseMid = new THREE.Vector2();
function placeWind() {
  if (!mouthOf) return;
  mouthOf(cornerTop, cornerLow);
  const across = Math.hypot(cornerTop.x - cornerLow.x, cornerTop.y - cornerLow.y);
  const turn = Math.atan2(cornerTop.y - cornerLow.y, cornerTop.x - cornerLow.x) - Math.atan2(BASE_TOP.y - BASE_LOW.y, BASE_TOP.x - BASE_LOW.x);
  mid.addVectors(cornerTop, cornerLow).multiplyScalar(0.5);
  // into the tube: at a right angle to the mouth, toward the engine (down and to the right)
  mid.x += ((cornerTop.y - cornerLow.y) / across) * across * WIND_INTO;
  mid.y -= ((cornerTop.x - cornerLow.x) / across) * across * WIND_INTO;
  // stand it behind the mouth without it appearing to move: slide it along the line of sight
  const far = (camera.position.z - (mid.z - WIND_BEHIND)) / (camera.position.z - mid.z);
  mid.sub(camera.position).multiplyScalar(far).add(camera.position);
  const size = (across / BASE_TOP.distanceTo(BASE_LOW)) * WIND_FIT * far;
  baseMid.addVectors(BASE_TOP, BASE_LOW).multiplyScalar(0.5 * size).rotateAround(new THREE.Vector2(), turn);
  wind.scale.setScalar(size);
  wind.rotation.z = turn;
  wind.position.set(mid.x - baseMid.x, mid.y - baseMid.y, mid.z);
}
wind.frustumCulled = false;
wind.renderOrder = 2;
scene.add(wind);

// ---- his blink. Nothing is added to him: while he blinks, the eye's opening is filled from the top down with
// the skin drawn just under that eye, with a dark lash line on the closing edge. The skin is read from a small
// cut of his own drawing (the eye area), placed by where each point of his face stood when he was drawn, so
// the blink stays on his face however his head moves. (His texture is cut into many scattered pieces, so the
// lid cannot be made by sliding the texture itself.)
const eyesTex = new THREE.TextureLoader().load("/img/aeolus-eyes.png");
eyesTex.colorSpace = THREE.SRGBColorSpace;
const blinkNow = { value: 0 }; // 0 open, 1 shut
const EYES = [new THREE.Vector4(-0.0468, 0.6909, 0.0125, 0.0047), new THREE.Vector4(0.0191, 0.6916, 0.0116, 0.0045)]; // middle (x, y), half width, half height
function blinking(shader) {
  shader.uniforms.eyesMap = { value: eyesTex };
  shader.uniforms.blink = blinkNow;
  shader.uniforms.eyes = { value: EYES };
  shader.uniforms.surfaceSize = surfaceSize;
  Object.assign(shader.uniforms, formingUniforms);
  shader.vertexShader = "varying vec3 vRest;\n" + shader.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\n  vRest = position;");
  shader.fragmentShader = /* glsl */ `
    varying vec3 vRest; uniform sampler2D eyesMap; uniform float blink; uniform vec4 eyes[2]; uniform vec2 surfaceSize;
    // he builds himself out of crumbs of light behind the hole's burning rim, as the sky and the wind do (stage.js)
    ${FORM_GLSL}
    // the drawing's colour at a point of his face (the cut covers 256 x 128 of the drawing's 2048 pixels)
    vec3 drawnAt(vec2 p) {
      vec2 c = vec2(((p.x - 0.038) / 1.8005 + 0.5 - 860.0 / 2048.0) * 8.0, 1.0 - (0.5 - (p.y + 0.01175) / 1.8005 - 159.0 / 2048.0) * 16.0);
      return textureLod(eyesMap, c, 0.0).rgb;
    }
    vec3 lid(vec4 e, vec3 colour) {
      vec2 q = vRest.xy - e.xy;
      float across = q.x / e.z;
      if (abs(across) >= 1.0 || vRest.z < 0.02 || blink <= 0.0) return colour;
      float top = e.w * sqrt(1.0 - across * across);                  // the opening's upper edge here
      float edge = top - blink * 2.0 * top;                           // where the lid has come down to
      float soft = e.w * 0.14;
      float covered = smoothstep(edge - soft, edge + soft, q.y) * (1.0 - smoothstep(top, top + soft, q.y));
      vec3 skin = drawnAt(vec2(vRest.x, e.y - top - e.w * 0.7 - (top - q.y) * 0.45));
      skin *= vec3(0.80, 0.70, 0.64);                                 // a lid sits in the brow's shade
      float lash = 1.0 - smoothstep(e.w * 0.10, e.w * 0.42, abs(q.y - edge - e.w * 0.30)); // the lash line, just inside the lid's edge
      skin = mix(skin, vec3(0.045, 0.028, 0.022), lash * 0.92);
      return mix(colour, skin, covered * smoothstep(0.0, 0.1, blink));
    }
  ` + shader.fragmentShader.replace("#include <map_fragment>", "#include <map_fragment>\n  diffuseColor.rgb = formFrom(lid(eyes[0], lid(eyes[1], diffuseColor.rgb)), vec2(gl_FragCoord.x / surfaceSize.x, 1.0 - gl_FragCoord.y / surfaceSize.y), vRest.xy);");
}
// when he blinks: about every four seconds, never quite evenly; shut in 70 ms, open again in 150 ms
function blinkAt(t) {
  const slot = Math.floor(t / 4.1), seed = Math.sin(slot * 91.7) * 43758.5453;
  const since = t - (slot * 4.1 + (seed - Math.floor(seed)) * 2.6);
  if (since < 0 || since > 0.25) return 0;
  if (since < 0.07) return since / 0.07;
  if (since < 0.1) return 1;
  return 1 - (since - 0.1) / 0.15;
}

// ---- Aeolus: a drawing laid on a 3D shape, shown exactly as drawn (no lights)
let life = null;
new GLTFLoader().loadAsync("/models/aeolus.glb").then((gltf) => {
  const model = gltf.scene;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    o.material.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
    o.material = new THREE.MeshBasicMaterial({ map: o.material.map, toneMapped: false });
    o.material.onBeforeCompile = blinking;
  });
  scene.add(model);
  // find the two corners of the blower's mouth on the model: of everything near the tube's end, the point
  // furthest left is the mouth's lower corner and the highest point is its upper corner
  model.updateWorldMatrix(true, true);
  const skin = model.getObjectByProperty("type", "SkinnedMesh");
  const at = new THREE.Vector3();
  let top = -1, low = -1, topY = -Infinity, lowX = Infinity;
  for (let i = 0, n = skin.geometry.attributes.position.count; i < n; i++) {
    skin.getVertexPosition(i, at).applyMatrix4(skin.matrixWorld);
    if (at.x < -0.6 || at.x > -0.4 || at.y < 0.4 || at.y > 0.62) continue;
    if (at.y > topY) { topY = at.y; top = i; }
    if (at.x < lowX) { lowX = at.x; low = i; }
  }
  mouthOf = (a, b) => {
    skin.getVertexPosition(top, a).applyMatrix4(skin.matrixWorld);
    skin.getVertexPosition(low, b).applyMatrix4(skin.matrixWorld);
  };
  mouthOf(cornerTop, cornerLow);
  window.__mouth = { top: cornerTop.toArray(), low: cornerLow.toArray() };
  life = { upper: drive(model, "upper"), chest: drive(model, "chest"), head: drive(model, "head"), cloak: drive(model, "cloak") };
  window.__aeolus = model;
  shown();
});

// one frame: t is the clock in seconds, delta the time since the last frame, eased the mouse (-1..1) smoothed
function update({ t, eased, W, H }) {
  // the blower surges and eases: the wind, his cloak and his stance all follow the same gust
  const gust = 0.72 + 0.2 * wave(t, 4.6) + 0.08 * wave(t, 1.3, 1);
  blinkNow.value = check.blink ?? blinkAt(t);
  windMaterial.uniforms.time.value = t;
  windMaterial.uniforms.gust.value = 0.75 + 0.35 * gust;
  if (life) {
    if (life.chest.bone) life.chest.bone.scale.setScalar(1 + 0.02 * (wave(t, 5.4) * 0.5 + 0.5) * check.life);
    life.upper.set(-0.012 * gust + 0.008 * wave(t, 6.1), 0.01 * wave(t, 4.9, 1), 0.012 * wave(t, 7.3)); // braced against the kick
    life.head.set(0.015 * wave(t, 5.2, 0.4), 0.012 * wave(t, 6.7), 0.03 * wave(t, 9.1));
    life.cloak.set(0.07 * gust * wave(t, 1.9) + 0.04 * wave(t, 0.83, 1), 0.05 * wave(t, 2.6, 2), 0.06 * gust * wave(t, 1.4, 0.7));
  }
  camera.position.copy(cameraHome).addScaledVector(right, eased.x * MOUSE.camera).addScaledVector(up, -eased.y * MOUSE.cameraUp);
  camera.lookAt(aim);
  if (window.__aeolus) window.__aeolus.updateMatrixWorld(true); // his bones as they stand this frame
  placeWind();
  if (mouthOf) { // the middle of the blower's mouth, on the stage: the sentence's pictures fly out of it (paper.js)
    mouthOf(cornerTop, cornerLow);
    spot.addVectors(cornerTop, cornerLow).multiplyScalar(0.5).project(camera);
    mouth.set((spot.x + 1) / 2, (1 - spot.y) / 2);
  }
  sky.slide(-eased.x * Math.min(MOUSE.sky / W, 0.027), -eased.y * Math.min((MOUSE.sky * 0.6) / H, 0.027));
  typeLayer.style.transform = `translate3d(${eased.x * MOUSE.type}px, ${eased.y * MOUSE.type * 0.6}px, 0)`;
}

export const storm = { name: "storm", scene, camera, typeLayer, ready, resize() {}, update, mouth };
