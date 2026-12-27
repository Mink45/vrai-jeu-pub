// Partie, armée, sons, sauvegarde et menus.
(() => {
  const $ = id => document.getElementById(id);
  if (!window.THREE || !Scene3) { $('err').hidden = false; return; }
  const S = Scene3, L = Logic, RW = S.RW, { put, label, burst } = S;
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const fmt = n => n < 10000 ? String(n) : (n / 1000).toFixed(1).replace('.', ',') + 'k';

  // ---------- sauvegarde, gardée sur l'appareil ----------
  const save = { lvl: 1, stars: {}, earned: 0, up: [0, 0, 0, 0], skins: ['bleu'], skin: 'bleu', wave: 0, mute: false, tir: { lvl: 1, stars: {}, wave: 0 }, game: 'course', ferme: { cur: 0, open: 1, ex: 1, f: [] }, mont: { cur: 0, open: 1, f: [] } };
  const GAMES = ['course', 'tir', 'ferme', 'mont'], farmOpen = i => i < 8 ? i < save.ferme.open : i - 8 < save.ferme.ex;
  function pickUp(o) { if (save.skins.includes(o.skin)) save.skin = o.skin; save.mute = !!o.mute; if (GAMES.includes(o.game)) save.game = o.game; const c = num((o.ferme || {}).cur, 0), d = num((o.mont || {}).cur, 0); if (c < 11 && farmOpen(c)) save.ferme.cur = c; if (d < save.mont.open) save.mont.cur = d; }
  const KEY = 'vrai-jeu-pub', num = (v, d) => Number.isFinite(v) && v >= 0 ? Math.floor(v) : d;
  function mergeSave(o) {
    if (!o || typeof o !== 'object') return;
    save.earned = Math.max(save.earned, num(o.earned, 0));
    for (const [a, b] of [[save, o], [save.tir, o.tir || {}]]) {
      a.lvl = Math.max(a.lvl, num(b.lvl, 1)); a.wave = Math.max(a.wave, num(b.wave, 0));
      for (const k in b.stars || {}) if (/^\d+$/.test(k)) a.stars[k] = Math.max(a.stars[k] || 0, Math.min(3, num(b.stars[k], 0)));
    }
    const q = o.ferme; if (q && typeof q === 'object') { // pour chaque ferme, on garde la partie la plus avancée
      save.ferme.open = Math.max(save.ferme.open, Math.min(8, num(q.open, 1))); save.ferme.ex = Math.max(save.ferme.ex, Math.min(3, num(q.ex, 1))); (Array.isArray(q.f) ? q.f : []).slice(0, 11).forEach((a, i) => { const b = save.ferme.f[i]; if (a && typeof a === 'object' && (!b || num(a.e, 0) > b.e)) save.ferme.f[i] = { m: num(a.m, 0), e: num(a.e, 0), n: num(a.n, 0), p: num(a.p, 0), d: Array.isArray(a.d) ? a.d.slice(0, 40).map(v => num(v, 0)) : undefined, o: Array.isArray(a.o) ? a.o.slice(0, 3).map(v => (Array.isArray(v) ? v : []).slice(0, 3).map(x => num(x, 0))) : undefined, up: (Array.isArray(a.up) ? a.up : []).map(v => num(v, 0)), c: (Array.isArray(a.c) ? a.c : []).slice(0, 2).map(v => num(v, 0)) }; });
    }
    const w = o.mont; if (w && typeof w === 'object') { save.mont.open = Math.max(save.mont.open, Math.min(4, num(w.open, 1))); (Array.isArray(w.f) ? w.f : []).slice(0, 4).forEach((a, i) => { const b = save.mont.f[i]; if (!a || typeof a !== 'object' || b && num(a.e, 0) <= b.e) return; const c = { c: (Array.isArray(a.c) ? a.c : []).slice(0, 24).map(v => Math.min(11, num(v, 0))) }; for (const k of ['m', 'e', 'w', 'v', 'b', 'd']) c[k] = num(a[k], 0); for (const k of ['h', 'l']) c[k] = Math.max(1, num(a[k], 1)); save.mont.f[i] = c; }); }
    UP.forEach((u, i) => save.up[i] = Math.min(u.max, Math.max(save.up[i], num((o.up || [])[i], 0))));
    for (const k of o.skins || []) if (S.SKINS[k] && !save.skins.includes(k)) save.skins.push(k);
  }
  const UP = [
    { name: 'Renforts, course', max: 15, cost: u => Math.round(60 * 1.32 ** u / 5) * 5, text: u => `Tu pars avec ${10 + u} soldats` },
    { name: 'Butin', max: 8, cost: u => Math.round(90 * 1.5 ** u / 5) * 5, text: u => u ? `+${u * 25} % de pièces` : 'Gagne plus de pièces' },
    { name: 'Escouade, tir', max: 10, cost: u => Math.round(60 * 1.4 ** u / 5) * 5, text: u => `Tu pars avec ${3 + u} tireurs` },
    { name: 'Puissance de feu, tir', max: 10, cost: u => Math.round(80 * 1.4 ** u / 5) * 5, text: u => u ? `+${u * 5} % de dégâts` : 'Tes balles font plus mal' },
  ];
  const PRICE = { bleu: 0, vert: 250, violet: 600, noir: 1200, or: 2500 }, NAMES = { bleu: 'Bleu', vert: 'Vert', violet: 'Violet', noir: 'Noir', or: 'Or' };
  const coins = () => { let s = 0; UP.forEach((u, i) => { for (let k = 0; k < save.up[i]; k++) s += u.cost(k); }); save.skins.forEach(k => s += PRICE[k]); return Math.max(0, save.earned - s); };
  const localSave = () => { native('save', JSON.stringify(save)); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} };
  const prog = () => save.game === 'tir' ? save.tir : save; // progression du jeu choisi
  const start = () => 10 + save.up[0];
  try { const o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o) { mergeSave(o); pickUp(o); } } catch (e) {}
  // Dans l'application iPhone/iPad : copie de la sauvegarde et vibrations, assurées par le code natif.
  const native = (k, v) => { try { webkit.messageHandlers[k].postMessage(v); } catch (e) {} };
  try { if (window.nativeSave) { const o = JSON.parse(window.nativeSave); mergeSave(o); pickUp(o); } } catch (e) {}
  const store = localSave;

  // ---------- sons, synthétisés ----------
  let ac = null, out = null, noise = null, lastPop = 0;
  function wake() {
    try {
      if (!ac) { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; ac = new AC(); out = ac.createGain(); out.gain.value = .35; out.connect(ac.destination); noise = ac.createBuffer(1, ac.sampleRate * .5, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; }
      if (ac.state !== 'running') ac.resume().catch(() => {});
    } catch (e) {}
  }
  function tone(f, t = 0, len = .15, type = 'triangle', vol = .5, to = 0) {
    if (!ac || save.mute) return; const o = ac.createOscillator(), g = ac.createGain(), n = ac.currentTime + t;
    o.type = type; o.frequency.setValueAtTime(f, n); if (to) o.frequency.exponentialRampToValueAtTime(to, n + len); g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + len); o.connect(g).connect(out); o.start(n); o.stop(n + len + .02);
  }
  function hiss(f, len = .12, vol = .5, t = 0) {
    if (!ac || save.mute) return; const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), n = ac.currentTime + t;
    s.buffer = noise; b.type = 'bandpass'; b.frequency.value = f; b.Q.value = 1.2; g.gain.setValueAtTime(vol, n); g.gain.exponentialRampToValueAtTime(.001, n + len); s.connect(b).connect(g).connect(out); s.start(n); s.stop(n + len);
  }
  const snd = { plus: () => tone(880 + Math.random() * 60, 0, .09, 'triangle', .3, 1320),
    good: () => native('haptic', 'light') || [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .055, .2)), bad: () => [330, 262, 196].forEach((f, i) => tone(f, i * .08, .22, 'sawtooth', .22)),
    clash: () => { if (performance.now() - lastPop < 45) return; lastPop = performance.now(); hiss(2500 + Math.random() * 2500, .07, .45); tone(900 + Math.random() * 900, 0, .05, 'square', .07); },
    crash: () => { native('haptic', 'heavy'); hiss(300, .35, 1.3); hiss(1200, .2, .7); tone(120, 0, .3, 'sine', .9, 45); }, tap: () => tone(600, 0, .07, 'sine', .35, 800),
    win: () => native('haptic', 'success') || [523, 523, 523, 698, 880, 1047].forEach((f, i) => tone(f, [0, .12, .24, .36, .52, .68][i], .32, 'triangle', .6)), lose: () => native('haptic', 'error') || [392, 370, 330, 220].forEach((f, i) => tone(f, i * .19, .32, 'triangle', .5)),
    star: i => tone(784 * (1 + i * .25), .1 + i * .15, .25, 'sine', .5), buy: () => { tone(988, 0, .1, 'square', .16); tone(1319, .08, .28, 'square', .16); },
  };

  // ---------- formations ----------
  const GA = 2.399963, SZ = 1.28;
  const vis = (n, cap = 180) => n <= 60 ? n : Math.min(cap, Math.round(60 + (cap - 60) * (1 - Math.exp(-(n - 60) / 260))));
  function shape(m, rxMax) { const s = .62 - .21 * Math.min(1, m / 120), A = m * s * s, rx = Math.min(rxMax, Math.sqrt(A / Math.PI)); return { rx: Math.max(.3, rx), rz: Math.max(.3, A / Math.PI / Math.max(.3, rx)) }; }
  function group(it) {
    const wide = it.wide || it.t === 'boss', m = vis(it.v, it.t === 'boss' ? 230 : wide ? 170 : 110), sh = shape(m, wide ? 3.9 : it.t === 'grey' && !it.lane ? 1.1 : 1.85); Object.assign(it, sh, { cur: it.v, m, u: [] });
    for (let i = 0; i < m; i++) { const r = Math.sqrt((i + .5) / m), a = i * GA; it.u.push({ x: sh.rx * r * Math.cos(a), z: sh.rz * r * Math.sin(a), ph: Math.random() * 6 }); }
  }

  // ---------- état ----------
  let mode = 'home', kind = 'level', lvl = 1, wv = 1, seed = 1, lev = null, items = [], walls = [], time = 0, fight = null, shake = 0, zoom = 1, endT = 0, after = null, paused = false, moved = false, speed = 9, z0 = 0, base = 0;
  let MG = null, FG = null, fsT = 0, fcT = 0; // FG : ferme ouverte
  const TIR = [5, 7, 6, 1, 3, 2, 4]; let SG = null; // SG : partie de tir en cours
  const A = { n: 10, x: 0, tx: 0, p: 0, u: [], rx: 1, rz: 1, side: 0 }, fly = [];

  function setup(k) {
    kind = k; S.clear(); fly.length = 0; items = []; walls = []; fight = null; paused = false; shake = 0; endT = 0; after = null; z0 = 0;
    Object.assign(A, { n: start(), x: 0, tx: 0, p: 0, u: [], side: 0 });
    lev = null; wv = 1; SG = null; FG = null; MG = null; $('boss').hidden = true; $('prog').style.visibility = '';
    if (save.game === 'ferme') { lev = {}; FG = FV.start(save.ferme.cur, save.ferme.f[save.ferme.cur]); return; }
    if (save.game === 'mont') { lev = {}; MG = MV.start(save.mont.cur, save.mont.f[save.mont.cur]); $('mb').dataset.k = ''; return; }
    if (save.game === 'tir') { lev = {}; const G = SV.start({ lv: k === 'level' ? lvl : 1, endless: k === 'endless', seed: k === 'endless' ? (Math.random() * 1e6) | 0 : 0, n: 3 + save.up[2], power: 1 + save.up[3] * .05 }); SG = G; S.theme(k === 'level' ? TIR[Math.floor((lvl - 1) / 3) % TIR.length] : 5); return; } seed = (Math.random() * 1e6) | 0;
    addLevel(k === 'level' ? L.level(lvl, A.n) : L.wave(1, A.n, 0, seed));
    S.theme(k === 'level' ? Math.floor((lvl - 1) / 5) : 0);
    const sh = shape(vis(A.n), 2); A.rx = sh.rx; A.rz = sh.rz; sync(null, true);
  }
  function addLevel(g) { lev = g; g.items.forEach(it => { if (it.t === 'enemy' || it.t === 'grey' || it.t === 'boss') group(it); }); items.push(...g.items); walls.push(...g.walls); S.build(g, kind === 'level'); }

  // Ajuste les soldats affichés au nombre réel. src : d'où arrivent les nouveaux.
  function sync(src, snap) {
    const m = vis(A.n), sh = shape(m, 2);
    while (A.u.length < m) {
      const i = A.u.length, r = Math.sqrt((i + .5) / m), a = i * GA; let x = A.x, z = 0;
      if (src) { x = src.x + (Math.random() - .5) * src.w; z = src.z + (Math.random() - .5) * 1.2; }
      if (snap) { x = A.x + sh.rx * r * Math.cos(a); z = sh.rz * r * Math.sin(a); }
      A.u.push({ x, z, ph: Math.random() * 6, pop: snap ? 1 : 0 });
    }
    while (A.u.length > m) kill(A.u, frontIdx(), S.blue, 0, -A.p, 0);
  }
  const frontIdx = () => { let b = 0; for (let i = 1; i < A.u.length; i++) if (A.u[i].z < A.u[b].z) b = i; return b; };
  function kill(arr, i, m, ox, oz, ry) {
    const u = arr[i]; arr.splice(i, 1); if (!u) return; if (fly.length > 90) fly.shift();
    fly.push({ m, x: ox + u.x, y: 0, z: oz + u.z, vx: (Math.random() - .5) * 5, vy: 4 + Math.random() * 4, vz: (m === S.red ? -1 : 1) * (1 + Math.random() * 4), ry, r: 0, rv: (m === S.red ? 1 : -1) * (5 + Math.random() * 8), life: .75 });
    snd.clash();
  }

  const strips = (it, good) => burst(it.x, 1.4, -it.d, good ? 26 : 12, good ? ['#4fd2ff', '#ffffff', '#ffc62e', '#2563ee'] : ['#e0251b', '#7a1a16'], { w: it.hw * 1.6, up: 6, v: 3 });

  function hit(it) {
    if (it.t === 'gate') {
      const good = it.pos; A.n = L.apply(it, A.n); it.gone = true; it.mesh.visible = false; good ? snd.good() : snd.bad(); strips(it, good); if (!good) shake = .25;
      sync({ x: it.x, z: -it.d + A.p, w: it.hw * 1.6 }); if (A.n <= 0) lose(it);
    } else if (it.t === 'grey') {
      A.n += it.v; it.gone = true; snd.good(); const m = vis(A.n);
      for (const u of it.u) { if (A.u.length >= m) break; A.u.push({ x: it.x + u.x, z: -it.d + A.p + u.z, ph: u.ph, pop: 1 }); }
      burst(it.x, .6, -it.d, 14, ['#ffffff', '#4fd2ff'], { w: 2, up: 5, v: 3 }); sync({ x: it.x, z: -it.d + A.p, w: 1.5 });
    } else if (it.t === 'barrel') {
      const n0 = A.n; A.n = L.apply(it, A.n); it.gone = true; snd.crash(); shake = calm ? 0 : .5;
      if (A.n > 0) { it.mesh.visible = false; burst(it.x, 1.2, -posD(it), 34, ['#a8691f', '#c08433', '#8a5115', '#5c6b80'], { w: 2.4, up: 7, v: 5, sx: .16, sy: .75, sz: .07, life: 1.3 }); }
      sync(); if (A.n <= 0) { it.gone = false; it.roll = true; lose(it, n0); }
    } else { fight = { it, t: 0, a: A.n, e: it.v, loss: Math.min(A.n, it.v), dur: Math.min(it.t === 'boss' ? 2.6 : 1.5, .5 + Math.min(A.n, it.v) / 110) }; }
  }

  // Tonneaux et ennemis avancent à la rencontre de l'armée et se croisent exactement à it.d.
  const posD = it => { const k = it.t === 'barrel' ? .55 : it.t === 'enemy' ? .12 : 0, gap = it.d - A.p; return it.roll ? it.d - (it.rd || 0) : it.d + (gap > 0 ? Math.min(gap, 40) * k * (it.lane && it.t === 'barrel' ? .18 : 1) : 0); };
  const gateX = it => it.move ? Math.sin(time * it.move) * 3 : it.x;

  function step(dt) {
    time += dt; shake = Math.max(0, shake - dt * 1.6);
    if (MG) { if (mode === 'run') { MV.hold.keep(dt); MV.step(dt); if ((fsT += dt) > 5) { fsT = 0; keep(); } } else MV.idle(dt); tail(dt); return; }
    if (FG) { if (mode === 'run') { FV.step(dt); if ((fsT += dt) > 5) { fsT = 0; keep(); } } else FV.idle(dt); tail(dt); return; }
    if (SG) { if (mode === 'run') SV.step(dt); else { if (mode === 'won') SG.p += dt * 5; SV.glide(dt); } A.x = SG.x; A.p = SG.p; tail(dt); return; }
    const run = mode === 'run' && !paused;
    if (run && !fight) {
      A.p += speed * dt; const sh = A;
      const m = Math.max(.2, RW - A.rx * .82 - .2);
      A.tx = Math.max(-m, Math.min(m, A.tx));
      const front = A.p + A.rz * .75, w = walls.find(w => front > w.d0 - .3 && A.p - A.rz < w.d1);
      if (w) { if (w.side == null) w.side = A.x < 0 || (A.x === 0 && A.tx < 0) ? -1 : 1; const lo = Math.min(.65 + sh.rx * .8, 2.6), hi = Math.max(RW - .2 - sh.rx * .82, 2.6); A.side = w.side; A.tx = w.side * Math.max(lo, Math.min(hi, A.tx * w.side)); } else A.side = 0;
      A.wall = w || null;
      A.x += (A.tx - A.x) * (1 - Math.exp(-14 * dt));
      for (const it of items) {
        if (it.done || it.d - A.p > 12) continue;
        if (it.t === 'spikes') { spikes(it); if (A.p > it.d + 6) it.done = true; if (mode !== 'run') return; continue; }
        const c = it.t === 'enemy' || it.t === 'boss' ? it.rz + A.rz + .25 : A.rz * .5 + (it.t === 'barrel' ? 1 : it.t === 'grey' ? it.rz : 0);
        if (A.p < it.d - c) continue; it.done = true;
        const x = it.x = gateX(it), dx = Math.abs(A.x - x);
        const ok = it.side === 0 ? true : it.side ? (it.lane ? (A.side || Math.sign(A.x)) === it.side : (A.x < 0 ? -1 : 1) === it.side)
          : dx < (it.t === 'gate' ? it.hw + A.rx * .3 : it.t === 'grey' ? it.hw + A.rx : it.t === 'enemy' ? (it.rx + A.rx) * .82 : it.hw + A.rx * .75);
        if (ok) { hit(it); if (fight || mode !== 'run') break; }
      }
    }
    if (fight && !paused) battle(dt);
    for (const it of items) if (it.roll) it.rd = (it.rd || 0) + dt * 9;
    // soldats
    const m = vis(A.n), t = shape(Math.max(1, m), 2); A.rx += (t.rx - A.rx) * Math.min(1, dt * 7); A.rz += (t.rz - A.rz) * Math.min(1, dt * 7);
    const k = 1 - Math.exp(-9 * dt), W = A.wall;
    for (let i = 0; i < A.u.length; i++) {
      const u = A.u[i], r = Math.sqrt((i + .5) / A.u.length), a = i * GA; let X = A.x + A.rx * r * Math.cos(a), Z = A.rz * r * Math.sin(a);
      if (fight) { X = A.x * .75 + fight.it.x * .25 + (X - A.x) * 1.12; Z -= Math.min(1.1, fight.t * 2); }
      u.x += (X - u.x) * k; u.z += (Z - u.z) * k; u.pop = Math.min(1, u.pop + dt * 5); const d = A.p - u.z;
      if (W && W.side && d > W.d0 && d < W.d1) u.x = W.side * Math.max(.72, u.x * W.side);
      u.x = Math.max(-RW + .15, Math.min(RW - .15, u.x));
    }
    tail(dt);
    if (mode === 'won' && lev.door) { lev.door.position.y = Math.max(-2.4, lev.door.position.y - dt * 4); A.p += dt * 5; }
  }

  function tail(dt) { // corps projetés, éclats, écran de fin différé
    for (let i = fly.length - 1; i >= 0; i--) { const f = fly[i]; f.life -= dt; if (f.life <= 0) { fly.splice(i, 1); continue; } f.vy -= 18 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.r += f.rv * dt; }
    S.stepBits(dt);
    if (after && (endT -= dt) <= 0) { const f = after; after = null; f(); }
  }

  function spikes(it) {
    if (Math.abs(A.p - it.d) > A.rz + 2) return; const w = A.n / Math.max(1, A.u.length); let c = 0;
    for (let i = A.u.length - 1; i >= 0; i--) { const u = A.u[i], d = A.p - u.z; if (Math.abs(d - it.d) < .8 && Math.abs(u.x - it.x) < it.hw) { kill(A.u, i, S.blue, 0, -A.p, 0); c++; } }
    if (c) { const n = A.n; A.n = A.u.length ? Math.max(A.u.length > 60 ? 61 : A.u.length, Math.round(n - c * w)) : 0; shake = calm ? 0 : .2; if (A.n <= 0) lose(it, n); }
  }

  function battle(dt) {
    const f = fight, it = f.it; f.t += dt; const q = Math.min(1, f.t / f.dur), l = Math.round(f.loss * q);
    A.n = f.a - l; it.cur = f.e - l; A.p += dt * .9; if (it.t === 'boss') zoom += (.84 - zoom) * Math.min(1, dt * 2);
    const mb = vis(A.n), mr = it.v ? Math.ceil(it.m * it.cur / it.v) : 0;
    while (A.u.length > mb) kill(A.u, frontIdx(), S.blue, 0, -A.p, 0);
    while (it.u.length > mr) { let b = 0; for (let i = 1; i < it.u.length; i++) if (it.u[i].z > it.u[b].z) b = i; kill(it.u, b, S.red, it.x, -it.d, Math.PI); }
    if (q < 1) return; fight = null;
    if (A.n <= 0) return lose(it, f.a);
    it.gone = true; burst(it.x, .8, -it.d, 16, ['#e0251b', '#fff'], { w: 2.5, up: 5 }); snd.good();
    if (it.t === 'boss') win(it, f.a);
  }

  function lose(it, n0) {
    if (mode !== 'run') return; mode = 'lost'; A.n = 0; while (A.u.length) kill(A.u, 0, S.blue, 0, -A.p, 0); snd.lose(); shake = calm ? 0 : .5;
    endT = 1.1; after = () => showLose(it, n0);
  }
  const loot = v => Math.round(v * (1 + save.up[1] * .25));
  function win(it, n0) {
    snd.win(); burst(0, 5, -it.d, 150, ['#ffc62e', '#2563ee', '#e0251b', '#ffffff', '#2fb457'], { w: 9, dz: 7, up: 9, v: 4, g: 9, life: 2.6, sx: .2, sz: .03 });
    if (kind === 'endless') {
      const c = loot(20 + wv * 10); save.earned += c; save.wave = Math.max(save.wave, wv); store(); wv++; z0 = A.p;
      items = items.filter(i => i.d > A.p - 5 && !i.gone); walls = []; setTimeout(() => { if (mode === 'run') { S.clear(); S.theme(Math.floor((wv - 1) / 3)); addLevel(L.wave(wv, A.n, A.p + 4, seed)); hud(); } }, 0);
      return flash(`Vague ${wv - 1} réussie, +${c} pièces`);
    }
    mode = 'won'; const st = L.stars(n0, lev.best), c = loot(25 + lvl * 5 + st * 10); save.earned += c; save.stars[lvl] = Math.max(save.stars[lvl] || 0, st); if (lvl === save.lvl) save.lvl++; store();
    endT = 1.7; after = () => showWin(st, c, n0);
  }

  // ---------- dessin ----------
  function drawFly() { for (const f of fly) put(f.m, f.x, Math.max(0, f.y), f.z, f.ry, f.r, (f.s || SZ) * Math.min(1, f.life * 3), 0, 0); }
  function draw() {
    if (MG) { MV.draw(mode === 'run', mode === 'run' ? $('mb').offsetHeight + 14 : $('menu').offsetHeight); if (mode === 'run') montHud(); return; }
    if (FG) { FV.draw(mode === 'run'); if (mode === 'run') farmHud(); return; }
    S.begin();
    if (SG) {
      SV.draw(time, mode === 'run' && !paused); drawFly(); S.frame({ x: SG.x, p: SG.p, t: time, shake, zoom: 1 });
      const B = SG.boss; $('boss').hidden = !B || mode === 'home'; $('prog').style.visibility = B ? 'hidden' : ''; if (B) { $('bossBar').style.transform = `scaleX(${B.hp / B.max})`; $('bossN').textContent = Math.ceil(B.hp); }
      if (mode !== 'home') $('bar').style.transform = `scaleX(${Math.max(0, Math.min(1, (SG.p - z0) / ((SG.bossAt || z0 + 18 + SG.nSec * 63) - z0)))})`; return;
    } const run = mode === 'run' && !paused, moving = run && !fight || mode === 'won', fa = fight ? Math.sin(time * 22) : 0;
    for (const u of A.u) put(S.blue, u.x, u.pop < 1 ? Math.sin(u.pop * Math.PI) * .7 : 0, -A.p + u.z, fight ? Math.sin(u.ph) * .3 : 0, moving ? -.1 : fight ? -.15 + .28 * Math.sin(time * 20 + u.ph) : 0, SZ, u.ph, moving || fight ? 1 : 0);
    drawFly();
    for (const it of items) {
      const gap = it.d - A.p, seen = gap < 120 && gap > -14;
      if (it.mesh) { it.mesh.visible = seen && !it.gone; if (it.t === 'barrel') { const d = posD(it); it.mesh.position.z = -d; it.mesh.roll.rotation.x = -d / -1.27 + (it.lane && !it.roll ? time * 1.5 : 0); } if (it.move && !it.done) it.mesh.position.x = gateX(it); }
      if (!seen || it.gone) continue; const X = it.move ? it.mesh.position.x : it.x;
      if (it.t === 'gate') { if (!it.done) label(it.op + it.v, it.pos ? 'good' : 'bad', X, 1.2, -it.d, 1.45); }
      else if (it.t === 'barrel') label(fmt(it.v), 'barrel', X, 1.75, -posD(it) + 1.1, 1.5);
      else if (it.u) {
        const g = it.t === 'grey', M = g ? S.grey : S.red, me = fight && fight.it === it, d = posD(it), charge = !g && gap < 14 && gap > 0 && run ? 1 : 0;
        const far = gap > 62 ? 2 : 1; // au loin, un soldat sur deux suffit
        for (let i = 0; i < it.u.length; i += far) { const u = it.u[i], sw = me ? Math.min(.8, fight.t * 1.5) : 0; put(M, it.x + u.x, 0, -d + u.z + sw, (g ? 0 : Math.PI) + Math.sin(u.ph) * .15, me ? -.1 + .28 * Math.sin(time * 19 + u.ph) : charge ? -.1 : 0, SZ, u.ph, me || charge ? 1 : 0); }
        if (it.t === 'boss' && it.cur > 0) put(S.red, 0, 0, -d - it.rz * .35, Math.PI, me ? .22 * Math.sin(time * 11) : .03 * Math.sin(time * 2), 3.4, 0, 0);
        if (it.cur > 0) label((g ? '+' : '') + fmt(it.cur), g ? 'grey' : 'red', it.x, it.t === 'boss' ? 4.7 : 2.05, -d - it.rz * (it.t === 'boss' ? .35 : .5), it.t === 'boss' ? 2.1 : 1.6);
      }
    }
    if (A.n > 0) label(fmt(A.n), 'blue', A.x, 2.25, -A.p - A.rz * .55, 1.8);
    if (!fight) zoom += (1 - zoom) * .04;
    S.frame({ x: A.x, p: A.p, t: time, shake, zoom, tilt: 0 });
    if (lev && mode !== 'home') $('bar').style.transform = `scaleX(${Math.max(0, Math.min(1, (A.p - z0) / (lev.end - z0)))})`;
  }

  // ---------- interface ----------
  const STAR = '<path d="M12 1.800l3.100 6.500 7.100 1-5.200 5 1.300 7.100L12 18l-6.300 3.400L7 14.300 1.800 9.300l7.100-1z"/>';
  const stars = n => [1, 2, 3].map(i => `<svg viewBox="0 0 24 24"${i <= n ? ' class="on"' : ''}>${STAR}</svg>`).join('');
  const veil = $('veil'); let onVeil = null, flashT = 0;
  function card(html, cls, acts) { veil.innerHTML = `<div class="card ${cls || ''}" role="dialog">${html}</div>`; veil.hidden = false; veil.scrollTop = 0; onVeil = acts; }
  veil.addEventListener('click', e => { const b = e.target.closest('[data-a]'); if (!b || b.disabled) return; wake(); snd.tap(); const [a, v] = b.dataset.a.split(':'); onVeil[a] && onVeil[a](v); });
  const close = () => { veil.hidden = true; veil.innerHTML = ''; };
  function flash(t) { $('where').textContent = t; $('where').hidden = false; flashT = 2.2; }
  function hud() {
    const h = mode === 'home'; $('coins').textContent = coins(); $('pauseB').hidden = $('prog').hidden = h; $('where').hidden = h || flashT <= 0; $('soundB').hidden = !h; $('gap').hidden = !h; $('home').hidden = !h;
    $('waves').style.opacity = save.mute ? 0 : 1; $('soundB').setAttribute('aria-label', save.mute ? 'Activer le son' : 'Couper le son');
    const g = prog(); $('playB').textContent = `Jouer, niveau ${g.lvl}`; $('best').textContent = `Record sans fin : ${g.wave} vague${g.wave > 1 ? 's' : ''}`; $('best').hidden = !g.wave; for (const k of GAMES) $('g-' + k).setAttribute('aria-pressed', save.game === k);
    const fe = save.game === 'ferme', mo = save.game === 'mont', id = fe || mo; $('say').hidden = $('ch').hidden = $('upB').hidden = $('mb').hidden = true; $('say').removeAttribute('data-low'); $('endB').hidden = $('shopB').hidden = id; $('more').style.gridTemplateColumns = id ? '1fr' : ''; $('lvB').textContent = fe ? 'Mes lieux' : mo ? 'Mes montagnes' : 'Niveaux'; $('coinP').toggleAttribute('data-bill', id);
    if (id) { $('best').hidden = false; $('coins').textContent = cash(fe ? (FG ? FG.money : 0) : (MG ? MG.money : 0)); }
    if (fe) { const n = FG ? FG.n : 0; $('playB').textContent = n ? 'Reprendre' : 'Ouvrir'; $('best').textContent = `${Farm.FARMS[save.ferme.cur].name}, ${n} construction${n > 1 ? 's' : ''} sur ${FG ? FG.plan.length : 0}`; $('upB').hidden = h; return; }
    if (mo) { $('playB').textContent = MG && MG.bought ? 'Reprendre' : 'Démarrer'; $('best').textContent = MG ? `${MG.def.name}, étage ${MG.h} sur ${MG.def.top}` : ''; $('mb').hidden = h; return; }
    $('lbl').style.fontSize = ''; if (!h) $('lbl').textContent = kind === 'level' ? `Niveau ${lvl}` : `Vague ${SG ? SG.wave : wv}`;
  }
  function goHome() { if (mode === 'run') keep(true); mode = 'home'; lvl = prog().lvl; close(); $('tip').hidden = true; setup('level'); hud(); }
  function play(k, n) {
    wake(); lvl = n || prog().lvl; mode = 'run'; close(); setup(k); flashT = 0; moved = false; zoom = 1;
    speed = k === 'level' ? 8.6 + Math.min(2.4, lvl * .08) : 9.2; $('tip').hidden = !(k === 'level' && lvl === 1) || !!(FG || MG); $('tipT').innerHTML = SG ? 'Ça tire tout seul : glisse<br>pour viser les rouges et les tonneaux' : 'Glisse le doigt et choisis<br>le bon chemin'; hud();
  }
  // ---------- ferme ----------
  const cash = v => { v = Math.floor(v); const f = (x, u) => (x < 100 ? (Math.floor(x * 10) / 10).toString().replace('.', ',') : Math.floor(x)) + u; return v < 1e4 ? String(v) : v < 1e6 ? f(v / 1e3, 'k') : v < 1e9 ? f(v / 1e6, 'M') : v < 1e12 ? f(v / 1e9, 'Md') : f(v / 1e12, 'Bn'); };
  function keep(up) { if (mode !== 'run') return; // rien n'avance hors de la partie
    if (MG) { save.mont.f[save.mont.cur] = Mount.pack(MG); localSave(); return; } if (!FG) return; const q = save.ferme.f[save.ferme.cur]; if (q && q.e > FG.earned + 1) return; save.ferme.f[save.ferme.cur] = Farm.pack(FG); localSave(); if (up || (fcT += 5) >= 60) { fcT = 0; } }
  let hudT = 0, chKey = '';
  function choices(L) { // les améliorations au choix, en haut de l'écran : toucher en montre une au sol
    const on = L.length > 1 && veil.hidden; $('ch').hidden = !on; $('say').toggleAttribute('data-low', on); if (!on) return; const key = FG.i + ':' + L.map(o => o.s.n).join();
    if (key !== chKey) { chKey = key; $('ch').innerHTML = L.map(o => `<button data-n="${o.s.n}" aria-label="${FV.NAME(o.s)}"><i></i><img alt="" src="${FV.face(o.s)}"><b>${FV.SHORT(o.s)}</b><span></span></button>`).join(''); }
    L.forEach((o, i) => { const b = $('ch').children[i], t = (o.s.t.endsWith('Up') ? '▲ ' : '') + cash(Math.ceil(o.cost - o.paid)); if (b.lastChild.textContent !== t) b.lastChild.textContent = t; b.firstChild.style.transform = `scaleX(${o.paid / o.cost})`; b.toggleAttribute('data-off', FG.money < o.cost - o.paid); b.setAttribute('aria-pressed', FG.aim === o.s.n); });
  }
  $('ch').onclick = e => { const b = e.target.closest('button'); if (!b || !FG || mode !== 'run' || paused) return; wake(); snd.tap(); FV.aim(+b.dataset.n); hudT = -1; };
  function farmHud() {
    if (time - hudT < .08 && time >= hudT) return; hudT = time; const L = FG.offers, at = L.find(o => Farm.near(FG.me, ...Farm.padPos(FG, o.s), 1.6)) || (L.length === 1 ? L[0] : null); $('coins').textContent = cash(FG.money); $('bar').style.transform = `scaleX(${FG.n / FG.plan.length})`; const ln = at ? FV.NAME(at.s) : L.length ? `${FG.n} sur ${FG.plan.length}` : 'Tout est construit'; choices(L); $('lbl').textContent = ln; $('lbl').style.fontSize = ln.length > 21 ? '14px' : '';
    $('say').hidden = !FG.say || !veil.hidden || flashT > 0; if (FG.say) $('say').textContent = FG.say; $('upB').toggleAttribute('data-can', Farm.UPS.some((u, i) => (i < 6 || FG.mach) && FG.up[i] < u.max && FG.money >= Farm.upCost(FG, i)));
  }
  function farmUps() {
    if (mode !== 'run') return; paused = true; FV.pad.up(); const F = FG;
    card(`<div class="head"><h2>Améliorer</h2>${X}</div>` + Farm.UPS.map((u, i) => { if (i === 6 && !F.mach) return ''; const n = F.up[i], c = Farm.upCost(F, i); return `<div class="row"><div><b>${u.name}</b><span>${u.text(n)}</span></div>${n >= u.max ? '<button class="buy" disabled>Max</button>' : `<button class="buy" data-a="u:${i}" ${F.money < c ? 'disabled' : ''}>${cash(c)}</button>`}</div>`; }).join(''), '', { x: () => { paused = false; close(); }, u: i => { const y = veil.scrollTop; if (Farm.buyUp(F, +i)) { snd.buy(); keep(); $('coins').textContent = cash(F.money); } farmUps(); veil.scrollTop = y; } });
  }
  function farms() {
    const one = i => { const f = Farm.FARMS[i], ok = farmOpen(i), sv = save.ferme.f[i], t = Farm.plan(f).length, n = sv ? Math.min(sv.n, t) : 0; return `<button class="farm" data-a="f:${i}" ${ok ? '' : 'disabled'} ${i === save.ferme.cur ? 'data-now' : ''}><b>${f.name}</b><span>${ok ? `${n}/${t}` : 'Fermé'}</span><div>${[...f.src, ...f.proc].map(p => `<img alt="${Farm.ITEMS[p[0]][0]}" src="${FV.icon(p[0])}">`).join('')}</div></button>`; };
    card(`<div class="head"><h2>Mes lieux</h2>${X}</div>` + Farm.WORLDS.map(w => `<div class="list"><h3>${w.name}</h3>${w.ids.map(one).join('')}</div>`).join(''), '', { x: close, f: i => { keep(); save.ferme.cur = +i; localSave(); goHome(); } });
  }
  // ---------- montagne ----------
  const BUY = [['truck', 'Camion', 'M2 6h12v10H2zM15 9h4l3 4v3h-7zM6 20a2.200 2.200 0 1 0 0-4.400A2.200 2.200 0 0 0 6 20zM18 20a2.200 2.200 0 1 0 0-4.400 2.200 2.200 0 0 0 0 4.400z'], ['merge', 'Fusionner', 'M4 3l8 7 8-7v5l-6.500 6V21h-3v-7L4 8z'], ['up', 'Hauteur', 'M12 2l10 18H2zM12 7l-3 5.500 2 1 1.500-1.500 1.500 1.500 1-1z'], ['lane', 'Voie', 'M6 3h3L6 21H2zM15 3h3l4 18h-4zM11 3h2v4h-2zM11 10h2v4h-2zM11 17h2v4h-2z'], ['tool', 'Machines', 'M12 3l1.500 3 3.300-1 .2 3.400 3.400.6-1.700 3 1.700 3-3.400.6-.2 3.400-3.300-1L12 21l-1.500-3-3.300 1L7 15.600 3.600 15l1.700-3-1.700-3L7 8.400 7.200 5l3.300 1zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'], ['speed', 'Vitesse', 'M3 5l8 7-8 7zM12 5l9 7-9 7z']];
  $('mb').innerHTML = BUY.map(([k, n, d]) => `<button data-b="${k}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg><b>${n}</b><span></span></button>`).join('');
  $('mb').onclick = e => { const b = e.target.closest('button'); if (!b || !MG || mode !== 'run') return; wake(); if (Mount.buy(MG, b.dataset.b)) { b.animate && !calm && b.animate([{ transform: 'scale(.92)' }, { transform: 'scale(1)' }], 140); mhT = -1; } else hiss(300, .05, .15); };
  let mhT = -1;
  function montHud() {
    if (time - mhT < .1 && time >= mhT) return; mhT = time; const F = MG, D = F.def, full = F.trucks.length >= Mount.maxTrucks(F); $('coins').textContent = cash(F.money); $('bar').style.transform = `scaleX(${F.h / D.top})`; $('lbl').textContent = `Étage ${F.h} sur ${D.top}`; $('lbl').style.fontSize = '';
    for (const b of $('mb').children) { const k = b.dataset.b, c = Mount.cost[k](F), on = Mount.can(F, k); let t = k === 'merge' ? (on ? '3 en 1' : '3 pareils') : k === 'truck' && full ? 'Route pleine' : isFinite(c) ? cash(c) : 'Max'; if (b.lastChild.textContent !== t) b.lastChild.textContent = t; b.toggleAttribute('data-off', !on); }
    let y = ''; if (!F.trucks.length) y = 'Achète ton premier camion'; else if (F.bought < 3 && F.boost <= 0 && F.earned < 40 * D.k) y = "Touche la montagne pour accélérer"; else if (full && !Mount.trio(F)) y = 'Route pleine : ajoute une voie'; $('say').hidden = !y || !veil.hidden || flashT > 0; if (y) $('say').textContent = y;
  }
  function monts() {
    card(`<div class="head"><h2>Mes montagnes</h2>${X}</div><div class="list">` + Mount.SITES.map((d, i) => { const ok = i < save.mont.open, v = save.mont.f[i]; return `<button class="farm" data-a="m:${i}" ${ok ? '' : 'disabled'} ${i === save.mont.cur ? 'data-now' : ''}><b>${d.name}</b><span>${ok ? `${v ? v.h : 1}/${d.top}` : 'Fermée'}</span><div>${d.items.map(k => `<img alt="" src="${Items.url(k)}">`).join('')}</div></button>`; }).join('') + '</div>', '', { x: close, m: i => { keep(); save.mont.cur = +i; localSave(); goHome(); } });
  }
  const MV = MountView({ tone, hiss, snd, native, cash, calm, top: F => {
    const i = F.i, last = i === 3; save.earned += 200; if (!last) save.mont.open = Math.max(save.mont.open, i + 2); keep(); snd.win(); setTimeout(() => { if (MG !== F || mode !== 'run') return; paused = true; MV.hold.up();
      card(`<h2>Sommet atteint !</h2><p>${last ? 'Les quatre montagnes sont à toi.' : `${Mount.SITES[i + 1].name} s'ouvre, avec de nouveaux chargements.`}</p><div class="gain"><i></i>+200</div><p>Ces pièces servent à la caserne des jeux Course et Tir.</p>${last ? '' : '<button class="go" data-a="n">Montagne suivante</button>'}<button class="alt" data-a="s">Rester ici</button>`, 'won', { n: () => { keep(); save.mont.cur = i + 1; store(); play('level'); }, s: () => { paused = false; close(); } }); }, 1500);
  } });
  const FV = FarmView({ tone, hiss, snd, native, cash, built: (s, F) => {
    keep(true); if (s.t !== 'next') return; const i = F.i, w = Farm.WORLDS.find(w => w.ids.includes(i)), k = w.ids.indexOf(i), last = k === w.ids.length - 1, key = i < 8 ? 'open' : 'ex'; save.earned += 200; if (!last) save.ferme[key] = Math.max(save.ferme[key], k + 2); snd.win(); store(); paused = true; FV.pad.up();
    card(`<h2>${F.def.name} : terminé !</h2><p>${last ? 'Tu as tout construit ici. Un autre univers t\'attend dans Mes lieux.' : `Tu peux maintenant ouvrir « ${Farm.FARMS[i + 1].name} », avec un autre plan et d'autres produits.`}</p><div class="gain"><i></i>+200</div><p>Ces pièces servent à la caserne des jeux Course et Tir.</p>${last ? '' : '<button class="go" data-a="n">Lieu suivant</button>'}<button class="alt" data-a="s">Rester ici</button>`, 'won', { n: () => { keep(); save.ferme.cur = i + 1; store(); play('level'); }, s: () => { paused = false; close(); } });
  } });
  const again = () => play(kind, lvl);
  function pause() { if (mode !== 'run' || paused) return; paused = true; const idl = FG || MG; if (idl) { FV.pad.up(); MV.hold.up(); keep(true); } card(`<h2>Pause</h2><button class="go" data-a="go">Continuer</button><div class="${idl ? 'list' : 'two'}">${idl ? '' : '<button class="alt" data-a="re">Recommencer</button>'}<button class="alt" data-a="home">Accueil</button></div>`, '', { go: () => { paused = false; close(); }, re: again, home: goHome }); }
  function showWin(st, c, n, txt) {
    for (let i = 0; i < st; i++) snd.star(i); hud();
    card(`<div class="stars">${stars(st)}</div><h2>Victoire !</h2><p>${txt || (st === 3 ? `Parcours parfait : ${fmt(n)} soldats devant le roi.` : `Tu es arrivé avec ${fmt(n)} soldats. Le meilleur chemin en donnait ${fmt(lev.best)}.`)}</p><div class="gain"><i></i>+${c}</div>
      <button class="go" data-a="next">Niveau ${lvl + 1}</button><div class="two"><button class="alt" data-a="re">Rejouer</button><button class="alt" data-a="home">Accueil</button></div>`, 'won', { next: () => play('level', lvl + 1), re: again, home: goHome });
  }
  function showLose(it, n) {
    n = n || 0; let t = it.text ? it.text : it.t === 'spikes' ? 'Les piques ont eu toute ton armée. Passe à côté.' : it.t === 'gate' ? 'Cette porte a vidé ton armée.' : `${fmt(n)} contre ${fmt(it.v)} : il te fallait au moins ${fmt(it.v - n + 1)} soldat${it.v - n + 1 > 1 ? 's' : ''} de plus.`;
    if (kind === 'endless' && !SG) t += ` Tu as tenu ${wv - 1} vague${wv > 2 ? 's' : ''}.`; hud();
    card(`<h2>Perdu</h2><p>${t}</p><button class="go" data-a="re">Réessayer</button><div class="two"><button class="alt" data-a="shop">Caserne</button><button class="alt" data-a="home">Accueil</button></div>`, 'lost', { re: again, home: goHome, shop: () => { goHome(); shop(); } });
  }
  // ---------- jeu de tir : fins de partie ----------
  const SV = ShootView({ tone, hiss, calm, fmt, snd, pop: snd.clash, shake: v => { if (!calm) shake = Math.max(shake, v); }, flash: t => { if (t) flash(t); },
    toss: (m, x, z, ry, s, dir) => { if (fly.length > 90) fly.shift(); fly.push({ m, x, y: 0, z, s, vx: (Math.random() - .5) * 5, vy: 4 + Math.random() * 4, vz: dir * (1 + Math.random() * 4), ry, r: 0, rv: -dir * (5 + Math.random() * 8), life: s > 3 ? 1.4 : .75 }); },
    bossDown: G => {
      snd.win(); if (!calm) shake = .7; const w = G.wave - 1;
      if (G.endless) { const c = loot(25 + w * 12); save.earned += c; save.tir.wave = Math.max(save.tir.wave, w); store(); z0 = G.p; S.theme(TIR[w % TIR.length]); flash(`Vague ${w} réussie, +${c} pièces`); hud(); return; }
      const st = Shoot.stars(G), c = loot(25 + lvl * 5 + st * 10); mode = 'won'; save.earned += c; save.tir.stars[lvl] = Math.max(save.tir.stars[lvl] || 0, st); if (lvl === save.tir.lvl) save.tir.lvl++; store();
      const nm = Shoot.BOSS[(lvl - 1) % 3].name; endT = 1.9; after = () => showWin(st, c, 0, `${nm} est tombé. ${fmt(G.n)} tireur${G.n > 1 ? 's' : ''} debout, ${G.kills} rouges battus.${st < 3 ? ' Garde plus de tireurs pour décrocher 3 étoiles.' : ''}`);
    },
    lost: G => {
      mode = 'lost'; snd.lose(); endT = 1.1;
      let t = G.boss ? `${G.boss.name} avait encore ${fmt(Math.ceil(G.boss.hp))} points de vie.` : 'Les rouges ont passé ta ligne : chaque rouge qui passe te coûte un tireur.'; if (G.endless) t += ` Tu as tenu ${G.wave - 1} vague${G.wave > 2 ? 's' : ''}.`;
      after = () => showLose({ t: 'tir', text: t });
    } });
  $('upB').onclick = () => { snd.tap(); farmUps(); };
  $('g-course').onclick = $('g-tir').onclick = $('g-ferme').onclick = $('g-mont').onclick = e => { save.game = e.currentTarget.id.slice(2); wake(); snd.tap(); try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (x) {} goHome(); };

  const X = '<button class="ico" data-a="x" aria-label="Fermer"><svg viewBox="0 0 24 24"><path d="M6.400 4 12 9.600 17.600 4 20 6.400 14.400 12l5.600 5.600-2.400 2.400L12 14.400 6.400 20 4 17.600 9.600 12 4 6.400z"/></svg></button>';
  function shop() {
    const c = coins(); $('coins').textContent = c;
    card(`<div class="head"><h2>Caserne</h2>${X}</div>` + UP.map((u, i) => { const n = save.up[i], k = u.cost(n); return `<div class="row"><div><b>${u.name}</b><span>${u.text(n)}</span></div>${n >= u.max ? '<button class="buy" disabled>Max</button>' : `<button class="buy" data-a="up:${i}" ${c < k ? 'disabled' : ''}><i></i>${k}</button>`}</div>`; }).join('') +
      `<div class="row"><b>Couleur de l'armée</b></div><div class="skins">` + Object.keys(PRICE).map(k => { const own = save.skins.includes(k); return `<button data-a="skin:${k}" aria-pressed="${save.skin === k}" ${!own && c < PRICE[k] ? 'disabled style="opacity:.5"' : ''}><s style="background:${S.SKINS[k][0]}"></s>${own ? NAMES[k] : PRICE[k]}</button>`; }).join('') + '</div>', '', {
      x: () => goHome(), up: i => { if (coins() >= UP[i].cost(save.up[i])) { save.up[i]++; snd.buy(); store(); } shop(); },
      skin: k => { if (!save.skins.includes(k)) { if (coins() < PRICE[k]) return; save.skins.push(k); snd.buy(); } save.skin = k; S.setSkin(k); store(); shop(); } });
  }
  function levels() {
    const P = prog(); let h = ''; for (let i = P.lvl; i >= Math.max(1, P.lvl - 199); i--) h += `<button data-a="lv:${i}" ${i === P.lvl ? 'data-now' : ''} aria-label="Niveau ${i}">${i}${i < P.lvl ? `<div>${stars(P.stars[i] || 0)}</div>` : ''}</button>`;
    card(`<div class="head"><h2>Niveaux</h2>${X}</div><div id="lv">${h}</div>`, '', { x: close, lv: i => play('level', +i) });
  }
  $('playB').onclick = () => { play('level', prog().lvl); snd.tap(); }; $('endB').onclick = () => { play('endless'); snd.tap(); }; $('shopB').onclick = () => { wake(); snd.tap(); shop(); }; $('lvB').onclick = () => { wake(); snd.tap(); save.game === 'ferme' ? farms() : save.game === 'mont' ? monts() : levels(); };
  $('pauseB').onclick = pause; $('soundB').onclick = () => { save.mute = !save.mute; wake(); store(); hud(); snd.tap(); };

  // ---------- commandes ----------
  const aim = v => { if (SG) SG.tx += v; else A.tx += v; };
  let pid = null, px = 0; const keys = {}, gl = $('gl');
  gl.addEventListener('pointerdown', e => { wake(); if (pid !== null) return; pid = e.pointerId; px = e.clientX; if (FG && mode === 'run' && !paused) FV.pad.down(e.clientX, e.clientY); if (MG && mode === 'run' && !paused) MV.hold.down(e.clientX, e.clientY); try { gl.setPointerCapture(pid); } catch (x) {} });
  gl.addEventListener('pointermove', e => { if (e.pointerId !== pid) return; if (MG) { MV.hold.move(e.clientX, e.clientY); return; } if (FG) { if (mode === 'run' && !paused) FV.pad.move(e.clientX, e.clientY); return; } const dx = e.clientX - px; px = e.clientX; if (mode !== 'run' || paused) return; aim(dx * S.perPixel() * 1.35); if (Math.abs(dx) > 1 && !moved) { moved = true; setTimeout(() => $('tip').hidden = true, 900); } });
  for (const t of ['pointerup', 'pointercancel']) gl.addEventListener(t, e => { if (e.pointerId === pid) { pid = null; if (FG) FV.pad.up(); if (MG) MV.hold.up(); } });
  addEventListener('keydown', e => { keys[e.key] = true; if (e.key === 'Escape' || e.key === 'p') pause(); if (e.key.startsWith('Arrow')) { moved = true; $('tip').hidden = true; } }); addEventListener('keyup', e => { keys[e.key] = false; });
  document.addEventListener('gesturestart', e => e.preventDefault()); document.addEventListener('dblclick', e => e.preventDefault());
  document.addEventListener('touchmove', e => { if (!e.target.closest('.veil')) e.preventDefault(); }, { passive: false });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); else { wake(); prev = 0; } });
  gl.addEventListener('webglcontextlost', e => { e.preventDefault(); $('errT').textContent = "L'affichage 3D s'est interrompu. Recharge la page : ta progression est gardée."; $('err').hidden = false; });

  // ---------- boucle ----------
  let prev = 0, slow = 0, cnt = 0;
  function tick(now) {
    requestAnimationFrame(tick); if (auto) return; const raw = prev ? (now - prev) / 1000 : .016; prev = now; const dt = Math.min(.045, raw);
    if (FG) { const kx = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), ky = (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0); if (kx || ky || FG.kb) FV.pad.keys(kx, ky); FG.kb = kx || ky; } else if (MG) { if (keys[' '] || keys.ArrowUp) MG.boost = Math.max(MG.boost, .25); } else if (keys.ArrowLeft) aim(-13 * dt); if (!FG && !MG && keys.ArrowRight) aim(13 * dt);
    if (raw < .3) { slow += raw; if (++cnt === 90) { if (slow / cnt > .024) S.lower(); slow = cnt = 0; } }
    if (flashT > 0 && (flashT -= dt) <= 0) hud();
    if (!paused) step(dt); draw();
  }
  let auto = false;
  // Prise de contrôle pour les essais automatiques.
  window.jeu = { A, gateX, save, step, draw, play, goHome, shop, levels, get mode() { return mode; }, get lev() { return lev; }, get items() { return items; }, get wave() { return wv; }, get fight() { return fight; }, get tir() { return SG; }, get ferme() { return FG; }, get mont() { return MG; }, monts, keep, farmUps, farms, set auto(v) { auto = v; } };
  S.setSkin(save.skin); goHome(); requestAnimationFrame(tick);
})();

// Hors ligne : une fois la page ouverte avec du réseau, tout le jeu est gardé sur l'appareil.
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').then(() => navigator.serviceWorker.ready).then(() => { document.getElementById('off').hidden = false; }).catch(() => {});
