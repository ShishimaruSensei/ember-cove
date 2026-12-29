# Ember Cove V5 — World, Discovery & Cinematic Expansion

V5 is a separate development line based on the deployed V4 playable expedition. V4 remains the stable playable baseline and is not modified by V5 work. V5 is not deployed.

## Creative target

Turn the island into a place with layered history, dangerous discoveries, memorable traversal and three signature environmental experiences: the storm-battered lighthouse crossing, the post-horror hot-spring sanctuary, and the vast autumn mountain lake.

The world should feel coherent and explorable. Landmarks, watercourses, vegetation, cliffs and paths must connect physically; discoveries should be earned through traversal rather than presented as disconnected set pieces.

## Cinematic / discovery sequence

1. **Aircraft wreck — opening:** grounded, restrained introduction to the crash site and the survivors. Establish the island before revealing its mysteries.
2. **Lighthouse bridge:** cross to a separate, abandoned lighthouse island. Storm waves strike the sea walls, throw spray onto the bridge and physically soak the character. The ocean-facing lower masonry is salt-worn and marine-encrusted; vines favour sheltered, elevated and land-facing surfaces.
3. **Bunker discovery:** an accidental find, with environmental clues and one brief skeleton or animal scare. Avoid turning every discovery into a cutscene.
4. **First jungle snake:** a reactive gameplay encounter that teaches environmental awareness.
5. **Ancient evidence:** cave paintings, recurring unknown inscriptions and bones protruding from the ground lead to excavation of multiple human skeletons. Preserve mystery; do not explain the writing immediately.
6. **Cyclops encounter:** the deepest cave contains the creature. Build dread through scale, traces and sound before a sudden close reveal. The first encounter is a desperate escape, not a boss victory.
7. **Hot-spring fall and recovery:** during the chase, the injured, exhausted character falls from a high cliff into the deep natural pool at the foot of the waterfall. The fall and water explain the spring's location and the character's survival. The character loses consciousness and wakes the next morning beside the spring, where its unusual natural properties help heal them. Morning audio begins with waterfall, birds and wind; music enters gradually. The spring is a peaceful sanctuary after horror.
8. **Hidden mountain lake:** a narrow forest approach builds anticipation before an in-engine cinematic reveals a huge autumn lake, a distinctive monumental mountain (not necessarily Fuji), waterfalls, mist, reflections and expansive forest colour. Preserve player agency, allow skipping and return control smoothly.

## World and asset requirements

- Use the supplied model/reference candidates for lighthouse, trees, hammock, vines, volcano, jungle, ocean, aircraft crash, ancient ruins, caves, obsidian tools, bones, cyclops, homemade weapons, streams, hot springs, waterfalls and the autumn lake reference.
- Audit each candidate's current licence, attribution, AI-use restrictions, download permission, topology, UVs, textures, scale and performance cost before importing. NoAI-labelled assets are excluded from AI-assisted use.
- Aircraft wreckage must exist on land and as partially submerged ocean remains.
- Survivor progression is visible: temporary hammocks and improvised shelter first, then more durable jungle huts and a developing camp.
- Obsidian tools can use wooden handles for practical tools and bone handles for older, ceremonial or specialised pieces.
- Ruins, caves and excavation sites must support exploration, not just serve as scenery.
- The hidden lake should contrast with the tropical jungle through elevation, cooler atmosphere and autumn vegetation.
- The hot spring should be a coherent geological feature: a high waterfall feeds a deep pool enclosed by rock walls, with an open sky above. Its exit is a narrow natural route through squeezed rock passages.

## Production rules

- Keep V4 deployable and unchanged; V5 work stays on `ember-cove-v5`.
- Build a complete, traversable experience before pursuing fine visual polish.
- Establish geography and gameplay routes before final prop placement and cinematic camera paths.
- Prefer real-time in-engine sequences with authored camera rails, audio cues, skippability and clean gameplay handoffs.
- Do not overuse forced cutscenes: use gameplay-led encounters for the snake, bunker scare and excavation; reserve stronger camera direction for the bridge, hot spring recovery and lake reveal.
- Profile on the target laptop and keep performance scalable.
- Do not deploy V5 without explicit approval.

## World construction and rendering direction

The full V5 production direction is defined in [World Construction & Rendering Bible](./docs/world-construction-rendering-bible.md). It covers map-driven spatial cells and draw-call budgets, hard-surface modular architecture, procedural building grammars, physically grounded material variation, depth-aware water and underwater caustics, hybrid GI, selective volumetrics, emissive time-of-day lighting, and natural human/animal anatomy, poses and behaviour. These are core world requirements, not optional polish.

## V5 rendering implementation

The Three.js + GLSL runtime lives in [v5/three-glsl](./three-glsl/README.md). It now renders an authored procedural island scene rather than a water-only test: a separate lighthouse islet and causeway, detailed masonry/timber architecture, aircraft wreckage, terrain and submerged shelf, dense instanced vegetation, survivor camp, human idle animation, monitor lizards, a jungle snake, spatial cell visibility, procedural environment lighting, a spherical-harmonic irradiance baseline, fog/light shafts, depth-coloured water and animated underwater caustics. The GPU wave field remains interactive and reusable.

This is a substantial first environment implementation with a playable third-person traversal layer: keyboard and mobile joystick movement, terrain-height following, landmark collision volumes, a stepped lighthouse-islet landing and proximity inspection at the wreck, lodge, campfire and lighthouse. It is not a finished expedition game: foot IK, full natural-prop collision, quest/discovery progression, save/load, true bathymetry, full volumetric integration and production GI remain future work. The initial traversal build passed GitHub Actions, but the latest landing and interaction refinements still need a fresh CI result and in-browser gameplay verification. V4 remains unchanged and V5 is not deployed.

## First V5 milestones

1. Re-run CI for the latest traversal refinements, then verify GLSL compilation and visual behaviour on desktop and mobile WebGL.
2. Inspect the rendered geography and correct shoreline, lighthouse-islet, bridge and terrain continuity from multiple camera positions.
3. Replace radial water-depth approximation with a bathymetry texture and integrate rain, footsteps, wildlife and structure impulses.
4. Upgrade generated materials with normal/roughness maps, wetness, salt, moss, scratches and edge wear.
5. Extend traversal with foot IK and natural obstacle collision, then add cave/ruin/hot-spring/mountain-lake regions and the discovery sequence.
6. Profile draw calls, GPU time, shadow cost and cell culling; then run traversal and regression QA against V4's expedition loop.
