/* Every character, drawn in code. Parts are painted once as vectors, cached as
   bitmaps, then posed each frame. Origin of a character = middle of its feet. */
(function (root) {
'use strict';
const TAU = Math.PI * 2, OUT = '#21143a', COUT = '#3a0f2c';
const sin = Math.sin, cos = Math.cos, abs = Math.abs, max = Math.max, min = Math.min;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
const ease = { out:t => 1 - (1 - t) ** 3, in:t => t * t * t, back:t => 1 + 2.7 * (t - 1) ** 3 + 1.7 * (t - 1) ** 2, io:t => t < .5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2 };
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);

const parts = {}; let RES = 2;
const A = { tint:null, tintA:0, vector:false };
function def(name, box, draw) { parts[name] = { box, draw, bmp:null, t:{} }; }
function bake(p) { const [x, y, w, h] = p.box, cv = document.createElement('canvas'); cv.width = Math.ceil(w * RES); cv.height = Math.ceil(h * RES);
  const c = cv.getContext('2d'); c.scale(RES, RES); c.translate(-x, -y); c.lineJoin = c.lineCap = 'round'; p.draw(c); return cv; }
function tinted(p, col) { if (p.t[col]) return p.t[col]; const s = p.bmp || (p.bmp = bake(p)), cv = document.createElement('canvas'); cv.width = s.width; cv.height = s.height;
  const c = cv.getContext('2d'); c.drawImage(s, 0, 0); c.globalCompositeOperation = 'source-atop'; c.fillStyle = col; c.fillRect(0, 0, cv.width, cv.height); return p.t[col] = cv; }
function put(c, name, x, y, r, sx, sy) {
  const p = parts[name], b = p.box; c.save(); c.translate(x || 0, y || 0); if (r) c.rotate(r); if (sx !== undefined) c.scale(sx, sy === undefined ? sx : sy);
  if (A.vector) { c.lineJoin = c.lineCap = 'round'; p.draw(c); } else c.drawImage(p.bmp || (p.bmp = bake(p)), b[0], b[1], b[2], b[3]);
  if (A.tintA > 0 && !A.vector) { const a = c.globalAlpha; c.globalAlpha = a * A.tintA; c.drawImage(tinted(p, A.tint), b[0], b[1], b[2], b[3]); c.globalAlpha = a; }
  c.restore();
}
function grad(c, y0, y1, cols) { const g = c.createLinearGradient(0, y0, 0, y1); cols.forEach((k, i) => g.addColorStop(i / (cols.length - 1), k)); return g; }
/* the house style: flat colour, a crescent of shade bottom-right, a rim of light top-left, one dark outline */
function cel(c, d, o) {
  const p = typeof d === 'string' ? new Path2D(d) : d, ow = o.w === undefined ? 4 : o.w;
  c.save(); c.clip(p); c.fillStyle = Array.isArray(o.f) ? grad(c, o.y0 === undefined ? -40 : o.y0, o.y1 === undefined ? 40 : o.y1, o.f) : o.f; c.fill(p);
  const ring = (dx, dy, col) => { const q = new Path2D(); q.rect(-3000, -3000, 8000, 8000); q.addPath(p, new DOMMatrix([1, 0, 0, 1, dx, dy])); c.fillStyle = col; c.fill(q, 'evenodd'); };
  const k = o.k === undefined ? 7 : o.k;
  if (o.s) ring(-k, -k, o.s); if (o.l) ring(k * .55, k * .6, o.l);
  if (o.in) o.in(c); c.restore();
  if (ow) { c.lineWidth = ow; c.strokeStyle = o.o || OUT; c.stroke(p); }
}
function line(c, d, col, w) { c.strokeStyle = col; c.lineWidth = w; c.stroke(new Path2D(d)); }
function el(c, x, y, rx, ry, f, r) { c.beginPath(); c.ellipse(x, y, rx, ry, r || 0, 0, TAU); c.fillStyle = f; c.fill(); }
const oval = (x, y, rx, ry) => `M${x - rx},${y} a${rx},${ry} 0 1,0 ${rx * 2},0 a${rx},${ry} 0 1,0 ${-rx * 2},0 Z`;
/* o: look x/y, lid 0..1 (from the top), tilt of the lid, lid colour, iris colour, shut, low (bottom lid) */
function eye(c, x, y, rx, ry, o) {
  const p = new Path2D(); p.ellipse(x, y, rx, ry, 0, 0, TAU); c.save(); c.fillStyle = o.white || '#fffdf4'; c.fill(p); c.clip(p);
  if (!o.shut) { const ix = x + (o.lx || 0) * rx * .42, iy = y + (o.ly || 0) * ry * .4, ir = o.ir || .62; if (o.iris) el(c, ix, iy, rx * (ir + .16), rx * (ir + .16), o.iris);
    el(c, ix, iy, rx * (o.pr || ir - .08), rx * (o.pr || ir - .08), '#1a0f2b'); el(c, ix - rx * .22, iy - ry * .26, rx * .24, rx * .24, '#fff'); }
  const lid = o.shut ? 1 : o.lid || 0; if (lid > 0) { c.save(); c.translate(x, y - ry + lid * ry * 2); c.rotate(o.shut ? 0 : o.tilt || 0); c.fillStyle = o.lc || '#333'; c.fillRect(-rx * 3, -ry * 6, rx * 6, ry * 6); c.fillStyle = 'rgba(20,8,40,.35)'; c.fillRect(-rx * 3, -1, rx * 6, 3); c.restore(); }
  if (o.low) { c.fillStyle = o.lc; c.fillRect(x - rx * 2, y + ry - o.low * ry * 2, rx * 4, ry * 4); }
  c.restore(); c.lineWidth = o.ow || 3; c.strokeStyle = o.o || OUT; c.stroke(p);
  if (o.shut) { c.beginPath(); c.arc(x, y - ry * .3, rx * .8, .25 * Math.PI, .75 * Math.PI); c.stroke(); }
}
const blink = (t, id) => { const u = (t + (id || 0) * 1.37) % 3.7; return u < .13; };

/* ============ HEROES ============ */
// --- Captain Quill, belted kingfisher ---
const Q = { b:['#5cc4ff','#2f7ff0','#1d4fc4'], s:'#173a9c', l:'#a5e6ff' };
def('q.tail', [-52,-16,60,36], c => { cel(c, 'M4,-10 C-14,-12 -34,-8 -48,0 L-40,4 L-46,12 C-26,16 -8,14 6,10 Z', { f:Q.b, y0:-12, y1:16, s:Q.s, l:Q.l, k:4 }); line(c, 'M-36,5 L-10,3', '#cfeeff', 3); });
def('q.body', [-36,-46,74,92], c => { cel(c, 'M-4,-42 C22,-42 33,-18 31,6 C29,30 14,40 -2,40 C-20,40 -32,26 -31,2 C-30,-24 -20,-42 -4,-42 Z', { f:Q.b, y0:-42, y1:40, s:Q.s, l:Q.l, in:c => {
    c.fillStyle = '#fff8ea'; c.fill(new Path2D('M8,-44 C-4,-20 -6,14 4,42 L40,40 L40,-44 Z')); c.fillStyle = '#d9cde6'; c.fill(new Path2D('M31,-10 C30,20 20,36 2,42 L40,42 L40,-10 Z'));
    c.fillStyle = '#c4532d'; c.fill(new Path2D('M-3,-4 C10,4 24,4 36,-4 L36,9 C22,16 8,15 -5,9 Z')); c.fillStyle = '#ee8850'; c.fill(new Path2D('M-3,-4 C10,4 24,4 36,-4 L36,-1 C22,7 8,7 -4,0 Z')); } });
  line(c, 'M8,22 q4,5 8,0 M17,26 q4,4 8,-1', '#cdbfdc', 2.5); });
def('q.head', [-68,-74,104,112], c => { cel(c, 'M28,-8 C30,-28 16,-41 3,-43 C2,-54 -3,-64 -12,-70 C-10,-58 -14,-50 -18,-45 C-24,-56 -34,-63 -46,-64 C-38,-54 -36,-44 -36,-37 C-44,-42 -54,-43 -64,-39 C-52,-33 -44,-25 -41,-18 C-48,-17 -56,-13 -61,-6 C-50,-5 -40,1 -35,10 C-26,28 -4,34 10,29 C22,24 27,10 28,-8 Z',
    { f:Q.b, y0:-66, y1:32, s:Q.s, l:Q.l, in:c => { c.fillStyle = '#fff8ea'; c.fill(new Path2D('M-34,14 C-20,8 2,14 30,8 L30,40 L-34,40 Z')); c.fillStyle = '#d9cde6'; c.fill(new Path2D('M-34,24 C-14,24 10,26 30,18 L30,40 L-34,40 Z')); } });
  line(c, 'M-10,-60 C-9,-50 -8,-44 -4,-36 M-40,-58 C-32,-50 -28,-42 -24,-32 M-54,-38 C-44,-33 -36,-27 -32,-20 M-52,-9 C-42,-8 -36,-4 -30,2', '#8fdcff', 3.4); });
def('q.beak1', [-6,-16,74,30], c => { cel(c, 'M-2,-12 C18,-13 44,-5 64,5 C44,9 18,10 -2,9 Z', { f:['#66709c','#39406b'], y0:-12, y1:9, s:'#232850', l:'#a9b4dd', k:4 }); el(c, 12, -4, 3.4, 1.7, '#1c1b3a', .2); });
def('q.beak2', [-6,-8,62,22], c => cel(c, 'M-2,-4 L52,2 C36,10 16,12 -2,9 Z', { f:['#ffb469','#e07a4a'], y0:-4, y1:10, s:'#ab4a3a', k:3 }));
def('q.wing', [-44,-14,64,64], c => { cel(c, 'M10,-8 C18,4 14,24 -2,36 C-12,43 -26,45 -40,42 C-34,38 -32,35 -32,33 C-38,33 -42,31 -43,28 C-36,26 -33,22 -32,19 C-34,2 -10,-16 10,-8 Z', { f:['#49b2ff','#2563d8','#183f9f'], y0:-10, y1:44, s:'#122f80', l:Q.l, k:5 });
  line(c, 'M-26,14 C-18,20 -8,18 2,8 M-30,28 C-20,30 -8,26 3,16', '#fff8ea', 3); });
def('q.scarf', [-36,-18,78,36], c => cel(c, 'M-28,-10 C-10,-2 16,-2 32,-12 C38,-4 36,6 28,10 C10,18 -14,16 -28,8 C-34,4 -34,-6 -28,-10 Z', { f:['#ff5a72','#d61f56'], y0:-12, y1:14, s:'#97104a', l:'#ff9fa6', k:4 }));
def('q.tie', [-60,-14,66,32], c => cel(c, 'M2,-9 C-16,-14 -34,-4 -56,-8 L-48,2 L-55,13 C-34,14 -16,8 3,8 Z', { f:['#ff5a72','#d61f56'], y0:-12, y1:14, s:'#97104a', l:'#ff9fa6', k:4 }));
def('q.quill', [-32,-10,66,20], c => { cel(c, 'M30,0 C16,-8 -8,-9 -28,-6 L-20,0 L-28,6 C-8,9 16,8 30,0 Z', { f:['#d4f3ff','#4aa6ff'], y0:-8, y1:8, s:'#2160cf', w:3, k:3 }); line(c, 'M-20,0 L28,0', '#fff', 2.4); });
def('q.quillH', [-38,-14,78,28], c => { cel(c, 'M37,0 C20,-11 -10,-12 -34,-8 L-24,0 L-34,8 C-10,12 20,11 37,0 Z', { f:['#fff3c4','#ff9d4f'], y0:-10, y1:10, s:'#e2433f', w:3.4, k:3 }); line(c, 'M-24,0 L34,0', '#fff', 3); });
def('foot', [-12,-6,30,16], c => cel(c, 'M-6,-3 C2,-6 12,-2 14,4 C10,7 -4,7 -9,5 C-10,1 -9,-2 -6,-3 Z', { f:'#ff9d5c', s:'#c95635', k:3, w:3.4 }));
def('footD', [-12,-6,30,16], c => cel(c, 'M-6,-3 C2,-6 12,-2 14,4 C10,7 -4,7 -9,5 C-10,1 -9,-2 -6,-3 Z', { f:'#5a5474', s:'#36304f', k:3, w:3.4 }));

function quill(c, p) {
  const t = p.t, b = sin(t * 3.4), atk = p.atk; let lean = 0, wing = .15 + b * .05, open = 0, hx = 0;
  if (atk >= 0) { const w = seg(atk, 0, .13), s = seg(atk, .13, .2), r = ease.out(seg(atk, .2, .5)); wing = lerp(lerp(.15, 1.5, ease.out(w)), -1.5, s) * (1 - r) + .15 * r; lean = (-.1 * w + .24 * s) * (1 - r); hx = (-3 * w + 9 * s) * (1 - r); open = s * (1 - r); }
  if (p.power >= 0 && p.power < .4) { const u = p.power / .38; lean = -.35 * u; wing = 2.4 * u; c.translate(-12 * u + sin(t * 70) * 1.5 * u, 4 * u); }
  if (p.cheer) { wing = 1.9 + sin(t * 14) * .5; open = .7; }
  if (p.dive) { wing = 2.75 + sin(t * 30) * .12; c.translate(-46, -62); c.rotate(1.32); c.translate(0, 40); }
  put(c, 'foot', -9, -4, p.dive ? .9 : 0); put(c, 'foot', 11, -4, p.dive ? .9 : 0);
  c.save(); c.translate(0, -8); c.rotate(lean); c.translate(0, -34 - b * 1.3);
  put(c, 'q.tail', -24, 16, .28 + b * .05); put(c, 'q.wing', 24, -10, -wing * .5 - .4, -.75, .75);
  put(c, 'q.body', 0, 0, 0, 1, 1 + b * .018);
  c.save(); c.translate(hx, b * -1.2);
  put(c, 'q.tie', -22, -30, (p.dive ? -1.1 : .3) + sin(t * 5.2) * .13 - lean, 1, 1 + sin(t * 7) * .08); 
  c.save(); c.translate(5, -61); c.rotate(p.dive ? -1.24 : -lean * .5 + b * .015);
  put(c, 'q.beak2', 20, 9, open * .32); put(c, 'q.head', 0, 0); put(c, 'q.beak1', 20, 2, -open * .2);
  const sh = blink(t, p.id) || p.ouch, o = { iris:'#e59a2c', lc:'#1f56c8', lid:p.cheer ? 0 : .26, tilt:.26, lx:p.lx === undefined ? .5 : p.lx, ly:p.ly || 0, shut:sh, low:p.cheer ? .3 : 0 };
  eye(c, 19, -12, 7.5, 11, { ...o, tilt:-.1 }); eye(c, 1, -10, 11, 13, o); el(c, 11, 5, 5, 3, 'rgba(255,248,234,.9)', -.4);
  c.restore(); put(c, 'q.scarf', 2, -31, -.02); c.restore();
  put(c, 'q.wing', -8, -8, wing); if (atk >= 0 && atk < .15) put(c, 'q.quill', -34, -44, -.5);
  c.restore();
}

// --- Pocket, magpie ---
const K = { b:['#4a3f78','#2a2148','#1a1433'], s:'#0f0b22', l:'#7f73bd' };
def('p.tail', [-92,-16,100,34], c => { cel(c, 'M4,-11 C-24,-13 -60,-10 -88,2 C-62,12 -26,15 4,12 Z', { f:['#3fc9b8','#2b6bb5','#3a2a7a'], y0:-12, y1:14, s:'#211a55', l:'#a4ffe0', k:4 }); line(c, 'M-72,1 L-8,0', '#9ff5e2', 2.5); });
def('p.body', [-34,-42,68,84], c => cel(c, 'M0,-38 C20,-38 29,-14 28,6 C26,28 14,36 0,36 C-18,36 -29,24 -28,2 C-27,-20 -18,-38 0,-38 Z', { f:['#fffaf0','#efe3f3'], s:'#bda9d2', l:'#fff', in:c => { c.fillStyle = grad(c, -40, 10, K.b); c.fill(new Path2D('M-40,-44 H40 V-10 C24,8 6,2 -4,-2 C-16,2 -26,0 -40,-8 Z')); } }));
def('p.head', [-34,-34,66,66], c => { cel(c, 'M-28,2 C-30,-18 -14,-30 2,-30 C18,-30 28,-18 27,-2 C26,16 14,27 -2,27 C-18,27 -27,18 -28,2 Z', { f:K.b, y0:-30, y1:27, s:K.s, l:K.l, k:6 }); line(c, 'M-20,-10 C-14,-20 -6,-24 4,-24', '#9d92da', 3); });
def('p.tuft', [-16,-24,26,28], c => cel(c, 'M6,2 C6,-10 0,-18 -12,-21 C-8,-14 -10,-6 -8,2 Z', { f:'#33295a', s:K.s, k:3 }));
def('p.beak', [-4,-12,46,24], c => { cel(c, 'M-1,-8 C14,-10 30,-3 38,6 C24,8 10,8 -1,8 Z', { f:['#57507c','#29223f'], y0:-8, y1:8, s:'#150f28', l:'#9e97c6', k:3, w:3.6 }); });
def('p.beak2', [-4,-6,38,18], c => cel(c, 'M-1,-3 L30,2 C18,9 8,9 -1,7 Z', { f:'#e0607c', s:'#8f2b56', k:3, w:3.6 }));
def('p.wing', [-54,-12,72,58], c => { cel(c, 'M10,-8 C17,6 10,22 -6,30 C-22,38 -40,40 -52,36 C-36,20 -26,-18 10,-8 Z', { f:['#fffaf0','#fffaf0','#36b8d6','#2f4fc0'], y0:-10, y1:38, s:'#2a2468', l:'#fff', k:4 }); line(c, 'M-42,33 C-26,28 -10,20 2,8 M-32,26 C-18,20 -8,14 0,4', '#23205c', 2.6); });
def('p.bag', [-26,-14,52,46], c => { cel(c, 'M-20,-4 C-24,14 -20,26 0,27 C20,26 24,14 20,-4 Z', { f:['#c98a4f','#8f5230'], y0:-4, y1:26, s:'#613019', l:'#f0bb7c', k:5 }); cel(c, 'M-22,-8 C-10,-13 10,-13 22,-8 C22,4 10,10 0,10 C-10,10 -22,4 -22,-8 Z', { f:['#dfa463','#ad6a3c'], y0:-10, y1:10, s:'#7c4322', l:'#ffd59a', k:3 }); el(c, 0, 8, 4.5, 4.5, OUT); el(c, 0, 8, 2.8, 2.8, '#ffe07a'); });

function pocket(c, p) {
  const t = p.t, b = sin(t * 3), a = p.atk >= 0 ? sin(clamp(p.atk / .8, 0, 1) * Math.PI) : 0, pw = p.power >= 0 ? sin(clamp(p.power / 1.1, 0, 1) * Math.PI) : 0, j = max(a, pw), up = p.cheer ? abs(sin(t * 8)) : j;
  c.translate(0, -up * 14);
  put(c, 'footD', -8, -4 + up * 8); put(c, 'footD', 10, -4 + up * 8);
  c.save(); c.translate(0, -42 - b * 1.2); c.rotate(-.05 + pw * sin(t * 40) * .06);
  put(c, 'p.tail', -18, 14, .62 + b * .05 + up * .4); put(c, 'p.body', 0, 0, 0, 1, 1 + b * .02);
  line(c, 'M-18,-22 C0,-6 14,4 18,16', OUT, 7); line(c, 'M-18,-22 C0,-6 14,4 18,16', '#b57440', 3.6);
  c.save(); c.translate(4, -52 + b * -1); c.rotate(-up * .22 + sin(t * .9) * .05);
  put(c, 'p.tuft', -8, -25, -.2 + b * .08); put(c, 'p.beak2', 20, 6, up * .4); put(c, 'p.head', 0, 0); put(c, 'p.beak', 20, 2, -up * .22);
  const sh = blink(t, p.id) || p.ouch, look = sin(t * .7 + (p.id || 0)) * .8, o = { iris:'#3fc3d4', lx:up > .2 ? .1 : look, ly:up > .2 ? -.5 : .1, lc:'#2f2654', lid:up > .2 ? 0 : .22, tilt:-.12, shut:sh };
  eye(c, 19, -8, 7, 9.5, o); eye(c, 1, -7, 10.5, 12, o);
  c.lineWidth = 6; c.strokeStyle = OUT; c.beginPath(); c.arc(1, -7, 15, 0, TAU); c.stroke(); c.lineWidth = 3.2; c.strokeStyle = '#ffd35c'; c.stroke(); line(c, 'M-11,3 C-18,14 -20,24 -16,34', '#ffd35c', 2);
  c.beginPath(); c.arc(1, -7, 12, -2.6, -1.8); c.lineWidth = 2.4; c.strokeStyle = 'rgba(255,255,255,.75)'; c.stroke();
  c.restore();
  put(c, 'p.bag', 20, 20, sin(t * 3 + 1) * .05 + pw * sin(t * 45) * .2, 1 + j * .12); put(c, 'p.wing', -8, -10, .1 + b * .05 + up * .9);
  c.restore();
}

// --- Mortimer, shoebill ---
const M = { b:['#b3b2dc','#8583b8','#5c5890'], s:'#443f75', l:'#dedcf8' };
def('m.body', [-52,-62,104,122], c => { cel(c, 'M0,-56 C28,-56 44,-30 46,0 C47,34 32,54 2,55 C-30,55 -47,36 -46,2 C-45,-30 -28,-56 0,-56 Z', { f:M.b, y0:-56, y1:55, s:M.s, l:M.l, k:9 }); line(c, 'M4,8 q6,7 12,0 M18,20 q6,7 12,0 M2,28 q6,7 12,0 M16,40 q5,5 10,-1', '#6f6ba4', 3); });
def('m.wing', [-34,-18,64,92], c => { cel(c, 'M14,-12 C28,8 26,40 8,66 L0,56 L-8,68 L-14,56 L-24,60 C-32,34 -24,-8 14,-12 Z', { f:['#a09ecf','#6c69a3','#454073'], y0:-12, y1:66, s:'#332e5c', l:'#d5d3f5', k:6 }); line(c, 'M0,54 C2,36 4,20 10,6 M-13,52 C-12,36 -8,20 0,6', '#3d386b', 3); });
def('m.head', [-46,-48,92,84], c => { cel(c, 'M-34,4 C-36,-12 -28,-24 -20,-28 L-40,-40 C-26,-42 -12,-38 -4,-34 C18,-38 34,-22 34,-2 C34,18 18,30 -4,29 C-22,28 -33,18 -34,4 Z', { f:M.b, y0:-36, y1:30, s:M.s, l:M.l, k:7 }); });
def('m.bill0', [-28,-34,98,76], c => bill(c, 0)); def('m.bill1', [-28,-34,98,76], c => bill(c, 1)); def('m.bill2', [-28,-34,98,76], c => bill(c, 2));
function bill(c, n) { cel(c, 'M-22,-18 C-2,-34 34,-28 54,-8 C64,2 66,18 58,30 C54,20 48,16 40,17 C18,22 -8,22 -22,14 C-26,4 -26,-8 -22,-18 Z', { f:['#ffd9a0','#f0a873','#c9775f'], y0:-28, y1:22, s:'#99504e', l:'#fff3cf', k:7, in:c => { el(c, 8, -10, 5, 3, 'rgba(140,70,70,.45)', .4); el(c, 28, -4, 7, 3.5, 'rgba(140,70,70,.35)', .3); el(c, -8, 4, 5, 3, 'rgba(140,70,70,.35)'); } });
  line(c, 'M-16,-12 C4,-24 30,-20 46,-4', '#fff0cc', 3); if (n) line(c, 'M20,-26 L14,-14 L22,-8 L16,2', '#5e2638', 3.4); if (n > 1) { line(c, 'M44,-16 L40,-4 L48,2 L43,12 M-10,-22 L-6,-10 L-14,-4', '#5e2638', 3.4); } }
def('m.jaw', [-26,-12,82,36], c => cel(c, 'M-20,-8 C0,0 26,0 46,-6 C44,12 20,20 -4,18 C-16,16 -22,4 -20,-8 Z', { f:['#e39a70','#b56657'], y0:-8, y1:18, s:'#7f3d47', k:5 }));
def('m.leg', [-14,-6,34,32], c => { cel(c, 'M-6,-4 L6,-4 L7,14 C16,14 18,20 16,23 L-9,23 C-11,18 -8,14 -6,12 Z', { f:'#6a658f', s:'#413b66', k:4, w:3.6 }); });
def('m.gorget', [-42,-20,84,46], c => { cel(c, 'M-36,-12 C-14,-2 14,-2 36,-12 C40,6 22,20 0,21 C-22,20 -40,6 -36,-12 Z', { f:['#ffe08a','#d9983a','#a9642c'], y0:-12, y1:20, s:'#7f431f', l:'#fff6c9', k:5 }); cel(c, 'M0,-2 L4,6 L12,7 L6,12 L8,19 L0,15 L-8,19 L-6,12 L-12,7 L-4,6 Z', { f:'#fff3c0', w:2.4 }); });
def('bandage', [-22,-10,44,20], c => { cel(c, 'M-18,-6 L18,-6 L18,6 L-18,6 Z', { f:'#ffeccb', s:'#d9b596', k:3, w:3 }); line(c, 'M-4,-3 L4,3 M4,-3 L-4,3', '#d86a6a', 2.6); });

function mortimer(c, p) {
  const t = p.t, b = sin(t * 1.6), pw = p.power >= 0 ? p.power : -1, st = p.hp < .34 ? 2 : p.hp < .67 ? 1 : 0; let open = 0, lean = 0, wg = 0;
  if (pw >= 0) { const u = seg(pw, 0, .42), s = seg(pw, .42, .5), r = ease.out(seg(pw, .55, 1.1)); lean = (-.22 * u + .42 * s) * (1 - r); open = (pw < .45 ? u : (pw < .95 ? abs(sin(pw * 45)) : 0)); wg = u * (1 - r) * 1.5; }
  if (p.cheer) { open = abs(sin(t * 16)) * .5; }
  put(c, 'm.leg', -16, -23); put(c, 'm.leg', 12, -23);
  c.save(); c.translate(0, -20); c.rotate(lean); c.translate(0, -48 - b);
  put(c, 'm.wing', 30, -16, -wg - .12, -.8, .85); put(c, 'm.body', 0, 0, 0, 1, 1 + b * .012);
  if (st > 0) put(c, 'bandage', 20, 26, .5);
  put(c, 'm.gorget', 6, -32, 0);
  c.save(); c.translate(6, -64 - b * .8); c.rotate(-lean * .3 + (p.hurt < .2 ? .04 * sin(t * 80) : 0));
  put(c, 'm.head', -4, 0); put(c, 'm.jaw', 22, 18, open * .42); put(c, 'm.bill' + st, 22, 6, -open * .3);
  // he never blinks. at low health one eye twitches.
  const tw = st === 2 ? abs(sin(t * 11)) * .22 : 0, o = { iris:'#ffd23d', ir:.62, pr:.3, lc:'#7b78b0', lx:.35, ly:.05 };
  eye(c, 24, -20, 7.5, 8.5, { ...o, lid:.3, tilt:-.05 }); eye(c, 0, -18, 10.5, 11, { ...o, lid:.32 + tw, tilt:.1 }); if (st === 2) put(c, 'bandage', -12, -30, -.5, .8);
  c.restore();
  put(c, 'm.wing', -24, -18, wg + .06); c.restore();
}

// --- Aria, lyrebird ---
const R = { b:['#f07fae','#c2497f','#8a2a66'], s:'#5f1a52', l:'#ffc3d8' };
def('a.lyre', [-66,-106,78,112], c => { const d = 'M0,2 C-22,-20 -46,-34 -48,-62 C-49,-80 -36,-92 -24,-88 C-14,-84 -14,-70 -24,-70 C-30,-70 -31,-76 -29,-79 C-38,-78 -38,-64 -34,-54 C-28,-38 -6,-24 8,-6 Z';
  cel(c, d, { f:['#fff1c9','#7fe3c8','#2f9aa6'], y0:-90, y1:2, s:'#1f6f86', l:'#fff', k:4 }); line(c, 'M-40,-60 L-31,-62 M-38,-48 L-28,-52 M-31,-37 L-22,-43 M-22,-27 L-14,-34', '#c2497f', 4); });
def('a.fan', [-34,-92,48,98], c => { c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const a = -.1 - i * .2, x = sin(a) * (84 - i * 5), y = -cos(a) * (84 - i * 5); line(c, `M0,0 Q${x * .3},${y * .6} ${x},${y}`, OUT, 7); line(c, `M0,0 Q${x * .3},${y * .6} ${x},${y}`, i % 2 ? '#fff1c9' : '#a6f0da', 3.4); el(c, x, y, 5.5, 5.5, OUT); el(c, x, y, 3.4, 3.4, '#ffe58a'); } });
def('a.body', [-34,-42,68,82], c => { cel(c, 'M0,-37 C20,-37 28,-14 27,6 C25,28 14,35 0,35 C-18,35 -28,24 -27,2 C-26,-20 -18,-37 0,-37 Z', { f:R.b, s:R.s, l:R.l, in:c => { c.fillStyle = '#ffd9c2'; c.fill(new Path2D('M14,-40 C2,-22 -4,4 4,22 C8,30 18,30 26,20 L40,10 V-40 Z')); c.fillStyle = '#eeb0ae'; c.fill(new Path2D('M30,-14 C28,8 18,22 4,22 C8,32 20,32 28,20 L40,10 V-14 Z')); line(c, 'M8,2 q4,5 8,0 M12,14 q4,4 8,-1', '#e79a9e', 2.4); } }); });
def('a.head', [-34,-44,66,76], c => { cel(c, 'M-26,2 C-28,-14 -18,-27 -8,-30 C-14,-34 -16,-38 -14,-42 C-6,-40 2,-36 6,-30 C18,-27 27,-16 26,-1 C25,16 13,26 -2,26 C-17,26 -25,17 -26,2 Z', { f:R.b, y0:-36, y1:26, s:R.s, l:R.l, k:6 }); el(c, 12, 10, 7, 4.5, 'rgba(255,190,190,.7)'); });
def('a.beak', [-4,-10,32,20], c => cel(c, 'M-1,-7 C10,-8 20,-2 25,5 C16,7 6,7 -1,6 Z', { f:['#ffe08f','#f0a04f'], y0:-7, y1:6, s:'#b3603a', k:3, w:3.4 }));
def('a.beak2', [-4,-6,26,18], c => cel(c, 'M-1,-3 L20,2 C14,9 6,10 -1,8 Z', { f:'#e58a45', s:'#a34e35', k:3, w:3.4 }));
def('a.wing', [-46,-12,62,52], c => { cel(c, 'M9,-8 C16,6 8,20 -6,27 C-18,34 -32,36 -43,33 C-32,20 -24,-16 9,-8 Z', { f:['#e06a9c','#9a3274','#641f5a'], y0:-8, y1:34, s:'#4a1549', l:'#ffb6d0', k:4 }); line(c, 'M-34,29 C-22,25 -8,18 2,6 M-26,20 C-16,16 -8,10 -2,3', '#ffc3d8', 2.4); });

function aria(c, p) {
  const t = p.t, b = sin(t * 2.6), s = p.atk >= 0 ? sin(clamp(p.atk / .95, 0, 1) * Math.PI) : 0, pw = p.power >= 0 ? sin(clamp(p.power / 1.55, 0, 1) * Math.PI) : 0, k = max(s, pw, p.cheer ? .5 + sin(t * 6) * .4 : 0);
  put(c, 'footD', -8, -4); put(c, 'footD', 10, -4);
  c.save(); c.translate(0, -40 - b); c.rotate(-k * .1);
  const sp = .1 + k * .22 + pw * .25 + b * .025;
  put(c, 'a.fan', -14, 12, -.3 - sp * .3 + pw * sin(t * 30) * .03, 1); put(c, 'a.lyre', -14, 12, -.62 + sp * .6, -1.05, 1.1); put(c, 'a.lyre', -18, 13, -.3 - sp, 1.1);
  put(c, 'a.body', 0, 0, 0, 1 + k * .05, 1 + b * .02);
  for (let i = 0; i < 5; i++) { const x = -14 + i * 9, y = -25 + sin((i + .5) / 5 * Math.PI) * 8; el(c, x, y, 5.4, 5.4, OUT); el(c, x, y, 3.8, 3.8, '#fff6e6'); el(c, x - 1.2, y - 1.4, 1.4, 1.4, '#fff'); }
  c.save(); c.translate(4 + k * 3, -52 - b * .7 - k * 4); c.rotate(-k * .34 + sin(t * 1.3) * .05);
  put(c, 'a.beak2', 20, 5, k * .7); put(c, 'a.head', 0, 0); put(c, 'a.beak', 20, 1, -k * .35);
  const sh = blink(t, p.id) || k > .45 || p.ouch, o = { iris:'#5fd0b2', lc:'#a83a74', lid:.24, tilt:-.12, lx:.35, shut:sh };
  eye(c, 17, -8, 6.5, 9, o); eye(c, 1, -7, 9.5, 11, o); line(c, 'M-8,-11 L-16,-16 M-6,-15 L-12,-22', OUT, 3); line(c, 'M23,-13 L28,-18', OUT, 2.6);
  c.restore(); put(c, 'a.wing', -9, -9, .1 + b * .05 + k * .75); put(c, 'a.wing', 20, -8, -.3 - k * 1.2, -.5, .6); c.restore();
}

// --- Admiral Gulp, pelican ---
const G = { b:['#fffdf6','#f7e3e3','#e2bfd0'], s:'#b58fb5', l:'#ffffff' };
def('g.body', [-50,-46,98,92], c => { cel(c, 'M2,-40 C28,-40 42,-18 42,4 C42,30 22,40 -2,40 C-26,40 -40,28 -46,10 C-38,8 -40,-40 2,-40 Z', { f:G.b, y0:-40, y1:40, s:G.s, l:G.l, k:8 }); line(c, 'M6,8 q5,6 10,0 M18,18 q5,6 10,0 M4,24 q5,6 10,0', '#d3aabf', 3); });
def('g.neck', [-22,-62,48,72], c => cel(c, 'M-14,6 C-20,-18 -16,-40 -6,-56 L18,-50 C8,-34 12,-14 20,6 Z', { f:G.b, y0:-56, y1:6, s:G.s, l:G.l, k:5 }));
def('g.head', [-34,-32,64,60], c => cel(c, 'M-26,2 C-28,-14 -14,-26 2,-26 C18,-26 26,-14 25,0 C24,14 12,22 -2,22 C-16,22 -25,14 -26,2 Z', { f:G.b, y0:-26, y1:22, s:G.s, l:G.l, k:5 }));
def('g.bill', [-8,-14,92,28], c => { cel(c, 'M-4,-9 C20,-12 54,-5 76,2 C80,4 80,10 76,11 C72,9 70,8 66,7 C44,7 18,7 -4,7 Z', { f:['#ffd257','#ff9f3a'], y0:-10, y1:8, s:'#cf5d2b', l:'#fff0a3', k:3 }); line(c, 'M4,0 L60,3', '#e5762f', 2.6); });
def('g.pouch', [-8,-8,82,54], c => { cel(c, 'M-4,-4 L68,2 C62,18 44,38 22,40 C4,41 -8,22 -4,-4 Z', { f:['#ffb63d','#ff8544'], y0:-4, y1:40, s:'#cc4f3a', l:'#ffe28a', k:6 }); line(c, 'M12,8 C16,18 20,26 28,31 M28,8 C31,15 36,21 42,24', '#e8683a', 3); });
def('g.wing', [-56,-16,76,62], c => { cel(c, 'M14,-10 C22,8 12,28 -8,36 C-24,42 -42,42 -53,36 L-44,30 L-52,24 L-40,18 C-34,-2 -14,-18 14,-10 Z', { f:['#fffdf6','#f2d8de','#5a4a78','#3c3059'], y0:-14, y1:40, s:'#54416f', l:'#fff', k:5 }); line(c, 'M-40,29 C-24,26 -8,20 4,8', '#d3aabf', 3); });
def('g.hat', [-36,-40,72,48], c => { cel(c, 'M-22,-6 C-26,-22 -22,-32 0,-34 C22,-32 26,-22 22,-6 Z', { f:['#3f62c9','#24367f'], y0:-34, y1:-4, s:'#182459', l:'#8fb0ff', k:5 }); cel(c, 'M-24,-10 L24,-10 L24,0 L-24,0 Z', { f:'#ffe08a', s:'#c98a35', k:3, w:3.4 }); cel(c, 'M-16,0 C0,-4 22,-3 32,4 C20,7 0,6 -16,4 Z', { f:'#24203f', w:3 });
  c.lineCap = 'round'; line(c, 'M0,-29 L0,-15 M-6,-20 C-5,-14 5,-14 6,-20 M-4,-25 L4,-25', '#ffe08a', 3); });
def('bomb', [-26,-30,52,56], c => { cel(c, oval(0, 0, 19, 19), { f:['#6a5a96','#2c2350'], y0:-19, y1:19, s:'#170f33', l:'#b7a5ea', k:5 }); cel(c, 'M-7,-24 h14 v8 h-14 Z', { f:'#ffd35c', s:'#c98a35', k:3, w:3 }); el(c, -7, -7, 5, 3.4, '#fff', -.7); c.fillStyle = '#ff7a4a'; c.font = '800 17px Baloo'; el(c, 4, 5, 6, 6, '#ff7a4a'); el(c, 4, 5, 3, 3, '#fff0c9'); });

function gulp(c, p) {
  const t = p.t, b = sin(t * 2.1), a = p.atk; let open = 0, puff = 0, lean = 0;
  const lob = u => { const w = ease.out(seg(u, 0, .42)), s = seg(u, .46, .56), r = ease.out(seg(u, .6, 1.15)); puff = w * (1 - s); lean = (-.3 * w + .5 * s) * (1 - r); open = s * (1 - r); };
  if (a >= 0) lob(a); if (p.power >= 0) { if (p.power < .45) { puff = p.power / .45 * 1.4; lean = -.28 * p.power / .45; } else if (p.power < 1.75) { open = .7 + sin(t * 40) * .25; puff = .7; lean = -.1 + sin(t * 39) * .07; } }
  if (p.cheer) { open = abs(sin(t * 7)) * .6; }
  put(c, 'foot', -14, -4, 0, 1.2); put(c, 'foot', 10, -4, 0, 1.2);
  c.save(); c.translate(-6, -8); c.rotate(lean * .35); c.translate(0, -34 - b * 1.2);
  put(c, 'g.wing', 28, -12, -.5 - open * .8, -.6, .7); put(c, 'g.body', 0, 0, 0, 1, 1 + b * .018);
  c.save(); c.translate(14, -20); c.rotate(lean * .7); put(c, 'g.neck', 0, 0);
  c.save(); c.translate(6, -58 - b * .6); c.rotate(lean * .6 + sin(t * .8) * .03);
  put(c, 'g.pouch', 10, 6, .1 + open * .55 + puff * .08, 1 + puff * .04, .78 + puff * .75 + b * .03); if (puff > .3) { c.globalAlpha = min(1, (puff - .3) * 1.6) * .5; el(c, 38, 24 + puff * 14, 15, 15, '#7c2f3e'); c.globalAlpha = 1; }
  put(c, 'g.head', 0, 0); put(c, 'g.bill', 12, 3, .06 - open * .4);
  const sh = blink(t, p.id) || p.ouch, o = { iris:'#58a5e8', lc:'#f4c6cf', lid:.34, tilt:.16, lx:.45, ly:open ? -.4 : 0, shut:sh };
  el(c, 4, -4, 14, 13, '#ffcf9e'); eye(c, 18, -6, 6, 8, o); eye(c, 3, -5, 9, 10, o); line(c, 'M-8,-17 C-2,-20 6,-19 12,-15', '#8a6f92', 5);
  put(c, 'g.hat', -1, -17, -.12); c.restore(); c.restore();
  put(c, 'g.wing', -8, -8, .05 + b * .04 + (a >= 0 || p.power >= 0 ? abs(lean) * 1.4 : 0)); 
  c.save(); c.translate(6, 0); for (let i = 0; i < 3; i++) { el(c, i * 9 - 4, 2, 4.6, 5.6, OUT); el(c, i * 9 - 4, 2, 3, 4, ['#ffd35c','#ff6d6d','#7ed0ff'][i]); } c.restore();
  c.restore();
}

/* ============ CARROTS ============ */
const C = { b:['#ffb04a','#ff7a26','#dd4a1c'], s:'#ab2c22', l:'#ffdf8e' };
function bites(c, list) { for (const [x, y, r] of list) { c.save(); c.globalCompositeOperation = 'source-atop'; el(c, x, y, r + 7, r + 7, '#ffcf6b'); el(c, x, y, r + 3.5, r + 3.5, '#ffeab0'); c.globalCompositeOperation = 'destination-out'; el(c, x, y, r, r, '#000'); el(c, x - r * .5, y + r * .7, r * .6, r * .6, '#000'); el(c, x + r * .2, y - r * .8, r * .6, r * .6, '#000'); c.restore(); } }
const GB = 'M-29,-32 C-31,-54 -14,-60 0,-60 C16,-60 31,-54 30,-32 C29,0 14,30 3,46 C1,49 -3,49 -5,46 C-17,28 -28,0 -29,-32 Z';
const ridges = (c, k) => line(c, 'M14,-26 C20,-26 25,-28 29,-30 M-28,-8 C-22,-7 -17,-8 -13,-10 M10,4 C15,4 19,2 22,0 M-18,16 C-13,17 -9,16 -6,14 M2,26 C6,26 9,24 11,22', k || '#c23c1e', 3);
[0,1,2].forEach(n => def('c.body' + n, [-36,-66,72,120], c => { cel(c, GB, { f:C.b, y0:-60, y1:46, s:C.s, l:C.l, o:COUT, k:8 }); ridges(c); if (n) { bites(c, n > 1 ? [[30,-14,13],[-27,8,10],[20,-56,11]] : [[31,-14,12]]); line(c, 'M-6,-58 L-2,-46 L-8,-40', COUT, 3); } if (n > 1) line(c, 'M12,20 L4,14 L6,4 L-2,0', COUT, 3); }));
const LF = { f:['#c6f06a','#5fbf4a','#2c8a4e'], y0:-46, y1:4, s:'#1f6a49', l:'#f0ffb0', o:'#123a35', k:4, w:3.6 };
def('c.leaf0', [-40,-54,80,62], c => { cel(c, 'M-4,4 C-20,-4 -32,-10 -36,-26 C-24,-26 -14,-18 -6,-6 Z', LF); cel(c, 'M6,4 C16,-6 26,-12 36,-30 C22,-32 10,-20 2,-6 Z', LF); cel(c, 'M-6,4 C-14,-14 -14,-34 0,-50 C14,-34 12,-14 6,4 Z', LF); line(c, 'M0,-38 L0,-6', '#2f8f4c', 3); });
def('c.leaf1', [-40,-54,80,62], c => { cel(c, 'M-4,4 C-20,-4 -32,-10 -36,-26 C-24,-26 -14,-18 -6,-6 Z', LF); cel(c, 'M-6,4 C-8,-10 -6,-20 4,-24 L0,-16 L10,-18 C8,-8 8,-2 6,4 Z', LF); });
def('c.leaf2', [-20,-16,40,24], c => cel(c, 'M-8,5 L-8,-6 L-3,-2 L1,-10 L4,-2 L9,-5 L8,5 Z', LF));
def('c.leg', [-14,-4,30,34], c => cel(c, 'M-5,-2 L6,-2 C6,8 5,14 5,18 C8,22 7,26 3,26 L-10,26 C-13,24 -12,19 -7,18 C-5,14 -5,6 -5,-2 Z', { f:['#e86327','#a8361f'], y0:-2, y1:26, s:'#7e2020', o:COUT, k:3, w:3.4 }));
def('c.boot', [-16,-4,32,34], c => { cel(c, 'M-6,-2 L7,-2 L7,24 L-11,24 C-15,20 -12,15 -6,14 Z', { f:['#5d3b63','#33203f'], y0:-2, y1:24, s:'#22142d', l:'#9a6c9c', o:COUT, k:3, w:3.4 }); });
def('c.arm', [-10,-8,24,46], c => cel(c, 'M-5,-4 C0,-7 6,-4 6,0 C7,10 5,18 5,24 C9,28 8,35 2,35 C-5,36 -9,30 -5,24 C-4,16 -7,6 -5,-4 Z', { f:['#ff8a30','#d44a1e'], y0:-4, y1:34, s:'#98291f', l:'#ffc56e', o:COUT, k:3, w:3.4 }));
def('c.fork', [-14,-56,28,86], c => { line(c, 'M0,26 L0,-20', COUT, 9); line(c, 'M0,26 L0,-20', '#c79a72', 4.6); cel(c, 'M-10,-50 L-6,-50 L-6,-34 L-2.5,-34 L-2.5,-52 L2.5,-52 L2.5,-34 L6,-34 L6,-50 L10,-50 L10,-28 C10,-20 -10,-20 -10,-28 Z', { f:['#eef3ff','#9fa9cf'], y0:-50, y1:-20, s:'#6d76a6', o:COUT, k:2, w:3 }); });
def('c.beret', [-36,-24,68,34], c => { cel(c, 'M-30,-2 C-34,-18 -10,-24 8,-20 C24,-18 30,-6 26,4 C10,0 -12,2 -30,-2 Z', { f:['#b04aa0','#6d2478'], y0:-22, y1:4, s:'#481458', l:'#ea9ad6', o:COUT, k:4 }); el(c, -12, -9, 6, 6, COUT); el(c, -12, -9, 4, 4, '#ffd35c'); });

/* one face for the whole gang. mood: angry chew hurt fear sleep laugh. eyes look left. */
function face(c, x, y, s, mood, t, id, sq) {
  c.save(); c.translate(x, y); c.scale(s, s); c.lineCap = 'round';
  const W = '#fff3b8', sh = mood === 'sleep' || mood === 'hurt' || (mood === 'angry' && blink(t, id)), wide = mood === 'fear' ? 1.28 : 1, pr = mood === 'fear' ? .2 : .36;
  const lx = mood === 'fear' ? -.2 : -.55, ly = mood === 'fear' ? -.7 : mood === 'chew' ? .3 : 0;
  if (mood === 'hurt') { c.strokeStyle = COUT; c.lineWidth = 4; c.stroke(new Path2D('M-20,-8 L-9,-3 L-20,3 M16,-8 L5,-3 L16,3')); }
  else for (const [ex, r] of [[-13, 9.5], [9, 10.5]]) eye(c, ex, -3, r * (wide > 1 ? 1.08 : 1), r * wide, { white:W, ir:.4, iris:'#d4304a', pr, lx, ly, shut:sh, lid:mood === 'fear' ? 0 : mood === 'laugh' ? .1 : .36, tilt:ex < 0 ? .38 : -.38, lc:'#f07a2c', o:COUT, low:mood === 'laugh' ? .42 : 0, ow:3.2 });
  c.strokeStyle = COUT; c.lineWidth = 6; const by = mood === 'fear' ? -9 : mood === 'laugh' ? -4 : 0;
  if (mood === 'fear') c.stroke(new Path2D(`M-25,${-9 + by} L-9,${-15 + by} M22,${-9 + by} L5,${-15 + by}`)); else if (mood !== 'sleep') c.stroke(new Path2D(`M-26,${-15 + by} L-6,${-7 + by} M23,${-16 + by} L1,${-7 + by}`));
  // mouth
  const m = new Path2D(); let open = 4;
  if (mood === 'chew') open = 5 + abs(sin(t * 12)) * 13; else if (mood === 'laugh') open = 10 + abs(sin(t * 9)) * 7; else if (mood === 'fear') open = 13; else if (mood === 'hurt') open = 8;
  if (mood === 'sleep') { m.ellipse(-3, 17, 4, 3 + sin(t * 2) * 2, 0, 0, TAU); c.fillStyle = '#5a1030'; c.fill(m); c.lineWidth = 3; c.stroke(m); }
  else if (mood === 'fear') { m.ellipse(-3, 21, 8, open * .8, 0, 0, TAU); c.fillStyle = '#5a1030'; c.fill(m); c.lineWidth = 3.4; c.stroke(m); }
  else { m.moveTo(-20, 12); m.quadraticCurveTo(-3, 16, 16, 10); m.quadraticCurveTo(15, 14 + open * 1.5, -2, 16 + open * 1.3); m.quadraticCurveTo(-18, 14 + open * 1.1, -20, 12); m.closePath(); c.fillStyle = '#5a1030'; c.fill(m); c.save(); c.clip(m); c.fillStyle = '#fff6d8'; c.fill(new Path2D('M-20,10 L-16,19 L-11,13 L-7,20 L-2,14 L3,20 L7,13 L12,18 L17,8 Z')); if (open > 8) { c.fill(new Path2D(`M-16,${20 + open * 1.2} L-10,${12 + open} L-5,${21 + open} L0,${12 + open} L6,${20 + open} Z`)); } c.restore(); c.lineWidth = 3.4; c.stroke(m); }
  if (sq) { el(c, -30, -14, 4, 6, '#9fe6ff'); }
  c.restore();
}
function legs(c, p, part, dx, y, len) { const w = p.walk, m = p.moving; for (const s of [1, -1]) { const a = m ? sin(w + (s > 0 ? 0 : Math.PI)) : s * .15, l = m ? max(0, cos(w + (s > 0 ? 0 : Math.PI))) : 0; put(c, part, s * dx + a * -3, y - l * 7, a * .5, len || 1); } }
const bob = p => p.moving ? abs(sin(p.walk)) * 5 : sin(p.t * 2.4) * 1.4;
const lost = p => p.hp < .34 ? 2 : p.hp < .67 ? 1 : 0;

function grunt(c, p) {
  const st = lost(p), y = bob(p), t = p.t, ch = p.mood === 'chew' ? sin(t * 12) : 0, lg = p.mood === 'laugh' || p.cheer;
  legs(c, p, 'c.leg', 9, -26); c.save(); c.translate(0, -66 - y); c.rotate((p.moving ? sin(p.walk) * .06 : 0) - .04 - (ch > 0 ? ch * .16 : 0));
  if (st < 2) put(c, 'c.arm', 24, -14, lg ? 2.6 + sin(t * 12) * .4 : p.mood === 'fear' ? 2.7 : -.35 + sin(p.walk) * .4, .9);
  put(c, 'c.leaf' + st, 2, -56, sin(t * 4 + 1) * .08 + (p.moving ? sin(p.walk * 2) * .06 : 0)); put(c, 'c.body' + st, 0, 0); if (st < 1) put(c, 'c.beret', -5, -52, -.12);
  face(c, -5, -24, .95, p.mood, t, p.id);
  c.save(); c.translate(-23, -8); c.rotate(lg ? 2.2 + sin(t * 12 + 1) * .4 : p.mood === 'fear' ? 2.3 : p.mood === 'chew' ? .9 + ch * .4 : .5 + sin(p.walk) * .15); if (p.mood !== 'fear') put(c, 'c.fork', 0, 26, lg ? -2.75 : -1.0 + (p.mood === 'chew' ? -.7 : 0)); put(c, 'c.arm', 0, 0); c.restore(); c.restore();
}
// Tin can
[0,1,2].forEach(n => def('t.can' + n, [-44,-46,88,96], c => {
  cel(c, 'M-36,-36 C-20,-42 20,-42 36,-36 L36,36 C20,44 -20,44 -36,36 Z', { f:'#b9c4dc', s:'#6a7299', l:'#fff', o:COUT, k:9, in:c => {
    c.fillStyle = 'rgba(255,255,255,.75)'; c.fillRect(-24, -44, 7, 90); c.fillRect(-13, -44, 3, 90); for (const y of [-31, -25, 27, 33]) { c.fillStyle = 'rgba(70,76,120,.45)'; c.fillRect(-40, y, 80, 2.6); }
    c.fillStyle = '#e8465c'; c.fillRect(-40, -18, 80, 38); c.fillStyle = '#fff0d0'; c.fillRect(-40, -18, 80, 5); c.fillRect(-40, 15, 80, 5); c.fillStyle = 'rgba(120,10,60,.35)'; c.fillRect(20, -18, 30, 38); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(-24, -13, 7, 28);
    c.save(); c.translate(-2, 1); cel(c, 'M-13,-3 C-13,-10 -3,-11 2,-7 C10,-4 14,0 17,4 C10,7 2,9 -5,9 C-11,8 -13,3 -13,-3 Z', { f:'#ffb04a', s:'#dd4a1c', o:COUT, k:3, w:2.6 }); line(c, 'M-13,-5 L-19,-10 M-14,-1 L-21,-1', '#79d060', 3.4); c.restore();
    if (n) { el(c, 18, 24, 12, 8, 'rgba(50,50,100,.4)'); el(c, -26, -8, 8, 11, 'rgba(50,30,80,.35)'); line(c, 'M10,-40 L4,-26 L12,-20', '#4a4f7c', 3.4); } if (n > 1) { el(c, 14, -4, 15, 9, 'rgba(50,20,70,.45)'); c.fillStyle = '#7a1f2c'; c.fill(new Path2D('M-34,30 L-22,16 L-16,28 L-6,18 L-2,34 L-12,44 L-34,42 Z')); line(c, 'M-34,30 L-22,16 L-16,28 L-6,18 L-2,34', '#f4f7ff', 3); } } });
}));
def('t.lid', [-40,-18,80,34], c => { cel(c, oval(0, 0, 34, 11), { f:['#f4f7ff','#a9b3d2'], y0:-10, y1:10, s:'#7a83ad', l:'#fff', o:COUT, k:3 }); line(c, 'M-20,0 a20,6 0 1,0 40,0 a20,6 0 1,0 -40,0', '#8089b3', 2.4); });
function can(c, p) {
  const st = lost(p), y = bob(p) * .8, t = p.t, ch = p.mood === 'chew' ? sin(t * 12) : 0, ar = p.armor, an = ar > .66 ? 0 : ar > .33 ? 1 : 2, lg = p.mood === 'laugh' || p.cheer;
  legs(c, p, 'c.boot', 12, -25); c.save(); c.translate(0, -66 - y); c.rotate((p.moving ? sin(p.walk) * .08 : 0) - (ch > 0 ? ch * .13 : 0));
  put(c, 'c.arm', 32, -2, lg ? 2.6 + sin(t * 12) * .4 : p.mood === 'fear' ? 2.6 : -.5 + sin(p.walk) * .35, .95);
  put(c, 'c.leaf' + st, 2, -62, sin(t * 4) * .07, .9); put(c, 'c.body' + st, 0, -6, 0, 1.02);
  face(c, -5, -32, .95, p.mood, t, p.id);
  if (ar > 0) { put(c, 't.can' + an, 0, 22, 0, .92, .82); if (an < 2) put(c, 't.lid', 9, -65, .3 + sin(p.walk) * .06, .86); }
  c.save(); c.translate(-30, 2); c.rotate(lg ? 2.2 + sin(t * 12) * .4 : p.mood === 'fear' ? 2.3 : p.mood === 'chew' ? 1.1 + ch * .4 : .6 + sin(p.walk + 3) * .3); put(c, 'c.arm', 0, 0, 0, 1.05); c.restore(); c.restore();
}
// Julienne
const JB = 'M-15,-58 L13,-62 L17,-56 L15,38 L10,44 L-13,42 L-17,36 L-18,-52 Z';
[0,1,2].forEach(n => def('j.body' + n, [-26,-68,52,118], c => { cel(c, JB, { f:['#ffd36a','#ff9a3a','#f0702c'], y0:-60, y1:44, s:'#c84b26', l:'#fff2b4', o:COUT, k:6 }); line(c, 'M4,-54 L3,34 M-7,4 L-7,36', '#e07a30', 2.6); if (n) bites(c, n > 1 ? [[17,-20,10],[-17,14,9]] : [[17,-18,9]]); }));
def('j.band', [-24,-10,48,20], c => cel(c, 'M-20,-6 L18,-8 L18,4 L-20,6 Z', { f:['#3fd0c4','#1c8f9c'], y0:-7, y1:6, s:'#115f74', l:'#c0fff2', o:COUT, k:3, w:3.4 }));
def('j.tie', [-4,-10,44,22], c => cel(c, 'M0,-5 C14,-10 24,0 38,-6 L32,2 L38,9 C24,8 14,8 0,4 Z', { f:'#3fd0c4', s:'#115f74', o:COUT, k:3, w:3.2 }));
def('j.leg', [-14,-4,30,40], c => { cel(c, 'M-4,-2 L5,-2 L4,22 L-5,22 Z', { f:'#f0702c', s:'#a8361f', o:COUT, k:2, w:3.2 }); cel(c, 'M-5,20 L6,20 L7,31 L-12,31 C-14,26 -10,22 -5,20 Z', { f:'#fff8ea', s:'#c7b5d6', o:COUT, k:3, w:3.2 }); line(c, 'M-9,27 L6,27', '#3fd0c4', 3); });
function dash(c, p) {
  const st = lost(p), run = p.moving, y = run ? abs(sin(p.walk)) * 9 : sin(p.t * 3), t = p.t, ch = p.mood === 'chew' ? sin(t * 14) : 0, lg = p.mood === 'laugh' || p.cheer;
  for (const s of [1, -1]) { const a = run ? sin(p.walk + (s > 0 ? 0 : Math.PI)) : s * .2; put(c, 'j.leg', s * 5 - a * 6, -32 - (run ? max(0, cos(p.walk + (s > 0 ? 0 : Math.PI))) * 10 : 0), a * .95); }
  c.save(); c.translate(-2, -30 - y); c.rotate(run ? -.24 + sin(p.walk * 2) * .04 : -.03 - (ch > 0 ? ch * .2 : 0)); c.translate(0, -42);
  put(c, 'c.arm', 13, -4, lg ? 2.6 + sin(t * 13) * .4 : run ? -.9 - sin(p.walk) * .9 : -.3, .72); put(c, 'c.leaf' + st, 0, -58, run ? .7 + sin(p.walk * 2) * .1 : .1, .66);
  put(c, 'j.body' + st, 0, 0); put(c, 'j.tie', 13, -44, .1 + sin(t * 13) * .18); face(c, -5, -20, .78, p.mood, t, p.id); put(c, 'j.band', -1, -44, 0);
  put(c, 'c.arm', -13, -2, lg ? 2.3 + sin(t * 13 + 1) * .4 : p.mood === 'chew' ? 1.1 + ch * .4 : run ? .7 + sin(p.walk) * .9 : .4, .75); c.restore();
}
// Corkscrew
[0,1,2].forEach(n => def('k.body' + n, [-38,-62,76,116], c => { cel(c, 'M-24,-54 C-6,-62 18,-60 26,-50 C34,-42 26,-34 25,-28 C32,-20 24,-10 19,-6 C24,2 16,12 12,16 C15,24 9,32 4,46 C2,49 -2,49 -4,45 C-6,38 -12,30 -9,24 C-19,18 -20,8 -14,2 C-27,-4 -28,-14 -21,-20 C-34,-30 -34,-44 -24,-54 Z', { f:C.b, y0:-60, y1:46, s:C.s, l:C.l, o:COUT, k:7 });
  line(c, 'M-20,-20 C-6,-10 12,-16 25,-29 M-13,2 C-2,10 10,6 19,-6 M-8,24 C-2,28 6,26 12,16', '#a32a20', 4); if (n) bites(c, n > 1 ? [[28,-20,11],[-25,-6,9]] : [[28,-20,10]]); }));
def('k.drill', [-34,-58,68,70], c => { cel(c, 'M-28,2 C-24,-12 -8,-36 2,-54 C10,-36 24,-14 28,2 C14,10 -14,10 -28,2 Z', { f:['#ffffff','#b8c2e0','#7880ad'], y0:-54, y1:8, s:'#555c8c', l:'#fff', o:COUT, k:5 }); line(c, 'M-22,-8 C-8,2 14,-2 24,-10 M-14,-22 C-4,-14 8,-16 17,-24 M-7,-36 C-2,-31 6,-32 9,-37', '#4c5284', 4); });
def('k.goggle', [-36,-14,68,28], c => { line(c, 'M-32,0 L28,-2', COUT, 10); line(c, 'M-32,0 L28,-2', '#7a4a34', 5); });
function cork(c, p) {
  const st = lost(p), y = bob(p), t = p.t, ch = p.mood === 'chew' ? sin(t * 12) : 0, lg = p.mood === 'laugh' || p.cheer;
  if (p.under) { c.save(); c.translate(0, 8); put(c, 'k.drill', 0, 4, sin(t * 30) * .12 - .25, .8); c.restore(); return; }
  legs(c, p, 'c.boot', 9, -25); c.save(); c.translate(0, -66 - y); c.rotate((p.moving ? sin(p.walk) * .09 : 0) - (ch > 0 ? ch * .16 : 0));
  put(c, 'c.arm', 24, -14, lg ? 2.6 + sin(t * 12) * .4 : p.mood === 'fear' ? 2.6 : -.4 + sin(p.walk) * .4, .95); put(c, 'k.body' + st, 0, 0);
  if (st < 2) put(c, 'k.drill', 0, -52, sin(t * 6) * .04, 1); else put(c, 'c.leaf2', 0, -54, 0, 1.2);
  face(c, -4, -26, .9, p.mood, t, p.id); 
  put(c, 'c.arm', -23, -8, lg ? 2.2 + sin(t * 12) * .4 : p.mood === 'fear' ? 2.3 : p.mood === 'chew' ? 1.1 + ch * .4 : .5 + sin(p.walk + 3) * .4, 1); c.restore();
}
// Drum Major
[0,1,2].forEach(n => def('d.body' + n, [-48,-54,96,106], c => { cel(c, 'M0,-48 C28,-50 42,-36 41,-12 C40,18 20,36 4,44 C1,46 -3,46 -6,44 C-24,36 -41,18 -41,-12 C-41,-36 -26,-50 0,-48 Z', { f:['#ffa03c','#f4682a','#c63f20'], y0:-48, y1:44, s:'#982a24', l:'#ffd384', o:COUT, k:9 }); line(c, 'M24,-22 C30,-22 36,-24 40,-26 M-40,-2 C-34,-1 -28,-2 -24,-4', '#b0361f', 3); if (n) bites(c, n > 1 ? [[41,-10,13],[-38,16,12]] : [[41,-10,12]]); }));
def('d.drum', [-40,-28,80,60], c => { cel(c, 'M-34,-16 C-20,-8 20,-8 34,-16 L32,16 C18,28 -18,28 -32,16 Z', { f:['#5a55d6','#3a2c96'], y0:-16, y1:26, s:'#271a68', l:'#a9a5ff', o:COUT, k:6 }); line(c, 'M-32,-8 L-20,20 L-8,-4 L4,23 L15,-5 L26,18 L33,-6', '#ffe08a', 3.6); cel(c, oval(0, -15, 34, 10), { f:'#fff3dc', s:'#d9bfa8', o:COUT, k:3 }); });
def('d.shako', [-30,-62,60,72], c => { cel(c, 'M0,-26 C-10,-34 -10,-50 2,-58 C14,-50 14,-36 6,-26 Z', { f:['#ff9ac0','#e0386e'], y0:-58, y1:-26, s:'#a01a52', o:COUT, k:3, w:3.4 }); cel(c, 'M-22,2 L-19,-30 C-6,-34 8,-34 20,-30 L23,2 C8,8 -8,8 -22,2 Z', { f:['#5a55d6','#3a2c96'], y0:-32, y1:4, s:'#271a68', l:'#a9a5ff', o:COUT, k:5 }); line(c, 'M-20,-6 C-6,0 8,0 21,-6', '#ffe08a', 5); el(c, -4, -17, 7, 7, COUT); el(c, -4, -17, 5, 5, '#ffd35c'); });
def('d.stick', [-6,-34,12,40], c => { line(c, 'M0,2 L0,-26', COUT, 7.5); line(c, 'M0,2 L0,-26', '#ffdba6', 3.6); el(c, 0, -28, 6, 6, COUT); el(c, 0, -28, 4, 4, '#fff3dc'); });
function drum(c, p) {
  const st = lost(p), y = bob(p), t = p.t, lg = p.mood === 'laugh' || p.cheer, asleep = p.mood === 'sleep', b1 = asleep ? 0 : max(0, sin(t * 11)), b2 = asleep ? 0 : max(0, -sin(t * 11));
  legs(c, p, 'c.boot', 14, -25, 1.05); c.save(); c.translate(0, -62 - y); c.rotate(p.moving ? sin(p.walk) * .08 : 0);
  put(c, 'd.body' + st, 0, 0, 0, 1.04); if (st < 2) put(c, 'd.shako', 2, -44, .06 + sin(p.walk) * .04); else put(c, 'c.leaf1', 0, -44, 0, .9); face(c, -7, -20, 1, p.mood, t, p.id);
  put(c, 'd.drum', -7, 24, sin(p.walk) * .04, .92);
  for (const s of [-1, 1]) { c.save(); c.translate(s * 38 - 2, -2); c.rotate(p.mood === 'fear' || lg ? s * -2.4 + sin(t * 12) * .3 : s * -.15); put(c, 'c.arm', 0, 0, 0, .85); c.translate(s * -1, 26); put(c, 'd.stick', 0, 0, s * (-1.15 - (s < 0 ? b1 : b2) * .7), 1); c.restore(); } c.restore();
}
// Generalissimo Gnarl
const BB = 'M-6,-104 C40,-110 70,-88 70,-48 C70,-10 60,16 56,40 C54,62 50,84 40,100 C36,106 28,104 28,96 C28,78 22,62 8,58 C-4,60 -12,74 -14,96 C-15,104 -24,106 -28,99 C-40,78 -44,56 -50,34 C-60,8 -72,-18 -68,-52 C-65,-86 -42,-102 -6,-104 Z';
[0,1,2].forEach(n => def('b.body' + n, [-82,-114,164,226], c => { cel(c, BB, { f:['#ff9d3e','#ec5f26','#a8321f'], y0:-104, y1:100, s:'#7d1f25', l:'#ffd084', o:COUT, k:13, w:5.5 }); line(c, 'M44,-40 C54,-40 62,-44 69,-48 M-68,-20 C-58,-17 -50,-18 -44,-22 M30,60 C38,62 46,60 53,56 M-46,46 C-38,50 -30,48 -26,44 M50,8 C55,8 59,6 62,2', '#9c2b1f', 4.5); el(c, 40, 26, 7, 9, 'rgba(110,20,30,.5)'); el(c, 40, 26, 3.4, 5, COUT);
  if (n) { bites(c, n > 1 ? [[72,-20,17],[-66,16,15],[46,-100,15]] : [[72,-20,16]]); line(c, 'M20,-100 L26,-82 L16,-74 L22,-62', COUT, 4.5); } if (n > 1) line(c, 'M-30,30 L-20,20 L-24,6 L-12,2 M34,44 L26,30 L36,22', COUT, 4.5); }));
def('b.hat', [-84,-64,168,80], c => { cel(c, 'M-76,2 C-66,-22 -34,-54 6,-56 C42,-54 68,-24 78,2 C46,14 -44,14 -76,2 Z', { f:['#5b3f9e','#2f1f66'], y0:-56, y1:8, s:'#1f1248', l:'#b094ee', o:COUT, k:9, w:5 }); line(c, 'M-70,0 C-58,-20 -30,-46 6,-48 C38,-46 60,-22 71,0', '#ffd35c', 5); el(c, -4, -22, 14, 14, COUT); el(c, -4, -22, 11, 11, '#ffd35c'); cel(c, 'M-4,-31 C4,-26 4,-18 -4,-12 C-12,-18 -12,-26 -4,-31 Z', { f:'#5fbf4a', w:2.4, o:COUT }); line(c, 'M-4,-27 V-14', '#2c8a4e', 2); });
def('b.sash', [-80,-46,160,100], c => { cel(c, 'M-68,-34 L-54,-40 C-20,0 24,28 60,32 L56,46 C16,44 -40,10 -68,-34 Z', { f:['#e8465c','#a81f58'], y0:-40, y1:44, s:'#71123f', l:'#ff9fa6', o:COUT, k:5 }); [[-20,2,'#ffd35c'],[2,18,'#cfe0ff'],[26,29,'#ffd35c']].forEach(([x, y, k]) => { line(c, `M${x},${y} L${x},${y + 12}`, '#5b3f9e', 8); el(c, x, y + 18, 9, 9, COUT); el(c, x, y + 18, 6.4, 6.4, k); el(c, x - 2, y + 16, 2, 2, '#fff'); }); });
def('b.pad', [-30,-22,60,46], c => { cel(c, 'M-24,4 C-24,-16 24,-16 24,4 C12,8 -12,8 -24,4 Z', { f:['#ffe58f','#d9983a'], y0:-14, y1:6, s:'#a9642c', l:'#fffbd8', o:COUT, k:4 }); c.lineCap = 'round'; for (let i = -2; i <= 2; i++) { line(c, `M${i * 9},7 L${i * 9.6},17`, COUT, 8); line(c, `M${i * 9},7 L${i * 9.6},16`, '#ffd35c', 4); } });
def('b.arm', [-26,-14,52,96], c => cel(c, 'M-12,-8 C2,-14 16,-8 16,2 C18,20 14,36 13,46 C24,54 22,76 4,77 C-16,78 -23,60 -13,46 C-10,30 -16,10 -12,-8 Z', { f:['#f97b2c','#b83a20'], y0:-8, y1:76, s:'#7d1f25', l:'#ffc074', o:COUT, k:6, w:5 }));
def('b.fork', [-36,-150,72,200], c => { line(c, 'M0,44 L0,-70', COUT, 17); line(c, 'M0,44 L0,-70', '#a8694a', 9); line(c, 'M-2,42 L-2,-66', '#d79a6c', 3); cel(c, 'M-28,-142 L-20,-142 L-19,-100 L-6,-98 L-5,-146 L5,-146 L6,-98 L19,-100 L20,-142 L28,-142 L30,-94 C30,-74 14,-72 8,-66 L-8,-66 C-14,-72 -30,-74 -30,-94 Z', { f:['#ffffff','#9aa4cc','#666d9c'], y0:-146, y1:-66, s:'#4d5384', l:'#fff', o:COUT, k:4, w:4.5 }); });
def('b.leaf', [-60,-70,120,80], c => { cel(c, 'M-6,6 C-34,-4 -50,-20 -54,-42 C-34,-40 -20,-26 -8,-8 Z', LF); cel(c, 'M8,6 C30,-6 46,-20 54,-46 C32,-46 16,-28 4,-8 Z', LF); cel(c, 'M-10,6 C-22,-20 -20,-46 0,-66 C20,-46 18,-20 10,6 Z', LF); });
def('b.stache', [-40,-14,78,34], c => cel(c, 'M0,-6 C-12,-14 -24,-2 -36,-10 C-34,8 -14,16 0,4 C14,16 32,8 34,-10 C22,-2 12,-14 0,-6 Z', { f:['#b7e06a','#4e9f49'], y0:-10, y1:10, s:'#1f6a49', o:'#123a35', k:3 }));
function boss(c, p) {
  const st = lost(p), t = p.t, y = p.moving ? abs(sin(p.walk)) * 7 : sin(t * 2) * 2, lg = p.mood === 'laugh' || p.cheer; let fa = .35 + sin(t * 2) * .03, fg = -.3, lean = p.moving ? sin(p.walk) * .05 : 0;
  if (p.slam >= 0) { const u = ease.out(seg(p.slam, 0, .8)), s = ease.in(seg(p.slam, 1.08, 1.25)), r = ease.out(seg(p.slam, 1.45, 1.9)); fa = lerp(lerp(lerp(.35, 2.35, u), 1.05, s), .35, r); fg = lerp(lerp(lerp(-.3, .3, u), -1.95, s), -.3, r); lean = lerp(lerp(lerp(0, .2, u), -.26, s), 0, r); }
  if (lg) { fa = 2.1 + sin(t * 9) * .25; fg = -.25 + sin(t * 9) * .15; } if (p.rage) lean += sin(t * 50) * .03;
  c.save(); c.translate(0, -y); c.rotate(lean); c.translate(0, -104); const st2 = p.moving ? sin(p.walk) * .05 : 0; c.rotate(st2);
  c.save(); c.translate(56, -40); c.rotate(lg ? 2.5 + sin(t * 9) * .3 : p.mood === 'fear' ? 2.4 : -.35 + sin(p.walk) * .2); put(c, 'b.arm', 0, 0); c.restore(); put(c, 'b.pad', 58, -48, .3);
  if (st) put(c, 'b.leaf', 0, -100, sin(t * 3) * .06, st > 1 ? .7 : 1); put(c, 'b.body' + st, 0, 0); put(c, 'b.sash', 0, 18);
  if (!st) put(c, 'b.hat', -4, -92, -.05 + sin(p.walk) * .02); face(c, -10, -50, 1.75, p.mood, t, p.id); if (p.mood !== 'fear' && p.mood !== 'sleep') put(c, 'b.stache', -14, -28 , sin(t * 5) * .04, 1.05);
  c.save(); c.translate(-68, -12); c.rotate(fa); put(c, 'b.fork', 0, 62, fg - fa); put(c, 'b.arm', 0, 0); c.restore(); put(c, 'b.pad', -74, -10, -.4, .74); c.restore();
}

/* ============ PROPS ============ */
def('gem', [-30,-32,60,64], c => { const P = 'M0,-26 L20,-12 L22,10 L0,27 L-22,10 L-20,-12 Z'; cel(c, P, { f:['#ffe9ff','#ff7fe0','#9c4dff'], y0:-26, y1:26, s:'#6a2be0', w:4 }); c.fillStyle = 'rgba(255,255,255,.75)'; c.fill(new Path2D('M0,-24 L-18,-11 L-8,-5 Z')); c.fillStyle = 'rgba(160,255,250,.6)'; c.fill(new Path2D('M0,-24 L18,-11 L8,-5 L-8,-5 Z')); c.fillStyle = 'rgba(255,240,140,.5)'; c.fill(new Path2D('M-8,-5 L8,-5 L0,24 Z')); c.fillStyle = 'rgba(80,20,180,.28)'; c.fill(new Path2D('M8,-5 L18,-11 L20,9 L0,24 Z')); line(c, 'M-20,-12 L-8,-5 L8,-5 L20,-12 M-8,-5 L0,25 L8,-5 M0,-25 L-8,-5 M0,-25 L8,-5', 'rgba(255,255,255,.6)', 1.8); });
def('egg', [-38,-46,76,92], c => { cel(c, 'M0,-42 C20,-42 33,-14 33,8 C33,30 18,41 0,41 C-18,41 -33,30 -33,8 C-33,-14 -20,-42 0,-42 Z', { f:['#fffdf2','#f6e2c4','#dfb995'], y0:-42, y1:41, s:'#b98270', l:'#fff', k:8, in:c => { for (const [x, y, r] of [[-14,-14,5],[10,-22,4],[16,4,6],[-6,8,4],[-18,20,6],[6,26,5],[-2,-30,3],[22,20,3]]) el(c, x, y, r, r * .8, '#5fb7b0'); } }); });
def('nest', [-52,-22,104,48], c => { cel(c, 'M-46,-8 C-30,2 30,2 46,-8 C50,8 30,22 0,22 C-30,22 -50,8 -46,-8 Z', { f:['#d39b62','#8a5233'], y0:-10, y1:22, s:'#5c2f22', l:'#f7cf93', k:5 }); line(c, 'M-38,2 L-12,10 M-20,-2 L10,14 M4,2 L34,6 M-4,16 L24,12 M-34,10 L-16,17', '#6e3d27', 3); line(c, 'M-44,-10 L-50,-18 M40,-8 L49,-16 M20,-3 L30,-13', '#8a5233', 4); });
def('slice', [-18,-18,36,36], c => { cel(c, oval(0, 0, 14, 14), { f:'#ff8a30', o:COUT, w:3.4 }); el(c, 0, 0, 8.5, 8.5, '#ffc25c'); line(c, 'M0,-8 V8 M-7,-4 L7,4 M-7,4 L7,-4', '#ff9d3c', 2); el(c, 0, 0, 2.6, 2.6, '#fff0b8'); });
def('chunk', [-14,-12,28,24], c => cel(c, 'M-9,-6 L4,-9 L11,0 L5,8 L-8,6 Z', { f:'#ff8a30', s:'#c8401c', o:COUT, k:3, w:3 }));
def('tin', [-16,-14,32,28], c => cel(c, 'M-12,-4 L-2,-11 L10,-6 L13,6 L0,4 L-9,10 Z', { f:'#dbe3f5', s:'#7a83ad', o:COUT, k:3, w:3 }));
def('feather', [-20,-9,40,18], c => cel(c, 'M17,0 C8,-8 -6,-8 -16,-3 L-10,0 L-16,3 C-6,8 8,8 17,0 Z', { f:'#fff', s:'#c9c3e4', k:3, w:2.6 }));
def('whistle', [-32,-26,64,54], c => { cel(c, 'M-26,-14 L6,-14 C22,-16 28,-4 26,6 C24,20 6,24 -4,14 C-8,10 -8,4 -8,-1 L-26,-2 Z', { f:['#ffe58f','#e79a3c'], y0:-14, y1:18, s:'#a9602c', l:'#fffbd8', k:4 }); el(c, 9, 4, 7, 7, OUT); el(c, 9, 4, 4, 4, '#ff6d6d'); line(c, 'M-20,-14 L-20,-2', OUT, 3); });

const HERO = { pocket, quill, mortimer, aria, gulp }, FOE = { grunt, can, dash, cork, drum, boss };
Object.assign(root, { Art:{ A, put, def, cel, line, el, eye, face, oval, grad, HERO, FOE, OUT, COUT, TAU, clamp, lerp, ease, seg, parts, setRes(r) { RES = r; for (const k in parts) { parts[k].bmp = null; parts[k].t = {}; } }, warm() { for (const k in parts) parts[k].bmp = parts[k].bmp || bake(parts[k]); } } });
})(window);
