precision highp float;
varying vec2 vUv;
uniform float uTime;

vec2 hash22(vec2 p) {
  p = vec2(dot(p, vec2(127.1, 311.7)), dot(p, vec2(269.5, 183.3)));
  return fract(sin(p) * 43758.5453);
}

vec2 voronoiDistances(vec2 x, float t) {
  vec2 n = floor(x), f = fract(x);
  float first = 10.0, second = 10.0;
  for (int j = -1; j <= 1; j++) {
    for (int i = -1; i <= 1; i++) {
      vec2 g = vec2(float(i), float(j));
      vec2 o = hash22(n + g);
      o = 0.5 + 0.42 * sin(t * 0.32 + 6.2831 * o);
      vec2 r = g + o - f;
      float d = dot(r, r);
      if (d < first) { second = first; first = d; }
      else if (d < second) { second = d; }
    }
  }
  return sqrt(vec2(first, second));
}

void main() {
  vec2 p = vUv * 34.0;
  vec2 a = voronoiDistances(p + vec2(uTime * 0.22, -uTime * 0.13), uTime);
  vec2 b = voronoiDistances(p * 1.73 + vec2(-uTime * 0.16, uTime * 0.19), uTime + 7.0);
  float linesA = 1.0 - smoothstep(0.012, 0.075, a.y - a.x);
  float linesB = 1.0 - smoothstep(0.008, 0.055, b.y - b.x);
  float caustic = pow(max(linesA * 0.72 + linesB * 0.28, 0.0), 2.1);
  float radial = length((vUv - 0.5) * 2.0);
  float depthFade = smoothstep(0.26, 0.66, radial) * (1.0 - smoothstep(0.94, 1.0, radial));
  float shimmer = 0.72 + 0.28 * sin(uTime * 0.9 + p.x * 0.3 + p.y * 0.24);
  float alpha = caustic * depthFade * shimmer * 0.23;
  gl_FragColor = vec4(vec3(0.19, 0.48, 0.42) * caustic * 0.9, alpha);
}