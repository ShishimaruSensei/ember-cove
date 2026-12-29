# Ember Cove V4 — Playable Expedition Preview

V4 is a separate branch and entry point. V1, V2 and V3 remain untouched.

## Direction

The player's aircraft has crashed on a remote tropical island. A small group of survivors has made a temporary shore camp. The island's old lighthouse is the only plausible way to send a rescue signal across the ocean. The lighthouse stands on a rocky headland separated by a tidal channel and reached by a broad stone causeway.

The user's concept frames guide the overall composition: a much larger island, a prominent volcanic landmark with water running down toward the sea, a waterfall, a coastal survivor camp, damaged aircraft debris and wrecked boats, dense tropical vegetation, and a stormy, atmospheric lighthouse crossing. The current build is an early playable foundation rather than the final world scale or art pass.

## Playable expedition loop

- Main objective: recover three missing beacon components from the aircraft wreck, ancient sanctuary and forest cave, then return to the lighthouse.
- Added three distinct, low-poly salvage objects: emergency power cell, focusing lens and fuse assembly. They are positioned at the existing landmark locations and bob subtly in the world.
- Added an on-screen field journal with objective text and per-component progress.
- Added proximity-based `E` interaction prompts and keyboard interaction.
- Restoring the lighthouse beacon completes the first expedition objective and raises a visible emissive signal column.
- Collected components, beacon completion and discovered landmarks are saved in browser local storage.

## World and presentation already present

- Separate rocky lighthouse headland, tidal channel and broad stone causeway.
- Causeway parapets, support piers, warm lanterns, landing terrace and animated sea spray.
- Reduced walking speed on the bridge and a movement surface that follows the raised deck.
- Bridge-specific storm mood: denser procedural cloud cover, cooler fog, reduced direct sunlight, lower environment intensity and slightly reduced exposure.
- Bridge Crossing camera preset and Walk Bridge start.
- Local audio file picker for the bridge song; playback fades in during the crossing and fades out on exit. Audio remains local to the browser session; no copyrighted recording is committed.
- Existing lighthouse interior and underground bunker prototypes.
- Expanded central island radius and updated water micro-normal/specular shading with project-authored FBM and GGX-style terms.
- Added a cratered volcanic summit directly into the procedural terrain height field, with a depressed caldera, raised rim, glowing magma pool and three branching lava rivers descending toward the coast.
- Corrected the tidal-channel carve so it affects only the lighthouse channel instead of accidentally capping elevation across the entire island; this restores the intended high-relief terrain and allows the volcano profile to read correctly.
- Added fractured dark basalt margins, instanced cooled-obsidian shoreline fragments, instanced animated crater smoke and coastal steam plumes where lava reaches the ocean.
- Expanded tropical groundcover to up to 7,350 low-poly grass clumps, grouped into five independently frustum-culled instanced clusters. Grass uses vertex-shader wind, per-instance colour variation and skips the volcanic exclusion zone.
- Grass does not cast or receive shadows, avoiding a costly additional shadow-map pass; each cluster is culled as a unit rather than forcing the complete grass field to render. Volcano shoreline rocks, smoke and steam are also instanced to keep their draw-call overhead low.

## Reference use and licensing

- The user's supplied concept images are the primary visual direction.
- Sketchfab links supplied by the user are tracked as visual/asset candidates in `ASSET_REFERENCES.md`. No model files have been imported yet; each candidate must be checked for download permission, license, attribution and runtime suitability before use.
- The DAE Diorama listing carries a NoAI restriction, so it is excluded from AI-assisted visual reference and asset use.
- The `i9neus/glslfx` repository was reviewed for its procedural texture, BRDF, bloom, film-grain and vignette techniques. The checked-out repository did not expose a clear license file, so its source code was not copied. The current water shader uses original project code informed by general FBM and GGX principles.

## Validation so far

- Inline JavaScript syntax check passes.
- Headless Chrome loads the page, renders a canvas and reports no page exceptions on the expedition HUD load.
- Automated interaction test recovered all three parts, restored the beacon, and confirmed the completion state survives a page reload.
- Keyboard `E` interaction recovered the power cell in a focused test with no page exceptions.
- Normal hands-on traversal, item visibility/readability, the bridge crossing and shore transitions still require a full interactive playtest.

## Remaining work before calling the game complete

- Full island expansion, a more developed waterfall-to-ocean route, larger survivor settlement, wrecked boats and the broader backside of the island.
- Improve landmark traversal, collision coverage and world boundaries.
- Replace temporary salvage primitives with authored, art-directed props and environmental storytelling.
- Complete lighthouse interior/bunker progression and add a meaningful ending after the rescue signal.
- Save/load polish, settings, menu, audio mix, performance profiling and full regression QA. The latest volcano and vegetation additions still require browser runtime validation and a visual playtest.

## Preview deployment

The first V4 preview is live at https://ember-cove-v4-preview.onrender.com/. Automatic deploys remain disabled. Do not deploy future work until explicitly approved.

## Water system upgrade (V4)

Implemented in `v4/index.html`:

- The ocean shader retains its depth-dependent shallow-to-deep colour absorption, Fresnel reflection, GGX-style highlights, animated wave normals and shoreline foam.
- Underwater terrain now uses animated, multi-scale cellular caustic patterns with depth attenuation and slope-aware lighting instead of the previous simple intersecting sine bands.
- The water surface is rendered double-sided so it remains visible from below the surface.
- Looking below the waterline fades the scene into a blue-green underwater atmosphere, increases fog density and reduces direct/environment lighting; the effect blends smoothly as the camera enters or leaves the water.
- The underwater surface view receives a subdued teal tint and transparency rather than using the above-water surface response unchanged.

### Validation status

- Inline JavaScript parses successfully after the changes.
- The change is committed to `ember-cove-v4` only.
- Visual shader compilation, caustic appearance at multiple depths, underwater camera traversal and frame-time profiling still require an interactive browser playtest. Do not describe those as verified until tested.
- No preview deployment was triggered.
