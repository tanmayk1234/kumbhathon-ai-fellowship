// Pista stage: thirteen objects, one per project. The arm fetches the one you point at.
// Clay stage: the same arm in white offers you a marigold next to the apply button.
import { T, V, DOWN, clamp, ease, glyphShape } from './live.js';
import { Kit, box, plate, drum, tube, capsule2, canvasTexture } from './robot.js';

const PI = Math.PI, std = (color, roughness = .5, metalness = 0, o = {}) => new T.MeshStandardMaterial({ color, roughness, metalness, ...o });
let mats; const M = () => mats ||= { black: std('#111111', .5), white: std('#F7F7F4', .45), gold: std('#FFB414', .55), deep: std('#F08A00', .6), clay: std('#C9431C', .45), sky: std('#7FBCE6', .45), steel: std('#CDD2D6', .25, 1), leaf: std('#2F7A3B', .65), wood: std('#B77B43', .65), paper: std('#F4F1E8', .85), glass: new T.MeshPhysicalMaterial({ color: '#cfeaff', roughness: .05, transparent: true, opacity: .35, side: 2 }) };
const lathe = (pts, n = 40) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);
const print = (w, h, W, HH, draw) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: canvasTexture(W, HH, draw), roughness: .8, transparent: true }));

// Each maker returns { mesh, top: height of the grip point, grip: half the width there }. Base at y = 0, facing +Z.
const make = {
  marigold() {
    const m = M(), g = new T.Group(), k = new Kit(), n = 96, R = .215, petal = new T.SphereGeometry(.058, 7, 5); petal.scale(1, .42, 1.25); const o = new T.Object3D();
    k.add(m.leaf, tube(.022, .3, 10), 0, .15).add(m.leaf, lathe([[.02, .24], [.1, .29], [.15, .36], [.13, .4]], 20)); k.add(m.deep, new T.SphereGeometry(R * .86, 18, 14), 0, .47);
    for (let i = 0; i < n; i++) { const y = 1 - (i + .5) / n * 1.62, r = Math.sqrt(Math.max(0, 1 - y * y)), a = i * 2.39996; o.position.set(Math.cos(a) * r * R, .47 + y * R * .82, Math.sin(a) * r * R); o.lookAt(o.position.x * 3, .47 + y * 1.4 + .25, o.position.z * 3); k.add(i % 3 ? m.gold : m.deep, petal, o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z); }
    k.to(g); return { mesh: g, top: .56, grip: .235 };
  },
  megaphone() {
    const m = M(), g = new T.Group(), k = new Kit(); k.add(m.white, lathe([[.05, 0], [.075, .1], [.13, .26], [.27, .44], [.285, .45], [.27, .46], [.12, .28], [.06, .12]]), -.16, .36, 0, 0, 0, -PI / 2).add(m.clay, drum(.095, .16, .02), -.3, .36, 0, 0, 0, -PI / 2).add(m.black, drum(.29, .03, .01), .27, .36, 0, 0, 0, -PI / 2).add(m.black, box(.09, .26, .08, .025), -.12, .16, 0, 0, 0, -.18).add(m.black, box(.3, .05, .16, .02), -.1, .025);
    k.to(g); return { mesh: g, top: .43, grip: .1 };
  },
  paper() {
    const m = M(), g = new T.Group(); new Kit().add(m.paper, box(.66, .48, .06, .02), 0, .24).add(m.paper, box(.64, .47, .04, .015), .012, .238, -.045).to(g);
    const f = print(.63, .45, 512, 366, (c, w, h) => { c.fillStyle = '#F4F1E8'; c.fillRect(0, 0, w, h); c.fillStyle = '#111'; c.font = '800 88px "Anek Latin",sans-serif'; c.fontStretch = 'expanded'; c.textBaseline = 'top'; c.fillText('NASHIK', 18, 14, 476); c.fillRect(18, 104, 476, 6); c.fillStyle = '#C9431C'; c.fillRect(18, 128, 226, 150); c.fillStyle = '#111'; for (let i = 0; i < 9; i++) c.fillRect(264, 130 + i * 24, i % 4 === 3 ? 150 : 230, 10); for (let i = 0; i < 3; i++) c.fillRect(18, 296 + i * 22, 226 - i * 40, 10); });
    f.position.set(0, .24, .0315); g.add(f); return { mesh: g, top: .41, grip: .06 };
  },
  tag() {
    const m = M(), g = new T.Group(), s = new T.Shape(); s.moveTo(-.22, 0); s.lineTo(.22, 0); s.lineTo(.22, .42); s.lineTo(.1, .58); s.lineTo(-.1, .58); s.lineTo(-.22, .42); s.closePath(); const h = new T.Path(); h.absarc(0, .48, .035, 0, PI * 2, true); s.holes.push(h);
    new Kit().add(m.gold, plate(s, .06, .012)).add(m.steel, new T.TorusGeometry(.045, .012, 8, 24), 0, .48, 0).to(g); const f = print(.4, .4, 256, 256, c => { c.fillStyle = '#000'; c.font = '700 210px "Anek Devanagari","Noto Sans",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('₹', 128, 140); }); f.position.set(0, .21, .0315); g.add(f); return { mesh: g, top: .5, grip: .05 };
  },
  lens() {
    const m = M(), g = new T.Group(); new Kit().add(m.black, new T.TorusGeometry(.19, .032, 14, 48), 0, .47).add(m.steel, tube(.03, .06, 16), 0, .235).add(m.clay, lathe([[0, 0], [.04, 0], [.05, .02], [.045, .14], [.036, .21], [0, .21]], 24)).to(g); const gl = new T.Mesh(new T.SphereGeometry(.185, 28, 18), m.glass); gl.scale.z = .16; gl.position.y = .47; g.add(gl); return { mesh: g, top: .64, grip: .04 };
  },
  cone() { const m = M(), g = new T.Group(), r = y => .2 - y * .27; new Kit().add(m.clay, box(.5, .05, .5, .02), 0, .025).add(m.clay, lathe([[r(0), .05], [r(.55), .6], [r(.55) - .02, .62], [0, .62]])).add(m.white, new T.CylinderGeometry(r(.31) + .004, r(.17) + .004, .14, 40, 1, true), 0, .29).add(m.white, new T.CylinderGeometry(r(.49) + .004, r(.41) + .004, .08, 40, 1, true), 0, .5).to(g); return { mesh: g, top: .55, grip: .06 }; },
  wheel() {
    const m = M(), g = new T.Group(), k = new Kit().add(m.black, new T.TorusGeometry(.28, .036, 14, 56), 0, .316).add(m.steel, new T.TorusGeometry(.235, .012, 8, 56), 0, .316, .05).add(m.clay, tube(.05, .13, 24), 0, .316, 0, PI / 2); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; k.add(m.steel, tube(.006, .25, 6), Math.cos(a) * .13, .316 + Math.sin(a) * .13, 0, 0, 0, a - PI / 2); } k.to(g); return { mesh: g, top: .57, grip: .045 };
  },
  mic() { const m = M(), g = new T.Group(), net = std('#8d9499', .35, .9); new Kit().add(m.black, drum(.17, .04, .015)).add(m.black, lathe([[.03, .04], [.045, .1], [.075, .38], [.085, .42], [0, .42]], 28)).add(m.clay, drum(.098, .045, .012), 0, .41).add(net, new T.IcosahedronGeometry(.13, 2), 0, .54).add(m.steel, new T.TorusGeometry(.13, .012, 8, 36), 0, .54, 0, PI / 2).to(g); return { mesh: g, top: .57, grip: .14 }; },
  bag() { const m = M(), g = new T.Group(); new Kit().add(m.sky, box(.6, .42, .22, .05), 0, .25).add(m.black, box(.05, .43, .235, .012), -.16, .25).add(m.black, box(.05, .43, .235, .012), .16, .25).add(m.steel, box(.07, .05, .02, .008), -.16, .3, .12).add(m.steel, box(.07, .05, .02, .008), .16, .3, .12).add(m.black, new T.TorusGeometry(.09, .02, 10, 24, PI), 0, .46).add(m.black, tube(.04, .05, 16), -.2, .025, 0, PI / 2).add(m.black, tube(.04, .05, 16), .2, .025, 0, PI / 2).to(g); return { mesh: g, top: .53, grip: .035 }; },
  camera() { const m = M(), g = new T.Group(); new Kit().add(m.black, box(.56, .34, .2, .04), 0, .18).add(m.white, box(.565, .1, .205, .02), 0, .33).add(m.black, box(.18, .08, .16, .025), 0, .41).add(m.steel, tube(.135, .05, 40), 0, .19, .115, PI / 2).add(m.black, tube(.12, .14, 40), 0, .19, .17, PI / 2).add(std('#1b2d44', .05), new T.SphereGeometry(.1, 24, 12, 0, PI * 2, 0, PI / 2), 0, .19, .215, PI / 2).add(m.clay, tube(.03, .03, 20), .2, .39).to(g); return { mesh: g, top: .42, grip: .09 }; },
  book() { const m = M(), g = new T.Group(); new Kit().add(m.clay, box(.42, .58, .025, .01), 0, .29, .07).add(m.clay, box(.42, .58, .025, .01), 0, .29, -.07).add(m.clay, box(.03, .58, .16, .012), -.2, .29).add(m.paper, box(.38, .545, .12, .008), .012, .29).to(g); const f = print(.36, .5, 288, 400, c => { c.strokeStyle = '#FFB414'; c.lineWidth = 9; c.strokeRect(14, 14, 260, 372); c.fillStyle = '#fff'; c.font = '700 84px "Anek Devanagari",sans-serif'; c.textAlign = 'center'; c.fillText('कथा', 144, 190); c.fillStyle = '#FFB414'; c.fillRect(94, 232, 100, 10); }); f.position.set(.005, .29, .0835); g.add(f); return { mesh: g, top: .5, grip: .085 }; },
  hammer() { const m = M(), g = new T.Group(); new Kit().add(m.wood, lathe([[0, 0], [.045, 0], [.05, .03], [.035, .16], [.028, .46], [0, .46]], 20)).add(m.black, box(.13, .13, .12, .025), 0, .5).add(m.black, tube(.075, .13, 28), .125, .5, 0, 0, 0, PI / 2).add(m.steel, tube(.082, .03, 28), .2, .5, 0, 0, 0, PI / 2).add(m.black, plate((() => { const s = new T.Shape(); s.moveTo(0, -.06); s.lineTo(0, .06); s.quadraticCurveTo(-.15, .05, -.24, -.07); s.quadraticCurveTo(-.12, -.02, 0, -.06); return s; })(), .1, .012), -.05, .5).to(g); return { mesh: g, top: .5, grip: .075 }; },
  ask() { const m = M(), g = new T.Group(), q = glyphShape('?', .62), mesh = new T.Mesh(plate(q.shape, .16, .018, 10), m.white); mesh.position.y = q.h / 2; mesh.castShadow = mesh.receiveShadow = true; g.add(mesh); return { mesh: g, top: .56, grip: .09 }; },
};
export const THINGS = ['marigold', 'megaphone', 'paper', 'tag', 'lens', 'cone', 'wheel', 'mic', 'bag', 'camera', 'book', 'hammer', 'ask'];

export function thingsScene(S, onPick) {
  const { bot, hand } = S, O = []; let want = -1, cur = -1, show = null; const a = V(), SHOW = () => S.small ? 1.9 : 1.7;
  const back = o => { o.hop = { p: o.mesh.position.clone(), q: o.mesh.quaternion.clone(), s: o.mesh.scale.x, t: 0 }; };
  function* fetch(i) {
    const o = O[i]; cur = i; bot.look('#FFB414'); if (S.held) { const m = S.letGo(); back(O.find(x => x.mesh === m)); bot.gapGoal = .33; yield* S.wait(.1); }
    while (o.hop) yield; const at = V(o.home.x, o.top, o.home.z), jaw = V(Math.sin(o.turn), 0, Math.cos(o.turn)), over = at.clone(); over.y += .7; bot.gapGoal = .33;
    yield* S.glide(over, S.lean(over), jaw, { v: 7, lift: .3 }); if (want !== i) return; yield* S.glide(at, S.lean(at), jaw, { v: 4.4, min: .2 }); yield* S.settle(.06, .35); bot.gapGoal = o.grip; yield* S.wait(.1);
    S.hold(o.mesh, o.top, { yaw: o.turn, sizeTo: SHOW() }); bot.gapGoal = Math.min(.33, o.grip * 1.02); const side = o.home.x < 0 ? -1 : 1, up = V(side * 1.15, 2.7, .75);
    const go = S.glide(up, DOWN, V(0, 0, 1), { v: 5, lift: .25 }); let r = go.next(.016); while (!r.done) { const dt = yield; S.held.yaw *= Math.exp(-dt * 3.5); bot.gapGoal = Math.min(.36, o.grip * S.held.size); r = go.next(dt); }
    show = o; bot.look('#ffffff'); for (let t = 0; want === i;) { const dt = yield; t += dt; const k = S.pointer.inside && S.time - S.pointer.last < 4 ? (S.pointer.x / S.w - .5) * 1.5 : Math.sin(t * .8) * .5; S.held.yaw += (k - S.held.yaw) * Math.min(1, dt * 5); hand.j.set(Math.sin(S.held.yaw), 0, Math.cos(S.held.yaw)); hand.p.y = 2.72 + Math.sin(t * 1.6) * .03; bot.gapGoal = Math.min(.36, o.grip * S.held.size); }
  }
  return {
    build(g) {
      THINGS.forEach((n, i) => { const o = make[n](), front = i < 7; o.home = front ? V((i - 3) * .86, 0, 1.62) : V([-3.01, -2.15, -1.29, 1.29, 2.15, 3.01][i - 7], 0, .38); o.turn = clamp(o.home.x * -.1, -.3, .3); o.mesh.position.copy(o.home); o.mesh.rotation.y = o.turn; o.i = i; const p = new T.Mesh(new T.BoxGeometry(.6, .62, .4)); p.position.y = .31; p.visible = false; p.userData.i = i; o.pick = p; o.mesh.add(p); g.add(o.mesh); O.push(o); });
    },
    enter() { bot.root.position.set(0, 0, -1.05); bot.dress('#C9431C', '#F3F3F0'); bot.stiff = 1.5; hand.p.set(.4, 2.6, 1.4); hand.d.set(0, -.3, 1).normalize(); hand.j.set(1, 0, 0); bot.solve(hand.p, hand.d, hand.j); bot.snap(); cur = -1; },
    leave() { if (S.held) { S.letGo(); } O.forEach(o => { o.hop = null; o.mesh.position.copy(o.home); o.mesh.rotation.set(0, o.turn, 0); o.mesh.scale.setScalar(1); }); S.script = null; cur = -1; show = null; },
    layout() { S.fit({ width: 6.7, height: 4.3, foot: 34, z: 1.9, eye: 5.4, aim: 1.1 }); },
    before(dt) {
      for (const o of O) if (o.hop) { const h = o.hop; h.t = Math.min(1, h.t + dt / .55); const s = ease(h.t); o.mesh.position.lerpVectors(h.p, o.home, s); o.mesh.position.y += Math.sin(PI * s) * .5; o.mesh.quaternion.slerpQuaternions(h.q, new T.Quaternion().setFromEuler(new T.Euler(0, o.turn, 0)), s); o.mesh.scale.setScalar(h.s + (1 - h.s) * s); if (h.t >= 1) { o.hop = null; o.mesh.position.copy(o.home); } }
      if (want >= 0 && want !== cur && !S.script) S.run(fetch(want));
    },
    idle(dt) { if (want >= 0 && want !== cur) return; const p = S.pointer; if (p.inside && S.time - p.last < 6) S.onPlane(p.x, p.y, 1.6, a); else a.set((S.reduced ? 0 : 1) * Math.sin(S.time * .4) * 2, .5, 2); bot.gapGoal = .24; bot.look('#ffffff'); S.watch(a, dt, { k: 5 }); },
    show(i) { want = i; }, hitAt(x, y) { const r = S.rayAt(x, y).intersectObjects(O.filter(o => o !== show || !S.held).map(o => o.pick), false)[0]; return r ? r.object.userData.i : -1; },
    over(x, y) { S.el.classList.toggle('grab', this.hitAt(x, y) >= 0); }, press() { return false; }, tap(x, y) { const i = this.hitAt(x, y); if (i >= 0) onPick(i); },
    debug: { state: () => ({ want, cur, held: O.find(o => o.mesh === S.held?.mesh)?.i }) },
  };
}

export function applyScene(S, target) { // a white robot holding out a flower
  const { bot, hand } = S; let f; const a = V(), d = V();
  return {
    build(g) { f = make.marigold(); f.mesh.scale.setScalar(1.35); g.add(f.mesh); },
    enter() { bot.root.position.set(.9, 0, -.6); bot.dress('#F6F5F1', '#141414'); bot.stiff = 1.1; hand.p.set(-.6, 2.1, 1.6); hand.d.set(-.3, -.1, 1).normalize(); hand.j.set(1, 0, 0); bot.gapGoal = .3; bot.solve(hand.p, hand.d, hand.j); bot.snap(); this.after(); },
    leave() { bot.dress('#C9431C', '#F3F3F0'); },
    layout() { S.fit({ width: 4.7, height: 4.0, foot: 40, z: 0, eye: 2.4 }); },
    idle(dt) {
      const p = S.pointer, t = target(); // offer the flower to the cursor, or towards the apply button
      if (p.inside && S.time - p.last < 5) S.onPlane(p.x, p.y, 1.8, a); else if (t) S.onPlane(t[0], t[1], 1.8, a); else a.set((S.reduced ? 0 : 1) * Math.sin(S.time * .5), 1.5, 3);
      bot.look('#FFB414'); S.watch(a, dt, { near: 1.5, high: 2.1, k: 4 }); bot.gapGoal = .3;
    },
    after() { const tp = S.tip(); d.set(0, 1, 0).applyQuaternion(bot.head.getWorldQuaternion(new T.Quaternion())); f.mesh.quaternion.setFromUnitVectors(V(0, 1, 0), d); f.mesh.position.copy(tp).addScaledVector(d, -f.top * 1.35 + .12); },
    debug: { state: () => ({}) },
  };
}
