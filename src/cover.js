// The cover: Zeus over Los Angeles at night. The sky behind and the cloud in front are flat pictures, he and
// the roofer are drawings on 3D shapes between them, all drawn on the page's one surface (stage.js).
// The camera's numbers are the same ones that placed him in Blender's still, render_cover_still.py.
import * as THREE from "three";
import { renderer, check, wave, pulse, surfaceSize, SHEET_VERTEX, SHEET_PLACE, pictureSheet } from "./stage.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { LIGHT, PHONE, viewHigh } from "./view.js";

// ---- the framing (same as the still)
const VIEW_TURN = THREE.MathUtils.degToRad(28); // the camera stands this far round to his front-right
const VIEW_LIFT = 0.02;
const FIGURE_HEIGHT = 1.1; // the statue's height as a share of the picture's height
const FIGURE_X = 0.205; // where his middle sits across the picture
const FIGURE_TOP = 0.012;
const STATUE_HEIGHT = 1.751; // the light model's height, in its own units
const CENTRE = new THREE.Vector3(0.0025, 0.0755, 0); // the middle of the statue
const LENS = 85; // mm
const SENSOR_H = (36 * 9) / 16; // mm, for a 16:9 picture

// ---- how far things slide with the mouse
const MOUSE = { camera: 0.36, cameraUp: 0.17, sky: 46, cloud: 64, type: 16 }; // camera in model units, pictures in px

const typeLayer = document.getElementById("type-cover"); // floats in front: holds still and drifts a hair the other way
let shown;
const ready = new Promise((done) => (shown = done)); // settles when Zeus has loaded

const scene = new THREE.Scene();
// soft reflections for the polish on the marble and for the gold
const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
scene.environmentIntensity = 0.28;

const vfov = THREE.MathUtils.radToDeg(2 * Math.atan(SENSOR_H / 2 / LENS));
const camera = new THREE.PerspectiveCamera(vfov, 16 / 9, 0.1, 50);
const viewDir = new THREE.Vector3(Math.sin(VIEW_TURN), VIEW_LIFT, Math.cos(VIEW_TURN)).normalize();
const right = new THREE.Vector3(Math.cos(VIEW_TURN), 0, -Math.sin(VIEW_TURN));
const up = new THREE.Vector3(0, 1, 0);
const distance = (STATUE_HEIGHT * LENS) / (SENSOR_H * FIGURE_HEIGHT);
const cameraHome = CENTRE.clone().addScaledVector(viewDir, distance);

// ---- light: a soft key from the upper left front, a cool fill, an edge light from behind,
// and navy air all round so the shadows turn blue, as in the still
const R = STATUE_HEIGHT;
function place(light, along, side, lift) {
  light.position.copy(CENTRE).addScaledVector(viewDir, along * R).addScaledVector(right, side * R);
  light.position.y += lift * R;
  light.target.position.copy(CENTRE);
  scene.add(light, light.target);
  return light;
}
const key = place(new THREE.DirectionalLight(0xfff6ea, 3.1), 1.6, -1.5, 1.5);
key.castShadow = true;
key.shadow.mapSize.set(LIGHT ? 1024 : 2048, LIGHT ? 1024 : 2048); // (lighter on a phone: view.js)
key.shadow.camera.left = key.shadow.camera.bottom = -1.3;
key.shadow.camera.right = key.shadow.camera.top = 1.3;
key.shadow.camera.near = 0.5;
key.shadow.camera.far = 9;
key.shadow.bias = -0.0006;
key.shadow.normalBias = 0.012;
key.shadow.radius = 5;
place(new THREE.DirectionalLight(0xbfd4ff, 0.45), 1.8, 1.6, 0.1);
place(new THREE.DirectionalLight(0xd6e4ff, 1.5), -1.6, 1.0, 1.3);
scene.add(new THREE.HemisphereLight(0x93a8e0, 0x0a1230, 0.85));

// ---- dust: a few slow specks of gold in the air around him
const DUST = 170;
const dustPos = new Float32Array(DUST * 3);
const dustSeed = new Float32Array(DUST);
for (let i = 0; i < DUST; i++) {
  dustPos[i * 3] = (Math.random() - 0.35) * 4.2;
  dustPos[i * 3 + 1] = (Math.random() - 0.5) * 2.6;
  dustPos[i * 3 + 2] = (Math.random() - 0.3) * 2.4;
  dustSeed[i] = Math.random() * 100;
}
const dustGeo = new THREE.BufferGeometry();
dustGeo.setAttribute("position", new THREE.BufferAttribute(dustPos, 3));
const dust = new THREE.Points(
  dustGeo,
  new THREE.PointsMaterial({
    color: 0xffe2a8, size: 0.011, sizeAttenuation: true, transparent: true, opacity: 0.55,
    blending: THREE.AdditiveBlending, depthWrite: false,
  }),
);
scene.add(dust);

// ---- small life: bones the page moves by itself, on top of the keyed movement
// A turn is given the way it looks on screen, in radians:
//   roll  tips the part in the picture's plane (+ is anticlockwise)
//   nod   tips its top toward the viewer (+) or away (-)
//   turn  swings its front to the viewer's right (+) or left (-)
// Call drive() while the figure stands in its rest pose.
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
const ROOFER_ACT = 9; // seconds for the roofer's whole act
let zeusLife = null;
let rooferLife = null;

// the glow round the gold bolt: a soft disc of light, drawn by hand so no picture file is needed
function glowTexture() {
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d");
  const grad = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  grad.addColorStop(0, "rgba(255,236,190,1)");
  grad.addColorStop(0.18, "rgba(255,200,110,0.55)");
  grad.addColorStop(0.5, "rgba(255,170,70,0.14)");
  grad.addColorStop(1, "rgba(255,160,60,0)");
  g.fillStyle = grad;
  g.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// ---- the figures are drawings laid on 3D shapes (hand-coloured engravings, like the atlas's own figures).
// A drawing carries its own shading, so the scene's lights must not touch it: it is shown exactly as drawn,
// and only its shape and movement are 3D. The gold bolt is the
// one thing that is still lit like a real object.
const drawings = []; // kept so that a flash of lightning can brighten the figures for an instant
function drawing(map) {
  map.anisotropy = renderer.capabilities.getMaxAnisotropy(); // keeps the fine ink lines crisp at a slant
  const material = new THREE.MeshBasicMaterial({ map, toneMapped: false });
  drawings.push(material);
  return material;
}

// ---- Zeus
const BODY_SPEED = 0.55; // 1 plays the keyed movement in 4 seconds; 0.55 takes a little over 7
const bolt = { glow: null, light: null };
let mixer = null;
const loader = new GLTFLoader();
loader.loadAsync("/models/zeus.glb").then((gltf) => {
  const model = gltf.scene;
  model.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false; // he reaches past the edge of the picture; never drop him
    if (o.isSkinnedMesh) {
      o.material = drawing(o.material.map);
    } else {
      // the bolt: gold, with a glow round it and a warm light that falls on his arm and hair
      o.material = new THREE.MeshStandardMaterial({
        color: 0xffc457, metalness: 1, roughness: 0.24, emissive: 0x8a5208, emissiveIntensity: 1.0,
      });
      o.geometry.computeBoundingBox();
      const middle = o.geometry.boundingBox.getCenter(new THREE.Vector3());
      bolt.glow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: glowTexture(), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, transparent: true,
      }));
      bolt.glow.position.copy(middle);
      bolt.glow.renderOrder = 5;
      bolt.light = new THREE.PointLight(0xffc070, 0.8, 1.0, 2); // short reach: it lit the cloth under his far arm, which his own body should shade
      bolt.light.position.copy(middle);
      o.add(bolt.glow, bolt.light);
    }
  });
  scene.add(model);
  // for the lunge: where he stands at rest, and the point of his reaching hand furthest across the picture
  zeus = { model, home: model.position.clone(), turn: model.quaternion.clone(), size: model.scale.x };
  const skin = model.getObjectByProperty("type", "SkinnedMesh");
  model.updateWorldMatrix(true, true);
  camera.position.copy(cameraHome); camera.lookAt(CENTRE); camera.updateMatrixWorld();
  const at = new THREE.Vector3();
  let tip = 0, furthest = -Infinity;
  for (let i = 0, n = skin.geometry.attributes.position.count; i < n; i++) {
    skin.getVertexPosition(i, at).applyMatrix4(skin.matrixWorld).project(camera);
    if (at.x > furthest) { furthest = at.x; tip = i; }
  }
  fingertipNow = () => {
    skin.getVertexPosition(tip, at).applyMatrix4(skin.matrixWorld).project(camera);
    fingertip.set((at.x + 1) / 2, (1 - at.y) / 2);
  };
  zeusLife = {
    chest: drive(model, "chest"), cloak: drive(model, "cloak"),
    hair: drive(model, "hair"), fingers: drive(model, "fingers_l"),
  };
  mixer = new THREE.AnimationMixer(model);
  // the keyed movement, slowed so it reads as a living statue and not as a loop
  for (const clip of gltf.animations) mixer.clipAction(clip).setEffectiveTimeScale(BODY_SPEED).play();
  window.__zeus = { model, mixer, clips: gltf.animations.map((c) => `${c.name} ${c.duration.toFixed(2)}s`) };
  shown();
});

// ---- the house and the roofer
// The house is a flat picture, but it stands inside the 3D world, further away than Zeus, and the roofer (real 3D)
// stands on its roof. Both then shift together when the view leans, so he never slides off the ridge.
const HOUSE_DISTANCE = 9.2; // from the camera; Zeus is at about 6.7
const ROOFER = { u: 0.79, v: 0.782, height: 0.27, turn: -0.15 }; // his feet on the picture (0..1), his height as a share of it
const forward = CENTRE.clone().sub(cameraHome).normalize();
const camRight = new THREE.Vector3().crossVectors(forward, up).normalize();
const camUp = new THREE.Vector3().crossVectors(camRight, forward).normalize();
const figureMiddleY = FIGURE_TOP + FIGURE_HEIGHT / 2;
function frameAt(d) {
  const h = 2 * d * Math.tan(THREE.MathUtils.degToRad(vfov) / 2);
  return { w: (h * 16) / 9, h };
}
// a point of the picture (u across, v down, both 0..1) as a place in the world, d away from the camera
function pictureToWorld(u, v, d) {
  const f = frameAt(d);
  const acrossFromLens = (0.5 - FIGURE_X) * f.w + (u - 0.5) * f.w;
  const upFromLens = -(0.5 - figureMiddleY) * f.h + (0.5 - v) * f.h;
  return cameraHome.clone().addScaledVector(forward, d).addScaledVector(camRight, acrossFromLens).addScaledVector(camUp, upFromLens);
}
const houseTex = new THREE.TextureLoader().load("/img/house.webp");
houseTex.colorSpace = THREE.SRGBColorSpace;
const houseFrame = frameAt(HOUSE_DISTANCE);
const house = new THREE.Mesh(
  new THREE.PlaneGeometry(houseFrame.w, houseFrame.h),
  new THREE.MeshBasicMaterial({ map: houseTex, transparent: true, depthWrite: false, toneMapped: false }),
);
// The picture ends at the frame's right and bottom edges, and the leaning view used to show that end.
// So the house is enlarged a little around the roofer's feet: he stays on the ridge, the edges move out of sight.
const HOUSE_GROW = 1.12;
const ridge = pictureToWorld(ROOFER.u, ROOFER.v, HOUSE_DISTANCE);
house.scale.setScalar(HOUSE_GROW);
house.position.copy(ridge).add(pictureToWorld(0.5, 0.5, HOUSE_DISTANCE).sub(ridge).multiplyScalar(HOUSE_GROW));
house.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(camRight, camUp, forward.clone().negate()));
house.renderOrder = -1;
// The house and the roofer stand together on `street`. When the view leans further than it used to (0.22 across,
// 0.1 up), the street slides the other way by the extra, so on screen the house shifts no further than before
// and its picture's edge stays out of sight, while Zeus, nearer, gets the whole lean. (Sliding it the same way
// as the camera was tried first and doubled the shift: the camera keeps looking at Zeus, so far things swing
// against it.)
const street = new THREE.Group();
const STREET_FOLLOWS = 9.2 / 6.73 - 1; // how much a thing at the house's distance shifts for each unit the camera moves
scene.add(street);
street.add(house);

loader.loadAsync("/models/roofer.glb").then((gltf) => {
  const roofer = gltf.scene;
  const box = new THREE.Box3().setFromObject(roofer);
  const size = box.getSize(new THREE.Vector3());
  const d = HOUSE_DISTANCE - 0.06; // a hair in front of the house picture
  const scale = (ROOFER.height * HOUSE_GROW * frameAt(d).h) / size.y; // he grows with the house
  roofer.scale.setScalar(scale);
  roofer.rotation.y = VIEW_TURN + ROOFER.turn; // he faces the camera, a little toward Zeus
  const feet = pictureToWorld(ROOFER.u, ROOFER.v, d);
  roofer.position.copy(feet);
  roofer.position.y += (-box.min.y) * scale; // the model's middle is its origin: lift it so the boots meet the ridge
  roofer.traverse((o) => {
    if (!o.isMesh) return;
    o.frustumCulled = false;
    o.material = drawing(o.material.map);
  });
  street.add(roofer);
  rooferLife = {
    spine: drive(roofer, "spine"), head: drive(roofer, "head"),
    arm: drive(roofer, "arm"), forearm: drive(roofer, "forearm"),
  };
  window.__roofer = roofer;
});

// ---- the sky: the night over Los Angeles, alive. A flat picture laid behind everything, drawn a little larger
// and set higher than the frame, so the city's lights rise clear of the cloud and the house. As it is drawn,
// two kinds of spot are repainted:
//   the two lightning bolts: held dim most of the time, and for an instant every few seconds blazing white,
//     lighting the clouds round them;
//   the city: every point of light brightens and dims on its own rhythm.
// The foot of the frame sinks into the dark of the hillside, so the picture's lower edge never shows when the
// mouse pulls the sky upward.
const SKY_BOX = { left: -0.07, top: -0.14, size: 1.14 }; // where the sky picture lies on the stage (shares of its width and height)
const skyTex = new THREE.TextureLoader().load("/img/sky.webp");
skyTex.minFilter = THREE.LinearMipmapLinearFilter; // the smaller copies give the shader a blurred reading of the picture
const livingSky = new THREE.ShaderMaterial({
  depthWrite: false, // depth test stays on: the sheet lies at the very back
  uniforms: {
    map: { value: skyTex }, surfaceSize,
    box: { value: new THREE.Vector3(SKY_BOX.left, SKY_BOX.top, SKY_BOX.size) },
    time: { value: 0 }, flash: { value: new THREE.Vector2(0, 0) },
  },
  vertexShader: SHEET_VERTEX,
  fragmentShader: /* glsl */ `
    uniform sampler2D map; uniform float time; uniform vec2 flash;
    ${SHEET_PLACE}
    float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
    float cloudy(vec2 p) {                                              // soft patches with no edges
      vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
    }
    // one bolt: 'at' is its middle on the picture (across, down), 'reach' how far its light carries
    void bolt(vec2 p, vec2 at, float reach, float on, vec3 c, float lum, inout vec3 col, inout float a) {
      float m = 1.0 - smoothstep(reach * 0.4, reach, length((p - at) * vec2(16.0 / 9.0, 1.0)));
      float asleep = mix(1.0, 0.5, smoothstep(0.42, 0.85, lum));       // between flashes the bolt is a faint vein
      float awake = 1.12 + 0.7 * lum;                                   // in a flash it blazes and lights the cloud
      vec3 lit = c * mix(asleep, awake, on) + on * lum * lum * lum * vec3(0.30, 0.40, 0.55);
      col = mix(col, lit, m);
      a = max(a, m);
    }
    void main() {
      vec2 p = clamp(onPicture(), 0.0, 1.0);                           // the place on the sky picture (across, down)
      vec3 c = texture2D(map, vec2(p.x, 1.0 - p.y)).rgb;               // read as painted (not turned to linear light)
      float lum = dot(c, vec3(0.299, 0.587, 0.114));
      vec3 col = c; float a = 0.0;
      bolt(p, vec2(0.445, 0.215), 0.30, flash.x, c, lum, col, a);
      bolt(p, vec2(0.805, 0.200), 0.27, flash.y, c, lum, col, a);
      // the city: only the points of light themselves (brighter than the haze round them), below the horizon.
      // Soft patches of brightening drift across them in two directions, so each light swells and fades
      // on its own with no pattern to see. (A first version changed whole squares, and the squares showed.)
      float haze = dot(textureLod(map, vec2(p.x, 1.0 - p.y), 4.0).rgb, vec3(0.299, 0.587, 0.114));
      float light = smoothstep(0.835, 0.86, p.y) * smoothstep(0.05, 0.2, lum - haze) * step(c.b * 1.05, c.r);
      float glow = cloudy(p * vec2(250.0, 141.0) + vec2(time * 0.9, -time * 0.55)) * 0.6
                 + cloudy(p * vec2(150.0, 84.0) - vec2(time * 0.45, time * 0.7)) * 0.4;
      glow = smoothstep(0.28, 0.72, glow);
      col = mix(col, c * mix(0.5, 1.8, glow), light);
      // the foot of the frame fades into the hillside's dark
      float down = 1.0 - gl_FragCoord.y / surfaceSize.y;
      col = mix(col, vec3(10.0, 18.0, 22.0) / 255.0, clamp((down - 0.91) / 0.0702, 0.0, 1.0));
      gl_FragColor = sRGBTransferEOTF(vec4(col, 1.0));
      #include <colorspace_fragment>
    }
  `,
});
const skySheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), livingSky);
skySheet.frustumCulled = false;
skySheet.renderOrder = -100;
scene.add(skySheet);
// when a bolt flashes: now and then, never evenly; each flash is two or three quick beats
const beat = (u) => (u < 0 ? 0 : u < 0.03 ? u / 0.03 : Math.exp(-(u - 0.03) / 0.085));
function flashAt(t, every, key) {
  const slot = Math.floor(t / every), r = Math.sin(slot * key) * 43758.5453, chance = r - Math.floor(r);
  const u = t - (slot * every + chance * (every - 1.3));
  return Math.min(1, Math.max(beat(u), 0.6 * beat(u - 0.14), chance > 0.4 ? 0.9 * beat(u - 0.3) : 0));
}

// ---- the cloud in front of him: a whole-frame picture with everything but the cloud see-through
const CLOUD_BOX = { left: -0.03, top: 0.09, size: 1.06 }; // top: how low the cloud sits on him
const cloud = pictureSheet("/img/cloud-front.webp", CLOUD_BOX, { front: true });
scene.add(cloud.mesh);

// ---- size
function resize(W, H) {
  // the lens is shifted, as in Blender, so that he sits at the left while staying undistorted
  camera.setViewOffset(W, H, (0.5 - FIGURE_X) * W, (0.5 - figureMiddleY) * H, W, H);
}

// one frame: t is the clock in seconds, delta the time since the last frame, eased the mouse (-1..1) smoothed
// ---- the lunge: as the page starts to scroll Zeus throws himself forward, toward the middle of the picture, and
// his reaching fingertip is where the two arms of lightning meet. His limbs can turn only a
// few degrees, being a drawing on a model, so it is his whole body that moves: across, a little up, tipped
// forward and a touch larger, as if nearer.
const LUNGE = { across: 0.15, up: 0.035, roll: -0.085, grow: 0.05 }; // model units, radians (+ is anticlockwise), share of his size
let zeus = null, fingertipNow = null;
const fingertip = new THREE.Vector2(0.48, 0.52); // his fingertip on the stage (across, down), kept fresh each frame
const lean = new THREE.Quaternion();

// where the two painted bolts end, on the sky picture (across, down) and, kept fresh each frame, on the stage:
// the change's two arms of lightning start from these
const BOLT_ENDS = [[0.49, 0.36], [0.752, 0.285]];
const tips = [new THREE.Vector2(), new THREE.Vector2()];

// ---- the house: the cover's words stand in a thin house drawn in the painting. Its lines are drawn here, on the sky and behind everything in front of it (Zeus's
// hand passes in front of its wall, the painted house below in front of its floor), because the frame is part of the
// world; the words themselves are page type (#type-cover .house, placed from the same numbers).
// Its place, in shares of the stage (across, down), and the roof's pitch, which is the opening's roof's (enter.js).
// On a phone held upright the window shows only the stage's middle third, so the house is placed in the window instead:
// from 30% to 95% of its width (Zeus's fingertips still reach in at its left wall), taller, its floor clear of Safari's bars.
export const HOUSE = PHONE
  ? (() => { const k = window.innerWidth / Math.max(window.innerWidth, (viewHigh() * 16) / 9); return { left: 0.5 - 0.2 * k, right: 0.5 + 0.45 * k, eave: 0.3, foot: 0.8, pitch: 24 }; })()
  : { left: 0.438, right: 0.689, eave: 0.326, foot: 0.768, pitch: 24 };
{ const box = typeLayer.querySelector(".house"); if (box) Object.assign(box.style, { left: `${HOUSE.left * 100}%`, top: `${HOUSE.eave * 100}%`, width: `${(HOUSE.right - HOUSE.left) * 100}%`, height: `${(HOUSE.foot - HOUSE.eave) * 100}%` }); }
// walls: 0 only the roof (the opening's), 1 the walls down to the floor, 2 the floor drawn too;
// fold: 0 standing, 1 folded flat onto the ruler at the window's edge (`rail`, stage px: x, top, bottom), as the menu leaves
export const houseState = { walls: 0, fold: 0, rail: { x: 0, top: 0, bottom: 1 } };
const housePts = Array.from({ length: 5 }, () => new THREE.Vector2());
const houseMaterial = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, depthTest: true, // drawn on the far plane: anything in the world in front of it hides it
  uniforms: { surfaceSize, stage: { value: new THREE.Vector2(1, 1) }, pts: { value: housePts }, walls: { value: 0 }, alpha: { value: 1 } },
  vertexShader: SHEET_VERTEX,
  fragmentShader: /* glsl */ `
    uniform vec2 surfaceSize; uniform vec2 stage; uniform vec2 pts[5]; uniform float walls; uniform float alpha;
    float seg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-4), 0.0, 1.0); return length(pa - ba * h); }
    void main() {
      vec2 p = vec2(gl_FragCoord.x / surfaceSize.x, 1.0 - gl_FragCoord.y / surfaceSize.y) * stage; // in the stage's px
      float w = clamp(walls, 0.0, 1.0), f = clamp(walls - 1.0, 0.0, 1.0);
      // pts: 0 the left foot, 1 the left eave, 2 the ridge, 3 the right eave, 4 the right foot
      float d = min(seg(p, pts[1], pts[2]), seg(p, pts[2], pts[3]));
      if (w > 0.0) d = min(d, min(seg(p, pts[1], mix(pts[1], pts[0], w)), seg(p, pts[3], mix(pts[3], pts[4], w))));
      vec2 mid = (pts[0] + pts[4]) * 0.5;
      if (f > 0.0) d = min(d, min(seg(p, pts[0], mix(pts[0], mid, f)), seg(p, pts[4], mix(pts[4], mid, f))));
      float px = stage.x / surfaceSize.x; // stage px per drawn pixel
      float a = 1.0 - smoothstep(0.6 - px, 0.6 + px, d); // a line 1.2 px wide
      if (a <= 0.0) discard;
      gl_FragColor = vec4(0.957, 0.925, 0.847, a * alpha * 0.88);
      #include <colorspace_fragment>
    }
  `,
});
const houseSheet = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), houseMaterial);
houseSheet.frustumCulled = false;
houseSheet.renderOrder = -50; // after the sky; the world in front hides it by depth
scene.add(houseSheet);
const easeFold = (u) => u * u * (3 - 2 * u);
function placeHouse(eased, W, H) {
  const { fold, rail } = houseState, k = easeFold(Math.min(1, Math.max(0, fold)));
  const ox = eased.x * MOUSE.type * (1 - k), oy = eased.y * MOUSE.type * 0.6 * (1 - k); // it rides with the words
  const L = HOUSE.left * W + ox, R = HOUSE.right * W + ox, eave = HOUSE.eave * H + oy, foot = HOUSE.foot * H + oy;
  const ridge = eave - ((R - L) / 2) * Math.tan(THREE.MathUtils.degToRad(HOUSE.pitch));
  const house = [[L, foot], [L, eave], [(L + R) / 2, ridge], [R, eave], [R, foot]];
  const flat = [[rail.x, rail.bottom], [rail.x, rail.top + (rail.bottom - rail.top) * 0.04], [rail.x, rail.top], [rail.x, rail.top + (rail.bottom - rail.top) * 0.04], [rail.x, rail.bottom]];
  house.forEach(([x, y], i) => housePts[i].set(x + (flat[i][0] - x) * k, y + (flat[i][1] - y) * k));
  houseMaterial.uniforms.stage.value.set(W, H);
  houseMaterial.uniforms.walls.value = houseState.walls;
  houseMaterial.uniforms.alpha.value = 1 - Math.min(1, Math.max(0, (fold - 0.85) / 0.15)); // the ruler takes over as it lands
  houseSheet.visible = houseMaterial.uniforms.alpha.value > 0;
}

function update({ t, delta, eased, W, H, strike = 0, charge = 0, lunge = 0 }) { // strike: the burst of the change, 0..1; charge: its two arms growing; lunge: how far he has thrown himself forward
  if (mixer) mixer.update(delta);

  // Zeus: breath, cloth, hair and fingers, each on its own slow rhythm so nothing repeats together
  if (zeusLife) {
    const breath = wave(t, 5.2) * 0.5 + 0.5;
    if (zeusLife.chest.bone) zeusLife.chest.bone.scale.setScalar(1 + 0.022 * breath * check.life);
    zeusLife.cloak.set(0.05 * wave(t, 3.7) + 0.02 * wave(t, 2.0, 1), 0.045 * wave(t, 4.9, 2), 0.03 * wave(t, 2.8));
    zeusLife.hair.set(0.035 * wave(t, 2.6, 0.5) + 0.015 * wave(t, 1.5), 0.03 * wave(t, 3.3), 0);
    zeusLife.fingers.set(-0.07 - 0.07 * wave(t, 6.4, 1.2), 0.03 * wave(t, 4.1), 0);
  }
  // the bolt crackles: a steady glow with a quick flare now and then
  if (bolt.glow) {
    const flare = Math.pow(Math.max(0, wave(t, 2.9)), 24) + 0.5 * Math.pow(Math.max(0, wave(t, 4.3, 2)), 30);
    const flicker = 0.9 + 0.1 * wave(t, 0.23) * wave(t, 0.37, 1);
    bolt.light.intensity = 0.8 * flicker + 2.2 * flare;
    bolt.glow.scale.setScalar(0.85 * flicker + 0.55 * flare);
    bolt.glow.material.opacity = 0.55 + 0.45 * flare;
  }
  // the roofer: a small act that repeats every ROOFER_ACT seconds, so the movement is plain to see.
  // He watches Zeus, drops his gaze and tips his head as if bored, leans back with a shrug of the whole upper
  // body, then looks back up. Two limits: his arms are left alone (the hanging hand is carved onto his tool
  // pouch and tears if moved), and his head may not turn far, because he is a drawing made from one side:
  // past about 12 degrees the side of his face that was never drawn comes round as a dark smear.
  if (rooferLife) {
    const s = (t % ROOFER_ACT) / ROOFER_ACT; // 0..1 through the act
    const bored = pulse(s, 0.20, 0.32, 0.56, 0.68); // gaze dropped, head tipped
    const shrug = pulse(s, 0.36, 0.44, 0.50, 0.60); // the lean back
    const sway = wave(t, 5.4);
    const back = THREE.MathUtils.smoothstep(lunge, 0.45, 1); // he rocks back as Zeus comes at him
    rooferLife.spine.set(0.04 * sway + 0.04 * shrug - 0.05 * back, -0.08 * shrug + 0.015 * wave(t, 4.3, 1) - 0.1 * back, 0.05 * bored);
    rooferLife.head.set(-0.2 * bored + 0.03 * wave(t, 3.9, 1), 0.3 * bored - 0.03, 0.2 * bored + 0.04 * wave(t, 6.7));
  }


  camera.position.copy(cameraHome)
    .addScaledVector(right, eased.x * MOUSE.camera)
    .addScaledVector(up, -eased.y * MOUSE.cameraUp);
  camera.lookAt(CENTRE);
  if (zeus) {
    zeus.model.position.copy(zeus.home).addScaledVector(right, LUNGE.across * lunge).addScaledVector(up, LUNGE.up * lunge);
    zeus.model.quaternion.copy(zeus.turn).premultiply(lean.setFromAxisAngle(viewDir, LUNGE.roll * lunge));
    zeus.model.scale.setScalar(zeus.size * (1 + LUNGE.grow * lunge));
    zeus.model.updateMatrixWorld(true);
    camera.updateMatrixWorld();
    fingertipNow();
  }
  street.position.set(0, 0, 0)
    .addScaledVector(right, -eased.x * Math.max(0, MOUSE.camera - 0.22) * STREET_FOLLOWS)
    .addScaledVector(up, eased.y * Math.max(0, MOUSE.cameraUp - 0.1) * STREET_FOLLOWS);
  // the sky slides a little with the mouse, and the figures catch a little of each flash
  const lit = check.flash ?? [flashAt(t, 6.3, 12.9898), flashAt(t + 3.1, 8.9, 78.233)];
  if (charge > 0) { lit[0] = Math.max(lit[0], charge); lit[1] = Math.max(lit[1], charge); } // both stay lit while their arms grow
  const box = livingSky.uniforms.box.value.set(SKY_BOX.left - (eased.x * MOUSE.sky) / W, SKY_BOX.top - (eased.y * MOUSE.sky * 0.6) / H, SKY_BOX.size);
  BOLT_ENDS.forEach(([u, v], i) => tips[i].set(box.x + u * box.z, box.y + v * box.z));
  livingSky.uniforms.flash.value.set(lit[0], lit[1]);
  livingSky.uniforms.time.value = t;
  const caught = 1 + 0.13 * lit[0] + 0.05 * lit[1] + 0.4 * strike;
  for (const m of drawings) m.color.setScalar(caught);
  typeLayer.style.transform = `translate3d(${eased.x * MOUSE.type}px, ${eased.y * MOUSE.type * 0.6}px, 0)`; // against the world's slide
  placeHouse(eased, W, H);
  cloud.slide(-eased.x * Math.min(MOUSE.cloud / W, 0.028), (-eased.y * MOUSE.cloud * 0.5) / H);

  const p = dustGeo.attributes.position;
  for (let i = 0; i < DUST; i++) {
    p.array[i * 3 + 1] += delta * 0.018;
    p.array[i * 3] += Math.sin(t * 0.3 + dustSeed[i]) * delta * 0.01;
    if (p.array[i * 3 + 1] > 1.3) p.array[i * 3 + 1] = -1.3;
  }
  p.needsUpdate = true;
}

export const cover = { name: "cover", scene, camera, typeLayer, ready, resize, update, tips, fingertip, house: houseState };
