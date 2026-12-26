// Helios, god of the sun, standing as a giant over Los Angeles (scene IV, solar.js): a drawing laid on a 3D shape,
// like the other gods. In one fist he holds up the sun
// by its ring; in the other he has the plug of an orange cord, and he pushes it into the socket on the roof beside him.
// He watches the panels wake, and then he lets the sun down, and it is evening. He never leaves his place.
// Turns are given the way they look from in front of him (he faces +z):
//   roll  tips a part in the picture's plane (+ is anticlockwise)      nod  tips its top toward the viewer (+)
//   turn  swings its front to the viewer's right (+)
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { renderer, check, wave } from "./stage.js";

const Z = new THREE.Vector3(0, 0, 1), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), D = Math.PI / 180;

// surface: solar.js's own kind of material; AIR: its grading by the hour; key: its curves through marks along the scroll
// grip: where his fist must be when the plug is home; out: the way straight out of the socket; pressed: when, along s
export function makeHelios({ scene, manager, surface, AIR, key, grip, out, pressed }) {
  const group = new THREE.Group(); scene.add(group);
  const sunAt = { value: new THREE.Vector3() }, sunPower = { value: 1 };
  let bones = null;
  const skin = (map) => surface({
    uniforms: { map: { value: map }, sunAt, sunPower }, side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      #include <common>
      #include <skinning_pars_vertex>
      varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main() {
        #include <beginnormal_vertex>
        #include <begin_vertex>
        #include <skinbase_vertex>
        #include <skinnormal_vertex>
        #include <skinning_vertex>
        vUv = uv; vN = normalize(mat3(modelMatrix) * objectNormal); vec4 w = modelMatrix * vec4(transformed, 1.0); vW = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `${AIR}
      uniform sampler2D map; uniform vec3 sunAt; uniform float sunPower; varying vec2 vUv; varying vec3 vN; varying vec3 vW;
      void main() {
        vec3 c = texture2D(map, vUv).rgb, n = normalize(vN), to = sunAt - vW; float near = length(to); to /= near;
        // the drawing has its own light; the sun in his hand only warms what faces it
        float warm = smoothstep(-0.1, 0.9, dot(n, to)) * exp(-near / (0.55 * ${"length(modelScale)"}));
        float far = distance(vW, cameraPosition);
        vec3 shown = atHour(c * mix(1.0, 0.94, smoothstep(0.0, 1.0, dusk)), far * 0.32);
        shown += c * vec3(1.25, 0.62, 0.16) * warm * sunPower;
        gl_FragColor = vec4(shown, 1.0);
        #include <colorspace_fragment>
      }`.replace("length(modelScale)", "tall").replace("uniform sampler2D map;", "uniform sampler2D map; uniform float tall;"),
  });
  const tall = { value: 20 };
  new GLTFLoader(manager).load("/models/helios.glb", ({ scene: model }) => {
    model.traverse((o) => {
      if (!o.isMesh) return;
      o.material.map.anisotropy = renderer.capabilities.getMaxAnisotropy();
      o.material = skin(o.material.map); o.material.uniforms.tall = tall; o.frustumCulled = false;
    });
    group.add(model); group.updateWorldMatrix(true, true);
    bones = Object.fromEntries(["upper", "chest", "head", "swing", "swing_fore", "swing_hand", "lift", "lift_fore", "lift_hand", "cloak", "cloak_tip", "skirt"].map((name) => {
      const bone = model.getObjectByName(name), rest = bone.quaternion.clone();
      const above = bone.parent.getWorldQuaternion(new THREE.Quaternion()), undo = above.clone().invert(), world = new THREE.Quaternion(), step = new THREE.Quaternion();
      return [name, { bone, set(roll = 0, nod = 0, turn = 0) { // degrees
        world.setFromAxisAngle(Z, roll * D).premultiply(step.setFromAxisAngle(X, nod * D)).premultiply(step.setFromAxisAngle(Y, turn * D));
        bone.quaternion.copy(undo).multiply(world).multiply(above).multiply(rest);
      } }];
    }));
  });

  // ---- the sun: a ball of white-gold fire with an engraver's flames licking round it, hung from his fist by a ring
  const ball = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), surface({
    transparent: true, depthWrite: false, uniforms: { sunPower },
    vertexShader: /* glsl */ `varying vec2 vP; varying float vY; void main() { vP = position.xy; vec4 v = viewMatrix * modelMatrix * vec4(0.0, 0.0, 0.0, 1.0); float s = length(modelMatrix[0].xyz); v.xy += position.xy * s; vec4 w = inverse(viewMatrix) * v; vY = w.y; gl_Position = projectionMatrix * v; }`,
    fragmentShader: /* glsl */ `${AIR}
      uniform float sunPower; varying vec2 vP; varying float vY;
      float cloudy(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      const float R = 0.40;                                                     // the ball, in its square
      void main() {
        float r = length(vP), a = atan(vP.y, vP.x), low = smoothstep(0.1, 0.75, dusk);
        // the ball: swirling fire, drawn with a few dark lines
        vec2 q = vP / R; float rr = length(q), dome = sqrt(max(0.0, 1.0 - rr * rr));
        vec2 flow = q * 2.3 + vec2(cloudy(q * 2.1 + time * 0.16), cloudy(q * 2.1 - time * 0.13 + 7.0)) * 2.2; float swirl = cloudy(flow) * 0.65 + cloudy(flow * 2.1 + 3.0) * 0.35;
        vec3 fire = mix(vec3(0.98, 0.36, 0.025), vec3(1.0, 0.70, 0.13), smoothstep(0.18, 0.62, swirl)); fire = mix(fire, vec3(1.0, 0.95, 0.62), smoothstep(0.35, 1.0, dome * 0.72 + (swirl - 0.4) * 0.8));
        float drawnLine = smoothstep(0.10, 0.02, abs(fract(swirl * 5.0) - 0.5)) * smoothstep(0.98, 0.45, dome) * 0.55;   // the engraver's lines, following the fire round
        fire = mix(fire, vec3(0.72, 0.17, 0.01), drawnLine); fire = mix(fire, fire * vec3(1.0, 0.60, 0.40), low);
        // the flames: uneven tongues that rise, lean and curl, each with its ink line
        float rise = 0.75 + 0.5 * sin(a), lean = a + 0.22 * sin(time * 0.7 + a * 2.0) + (r - R) * 2.6 * cos(a);
        vec2 round_ = vec2(cos(lean), sin(lean));                                // read round a circle, so the flames meet themselves with no seam
        float tongues = pow(cloudy(round_ * 4.0 + vec2(20.0, 20.0 - time * 0.55)), 1.7) * 0.75 + pow(cloudy(round_ * 9.0 + vec2(40.0, 40.0 - time * 0.9)), 2.2) * 0.5;
        float lick = 0.035 + 0.33 * tongues * rise;
        float edge = R + lick - r, inkLine = smoothstep(0.014, 0.004, abs(edge)) + 0.7 * smoothstep(0.010, 0.002, abs(edge - 0.05 - 0.4 * lick)) * step(R, r);
        vec3 flame = mix(vec3(0.95, 0.20, 0.008), vec3(1.0, 0.66, 0.12), smoothstep(0.0, 0.11, edge)); flame = mix(flame, flame * vec3(1.0, 0.66, 0.5), low);
        float ball = smoothstep(0.004, -0.004, r - R), tongue = smoothstep(-0.004, 0.004, edge);
        vec3 c = mix(flame, vec3(0.58, 0.13, 0.005), min(1.0, inkLine) * 0.8); c = mix(c, fire, ball); c = mix(c, vec3(0.70, 0.18, 0.01), smoothstep(0.012, 0.003, abs(r - R)) * 0.8);
        float halo = exp(-max(0.0, r - R) * 4.2) * smoothstep(1.0, 0.5, r) * 0.62 * (1.0 - max(tongue, ball));
        float alpha = max(tongue, ball); vec3 glow = vec3(1.0, 0.80, 0.36) * halo * sunPower;
        gl_FragColor = vec4(mix(glow / max(halo, 0.001), c, alpha), max(alpha, halo));
        #include <colorspace_fragment>
      }`,
  }));
  ball.frustumCulled = false; ball.renderOrder = 5; scene.add(ball);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.13, 12, 48), surface({
    vertexShader: /* glsl */ `varying vec3 vN; varying float vY; void main() { vN = normalize(mat3(modelMatrix) * normal); vec4 w = modelMatrix * vec4(position, 1.0); vY = w.y; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `${AIR} varying vec3 vN; varying float vY; void main() { float l = dot(normalize(vN), vec3(0.3, -0.55, 0.78)); gl_FragColor = vec4(atHour(mix(vec3(0.16, 0.06, 0.01), vec3(1.0, 0.66, 0.18), smoothstep(-0.3, 0.8, l)), 20.0), 1.0);\n#include <colorspace_fragment>\n }`,
  }));
  scene.add(ring);

  // ---- where he is and what he does, along s (windows of scrolling)
  // he stands just past the near house's gable end, on the same hill, and does not move from it
  const SIZE = 6.6, STAND = new THREE.Vector3(1.05, 5.72, -0.45); // metres in one of his units (he is 1.71 of them tall); his middle
  //            s   arm with the plug: arm, forearm, hand | upper: roll, nod, turn | head: nod, turn | arm with the sun: arm, forearm, hand
  const pose = key([
    [0.0, -30, -14, 0, 1, -1, 2, 4, -5, 4, 2, 0], [0.5, -50, -30, -8, 1, -1, 2, 4, -8, 6, 4, 0], [1.0, -16, -14, 2, 3, 2, -3, 10, -15, 2, 1, 0],
    [1.35, 11, -12, 6, 4, 3, -5, 13, -18, -1, -1, 0], [1.75, 4, -14, 5, 4, 3, -5, 13, -17, -1, -1, 0], [2.3, -14, -12, 0, 1, 1, -3, 6, -13, 3, 2, 0],
    [3.7, -12, -8, 0, 1, 0, 0, 3, -6, 4, 2, 0], [4.45, -13, -8, 0, 0, 1, 3, 8, 6, -26, -14, 0], [5.35, -10, -6, 0, -1, 1, 1, 5, -6, -68, -34, 0]]);
  // his arm reaches for a point by itself, from the shoulder and the elbow, and the rest of him does not move for it.
  const S = new THREE.Vector3(), E = new THREE.Vector3(), H = new THREE.Vector3(), u = new THREE.Vector3(), v = new THREE.Vector3(), axis = new THREE.Vector3(), spin = new THREE.Quaternion(), frame = new THREE.Quaternion();
  const turnBone = (bone, by) => { bone.parent.getWorldQuaternion(frame); bone.quaternion.premultiply(frame).premultiply(by).premultiply(frame.invert()); bone.updateWorldMatrix(false, true); };
  function reachFor(to) {
    const upper = bones.swing.bone, fore = bones.swing_fore.bone, palm = bones.swing_hand.bone;
    S.setFromMatrixPosition(upper.matrixWorld); E.setFromMatrixPosition(fore.matrixWorld); H.set(0, 0.06, 0).applyMatrix4(palm.matrixWorld);
    const one = S.distanceTo(E), two = E.distanceTo(H), far = Math.min(S.distanceTo(to), (one + two) * 0.998);
    u.copy(S).sub(E); v.copy(H).sub(E); axis.crossVectors(u, v).normalize();
    const bent = Math.acos(THREE.MathUtils.clamp((one * one + two * two - far * far) / (2 * one * two), -1, 1));
    turnBone(fore, spin.setFromAxisAngle(axis, bent - u.angleTo(v)));              // the elbow opens or closes until the arm is long enough
    H.set(0, 0.06, 0).applyMatrix4(palm.matrixWorld);
    turnBone(upper, spin.setFromUnitVectors(u.copy(H).sub(S).normalize(), v.copy(to).sub(S).normalize())); // and the shoulder points it there
  }
  const hand = new THREE.Vector3(), fist = new THREE.Vector3(), foot = new THREE.Vector3(), reach = new THREE.Vector3();
  function update({ t, s }) {
    const p = pose(s), L = check.life, size = SIZE;
    group.position.copy(STAND); group.scale.setScalar(size); group.rotation.y = -0.1; tall.value = size;
    sunPower.value = 1 - 0.75 * THREE.MathUtils.smoothstep(s, 4.7, 5.35);
    if (!bones) return;
    bones.chest.bone.scale.setScalar(1 + 0.02 * (wave(t, 5.1) * 0.5 + 0.5) * L);
    bones.upper.set(p[3] + 0.4 * wave(t, 7.3) * L, p[4] + 0.4 * wave(t, 5.1, 1) * L, p[5] + 0.6 * wave(t, 9.1) * L);
    bones.head.set(0.8 * wave(t, 8.3, 1) * L, p[6] + 0.6 * wave(t, 6.1) * L, p[7] + 1.2 * wave(t, 10.3) * L);
    bones.swing.set(p[0] + 0.7 * wave(t, 4.7) * L, 0, 0); bones.swing_fore.set(p[1] + 0.8 * wave(t, 3.9, 2) * L, 0, 0); bones.swing_hand.set(p[2], 0, 0);
    bones.lift.set(p[8] + 0.7 * wave(t, 5.6, 1) * L, 0, 0); bones.lift_fore.set(p[9] + 0.8 * wave(t, 4.4) * L, 0, 0); bones.lift_hand.set(p[10], 0, 0);
    // the cloak streams in the evening wind, harder while he throws
    const gust = 1 + 1.2 * Math.exp(-Math.pow((s - 1.15) / 0.35, 2));
    bones.cloak.set((2.6 * wave(t, 2.9) + 1.2 * wave(t, 1.7, 1)) * L * gust + 4 * (gust - 1), 0, 4 * wave(t, 3.7, 2) * L * gust);
    bones.cloak_tip.set((4.6 * wave(t, 2.9, 5) + 2.4 * wave(t, 1.7, 2.4)) * L * gust + 5 * (gust - 1), 0, 6 * wave(t, 3.1, 1) * L * gust);
    bones.skirt.set(0.9 * wave(t, 3.3) * L, 0.8 * wave(t, 4.9, 1) * L, 1.4 * wave(t, 4.1, 2) * L);
    group.updateWorldMatrix(true, true);
    // the middles of his two fists: a little way along each hand's bone
    hand.set(0, 0.06, 0).applyMatrix4(bones.swing_hand.bone.matrixWorld); fist.set(0, 0.06, 0).applyMatrix4(bones.lift_hand.bone.matrixWorld);
    // his arm brings the fist to a place straight out from the socket, then pushes it in, and keeps it there a moment
    const { smoothstep } = THREE.MathUtils, goes = smoothstep(s, pressed - 0.82, pressed - 0.24) * (1 - smoothstep(s, pressed + 0.25, pressed + 0.8)), off = 0.8 * (1 - smoothstep(s, pressed - 0.36, pressed - 0.02));
    if (goes > 0) { reachFor(reach.copy(grip).addScaledVector(out, off).sub(hand).multiplyScalar(goes).add(hand)); hand.set(0, 0.06, 0).applyMatrix4(bones.swing_hand.bone.matrixWorld); }
    const r = size * 0.175, close = 0.085 * size; // the ball's own radius, and the ring's
    ring.position.copy(fist).add(reach.set(0, -close * 0.95, 0)); ring.scale.setScalar(close); ring.rotation.set(0, 0.35 + 0.1 * wave(t, 6.7), 0.05 * wave(t, 5.3));
    ball.position.copy(fist).add(reach.set(0.02 * size * wave(t, 5.3), -close * 1.9 - r, 0.10 * size)); ball.scale.setScalar(r / 0.40);
    sunAt.value.copy(ball.position);
    foot.copy(ball.position).add(reach.set(0, -r * 0.98, 0)); // where the cord comes out of it
  }
  return { update, hand, sun: ball.position, outlet: foot, size: tall };
}
