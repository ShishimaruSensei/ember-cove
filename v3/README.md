# Ember Cove V3 — Island Discovery

V3 is a separate development line created from the V2 exploration prototype. V1 and V2 remain untouched.

## Design direction

Turn the scenic island prototype into a layered, explorable environment with meaningful discoveries and environmental storytelling.

## Production roadmap

1. **World foundation:** terrain depth, biome-specific ground materials, shoreline transitions, and vegetation breakup.
2. **Ocean simulation:** moving wave field, shoreline foam, depth-based water colour, underwater visibility, and animated caustics.
3. **Marine life:** schools of fish with readable swimming behaviour; later connect fish to a simple food/resource interaction.
4. **Lighthouse:** enterable interior, lantern room, concealed access, and an underground bunker.
5. **Wildlife:** rebuild animal silhouettes, anatomy, materials, locomotion, idle behaviour, and player reactions.
6. **Exploration landmarks:** cave systems, ancient ruins, and a smaller offshore island.
7. **Airplane wreck:** a damaged aircraft that has skidded from shallow water onto the beach, with a debris trail and explorable sections.

## Creative constraints

- Preserve intentional hard edges; do not apply blanket smoothing.
- Build coherent landmarks rather than scatter unrelated props.
- Use modular, readable geometry and deliberate UVs/materials.
- Keep performance suitable for the Lenovo LOQ-class target; use LODs, instancing, and sensible shadow budgets.
- V3 is the active experimental line. Do not modify or deploy V1 or V2 while working on V3.

## Current state

The V3 branch and v3/index.html have been created from the V2 baseline. The page is version-labelled V3. The roadmap above is the approved direction; the features are not yet represented as completed systems.
