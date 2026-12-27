// Règles de la montagne : les camions descendent les lacets, chargent à chaque étage, passent sous les machines et vendent en bas.
// Aucune dépendance à l'affichage. Les distances se mesurent le long de la route, 0 au sommet.
const Mount = (() => {
  const SITES = [
    { name: 'Le mont des Pins', k: 1, top: 6, items: ['log', 'plank', 'chair'], tools: ['Scie', 'Menuiserie', 'Vernis'] },
    { name: 'Le canyon rouge', k: 30, top: 7, items: ['stone', 'brick', 'cabin'], tools: ['Concasseur', 'Briqueterie', 'Atelier'] },
    { name: 'Le pic glacé', k: 900, top: 8, items: ['ore', 'ingot', 'ring'], tools: ['Tri', 'Fonderie', 'Bijouterie'] },
    { name: 'Le volcan', k: 27000, top: 8, items: ['obs', 'gem', 'crown'], tools: ['Foreuse', 'Taille', 'Joaillerie'] },
  ];
  const MAXL = 4, PER = 4, TIERS = 12, R = 6.2, H = 3; // demi-longueur d'un étage, hauteur d'un étage
  const LW = 1.3, depth = F => F.lanes * LW + 2.2, turn = F => Math.PI * depth(F) / 2, floorLen = F => 2 * R + turn(F), total = F => F.h * floorLen(F) + 2 * R + 5;
  const nice = v => { const e = 10 ** Math.max(0, Math.floor(Math.log10(v)) - 1); return Math.round(v / e) * e; };
  const worth = t => 3.5 ** t, tool = F => 1 + .3 * F.m, tools = F => F.m >= 10 ? 3 : F.m >= 5 ? 2 : F.m >= 1 ? 1 : 0, wood = h => { let s = 1; for (let j = 1; j <= h; j++) s += 1.3 ** j; return s; };
  const speed = F => 3.6 * (1 + .1 * F.v) * (F.boost > 0 ? 1.8 : 1), load = (F, t, h) => 2.2 * F.def.k * worth(t.t) * wood(h);
  const base = F => Math.max(0, F.best - 4), maxTrucks = F => F.lanes * PER;
  const cost = {
    truck: F => nice(10 * F.def.k * 1.1 ** F.bought), up: F => F.h >= F.def.top ? Infinity : nice(180 * F.def.k * 3.5 ** (F.h - 1)), lane: F => F.lanes >= MAXL ? Infinity : nice(260 * F.def.k * 9 ** (F.lanes - 1)),
    tool: F => F.m >= 15 ? Infinity : nice(60 * F.def.k * 1.95 ** F.m), speed: F => F.v >= 10 ? Infinity : nice(45 * F.def.k * 2.3 ** F.v), merge: () => 0,
  };
  function start(i, sv) {
    sv = sv || {}; const F = { i, def: SITES[i], money: sv.m === undefined ? 10 * SITES[i].k : sv.m, earned: sv.e || 0, h: Math.min(SITES[i].top, sv.h || 1), lanes: Math.min(MAXL, sv.l || 1), m: sv.w || 0, v: sv.v || 0, bought: sv.b || 0, best: 0, trucks: [], ev: [], boost: 0, t: 0, rate: sv.r || 0, sold: 0, rt: 0, done: !!sv.d };
    (sv.c || []).slice(0, maxTrucks(F)).forEach((t, k) => add(F, t, k)); return F;
  }
  const pack = F => ({ m: Math.floor(F.money), e: Math.floor(F.earned), h: F.h, l: F.lanes, w: F.m, v: F.v, b: F.bought, c: F.trucks.map(t => t.t), r: +F.rate.toFixed(3), d: F.done ? 1 : 0, t: Date.now() });
  function add(F, t, k) { const n = Array(F.lanes).fill(0); F.trucks.forEach(q => n[q.lane]++); const o = { t, lane: n.indexOf(Math.min(...n)), s: k ? -k * 2.6 : -1, v: 0, got: 0, val: 0, tool: 0, stop: 0, st: -1, id: F.uid = (F.uid || 0) + 1 }; F.trucks.push(o); F.best = Math.max(F.best, t); return o; }

  // Trois camions identiques en donnent un plus gros.
  function trio(F) { const c = {}; let b = null; for (const t of F.trucks) if (t.t < TIERS - 1) { (c[t.t] = c[t.t] || []).push(t); if (c[t.t].length >= 3 && (b === null || t.t < b)) b = t.t; } return b === null ? null : c[b].slice(0, 3); }
  const can = (F, k) => k === 'merge' ? !!trio(F) : F.money >= cost[k](F) && (k !== 'truck' || F.trucks.length < maxTrucks(F));
  function buy(F, k) {
    if (!can(F, k)) return false; F.money -= cost[k](F);
    if (k === 'truck') { F.bought++; F.ev.push({ e: 'truck', t: add(F, base(F)) }); }
    if (k === 'merge') { const [a, b, c] = trio(F).sort((p, q) => q.s - p.s); F.ev.push({ e: 'merge', a, from: [b, c] }); F.trucks = F.trucks.filter(t => t !== b && t !== c); a.t++; a.val = a.val * 3.5; F.best = Math.max(F.best, a.t); }
    if (k === 'up') { const l = floorLen(F); F.h++; F.trucks.forEach(t => { t.s += l; t.st += t.st >= 0 ? 1 : 0; }); if (F.h >= F.def.top && !F.done) { F.done = true; F.ev.push({ e: 'top' }); } F.ev.push({ e: 'up' }); }
    if (k === 'lane') { const a = total(F); F.lanes++; const b = total(F); F.trucks.forEach(t => { if (t.s > 0) t.s *= b / a; }); F.ev.push({ e: 'lane' }); }
    if (k === 'tool') { F.m++; F.ev.push({ e: 'tool', isNew: F.m === 1 || F.m === 5 || F.m === 10 }); } if (k === 'speed') { F.v++; F.ev.push({ e: 'speed' }); } return true;
  }
  // Arrêts : un poste de chargement au milieu de chaque étage, les machines puis le quai en bas.
  const stops = F => { const l = floorLen(F), L = []; for (let j = 0; j < F.h; j++) L.push({ s: j * l + R, k: 'load', f: F.h - j }); const b = F.h * l; for (let j = 0; j < tools(F); j++) L.push({ s: b + 2.2 + j * 3, k: 'tool', j }); L.push({ s: b + 2 * R - .6, k: 'sell' }); return L; };
  function step(F, dt) {
    F.t += dt; F.boost = Math.max(0, F.boost - dt); const S = stops(F), v = speed(F), end = total(F), T = (F.boost > 0 ? .6 : 1) / (1 + .06 * F.v);
    for (let k = 0; k < F.lanes; k++) {
      const L = F.trucks.filter(t => t.lane === k).sort((a, b) => b.s - a.s); let ahead = Infinity;
      for (const t of L) {
        if (t.stop > 0) { t.stop -= dt; t.v = 0; ahead = t.s; continue; }
        const next = S[t.st + 1], lim = Math.min(next ? next.s : Infinity, ahead - 2.5), was = t.s; t.jam = ahead - 2.5 < t.s + .2; t.s = Math.min(lim > t.s ? lim : t.s, t.s + v * dt); t.v = (t.s - was) / dt; ahead = t.s;
        if (next && t.s >= next.s - 1e-6) { t.st++; if (next.k === 'load') { t.got++; t.stop = .75 * T; F.ev.push({ e: 'load', t, f: next.f }); } else if (next.k === 'tool') { t.tool = next.j + 1; t.stop = .5 * T; F.ev.push({ e: 'cut', t, j: next.j }); } else { const m = load(F, t, t.got) * tool(F); t.got = 0; t.stop = .6 * T; F.money += m; F.earned += m; F.sold += m; F.ev.push({ e: 'sell', t, m }); } }
        if (t.s >= end) { t.s = -1.5; t.st = -1; t.got = t.tool = 0; const n = Array(F.lanes).fill(0); F.trucks.forEach(q => q !== t && n[q.lane]++); const free = n.indexOf(Math.min(...n)); if (n[free] < n[t.lane]) t.lane = free; const tail = Math.min(0, ...F.trucks.filter(q => q !== t && q.lane === t.lane && q.s < 3).map(q => q.s - 2.6)); t.s = Math.min(t.s, tail); }
      }
    }
    if ((F.rt += dt) > 12) { const r = F.sold / F.rt; F.rate = F.rate ? F.rate * .4 + r * .6 : r; F.rt = 0; F.sold = 0; }
  }
  // Position sur la route : lacets qui changent de sens à chaque étage. Renvoie x, y, z, cap et pente.
  function at(F, s, off = 0) {
    const D = depth(F), l = floorLen(F), j = Math.min(F.h, Math.max(0, Math.floor(s / l))), f = F.h - j, u = s - j * l, d = f % 2 ? -1 : 1, z = (F.h - f) * D - F.h * D, y = f * H; // sens : l'étage 0 va vers la droite
    if (u <= 2 * R || f === 0) return { x: d * (u - R), y, z: z + d * off, a: d > 0 ? 0 : Math.PI, p: 0, f }; const w = (u - 2 * R) / turn(F), t = w * Math.PI, r = D / 2 - d * off;
    return { x: d * (R + Math.sin(t) * r), y: y - H * w, z: z + D / 2 - Math.cos(t) * r, a: d > 0 ? -t : Math.PI + t, p: Math.atan2(H, turn(F)), f };
  }
  const lane = (F, k) => (k - (F.lanes - 1) / 2) * LW;
  const away = (sv, now) => sv && sv.r ? Math.floor(sv.r * .25 * Math.min(7200, Math.max(0, (now - sv.t) / 1000))) : 0;
  const perSec = F => { const L = total(F) / speed({ v: F.v, boost: 0 }) + F.h * .8 + 2; return F.trucks.reduce((a, t) => a + load(F, t, F.h) * tool(F), 0) / L; };
  function bot(F) { // achète ce qui rapporte le plus vite
    F.boost = Math.sin(F.t * .7) > .2 ? .2 : F.boost; if (can(F, 'merge')) return buy(F, 'merge');
    const now = perSec(F) || .1, G = { truck: F.trucks.length < maxTrucks(F) ? worth(base(F)) / Math.max(1, F.trucks.reduce((a, t) => a + worth(t.t), 0)) : 0, up: wood(F.h + 1) / wood(F.h) * (F.h + 1.5) / (F.h + 2.5) - 1, lane: F.trucks.length >= maxTrucks(F) - 1 ? .5 : .15, tool: .3 / tool(F), speed: .08 };
    let b = null; for (const k in G) { const c = cost[k](F); if (!isFinite(c) || !G[k]) continue; const q = c / now / G[k] + c / now; if (!b || q < b.q) b = { q, k }; } if (b) buy(F, b.k);
  }
  return { SITES, TIERS, R, H, LW, start, pack, step, buy, can, cost, trio, stops, at, lane, depth, floorLen, total, tools, tool, speed, maxTrucks, base, away, bot, perSec, load };
})();
if (typeof module !== 'undefined') module.exports = Mount;
