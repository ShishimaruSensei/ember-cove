import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import causticsFragmentShader from "../shaders/caustics.frag.glsl?raw";
import { WORLD_MAP, resolveWorldRegion } from "./WorldMap.js";

const clamp = THREE.MathUtils.clamp;
const smooth = THREE.MathUtils.smoothstep;
const hash = (x, z, seed = 1) => {
  const n = Math.sin(x * 127.1 + z * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
};
const noise = (x, z, scale, seed = 1) => {
  const px = x / scale, pz = z / scale;
  const ix = Math.floor(px), iz = Math.floor(pz);
  const fx = px - ix, fz = pz - iz;
  const ux = fx * fx * (3 - 2 * fx), uz = fz * fz * (3 - 2 * fz);
  return THREE.MathUtils.lerp(
    THREE.MathUtils.lerp(hash(ix, iz, seed), hash(ix + 1, iz, seed), ux),
    THREE.MathUtils.lerp(hash(ix, iz + 1, seed), hash(ix + 1, iz + 1, seed), ux), uz
  );
};
const terrainHeight = (x, z) => {
  const d = Math.sqrt((x * 0.91) ** 2 + (z * 1.02) ** 2);
  const edge = 1 - smooth(61, 91, d);
  const hills = noise(x, z, 30, 4) * 5 + noise(x, z, 12, 8) * 1.8;
  const ridge = Math.max(0, 1 - Math.abs(x + 0.38 * z - 15) / 28) * 15;
  const peak = Math.max(0, 1 - Math.sqrt((x + 19) ** 2 + (z + 28) ** 2) / 34) ** 2 * 18;
  return (1.5 + hills + ridge + peak) * edge - 7.5 * (1 - edge);
};
export const sampleTerrainHeight = terrainHeight;

function makeHeightTexture() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#808080"; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 24000; i++) {
    const value = 82 + Math.random() * 92;
    ctx.fillStyle = `rgb(${value},${value},${value})`;
    const x = Math.random() * 512, y = Math.random() * 512;
    const size = .5 + Math.random() * 3.5;
    ctx.fillRect(x, y, size, size);
  }
  for (let i = 0; i < 150; i++) {
    ctx.strokeStyle = "rgba(35,38,34,.22)"; ctx.lineWidth = .5 + Math.random() * 1.4;
    ctx.beginPath(); const x = Math.random() * 512, y = Math.random() * 512;
    ctx.moveTo(x, y); ctx.lineTo(x + Math.random() * 26 - 13, y + 8 + Math.random() * 32); ctx.stroke();
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function makeCanvasTexture(THREE, kind) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const ctx = canvas.getContext("2d");
  const palettes = {
    ground: ["#4e5843", "#697052", "#303d32", "#82785b"],
    plaster: ["#b9a88a", "#d0c1a2", "#8f806a", "#c7b596"],
    stone: ["#555b54", "#77776a", "#343b39", "#8a8372"],
    roof: ["#343e3b", "#4b5149", "#252f30", "#626053"],
    sand: ["#a99875", "#c2b28d", "#85795f", "#d0c19a"]
  };
  const colors = palettes[kind];
  ctx.fillStyle = colors[0]; ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 17000; i++) {
    const x = Math.random() * 512, y = Math.random() * 512;
    ctx.globalAlpha = 0.08 + Math.random() * 0.22;
    ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    const s = kind === "ground" ? 1 + Math.random() * 5 : 1 + Math.random() * 3;
    ctx.fillRect(x, y, s, s);
  }
  if (kind === "plaster" || kind === "stone") {
    for (let i = 0; i < 90; i++) {
      ctx.globalAlpha = 0.07; ctx.strokeStyle = "#171c19"; ctx.lineWidth = 1 + Math.random() * 2;
      ctx.beginPath(); const x = Math.random() * 512, y = Math.random() * 512;
      ctx.moveTo(x, y); ctx.lineTo(x + Math.random() * 22 - 11, y + 12 + Math.random() * 35); ctx.stroke();
    }
  }
  ctx.globalAlpha = 1;
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.anisotropy = 4;
  return texture;
}

export class CellWorld {
  constructor(THREE, scene, renderer) {
    this.THREE = THREE; this.scene = scene; this.renderer = renderer;
    this.cells = new Map(); this.cellSize = WORLD_MAP.cellSize; this.clock = 0;
    this.tmp = new THREE.Vector3();
    this.materials = this.createMaterials();
    this.build();
  }

  createMaterials() {
    const T = this.THREE;
    const groundMap = makeCanvasTexture(T, "ground"); groundMap.repeat.set(12, 12);
    const plasterMap = makeCanvasTexture(T, "plaster"); plasterMap.repeat.set(2, 2);
    const stoneMap = makeCanvasTexture(T, "stone"); stoneMap.repeat.set(3, 3);
    const roofMap = makeCanvasTexture(T, "roof"); roofMap.repeat.set(2, 2);
    const sandMap = makeCanvasTexture(T, "sand"); sandMap.repeat.set(8, 8);
    const plasterHeight = makeHeightTexture(); plasterHeight.repeat.set(2, 2);
    const stoneHeight = makeHeightTexture(); stoneHeight.repeat.set(3, 3);
    const roofHeight = makeHeightTexture(); roofHeight.repeat.set(2, 2);
    return {
      ground: new T.MeshStandardMaterial({ map: groundMap, color: "#a0a18a", roughness: 1 }),
      sand: new T.MeshStandardMaterial({ map: sandMap, color: "#ffffff", roughness: .97, vertexColors: true, side: T.DoubleSide }),
      grass: new T.MeshStandardMaterial({ color: "#52664a", roughness: 1 }),
      darkGrass: new T.MeshStandardMaterial({ color: "#344b3b", roughness: 1 }),
      leaf: new T.MeshStandardMaterial({ color: "#365844", roughness: .94 }),
      leafLight: new T.MeshStandardMaterial({ color: "#637653", roughness: .9 }),
      bark: new T.MeshStandardMaterial({ color: "#554537", roughness: 1 }),
      plaster: new T.MeshStandardMaterial({ map: plasterMap, bumpMap: plasterHeight, bumpScale: .075, roughness: .93 }),
      stone: new T.MeshStandardMaterial({ map: stoneMap, bumpMap: stoneHeight, bumpScale: .14, roughness: 1 }),
      roof: new T.MeshStandardMaterial({ map: roofMap, bumpMap: roofHeight, bumpScale: .045, roughness: .88 }),
      wood: new T.MeshStandardMaterial({ color: "#6a4c32", roughness: .9 }),
      woodDark: new T.MeshStandardMaterial({ color: "#392f26", roughness: .92 }),
      metal: new T.MeshStandardMaterial({ color: "#59645f", metalness: .72, roughness: .38 }),
      rust: new T.MeshStandardMaterial({ color: "#80513b", metalness: .58, roughness: .72 }),
      glass: new T.MeshStandardMaterial({ color: "#8eaaa5", metalness: .3, roughness: .12, transparent: true, opacity: .58 }),
      linen: new T.MeshStandardMaterial({ color: "#b6a78a", roughness: 1, side: T.DoubleSide }),
      waterBed: new T.MeshStandardMaterial({ color: "#385d58", roughness: .82 })
    };
  }

  cellKey(x, z) { return `${Math.floor(x / this.cellSize)},${Math.floor(z / this.cellSize)}`; }
  cellAt(x, z) {
    const key = this.cellKey(x, z);
    if (!this.cells.has(key)) {
      const group = new this.THREE.Group(); group.name = `WorldCell:${key}`;
      group.userData.cellKey = key; group.userData.region = resolveWorldRegion(x, z); this.scene.add(group);
      this.cells.set(key, { group, x: Math.floor(x / this.cellSize), z: Math.floor(z / this.cellSize), region: group.userData.region, always: false });
    }
    return this.cells.get(key).group;
  }
  add(mesh, x, z) { this.cellAt(x, z).add(mesh); return mesh; }

  build() {
    this.buildTerrain();
    this.buildShoreAndCliffs();
    this.buildArchitecture();
    this.buildVegetation();
    this.buildCampLife();
    this.buildWildlife();
    this.buildWreck();
    this.buildWaterDetails();
    this.buildAtmosphere();
    this.buildHiddenBunker();
    this.buildAncientCave();
  }

  buildHiddenBunker() {
    const T = this.THREE;
    const bunker = new T.Group();
    bunker.name = "Hidden lighthouse bunker · accessible underground keeper refuge";
    // A complete, enclosed concrete chamber with an open entry vestibule.
    this.box(bunker, "Bunker poured concrete floor", [15.4, .42, 11.4], [0, -.22, 0], this.materials.stone, .08);
    this.box(bunker, "Bunker rear concrete wall", [15.4, 5.2, .42], [0, 2.38, -5.7], this.materials.stone, .06);
    this.box(bunker, "Bunker port concrete wall", [.42, 5.2, 11.4], [-7.7, 2.38, 0], this.materials.stone, .06);
    this.box(bunker, "Bunker starboard concrete wall", [.42, 5.2, 11.4], [7.7, 2.38, 0], this.materials.stone, .06);
    this.box(bunker, "Bunker entry wall left pier", [4.4, 5.2, .42], [-5.5, 2.38, 5.7], this.materials.stone, .06);
    this.box(bunker, "Bunker entry wall right pier", [4.4, 5.2, .42], [5.5, 2.38, 5.7], this.materials.stone, .06);
    this.box(bunker, "Bunker reinforced ceiling", [15.4, .38, 11.4], [0, 5.15, 0], this.materials.stone, .06);
    for (let x = -6.5; x <= 6.5; x += 3.25) {
      this.box(bunker, "Riveted ceiling cross girder", [.22, .3, 11], [x, 4.87, 0], this.materials.metal, .025);
      for (const z of [-4.8, 4.8]) {
        const bolt = this.cylinder(bunker, "Girder bolt head", .07, .07, .04, [x, 4.68, z], this.materials.rust, 8);
        bolt.rotation.x = Math.PI / 2;
      }
    }
    // A framed steel entry and a heavy open door leaf folded against the wall.
    this.box(bunker, "Entry steel lintel", [7.4, .22, .28], [0, 4.95, 5.53], this.materials.metal);
    for (const x of [-3.25, 3.25]) this.box(bunker, "Entry steel jamb", [.22, 4.8, .28], [x, 2.5, 5.53], this.materials.metal);
    const openDoor = this.box(bunker, "Open bunker pressure door", [.16, 4.2, 2.9], [-3.35, 2.2, 3.95], this.materials.rust, .035);
    openDoor.rotation.y = -.08;
    for (let y = .55; y < 4.2; y += .62) this.box(bunker, "Pressure door locking bar", [.12, .12, 2.65], [-3.25, y, 3.92], this.materials.metal, .018);
    // Floor drainage, cable conduit and weathered service pipes.
    this.box(bunker, "Recessed floor drain", [2.2, .035, .12], [0, .012, -4.9], this.materials.metal, .01);
    for (const x of [-6.95, 6.95]) {
      const pipe = this.cylinder(bunker, "Wall-mounted service pipe", .105, .105, 9.8, [x, 3.05, 0], this.materials.rust, 10);
      pipe.rotation.x = Math.PI / 2;
      for (const z of [-3.5, 0, 3.5]) this.box(bunker, "Pipe retaining clamp", [.2, .3, .12], [x, 3.05, z], this.materials.metal);
    }
    // Keeper's map table: separate legs, timber top, chart, compass and task lamp.
    const table = new T.Group(); table.name = "Keeper's navigation and maintenance table";
    this.box(table, "Map table timber top", [4.2, .2, 2.5], [0, 1.55, 0], this.materials.wood);
    for (const x of [-1.85, 1.85]) for (const z of [-1, 1]) this.box(table, "Map table turned leg", [.16, 1.5, .16], [x, .78, z], this.materials.woodDark);
    const chart = this.box(table, "Faded nautical chart", [3.55, .025, 1.95], [0, 1.67, 0], this.materials.linen, .01);
    chart.rotation.y = -.06;
    const compass = this.cylinder(table, "Brass navigation compass", .24, .24, .07, [1.35, 1.72, -.55], this.materials.rust, 16);
    this.cylinder(table, "Compass glass", .19, .19, .025, [1.35, 1.77, -.55], this.materials.glass, 16);
    bunker.add(table); table.position.set(-1.3, 0, -1.8);
    // Shelving and supplies tell the story of a refuge maintained for years.
    for (const x of [-6.45, 6.45]) {
      for (const y of [1.2, 2.55, 3.9]) this.box(bunker, "Bolted steel storage shelf", [.72, .12, 3.7], [x, y, -1.2], this.materials.metal, .025);
      for (let i = 0; i < 5; i++) {
        const crate = this.box(bunker, "Numbered supply crate", [.55, .55, .58], [x, .55 + (i % 2) * .62, -2.4 + i * .72], i % 2 ? this.materials.wood : this.materials.woodDark);
        crate.rotation.y = (i % 2 ? 1 : -1) * .04;
      }
    }
    this.box(bunker, "Folded emergency cot frame", [2.6, .12, .82], [-4.7, .65, 1.9], this.materials.metal);
    this.box(bunker, "Worn canvas cot mattress", [2.5, .18, .76], [-4.7, .8, 1.9], this.materials.linen);
    this.box(bunker, "Rolled blanket", [1.35, .24, .42], [-4.9, 1.02, 1.9], this.materials.wood);
    // A sealed lower bulkhead and ladder hint at a deeper, not-yet-opened level.
    this.box(bunker, "Sealed lower-level bulkhead frame", [3.5, .18, 2.8], [1.7, .04, -3.7], this.materials.metal);
    this.box(bunker, "Sealed lower-level hatch", [3.15, .12, 2.45], [1.7, .16, -3.7], this.materials.rust);
    const wheel = this.cylinder(bunker, "Lower hatch locking wheel", .42, .42, .12, [1.7, .28, -3.7], this.materials.metal, 12);
    wheel.rotation.x = Math.PI / 2;
    for (let i = 0; i < 6; i++) {
      const a = i / 6 * Math.PI * 2;
      const spoke = this.box(bunker, "Hatch wheel spoke", [.08, .08, .42], [1.7 + Math.cos(a) * .22, .35, -3.7 + Math.sin(a) * .22], this.materials.metal);
      spoke.rotation.y = -a;
    }
    this.box(bunker, "Bulkhead warning stencil plate", [2.2, .72, .08], [1.7, 1.1, -5.42], this.materials.woodDark);
    // Warm task lamps and a restrained red warning lamp give the space depth.
    const lampMat = new T.MeshStandardMaterial({ color: "#ffd29a", emissive: "#ff9d4a", emissiveIntensity: 2.1, roughness: .28 });
    for (const x of [-4.5, 0, 4.5]) {
      this.box(bunker, "Caged ceiling utility lamp housing", [.8, .18, .42], [x, 4.62, -.2], this.materials.metal);
      const lamp = new T.Mesh(new T.BoxGeometry(.52, .07, .25), lampMat); lamp.position.set(x, 4.48, -.2); bunker.add(lamp);
      const light = new T.PointLight("#ffc58d", 7, 8, 2); light.position.set(x, 4.25, -.2); bunker.add(light);
    }
    const warning = new T.Mesh(new T.SphereGeometry(.16, 10, 8), new T.MeshStandardMaterial({ color: "#b33c2d", emissive: "#f04432", emissiveIntensity: 1.6 }));
    warning.position.set(6.9, 4.25, 4.8); bunker.add(warning);
    const redLight = new T.PointLight("#d94a32", 3, 5, 2); redLight.position.copy(warning.position); bunker.add(redLight);
    bunker.position.set(140, 0, -15);
    this.add(bunker, 140, -15);

    // Surface access is cut into the keeper's rock shelf beside the tower.
    const entrance = new T.Group();
    entrance.name = "Lighthouse rock-cut bunker entrance · open pressure doorway";
    this.box(entrance, "Rock-cut entrance left pier", [1.15, 4.3, 1.45], [-2.05, 2.05, 0], this.materials.stone, .08);
    this.box(entrance, "Rock-cut entrance right pier", [1.15, 4.3, 1.45], [2.05, 2.05, 0], this.materials.stone, .08);
    this.box(entrance, "Rock-cut entrance lintel", [5.2, 1.05, 1.5], [0, 4.05, 0], this.materials.stone, .08);
    this.box(entrance, "Recessed dark entrance throat", [2.85, 3.35, .16], [0, 1.85, -.68], this.materials.woodDark, .02);
    const pressureDoor = this.box(entrance, "Bunker pressure door · left open", [.16, 3.25, 2.5], [-1.55, 1.72, -.45], this.materials.rust, .035);
    pressureDoor.rotation.y = -.16;
    for (const y of [.55, 1.35, 2.15, 2.95]) this.box(entrance, "Entrance door locking rib", [.12, .1, 2.25], [-1.48, y, -.42], this.materials.metal, .015);
    for (let i = 0; i < 4; i++) {
      const tread = this.box(entrance, "Worn descending basalt entry step", [3.6, .22, .62], [0, .78 - i * .19, .65 + i * .62], this.materials.stone, .035);
      tread.rotation.x = .03;
    }
    this.box(entrance, "Keeper bunker identification plaque", [1.55, .62, .1], [0, 3.12, .78], this.materials.metal, .025);
    const entryLampMat = new T.MeshStandardMaterial({ color: "#ffd39a", emissive: "#ff9f52", emissiveIntensity: 1.7 });
    const entryLamp = new T.Mesh(new T.SphereGeometry(.13, 10, 8), entryLampMat);
    entryLamp.position.set(2.3, 3.45, .82); entrance.add(entryLamp);
    const entryLight = new T.PointLight("#ffb66f", 4, 7, 2); entryLight.position.copy(entryLamp.position); entrance.add(entryLight);
    entrance.position.set(103, .95, -9);
    entrance.rotation.y = -.18;
    this.add(entrance, 103, -9);
  }

  buildAncientCave() {
    const T = this.THREE;
    const sx = 13, sz = 54, sy = terrainHeight(sx, sz);
    const ruins = new T.Group();
    ruins.name = "Jungle ruins · collapsed sanctuary and cave threshold";
    // A weather-worn processional approach with displaced flagstones.
    for (let i = 0; i < 9; i++) {
      const x = (i % 3 - 1) * 2.2 + (hash(i, 3) - .5) * .28;
      const z = 7 - Math.floor(i / 3) * 2.25;
      const slab = this.box(ruins, "Ancient processional flagstone", [1.85, .22, 1.75], [x, -.06 + hash(i, 4) * .04, z], this.materials.stone, .055);
      slab.rotation.y = (hash(i, 5) - .5) * .12;
    }
    // Broken colonnade; every shaft is a separate piece with missing sections.
    for (const side of [-1, 1]) for (let i = 0; i < 3; i++) {
      const x = side * (4.2 + (i % 2) * .18), z = 4.2 - i * 3.7;
      this.cylinder(ruins, "Ruined sanctuary column drum", .52, .58, 1.2, [x, .62, z], this.materials.stone, 10);
      if (i !== 1) {
        const shaft = this.cylinder(ruins, "Weathered carved column shaft", .43, .52, 2.8, [x, 2.58, z], this.materials.stone, 10);
        shaft.rotation.z = (hash(i, side + 5) - .5) * .12;
        this.cylinder(ruins, "Carved lotus column capital", .7, .5, .42, [x, 4.18, z], this.materials.stone, 10);
      } else {
        const fallen = this.cylinder(ruins, "Fallen column across leaf litter", .43, .48, 3.8, [x + side * .8, .62, z - .6], this.materials.stone, 10);
        fallen.rotation.z = Math.PI / 2.2;
      }
    }
    const lintel = this.box(ruins, "Cracked sanctuary lintel", [9.8, .72, 1.05], [0, 5.05, -3.4], this.materials.stone, .09);
    lintel.rotation.z = -.035;
    // Entrance arch is thick masonry around a deliberately dark, walkable mouth.
    this.box(ruins, "Cave entrance left cheek", [1.05, 4.8, 1.25], [-2.35, 2.25, -6.1], this.materials.stone, .1);
    this.box(ruins, "Cave entrance right cheek", [1.05, 4.8, 1.25], [2.35, 2.25, -6.1], this.materials.stone, .1);
    this.box(ruins, "Cave entrance crown stone", [5.7, 1.15, 1.4], [0, 4.55, -6.1], this.materials.stone, .1);
    this.box(ruins, "Cave mouth darkness", [3.55, 3.35, .12], [0, 1.85, -6.68], this.materials.woodDark, .025);
    // A toppled carved guardian and a fractured offering plinth make the site feel abandoned.
    const guardian = new T.Group(); guardian.name = "Broken guardian statue";
    this.box(guardian, "Guardian plinth", [2.2, .55, 1.8], [0, .28, 0], this.materials.stone);
    const torso = new T.Mesh(new T.SphereGeometry(.78, 12, 10), this.materials.stone);
    torso.scale.set(.8, 1.25, .62); torso.position.set(.35, 1.15, .05); guardian.add(torso);
    const head = new T.Mesh(new T.SphereGeometry(.48, 12, 10), this.materials.stone);
    head.position.set(1.2, 1.72, .1); guardian.add(head);
    guardian.position.set(-5.2, -.05, 1.1); guardian.rotation.z = -.5; ruins.add(guardian);
    this.box(ruins, "Offering altar with chipped rim", [2.8, .55, 1.6], [5.4, .35, -1.8], this.materials.stone, .07);
    this.box(ruins, "Altar inset dark stone", [2.1, .08, 1.05], [5.4, .67, -1.8], this.materials.woodDark, .025);
    // Vines and exposed roots reclaim the stonework.
    for (let i = 0; i < 12; i++) {
      const x = -4.5 + hash(i, 7) * 9, z = -5.5 + hash(i, 8) * 8;
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(x, 4.8, z), new T.Vector3(x + .35, 3.3, z + .2),
        new T.Vector3(x - .2, 1.8, z + .45), new T.Vector3(x + .55, .18, z + .7)
      ]);
      const vine = new T.Mesh(new T.TubeGeometry(curve, 16, .055, 5, false), this.materials.leaf);
      ruins.add(vine);
    }
    ruins.position.set(sx, sy, sz);
    ruins.rotation.y = .12;
    this.add(ruins, sx, sz);

    // The cave is a separate walkable chamber. Its thick rock shell, ceiling ribs,
    // stalactites, roots, shallow water and ritual remains are individually authored.
    const cave = new T.Group();
    cave.name = "Ancient underground sanctuary · flooded cavern and serpent shrine";
    const floor = new T.Mesh(new T.CylinderGeometry(10.5, 11.5, .7, 20), this.materials.stone);
    floor.scale.set(1, 1, .76); floor.position.set(0, -.35, 0); cave.add(floor);
    for (const x of [-9.2, 9.2]) {
      const wall = this.box(cave, "Cavern rough-hewn side wall", [1.2, 7.5, 15], [x, 3.25, 0], this.materials.stone, .12);
      wall.rotation.z = x < 0 ? -.06 : .06;
    }
    this.box(cave, "Cavern rear rock face", [18.5, 7.5, 1.1], [0, 3.25, -7.25], this.materials.stone, .12);
    this.box(cave, "Cavern entrance rock lintel", [7.2, 1.25, 1.2], [0, 5.85, 7.1], this.materials.stone, .12);
    // Ceiling is a faceted rock canopy rather than a flat plane.
    const ceiling = new T.Mesh(new T.DodecahedronGeometry(1, 2), this.materials.stone);
    ceiling.scale.set(10.2, 3.0, 8.6); ceiling.position.set(0, 7.0, -.1); cave.add(ceiling);
    for (let i = 0; i < 18; i++) {
      const x = -8 + hash(i, 11) * 16, z = -5.8 + hash(i, 12) * 11;
      const length = .8 + hash(i, 13) * 1.9;
      const spike = new T.Mesh(new T.ConeGeometry(.16 + hash(i, 14) * .22, length, 6), this.materials.stone);
      spike.position.set(x, 5.35 + hash(i, 15) * .8, z); spike.rotation.z = (hash(i, 16) - .5) * .2; cave.add(spike);
    }
    for (const x of [-6.8, -3.4, 3.4, 6.8]) {
      const column = this.cylinder(cave, "Ancient carved cavern pillar", .48, .62, 5.1, [x, 2.2, -1.5], this.materials.stone, 10);
      for (const y of [.35, 1.25, 3.1, 4.7]) this.cylinder(cave, "Pillar carved ring", .66, .66, .16, [x, y, -1.5], this.materials.woodDark, 10);
    }
    // Broken stone causeway and shallow reflective pool.
    for (let i = 0; i < 7; i++) {
      const slab = this.box(cave, "Sunken sanctuary stepping stone", [1.5, .2, 1.1], [(i % 2 ? 1 : -1) * .8, -.02, 4.8 - i * 1.25], this.materials.stone, .04);
      slab.rotation.y = (hash(i, 17) - .5) * .18;
    }
    const poolMat = new T.MeshStandardMaterial({ color: "#244e4d", roughness: .18, metalness: .2, transparent: true, opacity: .78 });
    const pool = new T.Mesh(new T.CircleGeometry(2.7, 32), poolMat);
    pool.rotation.x = -Math.PI / 2; pool.position.set(-5.1, .035, 2.2); cave.add(pool);
    // Shrine and evidence of a hurried flight: carved tablet, bones and abandoned offerings.
    this.box(cave, "Serpent shrine plinth", [3.8, .7, 2.6], [0, .35, -4.2], this.materials.stone, .08);
    this.box(cave, "Black basalt altar slab", [3.1, .22, 2.1], [0, .82, -4.2], this.materials.woodDark, .045);
    this.box(cave, "Ancient inscribed tablet", [1.25, 2.2, .16], [0, 2.05, -5.35], this.materials.stone, .04);
    for (let i = 0; i < 7; i++) {
      const groove = this.box(cave, "Tablet incised glyph", [.075, .25 + (i % 3) * .12, .025], [-.38 + (i % 3) * .36, 2.05 + (i % 2) * .24, -5.24], this.materials.woodDark, .01);
      groove.rotation.z = (i % 2 ? .35 : -.25);
    }
    for (let i = 0; i < 8; i++) {
      const bone = new T.Mesh(new T.CylinderGeometry(.055, .075, .85 + hash(i, 18) * .55, 7), this.materials.linen);
      bone.position.set(-6 + hash(i, 19) * 3, .18, -1.5 + hash(i, 20) * 5);
      bone.rotation.set(hash(i, 21) * .4, hash(i, 22), hash(i, 23) * .5); cave.add(bone);
      const joint = new T.Mesh(new T.SphereGeometry(.11, 8, 6), this.materials.linen);
      joint.position.copy(bone.position).add(new T.Vector3(.35, .02, .08)); cave.add(joint);
    }
    for (let i = 0; i < 5; i++) {
      const jar = new T.Mesh(new T.CylinderGeometry(.18, .25, .55, 9), this.materials.wood);
      jar.position.set(4.8 + i * .42, .32, -3.2 + (i % 2) * .4); jar.rotation.z = (i - 2) * .05; cave.add(jar);
    }
    const caveLightMat = new T.MeshStandardMaterial({ color: "#f0a95e", emissive: "#a94b1c", emissiveIntensity: 1.6 });
    for (const [x, z] of [[-6, 3], [6, 3], [0, -2]]) {
      const lamp = new T.Mesh(new T.SphereGeometry(.16, 10, 8), caveLightMat); lamp.position.set(x, 3.7, z); cave.add(lamp);
      const light = new T.PointLight("#d9854d", 5.5, 9, 2); light.position.set(x, 3.45, z); cave.add(light);
    }
    // A cave serpent lies across the shrine approach; the player can approach and inspect.
    const snake = new T.Group(); snake.name = "Cavern serpent · raised head encounter";
    const snakePoints = [];
    for (let i = 0; i <= 52; i++) {
      const t = i / 52, a = t * Math.PI * 3.4;
      const radius = .32 + t * .85;
      snakePoints.push(new T.Vector3(Math.cos(a) * radius, .18 + Math.sin(t * Math.PI) * .12, Math.sin(a) * radius));
    }
    const snakeBody = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(snakePoints), 130, .2, 9, false), new T.MeshStandardMaterial({ color: "#465c3e", roughness: .82 }));
    snake.add(snakeBody);
    const snakeHead = new T.Mesh(new T.SphereGeometry(.29, 14, 10), new T.MeshStandardMaterial({ color: "#596a43", roughness: .72 }));
    snakeHead.scale.set(1.3, .7, .82); snakeHead.position.set(1.18, .36, 0); snake.add(snakeHead);
    for (const side of [-1, 1]) {
      const eye = new T.Mesh(new T.SphereGeometry(.06, 10, 8), new T.MeshStandardMaterial({ color: "#d6b65e", roughness: .3 }));
      eye.position.set(1.28, .47, side * .2); snake.add(eye);
      const pupil = new T.Mesh(new T.SphereGeometry(.025, 8, 6), this.materials.woodDark);
      pupil.position.set(1.33, .48, side * .245); snake.add(pupil);
    }
    snake.position.set(1.8, 0, -.6); snake.rotation.y = -.25; cave.add(snake);
    this.caveSnake = { group: snake, head: snakeHead };
    cave.position.set(150, 0, 60);
    this.add(cave, 150, 60);
  }

  buildTerrain() {
    const T = this.THREE, size = 180, segments = 180;
    const geo = new T.PlaneGeometry(size, size, segments, segments);
    geo.rotateX(-Math.PI / 2);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, terrainHeight(x, z));
    }
    geo.computeVertexNormals();
    const terrain = new T.Mesh(geo, this.materials.ground);
    terrain.name = "Authored island terrain · 180m heightfield";
    terrain.receiveShadow = true; terrain.castShadow = true;
    this.add(terrain, 0, 0);

    const underGeo = new T.PlaneGeometry(250, 250, 1, 1); underGeo.rotateX(-Math.PI / 2);
    const bed = new T.Mesh(underGeo, this.materials.waterBed); bed.position.y = -8.1;
    bed.receiveShadow = true; this.add(bed, 0, 0);

    // Exposed geological strata wrap the island's eroded outer shelf.
    const strataMat = this.materials.stone;
    for (let i = 0; i < 84; i++) {
      const a = i / 84 * Math.PI * 2, r = 68 + hash(i, 3) * 8;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const h = terrainHeight(x, z);
      const rock = new T.Mesh(new T.DodecahedronGeometry(1, 1), strataMat);
      rock.position.set(x, -1.4 + h * .48, z);
      rock.scale.set(3.2 + hash(i, 9) * 4, 2.5 + hash(i, 5) * 5, 3 + hash(i, 2) * 4);
      rock.rotation.set(hash(i, 1), a, hash(i, 6) * .4);
      rock.castShadow = true; rock.receiveShadow = true;
      this.add(rock, x, z);
    }
  }

  buildShoreAndCliffs() {
    const T = this.THREE;
    // A contoured sand shelf follows the terrain instead of using a flat circular decal.
    const beachGeo = new T.BufferGeometry();
    const beachPositions = [], beachUvs = [], beachColors = [], beachIndices = [];
    const radialSteps = 5, segments = 160;
    const drySand = new T.Color("#c4b18a"), wetSand = new T.Color("#6c705f");
    for (let ring = 0; ring <= radialSteps; ring++) {
      const t = ring / radialSteps;
      const radius = 59 + t * 18;
      for (let i = 0; i <= segments; i++) {
        const a = i / segments * Math.PI * 2;
        const x = Math.cos(a) * radius, z = Math.sin(a) * radius;
        beachPositions.push(x, terrainHeight(x, z) + .045, z);
        beachUvs.push(x / 9, z / 9);
        const color = drySand.clone().lerp(wetSand, smooth(.28, .96, t));
        beachColors.push(color.r, color.g, color.b);
        if (ring < radialSteps && i < segments) {
          const a0 = ring * (segments + 1) + i, b0 = a0 + segments + 1;
          beachIndices.push(a0, a0 + 1, b0, b0, a0 + 1, b0 + 1);
        }
      }
    }
    beachGeo.setAttribute("position", new T.Float32BufferAttribute(beachPositions, 3));
    beachGeo.setAttribute("uv", new T.Float32BufferAttribute(beachUvs, 2));
    beachGeo.setAttribute("color", new T.Float32BufferAttribute(beachColors, 3));
    beachGeo.setIndex(beachIndices); beachGeo.computeVertexNormals();
    const beach = new T.Mesh(beachGeo, this.materials.sand);
    beach.name = "Contoured island beach · dry-to-wet sand transition";
    beach.receiveShadow = true; this.add(beach, 0, 0);
    for (let i = 0; i < 34; i++) {
      const a = i / 34 * Math.PI * 2;
      const x = Math.cos(a) * 76, z = Math.sin(a) * 76;
      const h = terrainHeight(x, z);
      for (let j = 0; j < 3; j++) {
        const boulder = new T.Mesh(new T.IcosahedronGeometry(1, 1), this.materials.stone);
        boulder.position.set(x + Math.cos(a + j) * 2.4, h - .6 + j * .1, z + Math.sin(a + j) * 2.4);
        boulder.scale.set(2.5 + hash(i, j) * 3, 1.2 + hash(j, i) * 1.7, 2.1 + hash(i + j, 7) * 2);
        boulder.rotation.set(hash(i, j) * .4, a, hash(j, i) * .3);
        boulder.castShadow = true; boulder.receiveShadow = true;
        this.add(boulder, x, z);
      }
    }
    // A stepped volcanic ridge behind the survivor camp.
    for (let i = 0; i < 12; i++) {
      const x = -40 + i * 5.4, z = -36 + Math.sin(i * .7) * 7;
      const peak = new T.Mesh(new T.ConeGeometry(7 + hash(i, 1) * 5, 15 + hash(i, 4) * 13, 7, 2), this.materials.stone);
      peak.position.set(x, terrainHeight(x, z) + 4, z); peak.rotation.z = (hash(i, 9) - .5) * .18;
      peak.castShadow = true; peak.receiveShadow = true; this.add(peak, x, z);
    }
  }

  box(parent, name, size, pos, material, bevel = .045) {
    const T = this.THREE;
    const radius = Math.min(bevel, Math.min(...size) * .44);
    const geometry = bevel ? new RoundedBoxGeometry(...size, 2, radius) : new T.BoxGeometry(...size);
    const mesh = new T.Mesh(geometry, material);
    mesh.name = name; mesh.position.set(...pos);
    mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
    return mesh;
  }

  cylinder(parent, name, r1, r2, h, pos, material, segments = 12) {
    const mesh = new this.THREE.Mesh(new this.THREE.CylinderGeometry(r1, r2, h, segments), material);
    mesh.name = name; mesh.position.set(...pos); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh);
    return mesh;
  }

  makeGableRoof(parent, x, y, z, width, depth, height) {
    const T = this.THREE;
    const ridge = this.box(parent, "Roof ridge beam", [width + .5, .22, .22], [x, y + height, z], this.materials.woodDark);
    ridge.rotation.z = 0;
    for (const side of [-1, 1]) {
      const panel = this.box(parent, "Separate pitched roof plane", [width + .8, .22, Math.sqrt(depth * depth + height * height)], [x, y + height * .5, z + side * depth * .25], this.materials.roof);
      panel.rotation.x = side * Math.atan2(height, depth);
      const fascia = this.box(parent, "Roof fascia", [width + .9, .32, .18], [x, y + .05, z + side * depth * .5], this.materials.woodDark);
      fascia.rotation.x = side * Math.atan2(height, depth);
    }
    return ridge;
  }

  buildArchitecture() {
    const T = this.THREE;
    // Lighthouse island: a tapering masonry tower with real wall thickness cues,
    // stone courses, buttresses, lantern gallery, metal framing and weathered roof.
    const { x: lx, z: lz } = WORLD_MAP.landmarks.lighthouseIslet; const ly = 2.8;
    const lighthouseIsland = new T.Group(); lighthouseIsland.name = "Separate lighthouse islet · exposed basalt shelf";
    const isletCore = new T.Mesh(new T.DodecahedronGeometry(1, 2), this.materials.stone);
    isletCore.scale.set(13, 4.2, 11); isletCore.position.set(lx, -1.25, lz); isletCore.castShadow = true; isletCore.receiveShadow = true; lighthouseIsland.add(isletCore);
    for (let i = 0; i < 18; i++) {
      const a = i / 18 * Math.PI * 2, rock = new T.Mesh(new T.IcosahedronGeometry(1, 1), this.materials.stone);
      rock.position.set(lx + Math.cos(a) * (9 + hash(i, 2) * 3), -1.7 + hash(i, 3) * 1.2, lz + Math.sin(a) * (8 + hash(i, 4) * 3));
      rock.scale.set(2.4 + hash(i, 5) * 2, 1.8 + hash(i, 6) * 2, 2.2 + hash(i, 7) * 2); rock.castShadow = true; lighthouseIsland.add(rock);
    }
    this.add(lighthouseIsland, lx, lz);
    const lighthouse = new T.Group(); lighthouse.name = "Lighthouse · masonry tower and lantern room";
    this.cylinder(lighthouse, "Octagonal lighthouse foundation", 5.2, 5.8, 1.6, [0, .8, 0], this.materials.stone, 8);
    this.cylinder(lighthouse, "Tapered lighthouse shaft", 3.25, 4.4, 22, [0, 12, 0], this.materials.plaster, 12);
    for (let y = 3; y < 22; y += 3.2) this.cylinder(lighthouse, "Masonry belt course", 4.05 - y * .035, 4.15 - y * .035, .24, [0, y, 0], this.materials.stone, 12);
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2 + Math.PI / 4;
      const buttress = new T.Mesh(new T.BoxGeometry(.9, 7, 1.2), this.materials.stone);
      buttress.position.set(Math.cos(a) * 3.35, 4.2, Math.sin(a) * 3.35); buttress.rotation.y = -a;
      lighthouse.add(buttress);
    }
    for (let y = 5; y < 19; y += 5) {
      const window = new T.Mesh(new T.BoxGeometry(.7, 1.7, .18), this.materials.woodDark);
      window.position.set(0, y, 3.55 - y * .018); lighthouse.add(window);
      const inset = new T.Mesh(new T.BoxGeometry(.46, 1.35, .08), this.materials.glass);
      inset.position.set(0, y, 3.67 - y * .018); lighthouse.add(inset);
    }
    this.cylinder(lighthouse, "Lantern gallery stone balcony", 4.6, 4.6, .5, [0, 23.1, 0], this.materials.stone, 12);
    this.cylinder(lighthouse, "Lantern lower metal ring", 3.7, 3.7, .32, [0, 23.7, 0], this.materials.metal, 12);
    const lantern = this.box(lighthouse, "Lantern glazing core", [5.6, 3.3, 5.6], [0, 25.4, 0], this.materials.glass);
    const frame = new T.Group();
    for (let i = 0; i < 4; i++) {
      const a = i * Math.PI / 2;
      const mullion = this.box(frame, "Lantern iron mullion", [.16, 3.4, 5.7], [Math.sin(a) * 2.72, 25.4, Math.cos(a) * 2.72], this.materials.metal);
      mullion.rotation.y = a;
    }
    lighthouse.add(frame);
    this.cylinder(lighthouse, "Lantern roof eave", 3.5, 3.9, .35, [0, 27.2, 0], this.materials.woodDark, 12);
    const roof = new T.Mesh(new T.ConeGeometry(3.8, 3.6, 12), this.materials.roof);
    roof.position.y = 29.1; roof.castShadow = true; lighthouse.add(roof);
    const beaconCore = new T.Mesh(new T.SphereGeometry(.42, 12, 10), new T.MeshStandardMaterial({ color: "#ffd6a0", emissive: "#ffb15f", emissiveIntensity: 2.8, roughness: .24 }));
    beaconCore.position.set(0, 25.4, 0); lighthouse.add(beaconCore);
    const beacon = new T.PointLight("#f4c88a", 38, 110, 2); beacon.position.set(0, 25.4, 0); lighthouse.add(beacon); this.beaconLight = beacon; this.beaconCore = beaconCore;
    const towerSite = WORLD_MAP.landmarks.lighthouseTower;
    lighthouse.position.set(towerSite.x, ly, towerSite.z); lighthouse.rotation.y = .18;
    this.add(lighthouse, towerSite.x, towerSite.z);

    // Six individually modelled timber-and-stone steps raise the causeway onto the islet shelf.
    const bridgeSite = WORLD_MAP.landmarks.lighthouseBridge;
    const entryX = bridgeSite.x + Math.sin(bridgeSite.yaw) * bridgeSite.length * .5;
    const entryZ = bridgeSite.z + Math.cos(bridgeSite.yaw) * bridgeSite.length * .5;
    const stair = new T.Group(); stair.name = "Lighthouse islet access · six-step landing";
    stair.position.set(entryX, 0, entryZ); stair.rotation.y = bridgeSite.yaw;
    for (let i = 0; i < 6; i++) {
      const step = this.box(stair, "Cut basalt stair with timber nosing", [5.3, .42, 1.18], [0, .56 + i * .42, .55 + i * 1.02], this.materials.stone);
      const nosing = this.box(stair, "Worn timber stair nosing", [5.34, .09, .12], [0, .77 + i * .42, .02 + i * 1.02], this.materials.woodDark);
    }
    this.add(stair, entryX, entryZ);

    // Weathered timber-and-plaster survivor lodge: layered sill, frame, openings,
    // separate shutters, rafters, roof boards and stone chimney.
    const { x: hx, z: hz } = WORLD_MAP.landmarks.survivorLodge; const hy = terrainHeight(hx, hz);
    const house = new T.Group(); house.name = "Survivor lodge · modular timber and lime plaster";
    this.box(house, "Raised stone plinth", [13.2, 1, 9.2], [0, .5, 0], this.materials.stone);
    this.box(house, "Lime plaster wall mass", [12, 5.3, 8], [0, 3.65, 0], this.materials.plaster);
    for (const x of [-5.75, 5.75]) for (const z of [-3.8, 3.8]) this.box(house, "Structural oak corner post", [.42, 5.8, .42], [x, 3.9, z], this.materials.wood);
    for (const y of [1.25, 5.9]) this.box(house, "Continuous timber wall plate", [12.8, .28, .35], [0, y, 4.05], this.materials.woodDark);
    for (const x of [-3.8, 3.8]) {
      this.box(house, "Deep-set window recess", [2.2, 2.1, .22], [x, 3.8, 4.08], this.materials.woodDark);
      this.box(house, "Dusty window glass", [1.72, 1.65, .08], [x, 3.8, 4.2], this.materials.glass);
      for (const side of [-1, 1]) this.box(house, "Operable wooden shutter", [.72, 1.95, .16], [x + side * 1.25, 3.8, 4.28], this.materials.wood);
      this.box(house, "Window lintel", [2.5, .2, .3], [x, 4.95, 4.24], this.materials.woodDark);
      this.box(house, "Stone window sill", [2.55, .22, .5], [x, 2.7, 4.22], this.materials.stone);
    }
    this.box(house, "Recessed front door", [1.65, 3.3, .22], [0, 2.7, 4.1], this.materials.woodDark);
    this.box(house, "Door leaf", [1.35, 3.05, .12], [0, 2.7, 4.25], this.materials.wood);
    this.cylinder(house, "Door iron handle", .09, .09, .08, [.48, 2.8, 4.34], this.materials.metal, 8).rotation.x = Math.PI / 2;
    this.makeGableRoof(house, 0, 6.25, 0, 13.2, 5.3, 2.6);
    for (let x = -5; x <= 5; x += 2.5) {
      const rafter = this.box(house, "Exposed roof rafter", [.18, .2, 6.5], [x, 7.35, 0], this.materials.woodDark);
      rafter.rotation.x = 0;
    }
    const chimney = this.box(house, "Stone chimney stack", [1.25, 5.2, 1.35], [4.1, 9, -1.8], this.materials.stone);
    this.box(house, "Chimney cap", [1.7, .25, 1.8], [4.1, 11.7, -1.8], this.materials.stone);
    house.position.set(hx, hy, hz); house.rotation.y = -.18;
    this.add(house, hx, hz);

    // Lighthouse keeper's outbuilding and bridge approach, built from the same kit.
    const shed = new T.Group(); shed.name = "Lighthouse keeper's store";
    this.box(shed, "Stone store foundation", [8, .8, 6], [0, .4, 0], this.materials.stone);
    this.box(shed, "Timber store walls", [7.3, 3.5, 5.3], [0, 2.5, 0], this.materials.wood);
    this.box(shed, "Store front dark opening", [2.3, 2.7, .15], [0, 2.2, 2.68], this.materials.woodDark);
    this.makeGableRoof(shed, 0, 4.25, 0, 8, 3.6, 1.8);
    shed.position.set(WORLD_MAP.landmarks.lighthouseStore.x, 1.5, WORLD_MAP.landmarks.lighthouseStore.z); shed.rotation.y = .2;
    this.add(shed, 44, -14);

    // A physically readable stone-and-timber bridge linking the mainland to the lighthouse rock.
    const bridge = new T.Group(); bridge.name = "Lighthouse causeway bridge";
    for (let i = 0; i < 15; i++) {
      const z = 28 - i * 4.0;
      const deck = this.box(bridge, "Individual weathered bridge deck plank", [7.4, .35, 3.9], [0, 0, z], i % 3 ? this.materials.wood : this.materials.woodDark);
      deck.rotation.y = (hash(i, 2) - .5) * .025;
      if (i % 3 === 0) {
        for (const x of [-3.2, 3.2]) {
          this.box(bridge, "Bridge post", [.35, 1.8, .35], [x, .85, z], this.materials.woodDark);
          this.cylinder(bridge, "Salt-darkened bridge support pile", .24, .34, 5.2, [x, -2.75, z], this.materials.bark, 8);
        }
        this.box(bridge, "Under-deck cross brace", [6.6, .2, .2], [0, -1.9, z], this.materials.woodDark);
      }
    }
    for (const x of [-3.2, 3.2]) {
      const rail = this.box(bridge, "Bridge handrail", [.3, .28, 62], [x, 1.55, -1], this.materials.wood);
      rail.rotation.z = 0;
    }
    bridge.position.set(WORLD_MAP.landmarks.lighthouseBridge.x, -0.15, WORLD_MAP.landmarks.lighthouseBridge.z); bridge.rotation.y = WORLD_MAP.landmarks.lighthouseBridge.yaw;
    this.add(bridge, 40, 12);
  }

  buildVegetation() {
    const T = this.THREE;
    const treeGeo = new T.ConeGeometry(1, 1, 7, 2);
    const trunkGeo = new T.CylinderGeometry(.22, .48, 1, 7);
    const canopy = new T.InstancedMesh(treeGeo, this.materials.leaf, 310);
    const trunks = new T.InstancedMesh(trunkGeo, this.materials.bark, 310);
    const dummy = new T.Object3D(); let count = 0;
    for (let i = 0; i < 310; i++) {
      const x = (hash(i, 3, 11) - .5) * 130, z = (hash(i, 9, 17) - .5) * 130;
      const d = Math.hypot(x, z);
      if (d > 60 || (x > -25 && x < 2 && z > 5 && z < 31) || (x > 28 && z > -34 && z < 18)) continue;
      const y = terrainHeight(x, z), scale = 4.5 + hash(i, 2) * 7;
      dummy.position.set(x, y + scale * .62, z);
      dummy.scale.set(scale * (.7 + hash(i, 5) * .5), scale * (1.1 + hash(i, 6) * .5), scale * (.7 + hash(i, 8) * .5));
      dummy.rotation.set((hash(i, 1) - .5) * .12, hash(i, 4) * Math.PI * 2, (hash(i, 7) - .5) * .12);
      dummy.updateMatrix(); canopy.setMatrixAt(count, dummy.matrix);
      dummy.position.set(x, y + scale * .2, z); dummy.scale.setScalar(scale * .12); dummy.rotation.set(0, hash(i, 4), 0);
      dummy.updateMatrix(); trunks.setMatrixAt(count, dummy.matrix); count++;
    }
    canopy.count = trunks.count = count; canopy.castShadow = true; canopy.receiveShadow = true;
    trunks.castShadow = true; trunks.receiveShadow = true;
    this.add(canopy, 0, 0); this.add(trunks, 0, 0);

    // Fern rosettes and coarse grasses, instanced to preserve the ground silhouette without draw-call explosion.
    const fernGeo = new T.ConeGeometry(.34, 1.8, 5, 1);
    const ferns = new T.InstancedMesh(fernGeo, this.materials.leafLight, 680);
    const g = new T.Object3D(); let fernCount = 0;
    for (let i = 0; i < 680; i++) {
      const x = (hash(i, 12, 23) - .5) * 118, z = (hash(i, 19, 31) - .5) * 118;
      if (Math.hypot(x, z) > 60) continue;
      const y = terrainHeight(x, z), s = .35 + hash(i, 7) * .85;
      g.position.set(x, y + .55 * s, z); g.scale.set(s, s, s); g.rotation.set(.1, hash(i, 5) * 6.28, -.15);
      g.updateMatrix(); ferns.setMatrixAt(fernCount++, g.matrix);
    }
    ferns.count = fernCount;
    ferns.castShadow = true; this.add(ferns, 0, 0);

    // Mangrove roots along the eastern tidal edge.
    for (let i = 0; i < 19; i++) {
      const x = 73 + hash(i, 1) * 7, z = -34 + i * 3.2, y = terrainHeight(x, z);
      const root = new T.Mesh(new T.CylinderGeometry(.08, .24, 4.2, 6), this.materials.bark);
      root.position.set(x, y + 1.7, z); root.rotation.z = -.42 + hash(i, 4) * .8; root.castShadow = true;
      this.add(root, x, z);
    }
  }

  buildCampLife() {
    const T = this.THREE;
    // Campfire ring, individual stones, split logs, glowing coals and warm local light.
    const camp = new T.Group(); camp.name = "Survivor campfire and lived-in camp";
    for (let i = 0; i < 12; i++) {
      const a = i / 12 * Math.PI * 2;
      const stone = new T.Mesh(new T.DodecahedronGeometry(.5, 0), this.materials.stone);
      stone.position.set(Math.cos(a) * 2.1, .24, Math.sin(a) * 2.1); stone.scale.set(1.1, .65, .85); camp.add(stone);
    }
    for (let i = 0; i < 4; i++) {
      const log = this.box(camp, "Split firewood log", [2.4, .22, .28], [0, .35, 0], this.materials.woodDark);
      log.rotation.y = i * Math.PI / 4;
    }
    const flameMat = new T.MeshBasicMaterial({ color: "#ff9b45" });
    const flame = new T.Mesh(new T.ConeGeometry(.55, 2.2, 7), flameMat); flame.position.y = 1.45; camp.add(flame);
    const ember = new T.Mesh(new T.SphereGeometry(.5, 10, 8), new T.MeshBasicMaterial({ color: "#ffce73", transparent: true, opacity: .9 }));
    ember.scale.set(1.1, .24, 1.1); ember.position.y = .55; camp.add(ember);
    const fire = new T.PointLight("#ff9b55", 17, 24, 2); fire.position.y = 2.2; camp.add(fire);
    this.fireFlame = flame; this.fireLight = fire; this.fireEmber = ember;
    const campSite = WORLD_MAP.landmarks.survivorCamp;
    camp.position.set(campSite.x, terrainHeight(campSite.x, campSite.z), campSite.z); this.add(camp, campSite.x, campSite.z);

    // Bedroll, stacked supplies, drying rack and rain-caught canvas.
    const props = new T.Group(); props.name = "Camp survival props";
    this.box(props, "Raised bedroll frame", [3.8, .24, 2.2], [0, .6, 0], this.materials.wood);
    this.box(props, "Worn canvas bedroll", [3.5, .22, 1.9], [0, .83, 0], this.materials.linen);
    for (let i = 0; i < 3; i++) {
      const crate = this.box(props, "Handmade supply crate", [1.25, 1.1, 1.1], [3.1 + (i % 2) * .2, .55 + i * .08, -1 + i * 1.15], this.materials.wood);
      crate.rotation.y = i * .13;
    }
    for (let x of [-2.8, 2.8]) this.cylinder(props, "Drying rack upright", .09, .13, 3.8, [x, 1.9, -3.2], this.materials.wood, 7);
    this.box(props, "Drying rack crossbar", [6, .12, .12], [0, 3.4, -3.2], this.materials.wood);
    const supplySite = WORLD_MAP.landmarks.campSupplies;
    props.position.set(supplySite.x, terrainHeight(supplySite.x, supplySite.z), supplySite.z); props.rotation.y = .4; this.add(props, supplySite.x, supplySite.z);

    // Two survivors with weighted stances and breathing, not mannequin primitives.
    this.characters = [];
    const makePerson = (x, z, pose) => {
      const person = new T.Group(); person.name = "Survivor · animated camp inhabitant";
      const skin = new T.MeshStandardMaterial({ color: "#986e53", roughness: .88 });
      const shirt = new T.MeshStandardMaterial({ color: pose === "sit" ? "#77745c" : "#a58b68", roughness: 1 });
      const trousers = new T.MeshStandardMaterial({ color: "#45473e", roughness: 1 });
      const boot = new T.MeshStandardMaterial({ color: "#292b27", roughness: .9 });
      const torso = new T.Mesh(new T.CapsuleGeometry(.34, .72, 5, 8), shirt); torso.position.y = 1.45; torso.castShadow = true; person.add(torso);
      const head = new T.Mesh(new T.SphereGeometry(.25, 12, 10), skin); head.position.set(0, 2.18, .02); head.scale.set(.9, 1.1, .92); person.add(head);
      const hair = new T.Mesh(new T.SphereGeometry(.26, 10, 8), this.materials.woodDark); hair.position.set(0, 2.31, -.04); hair.scale.set(1, .62, 1); person.add(hair);
      const limbs = [];
      for (const side of [-1, 1]) {
        const upper = new T.Mesh(new T.CapsuleGeometry(.13, .48, 4, 7), shirt);
        upper.position.set(side * .46, 1.55, 0); upper.rotation.z = side * -.16; person.add(upper);
        const lower = new T.Mesh(new T.CapsuleGeometry(.105, .45, 4, 7), trousers);
        lower.position.set(side * .18, .53, pose === "sit" ? .28 : 0); lower.rotation.z = side * .04; person.add(lower);
        const foot = new T.Mesh(new T.BoxGeometry(.23, .14, .42), boot); foot.position.set(side * .18, .12, .12); person.add(foot);
        limbs.push({ upper, lower, side });
      }
      if (pose === "sit") {
        person.rotation.x = -.08; torso.position.y = 1.28; head.position.y = 2.02;
        limbs.forEach((l) => { l.lower.position.y = .35; l.lower.rotation.x = -1.05; l.upper.rotation.z = l.side * -.4; });
        person.position.set(x, terrainHeight(x, z), z); person.rotation.y = -.65;
      } else {
        person.position.set(x, terrainHeight(x, z), z); person.rotation.y = .8;
        limbs.forEach((l) => { l.lower.rotation.x = -.08; });
      }
      person.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      this.add(person, x, z);
      this.characters.push({ person, torso, head, limbs, phase: hash(x, z) * 6.28, pose });
    };
    makePerson(-4.5, 19, "sit"); makePerson(-19, 25, "stand");
  }

  buildWildlife() {
    const T = this.THREE;
    this.lizards = [];
    const skin = new T.MeshStandardMaterial({ color: "#65715a", roughness: .96 });
    const belly = new T.MeshStandardMaterial({ color: "#b2a17d", roughness: 1 });
    const scales = new T.MeshStandardMaterial({ color: "#3e5144", roughness: .88 });
    const eye = new T.MeshStandardMaterial({ color: "#d5ad57", roughness: .28, metalness: .12 });
    const makeLizard = (x, z, yaw) => {
      const animal = new T.Group(); animal.name = "Island monitor lizard · quadruped crawler";
      const body = new T.Mesh(new T.SphereGeometry(1, 18, 12), skin);
      body.scale.set(1.35, .42, .58); body.position.y = .63; animal.add(body);
      const underside = new T.Mesh(new T.SphereGeometry(1, 14, 10), belly);
      underside.scale.set(1.12, .2, .48); underside.position.set(.08, .43, .02); animal.add(underside);
      const neck = new T.Mesh(new T.CapsuleGeometry(.25, .55, 5, 9), skin);
      neck.position.set(1.05, .67, 0); neck.rotation.z = -Math.PI / 2.8; animal.add(neck);
      const head = new T.Mesh(new T.SphereGeometry(.34, 16, 12), skin);
      head.scale.set(1.25, .72, .82); head.position.set(1.55, .77, 0); animal.add(head);
      const jaw = new T.Mesh(new T.SphereGeometry(.23, 12, 8), belly);
      jaw.scale.set(1.2, .34, .7); jaw.position.set(1.7, .58, 0); animal.add(jaw);
      for (const side of [-1, 1]) {
        const socket = new T.Mesh(new T.SphereGeometry(.105, 10, 8), scales);
        socket.position.set(1.55, .91, side * .25); animal.add(socket);
        const iris = new T.Mesh(new T.SphereGeometry(.062, 10, 8), eye);
        iris.position.set(1.59, .92, side * .315); animal.add(iris);
        const pupil = new T.Mesh(new T.SphereGeometry(.025, 8, 6), this.materials.woodDark);
        pupil.position.set(1.61, .92, side * .36); animal.add(pupil);
      }
      const tailCurve = new T.CatmullRomCurve3([
        new T.Vector3(-.95, .58, 0), new T.Vector3(-1.8, .49, .06),
        new T.Vector3(-2.8, .37, .25), new T.Vector3(-3.8, .22, .42)
      ]);
      const tail = new T.Mesh(new T.TubeGeometry(tailCurve, 28, .18, 8, false), skin);
      animal.add(tail);
      const legs = [];
      for (const side of [-1, 1]) for (const fore of [true, false]) {
        const x0 = fore ? .72 : -.78;
        const upper = new T.Mesh(new T.CapsuleGeometry(.13, .32, 4, 7), skin);
        upper.position.set(x0, .39, side * .38); upper.rotation.z = fore ? -.25 : .22; animal.add(upper);
        const foot = new T.Mesh(new T.CapsuleGeometry(.095, .22, 4, 7), skin);
        foot.position.set(x0 + (fore ? .08 : -.06), .13, side * .42); foot.rotation.z = -.12; animal.add(foot);
        for (let toe = 0; toe < 3; toe++) {
          const claw = new T.Mesh(new T.ConeGeometry(.035, .16, 5), belly);
          claw.position.set(x0 + (fore ? .22 : -.18), .085, side * .42 + (toe - 1) * .09);
          claw.rotation.z = -Math.PI / 2; animal.add(claw);
        }
        legs.push({ upper, foot, phase: (fore ? 0 : Math.PI) + (side > 0 ? Math.PI : 0) });
      }
      // Small dorsal scutes catch grazing light and break the smooth silhouette.
      for (let i = 0; i < 13; i++) {
        const scute = new T.Mesh(new T.ConeGeometry(.085, .19, 5), scales);
        scute.position.set(.75 - i * .14, .99 - i * .035, 0); scute.rotation.z = Math.PI; animal.add(scute);
      }
      animal.position.set(x, terrainHeight(x, z), z); animal.rotation.y = yaw;
      animal.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
      this.add(animal, x, z);
      this.lizards.push({ animal, head, legs, phase: hash(x, z) * 6.28, base: new T.Vector3(x, terrainHeight(x, z), z) });
    };
    makeLizard(-33, 31, -.45);
    makeLizard(24, 39, 2.2);

    // A coiled jungle snake, with an anatomically tapered body, dorsal scale plates and alert head.
    const snake = new T.Group(); snake.name = "Jungle snake · coiled reactive wildlife";
    const points = [];
    for (let i = 0; i <= 70; i++) {
      const t = i / 70, a = t * Math.PI * 4.8;
      const radius = .28 + t * 1.35;
      points.push(new T.Vector3(Math.cos(a) * radius, .12 + Math.sin(t * Math.PI) * .12, Math.sin(a) * radius));
    }
    const curve = new T.CatmullRomCurve3(points);
    const body = new T.Mesh(new T.TubeGeometry(curve, 180, .16, 9, false), scales);
    snake.add(body);
    const head = new T.Mesh(new T.SphereGeometry(.24, 14, 10), skin);
    head.scale.set(1.25, .68, .78); head.position.set(1.65, .24, 0); snake.add(head);
    const jaw = new T.Mesh(new T.SphereGeometry(.15, 12, 8), belly);
    jaw.scale.set(1.2, .35, .72); jaw.position.set(1.72, .11, 0); snake.add(jaw);
    for (const side of [-1, 1]) {
      const eye = new T.Mesh(new T.SphereGeometry(.055, 10, 8), new T.MeshStandardMaterial({ color: "#d4bd69", roughness: .3 }));
      eye.position.set(1.72, .36, side * .16); snake.add(eye);
      const pupil = new T.Mesh(new T.SphereGeometry(.024, 8, 6), this.materials.woodDark);
      pupil.position.set(1.76, .37, side * .2); snake.add(pupil);
    }
    for (let i = 0; i < 24; i++) {
      const t = .08 + i / 25 * .86, a = t * Math.PI * 4.8, r = .28 + t * 1.35;
      const plate = new T.Mesh(new T.SphereGeometry(.07, 7, 5), skin);
      plate.scale.set(1.4, .42, .8); plate.position.set(Math.cos(a) * r, .265, Math.sin(a) * r);
      snake.add(plate);
    }
    const snakeSite = WORLD_MAP.landmarks.jungleSnake;
    snake.position.set(snakeSite.x, terrainHeight(snakeSite.x, snakeSite.z), snakeSite.z); snake.rotation.y = -.35;
    snake.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.add(snake, -27, 45); this.snake = { group: snake, head, baseY: terrainHeight(-27, 45) };
  }

  buildWreck() {
    const T = this.THREE;
    const wreck = new T.Group(); wreck.name = "Aircraft wreck · corroded fuselage and broken wing";
    const fuselage = new T.Mesh(new T.CylinderGeometry(1.2, 1.45, 15, 12, 1, true), this.materials.metal);
    fuselage.rotation.z = Math.PI / 2; fuselage.position.y = 2.5; fuselage.castShadow = true; wreck.add(fuselage);
    const nose = new T.Mesh(new T.SphereGeometry(1.3, 12, 8), this.materials.rust);
    nose.scale.set(1.2, .8, .8); nose.position.set(8, 2.5, 0); wreck.add(nose);
    const tail = new T.Mesh(new T.BoxGeometry(3.5, .22, 5), this.materials.rust);
    tail.position.set(-7, 4.1, 0); tail.rotation.z = -.22; wreck.add(tail);
    const wing = new T.Mesh(new T.BoxGeometry(4, .18, 22), this.materials.metal);
    wing.position.set(0, 2.8, 1.4); wing.rotation.x = .1; wing.rotation.z = -.18; wreck.add(wing);
    const broken = new T.Mesh(new T.BoxGeometry(3.2, .16, 8), this.materials.rust);
    broken.position.set(1.7, 2.6, 12); broken.rotation.set(.4, .3, -.5); wreck.add(broken);
    for (let i = 0; i < 8; i++) {
      const rib = new T.Mesh(new T.TorusGeometry(1.25, .08, 5, 12, Math.PI * 1.1), this.materials.rust);
      rib.rotation.z = Math.PI / 2; rib.position.set(-5 + i * 1.35, 2.5, 0); wreck.add(rib);
    }
    for (let i = 0; i < 5; i++) {
      const shard = new T.Mesh(new T.BoxGeometry(.22, .18, 2 + hash(i, 4) * 3), this.materials.rust);
      shard.position.set(-8 + i * 3, 1.5, 5 + hash(i, 2) * 7); shard.rotation.set(hash(i, 3), hash(i, 5), hash(i, 1)); wreck.add(shard);
    }
    const wreckSite = WORLD_MAP.landmarks.aircraftWreck;
    wreck.position.set(wreckSite.x, terrainHeight(wreckSite.x, wreckSite.z) + .1, wreckSite.z); wreck.rotation.y = -.42; wreck.rotation.z = -.08;
    wreck.traverse(o => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    this.add(wreck, -38, -8);
  }

  buildWaterDetails() {
    const T = this.THREE;
    // Moving underwater caustics: a refracted light network fades with water depth.
    const causticsMaterial = new T.ShaderMaterial({
      uniforms: { uTime: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0); }",
      fragmentShader: causticsFragmentShader, transparent: true, depthWrite: false,
      blending: T.AdditiveBlending, side: T.DoubleSide
    });
    const caustics = new T.Mesh(new T.PlaneGeometry(220, 220, 1, 1), causticsMaterial);
    caustics.rotation.x = -Math.PI / 2; caustics.position.y = -7.35;
    caustics.name = "Animated underwater caustics · depth attenuated";
    this.add(caustics, 0, 0); this.causticsMaterial = causticsMaterial;

    // Shore foam is a broken, irregular ring rather than a perfect outline.
    const foamMat = new T.MeshBasicMaterial({ color: "#c4d6c8", transparent: true, opacity: .34, side: T.DoubleSide });
    for (let i = 0; i < 110; i++) {
      const a = i / 110 * Math.PI * 2, r = 75 + hash(i, 2) * 3;
      const patch = new T.Mesh(new T.RingGeometry(.45, 1.3 + hash(i, 4) * 1.8, 9), foamMat);
      patch.rotation.x = -Math.PI / 2; patch.position.set(Math.cos(a) * r, -.94, Math.sin(a) * r);
      patch.scale.set(1.1 + hash(i, 7), .45 + hash(i, 9) * .5, 1);
      this.add(patch, patch.position.x, patch.position.z);
    }
    // Underwater rocks and sparse seagrass visible through the shallow shelf.
    for (let i = 0; i < 85; i++) {
      const a = hash(i, 1) * Math.PI * 2, r = 91 + hash(i, 3) * 27;
      const x = Math.cos(a) * r, z = Math.sin(a) * r;
      const rock = new T.Mesh(new T.IcosahedronGeometry(1, 1), this.materials.waterBed);
      rock.position.set(x, -7.4 + hash(i, 5) * .7, z);
      rock.scale.set(1 + hash(i, 6) * 2.4, .45 + hash(i, 8), 1.2 + hash(i, 4) * 2);
      rock.rotation.y = a; this.add(rock, x, z);
    }
  }

  buildAtmosphere() {
    const T = this.THREE;
    const dustMat = new T.PointsMaterial({ color: "#d7c49c", size: .22, transparent: true, opacity: .28, sizeAttenuation: true, depthWrite: false });
    const positions = [];
    for (let i = 0; i < 420; i++) {
      const x = (hash(i, 2) - .5) * 110, z = (hash(i, 8) - .5) * 110;
      positions.push(x, terrainHeight(x, z) + 1 + hash(i, 9) * 13, z);
    }
    const geo = new T.BufferGeometry(); geo.setAttribute("position", new T.Float32BufferAttribute(positions, 3));
    const dust = new T.Points(geo, dustMat); dust.name = "Sunlit airborne pollen and mist"; this.add(dust, 0, 0);
    this.dust = dust;
    // Low-density god-ray cards, placed only where the canopy opens.
    const rayMat = new T.MeshBasicMaterial({ color: "#f4d7a3", transparent: true, opacity: .055, side: T.DoubleSide, depthWrite: false });
    for (let i = 0; i < 7; i++) {
      const ray = new T.Mesh(new T.PlaneGeometry(2.2 + i * .4, 30), rayMat);
      ray.position.set(-22 + i * 7, 13, -5 - i * 3); ray.rotation.z = -.28; ray.rotation.y = -.2;
      this.add(ray, ray.position.x, ray.position.z);
    }
  }

  dispose() {
    const geometries = new Set(), materials = new Set(), textures = new Set();
    for (const cell of this.cells.values()) {
      cell.group.traverse(object => {
        if (object.geometry) geometries.add(object.geometry);
        if (object.material) {
          const list = Array.isArray(object.material) ? object.material : [object.material];
          for (const material of list) {
            materials.add(material);
            for (const value of Object.values(material)) {
              if (value && value.isTexture) textures.add(value);
            }
          }
        }
      });
      this.scene.remove(cell.group);
    }
    for (const texture of textures) texture.dispose();
    for (const material of materials) material.dispose();
    for (const geometry of geometries) geometry.dispose();
    this.cells.clear();
  }

  update(delta, camera) {
    this.clock += delta;
    const T = this.THREE;
    // Frustum + distance based cell visibility. Near cells stay detailed; far cells are culled.
    camera.updateMatrixWorld();
    const frustum = new T.Frustum();
    const matrix = new T.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
    frustum.setFromProjectionMatrix(matrix);
    const cx = camera.position.x, cz = camera.position.z;
    for (const cell of this.cells.values()) {
      const x = (cell.x + .5) * this.cellSize, z = (cell.z + .5) * this.cellSize;
      const dist = Math.hypot(cx - x, cz - z);
      const sphere = new T.Sphere(new T.Vector3(x, 4, z), cell.x === 0 && cell.z === 0 ? 112 : 58);
      cell.group.visible = dist < WORLD_MAP.streamingDistance && (dist < 85 || frustum.intersectsSphere(sphere));
    }
    if (this.beaconLight) {
      const night = .5 + .5 * Math.sin(this.clock * .018 - .55);
      this.beaconLight.intensity = 22 + night * 28;
      this.beaconCore.material.emissiveIntensity = 1.4 + night * 2.4;
    }
    if (this.fireFlame) {
      const flicker = 1 + Math.sin(this.clock * 13) * .11 + Math.sin(this.clock * 21) * .06;
      this.fireFlame.scale.set(flicker, .85 + flicker * .2, flicker);
      this.fireLight.intensity = 14 + Math.sin(this.clock * 17) * 2.5;
      this.fireEmber.material.opacity = .82 + Math.sin(this.clock * 8) * .12;
    }
    for (const lizard of this.lizards || []) {
      const t = this.clock * .85 + lizard.phase;
      lizard.head.rotation.y = Math.sin(t * .43) * .18;
      lizard.animal.position.y = lizard.base.y + Math.sin(t * 1.7) * .018;
      for (const leg of lizard.legs) {
        const stride = Math.sin(t * 2.2 + leg.phase);
        leg.upper.rotation.z = stride * .18;
        leg.foot.rotation.z = -.12 - stride * .12;
      }
    }
    if (this.snake) {
      this.snake.head.rotation.y = Math.sin(this.clock * .48) * .16;
      this.snake.head.position.y = .24 + Math.sin(this.clock * 1.1) * .045;
    }
    if (this.caveSnake) {
      const alert = .5 + .5 * Math.sin(this.clock * 1.8);
      this.caveSnake.head.rotation.y = Math.sin(this.clock * 1.25) * .2;
      this.caveSnake.head.position.y = .36 + alert * .22;
      this.caveSnake.group.rotation.y = -.25 + Math.sin(this.clock * .42) * .035;
    }
    for (const c of this.characters) {
      const t = this.clock + c.phase;
      c.torso.position.y = (c.pose === "sit" ? 1.28 : 1.45) + Math.sin(t * 1.45) * .018;
      c.head.rotation.y = Math.sin(t * .31) * .12;
      c.head.rotation.z = Math.sin(t * .53) * .025;
      if (c.pose === "stand") {
        c.limbs[0].upper.rotation.z = -.16 + Math.sin(t * .7) * .035;
        c.limbs[1].upper.rotation.z = .16 + Math.sin(t * .7 + 1.4) * .035;
      }
    }
    if (this.dust) this.dust.rotation.y = this.clock * .006;
    if (this.causticsMaterial) this.causticsMaterial.uniforms.uTime.value = this.clock;
  }
}
