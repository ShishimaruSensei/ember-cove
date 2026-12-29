import simulationVertexShader from "../shaders/simulation.vert.glsl?raw";
import simulationFragmentShader from "../shaders/simulation.frag.glsl?raw";
import waterVertexShader from "../shaders/water.vert.glsl?raw";
import waterFragmentShader from "../shaders/water.frag.glsl?raw";

export class WaterSystem {
  constructor(THREE, renderer, scene, options = {}) {
    this.THREE = THREE;
    this.renderer = renderer;
    this.scene = scene;
    this.size = options.size ?? 280;
    this.resolution = options.resolution ?? 256;
    this.level = options.level ?? -1.35;
    this.displacement = options.displacement ?? 1.65;
    this.waveSpeed = options.waveSpeed ?? 2.2;
    this.damping = options.damping ?? 0.986;
    this.impulseStrength = 0.75;
    this.pendingImpulse = null;
    this.time = 0;

    const halfFloatLinear = renderer.extensions.has("OES_texture_half_float_linear");
    const stateFilter = halfFloatLinear ? THREE.LinearFilter : THREE.NearestFilter;
    const targetOptions = {
      format: THREE.RGBAFormat,
      type: THREE.HalfFloatType,
      minFilter: stateFilter,
      magFilter: stateFilter,
      wrapS: THREE.ClampToEdgeWrapping,
      wrapT: THREE.ClampToEdgeWrapping,
      depthBuffer: false,
      stencilBuffer: false
    };

    this.stateA = new THREE.WebGLRenderTarget(this.resolution, this.resolution, targetOptions);
    this.stateB = new THREE.WebGLRenderTarget(this.resolution, this.resolution, targetOptions);
    this.stateA.texture.generateMipmaps = false;
    this.stateB.texture.generateMipmaps = false;
    this.readTarget = this.stateA;
    this.writeTarget = this.stateB;

    this.simulationScene = new THREE.Scene();
    this.simulationCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.simulationMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uPreviousState: { value: this.readTarget.texture },
        uTexelSize: { value: new THREE.Vector2(1 / this.resolution, 1 / this.resolution) },
        uImpulseUv: { value: new THREE.Vector2(-2, -2) },
        uDelta: { value: 1 / 60 },
        uImpulseStrength: { value: 0 },
        uWaveSpeed: { value: this.waveSpeed },
        uDamping: { value: this.damping }
      },
      vertexShader: simulationVertexShader,
      fragmentShader: simulationFragmentShader,
      depthTest: false,
      depthWrite: false
    });
    this.simulationQuad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.simulationMaterial);
    this.simulationScene.add(this.simulationQuad);

    this.waterMaterial = new THREE.ShaderMaterial({
      uniforms: {
        uHeightField: { value: this.readTarget.texture },
        uFieldTexel: { value: new THREE.Vector2(1 / this.resolution, 1 / this.resolution) },
        uDeepColor: { value: new THREE.Color("#073b50") },
        uShallowColor: { value: new THREE.Color("#4d9a91") },
        uSunDirection: { value: new THREE.Vector3(-0.42, 0.82, 0.36).normalize() },
        uCameraPosition: { value: new THREE.Vector3() },
        uTime: { value: 0 },
        uDisplacement: { value: this.displacement }
      },
      vertexShader: waterVertexShader,
      fragmentShader: waterFragmentShader,
      side: THREE.DoubleSide
    });

    const geometry = new THREE.PlaneGeometry(this.size, this.size, 256, 256);
    this.mesh = new THREE.Mesh(geometry, this.waterMaterial);
    this.mesh.name = "V5_GPU_OceanSurface";
    this.mesh.rotation.x = -Math.PI / 2;
    this.mesh.position.y = this.level;
    this.mesh.frustumCulled = false;
    this.scene.add(this.mesh);

    this._clearTargets();
  }

  _clearTargets() {
    const previous = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.stateA);
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.clear(true, false, false);
    this.renderer.setRenderTarget(this.stateB);
    this.renderer.clear(true, false, false);
    this.renderer.setRenderTarget(previous);
  }

  setImpulseStrength(value) {
    this.impulseStrength = Math.max(0.05, Math.min(2.5, value));
  }

  addImpulseUv(u, v, strength = this.impulseStrength) {
    this.pendingImpulse = {
      u: Math.max(0.002, Math.min(0.998, u)),
      v: Math.max(0.002, Math.min(0.998, v)),
      strength: Math.max(0.02, Math.min(3.0, strength))
    };
  }

  addImpulseWorld(x, z, strength = this.impulseStrength) {
    const local = this.mesh.worldToLocal(new this.THREE.Vector3(x, this.level, z));
    this.addImpulseUv(local.x / this.size + 0.5, 0.5 - local.z / this.size, strength);
  }

  update(deltaTime, camera) {
    const dt = Math.min(Math.max(deltaTime, 0), 1 / 30);
    this.time += dt;

    const uniforms = this.simulationMaterial.uniforms;
    uniforms.uPreviousState.value = this.readTarget.texture;
    uniforms.uDelta.value = dt;
    uniforms.uImpulseStrength.value = this.pendingImpulse?.strength ?? 0;
    if (this.pendingImpulse) {
      uniforms.uImpulseUv.value.set(this.pendingImpulse.u, this.pendingImpulse.v);
    } else {
      uniforms.uImpulseUv.value.set(-2, -2);
    }

    const previousTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(this.writeTarget);
    this.renderer.render(this.simulationScene, this.simulationCamera);
    this.renderer.setRenderTarget(previousTarget);

    const swap = this.readTarget;
    this.readTarget = this.writeTarget;
    this.writeTarget = swap;
    this.pendingImpulse = null;

    this.waterMaterial.uniforms.uHeightField.value = this.readTarget.texture;
    this.waterMaterial.uniforms.uTime.value = this.time;
    if (camera) this.waterMaterial.uniforms.uCameraPosition.value.copy(camera.position);
  }

  dispose() {
    this.scene.remove(this.mesh);
    this.mesh.geometry.dispose();
    this.waterMaterial.dispose();
    this.simulationMaterial.dispose();
    this.simulationQuad.geometry.dispose();
    this.stateA.dispose();
    this.stateB.dispose();
  }
}
