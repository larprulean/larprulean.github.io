/* Backgrounds: painted once per level into a wide canvas, plus a few live touches. */
(function (root) {
'use strict';
const { cel, line, el, oval, OUT, TAU, put } = root.Art;
const G = { X:330, Y:212, W:158, H:160, WIDE:2340 };
const TH = {
  dawn:{ sky:['#7fc6d9','#ffd9b0','#ffb59a'], sun:['#fff6cf','rgba(255,220,150,0)',1180,150,120], hill:['#a9cfc0','#83bda8','#5da790'], base:['#5fae92','#3f8c7d'], a:'#79c6a0', b:'#69b893', edge:'#4a9a80', blade:['#a4e3b2','#58ab88','#c3f0b8'], fl:['#fff','#ffd3e4','#ffe38a'], soil:['#9a5a4a','#743f44'], tree:['#4f9a86','#77bfa0'], shade:'rgba(28,60,90,.30)', glow:'rgba(255,214,150,.30)' },
  marsh:{ sky:['#6c62a8','#c987b4','#ffc7a1'], sun:['#ffe9d2','rgba(255,190,170,0)',700,170,90], hill:['#a08cba','#7c8fae','#55849b'], base:['#4d948a','#2f6d74'], a:'#66ab94', b:'#589d8a', edge:'#3b7f7b', blade:['#97d3a6','#438a80','#b6dc9c'], fl:['#e6b8ff','#ff9ac0','#fff2c4'], soil:['#7a4a5e','#593652'], tree:['#4b7391','#7d93b0'], shade:'rgba(30,30,80,.34)', glow:'rgba(255,170,180,.20)' },
  moon:{ sky:['#141a4a','#38408c','#8a62a6'], sun:['#ffdca0','rgba(255,180,110,0)',1420,118,92], hill:['#4a4f94','#38467f','#29396d'], base:['#2f6079','#1d3f63'], a:'#467f92', b:'#3b7288', edge:'#28577a', blade:['#6fb3ae','#2b5f7d','#8fd0b8'], fl:['#cfe0ff','#ffb3dd','#fff0b0'], soil:['#5a3a5e','#3c2650'], tree:['#253668','#35508a'], shade:'rgba(10,8,50,.42)', glow:'rgba(150,170,255,.16)' },
};
function rnd(seed) { let a = seed; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const vg = (c, y0, y1, k) => { const g = c.createLinearGradient(0, y0, 0, y1); k.forEach((v, i) => g.addColorStop(i / (k.length - 1), v)); return g; };
function rg(c, x, y, r, a, b) { const g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, a); g.addColorStop(1, b); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
function tuft(c, x, y, s, col, R) { c.strokeStyle = col; c.lineWidth = 2.6 * s; c.lineCap = 'round'; for (let i = -1.5; i < 2; i++) { c.beginPath(); c.moveTo(x + i * 3 * s, y); c.quadraticCurveTo(x + i * 4 * s, y - 7 * s, x + i * 6.5 * s + (R() - .5) * 4, y - (9 + R() * 6) * s); c.stroke(); } }
function flower(c, x, y, s, col) { for (let i = 0; i < 5; i++) el(c, x + Math.cos(i * TAU / 5) * 4 * s, y + Math.sin(i * TAU / 5) * 3.2 * s, 3 * s, 2.6 * s, col); el(c, x, y, 2.2 * s, 2 * s, '#ffb545'); }
function tree(c, x, y, s, k, R) { c.save(); c.translate(x, y); c.scale(s, s); c.fillStyle = '#4a3458'; c.fillRect(-7, -46, 14, 50); const puffs = [[0,-96,46],[-36,-70,34],[36,-68,36],[0,-58,42],[-18,-108,30],[22,-108,28]]; for (const [a, b, r] of puffs) el(c, a, b, r, r * .92, k[0]); for (const [a, b, r] of puffs) el(c, a - r * .2, b - r * .25, r * .6, r * .5, k[1]); c.restore(); }
function wobRect(c, x, y, w, h, R, j) { const p = new Path2D(), k = () => (R() - .5) * j, r = 20; p.moveTo(x + r, y + k()); for (let i = 1; i < 6; i++) p.lineTo(x + r + (w - 2 * r) * i / 6, y + k()); p.quadraticCurveTo(x + w, y, x + w + k(), y + r); for (let i = 1; i < 5; i++) p.lineTo(x + w + k(), y + r + (h - 2 * r) * i / 5); p.quadraticCurveTo(x + w, y + h, x + w - r, y + h + k()); for (let i = 1; i < 6; i++) p.lineTo(x + w - r - (w - 2 * r) * i / 6, y + h + k()); p.quadraticCurveTo(x, y + h, x + k(), y + h - r); for (let i = 1; i < 5; i++) p.lineTo(x + k(), y + h - r - (h - 2 * r) * i / 5); p.quadraticCurveTo(x, y, x + r, y); p.closePath(); return p; }

function coop(c, T, night) {
  // plank wall, shingle roof, round windows and a front door for the last stand
  c.save();
  el(c, 120, 1006, 190, 34, T.shade);
  cel(c, 'M-20,330 L196,300 L208,985 L-20,1000 Z', { f:['#e0a273','#c07a58','#8f5148'], y0:300, y1:1000, s:'#6a3841', l:'#ffd3a0', k:12, w:6, in:c => {
    for (let i = 0; i < 12; i++) { const y = 345 + i * 56; line(c, `M-20,${y + 12} C60,${y + 4} 130,${y + 5} 210,${y - 4}`, 'rgba(80,35,50,.45)', 4); line(c, `M-20,${y + 16} C60,${y + 8} 130,${y + 9} 210,${y}`, 'rgba(255,225,180,.25)', 3); for (const x of [18, 96, 176]) el(c, x + (i % 2) * 14, y - 18, 3, 3, 'rgba(70,30,45,.55)'); } } });
  // door
  cel(c, 'M40,1000 L40,800 C40,700 160,690 160,796 L160,996 Z', { f:['#5b3a5c','#3a2344'], y0:700, y1:1000, s:'#28163a', w:6, k:8, in:c => { rg(c, 100, 830, 130, night ? 'rgba(255,190,90,.75)' : 'rgba(255,190,110,.35)', 'rgba(255,170,90,0)'); } });
  line(c, 'M40,1000 L40,800 C40,700 160,690 160,796 L160,996', '#f0c08a', 7); line(c, 'M34,1000 L34,798 C34,690 168,680 168,794 L168,996', OUT, 4);
  for (const [x, y, r] of [[60, 455, 44], [142, 570, 38], [46, 640, 32]]) { cel(c, oval(x, y, r, r), { f:night ? ['#fff0b0','#ffb04f'] : ['#ffe9b8','#e9a06a'], y0:y - r, y1:y + r, s:night ? '#e87f3f' : '#a95f58', w:5, k:6 }); line(c, `M${x - r},${y} L${x + r},${y} M${x},${y - r} L${x},${y + r}`, OUT, 7); line(c, `M${x - r + 3},${y} L${x + r - 3},${y} M${x},${y - r + 3} L${x},${y + r - 3}`, '#f0c08a', 3); c.beginPath(); c.arc(x, y, r + 4, 0, TAU); c.lineWidth = 5; c.strokeStyle = '#f0c08a'; c.stroke(); c.beginPath(); c.arc(x, y, r + 8, 0, TAU); c.lineWidth = 3.5; c.strokeStyle = OUT; c.stroke(); if (night) rg(c, x, y, 120, 'rgba(255,200,110,.35)', 'rgba(255,200,110,0)'); }
  // roof
  cel(c, 'M-20,196 L150,206 C200,246 232,300 246,352 C160,372 60,384 -20,388 Z', { f:['#6f6bd0','#4d3f9e','#3a2a78'], y0:196, y1:388, s:'#281c5c', l:'#b9b4ff', w:6, k:9, in:c => { for (let r = 0; r < 5; r++) for (let i = 0; i < 9; i++) { const x = -20 + i * 34 + (r % 2) * 17, y = 232 + r * 33 - i * 1.5; c.beginPath(); c.arc(x, y, 18, 0, Math.PI); c.lineWidth = 4; c.strokeStyle = 'rgba(25,15,70,.6)'; c.stroke(); c.beginPath(); c.arc(x, y - 4, 16, .3, Math.PI - .6); c.lineWidth = 2.4; c.strokeStyle = 'rgba(200,190,255,.35)'; c.stroke(); } } });
  // sign with an egg on it
  cel(c, 'M74,392 L184,384 L188,420 L78,430 Z', { f:['#ffe3a8','#dba066'], y0:384, y1:430, s:'#a66a4a', w:4.5, k:4 }); c.save(); c.translate(131, 416); c.rotate(-.075); c.font = '30px Lilita'; c.textAlign = 'center'; c.fillStyle = '#4a2350'; c.fillText('THE COOP', 0, 1, 100); c.restore();
  c.restore();
}
function camp(c, T, R) { // the carrots' field
  c.fillStyle = vg(c, 200, 1080, T.soil); const p = new Path2D(); p.moveTo(1775, 196); for (let y = 196; y < 1080; y += 30) p.lineTo(1768 + (R() - .5) * 20, y); p.lineTo(1768, 1080); p.lineTo(G.WIDE, 1080); p.lineTo(G.WIDE, 196); p.closePath(); c.fill(p); c.strokeStyle = T.edge; c.lineWidth = 9; c.stroke(p);
  for (let r = 0; r < 6; r++) { const y = G.Y + r * G.H + 4; line(c, `M1790,${y} C1950,${y - 14} 2150,${y + 12} ${G.WIDE},${y - 4}`, 'rgba(30,8,40,.35)', 15); line(c, `M1790,${y - 11} C1950,${y - 25} 2150,${y + 1} ${G.WIDE},${y - 15}`, 'rgba(255,200,170,.18)', 6); }
  for (let i = 0; i < 90; i++) { const x = 1790 + R() * 540, y = 215 + R() * 850; el(c, x, y, 3 + R() * 6, 2 + R() * 4, R() < .5 ? 'rgba(255,205,170,.22)' : 'rgba(30,8,40,.3)'); }
  const pole = (x, y, h) => { line(c, `M${x},${y} L${x},${y - h}`, OUT, 14); line(c, `M${x},${y} L${x},${y - h}`, '#a8694a', 8); cel(c, `M${x + 4},${y - h + 6} C${x + 40},${y - h - 8} ${x + 66},${y - h + 18} ${x + 104},${y - h + 6} L${x + 92},${y - h + 44} L${x + 104},${y - h + 82} C${x + 66},${y - h + 92} ${x + 40},${y - h + 68} ${x + 4},${y - h + 82} Z`, { f:['#8a3f9a','#5b2472'], y0:y - h, y1:y - h + 90, s:'#3c1452', l:'#d79ae0', w:4.5, k:5 }); c.save(); c.translate(x + 48, y - h + 46); cel(c, 'M0,-20 C15,-18 13,2 2,22 C0,24 -2,24 -3,22 C-14,2 -15,-18 0,-20 Z', { f:'#ff8a30', s:'#c8401c', w:3, k:3 }); line(c, 'M0,-20 L-7,-30 M0,-20 L0,-32 M0,-20 L7,-30', '#8fe06a', 4); c.restore(); };
  pole(2080, 330, 150); pole(1960, 1010, 170);
}
function paint(id, lvl, RES) {
  const T = TH[id], cv = document.createElement('canvas'); cv.width = G.WIDE * RES; cv.height = 1080 * RES; const c = cv.getContext('2d'); c.scale(RES, RES); c.lineCap = c.lineJoin = 'round'; const R = rnd(id.length * 977 + lvl * 31), W = G.WIDE, night = id === 'moon';
  c.fillStyle = vg(c, 0, 230, T.sky); c.fillRect(0, 0, W, 240);
  if (night) for (let i = 0; i < 160; i++) { const s = R(); el(c, R() * W, R() * 170, .8 + s * 1.7, .8 + s * 1.7, `rgba(255,250,220,${.3 + s * .7})`); }
  const S = T.sun; rg(c, S[2], S[3], S[4] * 3.4, S[0] + (night ? '88' : 'cc'), S[1]); el(c, S[2], S[3], S[4], S[4], S[0]); if (night) { el(c, S[2] - 26, S[3] - 22, 20, 15, 'rgba(230,150,90,.4)'); el(c, S[2] + 30, S[3] + 14, 15, 11, 'rgba(230,150,90,.35)'); el(c, S[2] + 10, S[3] - 44, 10, 7, 'rgba(230,150,90,.35)'); }
  T.hill.forEach((k, i) => { c.fillStyle = k; c.beginPath(); c.moveTo(0, 240); for (let x = 0; x <= W; x += 20) c.lineTo(x, 150 + i * 24 - Math.sin(x / (170 - i * 30) + i * 2) * 20 - Math.sin(x / 61 + i) * 6); c.lineTo(W, 240); c.fill(); });
  for (let i = 0; i < 34; i++) { const x = 250 + i * 64 + R() * 30; tree(c, x, 212 + R() * 6, .42 + R() * .34, T.tree, R); }
  c.fillStyle = vg(c, 196, 1080, T.base); c.beginPath(); c.moveTo(0, 204); for (let x = 0; x <= W; x += 24) c.lineTo(x, 198 + Math.sin(x / 40) * 4); c.lineTo(W, 1080); c.lineTo(0, 1080); c.fill();
  for (let i = 0; i < 260; i++) tuft(c, R() * 1780, 208 + R() * 860, .8 + R() * .5, T.blade[1], R);
  camp(c, T, R);
  // tiles
  for (let r = 0; r < 5; r++) for (let k = 0; k < 9; k++) { const x = G.X + k * G.W, y = G.Y + r * G.H, p = wobRect(c, x + 3, y + 3, G.W - 5, G.H - 6, R, 5); c.save(); c.translate(0, 7); c.fillStyle = T.edge; c.fill(p); c.restore();
    c.save(); c.clip(p); c.fillStyle = (r + k) % 2 ? T.a : T.b; c.fill(p); c.fillStyle = 'rgba(255,255,255,.10)'; c.fillRect(x, y, G.W, 10); rg(c, x + 40 + R() * 60, y + 40 + R() * 60, 80, 'rgba(255,255,255,.09)', 'rgba(255,255,255,0)');
    for (let i = 0; i < 5; i++) tuft(c, x + 14 + R() * 130, y + 24 + R() * 124, .55 + R() * .35, R() < .55 ? 'rgba(255,255,255,.16)' : T.edge + '88', R); c.restore(); }
  for (let r = 0; r <= 5; r++) for (let i = 0; i < 46; i++) { const x = G.X + R() * G.W * 9, y = G.Y + r * G.H + (R() - .5) * 8 + 4; tuft(c, x, y, .7 + R() * .4, T.blade[R() * 3 | 0], R); if (R() < .1) flower(c, x + 6, y - 5, .9, T.fl[R() * 3 | 0]); }
  for (let k = 0; k <= 9; k++) for (let i = 0; i < 26; i++) { const x = G.X + k * G.W + (R() - .5) * 9, y = G.Y + R() * G.H * 5; tuft(c, x, y, .55 + R() * .35, T.blade[R() * 3 | 0], R); }
  // path worn into the grass in front of the nests
  c.globalAlpha = .55; for (let r = 0; r < 5; r++) el(c, G.X - 52, G.Y + r * G.H + 120, 66, 26, T.edge); c.globalAlpha = 1;
  coop(c, T, night);
  // bottom hedge
  for (let pass = 0; pass < 2; pass++) for (let i = 0; i < 90; i++) { const x = i * 27 + R() * 12, y = 1072 - pass * -14 + R() * 8, s = 22 + R() * 16; el(c, x, y, s, s * .8, pass ? T.tree[0] : T.edge); if (pass) el(c, x - 6, y - 7, s * .5, s * .35, T.tree[1] + '88'); }
  for (let i = 0; i < 60; i++) flower(c, R() * W, 1052 + R() * 20, 1.1, T.fl[R() * 3 | 0]);
  return cv;
}
/* special tiles, drawn every frame because they move a little */
function tile(c, kind, r, k, t, T, state) {
  const x = G.X + (k + .5) * G.W, y = G.Y + (r + .5) * G.H; c.save(); c.translate(x, y); c.lineJoin = c.lineCap = 'round';
  if (kind === 'puddle') { cel(c, 'M-62,8 C-70,-30 -30,-48 6,-46 C44,-46 72,-24 66,10 C62,42 26,54 -8,52 C-40,52 -58,34 -62,8 Z', { f:['#a9e6ee','#5fa8cf','#4a7fb8'], y0:-46, y1:52, s:'#3a62a0', l:'#e6ffff', o:T.edge, k:8, w:6 }); c.strokeStyle = 'rgba(255,255,255,.65)'; for (let i = 0; i < 2; i++) { const u = (t * .35 + i * .5 + k * .2) % 1; c.globalAlpha = 1 - u; c.lineWidth = 3; c.beginPath(); c.ellipse(-8 + i * 26, 2 + i * 10, 34 * u, 15 * u, 0, 0, TAU); c.stroke(); } c.globalAlpha = 1;
    cel(c, 'M28,20 C28,8 56,8 54,22 L42,20 L48,32 C38,36 28,30 28,20 Z', { f:['#a8e08a','#4f9f6b'], y0:8, y1:34, s:'#2c6f5c', w:3, k:3 }); flower(c, 38, 13, 1.3, '#ffb3dd'); }
  else if (kind === 'stump') { el(c, 0, 58, 66, 17, T.shade); cel(c, 'M-52,18 L-60,56 C-30,70 30,70 60,56 L52,18 Z', { f:['#b57850','#7a4638'], y0:18, y1:66, s:'#532a34', k:7, w:5 }); line(c, 'M-34,36 L-38,58 M-8,42 L-9,63 M22,40 L25,60', '#5e3338', 4); cel(c, oval(0, 20, 54, 24), { f:['#ffe0ac','#eab57c'], y0:-4, y1:44, s:'#c98a5c', k:4, w:5 }); c.lineWidth = 3; c.strokeStyle = '#c98a5c'; for (const s of [.72, .46, .2]) { c.beginPath(); c.ellipse(-3, 19, 54 * s, 24 * s, 0, 0, TAU); c.stroke(); }
    if (!state) { const u = Math.sin(t * 3) * 3; c.globalAlpha = .9; cel(c, `M-3,${-14 + u} L-15,${-14 + u} L2,${-36 + u} L19,${-14 + u} L7,${-14 + u} L7,${2 + u} L-3,${2 + u} Z`, { f:'#ffe58f', s:'#e79a3c', w:4, k:3 }); c.globalAlpha = 1; } }
  else if (kind === 'burrow') { el(c, 0, 34, 66, 24, T.shade); cel(c, 'M-64,34 C-58,-2 -30,-20 2,-20 C36,-20 60,0 66,34 C40,54 -38,54 -64,34 Z', { f:['#a8685a','#6b3b4c'], y0:-20, y1:50, s:'#46243f', l:'#dc9c80', w:5, k:7 }); el(c, 2, 20, 42, 19, OUT); el(c, 2, 24, 36, 14, '#120a22'); for (const [a, b] of [[-46,18],[-34,-2],[44,8],[52,30],[-50,38]]) el(c, a, b, 7, 5, '#c98570');
    if (!state) { const bl = (t + r * 1.7) % 4.5 < .15; if (!bl) { el(c, -8, 22, 5, 5.5, '#ffe58f'); el(c, 12, 22, 5, 5.5, '#ffe58f'); el(c, -9, 22, 2, 3.5, '#c0203a'); el(c, 11, 22, 2, 3.5, '#c0203a'); } } }
  c.restore();
}
/* things in front of everything: light, mist, motes */
function air(c, id, t, W, H) {
  const T = TH[id]; c.save();
  if (id === 'dawn') { c.globalCompositeOperation = 'screen'; for (let i = 0; i < 4; i++) { const x = 1250 + i * 170 + Math.sin(t * .13 + i) * 40; const g = c.createLinearGradient(x, 150, x - 620, 1080); g.addColorStop(0, 'rgba(255,225,160,.17)'); g.addColorStop(1, 'rgba(255,225,160,0)'); c.fillStyle = g; c.beginPath(); c.moveTo(x, 150); c.lineTo(x + 70, 150); c.lineTo(x - 480, 1080); c.lineTo(x - 720, 1080); c.fill(); } c.globalCompositeOperation = 'source-over'; }
  const n = id === 'moon' ? 34 : 22; for (let i = 0; i < n; i++) { const s = (i * 7.31) % 1 * .6 + .5, x = ((i * 271 + t * (id === 'marsh' ? 34 : 14) * s) % (W + 80)) - 40, y = 190 + ((i * 397.7) % 850) + Math.sin(t * .7 * s + i * 2) * 26;
    if (id === 'moon') { const a = .5 + .5 * Math.sin(t * 2 * s + i * 1.9); c.globalAlpha = a; const g = c.createRadialGradient(x, y, 0, x, y, 17); g.addColorStop(0, 'rgba(240,255,150,.8)'); g.addColorStop(.25, 'rgba(210,255,140,.3)'); g.addColorStop(1, 'rgba(190,255,140,0)'); c.fillStyle = g; c.fillRect(x - 17, y - 17, 34, 34); c.globalAlpha = 1; }
    else if (id === 'marsh') { c.save(); c.translate(x, y); c.rotate(t * s + i); el(c, 0, 0, 7, 3.6, i % 2 ? 'rgba(255,190,215,.85)' : 'rgba(255,240,220,.8)'); c.restore(); }
    else el(c, x, y, 2.4 * s + 1, 2.4 * s + 1, 'rgba(255,252,220,.6)'); }
  if (id === 'marsh') { c.globalAlpha = 1; for (let i = 0; i < 3; i++) { const y = 330 + i * 270, g = c.createLinearGradient(0, y - 70, 0, y + 70); g.addColorStop(0, 'rgba(255,225,240,0)'); g.addColorStop(.5, `rgba(255,225,240,${.07 + .03 * Math.sin(t * .4 + i)})`); g.addColorStop(1, 'rgba(255,225,240,0)'); c.fillStyle = g; c.fillRect(0, y - 70, W, 140); } }
  const v = c.createRadialGradient(W / 2, H * .55, H * .52, W / 2, H * .55, H * 1.12); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, id === 'moon' ? 'rgba(8,4,44,.62)' : 'rgba(40,14,70,.38)'); c.fillStyle = v; c.fillRect(0, 0, W, H); c.restore();
}
root.Scene = { G, TH, paint, tile, air, rnd, rg, vg, tree, tuft, flower };
})(window);
