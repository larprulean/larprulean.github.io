// node tools/playtest.js [runs] – bots play every level, prints win rate, length, eggs and birds lost.
const { Sim, LEVELS, HERO_ORDER } = require('../js/sim.js'), B = require('../js/bots.js');
const runs = +process.argv[2] || 40;
function play(L, bot, seed) { const s = new Sim(L, seed); let n = 0; while (s.state === 'play' && n++ < 15000) { bot(s); s.step(1 / 30); s.events.length = 0; } return s; }
function row(L, name, mk) { let win = 0, st = [0,0,0,0], len = 0, eggs = 0, lost = 0, bank = 0, pl = 0, prog = 0;
  for (let i = 1; i <= runs; i++) { const s = play(L, mk(), i * 7919); if (s.state === 'won') { win++; st[s.stars]++; } len += s.t; prog += s.progress(); eggs += s.eggs.filter(e => e.state === 'ready').length; lost += s.lost; bank += s.glints; pl += s.placed; }
  const a = x => (x / runs).toFixed(1); console.log(`  ${name.padEnd(26)} win ${String(Math.round(win / runs * 100)).padStart(3)}%  stars 1/2/3 ${st.slice(1).join('/').padEnd(9)} time ${a(len).padStart(6)}s  progress ${a(prog*100).padStart(5)}%  eggs ${a(eggs)}  lost ${a(lost).padStart(4)}  bank ${a(bank).padStart(6)}  placed ${a(pl)}`); }
const CASES = L => { const c = [['good player', () => B.good()], ['quick player', () => B.good({ react:.35, collect:.3 })], ['casual player', () => B.good({ react:2, collect:2.6, pockets:5 })],
  ['good, never uses powers', () => B.good({ powers:false })], ['does nothing', () => B.idle]];
  for (const k of L.heroes) { if (k !== 'pocket') c.push(['good without ' + k, () => B.good({ ban:[k] })]); c.push(['only ' + k, () => B.spam(k)]); if (k !== 'pocket') c.push(['only pocket + ' + k, () => B.spam(k, true)]); } return c; };
if (require.main === module) {
  const cp = require('child_process'), jobs = []; let out = {};
  if (process.argv[3]) { const [l, c] = process.argv[3].split('.').map(Number), x = CASES(LEVELS[l])[c]; row(LEVELS[l], x[0], x[1]); }
  else { LEVELS.forEach((L, l) => CASES(L).forEach((_, c) => jobs.push(l + '.' + c))); const all = [...jobs]; let live = 0;
    const next = () => { while (live < 3 && jobs.length) { const j = jobs.shift(); live++; cp.execFile(process.execPath, [__filename, runs, j], (e, o) => { out[j] = o || String(e); live--; next(); }); }
      if (!live && !jobs.length) LEVELS.forEach((L, l) => { console.log(L.name); all.filter(j => j[0] == l).forEach(j => process.stdout.write(out[j])); }); }; next(); }
}
module.exports = { play };
