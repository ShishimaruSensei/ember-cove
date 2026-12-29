# Ember Cove V5 — Three.js + GLSL Water Systems

This is the first isolated V5 rendering implementation. It is a procedural water test scene and a reusable system module, not a replacement for V4 and not a deployment.

## What is implemented

- Three.js r188 with Vite as the development/build tool.
- A 256 × 256 GPU height/velocity field stored in two ping-pong half-float render targets.
- GLSL wave propagation using a four-neighbour Laplacian, velocity damping and localized impulses.
- A displaced water surface with finite-difference normals.
- Fresnel response, directional highlights, procedural micro-variation and turbulence-driven foam.
- Pointer/touch interaction: click or tap the water to create a wave.
- A procedural island silhouette for visual context; no downloaded models, textures or materials.

## Project structure

- `src/main.js` — renderer, test environment, camera, input and animation loop.
- `src/water/WaterSystem.js` — reusable simulation and water mesh owner.
- `src/shaders/simulation.*.glsl` — GPU wave-field update.
- `src/shaders/water.*.glsl` — water displacement and shading.
- `src/style.css` — minimal test-scene controls.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the local Vite URL printed by the dev server. For a production bundle:

```bash
npm run build
npm run preview
```

## Integration contract

Create the system with the existing Three.js namespace, renderer and scene:

```js
const water = new WaterSystem(THREE, renderer, scene, {
  size: 320,
  resolution: 256,
  level: -1.35
});
```

Call `water.update(deltaSeconds, camera)` once per frame. To create a wave from a world-space point, call `water.addImpulseWorld(x, z, strength)`; for a raycast hit, pass its UV to `water.addImpulseUv(u, v, strength)`. Call `water.dispose()` when the owning scene is destroyed.

The module intentionally receives Three.js as a dependency rather than creating a second renderer. This keeps ownership with the Ember Cove host scene and makes the water system replaceable.

## Required next water layers

The GPU wave field is a foundation, not the completed ocean. The V5 water roadmap requires bathymetry/depth maps, wavelength-aware depth absorption, shoreline run-up and foam, moving underwater caustics, underwater fog/particles/bubbles, rain and storm response, waterfall turbulence, spray and physical interaction with bridge supports, rocks, wreckage and characters. See the [world rendering bible](../docs/world-construction-rendering-bible.md#4-water--full-environmental-system) for the full acceptance criteria.

## Current limitations / next validation

- This is a first water-field prototype, not final ocean rendering.
- The simulation uses a fixed 256² field and one update per rendered frame; performance and stability must be profiled on the target laptop and mobile browsers.
- Shoreline intersection, depth-aware absorption, underwater caustics, spray particles, rain coupling and wave interaction with bridge/collision geometry are not implemented yet.
- The test scene uses a simple procedural island silhouette; V5 world terrain and existing authored landmarks remain separate.
- Run the Vite build and perform visual/browser testing before integrating this module into the full V5 expedition scene.

## Project boundaries

- All files are under `v5/three-glsl/` on branch `ember-cove-v5`.
- V4 and the deployed preview remain untouched.
- Nothing in this prototype is deployed.
