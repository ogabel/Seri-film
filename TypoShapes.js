// So'z guli: nuqta bulutlari shakllari. Har bir shakl n ta nuqta {x,y,d} qaytaradi (x,y: -1..1, d: chuqurlik 0..1)
function mk(seed) {
  let a = seed || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const TILT = 0.62;
const FT = 1.0;
const proj = (x, y, z, cy = 0, tl = TILT) => {
  const c = Math.cos(tl), s = Math.sin(tl);
  return { x, y: y * c - z * s + cy, d: Math.max(0, Math.min(1, 0.5 + (y * s + z * c) * 0.9)) };
};

export function flower(n, seed = 5) {
  const r = mk(seed);
  const P = 6 + Math.floor(r() * 4); // barg soni 6..9
  const T = 0.38 + r() * 0.12; // ko'rish burchagi
  const ct = Math.cos(T), st = Math.sin(T);
  const BASE = 0.12; // gul markazi (pastki nuqtasi)
  const pt = (x, y, h, big = 0) => ({ x: x * 0.85, y: BASE - (h * ct - y * st) * 0.85, d: Math.max(0.05, Math.min(1, 0.55 + y * 0.45 + big)) });
  const out = [];
  const nPet = Math.floor(n * 0.6), nSt = Math.floor(n * 0.2), nStem = n - nPet - nSt;
  for (let i = 0; i < nPet; i++) {
    const k = Math.floor(r() * P);
    const a = (k / P) * Math.PI * 2 + (r() - 0.5) * 0.05;
    const u = Math.pow(r(), 0.8);
    const kind = r();
    const v = kind < 0.6 ? (r() < 0.5 ? -1 : 1) * (0.94 + r() * 0.06) : kind < 0.75 ? (r() - 0.5) * 0.1 : (r() * 2 - 1) * 0.9;
    const rad = 0.92 * Math.pow(u, 1.25);
    const h = 0.82 * u - 0.32 * u * u + 0.08;
    const half = 0.3 * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.6)), 0.9) * (1 - 0.15 * u);
    const tx = -Math.sin(a) * v * half, ty = Math.cos(a) * v * half;
    out.push(pt(Math.cos(a) * rad + tx, Math.sin(a) * rad + ty, h));
  }
  for (let i = 0; i < nSt; i++) {
    const f = i % 9;
    const a = (f / 9) * Math.PI * 2 + 0.3 + (f % 2) * 0.2;
    const tip = r() < 0.16;
    const u = tip ? 0.97 + r() * 0.05 : Math.pow(r(), 0.9);
    const rad = (0.5 + (f % 3) * 0.12) * Math.pow(u, 1.1);
    const h = 1.15 * u - 0.3 * u * u + 0.1 + (f % 3) * 0.05;
    out.push(pt(Math.cos(a) * rad, Math.sin(a) * rad, h, tip ? 0.3 : 0));
  }
  for (let i = 0; i < nStem; i++) {
    const t = r();
    if (i % 4 === 0) {
      const s = i % 8 === 0 ? 1 : -1;
      const a = r() * Math.PI;
      out.push({ x: s * (0.04 + 0.34 * Math.sin(a) * (0.4 + 0.6 * t)) * 0.85, y: BASE + 0.32 + 0.2 * t + 0.08 * Math.cos(a) , d: 0.35 });
    } else out.push({ x: 0.04 * Math.sin(t * 4) * 0.85, y: BASE + 0.05 + t * 0.8, d: 0.4 });
  }
  return out;
}

export function heart(n, seed = 3) {
  const r = mk(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const t = r() * Math.PI * 2;
    const k = r() < 0.5 ? 1 : [0.82, 0.62, 0.4][Math.floor(r() * 3)] * (0.9 + r() * 0.2);
    const x = (16 * Math.pow(Math.sin(t), 3)) / 17;
    const y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17;
    const z = (r() - 0.5) * 0.3;
    const jit = k === 1 ? 0.012 : 0.02;
    out.push({ x: x * 0.92 * k + (r() - 0.5) * jit, y: (y * 0.92 - 0.02) * k + (r() - 0.5) * jit, d: 0.5 + z });
  }
  return out;
}

export function spiral(n, seed = 7) {
  const r = mk(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const arm = i % 3;
    const t = Math.pow(r(), 0.8);
    const th = t * 5.2 + (arm * Math.PI * 2) / 3;
    const rad = 0.06 + t * 0.92;
    const sc = (r() - 0.5) * 0.09 * (0.4 + t);
    out.push(proj(Math.cos(th) * rad + sc, Math.sin(th) * rad + sc, (r() - 0.5) * 0.12 * (1 - t), -0.05));
  }
  return out;
}

export function sphere(n, seed = 9) {
  const r = mk(seed);
  const out = [];
  for (let i = 0; i < n; i++) {
    const y = 1 - (i + 0.5) * (2 / n);
    const rad = Math.sqrt(1 - y * y);
    const th = i * 2.399963 + r() * 0.05;
    const x = Math.cos(th) * rad, z = Math.sin(th) * rad;
    const c = Math.cos(0.4), s = Math.sin(0.4);
    const yy = y * c - z * s, zz = y * s + z * c;
    out.push({ x: x * 0.92, y: yy * 0.92, d: (zz + 1) / 2 });
  }
  return out;
}
export const SHAPES = [flower, heart, spiral, sphere];
