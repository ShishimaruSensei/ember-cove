# Ember Cove V5 — World Construction & Rendering Bible

This document turns the V5 visual direction into production rules and a staged technical architecture. It applies to the whole island, not only the water test scene.

## Visual north star

Build a believable, lived-in island with authored composition and physical logic. Avoid the clean, repetitive look of procedural content made from identical pieces. Procedural systems provide structure and variation; hand-authored decisions provide identity.

Every system must support:
- coherent scale, gravity, contact and material response;
- readable silhouettes and navigation;
- controlled visual hierarchy, with landmarks stronger than background noise;
- natural variation without random visual clutter;
- quality tiers that scale down gracefully on the target laptop.

## 1. World mapping, cells and draw-call discipline

The island is mapped before detailed asset placement.

### Spatial map
- Establish a world coordinate convention, elevation datum, shoreline datum and consistent metres-to-world-unit scale.
- Divide the world into named gameplay regions, then spatial cells. A starting cell footprint of 32–64 metres is a profiling choice, not a fixed law.
- Each cell owns terrain patches, foliage, props, building modules, animal spawn zones, audio zones, navigation data, water boundaries and streaming metadata.
- Use a world manifest with stable IDs and explicit dependencies. Do not scatter scene coordinates through unrelated scripts.
- Use authored splines for paths, streams, coastlines, bridge routes and waterfall channels; sample them into cell data.
- Keep gameplay collision and navigation independent from decorative render meshes.

### Rendering and draw calls
- Batch static opaque geometry by compatible material and cell; use instancing for repeated rocks, foliage, debris and architectural kit pieces.
- Use merged geometry only when objects share lifetime, visibility and material behaviour. Keep doors, shutters, destructible parts and interactive props independently addressable.
- Use LODs and distance culling per cell. Avoid one giant merged island mesh that defeats culling.
- Sort transparent water, glass, foliage and volumetric effects separately; avoid unnecessary transparent layers.
- Track draw calls, triangles, visible cells, shadow casters, texture memory and GPU frame time in an in-engine diagnostics panel.
- Define per-cell budgets and profile worst-case views: lighthouse bridge storm, dense jungle, waterfall basin and mountain-lake panorama.

## 2. Hard-surface modelling and procedural architecture

Buildings are assembled from a reusable construction kit, not generated as featureless boxes.

### Construction kit
- Modular wall bays, corner pieces, foundations, floors, stairs, roofs, beams, columns, lintels, door/window frames, railings, gutters, chimney parts and roof transitions.
- Separate structural meshes from surface trim, fixtures and damage overlays.
- Use consistent module dimensions and snapping rules, with controlled exceptions for hand-authored landmarks.
- Give each building a readable structural logic: load-bearing supports, roof span, drainage, openings, access and believable ground contact.
- Support variants by changing footprint, height, roof pitch, bay count, material set and damage state.

### Procedural variation
- Seeded generation so a building remains stable between sessions and can be deliberately regenerated.
- Weighted style grammar per region and period; no random mixing of incompatible architectural languages.
- Controlled asymmetry: altered bay widths, patched walls, mismatched boards, repairs, sagging awnings, uneven roof tiles and additions.
- Physical wear is directional and contextual: rain streaks below edges, damp at ground contact, salt corrosion facing the ocean, soot above fires, moss in wet shade, sun bleaching on exposed faces.
- Use trim sheets, tileable materials, decals and vertex colours to add variation without multiplying draw calls.
- Provide a manual override layer so authored landmarks never become hostage to procedural rules.

### Modelling standard
Use bevelled edges where light catches them, realistic wall thickness, separate glass, layered roof edges, visible joints and fasteners where appropriate. Avoid razor-sharp edges, paper-thin walls and intersecting kit pieces. High-value landmarks may receive custom meshes and bespoke damage passes.

## 3. Materials, mapping and imperfect surfaces

- Use physically based material authoring with consistent roughness, metalness, normal and displacement conventions.
- Use UVs deliberately: trim-sheet UVs for modular architecture, tiled UVs for large surfaces, unique UVs for hero props and baked/vertex masks where appropriate.
- Use world-space and object-space masks for dirt, wetness, moss, salt, dust and snow accumulation.
- Add subtle roughness breakup, edge wear, stains, scratches, dents, chipped plaster, exposed substrate, wood grain direction, stone strata and hand-made irregularities.
- Imperfection must explain use, weather and age. Avoid uniform grunge overlays and noisy procedural speckling.
- Use parallax/height techniques selectively; true geometry is reserved for silhouettes and close contact.

## 4. Water — full environmental system

The current V5 GPU wave-field prototype is only the first layer. The final system must combine simulation, shading, environment interaction and underwater rendering.

### Surface and wave field
- Multiple wave scales: broad swell, wind waves, local ripples and event-driven impulses.
- GPU simulation with stable fixed-step updates, damping and boundary handling. Use analytic/Gerstner waves for large-scale motion and local simulation for interactions where profiling supports it.
- Wave impulses from rain, character movement, boats, falling debris, animals and bridge/water collision zones.
- Foam from breaking waves, shoreline interaction, turbulence and collision energy; foam should advect and decay rather than appear as static white noise.
- Wind direction and strength drive wave direction, roughness, spray and surface response.

### Depth, shorelines and underwater
- Depth map from water surface to seabed, with shoreline masks and bathymetry rather than a flat water plane.
- Depth-based absorption and colour: shallow sandy/turquoise edges, greener coastal water, deep blue offshore water, with wavelength-aware attenuation.
- Shoreline foam, wet sand/rock transitions, wave run-up and receding water.
- Underwater fog/absorption, caustic light patterns projected onto seabed and submerged objects, particles, suspended sediment and bubbles.
- Caustics respond to sun direction, water depth and surface motion. They must not look like a stationary tiled decal.
- Underwater camera transition with refraction, colour shift, reduced contrast and bubbles; avoid abrupt post-process swaps.
- Rain rings, storm chop, spray, impact splashes, waterfall turbulence and river flow.
- Water must interact with the bridge supports, rocks, shore, wreckage and character. No visible floating or dry intersections.

### Water validation scenes
1. Calm clear shallows with visible seabed and moving caustics.
2. Deep offshore swell with depth absorption.
3. Wind-driven storm at lighthouse bridge, including wave impacts, foam and spray.
4. Waterfall plunge pool with turbulent foam and underwater particles.
5. Rain interaction and character entry/exit.
6. Night water with restrained moonlight and reflected emissive sources.

## 5. Lighting, GI, volumetrics and time cycle

### Lighting foundation
- Physically plausible sun/sky direction, exposure and colour temperature.
- Hybrid global illumination: baked irradiance/lightmaps or probes for stable static bounce; screen-space/contact methods for local detail; optional higher-cost GI path only on capable hardware.
- Reflection probes/cubemaps for environment response, refreshed selectively rather than every frame.
- Contact shadows and ambient occlusion add grounding, not black outlines.
- Separate shadow quality tiers and culling of off-screen shadow casters.

### Volumetrics
- Height fog and distance fog for atmospheric depth.
- Directional light shafts through canopy gaps, mist around waterfalls, cave dust and humid jungle haze.
- Volumetric quality is spatially selective: hero waterfall, sunlit clearing, cave entrance and mountain-lake reveal get the strongest treatment.
- Use low-resolution raymarching or froxel-like approximations with temporal stability; use particles and layered cards only as controlled supplements.
- Prevent fog from flattening contrast or hiding traversal hazards.

### Time-of-day and emissive cycle
- A continuous time-of-day controller drives sun angle, sky gradient, ambient colour, exposure, fog, shadow direction, reflection state and environmental audio.
- Warm/cool transitions are gradual; weather and cloud cover modify the same lighting model.
- Emissive materials represent actual sources: campfires, lamps, windows, beacons, equipment and bioluminescent details only where story supports them.
- Emission is not a substitute for lighting. Important sources need local light contribution or baked/probe influence, with bloom kept restrained.
- Night readability comes from moon/sky fill, local practical lights, silhouettes and adapted exposure—not an artificially bright world.
- Wetness changes roughness and reflections; rain can dim or distort flames and create visible wet surfaces.

## 6. Animals and humans — physical presence and natural behaviour

### Anatomy, rigs and posing
- Use species-appropriate proportions, joint limits, weight distribution and foot/hoof/paw contact.
- Build a library of relaxed, alert, curious, feeding, drinking, grooming, sleeping, startled, fleeing and injured poses.
- Avoid mirrored symmetry and identical idle loops. Add subtle breathing, balance shifts, ear/tail/head motion and gaze changes.
- Ground feet through IK or foot locking; prevent sliding, knee popping and foot penetration.
- Locomotion changes with slope, mud, shallow water, obstacles and fatigue.
- Humans need believable stance, hand use, reach, carrying posture, tool handling, clothing weight and interaction with furniture or terrain.

### Behaviour
- Use state-driven behaviour with sensory awareness: sight, hearing, distance, threat, shelter, food and social proximity.
- Animals should react to player speed, noise, approach direction, weather and time of day.
- Small motion is not random twitching; it should communicate intent and body mechanics.
- Human NPCs need contextual tasks, attention shifts, conversation spacing, work cycles, rest and responses to nearby events.
- Use authored animation clips where they communicate character, procedural layering for variation, and IK for contact.

### Surface and physical detail
- Layer skin/fur/feather/scales with species-appropriate roughness and response; avoid plastic-looking uniform gloss.
- Add subtle colour variation, scars, dirt, wetness, matted fur, feather breakup, scale pattern and contact grime where plausible.
- Clothing has seams, folds, tension, wear, repairs, stains and believable thickness.
- Props and tools show grip wear, edge damage, material transitions and attachment points.
- Detail should hold up at gameplay distance; do not spend geometry on invisible microfeatures.

## 7. Production order and acceptance gates

1. **World map and cell manifest:** geography, elevation, regions, routes, shoreline, streams, landmarks and budgets.
2. **Rendering foundation:** cell visibility, LOD, instancing, material conventions, diagnostics and scalable quality settings.
3. **Architecture kit:** structural modules, snapping, procedural grammar, seed stability and manual landmark overrides.
4. **Water completion:** bathymetry, depth absorption, shoreline, caustics, underwater view, storm/waterfall interaction and profiling.
5. **Lighting:** GI strategy, probes/lightmaps, volumetrics, practical lights and time-of-day/emission cycle.
6. **Life systems:** human/animal rigs, contact IK, natural pose library, behaviour, surface detail and contextual reactions.
7. **Integration and art pass:** authored landmarks, story encounters, audio, camera composition and weather.
8. **QA:** visual review, interaction, collision, streaming, regression, GPU/CPU profiling and target-device scalability.

### Acceptance rules

- A procedural building must be seed-stable, structurally coherent, editable and free of visible kit intersections.
- Every water test must be reviewed at shoreline, surface and underwater camera positions.
- Caustics must move with the water and fade correctly with depth.
- GI and volumetrics must improve depth and contact without destroying frame pacing.
- Animals and humans must keep grounded contacts and believable weight in idle and locomotion.
- Every system has a scalable fallback and can be disabled for debugging.
- No V5 deployment or destructive change to V4 without explicit approval.

## 8. Performance philosophy

Target the Lenovo LOQ class laptop as the baseline, but do not assume every effect can run at maximum simultaneously. Use measured GPU frame time, dynamic resolution where needed, cell streaming, instancing, LOD, selective shadows, temporal accumulation and quality tiers. High-end effects must have a coherent fallback, not simply disappear or break the art direction.
