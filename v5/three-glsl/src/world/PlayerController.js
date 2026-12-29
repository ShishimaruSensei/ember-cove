import * as THREE from "three";
import { sampleTerrainHeight } from "./CellWorld.js";
import { WORLD_MAP } from "./WorldMap.js";

const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;

function capsule(T, radius, length, material) {
  const mesh = new T.Mesh(new T.CapsuleGeometry(radius, length, 4, 8), material);
  mesh.castShadow = true; mesh.receiveShadow = true;
  return mesh;
}

export class PlayerController {
  constructor(THREE, scene, camera, domElement) {
    this.T = THREE; this.scene = scene; this.camera = camera; this.dom = domElement;
    this.position = new THREE.Vector3(-22, sampleTerrainHeight(-22, 22), 22);
    this.velocity = new THREE.Vector3();
    this.yaw = -Math.PI / 3; this.pitch = .19;
    this.speed = 0; this.grounded = true; this.walkPhase = 0;
    this.keys = new Set(); this.joystick = { x: 0, y: 0 };
    this.inBunker = false; this.inCave = false; this.returnPosition = new THREE.Vector3(104, 0, -9); this.caveReturnPosition = new THREE.Vector3(13, 0, 54);
    this.interactables = [
      { x: -38, z: -8, radius: 9, label: "Aircraft wreck", message: "The aircraft has been torn open by the surf. A trail of disturbed earth leads away from the broken fuselage." },
      { x: -15, z: 18, radius: 9, label: "Survivor lodge", message: "Someone has been living here. The repairs are recent, but the tools and supplies have been carefully put away." },
      { x: -7, z: 26, radius: 5, label: "Campfire", message: "The embers are still warm. Whoever made this camp cannot be far away." },
      { x: 103, z: -9, radius: 5.2, label: "Lighthouse threshold", message: "Behind the keeper’s iron-bound entry, a stair descends below the rock. The door has been left open.", action: "enter-bunker" },
      { x: 140, z: -10.2, radius: 3.1, label: "Return to lighthouse", message: "Salt air and the beacon are waiting above.", action: "leave-bunker" },
      { x: 140, z: -18, radius: 3.2, label: "Sealed lower bulkhead", message: "A heavy lower hatch is sealed from this side. Old warning marks have been scratched into the plate. Whatever lies below was deliberately shut away." },
      { x: 13, z: 48, radius: 5.2, label: "Ancient cave entrance", message: "The broken sanctuary stones frame a dark passage beneath the jungle. Cold air moves out of the rock, carrying the smell of wet stone.", action: "enter-cave" },
      { x: 150, z: 66.2, radius: 1.7, label: "Return to jungle ruins", message: "You climb back toward the broken sanctuary and the jungle canopy.", action: "leave-cave" },
      { x: 152, z: 59, radius: 3.4, label: "Cavern serpent", message: "A thick serpent lifts its head from the shrine stones. Its tongue tastes the air. It is guarding the tablet, not fleeing from you." },
      { x: 150, z: 54.5, radius: 3.2, label: "Ancient serpent tablet", message: "The tablet depicts a serpent wrapped around a mountain spring. Beneath it, a sequence of carved marks points toward water flowing under the stone." }
    ];
    this.activeInteraction = null; this.messageUntil = 0;
    this.interactionHint = document.querySelector("#interaction-hint");
    this.interactionLabel = document.querySelector("#interaction-label");
    this.interactionMessage = document.querySelector("#interaction-message");
    this.interactionButton = document.querySelector("#interact-button");
    this.obstacles = [
      { x: -15, z: 18, radius: 7.1 },
      { x: -38, z: -8, radius: 6.2 },
      { x: -7, z: 26, radius: 2.0 },
      { x: 97, z: -15, radius: 5.8 },
      { x: 86, z: -10, radius: 3.2 }
    ];
    this.drag = null; this.enabled = true;
    this.buildCharacter();
    this.bindInput();
    this.root.rotation.y = this.yaw;
    this.camera.position.set(this.position.x + 8, this.position.y + 6, this.position.z + 9);
    this.camera.lookAt(this.position.x, this.position.y + 1.3, this.position.z);
  }

  buildCharacter() {
    const T = this.T;
    this.root = new T.Group(); this.root.name = "Player · island explorer";
    this.visual = new T.Group(); this.root.add(this.visual);
    const skin = new T.MeshStandardMaterial({ color: "#a97858", roughness: .84 });
    const shirt = new T.MeshStandardMaterial({ color: "#6a7869", roughness: .96 });
    const trousers = new T.MeshStandardMaterial({ color: "#393f3b", roughness: .98 });
    const leather = new T.MeshStandardMaterial({ color: "#4b3829", roughness: .9 });
    const canvas = new T.MeshStandardMaterial({ color: "#8a785c", roughness: 1 });
    const metal = new T.MeshStandardMaterial({ color: "#5e6258", metalness: .5, roughness: .55 });

    const torso = new T.Mesh(new T.CapsuleGeometry(.34, .62, 6, 12), shirt);
    torso.position.y = 1.22; torso.scale.set(1, 1.02, .72); torso.castShadow = true; this.visual.add(torso);
    const neck = new T.Mesh(new T.CylinderGeometry(.105, .13, .19, 10), skin); neck.position.y = 1.77; this.visual.add(neck);
    const head = new T.Mesh(new T.SphereGeometry(.245, 16, 12), skin); head.position.set(0, 1.99, .015); head.scale.set(.9, 1.12, .94); head.castShadow = true; this.visual.add(head);
    const hair = new T.Mesh(new T.SphereGeometry(.25, 14, 10, 0, Math.PI * 2, 0, Math.PI * .58), new T.MeshStandardMaterial({ color: "#292722", roughness: 1 }));
    hair.position.set(0, 2.08, -.015); hair.scale.set(1, .8, 1); this.visual.add(hair);
    const nose = new T.Mesh(new T.ConeGeometry(.055, .12, 7), skin); nose.rotation.x = Math.PI / 2; nose.position.set(0, 1.98, .235); this.visual.add(nose);
    for (const x of [-.095, .095]) {
      const eye = new T.Mesh(new T.SphereGeometry(.025, 8, 6), new T.MeshStandardMaterial({ color: "#211e19" }));
      eye.position.set(x, 2.015, .216); this.visual.add(eye);
    }

    this.leftArm = new T.Group(); this.leftArm.position.set(-.39, 1.52, 0); this.visual.add(this.leftArm);
    this.rightArm = new T.Group(); this.rightArm.position.set(.39, 1.52, 0); this.visual.add(this.rightArm);
    for (const arm of [this.leftArm, this.rightArm]) {
      const upper = capsule(T, .105, .39, shirt); upper.position.y = -.27; arm.add(upper);
      const fore = capsule(T, .085, .34, skin); fore.position.y = -.64; arm.add(fore);
      const hand = new T.Mesh(new T.SphereGeometry(.09, 10, 8), skin); hand.position.y = -.86; arm.add(hand);
    }

    this.leftLeg = new T.Group(); this.leftLeg.position.set(-.18, .91, 0); this.visual.add(this.leftLeg);
    this.rightLeg = new T.Group(); this.rightLeg.position.set(.18, .91, 0); this.visual.add(this.rightLeg);
    for (const leg of [this.leftLeg, this.rightLeg]) {
      const thigh = capsule(T, .14, .38, trousers); thigh.position.y = -.28; leg.add(thigh);
      const shin = capsule(T, .105, .34, trousers); shin.position.y = -.64; leg.add(shin);
      const boot = new T.Mesh(new T.BoxGeometry(.23, .16, .38), leather); boot.position.set(0, -.86, .075); boot.castShadow = true; leg.add(boot);
      const sole = new T.Mesh(new T.BoxGeometry(.235, .045, .39), metal); sole.position.set(0, -.94, .08); leg.add(sole);
    }

    const pack = new T.Mesh(new T.BoxGeometry(.48, .58, .22), canvas); pack.position.set(0, 1.28, -.28); pack.castShadow = true; this.visual.add(pack);
    for (const x of [-.2, .2]) {
      const strap = new T.Mesh(new T.BoxGeometry(.07, .54, .07), leather); strap.position.set(x, 1.34, -.08); this.visual.add(strap);
    }
    const bedroll = new T.Mesh(new T.CylinderGeometry(.105, .105, .52, 10), leather); bedroll.rotation.z = Math.PI / 2; bedroll.position.set(0, 1.62, -.35); this.visual.add(bedroll);
    const belt = new T.Mesh(new T.TorusGeometry(.29, .035, 6, 16), leather); belt.rotation.x = Math.PI / 2; belt.position.y = 1.02; belt.scale.set(1, .78, 1); this.visual.add(belt);
    const buckle = new T.Mesh(new T.BoxGeometry(.11, .1, .035), metal); buckle.position.set(0, 1.02, .25); this.visual.add(buckle);

    this.root.position.copy(this.position); this.scene.add(this.root);
  }

  bindInput() {
    this.onKeyDown = event => {
      const key = event.key.toLowerCase();
      if (["w","a","s","d","arrowup","arrowdown","arrowleft","arrowright"," "].includes(key)) event.preventDefault();
      this.keys.add(key);
      if (key === "e") this.interact();
    };
    this.onKeyUp = event => this.keys.delete(event.key.toLowerCase());
    this.onBlur = () => this.keys.clear();
    this.onPointerDown = event => {
      if (event.target.closest(".touch-pad, .hud, button, input")) return;
      this.drag = { id: event.pointerId, x: event.clientX, y: event.clientY };
      this.dom.setPointerCapture?.(event.pointerId);
    };
    this.onPointerMove = event => {
      if (!this.drag || event.pointerId !== this.drag.id) return;
      const dx = event.clientX - this.drag.x, dy = event.clientY - this.drag.y;
      this.drag.x = event.clientX; this.drag.y = event.clientY;
      this.yaw -= dx * .006; this.pitch = clamp(this.pitch + dy * .003, -.12, .55);
    };
    this.onPointerUp = () => { this.drag = null; };
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    window.addEventListener("blur", this.onBlur);
    this.dom.addEventListener("pointerdown", this.onPointerDown);
    this.dom.addEventListener("pointermove", this.onPointerMove);
    this.dom.addEventListener("pointerup", this.onPointerUp);
    this.dom.addEventListener("pointercancel", this.onPointerUp);

    this.onInteractClick = () => this.interact();
    this.interactionButton?.addEventListener("click", this.onInteractClick);
    this.pad = document.querySelector("#move-pad");
    this.knob = document.querySelector("#move-knob");
    if (this.pad && this.knob) {
      this.onPadDown = event => {
        event.preventDefault(); this.pad.setPointerCapture(event.pointerId); this.updatePad(event);
      };
      this.onPadMove = event => { if (this.pad.hasPointerCapture(event.pointerId)) this.updatePad(event); };
      this.onPadUp = event => { if (this.pad.hasPointerCapture(event.pointerId)) this.pad.releasePointerCapture(event.pointerId); this.joystick.x = this.joystick.y = 0; this.knob.style.transform = "translate(0,0)"; };
      this.pad.addEventListener("pointerdown", this.onPadDown);
      this.pad.addEventListener("pointermove", this.onPadMove);
      this.pad.addEventListener("pointerup", this.onPadUp);
      this.pad.addEventListener("pointercancel", this.onPadUp);
    }
  }

  updatePad(event) {
    const rect = this.pad.getBoundingClientRect();
    const dx = event.clientX - (rect.left + rect.width / 2), dy = event.clientY - (rect.top + rect.height / 2);
    const max = rect.width * .31, length = Math.hypot(dx, dy), scale = length > max ? max / length : 1;
    const x = dx * scale, y = dy * scale;
    this.joystick.x = x / max; this.joystick.y = y / max;
    this.knob.style.transform = `translate(${x}px,${y}px)`;
  }

  bridgeDistance(x, z) {
    const bridge = WORLD_MAP.landmarks.lighthouseBridge;
    const half = bridge.length * .5;
    const dx = Math.sin(bridge.yaw) * half, dz = Math.cos(bridge.yaw) * half;
    const ax = bridge.x + dx, az = bridge.z + dz, bx = bridge.x - dx, bz = bridge.z - dz;
    const vx = bx - ax, vz = bz - az;
    const t = clamp(((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz), 0, 1);
    return Math.hypot(x - (ax + vx * t), z - (az + vz * t));
  }

  isletRampProgress(x, z) {
    const bridge = WORLD_MAP.landmarks.lighthouseBridge;
    const entryX = bridge.x + Math.sin(bridge.yaw) * bridge.length * .5;
    const entryZ = bridge.z + Math.cos(bridge.yaw) * bridge.length * .5;
    return (x - entryX) * Math.sin(bridge.yaw) + (z - entryZ) * Math.cos(bridge.yaw);
  }

  groundAt(x, z) {
    if (this.inCave && x > 139 && x < 161 && z > 50 && z < 70) return 0;
    if (this.inBunker && x > 132.5 && x < 147.5 && z > -20.5 && z < -9.5) return 0;
    const islet = WORLD_MAP.landmarks.lighthouseIslet;
    const ix = (x - islet.x) / 13, iz = (z - islet.z) / 11;
    const isletMetric = ix * ix + iz * iz;
    const onIslet = isletMetric < 1;
    const progress = this.isletRampProgress(x, z);
    const bridge = WORLD_MAP.landmarks.lighthouseBridge;
    const entryX = bridge.x + Math.sin(bridge.yaw) * bridge.length * .5;
    const entryZ = bridge.z + Math.cos(bridge.yaw) * bridge.length * .5;
    const lateral = Math.abs((x - entryX) * Math.cos(bridge.yaw) - (z - entryZ) * Math.sin(bridge.yaw));
    if (onIslet && progress > -.8 && progress < 7 && lateral < 3.3) {
      const step = clamp(Math.ceil(Math.max(0, progress) / .9), 0, 7);
      return .02 + step * .42;
    }
    if (this.bridgeDistance(x, z) < 3.2) return .02;
    if (onIslet) return -1.25 + 4.2 * Math.sqrt(Math.max(0, 1 - isletMetric));
    return sampleTerrainHeight(x, z);
  }

  canOccupy(x, z) {
    if (this.inCave) {
      const localX = x - 150, localZ = z - 60;
      if (localX < -8.7 || localX > 8.7 || localZ < -6.6 || localZ > 6.8) return false;
      if (Math.hypot(localX - 1.8, localZ + .6) < 1.7) return false;
      if (Math.hypot(localX, localZ + 4.2) < 2.4) return false;
      return true;
    }
    if (this.inBunker) {
      const localX = x - 140, localZ = z + 15;
      if (localX < -7.05 || localX > 7.05 || localZ < -5.15 || localZ > 5.15) return false;
      if (localZ > 5.0 && Math.abs(localX) > 3.05) return false;
      const interiorProps = [
        [-1.3, -1.8, 1.55], [-4.7, 1.9, 1.15],
        [-6.45, -1.2, .78], [6.45, -1.2, .78],
        [1.7, -3.7, .92]
      ];
      if (interiorProps.some(([px, pz, radius]) => Math.hypot(localX - px, localZ - pz) < radius)) return false;
      return true;
    }
    const radius = Math.hypot(x, z);
    const islet = WORLD_MAP.landmarks.lighthouseIslet;
    const ix = (x - islet.x) / 13, iz = (z - islet.z) / 11;
    const onIslet = ix * ix + iz * iz < 1;
    const onBridge = this.bridgeDistance(x, z) < 3.2;
    if (!((radius < 77 && !onIslet) || onBridge || onIslet)) return false;
    for (const obstacle of this.obstacles) {
      if (Math.hypot(x - obstacle.x, z - obstacle.z) < obstacle.radius) return false;
    }
    return true;
  }
  interact() {
    if (!this.activeInteraction || !this.interactionMessage) return;
    const action = this.activeInteraction.action;
    const message = this.activeInteraction.message;
    if (action === "enter-cave") {
      this.caveReturnPosition.set(13, this.groundAt(13, 54), 54);
      this.inCave = true;
      this.position.set(150, 0, 64.2);
      this.root.position.copy(this.position);
      this.yaw = 0;
    } else if (action === "leave-cave") {
      this.inCave = false;
      this.position.copy(this.caveReturnPosition);
      this.root.position.copy(this.position);
      this.yaw = Math.PI;
    } else if (action === "enter-bunker") {
      this.returnPosition.set(104, this.groundAt(104, -9), -9);
      this.inBunker = true;
      this.position.set(140, 0, -15);
      this.root.position.copy(this.position);
      this.yaw = Math.PI;
    } else if (action === "leave-bunker") {
      this.inBunker = false;
      this.position.copy(this.returnPosition);
      this.root.position.copy(this.position);
      this.yaw = 0.86;
    }
    this.interactionMessage.textContent = message;
    this.messageUntil = performance.now() + 5200;
    this.interactionHint?.classList.add("message-visible");
  }

  updateInteraction() {
    let nearest = null, nearestDistance = Infinity;
    for (const item of this.interactables) {
      const distance = Math.hypot(this.position.x - item.x, this.position.z - item.z);
      if (distance < item.radius && distance < nearestDistance) {
        nearest = item;
        nearestDistance = distance;
      }
    }
    this.activeInteraction = nearest;
    if (this.interactionHint) {
      this.interactionHint.classList.toggle("available", !!nearest);
      this.interactionHint.classList.toggle("message-visible", performance.now() < this.messageUntil);
    }
    if (this.interactionLabel) {
      this.interactionLabel.textContent = nearest ? `NEARBY · ${nearest.label.toUpperCase()}` : " ";
    }
    if (this.interactionButton) this.interactionButton.disabled = !nearest;
  }

  update(delta) {
    const T = this.T;
    const forwardInput = (this.keys.has("w") || this.keys.has("arrowup") ? 1 : 0) - (this.keys.has("s") || this.keys.has("arrowdown") ? 1 : 0) - this.joystick.y;
    const sideInput = (this.keys.has("d") || this.keys.has("arrowright") ? 1 : 0) - (this.keys.has("a") || this.keys.has("arrowleft") ? 1 : 0) + this.joystick.x;
    const input = new T.Vector2(sideInput, forwardInput);
    if (input.lengthSq() > 1) input.normalize();
    const forward = new T.Vector3(-Math.sin(this.yaw), 0, -Math.cos(this.yaw));
    const right = new T.Vector3(Math.cos(this.yaw), 0, -Math.sin(this.yaw));
    const desired = forward.multiplyScalar(input.y).add(right.multiplyScalar(input.x));
    const moving = desired.lengthSq() > .001;
    const targetSpeed = moving ? 4.1 : 0;
    this.speed = lerp(this.speed, targetSpeed, 1 - Math.exp(-9 * delta));
    if (moving) {
      desired.normalize();
      const targetYaw = Math.atan2(-desired.x, -desired.z);
      this.root.rotation.y = targetYaw;
      const distance = this.speed * delta;
      const nx = this.position.x + desired.x * distance, nz = this.position.z + desired.z * distance;
      if (this.canOccupy(nx, nz)) {
        const nextGround = this.groundAt(nx, nz);
        if (nextGround - this.position.y < .75 && nextGround - this.position.y > -1.15) {
          this.position.x = nx; this.position.z = nz;
          this.position.y = lerp(this.position.y, nextGround, 1 - Math.exp(-18 * delta));
        }
      }
      this.walkPhase += delta * (this.speed / 4.1) * 8.5;
    }
    this.root.position.copy(this.position);
    this.updateInteraction();
    const swing = moving ? Math.sin(this.walkPhase) * .55 : 0;
    this.leftLeg.rotation.x = swing; this.rightLeg.rotation.x = -swing;
    this.leftArm.rotation.x = -swing * .72 - .08; this.rightArm.rotation.x = swing * .72 - .08;
    this.visual.position.y = moving ? Math.abs(Math.sin(this.walkPhase * 2)) * .035 : Math.sin(performance.now() * .0015) * .012;
    this.visual.rotation.z = moving ? Math.sin(this.walkPhase) * .018 : 0;

    const target = this.position.clone().add(new T.Vector3(0, 1.25, 0));
    const distance = 6.6, horizontal = Math.cos(this.pitch) * distance, vertical = Math.sin(this.pitch) * distance + 2.15;
    const desiredCamera = new T.Vector3(
      this.position.x + Math.sin(this.yaw) * horizontal,
      this.position.y + vertical,
      this.position.z + Math.cos(this.yaw) * horizontal
    );
    this.camera.position.lerp(desiredCamera, 1 - Math.exp(-7 * delta));
    this.camera.lookAt(target);
  }

  dispose() {
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    window.removeEventListener("blur", this.onBlur);
    this.dom.removeEventListener("pointerdown", this.onPointerDown);
    this.dom.removeEventListener("pointermove", this.onPointerMove);
    this.dom.removeEventListener("pointerup", this.onPointerUp);
    this.dom.removeEventListener("pointercancel", this.onPointerUp);
    this.interactionButton?.removeEventListener("click", this.onInteractClick);
    if (this.pad) {
      this.pad.removeEventListener("pointerdown", this.onPadDown);
      this.pad.removeEventListener("pointermove", this.onPadMove);
      this.pad.removeEventListener("pointerup", this.onPadUp);
      this.pad.removeEventListener("pointercancel", this.onPadUp);
    }
    this.scene.remove(this.root);
    this.root.traverse(object => {
      object.geometry?.dispose();
      if (object.material) {
        const list = Array.isArray(object.material) ? object.material : [object.material];
        list.forEach(material => material.dispose());
      }
    });
  }
}
