# Ember Cove V4 — Expanded World Prototype

V4 is a separate experimental branch and entry point. V1, V2 and V3 remain untouched.

## First V4 direction
- Move the lighthouse onto a small rocky headland/islet off the island's eastern side.
- Separate the headland from the main island with a tidal channel and connect it with a broad stone bridge.
- Make the lighthouse approach a landmark in its own right, with a camera view aimed along the crossing.
- Preserve the existing lighthouse interior and underground bunker prototype while the larger V4 architectural rebuild is planned.

## Current implementation
- Lighthouse world position moved east to create room for a separate headland.
- Heightfield gains a narrow channel near the lighthouse.
- New stone causeway with parapets, support piers, lanterns and a landing terrace.
- Lighthouse camera preset retargeted to look along the bridge toward the headland.
- Prototype page branding updated from V3 to V4.
- Added animated sea-spray particles along both bridge walls, with occasional higher wave bursts that crest toward the parapet.
- Increased cloud cover in the procedural sky, softened direct sunlight and darkened overall exposure slightly for a cooler, overcast crossing mood.
- Reduced walking speed while crossing the bridge to encourage a slower, more deliberate traversal.
- The prototype is still a single large procedural scene; V4's larger world will need chunking/LOD and a performance budget.

## Validation
- Inline JavaScript syntax check passed after the atmosphere and spray update.
- A headless browser loaded the prototype and exposed the expected view controls without reported page or console errors in the initial pass.
- The follow-up screenshot process did not complete reliably, so the revised camera composition and actual bridge-to-shore connection remain visually unverified.
- Walkability and collision across the causeway still require hands-on in-browser inspection.

## Not yet implemented
- Full island enlargement and additional connected islands.
- Rebuilt lighthouse architecture/interiors and bunker.
- Expanded caves and volcano/lava/obsidian sequence.
- Backside exploration, sharks and ocean-boundary gameplay.
- World streaming, save/progression systems and full collision QA.

V4 is not deployed.