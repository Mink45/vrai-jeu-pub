// Règles des exploitations (fermes, forêt, mine) : récolter, transformer, vendre, réinvestir. Aucune dépendance à l'affichage.
// Repère au sol : x vers le comptoir des piétons, z vers la route. Chaque lieu a son propre plan.
const Farm = (() => {
  const ITEMS = { // prix de base, avant le multiplicateur de la ferme
    egg: ['Œuf', 3], corn: ['Maïs', 5], waffle: ['Gaufre', 9], popcorn: ['Pop-corn', 14],
    wheat: ['Blé', 3], berry: ['Fraise', 5], bread: ['Pain', 9], cake: ['Gâteau', 24],
    milk: ['Lait', 4], cheese: ['Fromage', 11], ice: ['Glace', 25],
    apple: ['Pomme', 4], tomato: ['Tomate', 6], juice: ['Jus', 11], sauce: ['Sauce', 16], pie: ['Tarte', 27],
    fish: ['Poisson', 5], rice: ['Riz', 5], coco: ['Noix de coco', 7], drink: ['Cocktail', 16], grill: ['Poisson grillé', 13], sushi: ['Sushi', 29],
    sun: ['Tournesol', 6], flour: ['Farine', 9], oil: ['Huile', 15], cookie: ['Biscuit', 34], wool: ['Laine', 5], honey: ['Miel', 7], pumpkin: ['Citrouille', 7], sweater: ['Pull', 14], soup: ['Soupe', 17], candy: ['Bonbon', 34],
    grape: ['Raisin', 5], tulip: ['Tulipe', 7], jam: ['Confiture', 13], perfume: ['Parfum', 19], gift: ['Coffret', 46],
    log: ['Rondin', 4], mush: ['Champignon', 5], plank: ['Planche', 10], chair: ['Chaise', 24], stone: ['Pierre', 5], brick: ['Brique', 13], cabin: ['Cabane', 42],
    ore: ['Minerai', 5], coal: ['Charbon', 5], gem: ['Gemme', 9], ingot: ['Lingot', 20], ring: ['Bague', 48],
  };
  // src : [produit, genre, plan] ; plan : centre x z, colonnes c et rangées r (ou taille w h d'un enclos), d = côté du dépôt, m = machine à conduire ('ride') ou automatique ('auto').
  // proc : [produit, ingrédients, nom de la machine, x, z, côté où elle s'ouvre : e ou s] ; map : bords du bâtiment, flip = plan vu en miroir.
  const FARMS = [
    { name: 'La basse-cour', k: 1, map: {}, src: [['egg', 'hen', { x: -5.2, z: -7, w: 4.9, h: 3.5 }], ['corn', 'crop', { x: 2.4, z: -8, c: 9, r: 5, m: 'ride' }]],
      proc: [['waffle', ['egg'], 'Gaufrier', -8.5, -1.9, 'e'], ['popcorn', ['corn'], 'Machine pop-corn', -8.5, 2.2, 'e']] },
    { name: 'La boulangerie', k: 4, map: { hand: [0, 1.5] }, src: [['wheat', 'crop', { x: -14.8, z: 1.2, c: 8, r: 11, d: 'e', m: 'ride' }], ['berry', 'crop', { x: 3.6, z: -7.1, c: 6, r: 3 }]],
      proc: [['bread', ['wheat'], 'Four à pain', -7.2, -5, 's'], ['cake', ['wheat', 'berry'], 'Pâtisserie', -2.6, -5, 's']] },
    { name: 'La laiterie', k: 14, map: { flip: 1, x1: 8.4 }, src: [['milk', 'cow', { x: -4.4, z: -8, w: 8.6, h: 5.4, n: 6 }], ['berry', 'crop', { x: 4.8, z: -8, c: 7, r: 5, m: 'auto' }]],
      proc: [['cheese', ['milk'], 'Fromagerie', -8.5, -1.6, 'e'], ['ice', ['milk', 'berry'], 'Glacier', -8.5, 3.6, 'e']] },
    { name: 'Le verger', k: 45, map: { x1: 8.2, z1: 8.4, hand: [0, 1] }, src: [['apple', 'tree', { x: -14, z: -2.4, c: 4, r: 4, d: 'e' }], ['tomato', 'crop', { x: 4.6, z: -7.6, c: 7, r: 4 }], ['wheat', 'crop', { x: -14.4, z: 4.9, c: 8, r: 6, d: 'e', m: 'ride' }]],
      proc: [['juice', ['apple'], 'Pressoir', -8.4, -5, 's'], ['sauce', ['tomato'], 'Conserverie', -4.3, -5, 's'], ['pie', ['apple', 'wheat'], 'Four à tartes', -.2, -5, 's']] },
    { name: 'Le lagon', k: 140, map: { flip: 1, x1: 8.2, hand: [0, 1] }, src: [['coco', 'tree', { x: -13.4, z: 4.2, c: 3, r: 3, d: 'e' }], ['fish', 'pond', { x: -14, z: -2.6, w: 6.4, h: 6, d: 'e' }], ['rice', 'crop', { x: 4.9, z: -8, c: 7, r: 5, m: 'auto' }]],
      proc: [['drink', ['coco'], 'Bar à cocktails', -8.4, -5, 's'], ['grill', ['fish'], 'Gril', -4.3, -5, 's'], ['sushi', ['fish', 'rice'], 'Atelier sushi', -.2, -5, 's']] },
    { name: 'La grande plaine', k: 450, first: 1, map: { x1: 9, z1: 8.4, hand: [2, 1] }, src: [['wheat', 'crop', { x: -16.6, z: .6, c: 11, r: 14, d: 'e', m: 'ride' }], ['sun', 'crop', { x: 1.6, z: -9.4, c: 15, r: 7, m: 'auto' }]],
      proc: [['flour', ['wheat'], 'Moulin', -7.4, -1.9, 'e'], ['oil', ['sun'], 'Huilerie', -7.4, 2.2, 'e'], ['cookie', ['flour', 'oil'], 'Biscuiterie', -7.4, 6.3, 'e']] },
    { name: 'Le ranch', k: 1400, map: { flip: 1, x1: 8.6, z1: 8, hand: [0, 1] }, src: [['wool', 'sheep', { x: -3.8, z: -8.4, w: 9.4, h: 6, n: 7 }], ['honey', 'hive', { x: 5.2, z: -7.4, w: 5.6, h: 4 }], ['pumpkin', 'crop', { x: -15, z: 2, c: 8, r: 10, d: 'e', m: 'ride' }]],
      proc: [['sweater', ['wool'], 'Tricoteuse', -8.6, -3, 'e'], ['soup', ['pumpkin'], 'Marmite', -8.6, 1.1, 'e'], ['candy', ['honey', 'pumpkin'], 'Confiserie', -8.6, 5.2, 'e']] },
    { name: 'Le domaine fleuri', k: 4500, first: 1, map: { x1: 9, z1: 8.4, hand: [1, 1] }, src: [['grape', 'crop', { x: -15.6, z: 1, c: 9, r: 12, d: 'e', m: 'ride' }], ['tulip', 'crop', { x: 5.2, z: -8.2, c: 8, r: 5, m: 'auto' }]],
      proc: [['jam', ['grape'], 'Confiturerie', -8, -5, 's'], ['perfume', ['tulip'], 'Parfumerie', -3.9, -5, 's'], ['gift', ['jam', 'perfume'], 'Atelier coffrets', -.1, -5, 's']] },
    { name: 'La scierie', u: 1, k: 1, map: { x1: 8 }, src: [['log', 'log', { x: -1.4, z: -8.8, c: 8, r: 4, m: 'auto' }], ['mush', 'crop', { x: -14.2, z: 2, c: 5, r: 6, d: 'e' }]],
      proc: [['plank', ['log'], 'Grande scie', -8.5, -1.9, 'e'], ['chair', ['plank'], 'Menuiserie', -8.5, 2.6, 'e']] },
    { name: 'Le chantier', u: 1, k: 8, map: { flip: 1, x1: 8.6, z1: 8, hand: [0, 1] }, src: [['log', 'log', { x: -15, z: 1.6, c: 4, r: 6, d: 'e', m: 'auto' }], ['stone', 'rock', { x: 4.9, z: -7.8, c: 4, r: 3, m: 'ride' }]],
      proc: [['plank', ['log'], 'Grande scie', -8.2, -5, 's'], ['brick', ['stone'], 'Four à briques', -4.1, -5, 's'], ['cabin', ['plank', 'brick'], 'Atelier de cabanes', -.2, -5, 's']] },
    { name: 'La mine', u: 1, k: 60, map: { x1: 8.6, z1: 8, hand: [0, 1] }, src: [['ore', 'mine', { x: -4.6, z: -7.6, w: 7, h: 4.6 }], ['coal', 'rock', { x: 4.1, z: -8, c: 5, r: 3, m: 'auto' }], ['gem', 'rock', { x: -15.4, z: 2, c: 4, r: 5, d: 'e', m: 'ride' }]],
      proc: [['ingot', ['ore', 'coal'], 'Haut fourneau', -8.6, -1.4, 'e'], ['ring', ['ingot', 'gem'], 'Bijouterie', -8.6, 3.4, 'e']] },
  ];
  const WORLDS = [{ name: 'Fermes', ids: [0, 1, 2, 3, 4, 5, 6, 7] }, { name: 'Forêt et mine', ids: [8, 9, 10] }];
  const UPS = [
    { id: 'cap', name: 'Panier', max: 10, cost: 25, text: u => `Tu portes ${5 + u * 2} produits` }, { id: 'speed', name: 'Baskets', max: 6, cost: 40, text: u => u ? `+${u * 8} % de vitesse` : 'Cours plus vite' },
    { id: 'price', name: 'Qualité', max: 10, cost: 70, text: u => u ? `+${u * 10} % sur les ventes` : 'Vends plus cher' }, { id: 'pub', name: 'Publicité', max: 8, cost: 60, text: u => u ? `+${u * 15} % de clients` : 'Attire plus de clients' },
    { id: 'wcap', name: 'Paniers des ouvriers', max: 8, cost: 60, text: u => `Chacun porte ${3 + u} produits` }, { id: 'wspeed', name: 'Formation des ouvriers', max: 6, cost: 70, text: u => u ? `+${u * 10} % de vitesse` : 'Ils marchent plus vite' },
    { id: 'mach', name: 'Machines', max: 6, cost: 90, text: u => u ? `+${u * 15} % de largeur et de vitesse` : 'Des machines plus larges' },
  ];
  const upCost = (F, i) => nice(UPS[i].cost * F.def.k * 1.62 ** F.up[i]);
  const nice = v => v < 100 ? Math.round(v / 5) * 5 : v < 1000 ? Math.round(v / 10) * 10 : v < 1e4 ? Math.round(v / 100) * 100 : Math.round(v / 1000) * 1000;

  // Suite des constructions d'un lieu, dans l'ordre où les emplacements apparaissent.
  function plan(def) {
    const three = def.src.length > 2, M = i => def.src[i] && def.src[i][2].m, L = []; if (def.first) L.push(['mach', 0, 30]);
    L.push(['proc', 0, 40], ['cashier', 0, 60], ['hand', 0, 90], ['srcUp', 0, 130], ['src', 1, 180]); if (M(0) && !def.first) L.push(['mach', 0, 230]); if (M(1)) L.push(['mach', 1, 240]);
    L.push(['drive', 0, 280], ['proc', 1, 340], ['hand', 1, 420], ['cashier', 1, 470], ['procUp', 0, 520], ['srcUp', 1, 580]); if (three) L.push(['src', 2, 650]); if (def.proc.length > 2) L.push(['proc', 2, 760]); if (M(2)) L.push(['mach', 2, 820]);
    L.push(['hand', 2, 880], ['procUp', 1, 980]); if (three) L.push(['srcUp', 2, 1080]);
    L.push(['srcUp', 0, 1200], ['deskUp', 0, 1300], ['hand', 3, 1500], ['procUp', 0, 1700], ['srcUp', 1, 1900], ['procUp', 1, 2200]); if (def.proc.length > 2) L.push(['procUp', 2, 2400]);
    L.push(['next', 0, 4000]); return L.map(([t, i, c], n) => ({ t, i, n, cost: nice(c * def.k) }));
  }

  // Plan d'un lieu : comptoirs, dépôts et emplacements à construire, calculés depuis sa description.
  const GAP = { crop: [.86, .95], tree: [1.5, 1.7], log: [1.7, 1.75], rock: [1.7, 1.7] };
  const srcAt = ([, kind, p]) => { const g = GAP[kind], hw = g ? p.c * g[0] / 2 + .2 : p.w / 2, hh = g ? p.r * g[1] / 2 + .2 : p.h / 2, e = p.d === 'e'; return { x: p.x, z: p.z, hw, hh, e, ox: e ? p.x + hw + .65 : p.x + Math.min(1.2, hw - .6), oz: e ? p.z : p.z + hh + .65, pad: e ? [p.x + hw - .3, p.z] : [p.x, p.z + hh - .3], up: e ? [p.x + hw + 1.3, p.z + 1.8] : [p.x - 1.4, p.z + hh + 1.25] }; };
  const procAt = p => { const [x, z, e] = [p[3], p[4], p[5] === 'e']; return e ? { x, z, e, ix: x + 1.9, iz: z - .8, ox: x + 1.9, oz: z + .95, pad: [x + 1.1, z], up: [x + 3.6, z] } : { x, z, e, ix: x - .8, iz: z + 1.9, ox: x + .95, oz: z + 1.9, pad: [x, z + 1.1], up: [x, z + 3.6] }; };
  function site(def) {
    const m = { x0: -10, x1: 7.2, z0: -5, z1: 7.2, hand: [2, -2.4], ...def.map }, S = def.src.map(srcAt), a = m.a = 1.7; m.S = S; m.P = def.proc.map(procAt);
    m.desk = [{ spot: [m.x1 - 1.2, m.z1 - 3.6], mat: [m.x1 - 1.6, m.z1 - 1.7], front: [m.x1 + 1.7, m.z1 - 3.6], pad: [m.x1 - 2.7, m.z1 - 3.6] }, { spot: [a, m.z1 - 1.2], mat: [a + 1.9, m.z1 - 1], front: [a, m.z1 + 3.4], pad: [a, m.z1 - 2.6] }];
    m.bin = [m.x0 + 1.4, m.z1 - .1]; m.b = [Math.min(m.x0 + .6, ...S.map(s => s.x - s.hw)), m.x1 - .7, Math.min(m.z0, ...S.map(s => s.z - s.hh)), m.z1 - .6]; return m;
  }
  const pile = (F, d, i) => d === 0 ? [F.map.x1 - .05, F.map.z1 - 10.3 + i * 1.02] : [F.map.a - 6.8 + i * 1.02, F.map.z1 - .05];
  const padPos = (F, s) => { const m = F.map; return s.t === 'src' ? m.S[s.i].pad : s.t === 'srcUp' || s.t === 'mach' ? m.S[s.i].up : s.t === 'proc' ? m.P[s.i].pad : s.t === 'procUp' ? m.P[s.i].up : s.t === 'cashier' ? m.desk[s.i].pad : s.t === 'hand' ? m.hand : s.t === 'drive' ? [m.a - 3.3, m.z1 - 1.1] : s.t === 'deskUp' ? [m.x1 - 2.8, m.z1 - 7.8] : [-1.4, 3]; };

  function start(i, sv) {
    const def = FARMS[i]; sv = sv || {};
    const F = { i, def, map: null, box: null, plan: plan(def), money: sv.m || 0, earned: sv.e || 0, n: 0, has: [], offers: [], aim: -1, jam: {}, jamT: 0, up: UPS.map((u, k) => Math.min(u.max, (sv.up || [])[k] || 0)), src: [], proc: [], desks: [], men: [], t: 0, ev: [], sold: 0, R: Math.random,
      me: { x: 1, z: 2, dx: 0, dz: 0, bag: [], cd: 0, face: 0 }, done: false };
    F.map = site(def); F.box = []; F.sell = [...def.src.map(s => s[0]), ...def.proc.map(p => p[0])]; addSrc(F, 0); addDesk(F, 0); if (!sv.n) F.src[0].out = Math.min(4, F.src[0].out + 4);
    for (const s of F.plan) if ((Array.isArray(sv.d) ? sv.d.includes(s.n) : s.n < (sv.n || 0)) && ready(F, s, true)) build(F, s, true); // sans « d », sauvegarde d'avant : les n premières
    for (const [n, p, r] of sv.o || []) { const s = F.plan[n], c = F.plan[r]; if (s && c && !F.has[n] && F.offers.length < 3 && free(F, s)) F.offers.push({ s, r, cost: c.cost, paid: Math.min(p || 0, c.cost - 1), hold: false }); }
    offer(F); if (sv.p && !sv.o && F.offers[0]) F.offers[0].paid = Math.min(sv.p, F.offers[0].cost - 1); F.desks.forEach(d => { d.cash = (sv.c || [])[d.i] || 0; }); return F;
  }
  const pack = F => ({ m: Math.floor(F.money), e: Math.floor(F.earned), n: F.n, d: F.plan.filter(s => F.has[s.n]).map(s => s.n), o: F.offers.map(o => [o.s.n, Math.floor(o.paid), o.r]), up: F.up.slice(), c: F.desks.map(d => Math.floor(d.cash)) });

  // ---------- choix des constructions ----------
  // Les premières sont guidées, puis jusqu'à trois emplacements attendent en même temps. Une offre reste jusqu'à ce qu'on la construise.
  const GUIDE = 4, FAM = { src: 'r', srcUp: 'r', mach: 'r', proc: 'p', procUp: 'p' };
  function ready(F, s, load) { // ce dont la construction dépend est-il déjà là ?
    if (F.plan.some(q => q.n < s.n && q.t === s.t && (q.i === s.i || s.t === 'hand') && !F.has[q.n])) return false;
    if (s.t === 'srcUp' || s.t === 'mach') return !!F.src[s.i]; if (s.t === 'procUp') return !!F.proc[s.i]; if (s.t === 'cashier') return !!F.desks[s.i];
    return load ? true : s.t === 'proc' ? F.def.proc[s.i][1].every(k => made(F, k)) : s.t === 'next' ? F.n === F.plan.length - 1 : true;
  }
  const free = (F, s) => { const [x, z] = padPos(F, s); return ready(F, s) && F.offers.every(o => { const [a, b] = padPos(F, o.s); return o.s !== s && Math.hypot(a - x, b - z) > 2.5; }); };
  // Le prix suit le rang de l'offre, pas la construction : les trois choix coûtent à peu près pareil et le total du lieu ne change pas.
  function offer(F, at = F.offers.length) { // complète les offres : d'abord ce qui bloque, sinon la suite du plan en variant les genres
    while (F.offers.length < (F.n < GUIDE ? 1 : 3)) {
      const C = F.plan.filter(s => !F.has[s.n] && free(F, s)).slice(0, 6); if (!C.length) return; let s = C[0];
      if (F.n >= GUIDE) { const best = C.map(s => [ease(F, s), s]).sort((a, b) => b[0] - a[0])[0]; s = best[0] >= 3 ? best[1] : C.find(s => F.offers.every(o => (FAM[o.s.t] || 'e') !== (FAM[s.t] || 'e'))) || s; }
      const r = Math.min(F.n + F.offers.length, F.plan.length - 1); // chaque rang de prix ne sert qu'une fois
      F.offers.splice(at, 0, { s, r, cost: F.plan[r].cost, paid: 0, hold: near(F.me, ...padPos(F, s), 1.3) }); at = F.offers.length;
    }
  }
  // Ce qui bloque : pN machine débordée, wN machine qui attend un produit, sN dépôt ou champ que personne ne vide. Valeur : depuis combien de secondes.
  const stockOf = s => s.pads && s.pads.length && !(s.mach && s.mach.auto) ? s.pads.filter(q => q.g >= 1).length / s.pads.length : s.out / outCap(s);
  const rare = (F, k) => { const w = wants(F, k); return !!w && w.f < .5; }, maker = (F, k) => F.src.find(s => s && s.item === k) || F.proc.find(p => p && p.item === k);
  function watch(F, dt) {
    if ((F.jamT += dt) < .25) return; const t = F.jamT, J = F.jam; F.jamT = 0; const set = (k, on) => { J[k] = Math.max(0, Math.min(12, (J[k] || 0) + (on ? t : -t * .6))); };
    for (const p of F.proc) if (p) { const r = rare(F, p.item); set('p' + p.i, r && p.busy && p.tray.every(v => v >= trayCap(F, p) * .7)); p.miss = p.tray.findIndex(v => v < 1); set('w' + p.i, r && p.miss >= 0 && p.out < outCap(p)); if (p.miss >= 0) p.lack = p.needs[p.miss]; }
    for (const s of [...F.src, ...F.proc]) if (s) set((s.type === 'src' ? 's' : 'q') + s.i, stockOf(s) >= .85 && rare(F, s.item));
  }
  function ease(F, s) { // de combien cette construction soulage-t-elle ce qui bloque ?
    const J = F.jam; let v = 0; if (s.t === 'procUp') v = J['p' + s.i] || 0;
    if (s.t === 'hand') for (const k in J) if (k[0] === 's' || k[0] === 'q') v = Math.max(v, J[k]);
    for (const p of F.proc) if (p && p.lack) { const o = maker(F, p.lack), w = J['w' + p.i] || 0; if (!o) continue; if (stockOf(o) > .5) { if (s.t === 'hand') v = Math.max(v, w); } else if (o.type === 'src' ? (s.t === 'srcUp' || s.t === 'mach') && s.i === o.i : s.t === 'procUp' && s.i === o.i && !(J['w' + o.i] > 2)) v = Math.max(v, w); }
    return v;
  }
  function jams(F) { // les deux blocages les plus longs, pour les panneaux
    if (F.n < GUIDE) return []; return Object.keys(F.jam).filter(k => F.jam[k] > 8).sort((a, b) => F.jam[b] - F.jam[a]).slice(0, 2).map(k => { const o = (k[0] === 's' ? F.src : F.proc)[k[1]]; return { k: k[0], o, item: k[0] === 'w' ? o.lack : o.item }; });
  }

  function addSrc(F, i) {
    const [item, kind, q] = F.def.src[i], g = GAP[kind], s = { type: 'src', i, item, kind, plan: q, lv: 1, ...F.map.S[i], out: 0, cd: 0, pads: [] };
    if (g) for (let b = 0; b < q.r; b++) for (let a = 0; a < q.c; a++) s.pads.push({ x: q.x + (a - (q.c - 1) / 2) * g[0], z: q.z + (b - (q.r - 1) / 2) * g[1], g: 1, fruit: kind === 'crop' ? 1 : 3 }); else F.box.push([s.x, s.z, s.hw + .2, s.hh + .2]);
    s.grow = (kind === 'crop' ? 8 : 13) * Math.max(1, s.pads.length / (kind === 'crop' ? 15 : 6)) ** .7; F.src[i] = s; return s;
  }
  function addProc(F, i) { const [item, needs, name] = F.def.proc[i], p = F.proc[i] = { type: 'proc', i, item, needs, name, lv: 1, ...F.map.P[i], tray: needs.map(() => 0), out: 0, w: 0 }; F.box.push([p.x, p.z, 1.15, 1.15]); return p; }
  function addDesk(F, i) { return F.desks[i] = { i, lv: 1 + F.plan.filter(s => s.t === 'deskUp' && F.has[s.n]).length, stock: F.sell.map(() => 0), line: [], staff: false, cash: 0, cd: 1, serve: 0, bye: [] }; }
  function build(F, s, quiet) {
    F.has[s.n] = true; F.n++;
    if (s.t === 'src') addSrc(F, s.i); if (s.t === 'srcUp') F.src[s.i].lv++; if (s.t === 'mach') { const q = F.src[s.i]; q.mach = { auto: q.plan.m === 'auto', x: q.e ? q.x + q.hw - 1 : q.x, z: q.e ? q.z : q.z + q.hh - 1, face: 0, lane: 0, dir: 1 }; F.mach = true; if (q.mach.auto) q.mach.z = q.z - q.hh + 1; } if (s.t === 'proc') addProc(F, s.i); if (s.t === 'procUp') F.proc[s.i].lv++;
    if (s.t === 'cashier') F.desks[s.i].staff = true; if (s.t === 'drive') addDesk(F, 1); if (s.t === 'deskUp') F.desks.forEach(d => d.lv++);
    if (s.t === 'hand') F.men.push({ x: F.map.hand[0], z: F.map.hand[1], bag: [], st: 'idle', cd: 0, wait: 0, face: 0, id: F.men.length }); if (s.t === 'next') F.done = true;
    if (!quiet) F.ev.push({ e: 'build', s });
  }
  const outCap = s => s.type === 'src' ? (s.mach ? 16 : 6) + s.lv * 4 : 4 + s.lv * 4, trayCap = (F, p) => (F.mach ? 10 : 4) + p.lv * 4, pileCap = (F, d) => (F.mach ? 12 : 6) + d.lv * 4, price = (F, k) => ITEMS[k][1] * F.def.k * (1 + F.up[2] * .1);
  const cap = F => 5 + F.up[0] * 2, wcap = F => 3 + F.up[4];
  const near = (a, x, z, r) => (a.x - x) ** 2 + (a.z - z) ** 2 < r * r;
  const made = (F, k) => F.src.some(s => s && s.item === k) || F.proc.some(p => p && p.item === k && p.needs.every(q => made(F, q)));

  // Échanges automatiques entre un porteur (toi ou un ouvrier) et ce qui l'entoure.
  function take(F, a, limit) { // renvoie true si un produit a été pris
    if (a.bag.length >= limit) return false;
    const R = a.ride ? 1.45 * (1 + F.up[6] * .15) : 0, fx = R ? a.x - Math.sin(a.face) * .7 : a.x, fz = R ? a.z - Math.cos(a.face) * .7 : a.z, P = { x: fx, z: fz };
    for (const s of [...F.src, ...F.proc]) if (s) {
      if (s.pads && Math.abs(a.x - s.x) < s.hw + 1.3 && Math.abs(a.z - s.z) < s.hh + 1.3) for (const q of s.pads) if (q.g >= 1 && near(P, q.x, q.z, R || (s.kind === 'crop' ? .8 : 1.25))) { pick(q); a.bag.push(s.item); F.ev.push({ e: 'take', a, k: s.item, x: q.x, z: q.z }); return true; }
      if (s.out >= 1 && near(a, s.ox, s.oz, 1.15)) { s.out--; a.bag.push(s.item); F.ev.push({ e: 'take', a, k: s.item, x: s.ox, z: s.oz }); return true; }
    }
    return false;
  }
  const pick = q => { q.left = (q.left || q.fruit) - 1; if (q.left <= 0) { q.g = 0; q.left = 0; } };
  const popItem = (a, k) => { const i = a.bag.lastIndexOf(k); if (i < 0) return false; a.bag.splice(i, 1); return true; };
  function give(F, a) {
    for (const p of F.proc) if (p && near(a, p.ix, p.iz, 1.1)) for (let j = 0; j < p.needs.length; j++) if (p.tray[j] < trayCap(F, p) && popItem(a, p.needs[j])) { p.tray[j]++; F.ev.push({ e: 'give', a, k: p.needs[j], x: p.ix, z: p.iz }); return true; }
    for (const d of F.desks) if (d && atDesk(F, a, d)) for (let j = 0; j < F.sell.length; j++) if (d.stock[j] < pileCap(F, d) && popItem(a, F.sell[j])) { d.stock[j]++; const [x, z] = pile(F, d.i, j); F.ev.push({ e: 'give', a, k: F.sell[j], x, z }); return true; }
    if (near(a, ...F.map.bin, 1.2) && a.bag.length) { F.ev.push({ e: 'bin', a, k: a.bag.pop() }); return true; }
    return false;
  }
  const atDesk = (F, a, d) => { const m = F.map; return d.i === 0 ? a.x > m.x1 - 2.2 && a.x < m.x1 - .2 && a.z > m.z1 - 11.2 && a.z < m.z1 - 4.3 : a.z > m.z1 - 2.2 && a.z < m.z1 - .2 && a.x > m.a - 7.7 && a.x < m.a - .7; };

  function step(F, dt) {
    F.t += dt; const me = F.me, v = 5.4 * (1 + F.up[1] * .08) * (me.ride ? 1 + F.up[6] * .05 : 1), l = Math.hypot(me.dx, me.dz);
    if (l > .05) { me.x += me.dx * v * dt; me.z += me.dz * v * dt; me.face = Math.atan2(-me.dx, -me.dz); walls(F, me); } me.run = l > .05;
    me.ride = F.src.find(s => s && s.mach && !s.mach.auto && Math.abs(me.x - s.x) < s.hw - .05 && Math.abs(me.z - s.z) < s.hh - .05) || null; if (me.ride) { me.ride.mach.x = me.x; me.ride.mach.z = me.z; me.ride.mach.face = me.face; }
    if ((me.cd -= dt) <= 0) { const heavy = me.ride || me.bag.length > 12; me.cd = heavy ? .04 : .085; if (!give(F, me)) take(F, me, me.ride ? cap(F) + 20 + F.up[6] * 6 : cap(F)); }

    for (const s of F.src) if (s) {
      if (s.pads.length) { for (const q of s.pads) if (q.g < 1) q.g = Math.min(1, q.g + dt * (.6 + s.lv * .4) / s.grow); if (s.mach && s.mach.auto) drive(F, s, dt); }
      else if (s.out < outCap(s) && (s.cd += dt * (.5 + s.lv * .5)) > 1.15) { s.cd = 0; s.out++; F.ev.push({ e: 'lay', s }); }
    }
    for (const p of F.proc) if (p) {
      p.busy = p.out < outCap(p) && p.tray.every(n => n > 0); if (p.busy && (p.w += dt * (.6 + p.lv * .4)) > (p.needs.length > 1 ? 1.7 : 1.15)) { p.w = 0; p.tray = p.tray.map(n => n - 1); p.out++; F.ev.push({ e: 'made', p }); }
    }
    for (const w of F.men) work(F, w, dt);
    for (const d of F.desks) if (d) desk(F, d, dt);

    // payer l'emplacement sur lequel on se tient ; s'il vient d'apparaître sous nos pieds, il faut d'abord bouger
    watch(F, dt); F.paying = null; if (me.run) for (const o of F.offers) o.hold = false;
    const o = me.run ? null : F.offers.find(o => !o.hold && near(me, ...padPos(F, o.s), 1.05));
    if (o && F.money > 0) {
      const c = o.cost, m = Math.min(F.money, c - o.paid, Math.max(1, c * dt / 1.3)); F.money -= m; o.paid += m; F.paying = o;
      if (o.paid >= c - .01) { const at = F.offers.indexOf(o); F.offers.splice(at, 1); if (F.aim === o.s.n) F.aim = -1; build(F, o.s); offer(F, at); }
    }
  }
  function drive(F, s, dt) { // machine automatique : elle balaie le champ et remplit le dépôt
    const m = s.mach, w = 1.8, n = Math.max(1, Math.round((s.hh * 2 - .4) / w)), v = 2.3 * (1 + F.up[6] * .15), full = outCap(s) * 2; m.stop = s.out >= full; if (m.stop) return;
    const z = s.z - s.hh + .2 + w * (m.lane + .5) * (s.hh * 2 - .4) / (n * w), x = s.x + m.dir * (s.hw - .9), dz = z - m.z, dx = x - m.x;
    if (Math.abs(dz) > .08) { m.z += Math.sign(dz) * Math.min(Math.abs(dz), v * dt); m.face = dz > 0 ? Math.PI : 0; } else if (Math.abs(dx) > .08) { m.x += Math.sign(dx) * Math.min(Math.abs(dx), v * dt); m.face = dx > 0 ? -Math.PI / 2 : Math.PI / 2; }
    else { m.dir *= -1; m.lane += m.step = m.step || 1; if (m.lane >= n || m.lane < 0) { m.step *= -1; m.lane += m.step; if (n > 1) m.lane += m.step; m.lane = Math.max(0, Math.min(n - 1, m.lane)); } }
    if ((m.cd = (m.cd || 0) - dt) <= 0) { m.cd = .09; const P = { x: m.x - Math.sin(m.face) * .6, z: m.z - Math.cos(m.face) * .6 }, q = s.pads.find(q => q.g >= 1 && near(P, q.x, q.z, 1.25)); if (q) { pick(q); s.out++; F.ev.push({ e: 'mow', s, x: q.x, z: q.z, k: s.item }); } }
  }
  function walls(F, a) { // limites du lieu, machines et enclos
    const b = F.map.b; a.x = Math.max(b[0], Math.min(b[1], a.x)); a.z = Math.max(b[2], Math.min(b[3], a.z));
    for (const [x, z, w, h] of F.box) { const dx = a.x - x, dz = a.z - z, ex = w - Math.abs(dx), ez = h - Math.abs(dz); if (ex > 0 && ez > 0) { if (ex < ez) a.x = x + (dx < 0 ? -w : w); else a.z = z + (dz < 0 ? -h : h); } }
  }
  // Direction à prendre pour aller vers un point en contournant machines et enclos.
  function cross([x, z, w, h], ax, az, bx, bz) { // à quelle fraction du trajet entre-t-on dans l'obstacle ? 2 : jamais
    let t0 = 0, t1 = 1; for (const [p, d, c, r] of [[ax, bx - ax, x, w - .02], [az, bz - az, z, h - .02]]) { if (Math.abs(d) < 1e-6) { if (Math.abs(p - c) >= r) return 2; continue; } const u = (c - r - p) / d, v = (c + r - p) / d; t0 = Math.max(t0, Math.min(u, v)); t1 = Math.min(t1, Math.max(u, v)); } return t1 > t0 ? t0 : 2;
  }
  function route(F, a, gx, gz) {
    let q = null, ht = 2; for (const o of F.box) { const t = cross(o, a.x, a.z, gx, gz); if (t < ht) { ht = t; q = o; } } if (!q) return [gx - a.x, gz - a.z];
    const [x, z, w, h] = q, b = F.map.b, C = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => [x + i * (w + .3), z + j * (h + .3)]), len = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]), g = [gx, gz], me = [a.x, a.z], out = p => p[0] < b[0] - .1 || p[0] > b[1] + .1 || p[1] < b[2] - .1 || p[1] > b[3] + .1; let best = null;
    C.forEach((c, i) => { if (out(c) || cross(q, a.x, a.z, ...c) < 2) return; let l = len(me, c); if (cross(q, ...c, gx, gz) < 2) { const e = [C[(i + 1) % 4], C[(i + 3) % 4]].filter(d => !out(d)).map(d => len(c, d) + len(d, g) + (cross(q, ...d, gx, gz) < 2 ? 4 : 0)); l += e.length ? Math.min(...e) : 99; } else l += len(c, g); if (!best || l < best.l) best = { l, c }; });
    return best ? [best.c[0] - a.x, best.c[1] - a.z] : [gx - a.x, gz - a.z];
  }

  // ---------- clients ----------
  function desk(F, d, dt) {
    const car = d.i === 1, max = car ? 3 : 5, can = F.sell.map((k, j) => made(F, k) ? j : -1).filter(j => j >= 0);
    if ((d.cd -= dt) <= 0 && d.line.length < max) {
      d.cd = (car ? 6.5 : 3.1) / (1 + F.up[3] * .15 + F.n * .025) * (.75 + F.R() * .5); const w = can.map(j => 1 + j * .7); let r = F.R() * w.reduce((a, b) => a + b, 0), j = 0; while ((r -= w[j]) > 0 && j < can.length - 1) j++;
      const gold = car && F.R() < .09, big = 1 + Math.floor(F.n / 7); d.line.push({ j: can[j], q: car ? 3 + Math.floor(F.R() * (2 + big)) : 1 + Math.floor(F.R() * (1 + big)), got: 0, wait: 0, look: Math.floor(F.R() * 6), gold, pos: 0, id: F.uid = (F.uid || 0) + 1 });
    }
    d.line.forEach((c, i) => { c.slot = i; c.pos = Math.min(1, c.pos + dt / (car ? 1.7 : 2.4)); });
    const c = d.line[0], man = d.staff || near(F.me, ...F.map.desk[d.i].spot, 1.25); d.manned = man; if (!c || c.pos < 1) return;
    if (c.since === undefined) c.since = F.t; c.wait += dt;
    if (man && d.stock[c.j] > 0) { if ((d.serve += dt) > .17) { d.serve = 0; d.stock[c.j]--; c.got++; c.wait = 0; F.ev.push({ e: 'serve', d, c, k: F.sell[c.j] }); } }
    else if (man && c.wait > 14 && !c.got) { const o = can.filter(j => d.stock[j] >= 2); if (o.length) { c.j = o[Math.floor(F.R() * o.length)]; c.q = Math.min(c.q, 3); c.wait = 0; } }
    else if (man && c.wait > 22 && c.got) c.q = c.got; // las d'attendre, il repart avec ce qu'il a
    if (c.got >= c.q) { const m = Math.round(c.q * price(F, F.sell[c.j]) * (car ? 1.4 : 1) * (c.gold ? 3 : 1)); d.cash += m; F.earned += m; F.sold += c.q; d.line.shift(); F.ev.push({ e: 'paid', d, c, m }); }
  }
  function collect(F, dt) { let g = 0; for (const d of F.desks) if (d && d.cash > 0 && near(F.me, ...F.map.desk[d.i].mat, 1.3)) { const m = Math.min(d.cash, Math.max(1, d.cash * dt * 5, 25 * F.def.k * dt)); d.cash = d.cash - m < .5 ? 0 : d.cash - m; F.money += m; g += m; F.ev.push({ e: 'cash', d, m }); } return g; }

  // ---------- ouvriers ----------
  function wants(F, k) { // où manque-t-on le plus de ce produit ?
    let best = null; for (const p of F.proc) if (p) p.needs.forEach((q, j) => { if (q !== k) return; const f = p.tray[j] / trayCap(F, p); if (f < 1 && (!best || f - .15 < best.f)) best = { f: f - .15, x: p.ix, z: p.iz }; });
    const j = F.sell.indexOf(k); for (const d of F.desks) if (d) { const c = d.line[0], hot = c && c.j === j ? .5 : 0, f = d.stock[j] / pileCap(F, d) - hot; if (d.stock[j] < pileCap(F, d) && (!best || f < best.f)) { const [x, z] = pile(F, d.i, j); best = { f, x: d.i ? x : F.map.x1 - 1.2, z: d.i ? F.map.z1 - 1.2 : Math.min(F.map.z1 - 4.6, z) }; } }
    return best;
  }
  function work(F, w, dt) {
    const L = wcap(F), v = 3.3 * (1 + F.up[5] * .1); w.run = false; w.cd -= dt;
    const go = (x, z, r) => { if (Math.hypot(x - w.x, z - w.z) < r) return true; const [dx, dz] = route(F, w, x, z), l = Math.hypot(dx, dz) || 1; w.x += dx / l * Math.min(l, v * dt); w.z += dz / l * Math.min(l, v * dt); w.face = Math.atan2(-dx, -dz); w.run = true; walls(F, w); return false; };
    if (w.st === 'idle') {
      if (w.bag.length) { w.st = 'give'; return; } let b = null;
      for (const s of [...F.src, ...F.proc]) if (s) { const n = s.pads && s.pads.length && !(s.mach && s.mach.auto) ? s.pads.reduce((a, q) => a + (q.g >= 1 ? q.left || q.fruit : 0), 0) : s.out; if (n < 1) continue; const t = wants(F, s.item); if (!t) continue; const busy = F.men.filter(o => o !== w && o.from === s).length; const sc = t.f + busy * .45 - Math.min(n, L) / L * .4; if (!b || sc < b.sc) b = { sc, s }; }
      if (b) { w.from = b.s; w.st = 'take'; w.wait = 0; } else go(F.map.hand[0] - 2.4 + w.id * 1.1, F.map.hand[1] + 1, .3); return;
    }
    if (w.st === 'take') {
      const s = w.from; if (w.bag.length >= L || w.wait > 1.3) { w.from = null; w.st = w.bag.length ? 'give' : 'idle'; return; }
      let x = s.ox, z = s.oz, r = .7; if (s.pads && s.pads.length && !(s.mach && s.mach.auto)) { const q = s.pads.filter(q => q.g >= 1).sort((a, b) => (a.x - w.x) ** 2 + (a.z - w.z) ** 2 - (b.x - w.x) ** 2 - (b.z - w.z) ** 2)[0]; if (!q) { w.wait += dt; return; } x = q.x; z = q.z; r = .55; }
      if (go(x, z, r) && w.cd <= 0) { w.cd = .16; if (take(F, w, L)) w.wait = 0; else w.wait += .16; } return;
    }
    if (!w.bag.length) { w.st = 'idle'; w.to = null; return; }
    if (!w.to || w.cd2 <= 0) { w.to = wants(F, w.bag[w.bag.length - 1]); w.cd2 = 1.2; } w.cd2 -= dt;
    if (!w.to) { if ((w.stuck = (w.stuck || 0) + dt) > 8) { if (go(F.map.bin[0] + .9, F.map.bin[1] - .8, .4) && w.cd <= 0) { w.cd = .16; w.bag.pop(); } } else go(0, 0, .5); return; }
    w.stuck = 0;
    if (go(w.to.x, w.to.z, .35) && w.cd <= 0) { w.cd = .16; if (!give(F, w)) w.to = null; }
  }

  const buyUp = (F, i) => { const c = upCost(F, i); if (F.up[i] >= UPS[i].max || F.money < c) return false; F.money -= c; F.up[i]++; return true; };
  const tick = (F, dt) => { step(F, dt); collect(F, dt); };

  // Joueur automatique, pour mesurer le rythme de la progression.
  function bot(F, how) { // how : 'plan' (par défaut), 'malin' (ce qui bloque d'abord), 'contre' (l'inverse), 'hasard'
    if (!F.offers.includes(F.goal)) { const L = F.offers.slice(); F.goal = how === 'hasard' ? L[Math.floor(F.R() * L.length)] : L.sort((a, b) => (how === 'malin' ? ease(F, b.s) - ease(F, a.s) : how === 'contre' ? ease(F, a.s) - ease(F, b.s) : 0) || a.s.n - b.s.n)[0]; }
    if (how === 'malin' && F.goal && !F.goal.paid) { const b = F.offers.map(o => [ease(F, o.s), o]).sort((a, b) => b[0] - a[0])[0]; if (b[0] > 5 && b[0] > ease(F, F.goal.s) + 3) F.goal = b[1]; }
    const me = F.me, o = F.goal, s = o && { ...o.s, cost: o.cost }, C = cap(F); for (let i = 0; i < UPS.length; i++) if ((i < 6 || F.mach) && F.up[i] < UPS[i].max && F.money > upCost(F, i) * 1.5 && upCost(F, i) < (s ? s.cost * .5 : 1e12)) buyUp(F, i);
    const rich = F.desks.find(d => d && d.cash > (s ? s.cost * .15 : 50)); let g;
    if (s && F.money >= s.cost - o.paid) g = o.hold ? [0, 0] : padPos(F, s); else if (rich) g = F.map.desk[rich.i].mat;
    else if (me.bag.length && (me.full || me.bag.length >= (me.ride ? C + 20 + F.up[6] * 6 : C))) { me.full = true; const w = wants(F, me.bag[me.bag.length - 1]); g = w ? [w.x, w.z] : [0, 0]; if (!w) me.bag.length = 0; }
    else { me.full = false; const d = F.desks.find(d => d && !d.staff && d.line[0] && d.line[0].pos >= 1 && d.stock[d.line[0].j] > 0); if (d) g = F.map.desk[d.i].spot; else { const o = [...F.src, ...F.proc].filter(s => s && wants(F, s.item) && (s.out > 0 || s.pads && s.pads.some(q => q.g >= 1))).sort((a, b) => wants(F, a.item).f - wants(F, b.item).f)[0]; if (o) { const q = o.out < 1 && o.pads && o.pads.filter(q => q.g >= 1).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z))[0]; g = q ? [q.x, q.z] : [o.ox, o.oz]; } else if (me.bag.length) me.full = true; } }
    if (!me.bag.length) me.full = false; if (!g) { me.dx = me.dz = 0; return; }
    const far = Math.hypot(g[0] - me.x, g[1] - me.z), [dx, dz] = route(F, me, ...g), l = Math.hypot(dx, dz) || 1; if (far < .5) me.dx = me.dz = 0; else { me.dx = dx / l; me.dz = dz / l; }
  }
  return { ITEMS, FARMS, WORLDS, UPS, start, pack, step: tick, plan, jams, padPos, pile, outCap, trayCap, pileCap, cap, wcap, price, upCost, buyUp, made, bot, near, route };
})();
if (typeof module !== 'undefined') module.exports = Farm;
