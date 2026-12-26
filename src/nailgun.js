// Athena's nail gun on its own, building the roof.
// In her hand it is part of her (athena.js, the mesh `held`), hidden once her hand has left the frame. This one is a
// clean solid thing, modelled in Blender.
//   arrives    once you are out in the open air: a small thing far off in the sky at the upper right, growing down one long curve, nose first, that runs
//              straight into its first sweep.
//   at work    it turns nose down and runs from side to side along the edge of whichever layer is being laid: the
//              boards, then the shingles, then the ridge caps. It fires as it goes, with a flash and a kick
//   done       it lies down on the scaffold
// Its place follows the scroll alone; only the kick, the flash and a little hovering run on the clock.
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { wave } from "./stage.js";

const { smoothstep, lerp, clamp } = THREE.MathUtils;
const BIG = 2.3; // its length in metres (a goddess's tool: seen from far off)
// its curve is drawn on the frame, not in the world (the view tips down fast there, and a path in the world left the
// frame): across and up from the middle, 1 being the frame's edge, and how far off
const FROM = { x: 1.12, y: 0.98, far: 42 }, BEND = { x: 0.6, y: 0.38 };

// surface(x): the roof's height over x;  share(z) runs FAR..NEAR;  at: the stretches of the flight it lives by
export function makeNailgun({ scene, paint, outline, manager, surface, FAR, NEAR, at, rest }) {
  const gun = new THREE.Group();
  gun.visible = false;
  scene.add(gun);
  new GLTFLoader(manager).load("/models/nailgun.glb", ({ scene: model }) => model.traverse((o) => {
    if (!o.isMesh) return;
    const body = new THREE.Mesh(o.geometry, paint(o.material.map)), line = new THREE.Mesh(o.geometry, outline);
    body.castShadow = true;
    body.frustumCulled = line.frustumCulled = false;
    gun.add(body, line);
  }));
  // the flash at its nose: a drawn burst, always facing the viewer
  const flash = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { power: { value: 0 }, turn: { value: 0 } },
    vertexShader: `varying vec2 vAt; void main() { vAt = uv * 2.0 - 1.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `varying vec2 vAt; uniform float power; uniform float turn;
      void main() {
        float r = length(vAt), a = atan(vAt.y, vAt.x) + turn;
        float ray = 0.35 + 0.65 * pow(abs(cos(a * 4.0)), 6.0);
        float lit = smoothstep(ray, ray * 0.2, r) * power;
        gl_FragColor = vec4(mix(vec3(1.0, 0.42, 0.08), vec3(1.0, 0.95, 0.75), smoothstep(0.45, 0.05, r)) * lit, lit);
      }`,
  }));
  flash.renderOrder = 60; flash.frustumCulled = false; flash.visible = false;
  scene.add(flash);

  const work = new THREE.Vector3(), seen = new THREE.Vector3(), roll = new THREE.Quaternion();
  const look = new THREE.Euler(0, 0, 0, "YXZ"), Z = new THREE.Vector3(0, 0, 1), LYING = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0.12));
  const nose = new THREE.Vector3();
  let shot = -1, shotAt = -10, turn = 0;
  const along = (share) => lerp(FAR, NEAR, clamp(share, 0, 1));

  // fly: how far along the flight; b: how much of the roof is built; returns true while it moves with the scroll
  return function update({ fly, b, t, camera }) {
    gun.visible = fly > at.comes && gun.children.length > 0;
    flash.visible = false;
    if (!gun.visible) return;
    // ---- at work: which edge, and how far across
    const toShingles = smoothstep(b, 0.33, 0.42), toRidge = smoothstep(b, 0.845, 0.885);
    const z = lerp(lerp(Math.max(along((b - 0.1) / 0.5), -6), along((b - 0.32) / 0.52), toShingles), along((b - 0.87) / 0.12), toRidge);
    const phase = Math.pow(b, 1.3) * Math.PI * 2 * 8, sweep = -Math.sin(phase), x = (sweep * 4.6 - 0.9) * (1 - toRidge); // (a little to the left: the words ride by on the right)
    const since = t - shotAt, kick = since < 0.4 ? Math.exp(-since / 0.07) : 0;
    const hover = 1.6 + 0.55 * (1 - smoothstep(b, 0.02, 0.14)) + 0.3 * toShingles + 1.4 * Math.sin(Math.PI * toShingles) + 0.05 * wave(t, 1.9) + 0.28 * kick;
    work.set(x, surface(x) + hover, z);
    const way = clamp((fly - at.comes) / (at.works - at.comes), 0, 1), came = 1 - Math.pow(1 - way, 1.6); // slowing as it settles
    const done = smoothstep(fly, at.done, at.lies);
    // the curve's end is the working place itself, already moving, so the arrival and the first sweep are one movement
    if (came < 1) {
      seen.copy(work).applyMatrix4(camera.matrixWorldInverse);
      const up = Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2), over = up * camera.aspect, off = -seen.z;
      const a = (1 - came) ** 2, c = 2 * came * (1 - came), d = came * came;
      const x = a * FROM.x + c * BEND.x + (d * seen.x) / (off * over), y = a * FROM.y + c * BEND.y + (d * seen.y) / (off * up);
      const far = 1 / lerp(1 / FROM.far, 1 / off, Math.pow(came, 0.5)); // it grows on the frame at a steady pace
      gun.position.set(x * far * over, y * far * up, -far).applyMatrix4(camera.matrixWorld);
    } else gun.position.copy(work);
    gun.position.lerp(rest, done);
    gun.position.y += 1.6 * Math.sin(Math.PI * done); // at the end it hops over to the scaffold in an arc
    // ---- how it is turned: its drawn side to the camera; nose along the curve as it comes, nose down at work
    look.set(-0.45, Math.atan2(camera.position.x - gun.position.x, camera.position.z - gun.position.z), 0);
    const lean = 0.22 * Math.cos(phase) * (1 - toRidge) * came;
    gun.quaternion.setFromEuler(look).multiply(roll.setFromAxisAngle(Z, Math.PI * 0.98 - 0.75 * (1 - came) + lean + 0.12 * kick)).slerp(LYING, done);
    gun.scale.setScalar(BIG * lerp(1 + 0.45 * smoothstep(b, 0.3, 0.9), 1, done)); // (it grows a little as the camera draws back, so it stays the thing to watch)
    // ---- firing: a shot for every bit of roof the scroll lays
    const n = Math.floor(b * 130);
    if (n !== shot) { if (way > 0.9 && b > 0.01 && b < 0.995 && since > 0.06) { shotAt = t; turn = n * 1.7; } shot = n; }
    if (kick > 0.06 && done < 0.1) {
      nose.set(0, 0.6, 0).applyMatrix4(gun.matrix.compose(gun.position, gun.quaternion, gun.scale));
      flash.position.copy(nose); flash.quaternion.copy(camera.quaternion); flash.scale.setScalar(2.1 * (0.6 + 0.4 * kick));
      flash.material.uniforms.power.value = kick; flash.material.uniforms.turn.value = turn; flash.visible = true;
    }
  };
}
