export const NOISE_GLSL = /* glsl */ `
float vnoise(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  float a = fract(sin(dot(i, vec2(127.1, 311.7))) * 43758.5453);
  float b = fract(sin(dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7))) * 43758.5453);
  float c = fract(sin(dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
  float d = fract(sin(dot(i + vec2(1.0, 1.0), vec2(127.1, 311.7))) * 43758.5453);
  return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
}

float vfbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  for (int i = 0; i < 4; i++) {
    v += a * vnoise(p);
    p = p * 2.03 + 1.7;
    a *= 0.5;
  }
  return v;
}

float bayer4(vec2 fc) {
  int x = int(mod(fc.x, 4.0));
  int y = int(mod(fc.y, 4.0));
  float v = 0.0;
  if (y == 0) {
    if (x == 0) v = 0.0;
    else if (x == 1) v = 8.0;
    else if (x == 2) v = 2.0;
    else v = 10.0;
  } else if (y == 1) {
    if (x == 0) v = 12.0;
    else if (x == 1) v = 4.0;
    else if (x == 2) v = 14.0;
    else v = 6.0;
  } else if (y == 2) {
    if (x == 0) v = 3.0;
    else if (x == 1) v = 11.0;
    else if (x == 2) v = 1.0;
    else v = 9.0;
  } else {
    if (x == 0) v = 15.0;
    else if (x == 1) v = 7.0;
    else if (x == 2) v = 13.0;
    else v = 5.0;
  }
  return v / 16.0;
}
`;

export const SKY_GLSL = /* glsl */ `
float skyHash(vec3 p) {
  p = fract(p * 0.1031);
  p += dot(p, p.zyx + 31.32);
  return fract((p.x + p.y) * p.z);
}

vec3 skyColor(vec3 dir) {
  vec3 d = normalize(dir);
  vec3 zenith = vec3(0.04, 0.065, 0.12);
  vec3 horizon = vec3(0.82, 0.50, 0.26);
  vec3 below = vec3(0.07, 0.06, 0.055);
  float h = d.y;
  vec3 col = mix(horizon, zenith, pow(max(h, 0.0), 0.48));
  col = mix(col, below, clamp(-h * 1.45, 0.0, 1.0));
  vec3 sunDir = normalize(vec3(-0.42, 0.24, 0.48));
  float sun = max(dot(d, sunDir), 0.0);
  col += vec3(1.25, 0.95, 0.62) * pow(sun, 140.0);
  col += vec3(1.0, 0.52, 0.22) * pow(sun, 7.0) * 0.32;
  vec3 cell = floor(d * 110.0);
  float n = skyHash(cell);
  float stars = step(0.994, n);
  float tw = 0.65 + 0.35 * sin(uTime * 1.6 + n * 40.0);
  col += vec3(0.92, 0.94, 1.0) * stars * tw * smoothstep(0.08, 0.28, d.y);
  return col;
}
`;

export const OBJECT_VERT = /* glsl */ `
attribute vec4 tangent;
varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec3 vTangent;
varying vec3 vBitangent;
varying vec2 vUv;

void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorldPos = world.xyz;
  vUv = uv;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vTangent = normalize(mat3(modelMatrix) * tangent.xyz);
  vBitangent = cross(vNormal, vTangent) * tangent.w;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const OBJECT_FRAG = /* glsl */ `
precision highp float;

uniform sampler2D uColor;
uniform sampler2D uNormal;
uniform sampler2D uSpec;
uniform sampler2D uMatcap;
uniform sampler2D uBloom;
uniform sampler2D uReflect;
uniform samplerCube uEnv;
uniform float uUseColor;
uniform float uUseNormal;
uniform float uUseSpec;
uniform float uUseReflect;
uniform vec3 uBloomColor;
uniform float uMode;
uniform float uOpacity;
uniform float uAmbient;
uniform float uLamp;
uniform float uIor;
uniform float uTime;
uniform float uFlip;
uniform float uWire;
uniform float uMaskPass;
uniform float uMaskScale;
uniform vec3 uLightPos;

varying vec3 vWorldPos;
varying vec3 vNormal;
varying vec3 vTangent;
varying vec3 vBitangent;
varying vec2 vUv;

${SKY_GLSL}
${NOISE_GLSL}

vec3 envColor(vec3 dir) {
  return textureCube(uEnv, dir).rgb;
}

void main() {
  vec3 Ngeom = normalize(vNormal);
  vec3 T = normalize(vTangent);
  vec3 B = normalize(vBitangent);
  if (uFlip > 0.5) {
    Ngeom = -Ngeom;
    B = -B;
  }
  T = normalize(T - Ngeom * dot(Ngeom, T));
  B = cross(Ngeom, T);

  vec3 V = normalize(cameraPosition - vWorldPos);

  vec2 uv = vUv;
  if (uMode > 7.5 && uMode < 8.5) {
    uv = floor(vUv * 24.0) / 24.0;
  } else if (uMode > 17.5 && uMode < 18.5) {
    float n1 = vnoise(vUv * 5.0 + vec2(0.0, uTime * 0.7));
    float n2 = vnoise(vUv * 5.0 + vec2(4.2, uTime * 0.7));
    uv += (vec2(n1, n2) - 0.5) * 0.09;
  } else if (uMode > 18.5 && uMode < 19.5) {
    vec2 dir = vec2(vnoise(vUv * 2.5 + 1.7), vnoise(vUv * 2.5 + 8.2)) * 2.0 - 1.0;
    uv += dir * fract(uTime * 0.22) * 0.22;
  } else if (uMode > 19.5 && uMode < 20.5) {
    float height = vnoise(vUv * 8.0);
    vec2 viewOff = vec2(dot(V, T), dot(V, B));
    uv += viewOff * (height - 0.5) * 0.22;
  }

  vec3 N = Ngeom;
  if (uUseNormal > 0.5 && uWire < 0.5) {
    vec3 tn = texture2D(uNormal, uv).xyz * 2.0 - 1.0;
    N = normalize(T * tn.x + B * tn.y + Ngeom * tn.z);
  }

  vec3 Lvec = uLightPos - vWorldPos;
  float dist = length(Lvec);
  vec3 L = Lvec / max(dist, 0.0001);
  float atten = uLamp / (1.0 + 0.16 * dist * dist);
  float ndotl = max(dot(N, L), 0.0);
  float ndotv = max(dot(N, V), 0.0);
  vec3 H = normalize(L + V);
  float ndoth = max(dot(N, H), 0.0);

  vec3 albedo = vec3(0.62, 0.56, 0.48);
  if (uUseColor > 0.5) albedo = texture2D(uColor, uv).rgb;
  float specMask = uUseSpec > 0.5 ? texture2D(uSpec, uv).r : 0.18;

  if (uMode > 22.5 && uMode < 23.5 && uUseColor > 0.5) {
    vec3 bw = abs(Ngeom);
    bw = pow(max(bw, 0.0001), vec3(3.5));
    bw /= (bw.x + bw.y + bw.z);
    albedo = texture2D(uColor, vWorldPos.yz * 0.5).rgb * bw.x
      + texture2D(uColor, vWorldPos.xz * 0.5).rgb * bw.y
      + texture2D(uColor, vWorldPos.xy * 0.5).rgb * bw.z;
  }
  if (uMode > 23.5 && uMode < 24.5) {
    float puddle = smoothstep(0.48, 0.78, vnoise(vWorldPos.xz * 2.2 + vWorldPos.y * 0.15));
    albedo = mix(albedo, albedo * vec3(0.42, 0.48, 0.55), puddle);
    specMask = mix(specMask, 1.0, puddle);
  }
  if (uMode > 24.5 && uMode < 25.5) {
    float blob = smoothstep(0.55, 0.12, length(fract(vWorldPos.xz * 0.33 + 0.2) - 0.5));
    float n = vnoise(vWorldPos.xz * 3.0);
    float scorch = clamp(blob * 0.8 + smoothstep(0.62, 0.86, n) * 0.4, 0.0, 1.0);
    albedo = mix(albedo, vec3(0.07, 0.04, 0.03), scorch);
    specMask = mix(specMask, 0.02, scorch);
  }

  float specPow = mix(10.0, 160.0, specMask);

  vec3 ambientCol = vec3(0.50, 0.58, 0.70) * uAmbient;
  vec3 lampCol = vec3(1.0, 0.84, 0.58);

  if (uWire > 0.5) {
    if (uMaskPass > 0.5) {
      vec3 sticker = texture2D(uBloom, uv).rgb * uBloomColor * uMaskScale;
      gl_FragColor = vec4(sticker, 1.0);
      return;
    }
    vec3 clay = vec3(0.90, 0.82, 0.66);
    vec3 color = clay * (ambientCol + lampCol * max(dot(Ngeom, L), 0.0) * atten * 1.15);
    gl_FragColor = vec4(color, 1.0);
    return;
  }

  vec3 color = albedo * ambientCol + albedo * lampCol * ndotl * atten;
  float spec = pow(ndoth, specPow) * specMask * atten;
  color += lampCol * spec;
  float alpha = uOpacity;

  if (uMode > 0.5 && uMode < 1.5) {
    float lit = ndotl * clamp(atten * 1.4, 0.0, 1.6);
    float band = lit > 0.72 ? 1.0 : lit > 0.38 ? 0.62 : lit > 0.12 ? 0.34 : 0.12;
    float fres = pow(1.0 - ndotv, 3.2);
    color = albedo * (ambientCol * 0.55 + lampCol * band);
    if (uUseSpec > 0.5 && ndoth > 0.94 && specMask > 0.45) {
      color += lampCol * 0.55;
    }
    if (fres > 0.62) color = mix(color, vec3(0.07, 0.06, 0.05), 0.88);
    alpha = uOpacity;
  } else if (uMode > 1.5 && uMode < 2.5) {
    vec3 R = refract(-V, N, 1.0 / max(uIor, 1.01));
    vec3 envDir = dot(R, R) < 0.0001 ? reflect(-V, N) : R;
    vec3 env = envColor(envDir);
    vec3 refl = envColor(reflect(-V, N));
    float fres = pow(1.0 - ndotv, 3.0);
    color = mix(env, albedo, 0.14);
    color = mix(color, refl, fres * 0.82);
    color += lampCol * pow(ndoth, 90.0) * atten * 0.45;
    alpha = mix(0.22, 0.86, fres) * uOpacity;
  } else if (uMode > 2.5 && uMode < 3.5) {
    float fres = pow(1.0 - ndotv, 2.0);
    float scan = 0.55 + 0.45 * sin(vWorldPos.y * 34.0 - uTime * 4.0);
    vec3 holo = mix(vec3(0.25, 0.85, 0.72), albedo, 0.4);
    color = holo * (0.18 + fres * 1.45) * scan;
    color += vec3(0.55, 1.0, 0.82) * fres * 0.45;
    alpha = (0.12 + fres * 0.8) * scan * uOpacity;
  } else if (uMode > 3.5 && uMode < 4.5) {
    float fres = pow(1.0 - ndotv, 1.55);
    color = mix(vec3(0.03, 0.05, 0.07), vec3(0.45, 0.82, 0.72), fres);
    color += albedo * fres * 0.45;
    alpha = fres * uOpacity;
  } else if (uMode > 4.5 && uMode < 5.5) {
    float fres = 1.0 - ndotv;
    vec3 film = 0.55 + 0.45 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + fres * 1.7 + N.y * 0.35));
    color = mix(albedo, film, 0.78) * (ambientCol + lampCol * ndotl * atten * 1.15 + vec3(0.08));
    color += film * fres * 0.35;
    alpha = uOpacity;
  } else if (uMode > 5.5 && uMode < 6.5) {
    float glow = uUseSpec > 0.5 ? smoothstep(0.15, 0.85, 1.0 - specMask) : 0.55;
    float pulse = 0.55 + 0.45 * sin(uTime * 2.1 + vWorldPos.y * 5.0 + glow * 6.0);
    vec3 hot = mix(vec3(0.55, 0.05, 0.0), vec3(1.7, 0.55, 0.05), pulse);
    vec3 crust = albedo * 0.22;
    color = mix(crust, hot, glow);
    color *= 0.35 + ndotl * atten;
    color += hot * glow * (0.8 + pulse);
    alpha = uOpacity;
  } else if (uMode > 6.5 && uMode < 7.5) {
    vec3 nvs = normalize(mat3(viewMatrix) * N);
    vec2 muv = nvs.xy * 0.48 + 0.5;
    vec3 mc = texture2D(uMatcap, muv).rgb;
    color = uUseColor > 0.5 ? mc * albedo * 1.25 : mc;
    alpha = uOpacity;
  } else if (uMode > 7.5 && uMode < 8.5) {
    color = floor(color * 5.0 + 0.15) / 5.0;
    alpha = uOpacity;
  } else if (uMode > 8.5 && uMode < 9.5) {
    float fres = pow(1.0 - ndotv, 2.4);
    color += vec3(1.05, 0.78, 0.38) * fres * 1.25;
    alpha = uOpacity;
  } else if (uMode > 9.5 && uMode < 10.5) {
    float n = vfbm(uv * 4.5 + vWorldPos.xy * 0.35);
    float cut = fract(uTime * 0.2);
    float edge = n - cut;
    if (edge < 0.0) discard;
    if (edge < 0.07) color = mix(vec3(1.85, 0.72, 0.16), color * 0.25, edge / 0.07);
  } else if (uMode > 10.5 && uMode < 11.5) {
    float y01 = clamp((vWorldPos.y + 1.2) / 2.4, 0.0, 1.0);
    float edge = 0.5 + 0.5 * sin(uTime * 0.7);
    float n = vnoise(uv * 12.0);
    if (y01 + n * 0.06 < edge) discard;
    if (y01 < edge + 0.05) color += vec3(0.45, 1.35, 1.45);
  } else if (uMode > 11.5 && uMode < 12.5) {
    float cover = 0.42 + 0.4 * (0.5 + 0.5 * sin(uTime * 0.85));
    cover *= clamp(uOpacity, 0.15, 1.0);
    if (bayer4(gl_FragCoord.xy) > cover) discard;
    alpha = 1.0;
  } else if (uMode > 12.5 && uMode < 13.5) {
    float fres = pow(1.0 - ndotv, 2.0);
    float foot = smoothstep(-0.02, 0.7, vWorldPos.y + 1.05);
    alpha = mix(0.0, uOpacity, foot) * (1.0 - fres * 0.28);
    color += vec3(0.65, 0.85, 1.15) * fres * 0.35;
  } else if (uMode > 13.5 && uMode < 14.5) {
    float fres = pow(1.0 - ndotv, 2.6);
    float scan = 0.7 + 0.3 * sin(vWorldPos.y * 22.0 - uTime * 3.0);
    color = vec3(0.35, 0.9, 1.55) * fres * scan * 1.55;
    alpha = clamp(fres * 0.95, 0.02, 1.0) * uOpacity;
  } else if (uMode > 14.5 && uMode < 15.5) {
    float g = dot(albedo, vec3(0.299, 0.587, 0.114));
    vec3 ramp = mix(vec3(0.05, 0.02, 0.14), vec3(0.12, 0.35, 1.35), smoothstep(0.0, 0.35, g));
    ramp = mix(ramp, vec3(0.12, 1.2, 0.55), smoothstep(0.35, 0.68, g));
    ramp = mix(ramp, vec3(1.55, 0.82, 0.18), smoothstep(0.68, 1.0, g));
    color = ramp * (0.4 + ndotl * atten * 0.85);
    color += ramp * 0.25;
    alpha = uOpacity;
  } else if (uMode > 15.5 && uMode < 16.5) {
    float n = vnoise(uv * 10.0 + floor(uTime * 9.0));
    float wave = 0.55 + 0.45 * sin(uTime * 7.0 + vWorldPos.y * 9.0);
    float flick = mix(wave, n, 0.5);
    color += vec3(1.35, 0.78, 0.28) * flick * (0.4 + specMask);
    alpha = uOpacity;
  } else if (uMode > 16.5 && uMode < 17.5) {
    float fres = 1.0 - ndotv;
    float thick = vnoise(uv * 6.0 + uTime * 0.12);
    vec3 film = 0.5 + 0.5 * cos(6.28318 * (vec3(0.0, 0.33, 0.67) + fres * 2.6 + thick * 1.4));
    color = mix(albedo * 0.12, film, 0.88) * (0.28 + ndotl * atten);
    color += film * fres * 0.85;
    alpha = uOpacity;
  } else if (uMode > 19.5 && uMode < 20.5) {
    float crack = smoothstep(0.07, 0.0, abs(vnoise(uv * 9.0) - 0.55));
    color = mix(color, vec3(0.015, 0.01, 0.01), crack * 0.9);
    color += vec3(1.35, 0.42, 0.08) * crack * 0.55;
    alpha = uOpacity;
  } else if (uMode > 20.5 && uMode < 21.5) {
    float shift = 0.012 + 0.012 * sin(uTime * 11.0 + vUv.y * 36.0);
    float tear = step(0.84, vnoise(vec2(floor(vUv.y * 26.0), floor(uTime * 7.0))));
    vec2 off = vec2(shift * (1.0 + tear * 3.5), tear * 0.012 * sin(uTime * 30.0));
    vec3 r = uUseColor > 0.5 ? texture2D(uColor, uv + off).rgb : vec3(0.85, 0.25, 0.2);
    vec3 g = uUseColor > 0.5 ? texture2D(uColor, uv).rgb : vec3(0.25, 0.8, 0.35);
    vec3 b = uUseColor > 0.5 ? texture2D(uColor, uv - off).rgb : vec3(0.2, 0.35, 0.9);
    vec3 split = vec3(r.r, g.g, b.b);
    color = split * ambientCol + split * lampCol * ndotl * atten;
    color += vec3(split.r, split.g * 0.4, split.b) * tear * 0.45;
    alpha = uOpacity;
  } else if (uMode > 21.5 && uMode < 22.5) {
    vec3 vt = vec3(dot(V, T), dot(V, B), max(dot(V, Ngeom), 0.12));
    vec2 tile = vUv * 4.0;
    vec2 cell = fract(tile) - 0.5;
    vec2 room = cell - vt.xy / vt.z * 0.42;
    float inside = step(abs(room.x), 0.36) * step(abs(room.y), 0.36);
    float glow = vnoise(floor(tile) * 0.37 + floor((room + 0.5) * 3.0));
    vec3 lamp = mix(vec3(0.07, 0.05, 0.1), vec3(1.35, 0.7, 0.26), step(0.55, glow));
    lamp += vec3(0.15, 0.35, 0.55) * step(0.35, glow) * (1.0 - step(0.55, glow));
    vec3 frame = albedo * (0.16 + ndotl * 0.3);
    color = mix(frame, lamp, inside);
    alpha = uOpacity;
  } else if (uMode > 24.5 && uMode < 25.5) {
    float ember = smoothstep(0.45, 0.9, vnoise(vWorldPos.xz * 4.0 + uTime * 0.4));
    color += vec3(1.2, 0.35, 0.05) * ember * 0.35;
    alpha = uOpacity;
  } else if (uMode > 25.5 && uMode < 26.5) {
    float bolts = 0.0;
    for (int i = 0; i < 3; i++) {
      float fi = float(i);
      float yy = vWorldPos.y * 3.4 + fi * 1.7;
      float path = sin(yy * 2.3 + uTime * (6.0 + fi) ) * 0.22 + sin(uTime * (2.0 + fi) + fi) * 0.16;
      float d = abs(vWorldPos.x * 0.42 + vWorldPos.z * 0.18 - path);
      float jag = vnoise(vec2(yy * 2.0, uTime * 3.0 + fi));
      d += (jag - 0.5) * 0.05;
      bolts += smoothstep(0.05, 0.0, d) * (0.45 + 0.55 * sin(uTime * 28.0 + yy + fi));
    }
    color += vec3(0.55, 0.85, 1.85) * bolts;
    alpha = uOpacity;
  } else if (uMode > 26.5 && uMode < 27.5) {
    vec2 fuv = vec2(uv.x * 3.0 + vWorldPos.x * 0.4, uv.y * 2.2 - uTime * 0.85);
    float f = vfbm(fuv);
    float mask = smoothstep(0.22, 0.88, f);
    vec3 fire = mix(vec3(0.22, 0.015, 0.0), vec3(1.55, 0.32, 0.02), mask);
    fire = mix(fire, vec3(1.85, 1.25, 0.45), smoothstep(0.68, 0.98, f));
    color = fire * (0.4 + ndotl * 0.35) + fire * 0.35;
    alpha = uOpacity;
  } else if (uMode > 27.5 && uMode < 28.5) {
    float s = vfbm(uv * 2.2 + vec2(0.0, -uTime * 0.22) + vWorldPos.xz * 0.35);
    float fres = pow(1.0 - ndotv, 1.15);
    color = vec3(0.62, 0.64, 0.68) * (0.35 + s * 0.9);
    alpha = clamp(s * (0.25 + fres * 0.85), 0.0, 0.82) * uOpacity;
  } else if (uMode > 28.5 && uMode < 29.5) {
    vec2 cell = floor(uv * 14.0);
    float rune = step(0.8, vnoise(cell + floor(uTime * 1.4)));
    float trace = step(0.92, vnoise(vec2(uv.x * 22.0, uv.y * 3.0 - uTime * 0.8)));
    float glow = max(rune, trace);
    color += vec3(0.2, 1.45, 0.72) * glow * (0.55 + 0.45 * sin(uTime * 5.0 + cell.x));
    alpha = uOpacity;
  } else if (uMode > 29.5 && uMode < 30.5) {
    color = texture2D(uBloom, uv).rgb * uBloomColor;
    alpha = uOpacity;
  } else if (uMode > 30.5 && uMode < 31.5) {
    float dune = vfbm(uv * vec2(2.2, 5.5) + vec2(uTime * 0.04, 0.0));
    float grain = vnoise(uv * 86.0);
    float spark = step(0.972, vnoise(uv * 64.0 + floor(uTime * 7.0)));
    vec3 sand = mix(vec3(0.42, 0.26, 0.1), vec3(0.9, 0.66, 0.3), dune);
    color = sand * (0.35 + ndotl * atten * 0.9);
    color += vec3(1.55, 1.15, 0.55) * spark * grain;
    alpha = uOpacity;
  } else if (uMode > 31.5 && uMode < 32.5) {
    float w1 = vnoise(uv * 7.0 + vec2(0.0, uTime * 0.45));
    float w2 = vnoise(uv * 7.0 + vec2(uTime * 0.3, 2.2));
    vec3 Nw = normalize(N + T * (w1 - 0.5) * 0.7 + B * (w2 - 0.5) * 0.7);
    float fres = pow(1.0 - max(dot(Nw, V), 0.0), 3.0);
    vec3 refl = envColor(reflect(-V, Nw));
    float caust = pow(vfbm(uv * 6.0 + vec2(uTime * 0.35, uTime * 0.2)), 4.0);
    color = mix(vec3(0.02, 0.1, 0.14), refl, 0.35 + fres * 0.65);
    color += vec3(0.35, 0.95, 1.05) * caust;
    alpha = mix(0.42, 0.9, fres) * uOpacity;
  } else if (uMode > 32.5 && uMode < 33.5) {
    float fres = pow(1.0 - ndotv, 2.1);
    float wrap = max((dot(N, L) + 0.7) / 1.7, 0.0);
    vec3 body = vec3(0.95, 0.22, 0.42);
    vec3 deep = vec3(0.35, 0.02, 0.1);
    color = mix(deep, body, wrap) * (0.4 + atten * 0.6);
    color += vec3(1.25, 0.55, 0.7) * fres;
    color += vec3(1.1, 0.85, 0.9) * pow(ndoth, 48.0) * atten * 0.45;
    alpha = mix(0.5, 0.88, fres) * uOpacity;
  } else if (uMode > 33.5 && uMode < 34.5) {
    float wrap = max((dot(N, L) + 0.6) / 1.6, 0.0);
    color = vec3(0.84, 0.88, 0.94) * (uAmbient * 0.55 + wrap * atten);
    float back = pow(max(dot(V, -normalize(L + N * 0.4)), 0.0), 3.5);
    color += vec3(0.32, 0.48, 1.05) * back * 0.8;
    float glint = step(0.986, vnoise(uv * 78.0 + floor(uTime * 5.0)));
    color += vec3(1.7) * glint * pow(1.0 - ndotv, 1.2);
    alpha = uOpacity;
  } else if (uMode > 34.5 && uMode < 35.5) {
    float fres = pow(1.0 - ndotv, 2.6);
    color = albedo * (0.12 + ndotl * 0.28 * atten);
    color += vec3(0.72, 0.12, 0.18) * fres * 1.45;
    alpha = uOpacity;
  } else if (uMode > 35.5 && uMode < 36.5) {
    vec3 sharp = albedo;
    float edge = 0.0;
    if (uUseColor > 0.5) {
      vec2 texel = vec2(1.6 / 512.0);
      vec3 cL = texture2D(uColor, uv + vec2(texel.x, 0.0)).rgb;
      vec3 cR = texture2D(uColor, uv - vec2(texel.x, 0.0)).rgb;
      vec3 cU = texture2D(uColor, uv + vec2(0.0, texel.y)).rgb;
      vec3 cD = texture2D(uColor, uv - vec2(0.0, texel.y)).rgb;
      vec3 fine = albedo - (cL + cR + cU + cD) * 0.25;
      vec2 wide = texel * 7.0;
      vec3 soft = (
        texture2D(uColor, uv + vec2(wide.x, wide.y)).rgb +
        texture2D(uColor, uv + vec2(-wide.x, wide.y)).rgb +
        texture2D(uColor, uv + vec2(wide.x, -wide.y)).rgb +
        texture2D(uColor, uv + vec2(-wide.x, -wide.y)).rgb
      ) * 0.25;
      sharp = clamp(albedo + fine * 1.85 + (albedo - soft) * 0.62, 0.0, 1.6);
      sharp = clamp(mix(vec3(0.5), sharp, 1.16), 0.0, 1.6);
      edge = length(fine);
    }
    color = sharp * (ambientCol + lampCol * ndotl * atten * 1.05);
    color += lampCol * spec * 1.2;
    color += vec3(1.15, 0.96, 0.72) * smoothstep(0.035, 0.16, edge) * 0.42;
    alpha = uOpacity;
  }

  if (uMaskPass > 0.5) {
    vec3 sticker = texture2D(uBloom, uv).rgb * uBloomColor;
    float cover = clamp(alpha / max(uOpacity, 0.001), 0.0, 1.0);
    vec3 mask = sticker;
    if (uMode > 0.5) {
      float stamp = clamp(max(sticker.r, max(sticker.g, sticker.b)), 0.0, 1.5);
      mask = max(color, 0.0) * (0.55 + stamp);
    }
    gl_FragColor = vec4(mask * uMaskScale * cover, 1.0);
    return;
  }

  if (uUseReflect > 0.5) {
    float rf = texture2D(uReflect, uv).r;
    vec3 Rv = reflect(-V, N);
    float fres = pow(1.0 - ndotv, 3.0);
    vec3 tint = mix(vec3(1.0), albedo, smoothstep(0.4, 0.85, rf));
    color += envColor(Rv) * rf * tint * mix(0.5, 1.15, fres);
  }

  gl_FragColor = vec4(max(color, 0.0), clamp(alpha, 0.0, 1.0));
}
`;

export const MASK_VERT = /* glsl */ `
varying vec2 vUv;
void main() {
  vUv = uv;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const SKY_VERT = /* glsl */ `
varying vec3 vDir;
void main() {
  vDir = position;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`;

export const SKY_FRAG = /* glsl */ `
precision highp float;
varying vec3 vDir;
uniform float uTime;
${SKY_GLSL}
void main() {
  gl_FragColor = vec4(skyColor(normalize(vDir)), 1.0);
}
`;

export const POINT_VERT = /* glsl */ `
attribute vec3 aOrigin;
attribute float aSeed;
uniform float uTime;
uniform float uKind;
varying float vLife;
varying float vSeed;
void main() {
  vSeed = aSeed;
  float speed = uKind < 0.5 ? 0.32 : uKind < 1.5 ? 0.16 : uKind < 2.5 ? 1.15 : uKind < 3.5 ? 0.1 : 0.48;
  float life = fract(uTime * speed + aSeed);
  vLife = life;
  vec3 p = aOrigin;
  if (uKind < 0.5) {
    p.y = aOrigin.y * 0.25 + life * 2.5 - 0.35;
    p.xz = aOrigin.xz * (0.72 + life * 0.4);
  } else if (uKind < 1.5) {
    p.y = -0.15 + life * 2.9;
    p.xz = aOrigin.xz * (0.95 + life * 0.9);
  } else if (uKind < 2.5) {
    p = normalize(aOrigin) * (1.05 + life * 1.7);
  } else if (uKind < 3.5) {
    float ang = uTime * 0.22 + aSeed * 6.28318;
    p.x += cos(ang) * 0.16;
    p.z += sin(ang) * 0.16;
    p.y += sin(uTime * 0.6 + aSeed * 12.0) * 0.08;
  } else {
    p.xz = aOrigin.xz * 2.15;
    p.y = 2.35 - life * 4.7;
  }
  vec4 mv = viewMatrix * modelMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float size = uKind < 0.5 ? 16.0 : uKind < 1.5 ? 34.0 : uKind < 2.5 ? 8.0 : uKind < 3.5 ? 11.0 : 9.0;
  gl_PointSize = size * (240.0 / max(-mv.z, 0.25));
}
`;

export const POINT_FRAG = /* glsl */ `
precision highp float;
varying float vLife;
varying float vSeed;
uniform float uKind;
void main() {
  vec2 q = gl_PointCoord - 0.5;
  float d = length(q);
  if (d > 0.5) discard;
  float soft = smoothstep(0.5, 0.08, d);
  float fade = smoothstep(0.0, 0.08, vLife) * smoothstep(1.0, 0.62, vLife);
  vec3 col = vec3(1.0);
  if (uKind < 0.5) {
    col = mix(vec3(1.5, 0.32, 0.04), vec3(1.7, 1.15, 0.4), vSeed);
  } else if (uKind < 1.5) {
    col = vec3(0.72, 0.75, 0.8);
    soft *= 0.4;
    fade = smoothstep(0.0, 0.2, vLife) * smoothstep(1.0, 0.35, vLife);
  } else if (uKind < 2.5) {
    col = mix(vec3(0.45, 0.8, 1.8), vec3(1.5, 1.55, 1.7), vSeed);
  } else if (uKind < 3.5) {
    col = vec3(0.9, 0.8, 0.6);
    fade = 0.85;
  } else {
    col = vec3(0.72, 0.82, 1.05);
    fade = 0.75;
    soft *= 0.85;
  }
  gl_FragColor = vec4(col, soft * fade);
}
`;

export const RIBBON_VERT = /* glsl */ `
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorld;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`;

export const RIBBON_FRAG = /* glsl */ `
precision highp float;
varying vec2 vUv;
varying vec3 vNormal;
varying vec3 vWorld;
uniform float uTime;
void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(cameraPosition - vWorld);
  float fres = pow(1.0 - max(dot(N, V), 0.0), 1.5);
  float scroll = 0.5 + 0.5 * sin(vUv.x * 52.0 - uTime * 7.0);
  float band = smoothstep(0.25, 0.9, scroll);
  vec3 col = mix(vec3(0.15, 0.5, 1.45), vec3(1.45, 0.8, 0.28), band);
  float alpha = (0.22 + band * 0.78) * (0.32 + fres);
  gl_FragColor = vec4(col, alpha);
}
`;
