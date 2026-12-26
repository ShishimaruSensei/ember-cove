# Ember Cove V4 — Expanded World Prototype

V4 is a separate experimental branch and entry point. V1, V2 and V3 remain untouched.

## First V4 direction
- Move the lighthouse onto a small rocky headland/islet off the island's eastern side.
- Separate the headland from the main island with a tidal channel and connect it with a broad stone bridge.
- Make the lighthouse approach a landmark in its own right, with a camera view aimed along the crossing.
- Preserve the existing lighthouse interior and underground bunker prototype while the larger V4 architectural rebuild is planned.

## Current implementation
- Lighthouse is positioned on a separate rocky headland with a tidal channel and broad stone causeway.
- Causeway includes parapets, support piers, warm lanterns, a landing terrace and animated sea-spray particles; occasional larger bursts rise toward the parapet.
- Walking speed is reduced while the player is on the bridge. The movement surface now follows the raised causeway deck over the tidal cut instead of treating the channel as impassable water.
- Vegetation placement is excluded from a corridor around the bridge to keep the crossing readable from the approach.
- A bridge-specific storm mood fades in during the crossing: denser procedural cloud cover, cooler fog, reduced direct sunlight, lower environment intensity and slightly reduced exposure.
- Added a dedicated **Bridge Crossing** camera preset and **Walk Bridge** start so the lighthouse sequence can be inspected or played directly.
- Added **Load bridge song**: choose an audio file from the player's device, and it fades in while walking across the bridge, then fades out on exit. The selected audio remains local to that browser session; no copyrighted recording is committed to the repository.
- Existing lighthouse interior and underground bunker prototypes are preserved.

## Validation
- Inline JavaScript syntax check passed after the soundtrack trigger and atmosphere update.
- Headless Chrome loaded the V4 page and rendered the lighthouse exterior screenshot without a reported page exception.
- The new Bridge Crossing camera still needs a focused visual inspection; the first screenshot used the Lighthouse preset and did not show the whole crossing.
- The supplied MP3 was selected through the local file picker, and the **Walk Bridge** interaction successfully started audio playback in a headless trigger test. Full fade behaviour during a continuous crossing still needs a normal interactive-browser check.
- The bridge surface-height and movement logic are implemented, but the full crossing and both shore transitions still need hands-on in-browser verification.

## Not yet implemented
- Full island enlargement and additional connected islands.
- Rebuilt lighthouse architecture/interiors and bunker.
- Expanded caves and volcano/lava/obsidian sequence.
- Backside exploration, sharks and ocean-boundary gameplay.
- World streaming, save/progression systems and full collision QA.

V4 is not deployed.