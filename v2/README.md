# Ember Cove V2

A separate development line for the browser-based island exploration prototype. The original V1 remains untouched on `main`.

## Current V2 foundation

- Starts from the existing island environment so V1 and V2 can be compared fairly.
- Adds a dedicated **Free Explore** camera mode, separate from character Walk mode.
- Free Explore uses mouse drag/orbit controls, WASD movement, and Q/E vertical movement.
- Two-finger trackpad scrolling rotates the Free Explore camera; Ctrl+scroll is reserved for zoom gestures where the browser reports them that way.
- Walk mode remains a separate grounded movement mode.

## Test status

This is an initial development build, not yet verified in a browser across trackpad hardware. In particular, trackpad pinch reporting differs by browser/OS, and should be tested on the target desktop before being treated as complete.

## Next milestones

1. Validate camera gestures and keyboard movement in Chrome on Windows.
2. Add a visible mode indicator and reliable reset/recenter control.
3. Implement collision-aware character movement and camera obstruction handling.
4. Profile frame time and rendering quality on the target PC.
5. Add survival systems only after exploration controls are stable.

## Run locally

Open `v2/index.html` in a browser using a local static server. No build step is currently required.
