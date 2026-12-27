// Décor, soldats, objets et étiquettes. Tout est dessiné ici ; les règles sont dans logic.js.
const Scene3 = (() => {
  if (!window.THREE) return null;
  const T = THREE, RW = 5.2, TAU = Math.PI * 2;
  const lin = h => new T.Color(h).convertSRGBToLinear();
  const gl = document.getElementById('gl'), ov = document.getElementById('ov'), cx = ov.getContext('2d');
  const renderer = new T.WebGLRenderer({ canvas: gl, antialias: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = T.sRGBEncoding;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFShadowMap;
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(50, 1, 1, 260);
  scene.fog = new T.Fog(0xffffff, 50, 110);
  const hemi = new T.HemisphereLight(0xffffff, 0x8a7a66, .56), sun = new T.DirectionalLight(0xfff2da, .85);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0012;
  Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 34, bottom: -34, near: 1, far: 90 });
  scene.add(hemi, sun, sun.target);

  const THEMES = [
    { sky: '#bfe3f5', stone: '#d9cfbb', rail: '#cdc1a6', roof: '#c9452f', wall: '#efdcb8', ground: '#86a860', cloth: '#d8281c', sun: 1 },
    { sky: '#fbdca4', stone: '#e0bd86', rail: '#cb9b5c', roof: '#2f8d92', wall: '#f3dcb0', ground: '#dfae63', cloth: '#b3302a', sun: 1 },
    { sky: '#d3e7f4', stone: '#d3dbe4', rail: '#b4c2d0', roof: '#4f7596', wall: '#d9e2ea', ground: '#f5fafd', cloth: '#d8281c', sun: .95 },
    { sky: '#f0a070', stone: '#c9a7a0', rail: '#a67f7c', roof: '#4a2f45', wall: '#b88a80', ground: '#7d4540', cloth: '#ffb02e', sun: .95 },
    { sky: '#3a4a8c', stone: '#97a3cf', rail: '#7681b3', roof: '#2c3670', wall: '#7f8bc0', ground: '#35437c', cloth: '#e0483a', sun: .85 },
    { sky: '#5d8f86', stone: '#8d7a64', rail: '#5f4f40', roof: '#c9452f', wall: '#4d7a72', ground: '#2f5a55', cloth: '#d8281c', sun: 1.05, road: 'dirt', side: 'canyon' },
    { sky: '#cfe6ee', stone: '#a9a596', rail: '#c9b083', roof: '#3f7d3a', wall: '#6b4a2c', ground: '#7c9a4c', cloth: '#d8281c', sun: 1, road: 'cobble', side: 'forest' },
    { sky: '#bfe0f2', stone: '#dcc18d', rail: '#cfc2a4', roof: '#d2683a', wall: '#ecdcbc', ground: '#b9a56b', cloth: '#b3302a', sun: 1.02, road: 'cobble', side: 'town' },
  ];
  const M = {}; // matériaux du décor, recolorés par thème

  // ---------- géométrie : fusion de formes simples avec couleur par sommet ----------
  function merge(parts) {
    const P = [], N = [], C = [], L = [];
    for (const [g, col, m, leg] of parts) {
      const q = g.index ? g.toNonIndexed() : g.clone(); q.applyMatrix4(m);
      const c = lin(col), n = q.attributes.position.count;
      P.push(...q.attributes.position.array); N.push(...q.attributes.normal.array);
      for (let i = 0; i < n; i++) { C.push(c.r, c.g, c.b); L.push(leg || 0); }
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('aLeg', new T.Float32BufferAttribute(L, 1));
    return g;
  }
  const at = (x, y, z, rx = 0, ry = 0, rz = 0) => new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)).setPosition(x, y, z);
  const box = (a, b, c) => new T.BoxGeometry(a, b, c);

  // Un soldat jouet : casque à bord, bouclier, épée, anneau au sol. Il regarde vers -z.
  const body = (c, dark, light) => [
    [new T.RingGeometry(.17, .225, 12), dark, at(0, .015, 0, -Math.PI / 2)],
    [box(.12, .32, .15), dark, at(-.085, .16, 0), 1], [box(.12, .32, .15), dark, at(.085, .16, 0), -1],
    [new T.CylinderGeometry(.17, .2, .36, 8), c, at(0, .48, 0)], [new T.CylinderGeometry(.215, .215, .06, 8), dark, at(0, .36, 0)],
    [new T.SphereGeometry(.125, 8, 5), c, at(0, .76, 0)], [new T.CylinderGeometry(.205, .215, .035, 10), light, at(0, .79, 0)],
    [new T.SphereGeometry(.15, 9, 4, 0, TAU, 0, Math.PI / 2), light, at(0, .8, 0)],
  ];
  const soldier = (c, dark, light) => merge([...body(c, dark, light),
    [box(.1, .28, .12), c, at(.23, .5, -.03, .5, 0, .25)], [box(.1, .28, .12), c, at(-.23, .5, -.05, .7, 0, -.2)],
    [new T.CylinderGeometry(.2, .2, .05, 9), light, at(-.27, .46, -.17, Math.PI / 2 - .15)], [new T.CylinderGeometry(.06, .06, .07, 6), dark, at(-.27, .46, -.2, Math.PI / 2 - .15)],
    [box(.045, .6, .02), '#e9eef6', at(.29, .7, -.3, -.75)], [box(.16, .035, .05), dark, at(.28, .5, -.1, -.75)]]);
  // Tireur : les deux bras tendus vers l'arme.
  const shooter = (c, dark, light) => merge([...body(c, dark, light), [box(.1, .1, .34), c, at(.17, .56, -.14, .1, .35)], [box(.1, .1, .4), c, at(-.15, .55, -.17, .1, -.5)], [new T.SphereGeometry(.1, 7, 5), light, at(.21, .63, 0)], [new T.SphereGeometry(.1, 7, 5), light, at(-.21, .63, 0)]]);
  // Chevalier et boss : grosse armure, cornes, plumet, hache.
  const knight = (horns) => merge([...body('#a5231c', '#5e6675', '#aeb8c6'),
    [new T.CylinderGeometry(.21, .19, .26, 8), '#c9962e', at(0, .52, 0)], [new T.SphereGeometry(.15, 8, 6), '#aeb8c6', at(.25, .63, 0)], [new T.SphereGeometry(.15, 8, 6), '#aeb8c6', at(-.25, .63, 0)],
    [box(.13, .3, .14), '#8791a1', at(.29, .46, -.05, .5)], [box(.13, .3, .14), '#8791a1', at(-.29, .46, -.05, .5)], [box(.05, .2, .26), '#e0251b', at(0, .98, .02)],
    ...(horns ? [[new T.ConeGeometry(.055, .3, 7), '#f3ead6', at(.2, .98, 0, 0, 0, -.6)], [new T.ConeGeometry(.055, .3, 7), '#f3ead6', at(-.2, .98, 0, 0, 0, .6)], [new T.CylinderGeometry(.025, .025, .95, 6), '#6b3d17', at(.34, .56, -.24, -.35)], [box(.03, .26, .34), '#dfe6ee', at(.34, .92, -.38, -.35)]]
      : [[box(.045, .7, .02), '#e9eef6', at(.33, .7, -.3, -.75)], [box(.34, .44, .05), '#c9962e', at(-.24, .46, -.26, -.1)]])]);
  // Armes jouets, tenues à hauteur d'épaule et pointées vers -z.
  const GUN = (() => {
    const g = '#2b303b', w = '#8a5a26', y = '#e0a92c', b = '#3a62c4', tube = (r, l, c, z, y0 = .6, x = 0) => [new T.CylinderGeometry(r, r, l, 8), c, at(x, y0, z, Math.PI / 2)];
    return [
      [[box(.06, .1, .26), g, at(0, .6, -.38)], [box(.05, .14, .07), w, at(0, .52, -.28)]],
      [[box(.08, .12, .4), b, at(0, .6, -.36)], tube(.025, .24, g, -.66), [box(.05, .22, .07), g, at(0, .47, -.42, .2)], [box(.06, .1, .16), b, at(0, .58, -.1)]],
      [tube(.04, .6, g, -.5, .62, -.035), tube(.04, .6, g, -.5, .62, .035), [box(.1, .12, .3), w, at(0, .58, -.14, -.12)]],
      [[box(.12, .15, .4), g, at(0, .6, -.34)], ...[0, 1, 2, 3].map(i => tube(.024, .44, y, -.72, .6 + Math.sin(i * 1.57) * .045, Math.cos(i * 1.57) * .045)), [new T.CylinderGeometry(.11, .11, .1, 10), y, at(0, .48, -.34, 0, 0, Math.PI / 2)]],
      [tube(.09, .85, '#4d6b3c', -.36, .68), [new T.ConeGeometry(.1, .24, 8), '#d8281c', at(0, .68, -.88, -Math.PI / 2)], [box(.05, .16, .07), g, at(0, .55, -.3)]],
    ].map(merge);
  })();
  const uT = { value: 0 };
  const armies = [];
  function army(geo, max, parent) {
    const mat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x555555 });
    mat.onBeforeCompile = s => {
      s.uniforms.uT = uT;
      s.vertexShader = 'attribute float aLeg; attribute vec2 iAnim; uniform float uT;\n' + s.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>
         if(aLeg!=0.){float w=sin(uT*13.+iAnim.x)*aLeg*iAnim.y; transformed.z+=w*(.34-position.y)*.95; transformed.y+=max(0.,-w)*.09;}`);
    };
    const m = new T.InstancedMesh(geo, mat, max);
    m.anim = new T.InstancedBufferAttribute(new Float32Array(max * 2), 2); m.anim.setUsage(T.DynamicDrawUsage);
    geo.setAttribute('iAnim', m.anim); m.instanceMatrix.setUsage(T.DynamicDrawUsage);
    m.castShadow = true; m.frustumCulled = false; m.max = max; m.count = m.n = 0; armies.push(m); (parent || scene).add(m); return m;
  }
  const SKINS = { bleu: ['#2563ee', '#1230a8', '#3f86ff'], vert: ['#1fa04a', '#0c5a2a', '#46cf6c'], violet: ['#8a35e0', '#4a1290', '#b06bff'], or: ['#eda80f', '#9a5c00', '#ffd54a'], noir: ['#3a3f52', '#14161f', '#707891'] };
  const skinGeo = {}, blue = army(soldier(...SKINS.bleu), 420), red = army(soldier('#e0251b', '#8d0f0c', '#ff4a38'), 1500), grey = army(soldier('#a9b2bd', '#68727e', '#ced6de'), 700);
  const giantG = merge([...body('#f0b323', '#a86c08', '#ffe07a'), [box(.12, .12, .34), '#f0b323', at(.17, .56, -.14, .1, .35)], [box(.12, .12, .4), '#f0b323', at(-.15, .55, -.17, .1, -.5)], [box(.1, .13, .5), '#c98a10', at(0, .6, -.42)], [new T.CylinderGeometry(.04, .04, .4, 8), '#ffe07a', at(0, .61, -.82, Math.PI / 2)], [box(.06, .24, .09), '#a86c08', at(0, .46, -.42, .25)]]);
  const gunner = army(shooter(...SKINS.bleu), 64), guns = GUN.map(g => army(g, 64)), gold = army(giantG, 3), knights = army(knight(false), 60), bossM = army(knight(true), 2), gunGeo = { bleu: gunner.geometry };
  gold.material.shininess = 120; gold.material.specular.set(0xffe9a8);
  skinGeo.bleu = blue.geometry;
  function setSkin(k) {
    if (!skinGeo[k]) { skinGeo[k] = soldier(...SKINS[k]); skinGeo[k].setAttribute('iAnim', blue.anim); }
    blue.geometry = skinGeo[k];
    if (!gunGeo[k]) { gunGeo[k] = shooter(...SKINS[k]); gunGeo[k].setAttribute('iAnim', gunner.anim); }
    gunner.geometry = gunGeo[k];
  }
  const begin = () => { for (const m of armies) m.n = 0; shots.n = 0; };
  function put(m, x, y, z, ry, tilt, s, ph, amp) {
    if (m.n >= m.max) return;
    const i = m.n++, a = m.instanceMatrix.array, o = i * 16, cy = Math.cos(ry) * s, sy = Math.sin(ry) * s, c = Math.cos(tilt), k = Math.sin(tilt);
    a[o] = cy; a[o + 1] = 0; a[o + 2] = -sy; a[o + 3] = 0;
    a[o + 4] = sy * k; a[o + 5] = c * s; a[o + 6] = cy * k; a[o + 7] = 0;
    a[o + 8] = sy * c; a[o + 9] = -k * s; a[o + 10] = cy * c; a[o + 11] = 0;
    a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1;
    m.anim.array[i * 2] = ph; m.anim.array[i * 2 + 1] = amp;
  }
  function flush() { shots.count = shots.n; shots.instanceMatrix.needsUpdate = true; if (shots.instanceColor) shots.instanceColor.needsUpdate = true;
    for (const m of armies) { m.visible = m.n > 0; if (!m.n) { m.count = 0; continue; } m.count = m.n; m.instanceMatrix.needsUpdate = true; m.anim.needsUpdate = true; } }

  // ---------- balles et flammes ----------
  const shots = new T.InstancedMesh(new T.SphereGeometry(.5, 6, 5), new T.MeshBasicMaterial(), 420), HOT = { y: new T.Color(1, .78, .12), w: new T.Color(1, .96, .7), o: new T.Color(1, .3, .04), g: new T.Color(1, .6, .05) };
  shots.frustumCulled = false; shots.n = 0; for (let i = 0; i < 420; i++) shots.setColorAt(i, HOT.y); scene.add(shots);
  function shot(x, y, z, w, l, col, h) { if (shots.n >= 420) return; const i = shots.n++, a = shots.instanceMatrix.array, o = i * 16; a.fill(0, o, o + 16); a[o] = w; a[o + 5] = h || w; a[o + 10] = l; a[o + 12] = x; a[o + 13] = y; a[o + 14] = z; a[o + 15] = 1; shots.setColorAt(i, HOT[col]); }

  // ---------- éclats (planches, confettis, poussière) ----------
  const NB = 360, bits = new T.InstancedMesh(box(1, 1, 1), new T.MeshLambertMaterial(), NB), B = [];
  bits.frustumCulled = false; bits.castShadow = true;
  for (let i = 0; i < NB; i++) { B.push({ life: 0 }); bits.setColorAt(i, new T.Color(1, 1, 1)); }
  scene.add(bits); let bi = 0; const dummy = new T.Object3D(), zero = new T.Matrix4().makeScale(0, 0, 0);
  function burst(x, y, z, n, cols, o = {}) {
    for (let k = 0; k < n; k++) {
      const i = bi = (bi + 1) % NB, b = B[i], a = Math.random() * TAU, v = (o.v || 4) * (.4 + Math.random());
      Object.assign(b, { x: x + (Math.random() - .5) * (o.w || .4), y, z: z + (Math.random() - .5) * (o.dz || .4), vx: Math.cos(a) * v, vz: Math.sin(a) * v, vy: (o.up || 5) * (.5 + Math.random()), life: o.life || 1, r: Math.random() * 6, g: o.g || 16,
        sx: (o.sx || .13), sy: (o.sy || .13), sz: (o.sz || .13) });
      bits.setColorAt(i, lin(cols[k % cols.length]));
    }
    bits.instanceColor.needsUpdate = true;
  }
  function stepBits(dt) {
    for (let i = 0; i < NB; i++) {
      const b = B[i];
      if (b.life <= 0) { bits.setMatrixAt(i, zero); continue; }
      b.life -= dt; b.vy -= b.g * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt; b.r += dt * 7;
      if (b.y < .07) { b.y = .07; b.vy *= -.3; b.vx *= .8; b.vz *= .8; }
      const s = Math.min(1, b.life * 3);
      dummy.position.set(b.x, b.y, b.z); dummy.rotation.set(b.r, b.r * .7, 0); dummy.scale.set(b.sx * s, b.sy * s, b.sz * s); dummy.updateMatrix(); bits.setMatrixAt(i, dummy.matrix);
    }
    bits.instanceMatrix.needsUpdate = true;
  }

  // ---------- pont ----------
  function ground(kind) { // pavés irréguliers ou terre battue
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); let r = 11; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    g.fillStyle = kind === 'dirt' ? '#ececec' : '#b9b4a6'; g.fillRect(0, 0, 512, 512);
    if (kind === 'cobble') for (let y = 0; y < 9; y++) for (let x = 0; x < 7; x++) {
      const X = x * 73.14 + (y % 2) * 36, Y = y * 56.9 + 28, pts = [], v = 216 + R() * 39 | 0; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, q = .86 + R() * .2; pts.push([Math.cos(a) * 38 * q, Math.sin(a) * 30 * q]); }
      for (const dx of [0, 512, -512]) for (const dy of [0, 512, -512]) { if (X + dx < -50 || X + dx > 562 || Y + dy < -50 || Y + dy > 562) continue; g.beginPath(); pts.forEach((p, i) => { const n = pts[(i + 1) % 8]; g.quadraticCurveTo(X + dx + p[0], Y + dy + p[1], X + dx + (p[0] + n[0]) / 2, Y + dy + (p[1] + n[1]) / 2); }); g.closePath(); g.fillStyle = `rgb(${v},${v},${v - 5})`; g.fill(); g.strokeStyle = 'rgba(60,50,35,.35)'; g.lineWidth = 3; g.stroke(); }
    }
    for (let i = 0; i < (kind === 'dirt' ? 330 : 90); i++) { g.fillStyle = `rgba(${R() < .7 ? '60,45,30' : '255,250,235'},${.03 + R() * .07})`; g.beginPath(); g.ellipse(30 + R() * 452, 30 + R() * 452, 4 + R() * 26, 2 + R() * 11, R() * 3, 0, TAU); g.fill(); }
    if (kind === 'dirt') for (let i = 0; i < 9; i++) { g.strokeStyle = 'rgba(40,30,20,.28)'; g.lineWidth = 2; g.beginPath(); let a = 40 + R() * 430, b = 30 + R() * 380; g.moveTo(a, b); for (let k = 0; k < 4; k++) g.lineTo(a += 8 + R() * 14, b += (R() - .3) * 16); g.stroke(); }
    return wrap(c);
  }
  function wrap(c) { const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1, 18); t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t; }
  function slabs() {
    const c = document.createElement('canvas'); c.width = 512; c.height = 512; const g = c.getContext('2d');
    g.fillStyle = '#f6f6f6'; g.fillRect(0, 0, 512, 512);
    let r = 7; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (let y = 0; y < 4; y++) for (let x = -1; x < 4; x++) {
      const X = x * 146 + (y % 2) * 73, v = 236 + R() * 19 | 0;
      g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(X + 2, y * 128 + 2, 142, 124);
      g.fillStyle = 'rgba(0,0,0,.05)'; g.fillRect(X + 2, y * 128 + 118, 142, 8);
      for (let i = 0; i < 7; i++) { g.fillStyle = `rgba(90,70,40,${.03 + R() * .05})`; g.beginPath(); g.ellipse(X + R() * 146, y * 128 + R() * 128, 5 + R() * 26, 3 + R() * 9, R() * 3, 0, TAU); g.fill(); }
      if (R() < .5) { g.strokeStyle = 'rgba(70,55,35,.2)'; g.lineWidth = 1.5; g.beginPath(); let a = X + R() * 130, b = y * 128 + 10; g.moveTo(a, b); for (let i = 0; i < 5; i++) g.lineTo(a += (R() - .5) * 28, b += 14 + R() * 8); g.stroke(); }
    }
    g.strokeStyle = 'rgba(80,65,45,.32)'; g.lineWidth = 2.5;
    for (let y = 0; y < 4; y++) { g.beginPath(); g.moveTo(0, y * 128); g.lineTo(512, y * 128); g.stroke(); for (let x = -1; x < 4; x++) { const X = x * 146 + (y % 2) * 73; g.beginPath(); g.moveTo(X, y * 128); g.lineTo(X, y * 128 + 128); g.stroke(); } }
    return wrap(c);
  }
  const TEX = { slab: slabs(), dirt: ground('dirt'), cobble: ground('cobble') };
  M.stone = new T.MeshLambertMaterial({ map: TEX.slab });
  for (const k of ['rail', 'roof', 'wall', 'ground', 'cloth']) M[k] = new T.MeshLambertMaterial({ side: k === 'cloth' ? T.DoubleSide : T.FrontSide });
  const near = new T.Group(), far = new T.Group(), SIDE = { town: new T.Group(), canyon: new T.Group(), forest: new T.Group() }, deck = new T.Group(), curb = new T.Group(); scene.add(near, far); near.add(deck, curb); far.add(SIDE.town, SIDE.canyon, SIDE.forest);
  const road = new T.Mesh(new T.PlaneGeometry(RW * 2 + .6, 180), M.stone); road.rotation.x = -Math.PI / 2; road.position.z = -60; road.receiveShadow = true; near.add(road);
  function inst(parent, geo, mat, list, shadow) {
    const m = new T.InstancedMesh(geo, mat, list.length); m.frustumCulled = false; m.castShadow = !!shadow; m.receiveShadow = !!shadow;
    list.forEach(([x, y, z, sx = 1, sy = 1, sz = 1, ry = 0], i) => { dummy.position.set(x, y, z); dummy.rotation.set(0, ry, 0); dummy.scale.set(sx, sy, sz); dummy.updateMatrix(); m.setMatrixAt(i, dummy.matrix); });
    parent.add(m); return m;
  }
  {
    const bal = [], pil = [], rails = [], hs = [], rf = [], tw = [], cone = [], flags = [], poles = [];
    for (const s of [-1, 1]) {
      const X = s * (RW + .55);
      rails.push([X, 1.28, -60, .62, .2, 180], [X, .14, -60, .66, .28, 180], [s * (RW + .7), -7, -60, 1, 14, 180]);
      for (let z = 30; z > -150; z -= 10) { pil.push([X, .8, z, .95, 1.6, .95], [X, 1.68, z, 1.15, .18, 1.15]); for (let i = 1; i < 8; i++) bal.push([X, .72, z - i * 1.25]); }
      let r = s > 0 ? 11 : 5; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
      const block = []; for (let i = 0; i < 26; i++) block.push([s * (9.5 + R() * 34), 5 + R() * 5, R() * 40, 4 + R() * 4, 4 + R() * 4]);
      for (let k = 0; k < 5; k++) {
        const z0 = 30 - k * 40;
        for (const [x, h, z, w, dd] of block) { hs.push([x, -14 + h / 2, z0 - z, w, h, dd]); rf.push([x, -14 + h + 1.4, z0 - z, w * .82, 2.8, dd * .82, Math.PI / 4]); }
        const tz = z0 - 20; tw.push([s * (RW + 2.6), -4.5, tz, 1.7, 19, 1.7], [s * (RW + 2.6), 5.2, tz, 2, .8, 2]); cone.push([s * (RW + 2.6), 7.2, tz, 2.2, 3.4, 2.2]);
        flags.push([s * (RW + 2.6) - s * .1, 2.6, tz + 1.8, 1.7, 3.4, 1]); poles.push([s * (RW + 2.6), 10, tz, .08, 2.6, .08]);
      }
    }
    const lathe = new T.LatheGeometry([[.13, -.45], [.1, -.36], [.2, -.1], [.17, .08], [.08, .3], [.14, .45]].map(p => new T.Vector2(...p)), 7);
    inst(deck, box(1, 1, 1), M.rail, rails, true); inst(deck, box(1, 1, 1), M.rail, pil, true); inst(deck, lathe, M.rail, bal, true);
    inst(SIDE.town, box(1, 1, 1), M.wall, hs); const pyr = new T.ConeGeometry(.92, 1, 4); inst(SIDE.town, pyr, M.roof, rf);
    inst(SIDE.town, new T.CylinderGeometry(1, 1.08, 1, 12), M.wall, tw, true); inst(SIDE.town, new T.ConeGeometry(1, 1, 12), M.roof, cone, true); inst(SIDE.town, box(1, 1, 1), M.rail, poles); inst(SIDE.town, new T.PlaneGeometry(1, 1), M.cloth, flags);
    // bordure basse, parois du canyon, forêt
    const cb = [], rk = [], cap = [], tr = [], tk = []; let r = 23; const R = () => (r = (r * 16807) % 2147483647) / 2147483647;
    for (const s of [-1, 1]) {
      for (let z = 30; z > -150; z -= 2) cb.push([s * (RW + .45), .12 + Math.sin(z * 3.1) * .06, z, .7, .55, 1.9, Math.sin(z * 7) * .08]);
      cb.push([s * (RW + .5), -7.2, -60, .9, 14, 180]);
      const pts = []; for (let i = 0; i < 30; i++) pts.push([s * (9 + R() * 40), 3 + R() * 9 + (i % 5 === 0 ? 6 : 0), R() * 40, 1.6 + R() * 2.6]);
      const tp = []; for (let i = 0; i < 46; i++) { const n = i < 24; tp.push([s * (n ? 7.6 + R() * 4 : 12 + R() * 30), R() * 40, 1.1 + R() * 1.2]); }
      for (let k = 0; k < 5; k++) { const z0 = 30 - k * 40; for (const [x, h, z, w] of pts) { rk.push([x, -14 + h / 2, z0 - z, w, h, w, x]); cap.push([x, -14 + h, z0 - z, w * 1.16, .9, w * 1.16, x]); } for (const [x, z, w] of tp) { tr.push([x, w * 1.15, z0 - z, w * 1.2, w * 1.15, w * 1.2, x]); tr.push([x + w * .6, w * .7, z0 - z + w * .5, w * .8, w * .7, w * .8, z]); tk.push([x, .2, z0 - z, .22, 1.6, .22]); } }
    }
    inst(curb, box(1, 1, 1), M.rail, cb, true); const hex = new T.CylinderGeometry(1, 1.15, 1, 7); inst(SIDE.canyon, hex, M.wall, rk); inst(SIDE.canyon, hex, M.ground, cap);
    inst(SIDE.forest, new T.IcosahedronGeometry(1, 1), M.roof, tr); inst(SIDE.forest, new T.CylinderGeometry(1, 1, 1, 6), M.wall, tk);
    const gr = new T.Mesh(new T.PlaneGeometry(420, 420), M.ground); gr.rotation.x = -Math.PI / 2; gr.position.set(0, -14, -80); far.add(gr); SIDE.gr = gr;
  }
  let th = THEMES[0];
  function theme(i) {
    th = THEMES[i % THEMES.length];
    for (const k of ['stone', 'rail', 'roof', 'wall', 'ground', 'cloth']) M[k].color.copy(lin(th[k]));
    const sd = th.side || 'town'; SIDE.town.visible = sd === 'town'; SIDE.canyon.visible = sd === 'canyon'; SIDE.forest.visible = sd === 'forest'; SIDE.gr.position.y = sd === 'forest' ? -.35 : -14; deck.visible = !th.road; curb.visible = !!th.road; M.stone.map = TEX[th.road || 'slab'];
    scene.background = lin(th.sky); scene.fog.color.copy(scene.background); sun.intensity = .85 * th.sun; hemi.intensity = .56 * th.sun; document.body.style.background = th.sky;
  }

  // ---------- objets du niveau ----------
  const planks = ['#a8691f', '#b87a2b', '#9a5c19', '#c08433', '#ad7026'];
  const barrelGeo = (() => {
    const pr = [[0, -1.5], [1.02, -1.5], [1.02, -1.42], [1.2, -.75], [1.27, 0], [1.2, .75], [1.02, 1.42], [1.02, 1.5], [0, 1.5]].map(p => new T.Vector2(...p));
    const g = new T.LatheGeometry(pr, 20).toNonIndexed(); g.computeVertexNormals(); const n = g.attributes.position.count, C = [], p = g.attributes.position;
    for (let i = 0; i < n; i += 3) { let x = 0, z = 0; for (let k = 0; k < 3; k++) { x += p.getX(i + k); z += p.getZ(i + k); } const s = Math.floor(((Math.atan2(z, x) + TAU) % TAU) / TAU * 20), c = lin(planks[(s * 7) % 5]); for (let k = 0; k < 3; k++) C.push(c.r, c.g, c.b); }
    g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.rotateZ(Math.PI / 2); return g;
  })();
  const hoop = r => new T.CylinderGeometry(r, r, .2, 22, 1, true).rotateZ(Math.PI / 2);
  const mats = {
    wood: new T.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: 0x332211 }), iron: new T.MeshPhongMaterial({ color: lin('#5c6b80'), shininess: 80, specular: 0x99aabb, side: T.DoubleSide }),
    post: new T.MeshPhongMaterial({ color: lin('#1d3f7a') }), postR: new T.MeshPhongMaterial({ color: lin('#7a1a16') }),
    trap: new T.MeshLambertMaterial({ color: lin('#4a5160') }), spike: new T.MeshPhongMaterial({ color: lin('#cfd8e4'), shininess: 90, specular: 0xffffff }),
    door: new T.MeshLambertMaterial({ color: lin('#6b3d17') }),
  };
  function panel(a, b) {
    const c = document.createElement('canvas'); c.width = 8; c.height = 128; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 128);
    k.addColorStop(0, a); k.addColorStop(1, b); g.fillStyle = k; g.fillRect(0, 0, 8, 128); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding;
    return new T.MeshBasicMaterial({ map: t, transparent: true, side: T.DoubleSide, depthWrite: false });
  }
  mats.good = panel('rgba(60,130,235,.55)', 'rgba(70,215,255,.92)'); mats.bad = panel('rgba(200,30,25,.6)', 'rgba(255,110,80,.92)');
  const G = { hoops: [hoop(1.09), hoop(1.27), hoop(1.27), hoop(1.09)], post: new T.CylinderGeometry(.09, .11, 2.5, 10), knob: new T.SphereGeometry(.16, 10, 8), pane: new T.PlaneGeometry(1, 2.1), cube: box(1, 1, 1), cone: new T.ConeGeometry(.17, .75, 6), block: box(1, 1, 1) };
  const mesh = (g, m, x = 0, y = 0, z = 0, sh = true) => { const o = new T.Mesh(g, m); o.position.set(x, y, z); o.castShadow = sh; o.receiveShadow = sh; return o; };

  const level = new T.Group(); scene.add(level);
  function clear() { for (let i = level.children.length - 1; i >= 0; i--) { const c = level.children[i]; level.remove(c); if (c.isInstancedMesh && c.dispose) c.dispose(); } }
  function build(L, castle) {
    for (const it of L.items) {
      if (it.t === 'barrel') {
        const g = new T.Group(), roll = new T.Group(); roll.add(mesh(barrelGeo, mats.wood)); [-1.2, -.42, .42, 1.2].forEach((x, i) => roll.add(mesh(G.hoops[i], mats.iron, x)));
        roll.position.y = 1.27; g.add(roll); g.roll = roll; const s = it.lane ? 1.12 : 1; g.scale.setScalar(s); it.mesh = g; level.add(g);
      } else if (it.t === 'gate') {
        const g = new T.Group(), pos = it.op === '+' || it.op === '×', w = it.hw; it.pos = pos;
        const pane = mesh(G.pane, pos ? mats.good : mats.bad, 0, 1.15, 0, false); pane.scale.x = w * 2; g.add(pane);
        for (const s of [-1, 1]) g.add(mesh(G.post, pos ? mats.post : mats.postR, s * w, 1.25), mesh(G.knob, pos ? mats.post : mats.postR, s * w, 2.55));
        it.mesh = g; level.add(g);
      } else if (it.t === 'spikes') {
        const g = new T.Group(), l = []; g.add(mesh(G.cube, mats.trap, 0, .06, 0)); g.children[0].scale.set(it.hw * 2, .12, 1.9);
        for (let x = -it.hw + .3; x < it.hw - .1; x += .47) for (const z of [-.6, 0, .6]) l.push([x + (z === 0 ? .1 : 0), .45, z]);
        inst(g, G.cone, mats.spike, l, true); it.mesh = g; level.add(g);
      }
      if (it.mesh) it.mesh.position.set(it.x, 0, -it.d);
    }
    const bl = [];
    for (const w of L.walls) for (let d = w.d0, i = 0; d < w.d1; d += 1.22, i++) bl.push([Math.sin(d * 9) * .04, .55 + (i ? Math.sin(d * 5) * .05 : .12), -d - .6, .98, i ? 1.1 : 1.35, 1.17, Math.sin(d * 13) * .03]);
    if (bl.length) { const m = inst(level, G.block, M.rail, bl, true); m.receiveShadow = true; }
    if (castle) {
      const z = -L.end - 9, r = [], w = [], c = [];
      w.push([-4.6, 3, z, 5.4, 6, 2.4], [4.6, 3, z, 5.4, 6, 2.4], [0, 5.1, z, 4.6, 1.8, 2.4]);
      for (let x = -6.8; x <= 6.9; x += 1.15) w.push([x, 6.35, z + 1, .66, .7, .5]);
      for (const s of [-1, 1]) { r.push([s * 7.4, 4, z, 2, 10, 2], [s * 7.4, 9.2, z, 2.35, .8, 2.35]); c.push([s * 7.4, 11.8, z, 2.6, 4.4, 2.6]); }
      inst(level, G.cube, M.wall, w, true); inst(level, new T.CylinderGeometry(1, 1.06, 1, 14), M.wall, r, true); inst(level, new T.ConeGeometry(1, 1, 14), M.roof, c, true);
      const door = mesh(G.cube, mats.door, 0, 2.1, z + .4); door.scale.set(3.9, 4.3, .4); level.add(door); L.door = door;
      for (const s of [-1, 1]) { const f = mesh(new T.PlaneGeometry(1.5, 3), M.cloth, s * 4.4, 3.5, z + 1.25); level.add(f); }
    }
  }

  // ---------- objets du jeu de tir ----------
  mats.red = new T.MeshPhongMaterial({ color: lin('#d4261a'), shininess: 40, specular: 0x552222 }); mats.block = new T.MeshLambertMaterial({ color: lin('#cfd2d6') }); mats.bolt = new T.MeshPhongMaterial({ color: lin('#ffc62e'), emissive: lin('#a06a00'), shininess: 90 });
  mats.bomb = new T.MeshPhongMaterial({ color: lin('#262b36'), shininess: 100, specular: 0x8899aa }); mats.shield = new T.MeshPhongMaterial({ color: lin('#2f8bff'), emissive: lin('#0b3a8c'), shininess: 90, specular: 0xffffff }); mats.glow = new T.MeshBasicMaterial({ color: new T.Color(1, .85, .3), transparent: true, opacity: .5, depthWrite: false });
  const boltG = (() => { const h = new T.Shape(); [[.1, .8], [-.4, -.05], [-.05, -.05], [-.15, -.8], [.42, .15], [.06, .15], [.32, .8]].forEach((p, i) => i ? h.lineTo(...p) : h.moveTo(...p)); return new T.ExtrudeGeometry(h, { depth: .18, bevelEnabled: false }); })();
  const discG = new T.CylinderGeometry(.62, .62, .14, 20).rotateX(Math.PI / 2), ballG = new T.SphereGeometry(.55, 14, 10), wickG = new T.CylinderGeometry(.06, .06, .4, 6), haloG = new T.CircleGeometry(1.15, 24), paneG = box(2.5, 1.25, .16);
  function prop(o) { // tonneau, socle ou panneau, avec ce qu'il porte
    const g = new T.Group(); g.top = new T.Group();
    if (o.kind === 'giant') { const b = mesh(G.cube, mats.block, 0, .8, 0); b.scale.set(2.5, 1.6, 1.8); g.add(b); g.h = 1.6; }
    else { const b = mesh(barrelGeo, o.kind === 'tnt' ? mats.red : mats.wood, 0, 1.02, 0); b.scale.setScalar(.82); g.add(b); [-1.2, -.42, .42, 1.2].forEach((x, i) => { const h = mesh(G.hoops[i], o.kind === 'tnt' ? mats.bomb : mats.iron, x * .82, 1.02); h.scale.setScalar(.82); g.add(h); }); g.h = 2.05; }
    if (o.kind === 'gun') { const m = mesh(GUN[o.gun], gunMat, 0, -1.1, .8); m.scale.setScalar(2.4); g.top.add(m); }
    if (o.kind === 'turbo') g.top.add(mesh(boltG, mats.bolt, 0, .5)); if (o.kind === 'bouclier') { const d = mesh(discG, mats.shield, 0, .5), k = mesh(ballG, mats.block, 0, .5, .05); k.scale.setScalar(.35); g.top.add(d, k); }
    if (o.kind === 'bombe') { g.top.add(mesh(ballG, mats.bomb, 0, .4), mesh(wickG, mats.wood, .1, 1.05)); }
    if (['gun', 'turbo', 'bouclier', 'bombe'].includes(o.kind)) { const h = new T.Mesh(haloG, mats.glow); h.position.set(0, .45, -.5); g.halo = h; h.position.y += g.h + .1; g.add(h); }
    g.top.position.y = g.h + .1; g.add(g.top); g.position.set(o.x, 0, -o.d); level.add(g); return g;
  }
  const gunMat = new T.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0x777777 });
  const pMat = new Map();
  function pane(v) {
    if (!pMat.has(v)) { const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), k = g.createLinearGradient(0, 0, 0, 128); k.addColorStop(0, '#4aa0ff'); k.addColorStop(1, '#1c5fe6'); g.fillStyle = k; g.fillRect(0, 0, 256, 128); g.strokeStyle = '#a8d2ff'; g.lineWidth = 8; g.strokeRect(4, 4, 248, 120); g.font = '400 88px "Lilita One",Nunito,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round'; g.strokeStyle = '#10307c'; g.lineWidth = 14; g.strokeText('+' + v, 128, 68); g.fillStyle = '#fff'; g.fillText('+' + v, 128, 68); const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; pMat.set(v, new T.MeshBasicMaterial({ map: t })); }
    const m = new T.Mesh(paneG, pMat.get(v)); m.castShadow = true; m.rotation.x = -.18; level.add(m); return m;
  }
  const drop = o => level.remove(o);

  // ---------- étiquettes ----------
  const STY = {
    blue: ['#1438e6', '#fff', null], red: ['#e6281a', '#fff', null], grey: ['#a2abb6', '#fff', '#3f8bff'], barrel: ['#fff4c9', '#b9720c', null], good: ['#fff', '#2458b8', null], bad: ['#fff', '#8f1712', null], dmg: ['#fff', '#3a2620', null], gain: ['#fff', '#1f7a3c', null], block: ['#fff', '#22304f', null],
  };
  const cache = new Map();
  function sprite(txt, st) {
    const k = st + txt; let c = cache.get(k); if (c) return c;
    if (cache.size > 260) cache.clear();
    c = document.createElement('canvas'); const g = c.getContext('2d'), F = '400 104px "Lilita One",Nunito,system-ui,sans-serif'; g.font = F;
    c.width = Math.ceil(g.measureText(txt).width) + 44; c.height = 148; g.font = F; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineJoin = 'round';
    const [f, s, glow] = STY[st], x = c.width / 2, y = 78; g.strokeStyle = s; g.lineWidth = 20; if (glow) { g.shadowColor = glow; g.shadowBlur = 16; } g.strokeText(txt, x, y); g.shadowBlur = 0; g.fillStyle = f; g.fillText(txt, x, y);
    cache.set(k, c); return c;
  }
  if (document.fonts && document.fonts.load) document.fonts.load('104px "Lilita One"').then(() => { cache.clear(); pMat.clear(); }, () => {});
  const v3 = new T.Vector3(); let W = 1, H = 1, q = 0, od = 1, foc = 1; const labels = [];
  function label(txt, st, x, y, z, size) { labels.push({ txt, st, x, y, z, size }); }
  function bar(x, y, z, w, f, col) { labels.push({ x, y, z, w, f, col }); }
  function drawLabels() {
    cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, ov.width, ov.height);
    for (const l of labels) { v3.set(l.x, l.y, l.z).applyMatrix4(cam.matrixWorldInverse); l.dep = -v3.z; v3.applyMatrix4(cam.projectionMatrix); l.sx = (v3.x + 1) / 2 * ov.width; l.sy = (1 - v3.y) / 2 * ov.height; }
    labels.sort((a, b) => b.dep - a.dep);
    for (const l of labels) {
      if (l.dep < 2) continue; const a = Math.min(1, Math.max(0, (scene.fog.far - 4 - l.dep) / 14)); if (a <= 0) continue;
      if (l.col) { const u = foc / l.dep * ov.height / 2, w = l.w * u, h = Math.max(4, .17 * u); cx.globalAlpha = a; cx.fillStyle = '#2a1512'; cx.fillRect(l.sx - w / 2 - 1, l.sy - 1, w + 2, h + 2); cx.fillStyle = l.col; cx.fillRect(l.sx - w / 2, l.sy, w * l.f, h); continue; }
      const s = sprite(l.txt, l.st), h = l.size * foc / l.dep * ov.height / 2 * 1.42, w = h * s.width / s.height; if (l.sy < -h || l.sy > ov.height + h) continue;
      cx.globalAlpha = a; cx.drawImage(s, l.sx - w / 2, l.sy - h / 2, w, h);
    }
    cx.globalAlpha = 1; labels.length = 0;
  }

  // ---------- caméra et image ----------
  const QUAL = [2, 1.5, 1.15, 1.15];
  let D = 20;
  function resize() {
    W = gl.clientWidth || innerWidth; H = gl.clientHeight || innerHeight; const pr = Math.min(devicePixelRatio || 1, QUAL[q]);
    renderer.setPixelRatio(pr); renderer.setSize(W, H, false); od = Math.min(devicePixelRatio || 1, 2); ov.width = W * od; ov.height = H * od;
    cam.aspect = W / H; cam.updateProjectionMatrix(); foc = 1 / Math.tan(cam.fov * Math.PI / 360); D = Math.max(27, 5.5 * foc / cam.aspect / .83);
    scene.fog.near = D + 30; scene.fog.far = D + 78; cam.far = D + 100; cam.updateProjectionMatrix();
  }
  function lower() { if (q < 3) { q++; if (q === 3) { renderer.shadowMap.enabled = false; sun.castShadow = false; } resize(); } }
  function frame(o) { // o : {x, p, zoom, shake, tilt}
    const d = D * (o.zoom || 1), pitch = .72 + (o.tilt || 0), sh = o.shake || 0, z = -o.p - d * .2;
    cam.position.set(o.x * .22 + (Math.random() - .5) * sh, Math.sin(pitch) * d + (Math.random() - .5) * sh, z + Math.cos(pitch) * d);
    cam.lookAt(o.x * .22, 0, z); cam.updateMatrixWorld();
    near.position.z = -Math.floor(o.p / 10) * 10; far.position.z = -Math.floor(o.p / 40) * 40;
    const s = Math.round(o.p) + 16; sun.position.set(11, 24, -s + 7); sun.target.position.set(0, 0, -s); 
    uT.value = o.t; flush(); renderer.render(scene, cam); drawLabels();
  }
  // Largeur du pont, en unités, pour un pixel de glissement du doigt.
  const perPixel = () => 2 * (D * .85) / foc * cam.aspect / W;
  addEventListener('resize', resize); if (window.ResizeObserver) { const ro = new ResizeObserver(resize); ro.observe(gl); }
  resize(); theme(0);
  const kit = { T, lin, at, box, merge, army, put, begin, flush, inst, ov, cx, sprite, gl, renderer, time: uT };
  return { kit, RW, SKINS, THEMES, blue, red, grey, gunner, guns, gold, knights, bossM, shot, prop, pane, drop, bar, begin, put, burst, stepBits, theme, clear, build, label, frame, lower, resize, perPixel, setSkin, get quality() { return q; } };
})();
