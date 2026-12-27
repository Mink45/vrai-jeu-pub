// Règles du jeu de tir. Aucune dépendance à l'affichage : la partie est un objet que l'on fait avancer avec step().
// Repère : x en travers de la route, d le long de la route. L'escouade est en (x, p) et court vers les d croissants.
const Shoot = (() => {
  const W = 5.2, LANE = 3.75, EDGE = 2.35; // la rangée de bonus occupe x > EDGE
  const GUNS = [
    { id: 'pistolet', name: 'Pistolet', rate: 2.6, dmg: 1, range: 40, v: 42 },
    { id: 'mitraillette', name: 'Mitraillette', rate: 5.5, dmg: 1, range: 42, v: 48 },
    { id: 'pompe', name: 'Fusil à pompe', rate: 2.4, dmg: 1, pellets: 4, range: 30, v: 44 },
    { id: 'mitrailleuse', name: 'Mitrailleuse', rate: 9, dmg: 1.4, range: 46, v: 54 },
    { id: 'roquettes', name: 'Lance-roquettes', rate: 1.8, dmg: 6.5, range: 48, v: 34, splash: 2.1 },
  ];
  const DPS = [2.6, 5.5, 8.5, 12.6, 16];
  const BOSS = [{ name: 'Le Colosse' }, { name: 'Le Tonnelier' }, { name: 'Le Berserker' }];

  function start(o) { // {lv, endless, seed, n, power}
    const G = { lv: o.lv, endless: !!o.endless, R: Logic.rng(o.seed || o.lv * 31 + 5), n: o.n, power: o.power || 1, p: 0, x: 0, tx: 0, rx: .5, t: 0, gun: 0, giants: [], turbo: 0, shield: 0,
      reds: [], crates: [], panels: [], bullets: [], barrels: [], boss: null, cool: 0, gcool: 0, ev: [], over: null, next: 9, sec: 0, wave: 1, offered: o.n, taken: 0, kills: 0, fighting: false, bossAt: 0,
      eN: o.n, eG: 0, eGiant: 0, hadGiant: false };
    G.nSec = o.endless ? 3 : 3 + Math.min(3, Math.floor(o.lv / 3)); fill(G); return G;
  }
  const hard = G => G.lv + (G.endless ? (G.wave - 1) * 2 : 0);
  const eDps = G => (G.eN * DPS[G.eG] + G.eGiant) * .62;

  function section(G) {
    const R = G.R, rnd = (a, b) => a + (b - a) * R(), h = hard(G), i = G.sec++, d0 = G.next, k = G.endless ? .6 + h * .07 : Math.min(3, .6 + h * .072);
    const crate = (kind, x, d, hp, more) => { hp = Math.max(5, Math.round(hp)); G.crates.push(Object.assign({ kind, x, d, hp, max: hp, hw: 1.3 }, more)); };
    const strip = h < 2 ? i % 2 === 0 : (i + G.lv) % 2 === 0, side = strip ? 1 : R() < .5 ? -1 : 1, cost = Math.max(1, Math.round(G.eN / 70));
    // d'un côté, un tonneau avec une arme ou un coup de pouce
    const up = (i % 2 === 0 || i % G.nSec === 0) && G.eG < 4;
    if (up) crate('gun', side * LANE, d0 + 10, eDps(G) * 1.1, { gun: G.eG + 1 });
    else crate(['turbo', 'bombe', 'bouclier'][Math.floor(R() * 3)], side * LANE, d0 + 10, eDps(G) * 1.2);
    // allié géant doré, une fois par niveau (ou par vague)
    if (!G.hadGiant && i % G.nSec === 1) { G.hadGiant = true; crate('giant', -side * 3.7, d0 + 13, Math.max(30, eDps(G) * 2.6)); G.eGiant += .3 * G.eN * DPS[G.eG]; }
    let len = 62;
    if (strip) { // rangée de bonus à longer
      const pn = 8 + Math.floor(R() * 5), v = Math.max(1, Math.min(6, Math.round(G.eN / 22)));
      for (let j = 0; j < pn; j++) G.panels.push({ x: LANE, d: d0 + 19 + j * 2.6, v });
      len = Math.max(len, 19 + pn * 2.6 + 14); G.offered += pn * v; G.eN += pn * v * .55;
    } else { // tonneaux de renforts, de chaque côté
      const v = Math.max(3, Math.min(30, Math.round(G.eN * .28)));
      for (const [s, dd] of [[side, 24], [-side, 38], ...(h > 3 ? [[side, 52]] : [])]) { crate('renfort', s * LANE, d0 + dd, eDps(G) * 1.5, { v }); G.offered += v; G.eN += v * .55; }
      if (R() < .7) crate('tnt', rnd(-1, 1), d0 + 31, Math.max(5, eDps(G) * .5));
    }
    // la horde, en pelotons serrés
    const elite = h >= 3 && i % G.nSec ? Math.min(6, 1 + Math.floor(h / 5)) : 0, all = eDps(G) * (i % G.nSec === 0 ? (h < 3 ? 2.2 : 3.8) : 5.6) * k, T = all * (elite ? .72 : 1); let c = Math.min(72, Math.round(10 + i % 8 * 5 + h * 1.6)), hp = Math.max(1, Math.round(T / c)); if (T < c) c = Math.max(7, Math.round(T));
    const lo = strip ? -4.6 : -2.3, hi = strip ? 1.8 : 2.3, np = Math.max(2, Math.min(6, Math.round(c / 9))), per = c / np;
    for (let j = 0, left = c; j < np && left > 0; j++) {
      const q = j === np - 1 ? left : Math.round(per * rnd(.7, 1.3)), cols = Math.min(strip ? 6 : 5, Math.max(3, Math.ceil(Math.sqrt(q * 1.4)))), w = (cols - 1) * .78, x = rnd(lo + w / 2, hi - w / 2), dd = d0 + 26 + (j + .3 * R()) / np * (len - 22), v = rnd(2.2, 2.9);
      for (let u = 0; u < Math.min(q, left); u++) G.reds.push({ x: x - w / 2 + (u % cols) * .78 + rnd(-.07, .07), d: dd + Math.floor(u / cols) * .85 + rnd(-.07, .07), hp, max: hp, v, s: 1, cost, ph: R() * 6 });
      left -= q;
    }
    // chevaliers en armure
    const eh = Math.max(hp * 3, Math.round(all * .28 / Math.max(1, elite))), ed = d0 + 40 + R() * (len - 40);
    for (let j = 0; j < elite; j++) G.reds.push({ x: (lo + hi) / 2 + (j % 3 - (Math.min(3, elite) - 1) / 2) * 1.7, d: ed + Math.floor(j / 3) * 2, hp: eh, max: eh, v: 1.9, s: 1.7, cost: 3 * cost, elite: true, ph: R() * 6 });
    if (up) G.eG++;
    G.next = d0 + len;
  }
  function fill(G) {
    while (!G.bossAt && G.next - G.p < 125) { if (G.sec > 0 && G.sec % G.nSec === 0 && !G.fresh) { G.bossAt = G.next + 6; break; } G.fresh = false; section(G); }
  }
  function spawnBoss(G) {
    const h = hard(G), type = (G.endless ? G.wave - 1 : G.lv - 1) % 3, hp = Math.max(60, Math.round(eDps(G) * (6.5 + Math.min(G.endless ? 20 : 11, h * (G.endless ? .6 : .35))) / 5) * 5);
    G.boss = { type, name: BOSS[type].name, x: 0, d: G.p + 30, hp, max: hp, v: type === 2 ? 1.3 : 1.1, t: 0, act: 3, ph: 0, minis: Math.max(1, Math.round(hp / 130)) };
    G.fighting = true; G.ev.push({ e: 'boss' });
  }

  function lose(G, k, x, d) {
    if (G.shield > 0) { const s = Math.min(G.shield, k); G.shield -= s; k -= s; G.ev.push({ e: 'block', x, d }); if (!k) return; }
    G.n = Math.max(0, G.n - k); G.ev.push({ e: 'hurt', k, x, d }); if (!G.n && !G.over) { G.over = 'lost'; G.ev.push({ e: 'lost' }); }
  }
  function damage(G, o, dmg, kind) { // renvoie les dégâts restants
    const u = Math.min(o.hp, dmg); o.hp -= u; o.flash = .08;
    if (o.hp > 1e-6) return 0;
    o.hp = 0; o.dead = true;
    if (kind === 'red') { G.kills++; G.ev.push({ e: 'kill', o }); }
    if (kind === 'barrel') G.ev.push({ e: 'plank', o });
    if (kind === 'crate') gain(G, o);
    if (kind === 'boss') bossDown(G, o);
    return dmg - u;
  }
  function gain(G, c) {
    if (c.kind === 'gun') G.gun = Math.max(G.gun, c.gun);
    if (c.kind === 'giant') G.giants.push({ side: G.giants.length ? 1 : -1, dps: Math.max(14, .34 * G.n * DPS[G.gun]), x: c.x, off: c.d - G.p });
    if (c.kind === 'turbo') G.turbo = 9;
    if (c.kind === 'renfort') { G.n += c.v; G.taken += c.v; }
    if (c.kind === 'tnt') { for (const r of G.reds) if (!r.dead && Math.hypot(r.x - c.x, r.d - c.d) < 5.5) damage(G, r, c.max * 1.5, 'red'); G.ev.push({ e: 'boom', x: c.x, d: c.d, big: true }); }
    if (c.kind === 'bouclier') G.shield += Math.max(8, Math.round(G.n * .3));
    if (c.kind === 'bombe') { for (const r of G.reds) if (!r.dead && r.d - G.p < 46) damage(G, r, 1e9, 'red'); G.ev.push({ e: 'boom', x: 0, d: G.p + 18, big: true }); }
    G.ev.push({ e: 'crate', o: c });
  }
  function bossDown(G, b) {
    G.ev.push({ e: 'bossdown', o: b }); for (const r of G.reds) if (!r.dead && r.d - G.p < 60) damage(G, r, 1e9, 'red'); G.barrels = []; G.boss = null; G.fighting = false;
    if (!G.endless) { G.over = 'won'; return; }
    G.wave++; G.bossAt = 0; G.fresh = true; G.hadGiant = G.giants.length >= 2; G.next = G.p + 30; G.eN = Math.max(3, G.n); G.eG = G.gun; G.eGiant = G.giants.reduce((s, g) => s + g.dps, 0); fill(G);
  }

  function step(G, dt) {
    if (G.over) return; G.t += dt; G.turbo = Math.max(0, G.turbo - dt);
    if (G.bossAt && !G.fighting && G.p >= G.bossAt) spawnBoss(G);
    if (!G.fighting) G.p += 5.2 * dt; fill(G);
    const m = W - .2 - G.rx * .85; G.tx = Math.max(-m, Math.min(m, G.tx)); G.x += (G.tx - G.x) * (1 - Math.exp(-14 * dt));

    // tirs : quelques trajectoires qui portent la puissance de toute l'escouade
    const g = GUNS[G.gun]; G.cool -= dt * (G.turbo ? 2 : 1);
    if (G.cool <= 0) {
      G.cool += 1 / g.rate; if (G.cool < 0) G.cool = 0; const c = Math.min(G.n, g.pellets ? 5 : 9);
      for (let i = 0; i < c; i++) { const ox = c === 1 ? 0 : (i / (c - 1) * 2 - 1) * G.rx * .85, pel = g.pellets || 1; for (let j = 0; j < pel; j++) G.bullets.push({ x: G.x + ox, d: G.p + 1 + (i % 3) * .5, vx: pel > 1 ? (j - (pel - 1) / 2) * 1.9 : 0, v: g.v, end: G.p + g.range, dmg: g.dmg * G.n / c * G.power, splash: g.splash || 0, k: G.gun }); }
      G.ev.push({ e: 'shot' });
    }
    G.gcool -= dt;
    if (G.giants.length && G.gcool <= 0) { G.gcool = .16; for (const a of G.giants) { const X = G.x + a.side * (G.rx + 1.1); G.bullets.push({ x: X, d: G.p + 1.5, vx: 0, v: 56, end: G.p + 48, dmg: a.dps * .16 * G.power, splash: 0, k: 9, w: .25 }); } }
    for (const a of G.giants) { a.x += (Math.max(-4.7, Math.min(4.7, G.x + a.side * (G.rx + 1.1))) - a.x) * Math.min(1, dt * 6); a.off += (-.4 - a.off) * Math.min(1, dt * 4); }

    const list = [];
    for (const r of G.reds) if (!r.dead) { const s = r.d - G.p; if (s < 58) r.d -= r.v * dt; if (s < 50) list.push(r); }
    for (const b of G.bullets) {
      const a = b.d; b.d += (b.v + (G.fighting ? 0 : 5.2)) * dt; b.x += b.vx * dt; if (b.d > b.end + 5 || Math.abs(b.x) > 7) { b.dead = true; continue; }
      while (b.dmg > 0) {
        let hit = null, hk = '', hd = 1e9; const w = b.w || 0;
        for (const r of list) if (!r.dead && r.d + .4 >= a && r.d - .4 <= b.d && Math.abs(r.x - b.x) < .42 * r.s + .12 + w && r.d < hd) { hit = r; hk = 'red'; hd = r.d; }
        for (const r of G.barrels) if (!r.dead && r.d + .9 >= a && r.d - .9 <= b.d && Math.abs(r.x - b.x) < 1.35 && r.d < hd) { hit = r; hk = 'barrel'; hd = r.d; }
        for (const c of G.crates) if (!c.dead && c.d + .9 >= a && c.d - .9 <= b.d && Math.abs(c.x - b.x) < c.hw + .1 && c.d < hd) { hit = c; hk = 'crate'; hd = c.d; }
        const B = G.boss; if (B && B.d + .9 >= a && B.d - .9 <= b.d && Math.abs(B.x - b.x) < 1.5 && B.d < hd) { hit = B; hk = 'boss'; hd = B.d; }
        if (!hit) break;
        if (b.splash) { const D = b.dmg; b.dmg = 0; b.dead = true; damage(G, hit, D, hk); for (const r of list) if (r !== hit && !r.dead && Math.hypot(r.x - b.x, r.d - hd) < b.splash) damage(G, r, D * .7, 'red'); G.ev.push({ e: 'boom', x: b.x, d: hd }); break; }
        if (hk !== 'red' || hit.elite) G.ev.push({ e: 'tick', x: b.x, d: hd, v: Math.min(hit.hp, b.dmg) });
        b.dmg = damage(G, hit, b.dmg, hk); if (b.dmg < .05) { b.dead = true; break; }
        if (G.over) return;
      }
    }
    G.bullets = G.bullets.filter(b => !b.dead);

    // contacts : un rouge qui atteint la ligne coûte un soldat, qu'il te touche ou qu'il passe
    for (const r of list) if (!r.dead && r.d < G.p + (Math.abs(r.x - G.x) < G.rx + .4 ? .9 : -1)) { r.dead = true; lose(G, r.cost, r.x, r.d); if (G.over) return; }
    for (const c of G.crates) if (!c.dead && c.d < G.p + 1.4 && !c.miss) { c.miss = true; if (Math.abs(c.x - G.x) < c.hw + G.rx * .7) { c.dead = true; G.ev.push({ e: 'plank', o: c }); lose(G, Math.ceil(c.hp), G.x, c.d); if (G.over) return; } }
    for (const q of G.panels) if (!q.done && q.d < G.p + .8) { q.done = true; if (G.x + G.rx * .5 > EDGE) { G.n += q.v; G.taken += q.v; q.got = true; G.ev.push({ e: 'plus', o: q }); } }
    for (const b of G.barrels) if (!b.dead) { b.d -= b.v * dt; if (b.d < G.p + 1 && !b.miss) { b.miss = true; if (Math.abs(b.x - G.x) < 1.3 + G.rx * .7) { b.dead = true; G.ev.push({ e: 'plank', o: b }); lose(G, Math.ceil(b.hp / b.k), G.x, b.d); if (G.over) return; } } }

    const B = G.boss;
    if (B) {
      B.t += dt; B.act -= dt; B.flash = Math.max(0, (B.flash || 0) - dt); B.d -= B.v * dt; const amp = B.type === 2 ? 3.4 : 2.4, w = B.type === 2 ? 1.15 : .6; B.x = Math.sin(B.t * w) * amp;
      if (B.act <= 0) {
        const hp = Math.max(1, Math.round(B.max / 90)); G.ev.push({ e: 'stomp', o: B });
        if (B.type === 1) { B.act = 3.2; const v = Math.max(3, Math.round(G.eN * .16)), k = Math.max(1, B.max / 25 / v); G.barrels.push({ x: Math.max(-3.8, Math.min(3.8, B.x)), d: B.d - 2, v: 8.5, hp: v * k, k, max: v * k }); }
        else { B.act = B.type === 2 ? 5 : 4; for (let i = 0; i < 5; i++) G.reds.push({ x: Math.max(-4.6, Math.min(4.6, B.x + (i - 2) * 1.2)), d: B.d - 1.6 - (i % 2), hp, max: hp, v: 5, s: 1, cost: 1, ph: i }); }
      }
      if (B.d < G.p + 2) { G.shield = 0; lose(G, G.n, G.x, G.p); G.byBoss = true; }
    }
    if (G.t % 1 < dt) { const back = o => o.d > G.p - 14 && !o.dead; G.reds = G.reds.filter(back); G.crates = G.crates.filter(o => o.d > G.p - 14 || !o.dead && o.d > G.p - 14); G.panels = G.panels.filter(o => o.d > G.p - 14); G.barrels = G.barrels.filter(back); }
  }
  // Escouade en rangs, comme sur un terrain d'exercice.
  function squad(n) { const m = Math.min(56, n <= 30 ? n : Math.round(30 + 26 * (1 - Math.exp(-(n - 30) / 60)))), cols = Math.max(1, Math.min(7, Math.ceil(Math.sqrt(m * 1.15)))); return { m, cols, rx: Math.max(.35, cols * .33) }; }
  const stars = G => { const q = G.n / G.offered; return q >= .85 ? 3 : q >= .6 ? 2 : 1; };

  // Joueur automatique, pour les essais d'équilibrage. skill : 0 à 1.
  function bot(G, skill = 1) {
    if (G.boss) { const b = G.barrels.find(b => !b.dead && b.d - G.p < 16 && Math.abs(b.x - G.x) < 1.3 + G.rx); const r = near(G, 10); return b && skill > .5 ? (b.x > 0 ? -3.4 : 3.4) : r ? r.x : G.boss.x; }
    const c = G.crates.filter(c => !c.dead && c.d > G.p + 2 && c.d - G.p < 38).sort((a, b) => a.d - b.d)[0], r = near(G, 9 + 6 * skill), pan = G.panels.find(q => !q.done && q.d - G.p < 7);
    if (r && r.d - G.p < 7) return r.x; if (c) { return c.d - G.p < 5 && c.hp > G.n ? (c.x > 0 ? 0 : 1.5) : c.x; }
    if (r && !(pan && r.d - G.p > 9)) return r.x; if (pan) return LANE; const q = near(G, 40); return q ? q.x : 0;
  }
  const near = (G, l) => G.reds.filter(r => !r.dead && r.d > G.p && r.d - G.p < l).sort((a, b) => a.d - b.d)[0];
  return { W, LANE, EDGE, GUNS, DPS, BOSS, start, step, stars, squad, bot, eDps };
})();
if (typeof module !== 'undefined') module.exports = Shoot;
