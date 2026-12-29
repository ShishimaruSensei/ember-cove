# Ember Cove V5 — Three.js Island World

A separate V5 environment implementation built with Three.js r188, Vite and GLSL. It is an authored procedural island scene, not a replacement for V4 and not a deployment.

## Implemented in the current scene

- A 180m heightfield island with layered hills, a volcanic ridge, a sloping submerged shelf, exposed coastal rock, a contoured dry-to-wet sand shelf and a separate lighthouse islet.
- A lighthouse with tapered masonry shaft, stone belt courses, buttresses, inset windows, lantern glazing, iron mullions, roof and a beacon light.
- A timber-and-lime-plaster survivor lodge with a raised stone plinth, structural corner posts, recessed windows, shutters, lintels, sill stones, door hardware, pitched roof, rafters and chimney.
- A separate keeper's store and a long timber causeway with individual deck planks, posts and rails connecting the mainland shore to the lighthouse islet.
- A corroded aircraft wreck with a fuselage, nose, tailplane, wing, broken panels, exposed ribs and scattered debris.
- Dense instanced canopy, trunks and understory foliage; exposed rock formations, mangrove roots, shoreline foam and submerged rock.
- A lived-in survivor camp with fire ring, split logs, ember bed, animated flame/light, bedroll, supplies and drying rack.
- Two breathing survivors with idle pose variation, two articulated monitor lizards and a coiled jungle snake with subtle head movement.
- A procedural PBR material set with noisy weathered plaster, stone, roof and sand surfaces; generated bump maps and bevelled hard-surface kit components; no external asset downloads.
- An authored world map with named landmark coordinates and regions, 64m spatial cell grouping, camera-frustum/distance visibility culling, and live visible-cell/draw-call/triangle diagnostics.
- A third-person explorer with a detailed survival outfit, backpack and bedroll; WASD/arrow-key movement, drag camera look, mobile virtual joystick, animated gait, terrain-height following, collision volumes around major structures, and a walkable causeway with a seven-step lighthouse-islet landing.
- Proximity-based inspection interactions at the aircraft wreck, survivor lodge, campfire and lighthouse, with keyboard E and a mobile inspect button.
- A third-person explorer with a detailed survival outfit, backpack and bedroll; WASD/arrow-key movement, drag camera look, a mobile virtual joystick, animated gait, terrain-height following, landmark collision volumes, a walkable causeway and a six-step lighthouse-islet landing.
- Procedural equirectangular environment lighting, a spherical-harmonic irradiance probe, directional shadows, atmospheric fog, pollen/mist particles and restrained light-shaft cards.
- A 256 × 256 GPU height/velocity water field using ping-pong half-float render targets, GLSL wave propagation, pointer impulses, displaced geometry, Fresnel/specular response and turbulence foam.
- World-space shallow-to-deep water colour absorption and animated Voronoi caustics on the submerged shelf.

## Project structure

- `src/main.js` — renderer, lighting, camera, time cycle, world and water orchestration.
- `src/world/CellWorld.js` — terrain, cell grouping, architecture, foliage, camp, characters, wildlife, wreckage and underwater details.
- `src/world/PlayerController.js` — third-person character, keyboard/touch input, camera follow, terrain collision, landmark obstacles and inspection interactions.
- `src/world/WorldMap.js` — authored landmark coordinates and region definitions.
- `src/world/PlayerController.js` — third-person character, keyboard/touch input, camera follow, terrain collision and bridge/islet traversal.
- `src/world/WorldMap.js` — authored landmark coordinates and region definitions.
- `src/water/WaterSystem.js` — GPU simulation and water surface.
- `src/shaders/simulation.*.glsl` — wave-field update.
- `src/shaders/water.*.glsl` — water displacement and shading.
- `src/shaders/caustics.frag.glsl` — animated underwater caustic network.
- `src/style.css` — scene HUD.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

For a production bundle:

```bash
npm run build
npm run preview
```

## Honest validation status

A previous V5 build passed in GitHub Actions. The new traversal and islet-access changes have been committed, but their own CI run and in-browser visual/gameplay verification are still pending. Do not treat the latest traversal pass as runtime-validated until the current branch build and actual movement/collision checks pass. Do not treat the current scene as production-ready until the build, WebGL shader compilation, camera views, cell visibility, water stability and target-laptop frame time are checked.

## Known next engineering passes

- Replace the radial water-depth approximation with a real bathymetry/depth texture and shoreline intersection.
- Couple wave impulses to rain, footsteps, wildlife, debris and bridge supports.
- Add underwater fog/absorption, particles, bubbles, waterfall flow and spray.
- Upgrade the procedural material set with generated normal/roughness maps and localized wetness, moss, salt, scratches and edge wear.
- Add higher-quality GI/volumetric integration and measured quality tiers.
- Add foot IK, finer collision against natural props and vegetation, interaction prompts, cave/ruin/hot-spring/mountain-lake regions, the discovery sequence and save/load.
- Profile and tune draw calls, shadows, shader cost and cell bounds on the target laptop and mobile browsers.

## Boundaries

- All V5 work stays under `v5/three-glsl/` on `ember-cove-v5`.
- V4 remains unchanged.
- Nothing has been deployed.
