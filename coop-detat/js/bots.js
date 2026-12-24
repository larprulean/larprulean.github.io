/* Automatic players, used by tools/playtest.js and by ?bot=good in the browser. */
(function (root) {
'use strict';
const S = typeof module !== 'undefined' ? require('./sim.js') : root;
/* A sensible player. opt: react (s between decisions), collect (s before a glint is picked up), powers, ban:[heroes], pockets */
function good(opt) {
  const o = Object.assign({ react:.7, collect:1.1, powers:true, ban:[], pockets:7 }, opt); let next = 0;
  return sim => {
    for (const g of [...sim.gems]) if (g.t > g.fall + o.collect) sim.collect(g);
    if (sim.t < next) return; next = sim.t + o.react;
    const has = k => sim.L.heroes.includes(k) && !o.ban.includes(k), N = k => sim.heroes.filter(h => h.k === k).length;
    const lane = r => ({ foes:sim.foes.filter(f => f.r === r), birds:sim.heroes.filter(h => h.r === r) });
    if (o.powers) for (const h of [...sim.heroes]) if (h.charge >= 1) {
      const ahead = sim.foes.filter(f => f.r === h.r && f.x > h.x && f.x < 9.3), near = sim.foes.filter(f => Math.abs(f.r - h.r) <= 1 && Math.abs(f.x - h.x) < 2.4);
      if (h.k === 'pocket') sim.power(h);
      else if (h.k === 'quill' && (ahead.length >= 2 || ahead.some(f => f.armor > 0 || f.x < h.x + 2))) sim.power(h);
      else if (h.k === 'mortimer' && (h.hp < h.max * .5 && near.length)) sim.power(h);
      else if (h.k === 'aria' && sim.foes.filter(f => Math.abs(f.r - h.r) <= 1 && f.x < 8.5).length >= 4) sim.power(h);
      else if (h.k === 'gulp' && sim.foes.filter(f => f.x < 9.3).length >= 5) sim.power(h);
    }
    const spots = (r, cs) => { for (const c of cs) if (!sim.canPlaceTile(r, c)) return c; return -1; };
    const put = (k, r, cs) => { if (!has(k) || sim.cd[k] > 0) return false; const c = spots(r, cs); if (c < 0) return false; if (sim.glints < S.HEROES[k].cost) return 'wait'; return sim.place(k, r, c) === ''; };
    const threat = r => lane(r).foes.reduce((a, f) => a + (f.hp + f.armor * 1.3) * (f.k === 'dash' ? 1.8 : 1) * (1.5 - f.x / 12), 0);
    const dps = r => lane(r).birds.reduce((a, h) => a + (h.k === 'quill' ? 18 : h.k === 'gulp' ? 38 : h.k === 'aria' ? 9 : 0), 0);
    const need = [0,1,2,3,4].map(r => ({ r, s:threat(r) / (dps(r) + 9), th:threat(r) })).sort((a, b) => b.s - a.s);
    // danger first
    for (const n of need) { if (!n.th) continue;
      const close = Math.min(...lane(n.r).foes.map(f => f.x)), sh = N2(sim, n.r, ['quill','gulp']);
      if (!sh) { const p = put('quill', n.r, [2,1,3,0]); if (p) return; }
      if (close < 6 && !N2(sim, n.r, ['mortimer']) && n.s > 9) { const c = Math.max(3, Math.min(6, Math.floor(close - .8))); const p = put('mortimer', n.r, [c, c - 1, 3]); if (p === true) return; }
    }
    if (has('pocket') && N('pocket') < Math.min(o.pockets, 2 + sim.t / 12)) { for (const c of [0, 1]) for (const r of [2,1,3,0,4]) if (!sim.canPlaceTile(r, c) && sim.tile[r][c] !== 'stump') { if (put('pocket', r, [c])) return; } }
    if (sim.t < 25) return;
    for (const r of [2,1,3,0,4]) if (N2(sim, r, ['quill']) < 1) { if (put('quill', r, [2,1,3])) return; }
    if (has('gulp') && N('gulp') < 5) for (const r of [2,1,3,0,4]) if (!N2(sim, r, ['gulp'])) { const p = put('gulp', r, [2,1,3,0]); if (p === true) return; if (p === 'wait' && sim.t > 60 && need[0].s < 22) return; }
    if (has('aria') && N('aria') < 5) for (const n of need) if (!N2(sim, n.r, ['aria']) && N('quill') >= 5) { if (put('aria', n.r, [3,2,4,1])) return; break; }
    if (has('mortimer')) for (const n of need) if (!N2(sim, n.r, ['mortimer']) && N('quill') >= 5) { if (put('mortimer', n.r, [5,4,6]) === true) return; break; }
    for (const n of need) { if (sim.L.tiles.burrow && sim.tile[n.r].includes('burrow') && sim.glints > 250 && put('mortimer', n.r, [sim.tile[n.r].indexOf('burrow')]) === true) return; }
    for (const n of need) if (N2(sim, n.r, ['quill']) < 4) { if (put('quill', n.r, [2,3,1,4,0])) return; }
  };
}
const N2 = (sim, r, ks) => sim.heroes.filter(h => h.r === r && ks.includes(h.k)).length;
S.Sim.prototype.canPlaceTile = function (r, c) { return this.grid[r][c] || this.tile[r][c] === 'puddle' ? 1 : 0; };
/* Only ever places one kind of hero (optionally with producers), front lanes first */
const spam = (k, eco) => sim => { for (const g of [...sim.gems]) if (g.t > g.fall + .6) sim.collect(g); for (const h of [...sim.heroes]) if (h.charge >= 1 && sim.foes.length) sim.power(h);
  if (eco && sim.heroes.filter(h => h.k === 'pocket').length < 6) { for (const c of [0,1]) for (const r of [2,1,3,0,4]) if (!sim.place('pocket', r, c)) return; if (sim.t < 40) return; }
  const rs = [0,1,2,3,4].sort((a, b) => sim.heroes.filter(h => h.r === a && h.k === k).length - sim.heroes.filter(h => h.r === b && h.k === k).length || sim.foes.filter(f => f.r === b).length - sim.foes.filter(f => f.r === a).length);
  for (const r of rs) for (const c of [2,3,1,4,5,0,6]) if (!sim.place(k, r, c)) return; };
const api = { good, spam, idle:() => {} };
if (typeof module !== 'undefined') module.exports = api; else root.BOTS = api;
})(typeof window !== 'undefined' ? window : globalThis);
