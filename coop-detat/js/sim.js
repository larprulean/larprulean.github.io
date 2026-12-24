/* Coop d'État – game rules. No drawing in here, so the same code runs in the
   browser and in tools/playtest.js, where bots play whole levels.
   Units: 1 = one tile. x grows to the right, row 0 is the top lane. */
(function (root) {
'use strict';
const ROWS = 5, COLS = 9;

const HEROES = {
  pocket: { name:'Pocket', species:'Eurasian magpie', role:'Glint finder', cost:50, cd:6, hp:300, charge:55,
    every:21, first:7, power:'Jackpot', powerText:'Shakes two extra glints out of the satchel.',
    text:'Finds a glint every few seconds. Every plan starts here.',
    bio:'Claims every shiny thing was "already in the bag". Nobody has ever seen the bottom of the bag.' },
  quill: { name:'Captain Quill', species:'Belted kingfisher', role:'Lane shooter', cost:100, cd:5, hp:300, charge:42,
    every:1.4, dmg:20, power:'Azure Dive', powerText:'Streaks down the lane and tears through everything in it. Ignores armour.',
    text:'Throws feather darts down the lane. Every fourth dart hits twice as hard.',
    bio:'Fastest dive on the river and has the scarf to prove it. Leads the Coop because she was already out front.' },
  mortimer: { name:'Mortimer', species:'Shoebill', role:'Blocker', cost:75, cd:18, hp:2800, charge:38,
    power:'Bill Clap', powerText:'Full heal, and a thunderclap that throws back carrots in three lanes.',
    text:'Stands there. Carrots have to chew through him, which takes a very long time.',
    bio:'Has not blinked since spring. When asked what he is guarding, he looked at them until they left.' },
  aria: { name:'Aria', species:'Superb lyrebird', role:'Slows carrots', cost:150, cd:9, hp:300, charge:48,
    every:2.4, dmg:10, range:5.2, power:'Lullaby', powerText:'Every carrot in three lanes falls asleep.',
    text:'Her song passes through every carrot within five tiles. It slows them, stops them digging and rattles tin apart.',
    bio:'Can imitate any sound in the forest. Chooses opera. The forest has asked her about this.' },
  gulp: { name:'Admiral Gulp', species:'Great white pelican', role:'Area damage', cost:300, cd:22, hp:360, charge:60,
    every:3.1, dmg:85, splash:55, power:'Broadside', powerText:'Seven bombs, aimed at the toughest carrots anywhere on the field.',
    text:'Lobs bombs that also hurt the lanes next door. Cracks tin like an egg.',
    bio:'Retired from the navy, kept the hat, kept the ammunition, and keeps both in his mouth.' },
};
const HERO_ORDER = ['pocket','quill','mortimer','aria','gulp'];

const FOES = {
  grunt: { name:'Conscript', hp:200, speed:.205, dps:60, score:50, w:.36, tag:'Basic',
    text:'Marches, chews, repeats. Loses its leaves first, then its nerve.', tip:'A couple of Quills will do.' },
  can: { name:'Tin-Can Trooper', hp:200, armor:440, resist:15, speed:.18, dps:60, score:120, w:.42, tag:'Armoured',
    text:'Climbed back into the can. Tin takes the sting out of every small hit.', tip:"Darts bounce off. Aria's song rattles the tin apart, and so do big hits." },
  dash: { name:'Julienne', hp:150, speed:.5, dps:70, score:80, w:.3, tag:'Fast',
    text:'Cut thin, runs light. Crosses the yard before you have picked a card.', tip:"Stop it with Mortimer or slow it with Aria." },
  cork: { name:'Corkscrew', hp:230, speed:.23, dps:60, score:120, w:.34, tag:'Digs past blockers',
    text:'Drills under the first bird it meets and comes up behind it.', tip:"Aria's song stops it digging. Or keep someone in the back." },
  drum: { name:'Drum Major', hp:360, speed:.17, dps:60, score:150, w:.44, tag:'Speeds up others', aura:1.75,
    text:'Everyone in earshot marches much faster. It is a very loud drum.', tip:'Kill it first. Quill can dive through the crowd.' },
  boss: { name:'Generalissimo Gnarl', hp:2900, speed:.12, dps:0, score:2000, w:.75, tag:'Boss', big:true,
    text:'Forty years underground, planning. Flattens a bird with one swing of the garden fork.',
    tip:'Mortimer survives a few swings. Slow him, bomb him, dive him.' },
};
const FOE_ORDER = ['grunt','can','dash','cork','drum','boss'];

/* w(time, 'types', {flags}) – g grunt, c can, d dash, k cork, m drum, B boss */
const KEY = { g:'grunt', c:'can', d:'dash', k:'cork', m:'drum', B:'boss' };
const w = (t, s, o) => Object.assign({ t, foes:[...s].map(k => KEY[k]) }, o);

const LEVELS = [
  { id:0, name:'Dawn Patrol', theme:'dawn', heroes:['pocket','quill'], start:150, sky:10, unlock:'mortimer',
    blurb:'The first carrots are out of the ground.', tutorial:true, twist:null,
    stars:{ lost:2 }, tiles:{},
    waves:[ w(24,'g',{lanes:[2]}), w(42,'g',{lanes:[1]}), w(55,'g',{lanes:[3]}), w(66,'gg'), w(78,'gg'), w(90,'gg'),
      w(106,'ggggggg',{big:true}), w(125,'ggg'), w(136,'gcg'), w(147,'gggg'), w(158,'cggg'), w(170,'ggcgg'),
      w(187,'ggggcgggcgg',{big:true, final:true}), w(196,'ggcgggcg') ] },
  { id:1, name:'Thistle Marsh', theme:'marsh', heroes:['pocket','quill','mortimer','aria'], start:150, sky:8.5, unlock:'gulp',
    blurb:'Puddles cannot be built on. Birds on a stump work 40% faster.', twist:'Stumps and puddles',
    stars:{ lost:4 },
    tiles:{ puddle:[[0,4],[2,6],[4,3],[3,1]], stump:[[1,3],[2,2],[3,4],[0,1]] },
    waves:[ w(20,'g'), w(33,'g'), w(44,'gd'), w(55,'gg'), w(66,'ddg'), w(77,'gcg'), w(88,'gdg'),
      w(102,'ggddcgc',{big:true}), w(121,'kg'), w(131,'gkc'), w(141,'cgd'), w(151,'dddg'), w(161,'kgcc'),
      w(177,'ggcgkddcckg',{big:true}), w(196,'ckcg'), w(206,'ccdd'), w(216,'kccck'),
      w(232,'ggcckgdcgdck',{big:true, final:true}), w(242,'gcdkgcd') ] },
  { id:2, name:'Harvest Moon', theme:'moon', heroes:['pocket','quill','mortimer','aria','gulp'], start:200, sky:8, unlock:'siege',
    blurb:'Carrots climb out of burrows on big waves. Put a bird on a burrow to plug it.', twist:'Burrows',
    stars:{ lost:6 },
    tiles:{ burrow:[[0,6],[2,5],[4,6]], stump:[[1,2],[3,2]] },
    waves:[ w(18,'g'), w(30,'g'), w(41,'gd'), w(52,'gc'), w(63,'gk'), w(74,'ddg'), w(85,'cgg'),
      w(99,'ggcdgdc',{big:true, burrow:'gg'}), w(118,'mgg'), w(129,'ckg'), w(140,'dgdc'), w(151,'mcgk'), w(161,'kgcc'),
      w(176,'ggcmdgcdkc',{big:true, burrow:'gkg'}), w(194,'cckg'), w(204,'mgddc'), w(214,'ccgkc'),
      w(229,'Bgccmgcdg',{big:true, final:true, burrow:'gcg'}), w(241,'cddkcg') ] },
];
const SIEGE = { id:3, name:'The Long Siege', theme:'moon', heroes:HERO_ORDER, start:250, sky:6.5, siege:true, twist:'Endless',
  blurb:'No final wave. See how long the Coop can hold.', stars:{lost:99}, tiles:{ burrow:[[1,6],[3,6]], stump:[[2,2],[0,3],[4,3]] }, waves:[] };

const GEM = 25, EGG_X = -.42;

function rng(seed) { let a = seed >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a);
  t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

class Sim {
  constructor(level, seed) {
    this.L = level; this.rand = rng(seed || 1); this.t = 0; this.id = 1;
    this.glints = level.start; this.score = 0; this.kills = 0; this.lost = 0; this.placed = 0; this.earned = 0;
    this.heroes = []; this.foes = []; this.shots = []; this.gems = []; this.queue = [];
    this.grid = Array.from({ length:ROWS }, () => Array(COLS).fill(null));
    this.tile = Array.from({ length:ROWS }, () => Array(COLS).fill(null));
    for (const k in level.tiles) for (const [r, c] of level.tiles[k]) this.tile[r][c] = k;
    this.eggs = Array.from({ length:ROWS }, () => ({ state:'ready', x:EGG_X }));
    this.cd = {}; for (const k of level.heroes) this.cd[k] = 0;
    this.skyT = 4; this.wi = 0; this.warned = -1; this.state = 'play'; this.events = [];
    this.laneBag = []; this.hold = false; this.waveNo = 0; this.siegeT = 20;
    this.waves = level.waves; this.end = level.siege ? 0 : this.waves[this.waves.length - 1].t;
  }
  emit(type, o) { this.events.push(Object.assign({ type }, o)); }
  /* 0..1 position on the progress bar */
  progress() { return this.L.siege ? 0 : Math.min(1, this.t / this.end); }

  // ---------- player actions ----------
  canPlace(k, r, c) {
    if (this.state !== 'play') return 'over';
    if (r < 0 || c < 0 || r >= ROWS || c >= COLS) return 'off';
    if (this.grid[r][c]) return 'taken';
    if (this.tile[r][c] === 'puddle') return 'puddle';
    if (this.cd[k] > 0) return 'cooldown';
    if (this.glints < HEROES[k].cost) return 'poor';
    return '';
  }
  place(k, r, c) {
    const no = this.canPlace(k, r, c); if (no) return no;
    const d = HEROES[k];
    this.glints -= d.cost; this.cd[k] = d.cd; this.placed++;
    const h = { id:this.id++, k, r, c, x:c + .5, hp:d.hp, max:d.hp, charge:0, t:0, next:k === 'pocket' ? d.first : .5,
      atk:-1, fired:false, n:0, hurt:9, stun:0, pow:-1, perch:this.tile[r][c] === 'stump', dive:null };
    this.heroes.push(h); this.grid[r][c] = h; this.emit('place', { h }); return '';
  }
  remove(r, c) {
    const h = this.grid[r] && this.grid[r][c]; if (!h || this.state !== 'play') return false;
    const back = Math.round(HEROES[h.k].cost * .25 * h.hp / h.max / 5) * 5;
    this.glints += back; this.drop(h); this.emit('remove', { h, back }); return true;
  }
  collect(g) { if (g.got) return; g.got = true; this.glints += g.v; this.earned += g.v; this.gems.splice(this.gems.indexOf(g), 1); this.emit('collect', { g }); }
  power(h) {
    if (h.charge < 1 || h.stun > 0 || h.pow >= 0 || this.state !== 'play' || h.hp <= 0) return false;
    h.charge = 0; for (const o of this.heroes) if (o.k === h.k && o !== h) o.charge *= .4; // others of the same kind lose their breath too
    h.pow = 0; h.atk = -1; h.pdone = 0; this.emit('power', { h });
    if (h.k === 'quill') h.dive = { x:h.x, hit:new Set(), phase:0 };
    return true;
  }
  drop(h) { h.gone = true; this.grid[h.r][h.c] = null; const i = this.heroes.indexOf(h); if (i >= 0) this.heroes.splice(i, 1); }

  // ---------- helpers ----------
  gem(x, y, v, from) { const g = { id:this.id++, x, y, v, t:0, from, x0:from ? from.x : x, y0:from ? from.r + .35 : -1.6, fall:from ? .55 : 3.2 + y * .5 }; this.gems.push(g); this.emit('gem', { g }); return g; }
  lane() { if (!this.laneBag.length) { this.laneBag = [0,1,2,3,4]; for (let i = 4; i; i--) { const j = this.rand() * (i + 1) | 0; [this.laneBag[i], this.laneBag[j]] = [this.laneBag[j], this.laneBag[i]]; } } return this.laneBag.pop(); }
  spawn(k, r, x, burrow) {
    const d = FOES[k];
    const f = { id:this.id++, k, r, x, hp:d.hp, max:d.hp, armor:d.armor || 0, amax:d.armor || 0, slow:0, sleep:0, stun:0, t:this.rand() * 9,
      hurt:9, eat:null, bite:0, dug:false, under:0, walk:this.rand() * 6, sp:d.speed * (.94 + this.rand() * .12), fear:0, rise:burrow ? 1 : 0, slam:-1, slamCd:0, stage:0, haste:0, push:0 };
    this.foes.push(f); this.emit('spawn', { f }); return f;
  }
  hit(f, dmg, kind) {
    if (f.dead || (f.under > 0 && kind !== 'egg')) return;
    const d = FOES[f.k]; f.hurt = 0; f.hurtKind = kind;
    let left = dmg;
    if (f.armor > 0) {
      const a = kind === 'dart' ? Math.max(4, dmg - d.resist) : kind === 'song' ? dmg * 4 : dmg; // the song makes tin ring itself apart
      f.armor -= a; left = 0;
      this.emit('clank', { f, kind });
      if (f.armor <= 0) { left = -f.armor * .5; f.armor = 0; this.emit('armorOff', { f }); }
    } else this.emit('hit', { f, dmg, kind });
    const before = Math.ceil(f.hp / f.max * 3); f.hp -= left;
    const after = Math.ceil(f.hp / f.max * 3);
    if (f.hp <= 0) return this.kill(f, kind);
    if (after < before) { this.emit('stage', { f, s:3 - after }); if (f.k === 'boss') this.rage(f); }
  }
  kill(f, kind) { f.dead = true; this.kills++; this.score += FOES[f.k].score; this.emit('kill', { f, kind }); }
  rage(f) { // Gnarl loses a third of his health: stamps his foot and calls for help
    f.stun = 1.1; f.slam = -1; this.emit('rage', { f });
    for (const h of this.heroes) if (Math.abs(h.r - f.r) <= 1 && h.x > f.x - 5) { h.stun = 2.6; h.atk = -1; }
    for (const dr of [-1, 1]) { const r = f.r + dr; if (r >= 0 && r < ROWS) this.queue.push({ t:this.t + .8, k:'grunt', r }); }
  }
  hurtHero(h, dmg) {
    if (h.gone || (h.dive && h.pow >= 0)) return;
    const b = Math.ceil(h.hp / h.max * 3); h.hp -= dmg; h.hurt = 0;
    if (h.hp <= 0) { this.lost++; this.drop(h); this.emit('heroDead', { h }); }
    else if (Math.ceil(h.hp / h.max * 3) < b) this.emit('heroStage', { h });
  }
  blast(x, r, dmg, splash, power) {
    this.emit('blast', { x, r, power });
    for (const f of [...this.foes]) {
      if (f.dead) continue; const dx = Math.abs(f.x - x), dr = Math.abs(f.r - r), big = FOES[f.k].big ? .35 : 0;
      if (dr === 0 && dx < 1.0 + big) { this.hit(f, dmg, 'bomb'); this.knock(f, .12); }
      else if (dr === 1 && dx < .95 + big) this.hit(f, splash, 'bomb');
    }
  }
  knock(f, d) { if (!f.dead) f.push += FOES[f.k].big ? d * .2 : d; }
  target(r, x, range) { let b = null; for (const f of this.foes) if (f.r === r && !f.dead && f.under <= 0 && f.x > x - .15 && f.x < Math.min(9.35, x + (range || 99)) && (!b || f.x < b.x)) b = f; return b; }

  // ---------- one tick ----------
  step(dt) {
    if (this.state === 'lost') { for (const f of this.foes) f.t += dt; return; }
    if (this.state === 'won') { for (const h of this.heroes) h.t += dt; this.stepShots(dt); return; }
    if (!this.hold) this.t += dt;
    for (const k in this.cd) this.cd[k] = Math.max(0, this.cd[k] - dt);
    // sky glints
    this.skyT -= dt;
    if (this.skyT <= 0) { this.skyT = this.L.sky * (.85 + this.rand() * .3); this.gem(.6 + this.rand() * 7.6, .5 + this.rand() * 4, GEM); }
    for (const g of [...this.gems]) { g.t += dt; if (g.t > g.fall + 9) { this.gems.splice(this.gems.indexOf(g), 1); this.emit('fade', { g }); } }
    this.stepWaves(); 
    for (const h of [...this.heroes]) if (!h.gone) this.stepHero(h, dt);
    this.stepShots(dt);
    for (const f of [...this.foes]) if (!f.dead) this.stepFoe(f, dt);
    this.stepEggs(dt);
    this.foes = this.foes.filter(f => !f.dead);
    if (this.state === 'play' && !this.L.siege && this.wi >= this.waves.length && !this.queue.length && !this.foes.length) this.win();
  }
  win() {
    this.state = 'won'; const eggs = this.eggs.filter(e => e.state === 'ready').length;
    this.bonusEggs = eggs * 400; this.bonusBirds = Math.max(0, 1000 - this.lost * 100); this.bonusGlints = Math.min(1000, this.glints);
    this.killScore = this.score; this.score += this.bonusEggs + this.bonusBirds + this.bonusGlints;
    this.eggsLeft = eggs; this.stars = eggs === 5 && this.lost <= this.L.stars.lost ? 3 : eggs >= 3 && this.lost <= this.L.stars.lost * 2 + 2 ? 2 : 1;
    this.emit('win', {});
  }
  siegeWave() {
    const n = ++this.waveNo, big = n % 5 === 0; let bud = (1.5 + n * .85) * (big ? 1.7 : 1), s = '';
    const pool = [['g',1],['g',1]]; if (n > 2) pool.push(['d',1]); if (n > 3) pool.push(['c',2.2]); if (n > 5) pool.push(['k',1.7]); if (n > 7) pool.push(['m',2.2]);
    if (n % 15 === 0) { s += 'B'.repeat(n / 15 | 0); bud *= .7; }
    while (bud > 0 && s.length < 34) { const p = pool[this.rand() * pool.length | 0]; s += p[0]; bud -= p[1]; }
    return w(this.siegeT, s, { big, burrow:big ? 'gg' : null });
  }
  stepWaves() {
    if (this.L.siege && !this.nextSiege) { this.nextSiege = this.siegeWave(); }
    const wv = this.L.siege ? this.nextSiege : this.waves[this.wi];
    if (wv && wv.big && this.warned !== wv && this.t > wv.t - 5) { this.warned = wv; this.emit('warn', { final:!!wv.final, boss:wv.foes.includes('boss') }); }
    if (wv && this.t >= wv.t) {
      this.wi++; if (this.L.siege) { this.nextSiege = null; this.siegeT += wv.big ? 19 : 12.5; this.score += 100; }
      if (wv.big) this.emit('bigwave', { final:!!wv.final });
      wv.foes.forEach((k, i) => this.queue.push({ t:this.t + (k === 'boss' ? 1.5 : i * (wv.big ? .75 : 1.3) + this.rand() * .5), k, r:k === 'boss' ? 2 : wv.lanes ? wv.lanes[i] : this.lane() }));
      if (wv.burrow) (this.L.tiles.burrow || []).forEach(([r, c], i) => { if (!wv.burrow[i]) return;
        this.queue.push({ t:this.t + 5 + i * .7, k:KEY[wv.burrow[i]], r, c }); this.emit('rumble', { r, c }); });
    }
    for (const q of [...this.queue]) if (this.t >= q.t) {
      this.queue.splice(this.queue.indexOf(q), 1);
      if (q.c != null) { if (this.grid[q.r][q.c]) { this.emit('plugged', q); this.spawn(q.k, q.r, 9.75); } else this.spawn(q.k, q.r, q.c + .5, true); }
      else this.spawn(q.k, q.r, 9.75 + this.rand() * .35);
    }
  }
  stepHero(h, dt) {
    const d = HEROES[h.k]; h.t += dt; h.hurt += dt;
    if (h.stun > 0) { h.stun -= dt; return; }
    if (h.pow >= 0) return this.stepPower(h, dt);
    if (h.charge < 1) { h.charge = Math.min(1, h.charge + dt / d.charge); if (h.charge >= 1) this.emit('ready', { h }); }
    const rate = h.perch ? 1.4 : 1;
    if (h.k === 'pocket') { h.next -= dt * rate; if (h.next <= 0) { h.next = d.every; h.atk = 0; h.fired = true; this.gem(h.x + (this.rand() - .5) * .5, h.r + .72, GEM, h); } if (h.atk >= 0 && (h.atk += dt) > .8) h.atk = -1; return; }
    if (h.k === 'mortimer') return;
    h.next -= dt * rate;
    if (h.atk < 0 && h.next <= 0) { const f = this.target(h.r, h.x + (h.k === 'gulp' ? .3 : 0), d.range); if (f) { h.atk = 0; h.fired = false; h.next = d.every; } }
    if (h.atk >= 0) {
      h.atk += dt * rate;
      const at = h.k === 'quill' ? .16 : h.k === 'aria' ? .3 : .55;
      if (!h.fired && h.atk >= at) {
        h.fired = true; h.n++;
        if (h.k === 'quill') { const heavy = h.n % 4 === 0; this.shots.push({ id:this.id++, k:'dart', x:h.x + .3, r:h.r, v:8.5, dmg:heavy ? d.dmg * 2 : d.dmg, heavy, t:0 }); this.emit('shoot', { h, heavy }); }
        else if (h.k === 'aria') { this.shots.push({ id:this.id++, k:'song', x:h.x + .3, x1:h.x + d.range, r:h.r, v:5, dmg:d.dmg, hit:new Set(), t:0 }); this.emit('sing', { h }); }
        else { const f = this.target(h.r, h.x + .3); this.lob(h, f ? f.x - this.lead(f, 1.05) : Math.min(8.5, h.x + 4), h.r, d.dmg, d.splash); }
      }
      if (h.atk > (h.k === 'gulp' ? 1.2 : h.k === 'aria' ? 1 : .5)) h.atk = -1;
    }
  }
  lead(f, T) { return f.eat || f.sleep > 0 ? 0 : this.speed(f) * T; }
  lob(h, x, r, dmg, splash, power, T) { T = T || 1.05; const s = { id:this.id++, k:'bomb', x0:h.x + .35, r0:h.r, x:h.x, tx:Math.max(.2, x), r, T, t:0, dmg, splash, power };
    this.shots.push(s); this.emit('lob', { h, s }); for (const f of this.foes) if (Math.abs(f.r - r) <= 1 && Math.abs(f.x - x) < 1.2) f.fear = T + .1; }
  stepPower(h, dt) {
    h.pow += dt;
    if (h.k === 'pocket') { while (h.pdone < 2 && h.pow > .35 + h.pdone * .13) { h.pdone++; this.gem(Math.max(.3, Math.min(8.7, h.x - .9 + h.pdone * .6)), Math.min(4.8, h.r + .5 + (h.pdone % 2) * .35), GEM, h); } if (h.pow > 1.2) h.pow = -1; }
    else if (h.k === 'mortimer') {
      if (!h.pdone && h.pow > .45) { h.pdone = 1; h.hp = h.max; this.emit('clap', { h });
        for (const f of this.foes) if (Math.abs(f.r - h.r) <= 1 && Math.abs(f.x - h.x) < 2.8 && f.under <= 0) { this.hit(f, 30, 'clap'); this.knock(f, 1.4); f.stun = Math.max(f.stun, FOES[f.k].big ? .6 : 1.4); f.eat = null; } }
      if (h.pow > 1.1) h.pow = -1;
    } else if (h.k === 'aria') {
      if (!h.pdone && h.pow > .5) { h.pdone = 1; this.emit('lullaby', { h }); for (const f of this.foes) if (Math.abs(f.r - h.r) <= 1 && f.under <= 0) f.sleep = Math.max(f.sleep, FOES[f.k].big ? 2.5 : 6); }
      if (h.pow > 1.6) h.pow = -1;
    } else if (h.k === 'gulp') {
      while (h.pdone < 7 && h.pow > .5 + h.pdone * .16) {
        const n = h.pdone++; const c = this.foes.filter(f => !f.dead && f.under <= 0 && f.x < 9.6).sort((a, b) => (b.hp + b.armor) - (a.hp + a.armor));
        const f = c.length ? c[n % Math.min(c.length, 7)] : null;
        this.lob(h, f ? f.x - this.lead(f, 1.2) : 4 + this.rand() * 4.5, f ? f.r : this.rand() * 5 | 0, 120, 60, true, 1.2);
      }
      if (h.pow > 2.1) h.pow = -1;
    } else if (h.k === 'quill') {
      const v = h.dive;
      if (h.pow > .38 && v.phase === 0) { v.phase = 1; this.emit('dive', { h }); }
      if (v.phase === 1) { v.x += 15 * dt;
        for (const f of this.foes) if (f.r === h.r && !v.hit.has(f.id) && f.under <= 0 && f.x < v.x + .4 && f.x > h.x - .5) { v.hit.add(f.id); this.hit(f, 170, 'dive'); this.knock(f, .35); }
        if (v.x > 10.6) { v.phase = 2; v.at = h.pow; } }
      if (v.phase === 2 && h.pow > v.at + .55) { h.pow = -1; h.dive = null; this.emit('land', { h }); }
      if (v.phase === 0) for (const f of this.foes) if (f.r === h.r && f.x > h.x) f.fear = .9;
    }
  }
  stepShots(dt) {
    for (const s of [...this.shots]) {
      s.t += dt; let gone = false;
      if (s.k === 'bomb') { const u = Math.min(1, s.t / s.T); s.x = s.x0 + (s.tx - s.x0) * u; if (u >= 1) { this.blast(s.tx, s.r, s.dmg, s.splash, s.power); gone = true; } }
      else { const px = s.x; s.x += s.v * dt;
        if (s.k === 'dart') { let b = null; for (const f of this.foes) if (!f.dead && f.r === s.r && f.under <= 0 && f.x + .3 > px && f.x - FOES[f.k].w * .6 < s.x && (!b || f.x < b.x)) b = f;
          if (b) { this.hit(b, s.dmg, 'dart'); this.emit('dartHit', { f:b, s }); if (s.heavy) this.knock(b, .1); gone = true; } else if (s.x > 10.4) gone = true; }
        else { for (const f of this.foes) if (!f.dead && f.r === s.r && f.under <= 0 && !s.hit.has(f.id) && f.x < s.x + .2 && f.x > px - .5) { s.hit.add(f.id); f.slow = 3.4; this.hit(f, s.dmg, 'song'); } if (s.x > s.x1) gone = true; }
      }
      if (gone) this.shots.splice(this.shots.indexOf(s), 1);
    }
  }
  speed(f) { const big = FOES[f.k].big; return f.sp * (f.haste > 0 ? 1.55 : 1) * (f.slow > 0 ? (big ? .72 : .44) : 1); }
  stepFoe(f, dt) {
    const d = FOES[f.k]; f.t += dt; f.hurt += dt; f.fear = Math.max(0, f.fear - dt); f.slow = Math.max(0, f.slow - dt); f.haste = Math.max(0, f.haste - dt);
    if (f.push > 0) { const p = Math.min(f.push, dt * 6 * Math.max(.15, f.push)); f.push -= p; if (f.push < .004) f.push = 0; f.x = Math.min(9.9, f.x + p); }
    if (f.rise > 0) { f.rise = Math.max(0, f.rise - dt * 1.1); return; }
    if (f.sleep > 0) { f.sleep -= dt; f.eat = null; if (f.slam >= 0) f.slam = -1; return; }
    if (f.stun > 0) { f.stun -= dt; f.eat = null; return; }
    if (f.under > 0) { const s = 1.0 * dt; f.x -= s; f.under -= s; f.walk += dt * 4; if (f.under <= 0) { f.under = 0; f.stun = .45; this.emit('surface', { f }); } return; }
    if (f.k === 'drum') for (const o of this.foes) if (o !== f && Math.abs(o.r - f.r) <= 1 && Math.abs(o.x - f.x) < d.aura && o.k !== 'boss') o.haste = .3;
    // what is in front?
    let h = null; for (const o of this.heroes) if (o.r === f.r && f.x - o.x < d.w + .3 && f.x - o.x > -.35 && (!h || o.x > h.x)) h = o;
    if (f.k === 'boss') return this.stepBoss(f, h, dt);
    if (h && f.k === 'cork' && !f.dug && f.slow <= 0) { f.dug = true; f.under = f.x - (h.x - .85); f.eat = null; this.emit('dig', { f }); return; }
    f.eat = h;
    if (h) { f.bite += dt * (f.slow > 0 ? .6 : 1) * (f.haste > 0 ? 1.25 : 1); if (f.bite >= .5) { f.bite -= .5; this.hurtHero(h, d.dps * .5); this.emit('bite', { f, h }); } }
    else { const s = this.speed(f) * dt; f.x -= s; f.walk += s * 13 / (f.k === 'dash' ? 1.6 : 1); }
    this.checkGate(f);
  }
  stepBoss(f, h, dt) {
    f.slamCd -= dt * (f.slow > 0 ? .65 : 1);
    if (f.slam >= 0) { const p = f.slam; f.slam += dt * (f.slow > 0 ? .65 : 1); if (p < 1.25 && f.slam >= 1.25) { this.emit('slam', { f }); const o = f.eat; if (o && !o.gone) this.hurtHero(o, 900); } if (f.slam > 1.9) { f.slam = -1; f.slamCd = 1.6; f.eat = null; } return; }
    if (h) { f.eat = h; if (f.slamCd <= 0) { f.slam = 0; this.emit('windup', { f }); } }
    else { f.eat = null; const s = this.speed(f) * dt; f.x -= s; f.walk += s * 9; }
    this.checkGate(f);
  }
  checkGate(f) {
    const e = this.eggs[f.r];
    if (e.state === 'ready' && f.x < -.02) { e.state = 'rolling'; this.emit('egg', { r:f.r }); }
    else if (e.state === 'gone' && f.x < -.75 && this.state === 'play') { this.state = 'lost'; this.loser = f; this.emit('lose', { f }); }
  }
  stepEggs(dt) { this.eggs.forEach((e, r) => { if (e.state !== 'rolling') return; e.v = Math.min(8, (e.v || 1.5) + dt * 12); e.x += e.v * dt;
    for (const f of this.foes) if (f.r === r && !f.dead && f.x < e.x + .5) {
      // Gnarl is too big to flatten from afar: the egg takes half his health, or all of it at the gate
      if (f.k === 'boss' && e.x > 1.5) { if (!f.egged) { f.egged = true; this.hit(f, f.max * .5, 'egg'); } } else this.kill(f, 'egg'); } if (e.x > 11) { e.state = 'gone'; this.emit('eggGone', { r }); } }); }
}
const api = { ROWS, COLS, HEROES, HERO_ORDER, FOES, FOE_ORDER, LEVELS, SIEGE, Sim, GEM };
if (typeof module !== 'undefined') module.exports = api; else Object.assign(root, api);
})(typeof window !== 'undefined' ? window : globalThis);
