import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { WaterSystem } from "./water/WaterSystem.js";
import { CellWorld } from "./world/CellWorld.js";
import { WORLD_MAP } from "./world/WorldMap.js";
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

// Procedural equirectangular sky/ground environment supplies broad image-based reflections.
const envCanvas = document.createElement("canvas");
envCanvas.width = 1024; envCanvas.height = 512;
const envCtx = envCanvas.getContext("2d");
const skyGradient = envCtx.createLinearGradient(0, 0, 0, 512);
skyGradient.addColorStop(0, "#466a7a");
skyGradient.addColorStop(.32, "#a7c0bd");
skyGradient.addColorStop(.52, "#e5c7a1");
skyGradient.addColorStop(.58, "#6a7460");
skyGradient.addColorStop(1, "#263a31");
envCtx.fillStyle = skyGradient; envCtx.fillRect(0, 0, 1024, 512);
const sunGlow = envCtx.createRadialGradient(710, 175, 8, 710, 175, 150);
sunGlow.addColorStop(0, "rgba(255,231,190,.95)");
sunGlow.addColorStop(.12, "rgba(255,220,170,.34)");
sunGlow.addColorStop(1, "rgba(255,220,170,0)");
envCtx.fillStyle = sunGlow; envCtx.fillRect(540, 10, 340, 330);
const environmentMap = new THREE.CanvasTexture(envCanvas);
environmentMap.mapping = THREE.EquirectangularReflectionMapping;
environmentMap.colorSpace = THREE.SRGBColorSpace;
scene.environment = environmentMap;
scene.environmentIntensity = .42;

// Low-frequency spherical-harmonic irradiance probe: a stable, inexpensive GI baseline.
const irradiance = new THREE.SphericalHarmonics3();
irradiance.coefficients[0].set(.36, .43, .39);
irradiance.coefficients[1].set(.035, .045, .04);
irradiance.coefficients[2].set(.025, .032, .028);
irradiance.coefficients[3].set(-.018, -.012, -.008);
irradiance.coefficients[4].set(.012, .016, .014);
irradiance.coefficients[5].set(.008, .01, .009);
irradiance.coefficients[6].set(-.009, -.007, -.005);
irradiance.coefficients[7].set(.006, .008, .007);
irradiance.coefficients[8].set(.004, .005, .004);
const giProbe = new THREE.LightProbe(irradiance, .72);
scene.add(giProbe);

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
  if (hit?.uv) {
    const point = hit.point;
    const radius = Math.hypot(point.x, point.z);
    const islet = WORLD_MAP.landmarks.lighthouseIslet;
    const isletDistance = Math.hypot(point.x - islet.x, point.z - islet.z);
    const bridge = WORLD_MAP.landmarks.lighthouseBridge;
    const halfLength = bridge.length * .5;
    const dx = Math.sin(bridge.yaw) * halfLength, dz = Math.cos(bridge.yaw) * halfLength;
    const a = new THREE.Vector2(bridge.x + dx, bridge.z + dz);
    const b = new THREE.Vector2(bridge.x - dx, bridge.z - dz);
    const p = new THREE.Vector2(point.x, point.z);
    const ab = b.clone().sub(a);
    const t = THREE.MathUtils.clamp(p.clone().sub(a).dot(ab) / ab.lengthSq(), 0, 1);
    const bridgeDistance = p.distanceTo(a.addScaledVector(ab, t));
    if (radius > 78 && isletDistance > 15 && bridgeDistance > 5) water.addImpulseUv(hit.uv.x, hit.uv.y);
  }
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
    const visibleCells = [...world.cells.values()].filter(cell => cell.group.visible).length;
    const cellsNode = document.querySelector("#cell-count");
    const callsNode = document.querySelector("#draw-calls");
    const trianglesNode = document.querySelector("#triangle-count");
    if (cellsNode) cellsNode.textContent = `${visibleCells} / ${world.cells.size}`;
    if (callsNode) callsNode.textContent = String(renderer.info.render.calls);
    if (trianglesNode) trianglesNode.textContent = renderer.info.render.triangles.toLocaleString();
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
  world.dispose();
  environmentMap.dispose();
  controls.dispose();
  renderer.dispose();
});

window.__emberCoveV5 = {
  world, water, renderer, scene, camera, controls,
  version: "V5-island-world-0.2.0",
  getStats: () => ({ fps, cells: world.cells.size, drawCalls: renderer.info.render.calls, triangles: renderer.info.render.triangles })
};
