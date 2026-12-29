precision highp float;

uniform sampler2D uPreviousState;
uniform vec2 uTexelSize;
uniform vec2 uImpulseUv;
uniform float uDelta;
uniform float uImpulseStrength;
uniform float uWaveSpeed;
uniform float uDamping;
varying vec2 vUv;

void main() {
  vec2 state = texture2D(uPreviousState, vUv).rg;
  float height = state.r;
  float velocity = state.g;

  float leftH  = texture2D(uPreviousState, vUv - vec2(uTexelSize.x, 0.0)).r;
  float rightH = texture2D(uPreviousState, vUv + vec2(uTexelSize.x, 0.0)).r;
  float downH  = texture2D(uPreviousState, vUv - vec2(0.0, uTexelSize.y)).r;
  float upH    = texture2D(uPreviousState, vUv + vec2(0.0, uTexelSize.y)).r;
  float laplacian = leftH + rightH + downH + upH - 4.0 * height;

  float distanceToImpulse = distance(vUv, uImpulseUv);
  float impulse = exp(-distanceToImpulse * distanceToImpulse * 18000.0) * uImpulseStrength;
  velocity += laplacian * uWaveSpeed * uDelta;
  velocity += impulse;
  velocity *= pow(uDamping, uDelta * 60.0);

  float nextHeight = height + velocity * uDelta;
  gl_FragColor = vec4(nextHeight, velocity, 0.0, 1.0);
}
