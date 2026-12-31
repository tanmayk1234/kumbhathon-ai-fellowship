// The little agents: enamel bodies, black cable limbs, eyes on top.
// Nothing here is a recorded animation. Feet are planted on the floor and step when the body moves away from them,
// hands reach for real points, and the limbs bend to fit whatever is left in between.
import { T, V, clamp } from './live.js';
import { Kit, box, drum, plate, tube, plain } from './robot.js';

const PI = Math.PI, GRAV = 11, HIP = .15, LEG = .18, ARM = .37, SEG = 6;
const lerp = (a, b, t) => a + (b - a) * t, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), rnd = (a, b) => a + Math.random() * (b - a), near = (dt, k) => 1 - Math.exp(-dt * k);
export { rnd, lerp };
export const HUE = { sky: '#7DBCEB', blue: '#3E8FD0', gold: '#FFB414', pista: '#A9D487', white: '#F8F8F5', black: '#141414', clay: '#C9431C', steel: '#B4BBC0' };
let mats; const M = () => mats ||= Object.fromEntries(Object.entries(HUE).map(([k, c]) => [k, plain(c)]));
const lathe = (pts, n = 40) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
const cut = (pts, t) => { const s = new T.Shape(); pts.forEach(([x, y], i) => i ? s.lineTo(x, y) : s.moveTo(x, y)); s.closePath(); return plate(s, t, .004, 4); };

// eye: half gap, height, depth, radius. arm: half width and height of the shoulders. All facing +Z, standing on y = 0 of the body.
export const CAST = {
  Reader: { // a letter box
    col: 'sky', s: 1, arm: [.158, .2], eye: [.086, .435, .06, .07], build: (k, m) => k.add(m.sky, lathe([[0, 0], [.148, 0], [.158, .012], [.158, .3], [.188, .31], [.193, .33], [.188, .352], [.15, .387], [.08, .414], [0, .422]])).add(m.black, drum(.167, .046, .014), 0, -.006).add(m.black, box(.19, .034, .05, .014), 0, .25, .142).add(m.white, box(.13, .09, .03, .01), 0, .14, .15) },
  Planner: { // the one with the tie
    col: 'gold', s: 1.12, hand: 'white', arm: [.142, .24], eye: [.071, .45, .04, .063], build: (k, m) => k.add(m.gold, box(.29, .45, .23, .1), 0, .225).add(m.white, cut([[-.082, .325], [0, .245], [.082, .325]], .024), 0, 0, .109).add(m.black, cut([[-.024, .285], [.024, .285], [.017, .25], [-.017, .25]], .03), 0, 0, .118).add(m.black, cut([[-.017, .25], [.017, .25], [.036, .1], [0, .062], [-.036, .1]], .02), 0, 0, .118) },
  Finder: { // round, quick, with a head lamp
    col: 'pista', s: .88, arm: [.186, .17], eye: [.092, .37, .055, .084], build: (k, m) => { const b = new T.SphereGeometry(.2, 36, 26); b.scale(1, .95, .96); k.add(m.pista, b, 0, .182).add(m.black, new T.TorusGeometry(.187, .012, 8, 44), 0, .25, 0, PI / 2).add(m.black, drum(.05, .035, .01, 28), 0, .25, .172, PI / 2).add(m.white, drum(.037, .02, .008, 24), 0, .25, .2, PI / 2).add(m.steel, tube(.006, .16, 6), .02, .43, -.12, -.25).add(m.clay, new T.SphereGeometry(.026, 14, 10), .02, .512, -.14); } },
  Writer: { // glasses, scarf, a pencil behind the ear it does not have
    col: 'white', s: 1.02, hand: 'gold', shoe: 'clay', arm: [.14, .2], eye: [.08, .415, .055, .069], build: (k, m) => {
      k.add(m.white, lathe([[0, 0], [.12, 0], [.14, .015], [.147, .1], [.145, .25], [.132, .325], [.1, .38], [.05, .408], [0, .415]])).add(m.clay, new T.TorusGeometry(.138, .024, 10, 40), 0, .275, 0, PI / 2).add(m.clay, box(.05, .13, .024, .01), .055, .205, .142, -.05, .3);
      for (const s of [-1, 1]) k.add(m.black, new T.TorusGeometry(.079, .0095, 8, 32), s * .081, .415, .1); k.add(m.black, tube(.0075, .03, 6), 0, .425, .105, 0, 0, PI / 2);
      k.add(m.gold, tube(.0125, .15, 6), .158, .375, .015, .95, 0, .1).add(m.black, new T.ConeGeometry(.0125, .032, 6), .158, .425, .088, .95, 0, .1).add(m.clay, tube(.013, .02, 6), .158, .328, -.055, .95, 0, .1);
    } },
  Checker: { // square, moustache, one good lens
    col: 'black', s: 1.06, arm: [.166, .2], eye: [.083, .385, .055, .067], build: (k, m) => {
      const s = new T.Shape(); s.moveTo(0, .014); s.quadraticCurveTo(.03, .044, .075, .014); s.quadraticCurveTo(.1, 0, .122, .026); s.quadraticCurveTo(.11, -.046, .06, -.04); s.quadraticCurveTo(.02, -.036, 0, -.012); s.quadraticCurveTo(-.02, -.036, -.06, -.04); s.quadraticCurveTo(-.11, -.046, -.122, .026); s.quadraticCurveTo(-.1, 0, -.075, .014); s.quadraticCurveTo(-.03, .044, 0, .014);
      k.add(m.black, box(.335, .375, .26, .06), 0, .1875).add(m.white, plate(s, .03, .007, 8), 0, .265, .137).add(m.gold, new T.TorusGeometry(.088, .011, 10, 36), .083, .385, .1).add(m.gold, tube(.032, .016, 24), -.09, .15, .132, PI / 2);
    } },
  You: { // first batch
    col: 'clay', s: 1.08, arm: [.15, .21], eye: [.082, .435, .06, .072], build: (k, m) => k.add(m.clay, lathe([[0, 0], [.13, 0], [.15, .015], [.157, .12], [.152, .28], [.137, .35], [.1, .402], [.05, .428], [0, .434]])).add(m.white, drum(.062, .014, .005, 28), 0, .165, .146, PI / 2).add(m.black, box(.017, .07, .008, .002), .004, .165, .162).add(m.black, box(.024, .014, .008, .002), -.008, .19, .162, 0, 0, .7) },
  Kid: { // the batch after, in a beanie
    col: 'blue', s: .9, hand: 'white', shoe: 'clay', arm: [.146, .18], eye: [.084, .365, .07, .08], build: (k, m) => k.add(m.blue, lathe([[0, 0], [.13, 0], [.147, .015], [.152, .1], [.147, .22], [.13, .29], [.09, .345], [.04, .366], [0, .37]])).add(m.white, drum(.058, .014, .005, 28), 0, .14, .141, PI / 2).add(m.black, box(.042, .012, .008, .002), 0, .115, .156).add(m.black, box(.042, .012, .008, .002), 0, .164, .156).add(m.black, box(.052, .012, .008, .002), 0, .14, .156, 0, 0, .75).add(m.clay, lathe([[.112, 0], [.112, .012], [.1, .05], [.07, .088], [.03, .108], [0, .112]], 28), 0, .335, -.05, -.22).add(m.gold, tube(.007, .06, 8), 0, .465, -.078) },
  Agent: { // what they built: one eye, big plans
    col: 'black', s: .7, shoe: 'gold', arm: [.17, .15], eye: [0, .235, .1, .13], build: (k, m) => k.add(m.black, box(.34, .33, .28, .075), 0, .17).add(m.clay, new T.TorusGeometry(.134, .02, 12, 44), 0, .235, .128).add(m.white, box(.13, .036, .02, .006), 0, .055, .135) },
};

export function makeCrew(S, group, names, { blocks = [], area = [-3.1, -1.4, 3.1, 1.55], size = 1, ground = () => 0 } = {}) {
  const N = names.length, skin = new T.MeshStandardMaterial({ roughness: .4 }), thin = new T.MeshStandardMaterial({ roughness: .4, side: T.DoubleSide }), tint = new T.Color();
  const rod = new T.InstancedMesh(new T.CylinderGeometry(1, 1, 1, 9, 1, true), skin, N * 4 * SEG), ball = new T.InstancedMesh(new T.SphereGeometry(1, 20, 14), skin, N * 10), lid = new T.InstancedMesh(new T.SphereGeometry(1, 22, 8, 0, PI * 2, 0, PI / 2), thin, N * 2);
  for (const m of [rod, ball, lid]) { m.frustumCulled = false; m.castShadow = m.receiveShadow = true; group.add(m); }
  for (let i = 0; i < N * 4 * SEG; i++) rod.setColorAt(i, tint.set(HUE.black));

  const list = names.map((name, i) => {
    const def = CAST[name], k = new Kit(); def.build(k, M()); const mesh = k.to(new T.Group()); mesh.matrixAutoUpdate = false; group.add(mesh);
    ['white', 'white', 'black', 'black', 'white', 'white', def.hand || 'gold', def.hand || 'gold', def.shoe || 'white', def.shoe || 'white'].forEach((c, j) => ball.setColorAt(i * 10 + j, tint.set(HUE[c]))); for (const j of [0, 1]) lid.setColorAt(i * 2 + j, tint.set(HUE[def.col]).multiplyScalar(.93));
    return { name, i, def, s: def.s * size, mesh, M: new T.Matrix4(), inv: new T.Matrix4(), q: new T.Quaternion(), x: 0, y: 0, z: 0, base: 0, hide: false, vx: 0, vy: 0, vz: 0, yaw: 0, yv: 0, turn: null, face: null, path: [], goal: null, speed: 1.5, sq: 1, sqv: 0, pitch: 0, pv: 0, roll: 0, rv: 0, bow: 0, wag: 0, feet: [0, 1].map(() => ({ x: 0, y: 0, z: 0, fx: 0, fz: 0, t: 1, d: .2, h: .05 })), hands: [V(-.2, .1), V(.2, .1)], reach: [null, null], pose: '', look: null, gaze: V(0, 0, 1), glance: V(0, 0, 1), lid: 0, lidTo: 0, tilt: 0, tiltTo: 0, blink: rnd(.5, 3), talk: 0, dizzy: 0, held: null, fly: null, seat: null, item: null, carry: 'front', mix: 1, lost: false, job: null };
  });
  const by = Object.fromEntries(list.map(r => [r.name, r]));

  // ---- finding a way round the furniture: straight lines between the corners of things -------------
  const GAP = .17, cross = (ax, az, bx, bz, b, m) => { let t0 = 0, t1 = 1; const dx = bx - ax, dz = bz - az; for (const [p, q] of [[-dx, ax - b[0] + m], [dx, b[2] + m - ax], [-dz, az - b[1] + m], [dz, b[3] + m - az]]) { if (Math.abs(p) < 1e-9) { if (q <= 0) return false; } else { const t = q / p; if (p < 0) { if (t > t1) return false; if (t > t0) t0 = t; } else { if (t < t0) return false; if (t < t1) t1 = t; } } } return t1 - t0 > 1e-6; };
  const inside = (x, z, b, m) => x > b[0] - m && x < b[2] + m && z > b[1] - m && z < b[3] + m, clear = (a, b) => !blocks.some(k => cross(a[0], a[1], b[0], b[1], k, GAP - .012));
  const free = (x, z, m = GAP) => { for (let n = 0; n < 6; n++) { x = clamp(x, area[0], area[2]); z = clamp(z, area[1], area[3]); const b = blocks.find(k => inside(x, z, k, m - .001)); if (!b) break; const d = [[x - b[0] + m, -1, 0], [b[2] + m - x, 1, 0], [z - b[1] + m, 0, -1], [b[3] + m - z, 0, 1]].filter(([v, sx, sz]) => { const X = x + sx * v, Z = z + sz * v; return X >= area[0] - .001 && X <= area[2] + .001 && Z >= area[1] - .001 && Z <= area[3] + .001; }).sort((p, q) => p[0] - q[0])[0]; if (!d) break; x += d[1] * d[0]; z += d[2] * d[0]; } return [x, z]; };
  const post = blocks.flatMap(b => [[b[0] - GAP, b[1] - GAP], [b[2] + GAP, b[1] - GAP], [b[2] + GAP, b[3] + GAP], [b[0] - GAP, b[3] + GAP]]).filter(p => p[0] >= area[0] && p[0] <= area[2] && p[1] >= area[1] && p[1] <= area[3] && !blocks.some(b => inside(p[0], p[1], b, GAP - .012)));
  const seen = post.map(a => post.map(b => a !== b && clear(a, b)));
  const route = r => {
    if (!r.goal) return; const a = free(r.x, r.z), b = r.goal, pts = [a, b, ...post], n = pts.length, D = Array(n).fill(1e9), from = Array(n).fill(-1), done = Array(n).fill(false); D[0] = 0;
    const link = (i, j) => i > 1 && j > 1 ? seen[i - 2][j - 2] : clear(pts[i], pts[j]);
    for (let c = 0; c < n; c++) { let u = -1; for (let i = 0; i < n; i++) if (!done[i] && (u < 0 || D[i] < D[u])) u = i; if (u === 1 || D[u] > 1e8) break; done[u] = true; for (let i = 1; i < n; i++) if (!done[i] && link(u, i)) { const d = D[u] + Math.hypot(pts[u][0] - pts[i][0], pts[u][1] - pts[i][1]) + .02; if (d < D[i]) { D[i] = d; from[i] = u; } } }
    const p = [b]; for (let i = from[1]; i > 0; i = from[i]) p.unshift(pts[i]); if (Math.hypot(a[0] - r.x, a[1] - r.z) > .01) p.unshift(a); r.path = p;
  };

  // ---- the body ---------------------------------------------------------------------------------------
  const q = new T.Quaternion(), qx = new T.Quaternion(), e = new T.Euler(), P = V(), K = V(), A = V(), B = V(), C = V(), D = V(), p0 = V(), p1 = V(), up = V(0, 1, 0), mx = new T.Matrix4();
  const local = (r, x, y, z, out) => out.set(x, y, z).applyMatrix4(r.M);
  const land = (r, hard) => { r.vy = 0; r.sqv = -clamp(hard, .4, 1.6) * 3.4; for (const f of r.feet) { f.y = 0; f.t = 1; } S.fx?.('step', clamp(hard, .3, 1)); };
  const move = (r, dt) => {
    const s = r.s, sp0 = Math.hypot(r.vx, r.vz); let ground = false;
    if (r.held) { const h = r.held; for (const [p, v] of [['x', 'vx'], ['y', 'vy'], ['z', 'vz']]) { r[v] += ((h[p] - r[p]) * 170 - r[v] * 17) * dt; r[p] += r[v] * dt; } }
    else if (r.fly) { const f = r.fly; f.t = Math.min(1, f.t + dt / f.d); r.x = lerp(f.x0, f.x1, f.t); r.z = lerp(f.z0, f.z1, f.t); r.y = lerp(f.y0, f.y1, f.t) + f.h * 4 * f.t * (1 - f.t); r.vx = r.vz = 0; if (f.t === 1) { r.fly = null; r.y = f.y1; land(r, .8); } }
    else if (r.seat) { r.x = r.seat.x; r.z = r.seat.z; r.y = r.seat.y - HIP * s; r.vx = r.vz = 0; }
    else if (r.y > 0 || r.vy > 0) { r.vy -= GRAV * dt; r.y += r.vy * dt; if (r.drop) { r.x += (r.drop[0] - r.x) * near(dt, 9); r.z += (r.drop[1] - r.z) * near(dt, 9); } if (r.y <= 0) { const v = -r.vy; r.y = 0; r.drop = null; land(r, v / 3.4); } }
    else {
      ground = true; let wx = 0, wz = 0; const p = r.path;
      if (p.length) { let dx = p[0][0] - r.x, dz = p[0][1] - r.z, d = Math.hypot(dx, dz); while (p.length > 1 && d < .13) { p.shift(); dx = p[0][0] - r.x; dz = p[0][1] - r.z; d = Math.hypot(dx, dz); } if (p.length === 1 && d < .022) p.length = 0; else { const v = p.length === 1 ? Math.min(r.speed, .1 + d * 4.6) : r.speed; wx = dx / d * v; wz = dz / d * v; } }
      for (const o of list) if (o !== r && !o.held && !o.seat && !r.firm && Math.abs(o.y) < .3) { const ex = r.x - o.x, ez = r.z - o.z, d = Math.hypot(ex, ez) || .01, m = .2 * (r.s + o.s); if (d < m) { const k = (m - d) / m * (p.length ? 3 : 1.3); wx += (ex / d + ez / d * .5) * k; wz += (ez / d - ex / d * .5) * k; } }
      const k = near(dt, 10); r.vx += (wx - r.vx) * k; r.vz += (wz - r.vz) * k; r.x += r.vx * dt; r.z += r.vz * dt; if (!p.length || p.length > 1) for (const b of blocks) if (inside(r.x, r.z, b, .1)) [r.x, r.z] = free(r.x, r.z, .1);
    }
    // which way to face
    const sp = Math.hypot(r.vx, r.vz); let g = r.yaw; if (r.seat) g = r.seat.yaw; else if (r.turn !== null) g = r.turn; else if (ground && sp > .2) g = Math.atan2(r.vx, r.vz); else if (r.face && !r.held) g = Math.atan2(r.face.x - r.x, r.face.z - r.z);
    r.yv += (wrap(g - r.yaw) * 110 - r.yv * 19) * dt; r.yaw += r.yv * dt;
    // feet: planted until the body has left them behind
    const cy = Math.cos(r.yaw), sy = Math.sin(r.yaw), F = r.feet, w = .072 * s;
    if (ground) {
      const lead = .055 + sp * .012, home = i => { const k = i ? w : -w; return [r.x + cy * k + r.vx * lead, r.z - sy * k + r.vz * lead]; }, off = [0, 0];
      F.forEach((f, i) => { const [hx, hz] = home(i); if (f.t < 1) { f.t = Math.min(1, f.t + dt / f.d); const u = f.t * f.t * (3 - 2 * f.t); f.x = lerp(f.fx, hx, u); f.z = lerp(f.fz, hz, u); f.y = Math.sin(PI * f.t) * f.h; if (f.t === 1) { f.y = 0; if (sp > .5) S.fx?.('step', .25); } } else off[i] = Math.hypot(f.x - hx, f.z - hz); });
      const i = off[0] > off[1] ? 0 : 1, f = F[i], o = F[1 - i]; if (f.t === 1 && off[i] > (.026 + sp * .04) * s && (o.t === 1 || sp > 1.1 && o.t > .6)) { f.t = 0; f.fx = f.x; f.fz = f.z; f.d = clamp(.23 - sp * .045, .105, .23); f.h = (.045 + sp * .02) * s; }
    } else F.forEach((f, i) => { const k = i ? 1 : -1, kick = r.held ? Math.sin(S.time * 16 + i * PI) * .08 : r.seat ? Math.sin(S.time * 3.3 + i * 2.6) * .045 : 0; local(r, k * .072, r.seat ? -.105 : -.15, (r.seat ? .125 : -.01) + kick, A); const u = near(dt, 22); f.x += (A.x - f.x) * u; f.y += (A.y - r.base - f.y) * u; f.z += (A.z - f.z) * u; f.t = 1; });
    // springs: squash, lean and sway
    r.sqv += ((1 + (r.y > .02 && !r.seat && !r.held ? clamp(r.vy * .05, -.05, .12) : 0) - r.sq) * 300 - r.sqv * 15) * dt; r.sq = clamp(r.sq + r.sqv * dt, .6, 1.35);
    const ahead = r.vx * sy + r.vz * cy, side = r.vx * cy - r.vz * sy; const pg = r.held ? clamp(ahead * .22, -.7, .7) : r.bow + clamp((sp - sp0) / dt * .012, -.16, .16) + ahead * .055, rg = r.held ? clamp(-side * .22, -.7, .7) + Math.sin(S.time * 9) * .06 : (F[0].y - F[1].y) * 2.1 / s + r.wag;
    r.pv += ((pg - r.pitch) * 170 - r.pv * 17) * dt; r.pitch += r.pv * dt; r.rv += ((rg - r.roll) * 190 - r.rv * 17) * dt; r.roll += r.rv * dt; r.talk = Math.max(0, r.talk - dt); r.dizzy = Math.max(0, r.dizzy - dt); r.mix = Math.min(1, r.mix + dt * 5);
  };

  const hose = (n, L, thick) => { // from A to B, bending towards D
    const d = A.distanceTo(B); C.addVectors(A, B).multiplyScalar(.5).addScaledVector(D, d < L ? Math.sqrt(L * L - d * d) * .62 : 0); p0.copy(A);
    for (let i = 1; i <= SEG; i++) { const t = i / SEG, v = 1 - t; p1.set(0, 0, 0).addScaledVector(A, v * v).addScaledVector(C, 2 * v * t).addScaledVector(B, t * t); K.subVectors(p1, p0); const l = K.length() || 1e-5; q.setFromUnitVectors(up, K.divideScalar(l)); P.addVectors(p0, p1).multiplyScalar(.5); rod.setMatrixAt(n++, mx.compose(P, q, K.set(thick, l * 1.14, thick))); p0.copy(p1); } return n;
  };
  const dot = (n, p, rad, qq = q.identity()) => { ball.setMatrixAt(n, mx.compose(p, qq, K.set(rad, rad, rad))); };
  const pose = (r, dt) => {
    const s = r.hide ? 1e-4 : r.s, F = r.feet, talk = r.talk > 0 ? Math.sin(S.time * 24) * .035 * Math.min(1, r.talk * 5) : 0, sq = clamp(r.sq + talk + Math.sin(S.time * 2.1 + r.i) * .008, .55, 1.4), th = 1 / Math.sqrt(sq);
    r.q.setFromEuler(e.set(r.pitch, r.yaw, r.roll, 'YXZ')); P.set(r.x, r.y + HIP * s * (r.seat ? 1 : .55 + .45 * Math.min(1, sq)) + (r.seat ? 0 : (F[0].y + F[1].y) * .35), r.z); if (r.held || r.y > .02 && !r.seat) P.y = r.y + HIP * s; P.y += r.base;
    r.M.compose(P, r.q, K.set(s * th, s * sq, s * th)); r.inv.copy(r.M).invert(); r.mesh.matrix.copy(r.M); r.mesh.matrixWorldNeedsUpdate = true;

    // hands
    const [ax, ay] = r.def.arm, it = r.item, half = it ? it.userData.w / 2 / s : 0; let n = r.i * 4 * SEG;
    for (const i of [0, 1]) {
      const k = i ? 1 : -1, h = r.hands[i], ahead = (F[1 - i].x - r.x) * Math.sin(r.yaw) + (F[1 - i].z - r.z) * Math.cos(r.yaw), one = r.carry === 'one';
      if (r.reach[i]) B.copy(r.reach[i]).applyMatrix4(r.inv);
      else if (r.held) B.set(k * .3, .34 + Math.sin(S.time * 18 + i * 2) * .09, .06);
      else if (it && (!one || i)) { if (r.carry === 'over') B.set(k * Math.min(half + .01, .21), .585, .02); else if (one) B.set(.2, .27, .15); else B.set(k * (half + .008), r.carry === 'read' ? .25 : .13, r.carry === 'read' ? .24 : .205); }
      else if (r.pose === 'up') B.set(k * .2, .53, .03); else if (r.pose === 'wave' && i) B.set(.25, .47 + Math.abs(Math.sin(S.time * 9)) * .05, .04 + Math.sin(S.time * 9) * .02).setX(.25 + Math.sin(S.time * 11) * .07); else if (r.pose === 'hips') B.set(k * (ax + .02), .075, .05); else if (r.pose === 'point' && i) B.set(.3, .3, .2);
      else if (r.y > .03 && !r.seat) B.set(k * (ax + .13), .33, .02);
      else if (r.talk > 0) B.set(k * (ax + .07), .19 + Math.sin(S.time * 10 + i * 1.7) * .05, .13); else B.set(k * (ax + .045), .065 + Math.abs(ahead) * .25, .025 + clamp(ahead * 1.25, -.12, .12));
      h.lerp(B, near(dt, r.quick || 19)); local(r, k * (ax - .015), ay, .01, A); B.copy(h).applyMatrix4(r.M); const d = A.distanceTo(B), far = ARM * s * 1.22; if (d > far) B.lerpVectors(A, B, far / d);
      D.set(k * .85, r.carry === 'over' && it || r.pose === 'up' ? .1 : -.5, -.25).normalize().applyQuaternion(r.q); dot(r.i * 10 + 6 + i, B, .043 * s, r.q); n = hose(n, ARM * s, .0185 * s);
    }
    // legs and shoes
    for (const i of [0, 1]) {
      const k = i ? 1 : -1, f = F[i]; local(r, k * .07, .03, 0, A); const roll = f.t < 1 ? Math.sin(PI * 2 * f.t) * .5 : r.seat || r.y > .03 ? .35 : 0; q.setFromEuler(e.set(roll, r.yaw, 0, 'YXZ')); B.set(0, .027 * s, .02 * s).applyQuaternion(q); B.x += f.x; B.y += f.y + r.base; B.z += f.z; ball.setMatrixAt(r.i * 10 + 8 + i, mx.compose(B, q, K.set(.055 * s, .043 * s, .083 * s)));
      B.set(f.x, f.y + r.base + .045 * s, f.z); D.set(k * .3, 0, 1).normalize().applyQuaternion(r.q); n = hose(n, LEG * s, .0205 * s);
    }
    // eyes
    const [gx, gy, gz, er] = r.def.eye; r.blink -= dt; if (r.blink < -.16) r.blink = rnd(1.6, 4.6);
    if (r.dizzy > 0) A.set(Math.cos(S.time * 15) * .75, Math.sin(S.time * 15) * .75, .6).normalize(); else if (r.look) { A.copy(r.look).applyMatrix4(r.inv); A.y -= gy; A.z -= gz; A.normalize(); if (A.z < .3) { A.z = .3; A.normalize(); } } else { if (Math.random() < dt * .55) r.glance.set(rnd(-.8, .8), rnd(-.25, .3), 1).normalize(); A.copy(r.glance); }
    r.gaze.lerp(A, near(dt, r.dizzy > 0 ? 40 : 17)).normalize(); r.lid += (r.lidTo - r.lid) * near(dt, 14); r.tilt += (r.tiltTo - r.tilt) * near(dt, 12); const shut = r.blink < 0 ? Math.sin(-r.blink / .16 * PI) : 0, lidA = lerp(-1.1, 1.3, clamp(Math.max(r.held ? -.15 : r.lid, shut), -.2, 1));
    for (const i of [0, 1]) {
      const k = i ? 1 : -1; local(r, k * gx, gy, gz, P); B.copy(P); dot(r.i * 10 + i, B, er * s, r.q); D.copy(r.gaze).applyQuaternion(r.q); P.copy(B).addScaledVector(D, er * s * .55); dot(r.i * 10 + 2 + i, P, er * s * (r.held ? .46 : .55), r.q);
      A.set(-.2, .24, 0).applyQuaternion(r.q); P.addScaledVector(D, er * s * .44).addScaledVector(A, er * s); dot(r.i * 10 + 4 + i, P, er * s * .13, r.q);
      qx.setFromEuler(e.set(lidA, 0, k * r.tilt, 'ZXY')); qx.premultiply(r.q); lid.setMatrixAt(r.i * 2 + i, mx.compose(B, qx, K.set(er * s * 1.07, er * s * 1.07, er * s * 1.07)));
    }
    // whatever it is carrying
    if (it) {
      const u = it.userData, o = r.carry === 'over'; if (o) { P.set(0, .605, .02); e.set(-PI / 2, 0, 0); } else if (r.carry === 'one') { P.copy(r.hands[1]); P.y += u.up || 0; P.z += u.out || 0; e.set(u.rx || 0, 0, 0); } else if (r.carry === 'read') { P.set(0, .27, .255); e.set(.18, 0, 0); } else { P.set(0, .15, .225); e.set(-.62, 0, 0); }
      P.applyMatrix4(r.M); qx.setFromEuler(e).premultiply(r.q); if (r.mix < 1) { const m = r.mix * r.mix * (3 - 2 * r.mix); it.position.lerpVectors(u.p, P, m); it.position.y += Math.sin(PI * m) * .06; it.quaternion.slerpQuaternions(u.q, qx, m); } else { it.position.copy(P); it.quaternion.copy(qx); }
    }
  };

  // ---- things they can be told to do. Each is a generator, so any of them can be paused by a hand from above ----
  const wait = function* (t) { while (t > 0) t -= yield; };
  const both = function* (...g) { while (g.length) { const dt = yield; for (let i = g.length; i--;) if (g[i].next(dt).done) g.splice(i, 1); } };
  const loose = r => r.held || r.y > 0 && !r.seat || r.fly;
  const down = function* (r) { const s = r.seat; r.seat = null; const [x, z] = free(s.x + (s.ox || 0), s.z + (s.oz ?? -.32)); yield* leap(r, x, 0, z, .1, .26); };
  const go = function* (r, x, z, v = 1.5) { if (r.seat) yield* down(r); r.speed = v; r.goal = [x, z]; r.face = null; route(r); yield; while (r.path.length || loose(r)) { yield; if (r.lost && !loose(r)) { r.lost = false; route(r); } } r.goal = null; };
  const turn = function* (r, x, z) { r.face = V(x, 0, z); for (let t = 0; t < .7 && (loose(r) || Math.abs(wrap(Math.atan2(x - r.x, z - r.z) - r.yaw)) > .22);) t += yield; };
  const hop = function* (r, h = .15) { if (loose(r) || r.seat) { yield* wait(.2); return; } r.sqv = -3.4; yield* wait(.08); if (loose(r)) return; r.vy = Math.sqrt(2 * GRAV * h); r.y = .001; r.sqv = 2.4; while (r.y > 0 && !r.held) yield; };
  const level = (r, x, z) => { const b = ground(x, z), d = r.base - b; r.base = b; r.y += d; for (const f of r.feet) f.y += d; };
  const leap = function* (r, x, y, z, h = .2, d = .34) { r.path.length = 0; r.sqv = -3; yield* wait(.08); while (r.held) yield; level(r, x, z); r.fly = { x0: r.x, y0: r.y, z0: r.z, x1: x, y1: y, z1: z, h, d, t: 0 }; while (r.fly) yield; };
  const sit = function* (r, seat) { while (!r.seat) { yield* go(r, seat.x + (seat.ox || 0), seat.z + (seat.oz ?? -.32), r.speed); if (loose(r)) continue; yield* leap(r, seat.x, seat.y - HIP * r.s, seat.z, .16, .32); if (!r.held && Math.hypot(r.x - seat.x, r.z - seat.z) < .05) { r.seat = seat; land(r, .5); r.y = seat.y - HIP * r.s; } } };
  const take = (r, m, carry = 'front') => { m.userData.p = m.position.clone(); m.userData.q = m.quaternion.clone(); r.item = m; r.carry = carry; r.mix = 0; };
  const give = function* (a, b, carry = 'front', v = 2) { // walk up, face each other, pass it over
    for (;;) { const dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); if (d < .62 && !loose(a) && !loose(b)) break; const [x, z] = free(b.x + dx / d * .5, b.z + dz / d * .5); yield* go(a, x, z, v); if (Math.hypot(a.x - b.x, a.z - b.z) >= .62 && Math.hypot(a.x - x, a.z - z) < .06) break; }
    a.face = V(b.x, 0, b.z); if (!b.seat) b.face = V(a.x, 0, a.z); a.look = V(b.x, .5, b.z); b.look = a.item.position; yield* wait(.16); const m = a.item; a.item = null; take(b, m, carry); a.sqv = -1.6; S.fx?.('pass'); yield* wait(.24); a.look = null;
  };
  const shake = function* (r, n = 3) { for (let t = 0; t < n * .22;) { t += yield; r.yv += Math.cos(t / .22 * PI * 2) * 1.5; } };
  const nod = function* (r, n = 2) { for (let t = 0; t < n * .24;) { t += yield; r.bow = Math.sin(t / .24 * PI) ** 2 * .24; } r.bow = 0; };

  const step = dt => { for (const r of list) if (r.job && !loose(r)) { if (r.job.next(dt).done) r.job = null; } const n = Math.ceil(dt / .019); for (let k = n; k--;) for (const r of list) move(r, dt / n); for (const r of list) pose(r, dt); for (const m of [rod, ball, lid]) m.instanceMatrix.needsUpdate = true; };
  const put = (r, x, z, yaw = 0) => { Object.assign(r, { x, z, y: 0, base: ground(x, z), vx: 0, vy: 0, vz: 0, yaw, yv: 0, seat: null, fly: null, held: null, drop: null }); r.path.length = 0; r.feet.forEach((f, i) => { const k = (i ? 1 : -1) * .072 * r.s; f.x = r.x + Math.cos(yaw) * k; f.z = r.z - Math.sin(yaw) * k; f.y = 0; f.t = 1; }); pose(r, .001); };
  const hit = (x, y) => { const ray = S.rayAt(x, y).ray; let best = null, d = 1e9; for (const r of list) { local(r, 0, .24, 0, A); if (ray.distanceToPoint(A) < .29 * r.s) { const t = A.distanceTo(ray.origin); if (t < d) { d = t; best = r; } } } return best; };
  const lift = r => { r.held = { x: r.x, y: .5, z: r.z }; r.seat = r.fly = null; r.path.length = 0; };
  const letGo = r => { const v = r.held; r.held = null; r.drop = free(v.x, v.z); level(r, ...r.drop); r.vy = Math.min(1, r.vy); r.vx = r.vz = 0; r.lost = true; if (r.y <= .02) r.y = .02; r.dizzy = .9; };
  const top = (r, out) => local(r, 0, r.def.eye[1] + .16 + (r.item && r.carry === 'over' ? .26 : 0), .02, out);
  return { list, by, step, put, level, land, hit, lift, letGo, top, local, free, loose, wait, both, go, turn, hop, leap, sit, down, take, give, shake, nod };
}
