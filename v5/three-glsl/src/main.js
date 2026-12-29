import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { WaterSystem } from "./water/WaterSystem.js";
import "./style.css";

const viewport = document.querySelector("#viewport");
const loading = document.querySelector("#loading");
const strengthInput = document.querySelector("#wave-strength");
const strengthValue = document.querySelector("#strength-value");

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  powerPreference: "high-performance",
  alpha: false
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color("#91aeb2");
scene.fog = new THREE.FogExp2("#91aeb2", 0.0018);

const camera = new THREE.PerspectiveCamera(48, window.innerWidth / window.innerHeight, 0.1, 900);
camera.position.set(92, 66, 112);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, -0.8, -14);
controls.enableDamping = true;
controls.dampingFactor = 0.055;
controls.minDistance = 16;
controls.maxDistance = 260;
controls.maxPolarAngle = Math.PI * 0.49;

scene.add(new THREE.HemisphereLight("#d9eee9", "#263b39", 1.5));
const sun = new THREE.DirectionalLight("#ffe0b7", 3.1);
sun.position.set(-85, 115, 65);
scene.add(sun);

const distantIsland = new THREE.Group();
const islandMaterial = new THREE.MeshStandardMaterial({
  color: "#59675a",
  roughness: 0.94,
  flatShading: true
});
const islandBase = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 3), islandMaterial);
islandBase.scale.set(38, 7.5, 23);
islandBase.position.set(0, -3.7, -76);
distantIsland.add(islandBase);

const greenMaterial = new THREE.MeshStandardMaterial({
  color: "#344f40",
  roughness: 1,
  flatShading: true
});
for (let i = 0; i < 34; i += 1) {
  const angle = (i / 34) * Math.PI * 2;
  const radius = 12 + (i % 7) * 2.7;
  const crown = new THREE.Mesh(
    new THREE.IcosahedronGeometry(1, 1),
    greenMaterial
  );
  crown.scale.set(2.2 + (i % 3), 3.4 + (i % 4), 2.1 + (i % 2));
  crown.position.set(
    Math.cos(angle) * radius,
    1.4 + (i % 4) * 0.55,
    -76 + Math.sin(angle) * radius * 0.55
  );
  distantIsland.add(crown);
}
scene.add(distantIsland);

const water = new WaterSystem(THREE, renderer, scene, {
  size: 320,
  resolution: 256,
  level: -1.35,
  displacement: 1.65
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
function createWave(event) {
  const rect = renderer.domElement.getBoundingClientRect();
  pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  const hit = raycaster.intersectObject(water.mesh, false)[0];
  if (hit?.uv) water.addImpulseUv(hit.uv.x, hit.uv.y);
}
renderer.domElement.addEventListener("pointerdown", createWave);

strengthInput.addEventListener("input", () => {
  const value = Number(strengthInput.value);
  water.setImpulseStrength(value);
  strengthValue.value = value.toFixed(2);
});

const clock = new THREE.Clock();
let animationFrame = 0;
function animate() {
  animationFrame = requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 1 / 30);
  controls.update();
  water.update(delta, camera);
  renderer.render(scene, camera);
}
animate();

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(width, height);
}
window.addEventListener("resize", resize);

loading.classList.add("hidden");
window.addEventListener("beforeunload", () => {
  cancelAnimationFrame(animationFrame);
  window.removeEventListener("resize", resize);
  renderer.domElement.removeEventListener("pointerdown", createWave);
  water.dispose();
  controls.dispose();
  renderer.dispose();
});

window.__emberCoveV5Water = {
  water,
  renderer,
  scene,
  camera,
  version: "V5-water-prototype-0.1.0"
};
