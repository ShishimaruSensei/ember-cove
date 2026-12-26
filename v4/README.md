# Ember Cove V4 — Expanded World Prototype

V4 is a separate experimental branch and entry point. V1, V2 and V3 remain untouched.

## First V4 direction
- Move the lighthouse onto a small rocky headland/islet off the island's eastern side.
- Separate the headland from the main island with a tidal channel and connect it with a broad stone bridge.
- Make the lighthouse approach a landmark in its own right, with a camera view that frames the crossing.
- Preserve the existing lighthouse interior and underground bunker prototype while the larger V4 architectural rebuild is planned.

## Current implementation
- Lighthouse world position moved east to create room for a separate headland.
- Heightfield gains a narrow channel near the lighthouse.
- New stone causeway with parapets, support piers, lanterns and a landing terrace.
- Lighthouse camera preset retargeted to the new location.
- The prototype is still a single large procedural scene; V4's larger world will need chunking/LOD and a performance budget.

## Validation
- JavaScript syntax check passed on the V4 source.
- Headless visual smoke test was attempted but did not return a completed result in this work session.
- Bridge terrain connection, walkability, camera composition and visual appearance still require in-browser inspection.

## Not yet implemented
- Full island enlargement and additional connected islands.
- Rebuilt lighthouse architecture/interiors and bunker.
- Expanded caves and volcano/lava/obsidian sequence.
- Backside exploration, sharks and ocean-boundary gameplay.
- World streaming, save/progression systems and full collision QA.

V4 is not deployed.