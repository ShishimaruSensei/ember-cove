export const WORLD_MAP = Object.freeze({
  cellSize: 64,
  streamingDistance: 245,
  landmarks: Object.freeze({
    aircraftWreck: Object.freeze({ x: -38, z: -8 }),
    survivorLodge: Object.freeze({ x: -15, z: 18 }),
    survivorCamp: Object.freeze({ x: -7, z: 26 }),
    campSupplies: Object.freeze({ x: -11, z: 21 }),
    lighthouseIslet: Object.freeze({ x: 92, z: -10 }),
    lighthouseTower: Object.freeze({ x: 97, z: -15 }),
    lighthouseStore: Object.freeze({ x: 86, z: -10 }),
    lighthouseBridge: Object.freeze({ x: 78.5, z: 19, yaw: 2.706, length: 62 }),
    jungleSnake: Object.freeze({ x: -27, z: 45 })
  }),
  regions: Object.freeze([
    Object.freeze({ id: "aircraft-crash-coast", x: -38, z: -8, radius: 23 }),
    Object.freeze({ id: "survivor-camp", x: -12, z: 22, radius: 26 }),
    Object.freeze({ id: "jungle-interior", x: -5, z: 42, radius: 58 }),
    Object.freeze({ id: "lighthouse-islet", x: 92, z: -10, radius: 28 }),
    Object.freeze({ id: "mainland-shore", x: 0, z: 0, radius: 82 })
  ])
});

export function resolveWorldRegion(x, z) {
  let nearest = null;
  let nearestDistance = Infinity;
  for (const region of WORLD_MAP.regions) {
    const distance = Math.hypot(x - region.x, z - region.z);
    if (distance <= region.radius && distance < nearestDistance) {
      nearest = region.id;
      nearestDistance = distance;
    }
  }
  return nearest || "outer-ocean";
}
