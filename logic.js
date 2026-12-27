// Règles et génération des niveaux. Aucune dépendance à l'affichage.
// Objet d'un parcours : {t:'gate'|'grey'|'enemy'|'barrel'|'spikes'|'boss', v, op, x, hw, d, side, forced, sec}
const Logic = (() => {
  const LANE = 2.6, GAP = 17;

  function rng(seed) {
    let a = (seed * 2654435761) >>> 0;
    return () => {
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // Effet d'un objet sur une armée de n soldats. 0 = armée perdue.
  function apply(it, n) {
    if (n <= 0) return 0;
    if (it.t === 'grey') return n + it.v;
    if (it.t === 'gate') {
      if (it.op === '+') return n + it.v;
      if (it.op === '×') return n * it.v;
      if (it.op === '÷') return Math.ceil(n / it.v);
      return Math.max(0, n - it.v);
    }
    return Math.max(0, n - it.v);
  }
  const run = (list, n) => list.reduce((m, it) => apply(it, m), n);

  function round(v) {
    v = Math.max(1, v);
    if (v < 20) return Math.round(v);
    if (v < 200) return Math.round(v / 5) * 5;
    if (v < 1000) return Math.round(v / 10) * 10;
    return Math.round(v / 50) * 50;
  }
  // Les ennemis et tonneaux ont des nombres moins ronds : c'est là qu'on se trompe.
  const odd = v => (v < 100 ? Math.max(1, Math.round(v)) : Math.round(v / 5) * 5);

  function gen({ seed, start, diff, n, z0 = 0, frac }) {
    const R = rng(seed), rnd = (a, b) => a + (b - a) * R(), pick = a => a[Math.floor(R() * a.length)];
    const items = [], walls = [], secs = [];
    let N = start, d = z0 + 18, last = '';

    // Fourchette de croissance visée : l'armée grossit vite au début puis se stabilise.
    const window_ = () => N < 20 ? [1.5, 4.5] : N < 150 ? [1.2, 2.6] : N < 700 ? [1, 1.9] : N < 1800 ? [.6, 1.2] : [.3, .7];

    const good = m => {
      const r = R();
      if (N > 900) return { t: 'gate', op: '+', v: round(m * rnd(.1, .4)) };
      if (r < .45) return { t: 'gate', op: '+', v: round(Math.max(5, m * rnd(.4, 1.8))) };
      return { t: 'gate', op: '×', v: m > 250 ? 2 : pick([2, 2, 3]) };
    };
    const bad = m => R() < .5 ? { t: 'gate', op: '−', v: round(Math.max(2, m * rnd(.2, .6))) } : { t: 'gate', op: '÷', v: pick([2, 2, 3]) };

    function gates() {
      const [lo, hi] = window_();
      let L, Rr, a, b, k = 0;
      do {
        L = good(N);
        Rr = diff > 1 && R() < .25 ? bad(N) : good(N);
        if (N > 900) { L = bad(N); Rr = R() < .5 ? bad(N) : good(N); }
        if (R() < .5) [L, Rr] = [Rr, L];
        a = apply(L, N); b = apply(Rr, N);
      } while (++k < 60 && (a === b || Math.max(a, b) < N * lo * .8 || Math.max(a, b) > N * hi * 1.2 || Math.min(a, b) > Math.max(a, b) * .93));
      if (a === b) { L = { t: 'gate', op: '+', v: 10 }; Rr = { t: 'gate', op: '+', v: 5 }; a = N + 10; b = N + 5; }
      const s = a > b ? -1 : 1;
      add(L, -LANE, d, { hw: 2.4, side: -1, forced: true });
      add(Rr, LANE, d, { hw: 2.4, side: 1, forced: true });
      secs.push({ type: 'gates', d, best: s });
      N = Math.max(a, b); d += 21;
    }

    function lane(len) {
      const out = []; let m = N;
      for (let i = 0; i < len; i++) {
        const r = R(), q = Math.max(m, 4); let it;
        if (r < .30) it = { t: 'grey', v: round(Math.max(5, Math.min(q, 700) * rnd(.4, 2.2))) };
        else if (r < .58) it = { t: 'enemy', v: odd(q * rnd(.15, diff > 2 ? 1.3 : .85)) };
        else if (r < .74) it = { t: 'barrel', v: odd(q * rnd(.15, diff > 2 ? 1.2 : .8)) };
        else if (r < .95) it = q < 60 && R() < .35 ? { t: 'gate', op: '×', v: pick([4, 5, 6]) } : { t: 'gate', op: '×', v: pick([2, 2, 3]) };
        else it = bad(q);
        if (out.length && out[out.length - 1].t === it.t) { i--; continue; }
        out.push(it); m = apply(it, m);
      }
      return out;
    }

    function corridor() {
      const [lo, hi] = window_();
      const len = diff > 7 && R() < .5 ? 3 : 2;
      let A, B, a, b, k = 0, ok = false;
      while (++k < 500 && !ok) {
        A = lane(len); B = lane(len); a = run(A, N); b = run(B, N);
        const M = Math.max(a, b), m = Math.min(a, b);
        const lure = m === 0 ? (diff > 2 && R() < .35) : (m > M * (diff > 5 ? .5 : .25) && m < M * .92);
        ok = M >= N * lo && M <= N * hi && lure && A[0].t + A[1].t !== B[0].t + B[1].t;
      }
      if (!ok) return gates();
      const first = d + 8, step = 12;
      const put = (l, s) => l.forEach((it, i) => add(it, s * LANE, first + i * step, { hw: 2.1, side: s, forced: true, lane: true }));
      put(A, -1); put(B, 1);
      const end = first + (len - 1) * step + 1.5;
      walls.push({ d0: d, d1: end });
      secs.push({ type: 'corridor', d, best: a > b ? -1 : 1 });
      N = Math.max(a, b); d = end + 17;
    }

    // Zone libre : tout s'évite, les soldats gris se ramassent.
    function dodge() {
      const rows = diff > 4 ? 3 : 2; let s = R() < .5 ? -1 : 1;
      const kinds = diff > 2 ? ['barrel', 'spikes', 'enemy'] : ['barrel', 'enemy'];
      const k = pick(kinds);
      for (let i = 0; i < rows; i++) {
        const kind = R() < .7 ? k : pick(kinds), dd = d + i * GAP;
        if (kind === 'spikes') add({ t: 'spikes', v: 0 }, s * 2.5, dd, { hw: 2.4 });
        else if (kind === 'barrel') add({ t: 'barrel', v: odd(Math.max(4, N * rnd(.3, .9))) }, s * 2.7, dd, { hw: 1.5 });
        else add({ t: 'enemy', v: odd(Math.max(4, N * rnd(.3, .8))) }, s * 2.7, dd, { hw: 1.7 });
        if (R() < .75) {
          const v = round(Math.max(3, Math.min(N, 800) * rnd(.08, .25)));
          add({ t: 'grey', v }, -s * 2.8, dd, { hw: 1.2 }); N += v;
        }
        s = -s;
      }
      secs.push({ type: 'dodge', d }); d += (rows - 1) * GAP + 18;
    }

    function front() {
      const v = odd(Math.max(3, N * rnd(.2, .45)));
      add({ t: 'enemy', v }, 0, d, { hw: 5, forced: true, side: 0, wide: true });
      secs.push({ type: 'front', d }); N -= v; d += 19;
    }

    function moving() {
      const v = N > 300 ? 2 : pick([2, 3]);
      const it = N > 900 ? { t: 'gate', op: '+', v: round(N * .15) } : { t: 'gate', op: '×', v };
      add(it, 0, d, { hw: 1.5, move: rnd(1, 1.5) });
      N = apply(it, N); secs.push({ type: 'moving', d }); d += 20;
    }

    function add(it, x, dd, more) { items.push(Object.assign(it, { x, d: dd, sec: secs.length }, more)); }

    for (let i = 0; i < n; i++) {
      let bag = ['corridor', 'corridor', 'corridor', 'gates', 'gates', 'dodge', 'dodge', 'front'];
      if (diff >= 6) bag.push('moving');
      if (i === 0) bag = diff === 1 ? ['gates'] : ['gates', 'corridor'];
      if (diff === 1 && i === 1) bag = ['corridor'];
      let t; do t = pick(bag); while (t === last && bag.some(b => b !== last));
      if (t === 'front' && N < 15) t = 'corridor';
      last = t;
      ({ gates, corridor, dodge, front, moving })[t]();
    }
    const best = N, boss = Math.max(3, odd(best * frac));
    d += 4;
    items.push({ t: 'boss', v: boss, x: 0, d, hw: 5, forced: true, side: 0, sec: secs.length });
    return { items, walls, secs, best, boss, end: d, start };
  }

  const level = (lv, start) => gen({ seed: lv * 7 + 3, start, diff: lv, n: 4 + Math.min(6, Math.floor(lv / 2)), frac: Math.min(.84, .45 + lv * .015) });
  const wave = (w, start, z0, seed) => gen({ seed: seed + w * 101, start, diff: w + 2, n: 4 + Math.min(3, Math.floor(w / 3)), z0, frac: Math.min(.86, .45 + w * .03) });
  const stars = (n, best) => n >= best * .95 ? 3 : n >= best * .7 ? 2 : 1;

  return { rng, LANE, apply, run, gen, level, wave, stars };
})();
if (typeof module !== 'undefined') module.exports = Logic;
