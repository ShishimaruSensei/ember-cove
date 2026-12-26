# Ember Cove V3 — Island Discovery

V3 is the active experimental development line. V1 and V2 remain preserved and untouched.

## Creative direction

A mysterious island exploration adventure. The island is the main character: a coherent natural environment with discoverable landmarks, wildlife, environmental storytelling, and gradual gameplay progression.

## Production roadmap

1. **Exploration foundation:** reliable free camera, first-person walking, terrain-aware movement, clear controls, and stable navigation.
2. **World foundation:** terrain depth, biome-specific ground materials, shoreline transitions, and vegetation breakup.
3. **Ocean simulation:** moving wave field, shoreline foam, depth-based water colour, underwater visibility, and animated caustics.
4. **Marine life:** schools of fish with readable swimming behaviour; later connect fish to food/resource interaction.
5. **Lighthouse:** genuinely traversable interior, lantern room, concealed access, and underground bunker.
6. **Wildlife:** rebuild animal silhouettes, anatomy, materials, locomotion, idle behaviour, and player reactions.
7. **Exploration landmarks:** caves, ancient ruins, and smaller offshore islands.
8. **Airplane wreck:** damaged aircraft that has skidded from shallow water onto the beach, with a debris trail and explorable sections.
9. **Gameplay and polish:** interaction, gathering, fishing, crafting, save/load, audio, accessibility, performance and QA.

## Current implementation

### Exploration controls pass
- Blender-style Explore mode starts near the camp area rather than leaving the player at the distant island overview.
- Middle mouse drag orbits; Shift + middle mouse drag pans.
- Trackpad two-finger scroll rotates the view; Ctrl + scroll zooms; Shift + scroll pans where the browser reports the modifier.
- WASD moves relative to the camera; diagonal movement is normalized; Shift increases movement speed; Q/E moves vertically; R resets the current movement mode; Escape returns to the island overview.
- Standard camera presets restore conventional mouse-button mappings.
- Walk mode starts facing into the camp area, supports WASD and sprint, and resists abrupt terrain-height changes.
- Walk mode supports mouse-drag look and two-finger trackpad scrolling for camera look, with terrain-step checks and sprinting.
- Keyboard movement state is cleared when the browser window loses focus.
- A compact on-screen control guide is displayed.

### World foundation pass
- Two offshore landforms are integrated into the terrain height field and rise from submerged shelves.
- Added a darker damp-sand transition around the waterline.
- Strengthened animated underwater caustic light on submerged terrain.
- Refined shallow-to-deep water colour absorption, underwater scatter, shoreline foam and surface ripples.

### Terrain material pass
- Added broad, mid-scale and fine procedural soil variation to the terrain shader.
- Added slope-driven weathered rock exposure so steep ground can read differently from flatter soil.
- Needs visual tuning in the browser against the island's existing vertex colours and terrain lighting.

### Forest cave prototype
- Reworked the cave into a fractured, faceted rock passage with an irregular boulder arch, receding roof ribs, talus, clustered stalagmites and subtle cool mineral lighting.
- Added a dedicated Forest Cave camera view.
- This is currently a static environment landmark; continuous walk-in traversal, collision and interior visibility require in-browser QA.

### Ancient sanctuary prototype
- Added an overgrown stone sanctuary in the forest with broken columns, partial lintels, a central altar/marker, displaced masonry and a stone approach.
- Added a dedicated Ancient Ruins camera view.
- This is a static environmental landmark; access, collision and discovery interactions still need implementation and visual QA.

### Coastal aircraft wreck prototype
- Added a procedural coastal aircraft wreck near the shore, with a damaged fuselage, broken wing, cockpit glazing, engine nacelles, landing gear, torn panels and a debris trail.
- Added a dedicated Aircraft Wreck camera view.
- This is a static landmark prototype; visual placement, collision and interior exploration still need in-browser QA.

### Lighthouse prototype
- Broadened the tapered tower profile and added a substantial coastal stone plinth, trim course and radial buttresses to ground the silhouette.
- Added procedural interior floors, spiral stair geometry, lantern-room details and a bunker room beneath the tower. Upper landings now leave stairwell openings, and the upper/lower stair runs are extended to meet the lantern deck and bunker floor.
- Added dedicated Lighthouse Interior and Bunker camera views.
- **Important limitation:** the interior geometry and inspection views exist, but continuous player traversal, access interaction, and collision through the stairs/door have not yet been verified or completed.

### Wildlife refinement pass
- Rebalanced foliage instance colours toward deeper, more varied greens to separate overlapping canopy masses.
- Rebuilt the shoreline turtles with a distinct body, domed shell, shell scutes, head, eyes, tapered tail, rounded limbs and subtle locomotion.
- The birds and snakes remain procedural prototypes and need a later anatomy/behaviour pass.

## Known limitations / next work

- The current prototype is not yet a complete game.
- Walk mode is a first-person camera controller, not a fully animated player character.
- World collision is still rudimentary; there is no complete obstacle/prop collision system.
- Fish behaviour and fishing/food interaction are not implemented.
- Cave, ruins and aircraft landmarks exist as static prototypes; collision, continuous traversal, discovery interactions and final placement QA remain outstanding.
- Wildlife has only received an initial turtle/foliage refinement; birds, snakes and other animal behaviours still need substantial work.
- The lighthouse is a geometry prototype, not yet a verified traversable interior.
- The current scene needs browser-based visual and gameplay QA after each major pass.

## Creative constraints

- Preserve intentional hard edges; do not apply blanket smoothing.
- Build coherent landmarks rather than scatter unrelated props.
- Use modular, readable geometry and deliberate UVs/materials.
- Keep performance suitable for the Lenovo LOQ-class target; use LODs, instancing, and sensible shadow budgets.
- V3 is the active experimental line. Do not modify or deploy V1 or V2 while working on V3.


### Coastal seabird pass
- Added a small animated flock of five low-poly seabirds with articulated wing pivots and a looping coastal flight path.
- Birds are procedural scene geometry and update with the existing animation loop; no external assets or additional textures are required.
- This is an atmospheric wildlife pass, not yet a complete animal simulation: flock response, landing, nesting, sound and player interaction remain future work.
- Runtime appearance, visibility from key camera views and frame-time impact still require browser QA.


### Exploration collision pass
- Added conservative horizontal approach bounds around the lighthouse, aircraft wreck and ancient sanctuary in Walk mode. The player can move away from these bounds; movement into their occupied footprint is resisted.
- This is a first-pass landmark safeguard, not a full capsule/mesh collision system. Trees, rocks, cave walls, interior stairs and small props still need proper collision geometry and traversal tests.
- The cave entrance is intentionally not enclosed by a circular blocker so the approach remains open; cave-wall collision is still outstanding.


### Walking collision refinement
- Refined the first-pass landmark collision response: when a diagonal step is blocked, the controller tests the horizontal axes separately so the player can slide along an obstacle instead of becoming stuck.
- Retains the existing conservative ground-height step check and the landmark approach radii.
- Validation: downloaded the current V3 HTML from the branch to the connected Windows development machine and ran Node's syntax checker against the embedded application script successfully.
- Still not a full collision system: no capsule-vs-mesh collision, no tree/rock/prop colliders, and no runtime traversal verification of the cave or interiors yet.


### Seabird motion polish
- Added subtle body banking and pitch during the coastal flight loop, with slight individual variation in wingbeat timing.
- Kept the flock lightweight and procedural: five birds, shared simple geometry/material definitions, no imported assets.
- Visual balance, silhouette readability and frame-time cost still require in-browser inspection.


### Underwater wildlife pass
- Added three small procedural reef-fish schools (18 fish total) to the existing underwater wildlife layer.
- Each fish has a distinct body/tail silhouette, simple fins and eyes; the school members swim in compact looping paths with tail oscillation and subtle body motion.
- Fish spawn only at sampled offshore locations where the terrain height field is below the waterline, keeping them out of the island interior.
- These fish are currently environmental wildlife only. Fishing, harvesting, food inventory, player reactions and fish AI remain unimplemented; placement and underwater visibility still need browser QA.
- No deployment was triggered.


### Landmark approach tuning
- Reduced the oversized exclusion radii around the lighthouse, aircraft wreck and sanctuary so the player can get closer to each landmark before the conservative proxy resists entry.
- Added two small flank proxies at the cave's outer fallen boulders while deliberately preserving a clear central approach into the cave mouth.
- These are approximate circular movement proxies, not geometry-derived collision. Exact clearances and interior traversal still require in-browser testing.

- Added a lightweight avoidance response: nearby schools drift away from the player's horizontal position and increase their swim/tail activity, then resume their normal looping paths as the player moves away.


### Exploration discovery feedback
- Added a compact, screen-reader-announced discovery toast for five core landmarks: campfire, lighthouse, aircraft wreck, ancient sanctuary and forest cave.
- Each landmark is registered once per page session when the player/camera enters its proximity radius; the toast fades after a short display window.
- This is deliberately lightweight discovery feedback, not a quest journal or persistent save system. It does not yet record discoveries across reloads or unlock gameplay rewards.


### Shoreline turtle behaviour
- Reworked the existing turtle response so nearby turtles bias their movement away from the player's horizontal position instead of applying a fixed one-direction offset.
- Limb motion accelerates slightly during the avoidance response; the existing wandering, shell geometry and shoreline placement remain intact.
- This is a simple proximity response, not pathfinding or a full animal state machine. Behaviour around rocks, water edges and multiple players is not applicable/tested yet.

- Increased the cave's cool mineral practical lights slightly in both intensity and reach to improve readability deeper into the passage without removing the dark vanishing-point treatment. Final exposure and fog balance still need visual QA.


### Terrain shader validation and correction
- A headless Chromium smoke test exposed a fragment-shader compile error: the slope blend referenced `normal` before that fragment variable was declared.
- Moved slope evaluation into the vertex shader, deriving a world-up slope value from the terrain mesh normal and passing it to the fragment shader. The exposed-rock blend now consumes this explicit varying.
- Re-ran the same headless Chromium smoke test against the corrected source: the scene created its WebGL canvas, the loading overlay cleared, the UI rendered, and the browser reported no page errors, shader errors or failed network requests.
- A screenshot confirmed the island overview renders. This is not yet a full visual or gameplay QA pass: landmark camera presets, Walk traversal, fish visibility, cave/lighthouse interiors, frame pacing on the user's GPU and mobile behaviour remain to be tested in a normal interactive browser.

- Discovery checks now run only in active Free Explore or Walk modes, preventing cinematic camera presets and the island overview from falsely registering landmarks as player discoveries.
