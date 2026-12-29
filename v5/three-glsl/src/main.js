import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { WaterSystem } from "./water/WaterSystem.js";
import { CellWorld } from "./world/CellWorld.js";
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
renderer.toneMappingExposure = 1.08;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
viewport.appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color("#9bb7b7");
scene.fog = new THREE.FogExp2("#9bb7b7", 0.00185);

const camera = new THREE.PerspectiveCamera(47, window.innerWidth / window.innerHeight, 0.1, 650);
camera.position.set(102, 83, 124);
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 2, -2);
controls.enableDamping = true;
controls.dampingFactor = 0.045;
controls.minDistance = 28;
controls.maxDistance = 245;
controls.maxPolarAngle = Math.PI * 0.485;

const hemisphere = new THREE.HemisphereLight("#d9eee8", "#354238", 1.45);
scene.add(hemisphere);
const sun = new THREE.DirectionalLight("#ffe0b7", 3.2);
sun.position.set(-95, 145, 75);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.left = -105;
sun.shadow.camera.right = 105;
sun.shadow.camera.top = 105;
sun.shadow.camera.bottom = -105;
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 310;
sun.shadow.bias = -0.00035;
sun.shadow.normalBias = 0.035;
scene.add(sun);
scene.add(sun.target);
scene.add(new THREE.AmbientLight("#78948a", 0.24));

const world = new CellWorld(THREE, scene, renderer);
const water = new WaterSystem(THREE, renderer, scene, {
  size: 320,
  resolution: 256,
  level: -1.35,
  displacement: 1.55,
  waveSpeed: 2.0,
  damping: 0.989
});

const raycaster = new THREE.Raycaster();
const pointer = new THREE.Vector2();
let pointerDown = false;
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
let elapsed = 0;
let lastFpsTime = 0;
let frameCount = 0;
let fps = 0;

function animate() {
  animationFrame = requestAnimationFrame(animate);
  const delta = Math.min(clock.getDelta(), 1 / 30);
  elapsed += delta;
  frameCount += 1;
  controls.update();
  world.update(delta, camera);
  water.update(delta, camera);

  // A restrained late-afternoon cycle: warm sun, cooler sky fill and fog drift.
  const cycle = (Math.sin(elapsed * 0.018 - 0.55) + 1) * 0.5;
  sun.position.set(-95 + cycle * 28, 105 + cycle * 48, 75 - cycle * 32);
  sun.intensity = 2.05 + cycle * 1.25;
  hemisphere.intensity = 1.05 + cycle * 0.45;
  renderer.toneMappingExposure = 0.98 + cycle * 0.12;

  renderer.render(scene, camera);
  if (elapsed - lastFpsTime > 1) {
    fps = Math.round(frameCount / (elapsed - lastFpsTime));
    const stat = document.querySelector("#fps-value");
    if (stat) stat.textContent = `${fps} FPS`;
    lastFpsTime = elapsed;
    frameCount = 0;
  }
}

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
animate();

window.addEventListener("beforeunload", () => {
  cancelAnimationFrame(animationFrame);
  window.removeEventListener("resize", resize);
  renderer.domElement.removeEventListener("pointerdown", createWave);
  water.dispose();
  controls.dispose();
  renderer.dispose();
});

window.__emberCoveV5 = {
  world, water, renderer, scene, camera, controls,
  version: "V5-island-world-0.2.0",
  getStats: () => ({ fps, cells: world.cells.size, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles })
};
