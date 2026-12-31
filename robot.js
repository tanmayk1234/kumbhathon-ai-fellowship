// A six-joint robot arm drawn entirely in code. The joint angles are solved from
// where the hand has to be (inverse kinematics), so it can reach for anything.
import * as T from './vendor/three.module.min.js';
import { mergeGeometries, toCreasedNormals } from './vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from './vendor/RoundedBoxGeometry.js';

export const L1 = 2.15, L2 = 2.0, H0 = 1.02, TOOL = .9;
const PI = Math.PI, clamp = T.MathUtils.clamp;

// ---- small geometry helpers -------------------------------------------------
export function drum(r, h, b = .03, seg = 56) { // turned part with rounded edges, axis Y, base at 0
  const p = [[0, 0], [r - b - .001, 0]], n = 5;
  for (let i = 0; i <= n; i++) { const a = -PI / 2 + i / n * PI / 2; p.push([r - b + Math.cos(a) * b, b + Math.sin(a) * b]); }
  p.push([r, b + .001], [r, h - b - .001]);
  for (let i = 0; i <= n; i++) { const a = i / n * PI / 2; p.push([r - b + Math.cos(a) * b, h - b + Math.sin(a) * b]); }
  p.push([r - b - .001, h], [0, h]);
  return new T.LatheGeometry(p.map(v => new T.Vector2(Math.max(0, v[0]), v[1])), seg);
}
export const tube = (r, h, seg = 32) => new T.CylinderGeometry(r, r, h, seg);
export const box = (x, y, z, r = .03) => new RoundedBoxGeometry(x, y, z, 4, r);
export function capsule2(r0, r1, len, y0 = 0, S = T.Shape) { // tapered link outline along +Y
  const s = new S(), a = Math.asin((r0 - r1) / len);
  s.absarc(0, y0, r0, a, PI - a, true); s.absarc(0, y0 + len, r1, PI - a, a, true); s.closePath(); return s;
}
export function plate(shape, t, b = .02, curve = 20) { // flat part with rounded edges, centred on Z
  const g = new T.ExtrudeGeometry(shape, { depth: t - 2 * b, bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 4, curveSegments: curve });
  g.translate(0, 0, -(t - 2 * b) / 2); return toCreasedNormals(g, .62);
}
const baked = new T.MeshStandardMaterial({ vertexColors: true, roughness: .48 });
export const plain = (color) => { const m = new T.MeshStandardMaterial({ color, roughness: .48 }); m.userData.bake = true; return m; };
export class Kit { // merges parts: plain colours into one mesh, special materials into one mesh each
  constructor() { this.m = new Map(); }
  add(mat, geo, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1) {
    const g = geo.index ? geo.toNonIndexed() : geo.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(s, s, s)));
    if (mat.userData.bake) { const n = g.attributes.position.count, c = new Float32Array(n * 3); for (let i = 0; i < n; i++) mat.color.toArray(c, i * 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); mat = baked; }
    if (!this.m.has(mat)) this.m.set(mat, []); this.m.get(mat).push(g); return this;
  }
  to(group) {
    for (const [mat, list] of this.m) { const m = new T.Mesh(mergeGeometries(list), mat); m.castShadow = !mat.isMeshBasicMaterial; m.receiveShadow = !mat.isMeshBasicMaterial; group.add(m); }
    return group;
  }
}
const canvasTexture = (w, h, draw) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
};
export { canvasTexture };

// The Kumbhathon emblem: circle, triangle, sun, two leaves and a drop
export function emblem(g, s, line, fill) {
  g.save(); g.scale(s, s); g.lineWidth = 9; g.strokeStyle = line; g.fillStyle = fill; g.lineJoin = 'round';
  g.beginPath(); g.arc(0, 0, 148, 0, 7); g.stroke();
  g.stroke(new Path2D('M-168-100H168L0 188Z')); g.stroke(new Path2D('M0-148V188'));
  g.beginPath(); g.arc(0, 0, 47, 0, 7); g.fill();
  for (const d of ['M-168-100C-196-94-212-108-215-134C-188-140-170-126-168-100Z', 'M168-100C196-94 212-108 215-134C188-140 170-126 168-100Z', 'M0 188C-20 206-20 228 0 246C20 228 20 206 0 188Z']) g.fill(new Path2D(d));
  g.restore();
}

// ---- the arm ------------------------------------------------------------------
export function makeRobot() {
  const std = (color, roughness, metalness = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...o });
  const M = {
    paint: std('#C9431C', .34), shell: std('#F3F3F0', .38), glass: std('#05070a', .05),
    joint: plain('#141414'), white: plain('#F3F3F0'), steel: plain('#A9B0B5'), pad: plain('#FFB414'),
    light: new T.MeshBasicMaterial({ color: '#ffffff', toneMapped: false }),
  };
  const root = new T.Group(), yaw = new T.Group(), sh = new T.Group(), el = new T.Group(), wp = new T.Group(), wy = new T.Group(), roll = new T.Group();
  root.add(yaw); yaw.position.y = .42; yaw.add(sh); sh.position.y = H0 - .42; sh.add(el); el.position.y = L1; el.add(wp); wp.position.y = L2; wp.add(wy); wy.add(roll);

  // base
  let k = new Kit().add(M.joint, drum(.82, .07, .02)).add(M.paint, drum(.64, .3, .05), 0, .07).add(M.white, drum(.585, .055, .012), 0, .365);
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + .2; k.add(M.steel, new T.CylinderGeometry(.036, .036, .05, 6), Math.cos(a) * .725, .09, Math.sin(a) * .725); }
  k.to(root);

  // turret: carries the shoulder, with a motor behind it
  const tomb = new T.Shape(), B = [.54, .1], R = .4, dy = H0 - .42, th = Math.atan2(B[1] - dy, B[0]) + Math.acos(R / Math.hypot(B[0], B[1] - dy));
  tomb.moveTo(-B[0], B[1]); tomb.lineTo(B[0], B[1]); tomb.lineTo(R * Math.cos(th), dy + R * Math.sin(th)); tomb.absarc(0, dy, R, th, PI - th, false); tomb.closePath();
  k = new Kit().add(M.joint, drum(.6, .15, .04)).add(M.paint, plate(tomb, .39, .045, 28));
  k.add(M.joint, tube(.2, .36), -.6, .36, 0, PI / 2); for (let i = 0; i < 6; i++) k.add(M.joint, tube(.235, .022), -.6, .36, -.14 + i * .056, PI / 2);
  k.add(M.steel, tube(.07, .4), -.6, .36, 0, PI / 2).to(yaw);

  // upper arm: two plates with a window, so the linkage behind them shows
  const cheek = capsule2(.36, .27, L1); cheek.holes.push(capsule2(.15, .105, 1.02, .6, T.Path));
  k = new Kit();
  for (const s of [-1, 1]) {
    k.add(M.paint, plate(cheek, .115, .03, 26), 0, 0, s * .262);
    k.add(M.joint, drum(.275, .075, .022), 0, 0, s * .315, s * PI / 2).add(M.white, new T.TorusGeometry(.225, .012, 8, 48), 0, 0, s * .39);
    k.add(M.joint, drum(.205, .06, .02), 0, L1, s * .315, s * PI / 2).add(M.steel, new T.CylinderGeometry(.06, .06, .03, 6), 0, L1, s * .38, PI / 2);
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; k.add(M.steel, tube(.017, .014, 10), Math.cos(a) * .15, L1 + Math.sin(a) * .15, s * .377, PI / 2); }
  }
  k.add(M.joint, tube(.065, .46), 0, .44, 0, PI / 2).to(sh);
  const badge = new T.MeshStandardMaterial({ transparent: true, roughness: .5, map: canvasTexture(256, 256, (g) => { g.translate(128, 122); emblem(g, .42, '#fff', '#FFB414'); }) });
  for (const s of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(.4, .4), badge); m.position.z = s * .3915; if (s < 0) m.rotation.y = PI; m.userData.badge = 1; sh.add(m); }

  // forearm, with a tail that the linkage pushes
  k = new Kit().add(M.paint, plate(capsule2(.235, .145, L2 - .36), .3, .05, 24)).add(M.joint, tube(.215, .4, 40), 0, 0, 0, PI / 2);
  k.add(M.joint, plate(capsule2(.15, .085, .42), .16, .03), 0, 0, 0, 0, 0, PI).add(M.steel, tube(.04, .22, 20), 0, -.42, 0, PI / 2);
  k.add(M.joint, drum(.155, .16, .03), 0, L2 - .36).add(M.white, drum(.15, .05, .012), 0, L2 - .2);
  k.add(M.joint, plate(capsule2(.12, .15, .16), .2, .03), 0, L2 - .16).add(M.paint, tube(.115, .27, 32), 0, L2, 0, PI / 2).add(M.steel, tube(.04, .285, 20), 0, L2, 0, PI / 2).to(el);
  const name = new T.MeshStandardMaterial({ transparent: true, roughness: .5, map: canvasTexture(1024, 160, (g, w, h) => { g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 118px "Anek Latin",sans-serif'; g.fontStretch = 'expanded'; g.fillText('KUMBHATHON', w / 2, h / 2 + 10, w - 20); }) });
  for (const s of [-1, 1]) { const m = new T.Mesh(new T.PlaneGeometry(1.24, .194), name); m.receiveShadow = false; m.position.set(0, .87, s * .1515); m.rotation.set(0, s < 0 ? PI : 0, 0); m.rotateZ(PI / 2 * s); el.add(m); }

  // linkage: a crank at the shoulder and a rod to the forearm tail, always parallel to the upper arm
  const crank = new T.Group(); yaw.add(crank); crank.position.y = H0 - .42;
  new Kit().add(M.joint, plate(capsule2(.12, .08, .42), .1, .02)).to(crank);
  const rod = new T.Group(); yaw.add(rod);
  new Kit().add(M.steel, tube(.036, L1 - .1, 20), 0, L1 / 2).add(M.joint, tube(.075, .12, 24), 0, 0, 0, PI / 2).add(M.joint, tube(.075, .12, 24), 0, L1, 0, PI / 2).to(rod);

  // wrist, head and hand
  new Kit().add(M.shell, box(.2, .24, .2, .05), 0, .12).add(M.joint, tube(.085, .29, 28), 0, 0, 0, PI / 2).to(wp);
  k = new Kit().add(M.joint, drum(.13, .1, .02), 0, .17);
  const headP = [[0, .25], [.1, .25], [.17, .27], [.215, .32], [.225, .36], [.225, .4]].map(p => new T.Vector2(...p));
  k.add(M.shell, new T.LatheGeometry(headP, 56)).add(M.light, new T.CylinderGeometry(.219, .219, .045, 56, 1, true), 0, .4225).add(M.shell, drum(.225, .075, .025, 120), 0, .445);
  k.add(M.glass, drum(.185, .03, .012, 160), 0, .505).add(M.light, new T.TorusGeometry(.105, .009, 12, 180), 0, .537, 0, PI / 2).add(M.steel, drum(.062, .02, .006, 96), 0, .53).add(M.glass, new T.SphereGeometry(.05, 40, 24), 0, .535);
  k.add(M.steel, box(.1, .05, .64, .02), .0, .5).to(roll);
  const finger = [new T.Group(), new T.Group()], fs = new T.Shape();
  fs.moveTo(0, 0); fs.lineTo(.13, 0); fs.lineTo(.13, .12); fs.lineTo(.07, TOOL - .5); fs.lineTo(.022, TOOL - .5); fs.lineTo(.022, .14); fs.lineTo(0, .1); fs.closePath();
  finger.forEach((f, i) => {
    new Kit().add(M.joint, plate(fs, .17, .012, 4), 0, 0, 0, 0, -PI / 2, 0).add(M.pad, box(.15, .19, .03, .01), 0, TOOL - .5 - .1, .012).to(f);
    f.position.y = .5; if (i) f.rotation.y = PI; roll.add(f);
  });

  // cables hang and swing between fixed points
  const cableMat = std('#141414', .5);
  const cable = (pa, a, pb, b, sag, rad = .034) => {
    const N = 22, K = 7, g = new T.BufferGeometry(), pos = new Float32Array((N + 1) * (K + 1) * 3), nor = new Float32Array(pos.length), ix = [];
    for (let i = 0; i < N; i++) for (let j = 0; j < K; j++) { const u = i * (K + 1) + j, v = u + K + 1; ix.push(u, u + 1, v, v, u + 1, v + 1); }
    g.setIndex(ix); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3));
    const m = new T.Mesh(g, cableMat); m.frustumCulled = false; root.add(m); // no shadow: it changes shape every frame
    const A = new T.Vector3(), D = new T.Vector3(), P = new T.Vector3(), Q = new T.Vector3(), t = new T.Vector3(), n = new T.Vector3(), bn = new T.Vector3(), c = new T.Vector3(), inv = new T.Matrix4();
    return () => {
      inv.copy(root.matrixWorld).invert();
      A.copy(a.p).applyMatrix4(pa.matrixWorld).applyMatrix4(inv); D.copy(b.p).applyMatrix4(pb.matrixWorld).applyMatrix4(inv);
      P.copy(a.d).multiplyScalar(sag).add(a.p).applyMatrix4(pa.matrixWorld).applyMatrix4(inv); Q.copy(b.d).multiplyScalar(sag).add(b.p).applyMatrix4(pb.matrixWorld).applyMatrix4(inv); P.y -= .1; Q.y -= .1;
      for (let i = 0; i <= N; i++) {
        const u = i / N, v = 1 - u;
        c.set(0, 0, 0).addScaledVector(A, v * v * v).addScaledVector(P, 3 * v * v * u).addScaledVector(Q, 3 * v * u * u).addScaledVector(D, u * u * u);
        t.set(0, 0, 0).addScaledVector(A, -v * v).addScaledVector(P, v * v - 2 * v * u).addScaledVector(Q, 2 * v * u - u * u).addScaledVector(D, u * u).normalize();
        n.set(-t.y, t.x, .001).normalize(); bn.crossVectors(t, n);
        for (let j = 0; j <= K; j++) { const w = j / K * PI * 2, x = Math.cos(w), y = Math.sin(w), q = (i * (K + 1) + j) * 3; for (let e = 0; e < 3; e++) { const nv = n.getComponent(e) * x + bn.getComponent(e) * y; nor[q + e] = nv; pos[q + e] = c.getComponent(e) + nv * rad; } }
      }
      g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    };
  };
  const V = (x, y, z) => new T.Vector3(x, y, z);
  const cables = [cable(yaw, { p: V(-.4, .3, .2), d: V(-1, .35, .1) }, sh, { p: V(-.22, L1 - .3, .2), d: V(-1, -.5, .05) }, .52), cable(el, { p: V(-.17, .3, .1), d: V(-1, .3, 0) }, wp, { p: V(-.1, .12, .06), d: V(-1, 0, 0) }, .42, .024)];

  // ---- motion ---------------------------------------------------------------
  const q = [0, .2, 1.6, 1.3, 0, 0], v = [0, 0, 0, 0, 0, 0], goal = q.slice(), W = [6.5, 7, 8, 11, 11, 12];
  const lim = [[-2.6, 2.6], [-1.15, 1.75], [.22, 2.75], [-2.3, 2.3], [-1.9, 1.9], [-9, 9]];
  const P = new T.Vector3(), D = new T.Vector3(), J = new T.Vector3(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3();
  const R3 = { root, M, q, goal, gap: .3, gapGoal: .3, stiff: 1, tip: new T.Group(), reachable: true, name, badge };
  R3.tip.position.y = TOOL - .06; roll.add(R3.tip); R3.head = roll;

  // Point the hand: tip at `target`, hand direction `dir`, fingers closing along `jaw`
  R3.solve = (target, dir, jaw) => {
    P.copy(target).sub(root.position); D.copy(dir).normalize();
    P.addScaledVector(D, -(TOOL - .06));
    if (P.y < .34) P.y = .34;
    const r = Math.hypot(P.x, P.z); let a = Math.atan2(-P.z, P.x), rr = r;
    // yaw is measured so that 0 faces the viewer; never swing through the back
    let y1 = Math.atan2(P.x, P.z); if (P.z < 0 && Math.abs(P.x) < .4) y1 = goal[0];
    y1 = clamp(y1, -2.5, 2.5); rr = Math.max(.35, P.x * Math.sin(y1) + P.z * Math.cos(y1));
    const h = P.y - H0; let d = Math.hypot(rr, h); R3.reachable = d < L1 + L2 - .03; const dd = clamp(d, .75, L1 + L2 - .03);
    const ta = Math.atan2(rr, h), s = ta - Math.acos(clamp((L1 * L1 + dd * dd - L2 * L2) / (2 * L1 * dd), -1, 1)), e = PI - Math.acos(clamp((L1 * L1 + L2 * L2 - dd * dd) / (2 * L1 * L2), -1, 1));
    goal[0] = y1; goal[1] = s; goal[2] = e; const f = s + e;
    // hand direction in the forearm's frame
    const cy = Math.cos(y1), sy = Math.sin(y1), ox = D.x * sy + D.z * cy, oz = D.x * cy - D.z * sy; // outward, sideways
    const dx = ox * Math.cos(f) - D.y * Math.sin(f), dyy = ox * Math.sin(f) + D.y * Math.cos(f);
    let p = Math.atan2(dx, dyy); if (p < -2.6) p += 2 * PI; goal[3] = p; goal[4] = Math.asin(clamp(oz, -1, 1));
    if (jaw) { // roll so the fingers close along `jaw`
      const g = f + p, w = goal[4]; X.set(sy * Math.cos(g), -Math.sin(g), cy * Math.cos(g)); // hand X
      Y.set(sy * Math.sin(g), Math.cos(g), cy * Math.sin(g)); Z.set(cy, 0, -sy);
      J.copy(Z).multiplyScalar(Math.cos(w)).addScaledVector(Y, -Math.sin(w)); // hand Z after the sideways turn
      let t = Math.atan2(jaw.dot(X), jaw.dot(J)); t += Math.round((goal[5] - t) / PI) * PI; if (Math.abs(t) > 5.5) t -= Math.sign(t) * 2 * PI; if (isFinite(t)) goal[5] = t; // unwind before the wrist cable would twist
    }
    for (let i = 0; i < 6; i++) goal[i] = clamp(goal[i], lim[i][0], lim[i][1]);
  };
  const crankV = new T.Vector3();
  R3.apply = () => {
    // yaw 0 faces +Z: the arm plane's outward axis is local +X, so turn it by -90 degrees
    yaw.rotation.y = q[0] - PI / 2; sh.rotation.z = -q[1]; el.rotation.z = -q[2]; wp.rotation.z = -q[3]; wy.rotation.x = -q[4]; roll.rotation.y = q[5];
    const f = q[1] + q[2]; crank.rotation.z = PI - f; crankV.set(-Math.sin(f) * .42, -Math.cos(f) * .42, 0); rod.position.set(crankV.x, H0 - .42 + crankV.y, 0); rod.rotation.z = -q[1];
    finger[0].position.z = R3.gap; finger[1].position.z = -R3.gap; root.updateMatrixWorld(true); cables.forEach(c => c());
  };
  R3.update = dt => { // critically damped joints: the base is heavy, the wrist is quick
    for (let n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; n--;) for (let i = 0; i < 6; i++) { const w = W[i] * R3.stiff; v[i] += (w * w * (goal[i] - q[i]) - 2 * w * .92 * v[i]) * h; q[i] += v[i] * h; }
    R3.gap += (R3.gapGoal - R3.gap) * Math.min(1, dt * 16); R3.apply();
  };
  R3.snap = () => { for (let i = 0; i < 6; i++) { q[i] = goal[i]; v[i] = 0; } R3.gap = R3.gapGoal; R3.apply(); };
  R3.look = c => { M.light.color.set(c); };
  R3.letter = text => { // repaint the lettering on the forearm
    const c = name.map.image, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height); g.fillStyle = R3.ink || '#fff'; g.font = `800 118px "Anek Latin","Anek Devanagari",sans-serif`; g.fontStretch = 'expanded'; g.fillText(text, c.width / 2, c.height / 2 + 10, c.width - 20); name.map.needsUpdate = true; };
  R3.speed = () => v.reduce((a, b) => a + Math.abs(b), 0);
  R3.dress = (paint, shell) => { M.paint.color.set(paint); M.shell.color.set(shell); };
  R3.apply(); return R3;
}
