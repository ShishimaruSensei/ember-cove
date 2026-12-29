precision highp float;

uniform sampler2D uHeightField;
uniform vec2 uFieldTexel;
uniform vec3 uDeepColor;
uniform vec3 uShallowColor;
uniform vec3 uSunDirection;
uniform vec3 uCameraPosition;
uniform float uTime;
uniform float uDisplacement;
varying vec2 vUv;
varying vec3 vWorldPosition;
varying float vWaveHeight;

float hash21(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(hash21(i), hash21(i + vec2(1.0, 0.0)), f.x),
    mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), f.x),
    f.y
  );
}

void main() {
  vec2 state = texture2D(uHeightField, vUv).rg;
  float hL = texture2D(uHeightField, vUv - vec2(uFieldTexel.x, 0.0)).r;
  float hR = texture2D(uHeightField, vUv + vec2(uFieldTexel.x, 0.0)).r;
  float hD = texture2D(uHeightField, vUv - vec2(0.0, uFieldTexel.y)).r;
  float hU = texture2D(uHeightField, vUv + vec2(0.0, uFieldTexel.y)).r;

  vec3 normal = normalize(vec3(
    -(hR - hL) * uDisplacement * 2.6,
    1.0,
    -(hU - hD) * uDisplacement * 2.6
  ));

  vec3 viewDirection = normalize(uCameraPosition - vWorldPosition);
  float fresnel = pow(1.0 - max(dot(normal, viewDirection), 0.0), 4.0);
  float sunSpecular = pow(max(dot(reflect(-normalize(uSunDirection), normal), viewDirection), 0.0), 96.0);

  float broadNoise = noise(vUv * 34.0 + vec2(uTime * 0.012, -uTime * 0.008));
  float fineNoise = noise(vUv * 190.0 - uTime * 0.018);
  float shoreDepth = 1.0 - smoothstep(52.0, 112.0, length(vWorldPosition.xz));
  float depthMix = clamp(shoreDepth * 0.92 + broadNoise * 0.08, 0.0, 1.0);
  vec3 waterColor = mix(uDeepColor, uShallowColor, depthMix);

  float laplacian = abs(hL + hR + hD + hU - 4.0 * state.r);
  float turbulence = abs(state.g) * 1.8 + laplacian * 5.5;
  float foam = smoothstep(0.13, 0.38, turbulence + fineNoise * 0.045);
  foam *= smoothstep(0.02, 0.22, fineNoise);

  vec3 halfVector = normalize(viewDirection + normalize(uSunDirection));
  float highlight = pow(max(dot(normal, halfVector), 0.0), 110.0);
  vec3 color = waterColor;
  color += vec3(0.34, 0.48, 0.48) * fresnel * 0.72;
  color += vec3(1.0, 0.83, 0.62) * (sunSpecular * 0.7 + highlight * 0.28);
  color = mix(color, vec3(0.78, 0.88, 0.84), foam * 0.72);

  gl_FragColor = vec4(color, 1.0);
}
