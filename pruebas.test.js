// Pruebas del procesamiento de píxeles. Uso: node pruebas.test.js
// Lee los módulos directamente de index.html, así se prueba lo que de verdad se publica.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const scripts = [...fs.readFileSync(path.join(__dirname, 'index.html'), 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
scripts.forEach((code) => new Function(code)); // todos los scripts deben tener sintaxis válida
function load(marca) {
  const code = scripts.find((c) => c.includes(marca)), module = { exports: {} };
  assert(code, 'no se encontró ' + marca);
  new Function('module', code)(module);
  return module.exports;
}
const { fillRect } = load('api = { fillRect');
const { blurRect, pixelateRect, adjust, isNeutral } = load('api = { blurRect');

// ---------- relleno ----------
{
  const W = 120, H = 80;
  function gradient() {
    const d = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4;
      d[i] = x * 2; d[i + 1] = y * 3; d[i + 2] = 100; d[i + 3] = 255;
    }
    return d;
  }
  function stamp(d, r) {
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++) {
      const i = (y * W + x) * 4; d[i] = 255; d[i + 1] = 255; d[i + 2] = 255;
    }
  }
  function meanErr(a, b, r) {
    let s = 0, n = 0;
    for (let y = r.y; y < r.y + r.h; y++) for (let x = r.x; x < r.x + r.w; x++)
      for (let c = 0; c < 3; c++) { s += Math.abs(a[(y * W + x) * 4 + c] - b[(y * W + x) * 4 + c]); n++; }
    return s / n;
  }

  // 1) Región interior: el degradado se recupera casi exacto y fuera no cambia
  let ref = gradient(), img = gradient();
  let r = { x: 80, y: 50, w: 30, h: 15 };
  stamp(img, r);
  const before = Uint8ClampedArray.from(img);
  fillRect(img, W, H, r, { margin: 0 });
  assert(meanErr(img, ref, r) < 2, 'error interior ' + meanErr(img, ref, r));
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    if (x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h) continue;
    for (let c = 0; c < 4; c++) assert.strictEqual(img[(y * W + x) * 4 + c], before[(y * W + x) * 4 + c]);
  }

  // 2) Región pegada a la esquina (sin bordes en dos lados)
  img = gradient(); r = { x: W - 30, y: H - 15, w: 30, h: 15 };
  stamp(img, r); fillRect(img, W, H, r, { margin: 2 });
  assert(meanErr(img, ref, r) < 12, 'error esquina ' + meanErr(img, ref, r));

  // 3) Casos límite: sin errores
  fillRect(img, W, H, { x: 0, y: 0, w: W, h: H });
  fillRect(img, W, H, { x: -10, y: -10, w: 5, h: 5 });
  console.log('relleno OK');
}

// ---------- efectos ----------
{
  const W = 40, H = 30;
  const mk = (f) => { const d = new Uint8ClampedArray(W * H * 4); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4; const [r, g, b] = f(x, y); d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = 255; } return d; };
  const at = (d, x, y) => { const i = (y * W + x) * 4; return [d[i], d[i + 1], d[i + 2]]; };

  // blur: color plano no cambia; ruido se suaviza; fuera de la zona no cambia
  let d = mk(() => [100, 150, 200]);
  blurRect(d, W, H, { x: 5, y: 5, w: 20, h: 15 }, 4);
  assert.deepStrictEqual(at(d, 10, 10), [100, 150, 200]);
  d = mk((x, y) => ((x + y) % 2 ? [255, 255, 255] : [0, 0, 0]));
  const out = at(d, 0, 0);
  blurRect(d, W, H, { x: 5, y: 5, w: 20, h: 15 }, 3);
  const m = at(d, 15, 12);
  assert(m[0] > 100 && m[0] < 155, 'ajedrez debe tender a gris: ' + m[0]);
  assert.deepStrictEqual(at(d, 0, 0), out);

  // pixelado: bloques uniformes
  d = mk((x, y) => [x * 6, y * 8, 50]);
  pixelateRect(d, W, H, { x: 0, y: 0, w: 16, h: 16 }, 8);
  assert.deepStrictEqual(at(d, 1, 1), at(d, 6, 6));
  assert.notDeepStrictEqual(at(d, 1, 1), at(d, 9, 1));

  // ajustes
  assert(isNeutral({ brightness: 0, contrast: 0, saturation: 0, gray: false }));
  d = mk(() => [100, 100, 100]); adjust(d, { brightness: 20 });
  assert(at(d, 0, 0)[0] > 140 && at(d, 0, 0)[0] < 160);
  d = mk(() => [200, 80, 40]); adjust(d, { gray: true });
  const g = at(d, 3, 3); assert(g[0] === g[1] && g[1] === g[2] || Math.abs(g[0] - g[2]) <= 1);
  d = mk(() => [128, 128, 128]); adjust(d, { contrast: 50 });
  assert(Math.abs(at(d, 0, 0)[0] - 128) < 3); // gris medio casi no cambia
  d = mk((x) => [x < 20 ? 90 : 170, 128, 128]); adjust(d, { contrast: 60 });
  assert(at(d, 0, 0)[0] < 90 && at(d, 30, 0)[0] > 170);
  console.log('efectos OK');
}

// ---------- seguimiento ----------
{
  const { Tracker, at, pixels } = load('api = { Tracker');
  const W = 200, H = 120, B = 30;
  // Objeto con textura que cruza un fondo con otra textura
  const cuadro = (ox, oy) => {
    const d = new Uint8ClampedArray(W * H * 4);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const i = (y * W + x) * 4, u = x - ox, v = y - oy;
      const dentro = u >= 0 && v >= 0 && u < B && v < B;
      const c = dentro ? [200 + 50 * Math.sin(u / 3), 90 + 60 * Math.cos(v / 4), 60 + (u > v ? 80 : 0)] : [70 + 30 * Math.sin(x / 9), 110 + 30 * Math.cos(y / 7), 120];
      d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255;
    }
    return { pix: pixels(d), w: W, h: H };
  };
  const pos = (n) => [20 + n * 3, 40 + Math.round(20 * Math.sin(n / 6))];
  const tr = new Tracker(cuadro(...pos(0)), { x: pos(0)[0] / W, y: pos(0)[1] / H, w: B / W, h: B / H });
  assert(tr.ok);
  const keys = [];
  for (let n = 1; n <= 45; n++) {
    const r = tr.step(cuadro(...pos(n)));
    assert(r.ok && Math.abs(r.x * W - pos(n)[0]) < 3 && Math.abs(r.y * H - pos(n)[1]) < 3, 'se desvió en ' + n);
    keys.push(Object.assign({ t: n }, r));
  }
  const m = at(keys, 10.5); // interpola y deja margen
  assert(m.w > keys[9].w && m.x < keys[10].x && m.x + m.w > keys[9].x + keys[9].w);
  assert(!new Tracker({ pix: new Uint8Array(W * H * 3).fill(128), w: W, h: H }, { x: 0.2, y: 0.2, w: 0.2, h: 0.2 }).ok);
  console.log('seguimiento OK');
}
