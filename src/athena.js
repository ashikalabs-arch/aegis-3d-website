// Athena, standing as a giant on the marble base at the end of her temple's hall (scene III, temple.js).
// A drawing laid on a 3D shape, like the other gods. Her small
// life: breath, the sway of the dress, and her eyes' direction: her head follows whoever flies toward her. Her one
// move, with the scroll: as you come up past her she lifts the nail gun to the open rafters.
// Turns are given the way they look from in front of her (she faces +z):
//   roll  tips a part in the picture's plane (+ is anticlockwise)      nod  tips its top toward the viewer (+)
//   turn  swings its front to the viewer's right (+)
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { renderer, check, wave } from "./stage.js";

const Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0);
const SMALL = 1.74; // her height in her own file

// parent: the scene; at: where her feet's middle stands; tall: her height in metres; paint: turns a drawing into
// the scene's own material, so the hall's sun and shadows fall on her; manager: the scene's loading
export function makeAthena({ parent, at, tall, paint, manager }) {
  const size = tall / SMALL, group = new THREE.Group();
  group.scale.setScalar(size);
  group.position.set(at.x - 0.1 * size, at.y + 0.871 * size, at.z);
  parent.add(group);
  let bones = null;
  const held = [], grip = new THREE.Vector3();
  const face = new THREE.Vector3(group.position.x + 0.035 * size, at.y + 1.45 * size, at.z + 0.02 * size);
  new GLTFLoader(manager).load("/models/athena.glb", ({ scene: model }) => {
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.material.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
      o.material = paint(o.material.map);
      o.frustumCulled = false;
      if (/held/i.test(o.name) || /held/i.test(o.parent?.name ?? "")) held.push(o); // the nail gun in her hand
      o.castShadow = o.receiveShadow = true;
    });
    group.add(model);
    group.updateWorldMatrix(true, true);
    bones = Object.fromEntries(["upper", "chest", "head", "arm", "fore", "gun", "skirt"].map((name) => {
      const bone = model.getObjectByName(name), rest = bone.quaternion.clone();
      const above = bone.parent.getWorldQuaternion(new THREE.Quaternion()), undo = above.clone().invert();
      const world = new THREE.Quaternion(), step = new THREE.Quaternion();
      return [name, { bone, set(roll = 0, nod = 0, turn = 0) {
        world.setFromAxisAngle(Z, roll).premultiply(step.setFromAxisAngle(X, nod)).premultiply(step.setFromAxisAngle(Y, turn));
        bone.quaternion.copy(undo).multiply(world).multiply(above).multiply(rest);
      } }];
    }));
  });
  const looking = { turn: 0, nod: 0 }, to = new THREE.Vector3();
  // lift: how far she has raised the nail gun (0..1); eye: where the camera is
  function update({ t, lift, eye, armed = true }) {
    if (!bones) return;
    for (const o of held) o.visible = armed;
    const L = check.life;
    to.copy(eye).sub(face);
    // she was drawn from in front, so her head only turns as far as the drawing holds
    looking.turn = THREE.MathUtils.clamp(Math.atan2(to.x, Math.max(to.z, 0.5)), -0.24, 0.24);
    looking.nod = THREE.MathUtils.clamp(-Math.atan2(to.y, Math.hypot(to.x, to.z)), -0.2, 0.16);
    bones.chest.bone.scale.setScalar(1 + 0.02 * (wave(t, 5.2) * 0.5 + 0.5) * L);
    bones.upper.set(0.006 * wave(t, 7.1) * L, 0.006 * wave(t, 5.2, 1) * L, 0.012 * wave(t, 9.3) * L);
    bones.head.set(0.012 * wave(t, 8.1, 1) * L, looking.nod + 0.01 * wave(t, 6.3) * L, looking.turn + 0.02 * wave(t, 10.7) * L);
    bones.arm.set(0.012 * wave(t, 4.9) * L - 0.42 * lift, 0, 0);
    bones.fore.set(0.015 * wave(t, 3.9, 2) * L + 0.2 * lift, 0, 0);
    bones.gun.set(0.015 * wave(t, 3.3) * L - 0.22 * lift, 0, 0);
    bones.skirt.set(0.016 * wave(t, 3.7) * L, 0.01 * wave(t, 5.9, 1) * L, 0.02 * wave(t, 4.7, 2) * L);
  }
  // where the nail gun in her hand is, roughly, with her arm raised
  return { update, hand: grip.set(group.position.x - 0.36 * size, group.position.y + 0.8 * size, group.position.z + 0.08 * size) };
}
