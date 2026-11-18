import type { MapSet, TextureStyle } from "./types";

const SIZE = 512;

function hash2(ix: number, iy: number, seed: number) {
  let n = Math.imul(ix + seed * 13, 374761393) + Math.imul(iy + seed * 17, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t;
}

function smooth(t: number) {
  return t * t * (3 - 2 * t);
}

function noise(x: number, y: number, seed: number) {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = smooth(x - x0);
  const fy = smooth(y - y0);
  const n00 = hash2(x0, y0, seed);
  const n10 = hash2(x0 + 1, y0, seed);
  const n01 = hash2(x0, y0 + 1, seed);
  const n11 = hash2(x0 + 1, y0 + 1, seed);
  return lerp(lerp(n00, n10, fx), lerp(n01, n11, fx), fy);
}

function tileNoise(u: number, v: number, seed: number) {
  const a = Math.cos(u * Math.PI * 2);
  const b = Math.sin(u * Math.PI * 2);
  const c = Math.cos(v * Math.PI * 2);
  const d = Math.sin(v * Math.PI * 2);
  return noise(a * 1.7 + c + seed * 0.17, b + d * 1.7, seed);
}

function fbm(u: number, v: number, seed: number) {
  let f = 0;
  let a = 0.5;
  let uu = u;
  let vv = v;
  for (let i = 0; i < 4; i++) {
    f += a * tileNoise(uu, vv, seed + i * 9);
    uu *= 2.05;
    vv *= 2.05;
    a *= 0.5;
  }
  return f;
}

function clamp01(n: number) {
  return n < 0 ? 0 : n > 1 ? 1 : n;
}

function mix3(
  a: [number, number, number],
  b: [number, number, number],
  t: number,
): [number, number, number] {
  return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
}

type Pix = { h: number; rgb: [number, number, number]; s: number };

function paint(
  style: TextureStyle,
  size: number,
  seed: number,
  height: Float32Array,
  color: Uint8ClampedArray,
  spec: Float32Array,
  bloom: Uint8ClampedArray,
  reflect: Float32Array,
) {
  for (let y = 0; y < size; y++) {
    const v = y / size;
    for (let x = 0; x < size; x++) {
      const u = x / size;
      const pix = pixel(style, u, v, seed);
      const i = y * size + x;
      height[i] = pix.h;
      const o = i * 4;
      color[o] = pix.rgb[0];
      color[o + 1] = pix.rgb[1];
      color[o + 2] = pix.rgb[2];
      color[o + 3] = 255;
      spec[i] = pix.s;
      reflect[i] = reflectAmount(style, pix, u, v, seed);
      const glow = Math.round(clamp01(glowAmount(style, pix, u, v, seed)) * 255);
      bloom[o] = glow;
      bloom[o + 1] = glow;
      bloom[o + 2] = glow;
      bloom[o + 3] = 255;
    }
  }
}

function glowAmount(style: TextureStyle, pix: Pix, u: number, v: number, seed: number) {
  if (style === "gold" || style === "silver") return crackMask(u, v, seed);
  if (style === "checker") return pix.s > 0.5 ? 1 : 0;
  if (style === "brick") return pix.h < 0.34 ? 0.85 : 0;
  if (style === "wood") return clamp01((pix.s - 0.45) * 1.5) * 0.7;
  if (style === "scales") return clamp01((pix.h - 0.42) * 1.7);
  if (style === "candy") return 0.55 + pix.h * 0.45;
  if (style === "stone") return pix.h < 0.32 ? 0.7 : 0;
  if (style === "circuit") return pix.s > 0.45 ? 1 : 0;
  if (style === "honey") return clamp01(pix.h);
  const luma = (pix.rgb[0] + pix.rgb[1] + pix.rgb[2]) / (3 * 255);
  return clamp01((0.52 - luma) * 2.4);
}

function reflectAmount(style: TextureStyle, pix: Pix, u: number, v: number, seed: number) {
  if (style === "gold" || style === "silver") return 0.78 + (1 - crackMask(u, v, seed)) * 0.22;
  return clamp01(pix.s * 0.9);
}

function crackMask(u: number, v: number, seed: number) {
  const a = fbm(u * 2.4, v * 2.4, seed + 2);
  const b = fbm(u * 2.4 + 5.1, v * 2.4, seed + 8);
  const d = Math.min(Math.abs(a - 0.5), Math.abs(b - 0.46));
  return clamp01(1 - d / 0.07);
}

function pixel(style: TextureStyle, u: number, v: number, seed: number): Pix {
  if (style === "checker") return checker(u, v);
  if (style === "brick") return brick(u, v, seed);
  if (style === "wood") return wood(u, v, seed);
  if (style === "scales") return scales(u, v, seed);
  if (style === "candy") return candy(u, v, seed);
  if (style === "stone") return stone(u, v, seed);
  if (style === "circuit") return circuit(u, v, seed);
  if (style === "honey") return honey(u, v, seed);
  if (style === "gold") return metal(u, v, seed, true);
  if (style === "silver") return metal(u, v, seed, false);
  return marble(u, v, seed);
}

function checker(u: number, v: number): Pix {
  const cells = 8;
  const cu = Math.floor(u * cells);
  const cv = Math.floor(v * cells);
  const fu = u * cells - cu;
  const fv = v * cells - cv;
  const odd = (cu + cv) % 2 === 0;
  const edge = Math.min(fu, fv, 1 - fu, 1 - fv);
  const bevel = clamp01(edge / 0.16);
  const h = 0.28 + 0.62 * bevel;
  const cream: [number, number, number] = [236, 214, 176];
  const clay: [number, number, number] = [92, 64, 52];
  return { h, rgb: odd ? cream : clay, s: odd ? 0.92 : 0.06 };
}

function brick(u: number, v: number, seed: number): Pix {
  const rows = 8;
  const cols = 8;
  const row = Math.floor(v * rows);
  const fv = v * rows - row;
  const u2 = u + (row % 2) * 0.5;
  const col = Math.floor(u2 * cols);
  const fu = u2 * cols - col;
  const mortar = fu < 0.07 || fu > 0.93 || fv < 0.08 || fv > 0.92;
  const id = hash2(col, row, seed);
  const n = tileNoise(u * 3 + col, v * 3 + row, seed);
  const chip = !mortar && n > 0.78;
  const h = mortar ? 0.08 : chip ? 0.48 : 0.78 + id * 0.12;
  const body = mix3([168, 72, 48], [198, 122, 70], id);
  const tint = mix3(body, [120, 52, 40], chip ? 0.55 : n * 0.25);
  const rgb = mortar ? ([62, 54, 50] as [number, number, number]) : tint;
  return { h, rgb, s: mortar ? 0.04 : 0.16 + id * 0.12 };
}

function wood(u: number, v: number, seed: number): Pix {
  const g = tileNoise(u * 0.8, v * 4, seed);
  const rings = Math.sin((u * 7 + g * 0.55) * Math.PI * 2);
  const t = rings * 0.5 + 0.5;
  const groove = Math.pow(1 - t, 3);
  const h = 0.42 + t * 0.4 - groove * 0.18;
  const rgb = mix3([92, 54, 30], [214, 176, 122], t);
  return { h, rgb, s: 0.28 + t * 0.5 };
}

function scales(u: number, v: number, seed: number): Pix {
  const rows = 7;
  const cols = 8;
  const row = Math.floor(v * rows);
  const fy = v * rows - row;
  const shift = row % 2 ? 0.5 : 0;
  const uu = u + shift / cols;
  const col = Math.floor(uu * cols);
  const fx = uu * cols - col;
  const dx = fx - 0.5;
  const dy = fy - 0.42;
  const d = Math.hypot(dx * 1.05, dy);
  const id = hash2(col, row, seed);
  const inside = d < 0.48;
  const hill = inside ? Math.pow(1 - d / 0.48, 1.4) : 0.05;
  const rim = inside && d > 0.34;
  const body = mix3([36, 110, 86], [28, 72, 64], id);
  const gold: [number, number, number] = [214, 164, 78];
  const rgb = rim ? mix3(body, gold, 0.75) : mix3(body, [180, 200, 170], hill * 0.35);
  return { h: 0.12 + hill * 0.8, rgb, s: inside ? 0.35 + hill * 0.55 : 0.08 };
}

function candy(u: number, v: number, seed: number): Pix {
  const twist = tileNoise(u, v, seed) * 0.08;
  const stripe = Math.sin((u * 2 + v * 6 + twist) * Math.PI * 2);
  const t = stripe * 0.5 + 0.5;
  const pink: [number, number, number] = [214, 72, 102];
  const cream: [number, number, number] = [245, 226, 206];
  const h = 0.48 + t * 0.18;
  return { h, rgb: mix3(cream, pink, t), s: 0.82 + t * 0.15 };
}

function stone(u: number, v: number, seed: number): Pix {
  const scale = 7;
  const gx = Math.floor(u * scale);
  const gy = Math.floor(v * scale);
  let best = 8;
  let id = 0;
  for (let oy = -1; oy <= 1; oy++) {
    for (let ox = -1; ox <= 1; ox++) {
      const cx = gx + ox;
      const cy = gy + oy;
      const px = (cx + hash2(cx, cy, seed)) / scale;
      const py = (cy + hash2(cx + 3, cy + 5, seed)) / scale;
      const d = Math.hypot(u - px, v - py);
      if (d < best) {
        best = d;
        id = hash2(cx, cy, seed + 4);
      }
    }
  }
  const crack = clamp01(best * 9);
  const h = 0.2 + crack * 0.65;
  const rgb = mix3([78, 74, 70], [156, 148, 138], id);
  const moss = crack > 0.72 && hash2(gx + 9, gy, seed) > 0.62;
  return {
    h,
    rgb: moss ? mix3(rgb, [92, 110, 70], 0.45) : mix3([48, 46, 44], rgb, crack),
    s: 0.05 + crack * 0.12,
  };
}

function circuit(u: number, v: number, seed: number): Pix {
  const grid = 14;
  const gx = Math.floor(u * grid);
  const gy = Math.floor(v * grid);
  const fx = u * grid - gx;
  const fy = v * grid - gy;
  const vtrace = fx > 0.4 && fx < 0.6 && hash2(gx, gy, seed) > 0.38;
  const htrace = fy > 0.4 && fy < 0.6 && hash2(gx, gy + 2, seed) > 0.42;
  const pad = (fx - 0.5) ** 2 + (fy - 0.5) ** 2 < 0.045 && hash2(gx, gy + 8, seed) > 0.7;
  const metal = vtrace || htrace || pad;
  const board: [number, number, number] = [16, 36, 30];
  const trace: [number, number, number] = [92, 210, 150];
  const padCol: [number, number, number] = [230, 186, 84];
  return {
    h: pad ? 0.9 : metal ? 0.7 : 0.22,
    rgb: pad ? padCol : metal ? trace : board,
    s: pad ? 0.95 : metal ? 0.88 : 0.04,
  };
}

function honey(u: number, v: number, seed: number): Pix {
  const scale = 8;
  const y = v * scale;
  const row = Math.floor(y);
  const x = u * scale + (row % 2 ? 0.5 : 0);
  const col = Math.floor(x);
  const fx = x - col;
  const fy = y - row;
  const dx = Math.abs(fx - 0.5);
  const dy = Math.abs(fy - 0.5);
  const dist = Math.max(dx * 0.9 + dy * 0.45, dy);
  const cell = clamp01((0.48 - dist) / 0.48);
  const id = hash2(col, row, seed);
  const h = 0.18 + Math.pow(cell, 1.3) * 0.75;
  const rgb = mix3([150, 78, 16], [244, 196, 64], 0.35 + cell * 0.55 + id * 0.1);
  return { h, rgb, s: 0.55 + cell * 0.4 };
}

function marble(u: number, v: number, seed: number): Pix {
  const n = fbm(u * 1.4, v * 1.4, seed);
  const vein = Math.abs(Math.sin((u * 5 + n * 4.5) * Math.PI * 2));
  const t = clamp01((vein - 0.15) / 0.7);
  const rgb = mix3([86, 96, 112], [244, 240, 234], t);
  return { h: 0.5 + (n - 0.5) * 0.12, rgb, s: 0.62 + t * 0.28 };
}

function metal(u: number, v: number, seed: number, gold: boolean): Pix {
  const crack = crackMask(u, v, seed);
  const brushed = fbm(u * 7.5, v * 1.4, seed);
  const h = 0.64 + (brushed - 0.5) * 0.16 - crack * 0.5;
  const rgb: [number, number, number] = gold
    ? mix3([150, 96, 28], [244, 208, 110], 0.42 + brushed * 0.4)
    : mix3([132, 140, 150], [232, 236, 242], 0.4 + brushed * 0.45);
  return { h, rgb, s: gold ? 0.92 : 0.97 };
}

function normalsFromHeight(height: Float32Array, size: number, strength: number) {
  const out = new Uint8ClampedArray(size * size * 4);
  const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)];
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const hL = at(x - 1, y);
      const hR = at(x + 1, y);
      const hU = at(x, y - 1);
      const hD = at(x, y + 1);
      let nx = -(hR - hL) * strength;
      let ny = -(hU - hD) * strength;
      let nz = 1;
      const len = Math.hypot(nx, ny, nz) || 1;
      nx /= len;
      ny /= len;
      nz /= len;
      const o = (y * size + x) * 4;
      out[o] = (nx * 0.5 + 0.5) * 255;
      out[o + 1] = (ny * 0.5 + 0.5) * 255;
      out[o + 2] = (nz * 0.5 + 0.5) * 255;
      out[o + 3] = 255;
    }
  }
  return out;
}

function canvasFrom(size: number, data: Uint8ClampedArray) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const image = ctx.createImageData(size, size);
  image.data.set(data);
  ctx.putImageData(image, 0, 0);
  return canvas;
}

const STRENGTH: Record<TextureStyle, number> = {
  checker: 5.5,
  brick: 7,
  wood: 3.2,
  scales: 5,
  candy: 2.2,
  stone: 5.5,
  circuit: 4.5,
  honey: 4.2,
  marble: 1.1,
  gold: 3.4,
  silver: 2.6,
};

export function generateMaps(style: TextureStyle, seed: number): MapSet {
  const height = new Float32Array(SIZE * SIZE);
  const color = new Uint8ClampedArray(SIZE * SIZE * 4);
  const spec = new Float32Array(SIZE * SIZE);
  const bloom = new Uint8ClampedArray(SIZE * SIZE * 4);
  const reflect = new Float32Array(SIZE * SIZE);
  paint(style, SIZE, seed, height, color, spec, bloom, reflect);
  const normal = normalsFromHeight(height, SIZE, STRENGTH[style]);
  const specBytes = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let i = 0; i < spec.length; i++) {
    const v = Math.round(clamp01(spec[i]) * 255);
    const o = i * 4;
    specBytes[o] = v;
    specBytes[o + 1] = v;
    specBytes[o + 2] = v;
    specBytes[o + 3] = 255;
  }
  const reflectBytes = new Uint8ClampedArray(SIZE * SIZE * 4);
  for (let i = 0; i < reflect.length; i++) {
    const v = Math.round(clamp01(reflect[i]) * 255);
    const o = i * 4;
    reflectBytes[o] = v;
    reflectBytes[o + 1] = v;
    reflectBytes[o + 2] = v;
    reflectBytes[o + 3] = 255;
  }
  return {
    color: canvasFrom(SIZE, color),
    normal: canvasFrom(SIZE, normal),
    specular: canvasFrom(SIZE, specBytes),
    bloom: canvasFrom(SIZE, bloom),
    reflect: canvasFrom(SIZE, reflectBytes),
  };
}

export function matcapCanvas() {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return canvas;
  const data = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / (size - 1)) * 2 - 1;
      const ny = 1 - (y / (size - 1)) * 2;
      const r2 = nx * nx + ny * ny;
      const o = (y * size + x) * 4;
      if (r2 > 1) {
        data.data[o] = 18;
        data.data[o + 1] = 20;
        data.data[o + 2] = 26;
        data.data[o + 3] = 255;
        continue;
      }
      const nz = Math.sqrt(1 - r2);
      const key = Math.max(0, nx * -0.35 + ny * 0.72 + nz * 0.55);
      const fill = Math.max(0, nx * 0.4 + ny * -0.2 + nz * 0.4);
      const spec = Math.pow(Math.max(0, nx * -0.2 + ny * 0.55 + nz * 0.8), 18);
      const r = Math.min(255, 28 + key * 210 + fill * 40 + spec * 180);
      const g = Math.min(255, 24 + key * 160 + fill * 55 + spec * 160);
      const b = Math.min(255, 32 + key * 90 + fill * 80 + spec * 120);
      data.data[o] = r;
      data.data[o + 1] = g;
      data.data[o + 2] = b;
      data.data[o + 3] = 255;
    }
  }
  ctx.putImageData(data, 0, 0);
  return canvas;
}
