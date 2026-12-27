// Le jeu de tir à l'écran : relie les règles (shoot.js) au décor (scene.js), aux sons et aux effets.
const ShootView = ctx => {
  const S = Scene3, { put, label, burst, shot } = S, { tone, hiss, calm, fmt } = ctx, SZ = 1.45;
  let G = null, men = [], floats = [], rings = [], shotT = 0, tickT = 0, muzzle = 0, wallT = 0;
  const RED = ['#e0251b', '#8d0f0c', '#ff6a50'], WOOD = ['#a8691f', '#c08433', '#8a5115', '#5c6b80'], FIRE = ['#ffd23f', '#ff8a1f', '#e0401b', '#fff3c4'];

  function start(o) { G = Shoot.start(o); men = []; floats = []; rings = []; wallT = 0; G.rx = Shoot.squad(G.n).rx; ranks(true); return G; }
  function slot(i, q) { const r = Math.floor(i / q.cols), last = r === Math.floor((q.m - 1) / q.cols), w = last ? (q.m - 1) % q.cols + 1 : q.cols; return [(i % q.cols - (w - 1) / 2) * .64 + (r % 2 && !last ? .12 : 0), r * .78 - Math.min(1.6, q.m / q.cols * .3)]; }
  function ranks(snap, src) {
    const q = Shoot.squad(G.n);
    while (men.length < q.m) { const i = men.length, [x, z] = slot(i, q); men.push(snap ? { x: G.x + x, z, ph: i, pop: 1 } : { x: src ? src.x : G.x + x, z: src ? -(src.d - G.p) : 4, ph: Math.random() * 6, pop: 0 }); }
    while (men.length > q.m) { const u = men.shift(); ctx.toss(S.blue, u.x, u.z - G.p, 0, SZ, 1); }
  }
  const boom = (x, d, big) => { burst(x, .8, -d, big ? 44 : 9, FIRE, { w: big ? 3 : 1, dz: big ? 3 : 1, up: big ? 9 : 5, v: big ? 7 : 4, life: big ? 1 : .55, sx: .24, sy: .24, sz: .24 }); rings.push({ x, d, t: 0, r: big ? 5.5 : 2 }); };

  function step(dt) {
    muzzle -= dt; shotT -= dt; tickT -= dt; wallT += dt;
    const t = Shoot.squad(G.n).rx; G.rx += (t - G.rx) * Math.min(1, dt * 7);
    Shoot.step(G, dt);
    for (const e of G.ev) {
      const o = e.o;
      if (e.e === 'shot') { muzzle = .05; if (shotT <= 0) { shotT = .075; const g = G.gun; g === 4 ? (hiss(420, .22, .45), tone(150, 0, .12, 'sawtooth', .1, 60)) : g === 2 ? hiss(900, .12, .5) : (hiss(1700 + Math.random() * 500, .045, .22), tone(240, 0, .04, 'square', .05, 110)); } }
      else if (e.e === 'kill') { ctx.toss(o.elite ? S.knights : S.red, o.x, -o.d, Math.PI, SZ * o.s, -1); if (o.elite) burst(o.x, 1, -o.d, 8, ['#aeb8c6', '#c9962e'], { up: 5 }); ctx.pop(); }
      else if (e.e === 'tick') { if (tickT <= 0 && floats.length < 16) { tickT = .05; floats.push({ x: e.x + (Math.random() - .5) * .8, d: e.d - .8, t: 0, v: Math.max(1, Math.round(e.v)) }); } }
      else if (e.e === 'plus') { ranks(false, o); ctx.snd.plus(); if (o.mesh) { S.drop(o.mesh); o.mesh = null; } burst(o.x, .8, -o.d, 5, ['#4aa0ff', '#fff'], { w: 2, up: 4 }); }
      else if (e.e === 'crate') {
        if (o.mesh) { S.drop(o.mesh); o.mesh = null; } burst(o.x, 1, -o.d, 24, o.kind === 'giant' ? ['#cfd2d6', '#ffc62e'] : WOOD, { w: 2.2, up: 7, v: 5, sx: .16, sy: .7, sz: .07, life: 1.2 }); ctx.snd.crash();
        if (o.kind === 'renfort') ranks(false, o); if (o.kind !== 'tnt') ctx.snd.good();
        ctx.flash({ gun: Shoot.GUNS[o.gun || 0].name, giant: 'Géant doré', turbo: 'Tir doublé', bombe: 'Bombe', bouclier: 'Bouclier', renfort: '+' + o.v + ' tireurs', tnt: '' }[o.kind]);
      }
      else if (e.e === 'plank') { if (o.mesh) { S.drop(o.mesh); o.mesh = null; } burst(o.x, 1, -o.d, 22, WOOD, { w: 2.2, up: 7, v: 5, sx: .16, sy: .7, sz: .07, life: 1.1 }); ctx.snd.crash(); }
      else if (e.e === 'boom') { boom(e.x, e.d, e.big); if (e.big) { ctx.shake(.45); ctx.snd.crash(); } else hiss(260, .2, .55); }
      else if (e.e === 'hurt') { ranks(); ctx.shake(Math.min(.4, .1 + e.k * .02)); tone(170, 0, .16, 'sawtooth', .22, 80); burst(e.x, .7, -e.d, 8, RED, { up: 4 }); }
      else if (e.e === 'block') { tone(1200, 0, .1, 'triangle', .3, 700); burst(e.x, .8, -e.d, 6, ['#4aa0ff', '#dff0ff'], { up: 4 }); }
      else if (e.e === 'boss') { ctx.flash(G.boss.name); ctx.shake(.5); [98, 92, 73].forEach((f, i) => tone(f, i * .22, .4, 'sawtooth', .5)); }
      else if (e.e === 'stomp') { ctx.shake(.22); tone(70, 0, .25, 'sine', .9, 38); burst(o.x, .2, -o.d + 1, 10, ['#b9a888', '#8d7a64'], { w: 3, up: 3 }); }
      else if (e.e === 'bossdown') { ctx.toss(S.bossM, o.x, -o.d, Math.PI, 4.4, -1); boom(o.x, o.d, true); burst(0, 5, -o.d, 130, ['#ffc62e', '#2563ee', '#e0251b', '#ffffff', '#2fb457'], { w: 9, dz: 7, up: 9, v: 4, g: 9, life: 2.4, sx: .2, sz: .03 }); ctx.bossDown(G); }
      else if (e.e === 'lost') { while (men.length) { const u = men.pop(); ctx.toss(S.blue, u.x, u.z - G.p, 0, SZ, 1); } ctx.lost(G); }
    }
    G.ev.length = 0; ranks();
    for (const list of [G.crates, G.panels, G.barrels]) for (const o of list) if (o.mesh && (o.d < G.p - 12)) { S.drop(o.mesh); o.mesh = null; o.off = true; }
    glide(dt);
  }
  function glide(dt) { // mouvement souple des tireurs, chiffres et ondes
    const q = Shoot.squad(G.n), k = 1 - Math.exp(-11 * dt);
    men.forEach((u, i) => { const [x, z] = slot(i, q); u.x += (Math.max(-4.95, Math.min(4.95, G.x + x)) - u.x) * k; u.z += (z - u.z) * k * .8; u.pop = Math.min(1, u.pop + dt * 4); });
    for (const f of floats) f.t += dt; floats = floats.filter(f => f.t < .55); for (const r of rings) r.t += dt; rings = rings.filter(r => r.t < .35);
  }

  function draw(time, moving) {
    const p = G.p, seen = d => d - p < 100 && d - p > -12, run = moving && !G.fighting, act = moving || G.over === 'won';
    men.forEach((u, i) => { const y = u.pop < 1 ? Math.sin(u.pop * Math.PI) * .8 : 0; for (const m of [S.gunner, S.guns[G.gun]]) put(m, u.x, y, u.z - p, 0, run ? -.06 : 0, SZ, u.ph, run ? 1 : 0);
      if (muzzle > 0 && (i % 3) === (time * 40 | 0) % 3) { const g = G.gun === 4 ? 1.75 : 1.35; shot(u.x, SZ * .62, u.z - p - g, .3, .75, 'w'); shot(u.x, SZ * .62, u.z - p - g - .2, .17, 1.15, 'o'); } });
    for (const a of G.giants) { put(S.gold, a.x, 0, -p - a.off, 0, 0, 3, 2, run ? .4 : 0); if (act && !G.over && (time * 12 | 0) % 2) shot(a.x, 1.9, -p - a.off - 3.2, .5, 1.3, 'w'); }
    if (G.shield > 0) { const n = 14; for (let i = 0; i < n; i++) { const a = i / n * Math.PI - Math.PI + time % (Math.PI / n); shot(G.x + Math.cos(a) * (G.rx + 1), .5 + .15 * Math.sin(time * 6 + i), -p + Math.sin(a) * 2.2, .22, .22, 'w', .5); } label('' + G.shield, 'block', G.x + G.rx + 1.3, .8, -p, .9); }
    for (const b of G.bullets) { const y = b.k === 9 ? 1.9 : .9; if (b.k === 4) { shot(b.x, y, -b.d, .26, .8, 'o'); shot(b.x, y, -b.d + .7, .2, .9, 'g'); } else shot(b.x, y, -b.d, b.k === 9 ? .24 : .13, b.k === 2 ? .5 : .95, 'y'); }
    for (const r of rings) { const n = 16, R = r.r * (.3 + r.t / .35 * .7); for (let i = 0; i < n; i++) { const a = i / n * 6.283; shot(r.x + Math.cos(a) * R, .4, -r.d + Math.sin(a) * R, .5 * (1 - r.t / .35), .5 * (1 - r.t / .35), i % 2 ? 'o' : 'y'); } if (r.t < .1) shot(r.x, 1, -r.d, r.r * .3, r.r * .3, 'w'); }
    for (const o of G.reds) {
      if (o.dead || !seen(o.d)) continue; const go = act && o.d - p < 58 ? 1 : 0; put(o.elite ? S.knights : S.red, o.x, 0, -o.d, Math.PI + Math.sin(o.ph) * .12, o.flash > 0 ? .16 : go ? -.06 : 0, SZ * o.s, o.ph, go * (o.elite ? .7 : 1)); if (o.flash > 0) o.flash -= .016;
      if (o.elite && o.hp < o.max) S.bar(o.x, 2.9, -o.d, 1.5, o.hp / o.max, '#f04a34');
    }
    for (const o of G.crates) {
      if (o.dead || o.off || !seen(o.d)) continue; if (!o.mesh) o.mesh = S.prop(o); const g = o.mesh, hit = o.flash > 0 ? .05 : 0; if (hit) o.flash -= .016; g.scale.setScalar(1 + hit);
      if (o.kind === 'giant') put(S.gold, o.x, 1.6, -o.d, Math.PI * .85, 0, 3, 0, 0); else if (o.kind === 'renfort') for (const s of [-.42, .42]) put(S.gunner, o.x + s, 1.95, -o.d, 0, 0, SZ * .85, 0, 0);
      else if (o.kind === 'gun') g.top.rotation.set(.25, Math.PI / 2 - .35 + Math.sin(time * 2) * .2, 0); else g.top.rotation.y = Math.sin(time * 2.4) * .6;
      if (g.halo) g.halo.scale.setScalar(.9 + .1 * Math.sin(time * 7)); g.top.position.y = g.h + .1 + Math.sin(time * 3) * .08;
      label(o.kind === 'tnt' ? 'TNT' : fmt(Math.ceil(o.hp)), o.kind === 'giant' ? 'block' : 'barrel', o.x, o.kind === 'giant' ? .85 : 1.1, -o.d + 1.05, o.kind === 'tnt' ? 1 : 1.35);
    }
    for (const o of G.panels) { if (o.off || o.got || !seen(o.d)) continue; if (!o.mesh) { o.mesh = S.pane(o.v); o.mesh.position.set(o.x, .75, -o.d); } }
    for (const o of G.barrels) { if (o.dead || o.off) continue; if (!o.mesh) o.mesh = S.prop(Object.assign(o, { kind: 'roll' })); o.mesh.position.z = -o.d; o.mesh.children[0].rotation.x = o.d * .8; label(fmt(Math.ceil(o.hp / o.k)), 'barrel', o.x, 1.3, -o.d + 1.05, 1.4); }
    const B = G.boss; if (B) { put(S.bossM, B.x, 0, -B.d, Math.PI, (B.act > 0 && B.act < .35 ? .25 : 0) + Math.sin(time * 5) * .03, B.type === 2 ? 3.6 : 4.4, 0, .55); }
    for (const f of floats) label('-' + f.v, 'dmg', f.x, 1.6 + f.t * 3, -f.d, .8 * (1 - f.t));
    if (G.n > 0) label(fmt(G.n), 'blue', G.x, .4, -p + Math.max(1.8, (men.length ? men[men.length - 1].z : 0) + 1.2), 1.35);
  }
  return { start, step, draw, glide, get G() { return G; } };
};
