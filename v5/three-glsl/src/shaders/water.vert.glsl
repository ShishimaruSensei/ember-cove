precision highp float;

uniform sampler2D uHeightField;
uniform float uDisplacement;
uniform float uTime;
varying vec2 vUv;
varying vec3 vWorldPosition;
varying float vWaveHeight;

void main() {
  vUv = uv;
  vec2 state = texture2D(uHeightField, uv).rg;
  vec3 displaced = position;
  displaced.y += state.r * uDisplacement;
  vWaveHeight = state.r;

  vec4 worldPosition = modelMatrix * vec4(displaced, 1.0);
  vWorldPosition = worldPosition.xyz;
  gl_Position = projectionMatrix * viewMatrix * worldPosition;
}
