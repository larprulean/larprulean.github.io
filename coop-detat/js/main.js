/* Drawing the game, effects, input and menus. Rules live in sim.js. */
(function () {
'use strict';
const { A, put, cel, line, el, oval, HERO, FOE, OUT, COUT, TAU, clamp, lerp, ease, seg } = Art, { G, TH } = Scene;
const W = 1920, H = 1080, cv = document.getElementById('g'), c = cv.getContext('2d'), Q = new URLSearchParams(location.search);
const sin = Math.sin, cos = Math.cos, abs = Math.abs, PI = Math.PI, max = Math.max, min = Math.min, rand = (a, b) => a + Math.random() * (b - a), pick = a => a[Math.random() * a.length | 0];
const INK = '#2b1a45', CREAM = '#fff3dc', RED = ['#ff6b7f', '#d61f56'], BLUE = ['#6f6bea', '#453aa8'], GOLD = '#ffd35c';
const HC = { pocket:['#7fe0d0','#3a94a8'], quill:['#ffd59a','#f08a6a'], mortimer:['#cfd6a8','#7d9a72'], aria:['#a5e8cf','#4a9f9a'], gulp:['#8fc7f5','#4a72c9'] };

// ---------- save ----------
const KEYN = 'coop-detat-save'; let save = { stars:[0,0,0], best:[0,0,0], siege:0, siegeBest:0, seen:[], sfx:.8, music:.6 };
const fresh = JSON.stringify(save); try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEYN) || '{}')); } catch (e) { /* private mode: play without saving */ }
const store = () => { try { localStorage.setItem(KEYN, JSON.stringify(save)); } catch (e) { /* same */ } };
Sound.vol.sfx = save.sfx; Sound.vol.music = save.music; const S = (n, a) => Sound.sfx(n, a);

// ---------- canvas ----------
let RS = 1; const bgs = {};
function resize() { const k = min(innerWidth / W, innerHeight / H), dpr = window.devicePixelRatio || 1, want = clamp(Math.round(k * dpr * 20) / 20, .5, 2); cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
  if (cv.width !== Math.round(W * want)) { cv.width = Math.round(W * want); cv.height = Math.round(H * want); } if (want !== RS) { RS = want; for (const n in bgs) delete bgs[n]; Art.setRes(clamp(RS * 1.5, 1.25, 2.5)); } }
const bg = (id, n) => bgs[id + n] || (bgs[id + n] = Scene.paint(id, n, max(.75, min(RS, 1.5))));

// ---------- text & widgets ----------
function txt(s, x, y, size, o) { o = o || {}; c.font = (o.w || (o.b ? 700 : 400)) + ' ' + size + 'px ' + (o.b ? 'Baloo' : 'Lilita'); c.textAlign = o.a || 'center'; c.textBaseline = 'alphabetic'; c.lineJoin = 'round';
  if (o.s) { if (o.drop) { c.strokeStyle = o.s; c.lineWidth = o.sw || size * .22; c.strokeText(s, x, y + o.drop, o.max); } c.strokeStyle = o.s; c.lineWidth = o.sw || size * .22; c.strokeText(s, x, y, o.max); } c.fillStyle = o.c || INK; c.fillText(s, x, y, o.max); }
function wrap(s, x, y, w, size, lh, o) { o = o || {}; c.font = (o.w || (o.b === false ? 400 : 700)) + ' ' + size + 'px ' + (o.b === false ? 'Lilita' : 'Baloo'); let l = ''; const out = []; for (const k of s.split(' ')) { if (l && c.measureText(l + ' ' + k).width > w) { out.push(l); l = k; } else l = l ? l + ' ' + k : k; } out.push(l); out.forEach((q, i) => txt(q, x, y + i * lh, size, { b:o.b !== false, ...o })); return out.length * lh; }
const rr = (x, y, w, h, r) => { const p = new Path2D(); p.roundRect(x, y, w, h, r); return p; };
function box(x, y, w, h, f, o) { o = o || {}; const r = o.r === undefined ? 20 : o.r; if (o.drop !== 0) { c.fillStyle = 'rgba(20,8,45,.45)'; c.fill(rr(x, y + (o.drop || 8), w, h, r)); } const p = rr(x, y, w, h, r); c.fillStyle = Array.isArray(f) ? Scene.vg(c, y, y + h, f) : f; c.fill(p); if (o.hi !== 0) { c.save(); c.clip(p); c.fillStyle = 'rgba(255,255,255,' + (o.hi || .25) + ')'; c.fillRect(x, y, w, o.hh || 6); c.restore(); } c.lineWidth = o.lw || 5; c.strokeStyle = o.o || OUT; c.stroke(p); }
let btns = [], hot = null, pressed = null, enabled = true, clock = 0; const mouse = { x:960, y:540, down:false };
const inside = (b, x, y) => x >= b.x && x <= b.x + b.w && y >= b.y && y <= b.y + b.h;
function zone(id, x, y, w, h, cb, o) { const b = Object.assign({ id, x, y, w, h, cb }, o); if (enabled) btns.push(b); return { hot:enabled && hot === id, down:enabled && pressed && pressed.id === id }; }
function button(id, label, x, y, w, h, cb, o) { o = o || {}; const z = zone(id, x, y, w, h, o.off ? () => S('deny') : cb), k = z.down ? 5 : z.hot ? -3 : 0; box(x, y + k, w, h, o.off ? ['#8d86a5', '#6a6388'] : z.hot ? (o.f || RED).map(v => mix(v, '#ffffff', .14)) : o.f || RED, { drop:8 - k, r:min(22, h * .36), hh:h * .1 }); if (o.icon) o.icon(x + (label ? 38 : w / 2), y + h / 2 + k); if (label) txt(label, x + w / 2 + (o.icon ? 18 : 0), y + h / 2 + k + (o.size || h * .46) * .35, o.size || h * .46, { c:'#fff', s:'rgba(43,16,70,.75)', sw:6, max:w - 24 }); return z; }
function mix(a, b, t) { const p = s => [1, 3, 5].map(i => parseInt(s.substr(i, 2), 16)), q = p(a), r = p(b); return '#' + q.map((v, i) => Math.round(lerp(v, r[i], t)).toString(16).padStart(2, '0')).join(''); }
function star(x, y, r, on, rot) { c.save(); c.translate(x, y); c.rotate(rot || 0); const p = new Path2D(); for (let i = 0; i < 10; i++) { const a = -PI / 2 + i * PI / 5, q = i % 2 ? r * .5 : r; p[i ? 'lineTo' : 'moveTo'](cos(a) * q, sin(a) * q); } p.closePath(); c.lineJoin = 'round'; c.lineWidth = r * .32; c.strokeStyle = OUT; c.stroke(p); c.fillStyle = on ? Scene.vg(c, -r, r, ['#fff3b0', '#ffc93c', '#f0913a']) : '#564a78'; c.fill(p); if (on) { c.fillStyle = 'rgba(255,255,255,.6)'; el(c, -r * .22, -r * .28, r * .16, r * .1, 'rgba(255,255,255,.8)', -.6); } c.restore(); }
function hero(k, x, y, s, p, vec) { c.save(); c.translate(x, y); c.scale(s, s); A.vector = !!vec; HERO[k](c, Object.assign({ t:clock, atk:-1, power:-1, hp:1, hurt:9, id:1 }, p)); A.vector = false; c.restore(); }
function foe(k, x, y, s, p, vec) { c.save(); c.translate(x, y); c.scale(s, s); A.vector = !!vec; FOE[k](c, Object.assign({ t:clock, walk:clock * 5, moving:false, hp:1, armor:1, mood:'angry', id:2, slam:-1 }, p)); A.vector = false; c.restore(); }
const gem = (x, y, s, r) => put(c, 'gem', x, y, r || 0, s);

// ---------- effects ----------
let parts = [], shake = 0, stop = 0, corpses = [], floats = [];
const fx = o => { if (parts.length < 700) parts.push(Object.assign({ t:0, life:.7, vx:0, vy:0, g:900, r:0, vr:0, s:1, floor:null }, o)); };
const burst = (x, y, n, f) => { for (let i = 0; i < n; i++) fx(f(i, x, y)); };
const PX = x => G.X + x * G.W, PY = r => G.Y + (r + .9) * G.H; // feet
const chips = (x, y, n, part, floor, pow) => burst(x, y, n, () => { const a = rand(-2.9, -.25), v = rand(120, 380) * (pow || 1); return { part:part || 'chunk', x, y, vx:cos(a) * v, vy:sin(a) * v - 60, vr:rand(-14, 14), r:rand(0, 6), s:rand(.5, .95), life:rand(.6, 1), floor }; });
const dust = (x, y, n, col, sp) => burst(x, y, n, () => { const a = rand(0, TAU), v = rand(40, 150) * (sp || 1); return { kind:'puff', x, y, vx:cos(a) * v, vy:sin(a) * v * .4 - 30, g:-40, s:rand(9, 22), life:rand(.35, .65), col:col || 'rgba(255,244,220,.8)' }; });
const ring = (x, y, r, col, life, w, sq) => fx({ kind:'ring', x, y, s:r, col, life:life || .35, w:w || 8, sq:sq || 1, g:0 });
const spark = (x, y, n, col, v) => burst(x, y, n, () => { const a = rand(0, TAU), q = rand(.4, 1) * (v || 420); return { kind:'spark', x, y, vx:cos(a) * q, vy:sin(a) * q, g:300, s:rand(3, 6), life:rand(.18, .38), col }; });
const FC = { pocket:'#3a2f66', quill:'#4aa6ff', mortimer:'#a09ecf', aria:'#e0699c', gulp:'#fff6ee' };
const feathers = (x, y, n, k) => burst(x, y, n, () => ({ part:'feather', tint:FC[k], x:x + rand(-20, 20), y:y + rand(-30, 20), vx:rand(-170, 170), vy:rand(-260, -60), g:260, drag:2.2, vr:rand(-6, 6), r:rand(0, 6), s:rand(.6, 1.1), life:rand(.9, 1.6) }));
const say = (s, x, y, col, size) => floats.push({ s, x, y, t:0, col:col || '#fff', size:size || 34 });
function drawFx(dt) {
  parts = parts.filter(p => (p.t += dt) < p.life); for (const p of parts) { const u = p.t / p.life; p.vy += p.g * dt; if (p.drag) { p.vx *= 1 - p.drag * dt; p.vy *= 1 - p.drag * dt; } p.x += p.vx * dt; p.y += p.vy * dt; p.r += p.vr * dt; if (p.floor != null && p.y > p.floor) { p.y = p.floor; p.vy *= -.42; p.vx *= .6; p.vr *= .5; }
    if (p.kind === 'puff') { c.globalAlpha = (1 - u) * .85; el(c, p.x, p.y, p.s * (.5 + u), p.s * (.5 + u), p.col); }
    else if (p.kind === 'ring') { c.globalAlpha = 1 - u; c.lineWidth = p.w * (1 - u) + 1; c.strokeStyle = p.col; c.beginPath(); const r = p.s * ease.out(u); c.ellipse(p.x, p.y, r, r * p.sq, 0, 0, TAU); c.stroke(); }
    else if (p.kind === 'spark') { c.globalAlpha = 1 - u * u; c.lineWidth = p.s * (1 - u); c.strokeStyle = p.col; c.lineCap = 'round'; c.beginPath(); c.moveTo(p.x, p.y); c.lineTo(p.x - p.vx * .045, p.y - p.vy * .045); c.stroke(); }
    else if (p.kind === 'flash') { c.globalAlpha = 1 - u; const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s); g.addColorStop(0, p.col); g.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = g; c.fillRect(p.x - p.s, p.y - p.s, p.s * 2, p.s * 2); }
    else if (p.kind === 'note') { c.globalAlpha = min(1, (1 - u) * 2); note(p.x + sin(p.t * 6 + p.r) * 8, p.y, p.s, p.col); }
    else if (p.kind === 'gem') { c.globalAlpha = 1; }
    else if (p.part) { c.globalAlpha = min(1, (1 - u) * 3); if (p.tint) { A.tint = p.tint; A.tintA = .85; } put(c, p.part, p.x, p.y, p.r, p.s); A.tintA = 0; } }
  c.globalAlpha = 1; floats = floats.filter(f => (f.t += dt) < 1.1); for (const f of floats) { c.globalAlpha = min(1, (1.1 - f.t) * 3); const k = f.t < .12 ? ease.back(f.t / .12) : 1; txt(f.s, f.x, f.y - f.t * 46, f.size * k, { c:f.col, s:OUT, sw:8 }); } c.globalAlpha = 1;
}
function note(x, y, s, col) { c.fillStyle = col; c.strokeStyle = OUT; c.lineWidth = 2.5; c.save(); c.translate(x, y); c.scale(s, s); const p = new Path2D('M3,-20 L16,-24 L16,-16 L7,-13 L7,4 C7,12 -8,14 -8,6 C-8,0 -2,-2 3,0 Z'); c.stroke(p); c.fill(p); c.restore(); }

// ---------- app state ----------
let screen = 'title', wipe = null, modal = null, guideTab = 'birds', guideSel = 0, game = null, screenT = 0;
function go(fn) { if (wipe) return; wipe = { t:0, fn, done:false }; }
function show(s) { screen = s; screenT = 0; modal = null; if (s !== 'play') { game = null; Sound.music('dawn'); Sound.heat(s === 'title' ? 1 : 0); } }

// ---------- playing ----------
const HINTS = { 1:['Birds on a stump work 40% faster. Choose who gets one.', 'Corkscrew digs under the first bird it meets. Aria\'s song stops it.'], 2:['Carrots climb out of the burrows on big waves. A bird on top plugs the hole.', 'Admiral Gulp is slow and expensive, but his bombs reach the lanes next door.'], 3:['Every fifth wave is a big one. Gnarl shows up on wave fifteen.'] };
function start(level, seed) {
  const sim = new Sim(level, seed || (Math.random() * 1e9 | 0)); parts = []; corpses = []; floats = []; shake = 0; stop = 0; modal = null; screen = 'play'; screenT = 0;
  game = { sim, L:level, id:level.theme, phase:'intro', pt:0, cam:0, sel:null, drag:null, speed:1, banner:null, hint:null, tut:level.tutorial ? 0 : -1, tutT:0, combo:0, comboT:0, glow:0, shown:level.start, end:0, flown:[], hintsAt:HINTS[level.id] ? HINTS[level.id].map((s, i) => [4 + i * 11, s]) : [], told:{},
    camp:[...new Set(level.siege ? ['grunt','can','dash','drum','cork','boss'] : level.waves.flatMap(w => w.foes))].map((k, i, a) => ({ k, x:1870 + (i % 2) * 190 + (k === 'boss' ? 90 : 0), y:k === 'boss' ? 760 : 400 + i * 540 / max(1, a.length - 1 || 1), id:i })), bot:Q.get('bot') ? BOTS[Q.get('bot')]() : null };
  if (Q.get('speed')) game.speed = +Q.get('speed'); if (game.bot) game.tut = -1; if (game.tut === 0) { sim.hold = true; }
  Sound.music(level.theme); Sound.heat(0); bg(level.theme, level.id);
}
const banner = (s, sub, col, life) => { game.banner = { s, sub, col, t:0, life:life || 2.4 }; };
const hint = (s, life) => { game.hint = { s, t:0, life:life || 7 }; };
const tileAt = (x, y) => { const k = Math.floor((x - G.X) / G.W), r = Math.floor((y - G.Y) / G.H); return k >= 0 && k < COLS && r >= 0 && r < ROWS ? { r, c:k } : null; };
const NO = { taken:'Someone is already standing there', puddle:'Too wet to stand on', cooldown:'Still getting ready', poor:'Not enough glints' };
const gemPos = g => { const u = clamp(g.t / g.fall, 0, 1); let x, y; if (g.from) { x = lerp(PX(g.x0), PX(g.x), u); y = lerp(G.Y + g.y0 * G.H, G.Y + g.y * G.H, u) - sin(u * PI) * 80; } else { x = PX(g.x) + sin(u * 9) * 14 * (1 - u); y = lerp(-60, G.Y + g.y * G.H, u); } if (u >= 1) y += sin(clock * 3 + g.id) * 4; return [x, y]; };
function events() {
  const s = game.sim, ev = s.events; s.events = [];
  for (const e of ev) { const f = e.f, h = e.h, x = f ? PX(f.x) : h ? PX(h.x) : 0, y = f ? PY(f.r) : h ? PY(h.r) : 0;
    switch (e.type) {
      case 'place': S('place'); dust(x, y - 4, 14); ring(x, y - 6, 100, 'rgba(255,255,255,.9)', .32, 9, .36); feathers(x, y - 60, 5, h.k); shake = max(shake, 4); if (h.perch) say('+40% speed', x, y - 150, '#ffe58f', 30); break;
      case 'remove': S('remove'); feathers(x, y - 60, 12, h.k); dust(x, y, 8); if (e.back) say('+' + e.back, x, y - 70, '#ffc2f2'); break;
      case 'gem': S('gem'); break;
      case 'collect': { const [gx, gy] = gemPos(e.g); game.flown.push({ x:gx, y:gy, t:0, v:e.g.v }); spark(gx, gy, 9, '#ffc2f7', 300); ring(gx, gy, 60, '#ffd9fb', .3, 6); game.combo = game.comboT > 0 ? game.combo + 1 : 0; game.comboT = 1.6; S('collect', game.combo); break; }
      case 'shoot': S(e.heavy ? 'heavy' : 'shoot'); spark(x + 46, y - 84, e.heavy ? 8 : 3, e.heavy ? '#ffd9a0' : '#c9efff', e.heavy ? 380 : 220); break;
      case 'dartHit': { const hx = x - 16, hy = y - 78; spark(hx, hy, e.s.heavy ? 12 : 5, f.armor > 0 ? '#fff' : '#ffe9a8', e.s.heavy ? 560 : 360); fx({ kind:'flash', x:hx, y:hy, s:e.s.heavy ? 74 : 42, col:'rgba(255,255,235,.95)', life:.09, g:0 }); if (e.s.heavy) { shake = max(shake, 3); } break; }
      case 'hit': if (e.kind === 'dart') { S(e.dmg > 25 ? 'hitBig' : 'hit'); chips(x - 8, y - 76, e.dmg > 25 ? 5 : 2, 'chunk', y + rand(-6, 8), .8); } else if (e.kind === 'dive') { S('hitBig'); chips(x, y - 70, 7, 'slice', y, 1.2); spark(x, y - 70, 12, '#bdeaff', 700); } else if (e.kind === 'bomb') chips(x, y - 70, 4, 'chunk', y); else if (e.kind === 'song') { fx({ kind:'note', x:x + rand(-20, 20), y:y - 120, vy:-50, g:0, s:.8, col:'#ffc3d8', life:.8, r:rand(0, 6) }); } break;
      case 'clank': S(e.kind === 'dart' ? 'clank' : 'hitBig'); spark(x - 14, y - 58, e.kind === 'dart' ? 5 : 12, '#fff', 420); break;
      case 'armorOff': S('tinOff'); chips(x, y - 50, 11, 'tin', y, 1.35); shake = max(shake, 6); stop = max(stop, .05); say('Can opened!', x, y - 150, '#e4ecff', 30); break;
      case 'stage': S('snap'); chips(x, y - 80, 6, 'slice', y, 1.1); burst(x, y - 120, 4, () => ({ part:'c.leaf2', x, y:y - 120, vx:rand(-140, 140), vy:rand(-260, -120), g:700, vr:rand(-8, 8), s:.8, life:1, floor:y })); break;
      case 'kill': corpses.push({ f, kind:e.kind, t:0, x:f.x, tilt:rand(-.2, .2) }); S(e.kind === 'egg' ? 'squash' : 'die'); if (e.kind === 'egg' || e.kind === 'bomb') shake = max(shake, 6); if (f.k === 'boss') { shake = 26; stop = .22; S('boom'); for (let i = 0; i < 5; i++) setTimeout(() => { if (game && game.sim === s) { chips(x + rand(-60, 60), y - rand(20, 180), 12, pick(['slice', 'chunk']), y, 1.6); S('boom'); shake = max(shake, 14); } }, i * 170); banner('GNARL IS TOPPLED!', '', '#ffe58f', 2.6); } break;
      case 'bite': S('chew'); feathers(PX(h.x) + 14, y - 60, 1, h.k); break;
      case 'heroStage': S('snap'); feathers(x, y - 70, 6, h.k); break;
      case 'heroDead': S('heroDead'); feathers(x, y - 60, 18, h.k); dust(x, y - 20, 10); shake = max(shake, 6); break;
      case 'power': S('power'); ring(x, y - 60, 130, GOLD, .4, 10); spark(x, y - 60, 14, GOLD, 480); say(HEROES[h.k].power + '!', x, y - 160, GOLD, 40); if (game.tut === 5) { game.tut = 6; game.hint = null; } break;
      case 'dive': S('dive'); shake = max(shake, 12); stop = .05; dust(x, y, 16); break;
      case 'land': S('place'); dust(x, y, 10); feathers(x, y - 50, 4, 'quill'); shake = max(shake, 5); break;
      case 'clap': S('clap'); shake = max(shake, 15); stop = .06; for (let i = 0; i < 3; i++) ring(x + 60, y - 70, 260 + i * 150, ['#fff', '#ffe58f', '#cfd0ff'][i], .45 + i * .1, 16, .8); dust(x + 60, y, 18, null, 2.6); break;
      case 'lullaby': S('lullaby'); for (let i = 0; i < 34; i++) fx({ kind:'note', x:x + rand(0, 1300 * Math.random()), y:y + rand(-240, 90), vy:-40, g:0, s:rand(.7, 1.3), col:pick(['#ffc3d8', '#a6f0da', '#ffe58a']), life:rand(1, 2.2), r:rand(0, 6) }); for (let i = 0; i < 4; i++) ring(x, y - 60, 380 + i * 260, 'rgba(255,195,216,.8)', .8 + i * .2, 12, .5); break;
      case 'sing': S('sing'); break;
      case 'lob': S('lob'); dust(x + 50, y - 110, 6, 'rgba(255,255,255,.8)', .7); break;
      case 'blast': { const bx = PX(e.x), by = PY(e.r) - 24; S('boom'); shake = max(shake, e.power ? 11 : 9); stop = max(stop, .035); fx({ kind:'flash', x:bx, y:by - 20, s:240, col:'rgba(255,240,190,1)', life:.16, g:0 }); ring(bx, by, 190, '#fff1c0', .32, 18, .62); ring(bx, by, 140, '#ff9a4a', .42, 14, .62); burst(bx, by, 13, () => { const a = rand(-3.1, 0), v = rand(60, 330); return { kind:'puff', x:bx, y:by, vx:cos(a) * v, vy:sin(a) * v * .7, g:-120, drag:2.6, s:rand(20, 40), life:rand(.35, .8), col:pick(['#ffcf6b', '#ff8a4a', '#7a5a86', '#53406e']) }; }); spark(bx, by, 14, '#ffe58f', 700); break; }
      case 'ready': S('ready'); ring(x, y - 60, 90, GOLD, .5, 8); if (game.L.tutorial && game.tut === 4 && h.k === 'quill') { game.tut = 5; hint('Captain Quill is charged. Wait for carrots in her lane, then click her to dive.', 40); } break;
      case 'dig': S('dig'); chips(x, y - 6, 12, 'chunk', y, .8); dust(x, y, 10, '#9a5a4a'); break;
      case 'surface': S('snap'); dust(x, y, 12, '#9a5a4a'); chips(x, y, 6, 'chunk', y); say('Boo!', x, y - 140, '#ffe58f', 30); break;
      case 'rumble': S('dig'); game.rum = game.rum || []; game.rum.push({ r:e.r, c:e.c, t:0 }); break;
      case 'plugged': say('Plugged!', PX(e.c + .5), PY(e.r) - 140, '#b9ffd9', 34); S('place'); dust(PX(e.c + .5), PY(e.r), 10, '#9a5a4a'); break;
      case 'spawn': if (!save.seen.includes(f.k)) { save.seen.push(f.k); store(); } if (!game.told[f.k] && f.k !== 'grunt' && !s.L.siege) { game.told[f.k] = 1; hint(FOES[f.k].name + ': ' + FOES[f.k].tip, 8); } if (f.rise) { dust(x, y, 16, '#9a5a4a', 1.6); S('dig'); } if (f.k === 'boss') { banner('GENERALISSIMO GNARL', 'has come in person', '#ff9fa6', 2.6); S('rage'); shake = 12; } break;
      case 'windup': S('windup'); break;
      case 'slam': S('slam'); shake = 20; stop = .07; dust(x - 90, y, 22, null, 2.4); ring(x - 95, y - 8, 230, '#ffe0b0', .45, 18, .4); chips(x - 90, y, 8, 'chunk', y); break;
      case 'rage': S('rage'); shake = 16; ring(x, y - 10, 620, '#ff7a6a', .7, 20, .55); banner('GNARL IS FURIOUS', 'Birds nearby are stunned', '#ff9fa6', 2); break;
      case 'egg': S('egg'); shake = max(shake, 6); if (!game.told.egg) { game.told.egg = 1; hint('The egg saved this lane, but only once. The next carrot through here wins.', 9); } break;
      case 'warn': S('warn'); banner(e.final ? 'THE FINAL WAVE' : 'A BIG WAVE IS COMING', e.final ? 'Everything they have left' : 'Get ready', '#ffb0a0', 2.6); Sound.heat(2); break;
      case 'bigwave': shake = max(shake, 5); game.heatT = 26; break;
      case 'win': S('win'); game.phase = 'won'; game.pt = 0; Sound.heat(0); burst(960, 200, 90, i => ({ part:'feather', tint:pick(['#ff6b7f', '#ffd35c', '#5cc4ff', '#7fe3c8', '#e0699c']), x:rand(200, 1800), y:rand(-300, 60), vx:rand(-60, 60), vy:rand(60, 200), g:60, drag:.6, vr:rand(-5, 5), s:rand(.9, 1.5), life:rand(3, 5) })); finish(true); break;
      case 'lose': S('lose'); game.phase = 'lost'; game.pt = 0; Sound.heat(0); shake = 16; finish(false); break;
    } }
}
function finish(win) { const s = game.sim, i = game.L.id; if (game.L.siege) { game.record = s.waveNo > save.siege; save.siege = max(save.siege, s.waveNo - 1); save.siegeBest = max(save.siegeBest, s.score); } else if (win) { game.record = s.score > save.best[i]; game.first = !save.stars[i]; save.stars[i] = max(save.stars[i], s.stars); save.best[i] = max(save.best[i], s.score); } store(); }
const unlocked = i => i === 0 || save.stars[i - 1] > 0;

function tutorial(dt) {
  const g = game, s = g.sim; if (g.tut < 0) return; g.tutT += dt; g.tutAll = (g.tutAll || 0) + dt;
  if (g.tut < 4 && (g.tutAll > 75 || s.placed >= 4)) { g.tut = 4; s.hold = false; g.hint = null; return; } // never leave anyone stuck in the lesson
  if (g.tut === 0) { if (!g.hint) hint('Pick Pocket from the cards at the top.', 999); if (g.sel === 'pocket') { g.tut = 1; hint('Put Pocket in the back, next to the Coop. Pocket finds the glints that pay for everything.', 999); } }
  else if (g.tut === 1) { if (s.heroes.length) { g.tut = 2; g.tutT = 0; hint('Click the glint to pick it up.', 999); s.gem(2.6, 2.2, 25, s.heroes[0]); } else if (!g.sel) { g.tut = 0; g.hint = null; } }
  else if (g.tut === 2) { if (s.earned > 0 || g.tutT > 14) { g.tut = 3; g.tutT = 0; hint('Now Captain Quill, in the middle lane. The first carrot is coming that way.', 999); } }
  else if (g.tut === 3) { if (s.heroes.some(h => h.k === 'quill') || g.tutT > 40) { g.tut = 4; s.hold = false; s.t = max(s.t, 14); hint('Good. Build more Pockets early, then put a Quill in every lane.', 10); } }
  else if (g.tut === 6 && !g.told.whistle && s.t > 80) { g.told.whistle = 1; hint('The whistle next to the cards sends a bird home and returns some glints.', 8); }
}
function tryPlace(k, tl) { const e = game.sim.place(k, tl.r, tl.c); if (e) { S('deny'); say(NO[e] || '', mouse.x, mouse.y - 40, '#ffb0b0', 28); return false; } return true; }
function choose(k) { const s = game.sim; if (game.sel === k) { game.sel = null; return; } if (k !== 'whistle') { if (s.cd[k] > 0) { S('deny'); game.nope = { k, t:0 }; return; } if (s.glints < HEROES[k].cost) { S('deny'); game.nope = { k, t:0, poor:1 }; return; } } game.sel = k; S('pick'); }
const playing = () => screen === 'play' && game && game.phase === 'play' && !modal && !wipe;
function grab(x, y, all) { const s = game.sim; let b = null, bd = 62; for (const g of s.gems) { const [gx, gy] = gemPos(g), d = Math.hypot(gx - x, gy - y); if (d < bd) { bd = d; b = g; } } if (b) s.collect(b); return !!b; }
function fieldDown() { // left press on the field
  const s = game.sim, tl = tileAt(mouse.x, mouse.y);
  if (game.sel) { if (!tl) { if (mouse.y > G.Y) { game.sel = null; } return; } if (game.sel === 'whistle') { if (s.remove(tl.r, tl.c)) game.sel = null; else S('deny'); } else if (tryPlace(game.sel, tl)) game.sel = null; return; }
  if (grab(mouse.x, mouse.y)) return; if (tl) { const h = s.grid[tl.r][tl.c]; if (h && !s.power(h) && h.charge < 1 && h.pow < 0) { h.poke = clock; S('hover'); } }
}

// ---------- drawing the field ----------
function status(sx, y, u, col, w) { box(sx - w / 2, y, w, 9, '#2b1a45', { r:5, lw:3, drop:0, hi:0 }); if (u > 0) { c.fillStyle = col; c.fill(rr(sx - w / 2 + 1.5, y + 1.5, max(4, (w - 3) * u), 6, 3)); } }
const shadow = (x, y, w, T, a) => { c.globalAlpha = a === undefined ? 1 : a; el(c, x, y, w, w * .26, T.shade); c.globalAlpha = 1; };
const HS = { pocket:.9, quill:.86, mortimer:.82, aria:.92, gulp:.8 };
function drawHero(h, T) {
  const s = game.sim, x = PX(h.x), y = PY(h.r) + (h.perch ? -26 : 0), d = HEROES[h.k]; let dy = 0, sq = 1;
  if (h.t < .14) { dy = -90 * (1 - h.t / .14); sq = 1.18; } else if (h.t < .5) { const u = (h.t - .14) / .36; sq = 1 - .3 * cos(u * PI * 3) * (1 - u) * (1 - u); }
  const ready = h.charge >= 1 && h.pow < 0 && game.phase === 'play', hov = game.hover && game.hover.r === h.r && game.hover.c === h.c && !game.sel;
  const diving = h.dive && h.dive.phase > 0; if (diving && h.dive.phase === 1) return; let land = 0; if (diving) { const u = clamp((h.pow - h.dive.at) / .5, 0, 1); land = -900 * (1 - u) * (1 - u); }
  shadow(x, y + 2, 50, T, land ? .4 : 1);
  if (ready) { const p = .5 + .5 * sin(clock * 5 + h.id); const g = c.createRadialGradient(x, y - 60, 10, x, y - 60, 105 + p * 12); g.addColorStop(0, 'rgba(255,232,130,.75)'); g.addColorStop(.55, 'rgba(255,190,80,.32)'); g.addColorStop(1, 'rgba(255,190,80,0)'); c.fillStyle = g; c.fillRect(x - 120, y - 180, 240, 240); c.lineWidth = 5; c.strokeStyle = '#ffe58f'; c.beginPath(); c.ellipse(x, y + 1, 54 + p * 5, 16 + p * 2, 0, 0, TAU); c.stroke(); }
  const fl = h.hurt < .12 ? .75 * (1 - h.hurt / .12) : 0; A.tint = fl ? '#ffffff' : h.stun > 0 ? '#4a3f8a' : '#fff'; A.tintA = fl || (h.stun > 0 ? .4 : 0);
  let lx, ly; if (h.k === 'quill') { const tg = s.target(h.r, h.x); lx = tg ? .6 : clamp((mouse.x - x) / 300, -.8, .8); ly = tg ? 0 : clamp((mouse.y - y + 80) / 300, -.7, .7); }
  const poke = h.poke && clock - h.poke < .3 ? sin((clock - h.poke) / .3 * PI) : 0;
  c.save(); c.translate(x, y + dy + land - poke * 14); c.scale(HS[h.k] * (2 - sq) * (hov && ready ? 1.05 : 1), HS[h.k] * sq * (hov && ready ? 1.05 : 1)); HERO[h.k](c, { t:h.t + h.id * .7, atk:h.atk, power:h.pow, hp:h.hp / h.max, hurt:h.hurt, id:h.id, ouch:h.hurt < .15 || h.stun > 0, cheer:game.phase === 'won', lx, ly }); c.restore(); A.tintA = 0;
  if (h.stun > 0) for (let i = 0; i < 3; i++) star(x + cos(clock * 5 + i * TAU / 3) * 34, y - 140 + sin(clock * 5 + i * TAU / 3) * 9, 9, true);
  if (h.pow < 0 && game.phase === 'play') { if (h.charge < 1) { c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = 'rgba(20,10,45,.35)'; c.beginPath(); c.ellipse(x, y + 1, 52, 14, 0, .18, PI - .18); c.stroke(); c.lineWidth = 4; c.strokeStyle = '#ffe58f'; if (h.charge > .02) { c.beginPath(); c.ellipse(x, y + 1, 52, 14, 0, PI - .18 - (PI - .36) * h.charge, PI - .18); c.stroke(); } }
    else { const by = y - (h.k === 'mortimer' ? 172 : 158) + sin(clock * 4 + h.id) * 5; c.save(); c.translate(x - 50, by + 26); c.scale(.82, .82); el(c, 0, 0, 23, 23, OUT); el(c, 0, 0, 19, 19, '#ffcf4a'); line(c, 'M4,-13 L-8,3 L0,3 L-4,13 L9,-4 L1,-4 Z', OUT, 3); c.fillStyle = '#fff'; c.fill(new Path2D('M4,-13 L-8,3 L0,3 L-4,13 L9,-4 L1,-4 Z')); c.restore(); } }
  if (h.hp < h.max && game.phase === 'play') status(x, y + 12, h.hp / h.max, h.hp < h.max * .34 ? '#ff5a72' : '#7ee08a', 84);
}
const FS = { grunt:.95, can:.95, dash:.98, cork:.95, drum:.98, boss:1.06 };
function mood(f) { if (game.phase === 'lost') return 'laugh'; if (f.sleep > 0) return 'sleep'; if (f.fear > 0 || (f.stun > 0 && f.k !== 'boss')) return 'fear'; if (f.hurt < .13) return 'hurt'; if (f.eat && f.k !== 'boss') return 'chew'; return 'angry'; }
function drawFoe(f, T) {
  const x = PX(f.x), y = PY(f.r) + 2, m = mood(f), won = game.phase === 'lost', mov = !won && !f.eat && f.sleep <= 0 && f.stun <= 0 && f.slam < 0 && game.phase === 'play'; let dy = won ? -abs(sin(clock * 7 + f.id)) * 26 : 0;
  if (f.under > 0) { c.save(); c.translate(x, y); cel(c, 'M-44,6 C-34,-20 -14,-28 4,-27 C24,-26 38,-14 46,6 C20,16 -20,16 -44,6 Z', { f:['#a8685a', '#6b3b4c'], y0:-26, y1:12, s:'#46243f', l:'#dc9c80', k:5 }); FOE.cork(c, { t:clock, under:true, hp:1, walk:0 }); c.restore(); if (Math.random() < .35) chips(x + 10, y - 10, 1, 'chunk', y, .6); return; }
  shadow(x, y, f.k === 'boss' ? 92 : 40, T, 1);
  const fl = f.hurt < .11 ? .85 * (1 - f.hurt / .11) : 0; A.tint = fl ? '#ffffff' : f.sleep > 0 ? '#5a4ad0' : '#c05aff'; A.tintA = fl || (f.sleep > 0 ? .38 : f.slow > 0 ? .2 : 0);
  const k = FS[f.k], rec = f.hurt < .16 && f.k !== 'boss' ? sin(f.hurt / .16 * PI) : 0;
  c.save(); if (f.rise > 0) { c.beginPath(); c.rect(x - 90, y - 300, 180, 300); c.clip(); dy += f.rise * 150; } c.translate(x + rec * 7, y + dy); if (f.sleep > 0) c.rotate(sin(clock * 1.6 + f.id) * .04 + .05); else c.rotate(rec * .08); c.scale(k * (1 + rec * .05), k * (1 - rec * .06));
  FOE[f.k](c, { t:clock + f.id, walk:f.walk, moving:mov, hp:f.hp / f.max, armor:f.amax ? f.armor / f.amax : 0, mood:m, id:f.id, slam:f.slam, rage:f.k === 'boss' && f.stun > 0, cheer:won }); c.restore(); A.tintA = 0;
  const top = y - (f.k === 'boss' ? 270 : f.k === 'cork' || f.k === 'drum' ? 176 : 150);
  if (f.sleep > 0) for (let i = 0; i < 3; i++) { const u = (clock * .5 + i / 3 + f.id * .1) % 1; c.globalAlpha = 1 - u; txt('z', x + 14 + u * 26, top + 40 - u * 46, 20 + u * 16, { c:'#fff', s:OUT, sw:6 }); c.globalAlpha = 1; }
  else if (f.slow > 0 && !won) { note(x - 22 + sin(clock * 3 + f.id) * 6, top + 26 + cos(clock * 4) * 4, .62, '#ffc3d8'); note(x + 26 + cos(clock * 3 + f.id) * 6, top + 34, .52, '#a6f0da'); }
  if (f.haste > 0 && mov) { c.strokeStyle = 'rgba(255,225,130,.85)'; c.lineWidth = 4; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { const u = (clock * 3 + i / 3) % 1; c.globalAlpha = 1 - u; c.beginPath(); c.moveTo(x + 34 + u * 30, y - 30 - i * 28); c.lineTo(x + 58 + u * 34, y - 30 - i * 28); c.stroke(); } c.globalAlpha = 1; }
  if (f.fear > 0 && f.sleep <= 0) txt('!', x, top + 14 - abs(sin(clock * 14)) * 8, 42, { c:'#ffe58f', s:OUT, sw:9 });
  if (f.k === 'boss') { if (f.slam >= 0 && f.slam < 1.25 && f.eat) { const u = f.slam / 1.25, tx = PX(f.eat.x), ty = PY(f.eat.r); c.lineWidth = 7; c.strokeStyle = `rgba(255,60,80,${.4 + .6 * abs(sin(clock * 16))})`; c.beginPath(); c.ellipse(tx, ty - 4, 72 * (1.6 - .6 * u), 24 * (1.6 - .6 * u), 0, 0, TAU); c.stroke(); } }
}
function drawCorpse(k, dt) {
  const f = k.f, x = PX(k.x), y = PY(f.r) + 2, s = FS[f.k], t = k.t += dt, P = { t:clock, walk:f.walk, moving:false, hp:.01, armor:0, mood:'hurt', id:f.id, slam:-1 }; c.save();
  if (k.kind === 'egg') { c.globalAlpha = clamp((1.3 - t) * 3, 0, 1); c.translate(x, y); c.scale(s * 1.5, s * .14); FOE[f.k](c, P); c.restore(); if (!k.b) { k.b = 1; chips(x, y - 20, 8, 'slice', y, 1.2); } return t < 1.3; }
  if (k.kind === 'dive') { // cut in half
    const cut = f.k === 'boss' ? -120 : -72; for (const up of [0, 1]) { c.save(); c.globalAlpha = clamp((1 - t) * 3, 0, 1); c.translate(x + (up ? ease.out(min(1, t * 1.6)) * 62 : -t * 6), y + (up ? t * t * 210 : 0)); c.rotate(up ? t * 1.5 : 0); c.beginPath(); if (up) { c.moveTo(-150, cut - 14); c.lineTo(150, cut + 14); c.lineTo(150, -420); c.lineTo(-150, -420); } else { c.moveTo(-150, cut - 14); c.lineTo(150, cut + 14); c.lineTo(150, 40); c.lineTo(-150, 40); } c.closePath(); c.clip(); c.scale(s, s); FOE[f.k](c, { ...P, mood:'fear' }); c.restore(); } c.restore(); if (!k.b) { k.b = 1; chips(x, y - 72, 9, 'slice', y, 1.3); } return t < 1; }
  if (k.kind === 'bomb') { if (!k.b) { k.b = 1; chips(x, y - 60, 14, 'slice', y, 1.7); chips(x, y - 60, 8, 'chunk', y, 1.5); burst(x, y - 90, 3, () => ({ part:'c.leaf2', x, y:y - 90, vx:rand(-200, 200), vy:rand(-420, -200), vr:rand(-9, 9), life:1.1, floor:y })); } c.globalAlpha = clamp((.32 - t) * 5, 0, 1); A.tint = '#2a1430'; A.tintA = .75; c.translate(x + t * 80, y - t * 260); c.rotate(t * 3); c.scale(s, s); FOE[f.k](c, { ...P, mood:'fear' }); c.restore(); A.tintA = 0; return t < .32; }
  // topples over, then falls into slices
  const u = min(1, t / .42), a = ease.in(u) * 1.45 + k.tilt * u; if (t > .46 && !k.b) { k.b = 1; const w = f.k === 'boss' ? 26 : 9; for (let i = 0; i < w; i++) fx({ part:'slice', x:x + 14 + i * (f.k === 'boss' ? 8 : 11), y:y - 24, vx:rand(-50, 130), vy:rand(-300, -110), vr:rand(-12, 12), s:rand(.75, 1.15) * (f.k === 'boss' ? 1.6 : 1), life:rand(.8, 1.3), floor:y + rand(-8, 10) }); dust(x + 50, y - 8, 7); S('squash'); }
  if (t < .46) { if (t < .08) { A.tint = '#fff'; A.tintA = .8; } c.translate(x + u * 10, y); c.rotate(a); c.scale(s, s); FOE[f.k](c, P); A.tintA = 0; } c.restore(); return t < .5;
}
function drawShot(s, T) {
  if (s.k === 'dart') { const x = PX(s.x), y = PY(s.r) - 82; c.globalAlpha = .4; el(c, x, y + 84, 20, 5, T.shade); c.globalAlpha = 1; const g = c.createLinearGradient(x - (s.heavy ? 130 : 86), 0, x, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, s.heavy ? 'rgba(255,190,110,.95)' : 'rgba(190,235,255,.85)'); c.fillStyle = g; c.beginPath(); c.moveTo(x - (s.heavy ? 130 : 86), y); c.lineTo(x, y - (s.heavy ? 9 : 5)); c.lineTo(x, y + (s.heavy ? 9 : 5)); c.fill(); put(c, s.heavy ? 'q.quillH' : 'q.quill', x, y, sin(s.t * 40) * .05); }
  else if (s.k === 'song') { const x = PX(s.x), y = PY(s.r) - 66, u = clamp((s.x1 - s.x) / 1.2, 0, 1) * min(1, s.t * 6); c.lineCap = 'round'; for (let i = 0; i < 4; i++) { const w = 1 - i * .2; c.globalAlpha = u * w; c.lineWidth = 9 * w; c.strokeStyle = ['#fff', '#ffc3d8', '#f07fae', '#a6f0da'][i]; c.beginPath(); c.ellipse(x - 40 - i * 21, y, 32, 58 * w + sin(s.t * 14 + i) * 5, 0, -1.15, 1.15); c.stroke(); } note(x - 22, y - 34 + sin(s.t * 9) * 10, .9, '#ffe58a'); note(x - 66, y + 28 + cos(s.t * 9) * 10, .75, '#a6f0da'); c.globalAlpha = 1; }
  else { const u = clamp(s.t / s.T, 0, 1), x = lerp(PX(s.x0), PX(s.tx), u), y0 = PY(s.r0) - 120, y1 = PY(s.r) - 24, y = lerp(y0, y1, u) - sin(u * PI) * (s.power ? 330 : 230), tx = PX(s.tx), ty = PY(s.r) - 4; c.globalAlpha = .35 + .5 * u; c.lineWidth = 5; c.strokeStyle = '#ffe58f'; c.setLineDash([13, 11]); c.lineDashOffset = -clock * 60; c.beginPath(); c.ellipse(tx, ty, lerp(110, 62, u), lerp(34, 20, u), 0, 0, TAU); c.stroke(); c.setLineDash([]); c.globalAlpha = 1; el(c, x, lerp(PY(s.r0), PY(s.r), u), 14 + 12 * u, 5 + 3 * u, T.shade); put(c, 'bomb', x, y, u * 9, .98); if (Math.random() < .7) fx({ kind:'puff', x, y:y - 14, g:-30, s:rand(5, 10), life:.35, col:pick(['#ffd35c', '#ff9a4a', 'rgba(255,255,255,.7)']) }); }
}
function drawDive(h) { const v = h.dive; if (!v || v.phase !== 1) return; const x = PX(v.x), y = PY(h.r) - 62, x0 = PX(h.x); const g = c.createLinearGradient(max(x0, x - 900), 0, x, 0); g.addColorStop(0, 'rgba(92,196,255,0)'); g.addColorStop(.7, 'rgba(92,196,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,.95)'); c.fillStyle = g; c.beginPath(); c.moveTo(max(x0, x - 900), y); c.quadraticCurveTo(x - 200, y - 62, x + 30, y - 6); c.quadraticCurveTo(x - 200, y + 62, max(x0, x - 900), y); c.fill();
  for (let i = 0; i < 3; i++) { c.lineWidth = 6 - i; c.strokeStyle = ['#ff5a72', '#fff', '#a5e6ff'][i]; c.beginPath(); for (let q = 0; q < 14; q++) { const px = x - q * 36; if (px < x0) break; c[q ? 'lineTo' : 'moveTo'](px, y + sin(q * .8 - clock * 30 + i * 2) * (6 + q * 1.8)); } c.stroke(); }
  c.save(); c.translate(x, y + 58); c.scale(1.22, 1.06); HERO.quill(c, { t:clock * 3, dive:true, atk:-1, power:-1, hp:1, hurt:9, id:h.id, lx:.8 }); c.restore(); if (Math.random() < .8) feathers(x - 60, y + 30, 1, 'quill'); dust(x - 20, y + 60, 2); }

function drawField(dt, sdt) {
  const g = game, s = g.sim, T = TH[g.id]; c.save(); const sk = shake * (Q.get('noshake') ? 0 : 1); c.translate(-g.cam + (sk ? rand(-1, 1) * sk : 0), sk ? rand(-1, 1) * sk * .7 : 0); shake = max(0, shake - dt * (18 + shake * 5)); if (shake < .3) shake = 0;
  c.drawImage(bg(g.id, g.L.id), 0, 0, G.WIDE, H);
  if (sk) { c.fillStyle = T.sky[0]; }
  for (let r = 0; r < ROWS; r++) for (let k = 0; k < COLS; k++) if (s.tile[r][k]) Scene.tile(c, s.tile[r][k], r, k, clock, T, !!s.grid[r][k]);
  if (g.rum) { g.rum = g.rum.filter(q => (q.t += sdt) < 5.8); for (const q of g.rum) { const x = PX(q.c + .5), y = PY(q.r); if (Math.random() < .3) chips(x + rand(-30, 30), y - 20, 1, 'chunk', y, .7); if (!s.grid[q.r][q.c]) txt('!', x, y - 80 - abs(sin(clock * 8)) * 12, 60, { c:'#ff7a6a', s:OUT, sw:12 }); } }
  // placement preview
  g.hover = playing() ? tileAt(mouse.x, mouse.y) : null; const hv = g.hover;
  if (g.sel && hv) { const x = G.X + hv.c * G.W, y = G.Y + hv.r * G.H, w = g.sel === 'whistle', bad = w ? !s.grid[hv.r][hv.c] : s.canPlace(g.sel, hv.r, hv.c); c.globalAlpha = .18; c.fillStyle = '#fff'; c.fillRect(G.X, y + 4, G.W * 9, G.H - 8); c.fillRect(x + 4, G.Y, G.W - 8, G.H * 5); c.globalAlpha = 1; c.fillStyle = bad ? 'rgba(255,70,90,.35)' : 'rgba(255,240,150,.42)'; const p = rr(x + 4, y + 4, G.W - 8, G.H - 8, 20); c.fill(p); c.lineWidth = 6; c.strokeStyle = bad ? '#ff5a72' : '#fff3b0'; c.stroke(p);
    if (!w && g.sel === 'aria' && !bad) { c.fillStyle = 'rgba(255,170,205,.22)'; c.fill(rr(PX(hv.c + .5), y + 12, min(5.2, 8.5 - hv.c) * G.W, G.H - 24, 24)); } if (!w && g.sel === 'gulp' && !bad) { c.fillStyle = 'rgba(255,205,110,.16)'; c.fillRect(PX(hv.c + 1), max(G.Y, y - G.H), (8 - hv.c) * G.W, G.H * (hv.r && hv.r < 4 ? 3 : 2)); }
    if (!w && !s.grid[hv.r][hv.c]) { c.globalAlpha = bad ? .3 : .62; hero(g.sel, PX(hv.c + .5), PY(hv.r) + (s.tile[hv.r][hv.c] === 'stump' ? -26 : 0), HS[g.sel]); c.globalAlpha = 1; } }
  if (g.tut === 1) { for (let r = 0; r < 5; r++) { c.globalAlpha = .35 + .3 * sin(clock * 5 + r); c.lineWidth = 7; c.strokeStyle = '#fff3b0'; c.stroke(rr(G.X + 6, G.Y + r * G.H + 6, G.W - 12, G.H - 12, 20)); } c.globalAlpha = 1; } if (g.tut === 3) { c.globalAlpha = .4 + .35 * sin(clock * 5); c.lineWidth = 7; c.strokeStyle = '#fff3b0'; c.stroke(rr(G.X + G.W + 6, G.Y + 2 * G.H + 6, G.W * 3 - 12, G.H - 12, 20)); c.globalAlpha = 1; }
  if (g.phase === 'intro') for (const f of g.camp) { shadow(f.x, f.y, f.k === 'boss' ? 92 : 40, T); foe(f.k, f.x, f.y, FS[f.k], { t:clock + f.id * 1.3, mood:(clock + f.id * .9) % 3 < 1.5 ? 'laugh' : 'angry', cheer:(clock + f.id * .9) % 3 < 1.5 }); }
  // lanes, back to front
  for (let r = 0; r < ROWS; r++) { const e = s.eggs[r], ey = PY(r);
    put(c, 'nest', G.X - 62, ey - 6); if (e.state === 'ready') { const near = s.foes.some(f => f.r === r && f.x < 2.2); put(c, 'egg', G.X - 62 + (near ? sin(clock * 40) * 2.5 : 0), ey - 42, sin(clock * 1.7 + r) * .05, .8); put(c, 'nest', G.X - 62, ey - 2, 0, 1, .55); }
    for (const f of s.foes) if (f.r === r && f.under > 0) drawFoe(f, T);
    for (const h of s.heroes) if (h.r === r) drawHero(h, T);
    if (corpses.length) corpses = corpses.filter(k => k.f.r !== r || drawCorpse(k, sdt));
    const fs = s.foes.filter(f => f.r === r && f.under <= 0).sort((a, b) => b.x - a.x); for (const f of fs) drawFoe(f, T);
    if (e.state === 'rolling') { const x = PX(e.x); shadow(x, ey, 52, T); put(c, 'egg', x, ey - 48, e.x * 3.1, 1.12); if (Math.random() < .8) dust(x - 40, ey, 1); }
    for (const q of s.shots) if (q.r === r && q.k !== 'bomb') drawShot(q, T);
    for (const h of s.heroes) if (h.r === r) drawDive(h); }
  for (const q of s.shots) if (q.k === 'bomb') drawShot(q, T);
  drawFx(dt);
  for (const q of s.gems) { const [x, y] = gemPos(q), left = q.fall + 9 - q.t, a = left < 2.5 ? .45 + .55 * abs(sin(clock * 9)) : 1; c.globalAlpha = a; const gl = c.createRadialGradient(x, y, 0, x, y, 74); gl.addColorStop(0, 'rgba(255,190,250,.75)'); gl.addColorStop(1, 'rgba(255,150,250,0)'); c.fillStyle = gl; c.fillRect(x - 74, y - 74, 148, 148); c.save(); c.translate(x, y); c.rotate(clock * .5); c.globalAlpha = a * .5; for (let i = 0; i < 6; i++) { c.rotate(TAU / 6); c.fillStyle = '#ffe3fc'; c.beginPath(); c.moveTo(-4, 0); c.lineTo(0, -58 - sin(clock * 4 + i) * 6); c.lineTo(4, 0); c.fill(); } c.restore(); c.globalAlpha = a; const hvg = Math.hypot(mouse.x - x, mouse.y - y) < 62; gem(x, y, (hvg ? 1.12 : 1) * .98, sin(clock * 2 + q.id) * .16); c.globalAlpha = 1; }
  c.restore(); Scene.air(c, g.id, clock, W, H);
}
// ---------- HUD ----------
function drawHud(dt) {
  const g = game, s = g.sim, off = g.phase === 'intro' ? -190 * (1 - ease.out(clamp((g.pt - 3.5) / .5, 0, 1))) : 0; c.save(); c.translate(0, off);
  const n = g.L.heroes.length, cw = 122, x0 = 214, wbar = 214 + n * (cw + 10) + 112; box(14, 10, wbar, 172, ['#5a4a9e', '#33256e'], { r:28, lw:6, hi:.18, hh:8 });
  g.shown = abs(g.shown - s.glints) < 1 ? s.glints : lerp(g.shown, s.glints, min(1, dt * 12)); g.glow = max(0, g.glow - dt * 4); const poor = g.nope && g.nope.poor;
  box(30, 26, 168, 140, ['#241650', '#3a2872'], { r:20, drop:0, lw:4, hi:0 }); c.save(); c.translate(114, 78); c.scale(1 + g.glow * .25, 1 + g.glow * .25); gem(0, 0, 1.25, sin(clock * 1.6) * .1); c.restore(); txt(Math.round(g.shown), 114, 152, 44, { c:poor ? '#ff8a96' : '#fff', s:OUT, sw:8 });
  if (g.nope && (g.nope.t += dt) > .5) g.nope = null;
  g.L.heroes.forEach((k, i) => { const d = HEROES[k], cd = s.cd[k], can = s.glints >= d.cost, x = x0 + i * (cw + 10), sel = g.sel === k, sh = g.nope && g.nope.k === k ? sin(g.nope.t * 50) * 7 * (1 - g.nope.t * 2) : 0; const z = zone('card' + i, x, 24, cw, 146, null, { card:k }), y = 24 + (sel ? 9 : z.hot ? -3 : 0); c.save(); c.translate(sh, 0);
    box(x, y, cw, 146, HC[k], { r:16, lw:sel ? 7 : 4.5, o:sel ? '#fff3b0' : OUT, drop:5, hi:.35 }); c.save(); c.clip(rr(x + 3, y + 3, cw - 6, 106, 13)); c.globalAlpha = .3; el(c, x + cw / 2, y + 100, 56, 40, '#fff'); c.globalAlpha = 1; const sc = { pocket:.72, quill:.74, mortimer:.66, aria:.76, gulp:.62 }[k]; hero(k, x + cw / 2 - (k === 'gulp' ? 14 : k === 'quill' ? 4 : 0), y + 122, sc, { t:z.hot || sel ? clock * 1.5 : clock, id:i }); c.restore();
    box(x + 6, y + 106, cw - 12, 34, can ? '#fff3dc' : '#e9b9c0', { r:10, lw:3.5, drop:0, hi:0 }); gem(x + 28, y + 123, .46); txt(d.cost, x + 72, y + 133, 29, { c:can ? INK : '#b01d43' });
    if (!can || cd > 0) { c.fillStyle = 'rgba(28,14,60,.5)'; c.fill(rr(x + 2, y + 2, cw - 4, 103, [14, 14, 0, 0])); } if (cd > 0) { const u = cd / d.cd; c.save(); c.clip(rr(x + 2, y + 2, cw - 4, 103, [14, 14, 0, 0])); c.fillStyle = 'rgba(28,14,60,.55)'; c.fillRect(x, y, cw, 105 * u); c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(x, y + 105 * u - 2, cw, 3); c.restore(); txt(Math.ceil(cd), x + cw / 2, y + 78, 46, { c:'#fff', s:OUT, sw:9 }); }
    else if (g.was && g.was[k] > 0) { ring(x + cw / 2 + g.cam, 97, 100, '#fff', .4, 10); S('hover'); }
    el(c, x + 14, y + 13, 13, 13, OUT); txt(i + 1, x + 14, y + 20, 19, { c:'#fff' }); c.restore(); }); g.was = { ...s.cd };
  { const x = x0 + n * (cw + 10) + 4, sel = g.sel === 'whistle', z = zone('whistle', x, 40, 92, 112, () => choose('whistle')); box(x, 40 + (sel ? 6 : z.hot ? -3 : 0), 92, 112, ['#ffb0a0', '#d8607a'], { r:18, lw:sel ? 7 : 4.5, o:sel ? '#fff3b0' : OUT }); put(c, 'whistle', x + 46, 84 + (sel ? 6 : 0), sel ? sin(clock * 12) * .12 : -.1, 1.15); txt('Send home', x + 46, 138 + (sel ? 6 : 0), 17, { b:1, w:800, c:'#fff', s:'#7a2350', sw:4 }); }
  // right side
  button('pause', '', 1836, 22, 66, 66, () => { S('click'); modal = 'pause'; }, { f:BLUE, icon:(x, y) => { c.fillStyle = '#fff'; c.fillRect(x - 13, y - 14, 9, 28); c.fillRect(x + 4, y - 14, 9, 28); } });
  button('speed', '', 1756, 22, 66, 66, toggleSpeed, { f:g.speed > 1 ? ['#ffcf5a', '#ee8a3a'] : BLUE, icon:(x, y) => { c.fillStyle = '#fff'; for (const q of [-15, 1]) { c.beginPath(); c.moveTo(x + q, y - 13); c.lineTo(x + q + 16, y); c.lineTo(x + q, y + 13); c.fill(); } } });
  box(1520, 22, 220, 66, ['#241650', '#3a2872'], { r:18, lw:5, hi:0 }); txt('Score', 1536, 63, 22, { a:'left', b:1, w:800, c:'#c9bdf5' }); txt(s.score.toLocaleString('en'), 1726, 67, 34, { a:'right', c:'#fff' });
  c.restore();
  // progress
  c.save(); c.translate(0, -off * .5); const bx = 1330, by = 1030, bw = 530;
  if (g.L.siege) { box(bx + 230, by - 14, 300, 50, ['#241650', '#3a2872'], { r:18, lw:5, hi:0 }); txt('Wave ' + s.waveNo + (save.siege ? '   Best ' + save.siege : ''), bx + 380, by + 20, 27, { c:'#fff' }); }
  else { box(bx, by, bw, 26, '#241650', { r:13, lw:5, hi:0 }); const u = s.progress(); if (u > .01) { c.save(); c.clip(rr(bx + 3, by + 3, bw - 6, 20, 10)); c.fillStyle = Scene.vg(c, by, by + 26, ['#ffb04a', '#dd4a1c']); c.fillRect(bx + bw * (1 - u), by, bw * u, 26); c.fillStyle = 'rgba(255,255,255,.35)'; c.fillRect(bx + bw * (1 - u), by + 4, bw * u, 5); c.restore(); }
    for (const w of s.waves) if (w.big) { const x = bx + bw * (1 - w.t / s.end), past = s.t >= w.t; const fy = past ? -10 : 0; line(c, `M${x},${by + 22} L${x},${by - 26 + fy}`, OUT, 8); line(c, `M${x},${by + 22} L${x},${by - 26 + fy}`, '#d79a6c', 4); cel(c, `M${x},${by - 28 + fy} l${w.final ? 34 : 26},${w.final ? 11 : 8} l${w.final ? -34 : -26},${w.final ? 13 : 10} Z`, { f:past ? '#ff5a72' : w.final ? '#b04aa0' : '#8a7fc0', w:3.6, k:2 }); }
    c.save(); c.translate(bx + bw * (1 - u), by + 8); c.rotate(sin(clock * 6) * .1); c.scale(.36, .36); put(c, 'c.leaf0', 0, -44); put(c, 'c.body0', 0, 10); Art.face(c, -4, -14, .95, 'angry', clock, 3); c.restore(); }
  c.restore();
  // hint line
  if (g.hint) { const h = g.hint; h.t += dt; const a = min(1, h.t * 5, (h.life - h.t) * 4); if (h.t > h.life) g.hint = null; else { c.font = '800 27px Baloo'; let fs = 27, tw = c.measureText(h.s).width; if (tw > 850) { fs = 27 * 850 / tw; tw = 850; } const w = tw + 118, y = 1012 + (1 - ease.out(clamp(a, 0, 1))) * 90; box(330, y, w, 56, CREAM, { r:20, lw:5 }); c.save(); c.beginPath(); c.rect(322, y - 40, 80, 93); c.clip(); hero('quill', 368, y + 86, .68, { atk:-1, id:2 }); c.restore(); txt(h.s, 418, y + 38, fs, { b:1, w:800, a:'left' }); } }
  // teaching arrows
  const arrow = (x, y, a) => { c.save(); c.translate(x, y); c.rotate(a); c.translate(0, abs(sin(clock * 5)) * 16); cel(c, 'M0,0 L30,36 L12,36 L12,78 L-12,78 L-12,36 L-30,36 Z', { f:['#fff3b0', '#ffb545'], y0:0, y1:78, s:'#e0733a', w:6, k:5 }); c.restore(); };
  if (g.phase === 'play' && !modal) { if (g.tut === 0) arrow(x0 + 61, 186, 0); if (g.tut === 1 && !g.drag) arrow(G.X + 90, G.Y + 3 * G.H - 10, 0); if (g.tut === 2 && s.gems[0]) { const [x, y] = gemPos(s.gems[s.gems.length - 1]); arrow(x, y + 46, 0); } if (g.tut === 3 && !g.sel) arrow(x0 + 193, 186, 0); }
  if (g.banner) { const b = g.banner; b.t += dt; if (b.t > b.life) g.banner = null; else { const i = ease.back(clamp(b.t / .3, 0, 1)), o = clamp((b.life - b.t) / .25, 0, 1); c.save(); c.globalAlpha = o; c.fillStyle = g.phase === 'play' ? 'rgba(30,10,60,.3)' : 'rgba(30,10,60,.62)'; const hh = (g.phase === 'play' ? 140 : 176) * i; c.beginPath(); c.moveTo(0, 560 - hh / 2); c.lineTo(W, 530 - hh / 2); c.lineTo(W, 560 + hh / 2); c.lineTo(0, 590 + hh / 2); c.fill(); const small = g.phase === 'play' && b.s !== 'DEFEND THE COOP!' ? .74 : 1; c.translate(960, 584); c.rotate(-.013); c.scale(i * small, i * small); txt(b.s, 0, b.sub ? -2 : 18, 98, { c:b.col || '#fff', s:OUT, sw:20, drop:7, max:1700 }); if (b.sub) txt(b.sub, 0, 56, 38, { b:1, w:800, c:'#fff', s:OUT, sw:9 }); c.restore(); } }
  if (g.sel && g.sel !== 'whistle' && !g.hover) hero(g.sel, mouse.x, mouse.y + 60, .8); if (g.sel === 'whistle') put(c, 'whistle', mouse.x + 20, mouse.y - 14, sin(clock * 10) * .12, 1.1);
  g.flown = g.flown.filter(f => (f.t += dt * 2.1) < 1); for (const f of g.flown) { const u = ease.in(f.t) * .6 + f.t * .4; gem(lerp(f.x, 114, u), lerp(f.y, 78, u) - sin(u * PI) * 60, 1 - u * .2, f.t * 5); if (f.t > .93) g.glow = 1; }
  if (g.hover && !g.sel && !modal && g.phase === 'play') { const h = s.grid[g.hover.r][g.hover.c]; if (g.hovT !== g.hover.r * 9 + g.hover.c) { g.hovT = g.hover.r * 9 + g.hover.c; g.hovAt = clock; } if (h && h.pow < 0 && (h.charge >= 1 || clock - g.hovAt > .4) && !s.gems.some(q => { const [x, y] = gemPos(q); return Math.hypot(x - mouse.x, y - mouse.y) < 62; })) { const d = HEROES[h.k], l = h.charge >= 1 ? 'Click: ' + d.power : d.power + ' ' + Math.floor(h.charge * 100) + '%'; c.font = '800 24px Baloo'; const w = c.measureText(l).width + 34, x = clamp(PX(h.x), 200, 1700), y = max(200, PY(h.r) - 214); box(x - w / 2, y, w, 40, h.charge >= 1 ? '#ffe58f' : CREAM, { r:14, lw:4 }); txt(l, x, y + 29, 24, { b:1, w:800 }); } }
}
function toggleSpeed() { game.speed = game.speed > 1 ? 1 : 2; S('click'); }

function play(dt) {
  const g = game, s = g.sim; g.pt += modal ? 0 : dt; let sdt = 0;
  if (!modal) {
    if (g.phase === 'intro') { const p = g.pt; g.cam = 420 * (ease.io(clamp((p - .5) / .9, 0, 1)) - ease.io(clamp((p - 2.7) / .9, 0, 1))); if (p > .1 && !g.b1) { g.b1 = 1; banner(g.L.name.toUpperCase(), g.L.blurb, '#fff3b0', 2.6); } if (p > 3.7) { g.phase = 'play'; g.cam = 0; banner('DEFEND THE COOP!', '', '#ffe58f', 1.5); S('warn'); } }
    else { if (stop > 0) stop -= dt * (g.speed > 1 ? 2 : 1); else { let left = min(dt, .05) * g.speed; const acc = g.speed > 3 ? 1 / 30 : 1 / 50; sdt = left; while (left > 1e-5) { const d = min(left, acc); if (g.bot && g.phase === 'play') g.bot(s); s.step(d); left -= d; } } events(); if (g.phase === 'play') { tutorial(dt); while (g.hintsAt.length && s.t > g.hintsAt[0][0]) hint(g.hintsAt.shift()[1], 8); } g.comboT -= dt;
      if (g.heatT) { g.heatT -= sdt; if (g.heatT <= 0) { g.heatT = 0; Sound.heat(1); } } else if (s.wi > 0 && !g.warm) { g.warm = 1; Sound.heat(1); } }
    if (g.phase === 'won' && g.pt > 2.4 || g.phase === 'lost' && g.pt > 2.8) { if (modal !== 'end') { modal = 'end'; g.end = 0; g.sel = null; } }
  }
  if (g.phase !== 'play') g.sel = null;
  if (mouse.down && playing() && !g.sel && !pressed) grab(mouse.x, mouse.y);
  enabled = !modal && !wipe; drawField(dt, sdt); drawHud(dt);
  if (g.phase === 'lost') { c.fillStyle = `rgba(60,0,40,${min(.35, g.pt * .2)})`; c.fillRect(0, 0, W, H); }
  enabled = !wipe; if (modal === 'pause') pauseBox(); else if (modal === 'end') endBox(dt);
}
// ---------- panels ----------
function dim(a) { c.fillStyle = `rgba(28,10,58,${a || .62})`; c.fillRect(0, 0, W, H); }
function slider(id, label, x, y, key) { txt(label, x, y + 9, 30, { a:'left' }); const bx = x + 170, bw = 330; const z = zone(id, bx - 20, y - 26, bw + 40, 52, null, { slide:v => { save[key] = Sound.vol[key] = clamp((v - bx) / bw, 0, 1); Sound.setVol(); store(); } }); box(bx, y - 9, bw, 18, '#3a2872', { r:9, lw:4, drop:0, hi:0 }); c.fillStyle = '#ff6b7f'; c.fill(rr(bx + 2, y - 7, max(10, (bw - 4) * save[key]), 14, 7)); gem(bx + bw * save[key], y, z.hot ? .92 : .8); }
function pauseBox() { dim(); const x = 620, y = 210; box(x, y, 680, 640, CREAM, { r:36, lw:7 }); txt('Paused', 960, y + 92, 72); slider('sm', 'Music', x + 90, y + 170, 'music'); slider('ss', 'Sounds', x + 90, y + 236, 'sfx'); button('res', 'Resume', x + 90, y + 296, 500, 84, () => { S('click'); modal = null; }); button('re', 'Restart', x + 90, y + 400, 240, 72, restart, { f:BLUE }); button('fs', 'Full screen', x + 350, y + 400, 240, 72, full, { f:BLUE, size:29 }); button('lv', 'Leave to level select', x + 90, y + 494, 500, 72, () => { S('click'); go(() => show('levels')); }, { f:['#8d86a5', '#5f5880'] }); txt('1-5 pick a bird   R whistle   F speed   Esc pause', 960, y + 612, 23, { b:1, w:800, c:'#7a6a8f' }); }
const full = () => { S('click'); if (document.fullscreenElement) document.exitFullscreen(); else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => 0); };
const restart = () => { S('click'); const L = game.L; go(() => start(L)); };
function endBox(dt) {
  const g = game, s = g.sim, win = g.phase === 'won', e = g.end += dt, k = ease.back(clamp(e / .35, 0, 1)); dim(.55 * min(1, e * 3)); c.save(); c.translate(960, 540); c.scale(k, k); c.translate(-960, -540);
  const x = 510, y = 130, w = 900, h = 800; box(x, y, w, h, CREAM, { r:40, lw:8 });
  if (win) { const ns = s.stars; txt('The Coop holds!', 960, y + 100, 76); for (let i = 0; i < 3; i++) { const t0 = .5 + i * .38, u = clamp((e - t0) / .28, 0, 1), on = i < ns && u > 0; star(960 + (i - 1) * 160, y + 205 - (i === 1 ? 18 : 0), 62, false, (i - 1) * .12); if (on) star(960 + (i - 1) * 160, y + 205 - (i === 1 ? 18 : 0), 62 * (1 + 1.4 * (1 - ease.out(u))), true, (i - 1) * .12); if (on && !g['st' + i]) { g['st' + i] = 1; S('star', i); shake = 6; } }
    [['Carrots chopped', s.kills, s.killScore], ['Eggs left', s.eggsLeft + ' of 5', s.bonusEggs], ['Birds lost', s.lost, s.bonusBirds], ['Glints banked', s.glints, s.bonusGlints]].forEach((r, i) => { const yy = y + 336 + i * 44; c.globalAlpha = clamp((e - .7 - i * .12) * 5, 0, 1); txt(r[0], x + 130, yy, 29, { a:'left', b:1, w:800, c:'#5d4a7a' }); txt(r[1], 990, yy, 29, { b:1, w:800, c:'#5d4a7a' }); txt('+' + r[2].toLocaleString('en'), x + w - 130, yy, 30, { a:'right' }); }); c.globalAlpha = 1; line(c, `M${x + 120},${y + 490} H${x + w - 120}`, '#d9c3b4', 4); txt('Score', x + 130, y + 540, 42, { a:'left' }); txt(Math.round(s.score * clamp((e - .9) / .8, 0, 1)).toLocaleString('en'), x + w - 130, y + 540, 48, { a:'right', c:'#d61f56' }); if (g.record && e > 1.8) txt('New best', 1000, y + 538, 30, { c:'#4f9f6b' });
    const news = g.first ? [['mortimer', 'aria'], ['gulp'], []][g.L.id] : null;
    if (news && e > 1.4) { txt(news.length ? 'Joining the flock: ' + news.map(q => HEROES[q].name).join(' and ') : 'New mode: The Long Siege', 960, y + 594, 30, { c:'#5a4ac0' }); news.forEach((q, i) => hero(q, x + 86 + i * (w - 172), y + 250, .95, { cheer:1 })); } else if (ns < 3) txt(`Three stars: keep all 5 eggs and lose at most ${g.L.stars.lost} birds`, 960, y + 592, 26, { b:1, w:800, c:'#7a6a8f' });
    const nx = g.L.id + 1; if (nx <= 3) button('nx', nx < 3 ? 'Next level' : 'The Long Siege', x + 250, y + 624, 400, 76, () => { S('click'); go(() => start(nx < 3 ? LEVELS[nx] : SIEGE)); }, { size:37 }); button('rt', 'Play again', x + 130, y + 716, 310, 60, restart, { f:BLUE, size:28 }); button('ls', 'Level select', x + 460, y + 716, 310, 60, () => { S('click'); go(() => show('levels')); }, { f:BLUE, size:28 }); }
  else { txt(g.L.siege ? 'The siege is over' : 'The carrots got in', 960, y + 104, 72); c.save(); c.beginPath(); c.roundRect(x + 60, y + 140, w - 120, 330, 26); c.fillStyle = '#6a2d5c'; c.fill(); c.clip(); c.save(); c.translate(960, y + 380); for (let i = 0; i < 16; i++) { c.rotate(TAU / 16); if (i % 2) { c.fillStyle = 'rgba(255,120,110,.28)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-110, -700); c.lineTo(110, -700); c.fill(); } } c.restore(); [['dash', 690], ['can', 800], ['drum', 1120], ['cork', 1230]].forEach(([q, fx2], i) => foe(q, fx2, y + 456 - abs(sin(clock * 7 + i)) * 26, 1.15, { mood:'laugh', cheer:1, id:i, t:clock + i * .4 })); foe('grunt', 960, y + 462 - abs(sin(clock * 7 + 2)) * 34, 1.7, { mood:'laugh', cheer:1 }); c.restore();
    if (g.L.siege) txt(`You held for ${max(0, s.waveNo - 1)} waves and scored ${s.score.toLocaleString('en')}`, 960, y + 530, 32, { b:1, w:800 }); else { const tips = ['More Pockets in the first minute pay for everything later.', 'Save a dive for the lane that is about to break.', 'Put Mortimer three or four tiles ahead of your shooters.', 'A lane without an egg needs your next bird.', "Darts bounce off tin. Aria's song shakes it loose."]; txt(`You got ${Math.floor(s.progress() * 100)}% of the way`, 960, y + 524, 36); if (g.tip === undefined) g.tip = pick(tips.slice(0, g.L.id ? 5 : 2)); txt(g.tip, 960, y + 572, 28, { b:1, w:800, c:'#7a6a8f' }); }
    button('rt', 'Try again', x + 250, y + 610, 400, 80, restart, { size:38 }); button('ls', 'Level select', x + 295, y + 710, 310, 60, () => { S('click'); go(() => show('levels')); }, { f:BLUE, size:28 }); }
  c.restore();
}
// ---------- title ----------
function rays(cx, cy, a, b, n, sp) { c.fillStyle = a; c.fillRect(0, 0, W, H); c.save(); c.translate(cx, cy); c.rotate(clock * sp); c.fillStyle = b; for (let i = 0; i < n; i++) { c.rotate(TAU / n); c.beginPath(); c.moveTo(0, 0); c.lineTo(-Math.tan(PI / n / 2) * 2300, -2300); c.lineTo(Math.tan(PI / n / 2) * 2300, -2300); c.fill(); } c.restore(); }
function logo(x, y, s) { c.save(); c.translate(x, y); c.scale(s, s); c.rotate(-.045); const L = [['COOP', 0, 0, 236, ['#fffbe6', '#ffd35c', '#ff9a3d']], ["D'ÉTAT", 0, 186, 200, ['#ffd9dd', '#ff6b7f', '#c71a56']]]; for (const [t, tx, ty, sz, col] of L) { c.font = sz + 'px Lilita'; c.textAlign = 'center'; c.lineJoin = 'round'; for (let i = 20; i >= 0; i -= 4) { c.lineWidth = 42; c.strokeStyle = i ? '#160a30' : '#2b1a55'; c.strokeText(t, tx, ty + i); } c.fillStyle = Scene.vg(c, ty - sz * .74, ty, col); c.fillText(t, tx, ty); c.save(); c.globalCompositeOperation = 'source-atop'; c.restore(); c.lineWidth = 4; c.strokeStyle = 'rgba(255,255,255,.55)'; c.strokeText(t, tx, ty - 2); c.fillStyle = Scene.vg(c, ty - sz * .74, ty, col); c.fillText(t, tx, ty + 2); } c.restore(); }
function title(dt) {
  rays(1290, 640, '#2f8f97', '#46aca6', 14, .02); Scene.rg(c, 1290, 600, 900, 'rgba(255,240,190,.95)', 'rgba(255,200,140,0)');
  const hill = (y, a, f, col, o) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, H); for (let x = 0; x <= W; x += 24) c.lineTo(x, y + sin(x / f + o) * a + sin(x / 47 + o) * 3); c.lineTo(W, H); c.fill(); };
  hill(800, 34, 210, '#2a7284', 1); c.save(); c.beginPath(); c.rect(800, 0, 1120, H); c.clip(); for (let i = 0; i < 9; i++) { const x = (i * 240 + clock * -26) % 2160; foe(['grunt', 'can', 'drum', 'grunt', 'cork', 'grunt', 'dash', 'can', 'grunt'][i], x < -120 ? x + 2160 : x, 846 + sin(i) * 8, .62, { moving:true, walk:clock * 5 + i, id:i }); } c.restore();
  hill(862, 24, 260, '#1f5673', 2.4); c.save(); c.translate(1290, 955);
  hero('mortimer', -385, -52, 2.05, { id:3 }, 1); hero('gulp', 412, -34, 2.0, { id:2 }, 1); hero('aria', -205, 8, 1.75, { id:5, t:clock + 1 }, 1); hero('pocket', 262, 16, 1.75, { id:4, t:clock + .5 }, 1); c.restore();
  hill(958, 16, 300, '#17395c', .6); c.save(); c.translate(1290, 1000); c.scale(1.7, 1.7); c.translate(0, -36); cel(c, 'M-62,18 L-74,70 L74,70 L62,18 Z', { f:['#b57850', '#6a3a3a'], y0:18, y1:66, s:'#4a2430', k:8, w:5 }); cel(c, oval(0, 20, 64, 22), { f:['#ffe0ac', '#eab57c'], y0:0, y1:44, s:'#c98a5c', k:4, w:5 }); c.restore();
  hero('quill', 1290, 966 + 2, 3.7, { id:1, lx:clamp((mouse.x - 1290) / 500, -1, 1), ly:clamp((mouse.y - 560) / 400, -.8, .8), atk:clock % 6 < .5 ? clock % 6 : -1 }, 1);
  hill(1050, 7, 160, '#0f2445', 0); if (Math.random() < .1) fx({ part:'feather', tint:pick(['#ffffff', '#5cc4ff', '#ffd35c']), x:rand(0, W), y:-20, vx:rand(-50, 20), vy:rand(40, 90), g:14, drag:.2, vr:rand(-2, 2), s:rand(.8, 1.3), life:9 }); drawFx(dt);
  const e = ease.back(clamp(screenT / .5, 0, 1)); logo(500, 290, .93 * e); txt('Five birds. One home. So many carrots.', 480, 590, 37, { b:1, w:800, c:'#fff', s:'#12304d', sw:10 });
  button('play', save.stars[0] ? 'Continue' : 'Play', 270, 640, 420, 112, () => { S('click'); go(() => save.stars[0] ? show('levels') : start(LEVELS[0])); }, { size:58 }); button('lv', 'Levels', 270, 780, 200, 72, () => { S('click'); go(() => show('levels')); }, { f:BLUE, size:32 }); button('gd', 'Field guide', 490, 780, 200, 72, () => { S('click'); go(() => show('guide')); }, { f:BLUE, size:29 }); button('st', 'Settings', 270, 874, 420, 66, () => { S('click'); modal = 'settings'; }, { f:['#4f7f9a', '#2b5577'], size:29 });
  if (modal === 'settings') { btns = []; dim(); const x = 620, y = 270; box(x, y, 680, 500, CREAM, { r:36, lw:7 }); txt('Settings', 960, y + 90, 64); slider('sm', 'Music', x + 90, y + 170, 'music'); slider('ss', 'Sounds', x + 90, y + 236, 'sfx'); button('fs', 'Full screen', x + 90, y + 290, 240, 70, full, { f:BLUE, size:29 }); button('wipe', game_reset ? 'Click to confirm' : 'Erase progress', x + 350, y + 290, 240, 70, () => { if (!game_reset) { game_reset = 1; S('click'); } else { const v = [save.sfx, save.music]; save = JSON.parse(fresh); save.sfx = v[0]; save.music = v[1]; store(); game_reset = 0; S('remove'); } }, { f:game_reset ? RED : ['#8d86a5', '#5f5880'], size:26 }); button('ok', 'Done', x + 90, y + 390, 500, 76, () => { S('click'); modal = null; game_reset = 0; }); }
}
let game_reset = 0;
function back(cb) { button('back', 'Back', 60, 40, 170, 70, () => { S('click'); go(cb); }, { f:BLUE, size:32 }); }
function levels() {
  rays(960, 1250, '#3a2f7a', '#443889', 18, .012); back(() => show('title')); txt('Choose a level', 960, 118, 72, { c:'#fff', s:OUT, sw:16 }); button('gd', 'Field guide', 1650, 40, 210, 70, () => { S('click'); go(() => show('guide')); }, { f:BLUE, size:29 });
  LEVELS.forEach((L, i) => { const x = 110 + i * 580, y = 180, w = 540, h = 640, open = unlocked(i), z = zone('L' + i, x, y, w, h, open ? () => { S('click'); go(() => start(L)); } : () => S('deny')), k = z.hot && open ? -10 : 0; c.save(); c.translate(0, k); box(x, y, w, h, CREAM, { r:34, lw:7, drop:12 - k }); c.save(); const p = rr(x + 16, y + 16, w - 32, 290, 22); c.clip(p); const im = bg(L.theme, L.id); c.drawImage(im, 0, 0, im.width * .82, im.height, x + 16, y - 6, w - 32, 318); if (!open) { c.fillStyle = 'rgba(30,14,70,.72)'; c.fillRect(x, y, w, 330); } else { hero(['quill', 'aria', 'gulp'][i], x + 150, y + 296, 1.25, { cheer:z.hot }); foe(['grunt', 'cork', 'boss'][i], x + 390, y + 302, i === 2 ? .98 : 1.25, { mood:z.hot ? 'fear' : 'laugh', cheer:!z.hot, hp:1 }); } c.restore(); c.lineWidth = 5; c.strokeStyle = OUT; c.stroke(p);
    if (!open) { c.save(); c.translate(x + w / 2, y + 160); c.lineWidth = 14; c.strokeStyle = OUT; c.beginPath(); c.arc(0, -20, 28, PI, 0); c.stroke(); c.lineWidth = 7; c.strokeStyle = '#cfd6f0'; c.stroke(); box(-42, -20, 84, 66, ['#ffd35c', '#d9983a'], { r:14, drop:4 }); el(c, 0, 10, 8, 8, OUT); c.restore(); }
    txt(`${i + 1}. ${L.name}`, x + w / 2, y + 366, 46); wrap(open ? L.blurb : `Finish ${LEVELS[i - 1].name} first.`, x + w / 2, y + 408, w - 70, 25, 30, { w:800, c:'#6a5a85' }); for (let q = 0; q < 3; q++) star(x + w / 2 + (q - 1) * 86, y + 512, 32, q < save.stars[i]); txt(save.best[i] ? 'Best score ' + save.best[i].toLocaleString('en') : open ? 'Not finished yet' : 'Locked', x + w / 2, y + 604, 27, { b:1, w:800, c:'#6a5a85' }); c.restore(); });
  const op = save.stars[2] > 0; button('siege', op ? 'The Long Siege' : 'The Long Siege: finish Harvest Moon first', 510, 868, 900, 92, () => { S('click'); go(() => start(SIEGE)); }, { off:!op, size:40, f:['#e0699c', '#8a2a66'] }); txt(op ? (save.siege ? `Endless waves. Your record is ${save.siege}.` : 'Endless waves with the whole flock.') : `${save.stars.reduce((a, b) => a + b, 0)} of 9 stars`, 960, 1010, 28, { b:1, w:800, c:'#d9d0ff' });
}
function bar(label, v, x, y, col) { txt(label, x, y + 9, 24, { a:'left', b:1, w:800, c:'#5d4a7a' }); for (let i = 0; i < 5; i++) { box(x + 130 + i * 44, y - 10, 38, 20, i < v ? col : '#e2d2c4', { r:7, lw:3.4, drop:0, hi:0 }); } }
function guide() {
  rays(1380, 520, '#2c7f8c', '#368f98', 16, .015); back(() => show('title')); txt('Field guide', 960, 104, 66, { c:'#fff', s:OUT, sw:16 }); const birds = guideTab === 'birds';
  button('tb', 'Birds', 300, 150, 240, 68, () => { S('click'); guideTab = 'birds'; guideSel = 0; }, { f:birds ? RED : BLUE, size:32 }); button('tc', 'Carrots', 556, 150, 240, 68, () => { S('click'); guideTab = 'carrots'; guideSel = 0; }, { f:birds ? BLUE : RED, size:32 });
  const list = birds ? HERO_ORDER : FOE_ORDER; list.forEach((k, i) => { const x = 110 + (i % 3) * 250, y = 262 + (i / 3 | 0) * 330, z = zone('g' + i, x, y, 226, 300, () => { S('pick'); guideSel = i; }), on = guideSel === i, known = birds || save.seen.includes(k), q = z.hot ? -5 : 0; box(x, y + q, 226, 300, birds ? HC[k] : ['#ffd9a8', '#d98f8a'], { r:26, lw:on ? 9 : 5, o:on ? '#fff3b0' : OUT, drop:9 - q }); if (!known) { A.tint = '#4a2a5c'; A.tintA = 1; } if (birds) hero(k, x + 113 - (k === 'gulp' ? 22 : 0), y + 226 + q, 1.2, { id:i }); else foe(k, x + 113, y + 226 + q, k === 'boss' ? .78 : 1.25, { id:i, mood:known ? 'angry' : 'sleep' }); A.tintA = 0; txt(known ? (birds ? HEROES : FOES)[k].name : 'Not met yet', x + 113, y + 274 + q, 27, { max:206 }); });
  const k = list[guideSel], d = (birds ? HEROES : FOES)[k], known = birds || save.seen.includes(k), x = 900, y = 170, w = 910, h = birds ? 850 : 730; box(x, y, w, h, CREAM, { r:36, lw:7 }); c.save(); const p = rr(x + 20, y + 20, w - 40, 380, 24); c.clip(p); c.fillStyle = Scene.vg(c, y, y + 400, birds ? HC[k] : ['#ffcf9a', '#c96f86']); c.fillRect(x, y, w, 420); c.globalAlpha = .22; c.translate(x + w / 2, y + 420); for (let i = 0; i < 18; i++) { c.rotate(TAU / 18); if (i % 2) { c.fillStyle = '#fff'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-90, -800); c.lineTo(90, -800); c.fill(); } } c.setTransform(RS, 0, 0, RS, 0, 0); c.globalAlpha = 1; el(c, x + w / 2, y + 376, 170, 24, 'rgba(40,16,70,.3)');
  if (!known) { A.tint = '#4a2a5c'; A.tintA = 1; } if (birds) { const T = { quill:.5, aria:1, gulp:1.2, pocket:.8 }[k], u = clock % (T ? T + 1.6 : 9); hero(k, x + w / 2 - (k === 'gulp' ? 40 : 0), y + 376, k === 'mortimer' ? 2.1 : 2.3, { atk:T && u < T ? u : -1, power:k === 'mortimer' && u < 1.1 ? u : -1, id:1 }, 1); } else foe(k, x + w / 2, y + 376, k === 'boss' ? 1.3 : k === 'cork' || k === 'drum' ? 1.85 : 2.05, { moving:known, walk:clock * (k === 'dash' ? 11 : 5), mood:known ? 'angry' : 'sleep' }, known); A.tintA = 0; c.restore(); c.lineWidth = 5; c.strokeStyle = OUT; c.stroke(p);
  if (!known) { txt('Not met yet', x + w / 2, y + 480, 54); txt('You will know it when it bites someone.', x + w / 2, y + 530, 28, { b:1, w:800, c:'#6a5a85' }); return; }
  txt(d.name, x + 60, y + 470, 54, { a:'left' }); txt(birds ? d.species + '  ·  ' + d.role : d.tag, x + 60, y + 510, 27, { a:'left', b:1, w:800, c:'#d61f56' }); let yy = y + 556; yy += wrap(d.text, x + 60, yy, 790, 28, 34, { a:'left', w:800 }); yy += wrap(birds ? d.bio : 'How to beat it: ' + d.tip, x + 60, yy + 4, 790, 26, 32, { a:'left', c:'#6a5a85' }) + 14;
  if (birds) { box(x + 50, yy, 810, 92, '#ffe9b0', { r:20, lw:4, drop:0 }); txt('Power: ' + d.power, x + 74, yy + 38, 29, { a:'left' }); txt(d.powerText + ' ' + d.charge + ' s to charge.', x + 74, yy + 73, 23, { a:'left', b:1, w:800, c:'#6a4a55', max:765 }); gem(x + w - 200, y + 456, .9); txt(d.cost, x + w - 120, y + 472, 48); txt('Recharge ' + d.cd + ' s', x + w - 60, y + 512, 24, { a:'right', b:1, w:800, c:'#6a5a85' }); }
  else { bar('Health', { dash:1, grunt:2, cork:2, drum:3, can:4, boss:5 }[k], x + 60, yy + 30, '#ff6b7f'); bar('Speed', { boss:1, drum:2, can:2, grunt:2, cork:3, dash:5 }[k], x + 480, yy + 30, '#ffb545'); }
  if (birds) txt('Using a power tires out other birds of the same kind, so pick your moment.', x + w / 2, y + h - 26, 22, { b:1, w:800, c:'#8a7a9f' });
}
// ---------- loop & input ----------
let prev = 0, errs = 0; const stats = { frames:0, slow:0 };
function frame(now) {
  requestAnimationFrame(frame); const dt = min(.05, (now - prev) / 1000 || .016); prev = now; clock += dt; screenT += dt; stats.frames++; if (dt > .034) stats.slow++; btns = []; enabled = !modal && !wipe; c.setTransform(RS, 0, 0, RS, 0, 0); c.globalAlpha = 1; c.lineCap = c.lineJoin = 'round';
  if (screen === 'title') { enabled = !wipe; title(dt); } else if (screen === 'levels') levels(); else if (screen === 'guide') guide(); else play(dt);
  if (wipe) { const w = wipe; w.t += dt; if (w.t > .42 && !w.done) { w.done = true; parts = []; w.fn(); } const u = w.t < .42 ? ease.io(w.t / .42) : 1 - ease.io(clamp((w.t - .5) / .42, 0, 1)); c.setTransform(RS, 0, 0, RS, 0, 0); c.fillStyle = OUT; c.beginPath(); c.rect(0, 0, W, H); const r = (1 - u) * 1150; if (r > 1) c.arc(960, 540, r, 0, TAU, true); c.fill('evenodd'); if (u > .9) put(c, 'egg', 960, 540, sin(clock * 9) * .2, 1.5); if (w.t > .92) wipe = null; }
  const b = [...btns].reverse().find(b => inside(b, mouse.x, mouse.y)); if ((b ? b.id : null) !== hot) { hot = b ? b.id : null; if (b) S('hover'); }
  const over = playing() && !b && (game.sim.gems.some(g => { const [x, y] = gemPos(g); return Math.hypot(x - mouse.x, y - mouse.y) < 62; }) || (game.hover && game.sim.grid[game.hover.r][game.hover.c] && game.sim.grid[game.hover.r][game.hover.c].charge >= 1)); cv.style.cursor = b || over ? 'pointer' : 'default';
}
const at = e => { const r = cv.getBoundingClientRect(); mouse.x = (e.clientX - r.left) / r.width * W; mouse.y = (e.clientY - r.top) / r.height * H; };
addEventListener('pointermove', e => { at(e); if (pressed && pressed.slide) pressed.slide(mouse.x); if (game && game.drag && Math.hypot(mouse.x - game.drag.x, mouse.y - game.drag.y) > 40) game.drag.moved = true; });
addEventListener('pointerdown', e => { at(e); Sound.init(); if (e.button === 2) { if (game && game.sel) { game.sel = null; S('hover'); } return; } if (e.button) return; mouse.down = true;
  const b = [...btns].reverse().find(b => inside(b, mouse.x, mouse.y)); if (b) { pressed = b; if (b.slide) b.slide(mouse.x); if (b.card && playing()) { choose(b.card); if (game.sel === b.card) game.drag = { x:mouse.x, y:mouse.y }; } return; }
  if (screen === 'play' && game && game.phase === 'intro' && game.pt > .5 && game.pt < 2.7 && !modal) { game.pt = 2.7; return; } if (playing()) fieldDown(); });
addEventListener('pointerup', e => { at(e); if (e.button) return; mouse.down = false; const p = pressed; pressed = null; if (game && game.drag) { const d = game.drag; game.drag = null; if (d.moved && playing() && game.sel && game.sel !== 'whistle') { const tl = tileAt(mouse.x, mouse.y); if (tl) { tryPlace(game.sel, tl); } game.sel = null; } return; } if (p && p.cb && inside(p, mouse.x, mouse.y)) { const q = btns.find(b => b.id === p.id); if (q && q.cb) q.cb(); } });
addEventListener('contextmenu', e => e.preventDefault()); addEventListener('resize', resize);
addEventListener('keydown', e => { Sound.init(); if (e.repeat) return; const k = e.key.toLowerCase(); if (screen === 'play' && game && !wipe) { if (k === 'escape' || k === ' ' || k === 'p') { e.preventDefault(); if (modal === 'pause') modal = null; else if (game.sel && k === 'escape') game.sel = null; else if (!modal && game.phase === 'play') modal = 'pause'; } else if (playing()) { if (k === 'r' || k === 'x') choose('whistle'); else if (k === 'f') toggleSpeed(); else if (+k >= 1 && +k <= game.L.heroes.length) choose(game.L.heroes[+k - 1]); } } else if (k === 'escape') { if (modal) modal = null; else if (screen !== 'title') go(() => show('title')); } });
const away = () => { if (playing() && !Q.get('bot')) modal = 'pause'; mouse.down = false; }; addEventListener('blur', away); document.addEventListener('visibilitychange', () => { if (document.hidden) away(); });

window.GAME = { get game() { return game; }, get screen() { return screen; }, get modal() { return modal; }, get save() { return save; }, stats, start:i => start(i < 3 ? LEVELS[i] : SIEGE), show, set modal(m) { modal = m; }, gemPos, PX, PY, G, get btns() { return btns; } };
Promise.all(['40px Lilita', '700 20px Baloo', '800 20px Baloo'].map(f => document.fonts.load(f))).catch(() => 0).then(() => { resize(); Art.setRes(clamp(RS * 1.5, 1.25, 2.5)); show('title'); if (Q.get('level')) start(+Q.get('level') < 4 ? [...LEVELS, SIEGE][+Q.get('level') - 1] : SIEGE, +Q.get('seed') || 0); requestAnimationFrame(frame); });
})();
