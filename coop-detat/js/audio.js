/* All sound is synthesised here: effects and three original tunes. */
(function (root) {
'use strict';
let ac, master, sfxBus, musBus, noiseBuf, song = null, step = 0, nextT = 0, timer = 0, heat = 0, last = {}, mul = 1; const vol = { sfx:.8, music:.6 };
const now = () => ac.currentTime;
function init(ctx) { if (ac) { if (ac.state === 'suspended') ac.resume(); return; } const AC = root.AudioContext || root.webkitAudioContext; if (!ctx && !AC) return; ac = ctx || new AC();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 9; comp.attack.value = .002; comp.release.value = .2; master = ac.createGain(); master.gain.value = 2.4; master.connect(comp); comp.connect(ac.destination);
  sfxBus = ac.createGain(); musBus = ac.createGain(); sfxBus.connect(master); musBus.connect(master); setVol();
  noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; if (!ctx) timer = setInterval(sched, 60); }
function setVol() { if (!ac) return; sfxBus.gain.value = vol.sfx * vol.sfx; musBus.gain.value = vol.music * vol.music * .55; }
/* one voice: f start freq, f2 end freq, d length, g gain, type, a attack, lp lowpass, vib */
function tone(o, bus) { const t = o.t === undefined ? now() + (o.w || 0) : o.t, os = ac.createOscillator(), g = ac.createGain(); os.type = o.type || 'sine'; os.frequency.setValueAtTime(Math.max(20, o.f), t); if (o.f2) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + (o.fd || o.d));
  const a = o.a || .004; g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.g * (bus ? 1 : mul), t + a); if (o.hold) g.gain.setValueAtTime(o.g * (bus ? 1 : mul), t + a + o.hold); g.gain.exponentialRampToValueAtTime(.0001, t + o.d + (o.hold || 0)); let n = os;
  if (o.lp) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lp2) f.frequency.exponentialRampToValueAtTime(o.lp2, t + o.d); os.connect(f); n = f; }
  if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 6; lg.gain.value = o.f * o.vib; l.connect(lg); lg.connect(os.frequency); l.start(t); l.stop(t + o.d + (o.hold || 0) + .05); }
  n.connect(g); g.connect(bus || sfxBus); os.start(t); os.stop(t + o.d + (o.hold || 0) + .05); }
function noise(o, bus) { const t = o.t === undefined ? now() + (o.w || 0) : o.t, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; f.type = o.type || 'bandpass'; f.Q.value = o.q || 1; f.frequency.setValueAtTime(o.f, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + o.d);
  g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(o.g * (bus ? 1 : mul), t + (o.a || .003)); g.gain.exponentialRampToValueAtTime(.0001, t + o.d); s.connect(f); f.connect(g); g.connect(bus || sfxBus); s.start(t, Math.random() * .8); s.stop(t + o.d + .05); }
const r = (a, b) => a + Math.random() * (b - a);
const FX = {
  click() { tone({ f:620, f2:880, d:.06, g:.18, type:'triangle' }); }, hover() { tone({ f:900, d:.03, g:.05, type:'sine' }); },
  deny() { tone({ f:210, f2:160, d:.14, g:.2, type:'square', lp:900 }); tone({ f:180, f2:130, d:.16, g:.2, type:'square', lp:900, w:.09 }); },
  pick() { tone({ f:440, f2:700, d:.09, g:.2, type:'triangle' }); noise({ f:3000, d:.05, g:.08 }); },
  place() { tone({ f:190, f2:62, d:.2, g:.6 }); noise({ f:700, f2:200, d:.14, g:.35, q:.7 }); tone({ f:1250, f2:2100, d:.09, g:.13, w:.07 }); tone({ f:1500, f2:2500, d:.1, g:.12, w:.16 }); },
  remove() { tone({ f:1900, f2:2500, d:.12, g:.16, vib:.03 }); tone({ f:2400, f2:1700, d:.18, g:.14, w:.12, vib:.03 }); },
  shoot() { const p = r(.92, 1.1); noise({ f:2600 * p, f2:900, d:.09, g:.2, q:1.4 }); tone({ f:760 * p, f2:380, d:.07, g:.1, type:'triangle' }); },
  heavy() { noise({ f:3400, f2:700, d:.15, g:.34, q:1.2 }); tone({ f:980, f2:330, d:.13, g:.2, type:'sawtooth', lp:2600 }); },
  hit() { const p = r(.88, 1.14); tone({ f:270 * p, f2:90, d:.09, g:.4, type:'triangle' }); noise({ f:1500 * p, f2:500, d:.07, g:.32, q:.9 }); },
  hitBig() { tone({ f:210, f2:52, d:.18, g:.65 }); noise({ f:1300, f2:300, d:.14, g:.5, q:.7 }); noise({ f:4200, d:.04, g:.25 }); },
  clank() { const p = r(.93, 1.09); for (const [f, g] of [[1130, .13], [1720, .1], [2630, .07]]) tone({ f:f * p, d:.16, g, type:'square', lp:5200 }); noise({ f:3800, d:.04, g:.25 }); },
  tinOff() { for (let i = 0; i < 5; i++) { tone({ f:r(800, 2400), d:.22, g:.13, type:'square', lp:5000, w:i * .07 }); noise({ f:3400, d:.05, g:.24, w:i * .07 }); } },
  chew() { noise({ f:r(1500, 2300), f2:600, d:.07, g:.26, q:2.2 }); noise({ f:r(1100, 1700), f2:500, d:.06, g:.2, q:2.2, w:.07 }); },
  snap() { noise({ f:2400, f2:800, d:.08, g:.4, q:1.5 }); tone({ f:420, f2:130, d:.09, g:.25, type:'square', lp:1500 }); },
  die() { const p = r(.9, 1.15); tone({ f:520 * p, f2:120, d:.32, g:.2, type:'sawtooth', lp:1500 }); for (let i = 0; i < 4; i++) noise({ f:r(1200, 2400), d:.045, g:.36, q:2, w:.14 + i * .05 }); },
  collect(n) { const s = [0, 2, 4, 7, 9, 12, 14, 16][Math.min(7, n || 0)], f = 784 * 2 ** (s / 12); tone({ f, d:.16, g:.17, type:'triangle' }); tone({ f:f * 1.5, d:.26, g:.13, w:.05 }); tone({ f:f * 3, d:.2, g:.05, w:.05 }); },
  gem() { tone({ f:1400, f2:1900, d:.14, g:.07 }); }, ready() { tone({ f:880, d:.14, g:.12, type:'triangle' }); tone({ f:1175, d:.14, g:.12, type:'triangle', w:.08 }); tone({ f:1760, d:.3, g:.12, type:'triangle', w:.16 }); },
  power() { tone({ f:220, f2:880, d:.3, g:.24, type:'sawtooth', lp:2400 }); noise({ f:600, f2:4200, d:.32, g:.26, q:1.5 }); },
  dive() { noise({ f:900, f2:6500, d:.45, g:.7, q:1.1 }); tone({ f:300, f2:1500, d:.4, g:.24, type:'sawtooth', lp:3600 }); tone({ f:95, f2:45, d:.5, g:.6 }); for (let i = 0; i < 9; i++) tone({ f:2300, f2:1700, d:.035, g:.1, type:'square', lp:4000, w:i * .042 }); },
  clap() { for (let i = 0; i < 9; i++) { noise({ f:900, d:.05, g:.6, q:1.4, w:i * .055 }); tone({ f:300, f2:120, d:.05, g:.35, type:'square', lp:1400, w:i * .055 }); } tone({ f:90, f2:36, d:.6, g:.8 }); },
  sing() { const b = [523, 587, 659, 784][Math.random() * 4 | 0]; tone({ f:b, f2:b * 1.25, d:.34, g:.11, vib:.018, a:.04 }); tone({ f:b * 1.5, d:.3, g:.05, vib:.018, a:.05, w:.05 }); },
  lullaby() { [784, 659, 523, 659, 784, 659, 523, 392].forEach((f, i) => { tone({ f, d:.5, g:.14, w:i * .16, a:.03, vib:.014 }); tone({ f:f / 2, d:.5, g:.08, w:i * .16, a:.03, type:'triangle' }); }); },
  lob() { tone({ f:130, f2:64, d:.18, g:.5 }); noise({ f:500, f2:1200, d:.12, g:.28, q:1 }); tone({ f:1300, f2:500, d:.75, g:.035, w:.15 }); },
  boom() { tone({ f:130, f2:30, d:.5, g:.95 }); noise({ f:1800, f2:120, d:.45, g:.85, type:'lowpass' }); noise({ f:3600, d:.05, g:.4 }); },
  egg() { tone({ f:62, f2:92, d:1.1, g:.6, type:'triangle' }); for (let i = 0; i < 13; i++) noise({ f:240 + i * 16, d:.07, g:.5, w:i * .085, q:1.2 }); [523, 659, 784, 1047].forEach((f, i) => tone({ f, d:.12, g:.14, type:'square', lp:2600, w:i * .06 })); },
  heroDead() { tone({ f:900, f2:280, d:.32, g:.28, type:'sawtooth', lp:2000 }); noise({ f:900, f2:300, d:.22, g:.3 }); }, dig() { for (let i = 0; i < 7; i++) noise({ f:r(260, 520), d:.09, g:.45, w:i * .07, q:1.2 }); },
  warn() { for (let i = 0; i < 3; i++) for (const m of [1, 1.5]) tone({ f:233 * m, f2:277 * m, fd:.2, d:.3, hold:.22, g:.15, type:'sawtooth', lp:1500, a:.05, w:i * .62 }); tone({ f:58, d:1.8, g:.5 }); },
  slam() { tone({ f:85, f2:24, d:.7, g:1 }); noise({ f:900, f2:90, d:.5, g:.9, type:'lowpass' }); }, rage() { tone({ f:170, f2:70, d:.9, g:.5, type:'sawtooth', lp:900, vib:.06 }); tone({ f:128, f2:52, d:.9, g:.5, type:'sawtooth', lp:700, vib:.05 }); },
  windup() { tone({ f:90, f2:240, d:.9, g:.24, type:'sawtooth', lp:800 }); },
  win() { [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => { const w = [0, .13, .26, .39, .6, .73, .88][i]; tone({ f, d:i > 5 ? 1.2 : .28, g:.2, type:'triangle', w }); tone({ f:f / 2, d:.3, g:.12, type:'sawtooth', lp:1700, w }); }); },
  lose() { [392, 370, 349, 262].forEach((f, i) => { tone({ f, d:i === 3 ? 1.3 : .36, g:.22, type:'sawtooth', lp:1000, w:i * .34, vib:.012 }); tone({ f:f / 2, d:.5, g:.24, type:'triangle', w:i * .34 }); }); },
  star(n) { const f = [784, 988, 1319][n]; tone({ f, d:.5, g:.22, type:'triangle' }); tone({ f:f * 2, d:.6, g:.1, w:.03 }); noise({ f:5000, d:.14, g:.14 }); }, squash() { tone({ f:240, f2:60, d:.14, g:.4 }); noise({ f:800, f2:250, d:.13, g:.4, q:.8 }); },
};
const BOOST = { hit:2.6, shoot:2, heavy:2.4, click:3, hover:2, pick:2.6, chew:2.8, clank:2, die:2, place:1.9, heroDead:2.2, squash:2.2, snap:2.2, power:1.9, lob:1.8, dig:1.8, hitBig:1.8, gem:1.6, collect:1.6, ready:1.4, sing:1.3, clap:1, warn:.9, slam:1, windup:1.6, deny:1.4 };
const GAP = { hit:.035, clank:.05, shoot:.03, chew:.09, sing:.12, boom:.05, hitBig:.05, die:.04, gem:.05, squash:.06 };
function sfx(n, a) { if (!ac || !vol.sfx) return; const t = now(); if (last[n] !== undefined && t - last[n] < (GAP[n] || .02)) return; last[n] = t; mul = BOOST[n] || 1.2; FX[n](a); mul = 1; }

// ---------- music. Notes per eighth, '.' rest, '-' hold. 8 bars, then an 8 bar answer. ----------
const N = { C:0, D:2, E:4, F:5, G:7, A:9, B:11 }; const hz = s => { let i = N[s[0]], k = 1; if (s[1] === '#') { i++; k++; } if (s[1] === 'b') { i--; k++; } return 440 * 2 ** ((i - 9) / 12 + (+s[k] - 4)); };
const SONGS = {
  dawn:{ bpm:108, chords:['C E G','A C E','F A C','G B D','C E G','E G B','F A C','G B D','A C E','E G B','F A C','C E G','D F A','F A C','G B D','G B D'], lead:
    'E5 . G5 . C6 - B5 G5 | A5 - . E5 G5 . E5 . | F5 . A5 . C6 . A5 F5 | G5 - - . D5 E5 F5 . | E5 . G5 . C6 - D6 C6 | B5 - . G5 E5 . G5 . | A5 . C6 A5 F5 . D5 . | G5 - - - . . . . | C6 . C6 B5 A5 . E5 . | G5 . G5 F#5 E5 - . . | A5 . A5 G5 F5 . A5 . | G5 - E5 - C5 - . . | D5 . F5 . A5 . D6 . | C6 . A5 . F5 . A5 . | B5 . D6 . G5 . B5 . | D6 - - - . . . .' },
  marsh:{ bpm:94, chords:['D F A','G B D','D F A','C E G','D F A','F A C','G B D','A C E','Bb3 D F','F A C','C E G','D F A','Bb3 D F','F A C','G B D','A C# E'], lead:
    'D5 . . F5 A5 . G5 F5 | G5 - . D5 . B4 D5 . | D5 . . F5 A5 . C6 A5 | G5 - - E5 . C5 . . | D5 . F5 . A5 . D6 . | C6 - A5 . F5 . A5 . | B5 . G5 . D5 . G5 . | A5 - - - . . . . | F5 . D5 . F5 . Bb5 . | A5 - F5 . C5 . F5 . | G5 . E5 . G5 . C6 . | A5 - - . F5 . D5 . | F5 . G5 . Bb5 . D6 . | C6 - A5 . F5 . A5 . | G5 . B5 . D6 . B5 . | C#6 - - - A5 . . .' },
  moon:{ bpm:118, chords:['A C E','A C E','F A C','E G# B','A C E','D F A','E G# B','A C E','F A C','C E G','G B D','A C E','F A C','D F A','E G# B','E G# B'], lead:
    'A4 . C5 . E5 . A5 . | G#5 . A5 . E5 - . . | F5 . E5 . C5 . A4 . | B4 - - . G#4 . B4 . | A4 . C5 . E5 . A5 . | F5 . A5 . D6 - C6 . | B5 . G#5 . E5 . B5 . | A5 - - - . . . . | C6 . A5 . F5 . A5 . | G5 . E5 . C5 . E5 . | D5 . G5 . B5 . D6 . | C6 - B5 . A5 - . . | A5 . F5 . C5 . F5 . | A5 . F5 . D5 . F5 . | G#5 . B5 . E5 . G#5 . | B5 - - - E5 . E5 .' },
};
for (const k in SONGS) { const s = SONGS[k]; s.lead = s.lead.split('|').flatMap(b => b.trim().split(/\s+/)); s.ch = s.chords.map(c => c.split(' ').map((n, i) => { const m = n.match(/^([A-G][#b]?)(\d?)$/); return hz(m[1] + (m[2] || 4)); })); }
function drum(k, t, g) { if (k === 'k') tone({ t, f:130, f2:42, d:.16, g:.7 * g }, musBus); else if (k === 's') { noise({ t, f:1900, d:.12, g:.4 * g, q:.7 }, musBus); tone({ t, f:210, f2:150, d:.08, g:.22 * g }, musBus); } else if (k === 'h') noise({ t, f:8000, d:.035, g:.14 * g, q:1 }, musBus); else tone({ t, f:1050, f2:900, d:.05, g:.12 * g, type:'triangle' }, musBus); }
function playStep(S, i, t, h) { const bar = (i >> 3) % 16, b = i % 8, ch = S.ch[bar], e = 30 / S.bpm, n = S.lead[i % S.lead.length];
  if (b === 0 || b === 4 || (h > 1 && b === 6)) tone({ t, f:ch[b === 4 ? 2 : 0] / (ch[b === 4 ? 2 : 0] > 330 ? 4 : 2), d:e * 2.4, g:.42, type:'triangle', lp:700 }, musBus);
  if (h > 1 && b % 2) tone({ t, f:ch[0] / 2, d:e * .7, g:.2, type:'sawtooth', lp:420 }, musBus);
  const arp = [0, 1, 2, 1, 0, 2, 1, 2][b]; tone({ t, f:ch[arp] * (b % 4 === 3 ? 2 : 1), d:.3, g:.12, type:'triangle', lp:2600, lp2:500 }, musBus);
  if (n !== '.' && n !== '-') { let k = 1; while (S.lead[(i + k) % S.lead.length] === '-') k++; const f = hz(n); tone({ t, f, d:e * k * 1.1, hold:e * (k - 1) * .5, g:.15, a:.02, vib:.008, type:'sine' }, musBus); tone({ t, f:f * 2, d:.12, g:.03, type:'triangle' }, musBus); if (h > 1) tone({ t, f:f / 2, d:e * k * .9, g:.1, a:.02, type:'sawtooth', lp:1300 }, musBus); }
  if (b % 4 === 2) drum('w', t, .8); if (h > 0) { if (b === 0 || b === 4) drum('k', t, .7); if (b === 2 || b === 6) drum('s', t, .45); drum('h', t, b % 2 ? .6 : 1); } if (h > 1) { if (b === 3 || b === 7) drum('k', t, .6); drum('h', t + e / 2, .8); if (bar % 4 === 3 && b > 4) drum('s', t + e / 2, .4); } }
function sched() { if (!song || !ac || ac.state !== 'running') return; const S = SONGS[song]; if (nextT < now() - .5) nextT = now() + .05; while (nextT < now() + .2) { playStep(S, step++, nextT, heat); nextT += 30 / S.bpm; } }
root.Sound = { BOOST, _mul:v => { mul = v; }, init, sfx, vol, setVol, FX, SONGS, music(n) { if (n === song) return; song = n; step = 0; nextT = ac ? now() + .1 : 0; heat = 0; }, heat(h) { heat = h; }, _render(ctx, name, secs, h) { init(ctx); const S = SONGS[name]; let t = .05, i = 0; while (t < secs) { playStep(S, i++, t, h); t += 30 / S.bpm; } }, _init:init };
})(window);
