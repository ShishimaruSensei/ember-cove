# Ember Cove V5 — Three.js Island World

A separate V5 environment implementation built with Three.js r188, Vite and GLSL. It is an authored procedural island scene, not a replacement for V4 and not a deployment.

## Implemented in the current scene

- A 180m heightfield island with layered hills, a volcanic ridge, a sloping submerged shelf, exposed coastal rock, a contoured dry-to-wet sand shelf and a separate lighthouse islet.
- A detailed lighthouse with tapered masonry shaft, stone belt courses, buttresses, inset windows, lantern glazing, iron mullions, roof and animated beacon.
- A timber-and-lime-plaster survivor lodge with a raised stone plinth, structural corner posts, recessed windows, shutters, lintels, sill stones, door hardware, pitched roof, rafters and chimney.
- A separate keeper's store and a timber causeway with individual deck planks, posts and rails connecting the mainland shore to the lighthouse islet.
- A seven-step stone-and-timber landing connecting the causeway to the lighthouse island shelf.
- A corroded aircraft wreck with fuselage, nose, tailplane, wing, broken panels, exposed ribs and scattered debris.
- Dense instanced canopy, trunks and understory foliage; exposed rock formations, mangrove roots, shoreline foam and submerged rock.
- A lived-in survivor camp with fire ring, split logs, ember bed, animated flame/light, bedroll, supplies and drying rack.
- Two breathing survivors with idle pose variation, two articulated monitor lizards and a coiled jungle snake with subtle head movement.
- Procedural PBR materials with noisy weathered plaster, stone, roof and sand surfaces, generated bump maps and bevelled hard-surface kit components. No external asset downloads.
- An authored world map with named landmark coordinates and regions, 64m spatial cell grouping, camera-frustum/distance visibility culling, and live visible-cell/draw-call/triangle diagnostics.
- A third-person explorer with a survival outfit, backpack and bedroll; WASD/arrow-key movement, drag camera look, mobile virtual joystick, animated gait, terrain-height following and collision volumes around major structures.
- Proximity-based inspection interactions at the aircraft wreck, survivor lodge, campfire and lighthouse, using keyboard E or the mobile inspect button.
- Procedural equirectangular environment lighting, a spherical-harmonic irradiance probe, directional shadows, atmospheric fog, pollen/mist particles and restrained light-shaft cards.
- A 256 × 256 GPU height/velocity water field using ping-pong half-float render targets, GLSL wave propagation, pointer impulses, displaced geometry, Fresnel/specular response and turbulence foam.
- World-space shallow-to-deep water colour absorption and animated Voronoi caustics on the submerged shelf.

## Project structure

- `src/main.js` — renderer, lighting, camera, time cycle, world and water orchestration.
- `src/world/CellWorld.js` — terrain, cell grouping, architecture, foliage, camp, characters, wildlife, wreckage and underwater details.
- `src/world/PlayerController.js` — third-person character, keyboard/touch input, camera follow, terrain collision, landmark obstacles and inspection interactions.
- `src/world/WorldMap.js` — authored landmark coordinates and region definitions.
- `src/water/WaterSystem.js` — GPU simulation and water surface.
- `src/shaders/simulation.*.glsl` — wave-field update.
- `src/shaders/water.*.glsl` — water displacement and shading.
- `src/shaders/caustics.frag.glsl` — animated underwater caustic network.
- `src/style.css` — scene HUD and touch controls.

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

## Validation status

The initial third-person traversal implementation passed a GitHub Actions Vite production build. Subsequent refinements added the stepped lighthouse landing, terrain-following islet surface, landmark collision volumes and inspection prompts; a fresh CI result for those final refinements has not been confirmed. No in-browser visual/gameplay pass has been performed because the connected desktop is offline. Treat the current branch as implemented but not yet runtime-validated until the latest build, shader compilation, movement, collision and performance checks pass.

## Remaining engineering work

- Add foot IK and finer collision against natural props and vegetation.
- Expand the island with the bunker, ancient ruins, cave/cyclops encounter, hot spring, mountain lake and authored discovery sequence.
- Replace radial water-depth approximation with a real bathymetry/depth texture and shoreline intersection.
- Couple wave impulses to rain, footsteps, wildlife, debris and bridge supports.
- Add underwater fog/absorption, particles, bubbles, waterfall flow and spray.
- Upgrade materials with localized wetness, moss, salt, scratches and edge wear.
- Add higher-quality GI/volumetric integration, measured quality tiers, save/load and gameplay progression.
- Profile draw calls, shadows, shader cost and cell bounds on the target laptop and mobile browsers.

## Boundaries

- All V5 work stays under `v5/three-glsl/` on `ember-cove-v5`.
- V4 remains unchanged.
- Nothing has been deployed.


### Hidden lighthouse bunker

The lighthouse rock shelf now has a traversable, rock-cut pressure-door entrance. Interacting at the threshold moves the explorer into a fully enclosed keeper bunker with reinforced concrete construction, exposed steel ribs, utility lighting, service pipes, supply shelving, a cot, navigation table and a sealed lower bulkhead. The player can inspect the sealed hatch and return through the entry; interior floor height and wall/doorway collision are handled separately from the island terrain.


### Ancient jungle ruins and serpent cavern

Beyond the jungle approach, V5 now includes a collapsed sanctuary with displaced processional stones, a broken guardian, a fractured offering altar, a damaged colonnade and reclaimed masonry. The dark cave threshold leads into a separate traversable cavern containing a faceted rock canopy, stalactites, carved pillars, a shallow pool, broken stepping stones, abandoned offerings, scattered bones and an inscribed serpent tablet. A reactive cavern serpent raises and turns its head near the shrine. The player can enter and leave the cavern, inspect the serpent and read the tablet; the cave has its own ground and collision bounds.
