// Sky stage: 50 people in ten squads of five, five mentors, and one place that could be yours.
import { T, V, DOWN, clamp, ease } from './live.js';
import { Kit, plain } from './robot.js';

const COL = [-2.9, -1.45, 0, 1.45, 2.9], ROW = [-.15, 1.42], SPOT = [[0, .36], [-.3, .06], [.3, .06], [-.17, -.28], [.17, -.28]], YOU = 1, FWD = V(0, 0, 1);
const body = () => new T.LatheGeometry([[0, 0], [.145, 0], [.155, .02], [.125, .2], [.08, .34], [0, .38]].map(p => new T.Vector2(...p)), 22), head = () => new T.SphereGeometry(.112, 20, 14);
export function squadsScene(S, onSquad) {
  const { bot, hand } = S, at = (s, k) => V(COL[s % 5] + SPOT[k][0], 0, ROW[s < 5 ? 0 : 1] + SPOT[k][1]), hops = [], o3 = new T.Object3D(), a = V(); let bodies, heads, you, mine = -1, gap = 6, want = -1, idle = 0, who = [];
  const put = (i, p, s = 1) => { o3.position.copy(p); o3.scale.setScalar(s); o3.rotation.set(0, 0, 0); o3.updateMatrix(); bodies.setMatrixAt(i, o3.matrix); o3.position.y += .44 * s; o3.updateMatrix(); heads.setMatrixAt(i, o3.matrix); bodies.instanceMatrix.needsUpdate = heads.instanceMatrix.needsUpdate = true; };
  function* move(s) {
    bot.look('#FFB414'); const HEAD = .44, hold = { sizeTo: 1 };
    if (S.held?.mesh !== you) { const p = V(you.position.x, HEAD, you.position.z), over = p.clone(); over.y = 1.25; bot.gapGoal = .22; yield* S.glide(over, S.lean(over), FWD, { v: 6, lift: .2 }); yield* S.glide(p, S.lean(p), FWD, { v: 4, min: .2 }); yield* S.settle(.05, .4); bot.gapGoal = .118; yield* S.wait(.1); S.hold(you, HEAD, hold); S.fx?.('grip'); const u = V(p.x, 1.8, p.z); yield* S.glide(u, S.lean(u), null, { v: 5.5 }); gap = mine; mine = -1; }
    if (s !== gap) { hops.push({ i: who[s], from: at(s, YOU), to: at(gap, YOU), t: 0 }); who[gap] = who[s]; who[s] = -1; } gap = -1;
    const to = at(s, YOU), hi = V(to.x, 1.7, to.z), dn = V(to.x, HEAD, to.z); yield* S.glide(hi, S.lean(hi), FWD, { v: 5.5, lift: .15 }); while (hops.length) yield; yield* S.glide(dn, S.lean(dn), FWD, { v: 3.4, min: .28 }); yield* S.settle(.04, .4);
    S.letGo(); you.position.copy(to); you.quaternion.identity(); bot.gapGoal = .22; mine = s; S.fx?.('place'); onSquad(s); yield* S.wait(.1); yield* S.glide(hi, S.lean(hi), null, { v: 6 }); bot.look('#ffffff');
  }
  return {
    build(g) {
      const n = 55, mb = new T.MeshStandardMaterial({ roughness: .5 }), c = new T.Color(), skin = ['#E8C39A', '#D5A474', '#C08655', '#A06A42', '#8A5836'];
      bodies = new T.InstancedMesh(body(), mb, n); heads = new T.InstancedMesh(head(), mb, n); for (const m of [bodies, heads]) { m.castShadow = m.receiveShadow = true; m.frustumCulled = false; g.add(m); }
      const disc = new Kit(), w = plain('#ffffff'); COL.forEach(x => ROW.forEach(z => disc.add(w, new T.CylinderGeometry(.62, .62, .012, 48), x, .006, z))); disc.to(g);
      let i = 0; const add = (p, col, s) => { put(i, p, s); bodies.setColorAt(i, c.set(col)); heads.setColorAt(i, c.set(skin[(i * 7) % 5])); return i++; };
      for (let s = 0; s < 10; s++) for (let k = 0; k < 5; k++) { if (s === gap && k === YOU) { who[s] = -1; continue; } const id = add(at(s, k), k ? '#FFB414' : '#C9431C', 1); if (k === YOU) who[s] = id; }
      for (const x of COL) add(V(x, 0, .63), '#111111', 1.38); bodies.count = heads.count = i;
      you = new Kit().add(plain('#4E9BD1'), body()).add(plain('#D5A474'), head(), 0, .44).to(new T.Group()); g.add(you); you.position.copy(at(gap, YOU));
    },
    enter() { bot.root.position.set(0, 0, -1.6); bot.dress('#C9431C', '#F3F3F0'); bot.stiff = 1.45; idle = 0; if (mine < 0) { hand.p.set(-.9, 2.1, 1.0); hand.d.copy(DOWN); hand.j.copy(FWD); bot.gapGoal = .118; bot.solve(hand.p, hand.d, hand.j); bot.snap(); S.hold(you, .44, { mix: 1 }); } else { hand.p.set(.5, 2.4, .8); hand.d.set(0, -.3, 1).normalize(); hand.j.set(1, 0, 0); bot.gapGoal = .24; bot.solve(hand.p, hand.d, hand.j); bot.snap(); } },
    leave() { S.script = null; if (S.held) S.letGo(); if (mine < 0) { if (gap < 0) gap = who.indexOf(-1); you.quaternion.identity(); you.scale.setScalar(1); } hops.splice(0).forEach(h => put(h.i, h.to)); want = -1; },
    layout() { S.fit({ width: 7.4, height: 4.35, foot: 26, z: 2.0, eye: 7.2, aim: .9 }); },
    before(dt) { for (let i = hops.length; i--;) { const h = hops[i]; h.t = Math.min(1, h.t + dt / .7); const s = ease(h.t); a.lerpVectors(h.from, h.to, s); a.y = Math.sin(Math.PI * s) * .7; put(h.i, a); if (h.t >= 1) hops.splice(i, 1); } if (want >= 0 && !S.script) { const w = want; want = -1; if (w !== mine) S.run(move(w)); } },
    idle(dt) {
      const p = S.pointer; if (p.inside && S.time - p.last < 6) S.onPlane(p.x, p.y, 1.6, a); else a.set((S.reduced ? 0 : 1) * Math.sin(S.time * .6) * 2, .5, 2);
      if (S.held) { idle += dt; const s = 1 - Math.exp(-dt * 4); hand.p.lerp(V(clamp(a.x, -2.4, 2.4), 1.95 + (S.reduced ? 0 : Math.sin(S.time * 1.7) * .06), .9), s); hand.d.lerp(DOWN, s).normalize(); hand.j.copy(FWD); bot.look('#FFB414'); if (idle > 4.5 && !(p.inside && S.time - p.last < 2)) want = gap; return; }
      bot.gapGoal = .24; bot.look('#ffffff'); S.watch(a, dt, { k: 5 });
    },
    near(x, y) { const r = S.rayAt(x, y).ray, t = -r.origin.y / r.direction.y, q = r.at(t, a); let best = -1, d = .95; for (let s = 0; s < 10; s++) { const e = Math.hypot(q.x - COL[s % 5], q.z - ROW[s < 5 ? 0 : 1]); if (e < d) { d = e; best = s; } } return best; },
    over(x, y) { const s = this.near(x, y); S.el.classList.toggle('grab', s >= 0); return s < 0 ? '' : s === mine ? 'You are here' : `Join squad ${s + 1}`; },
    press() { return false; }, tap(x, y) { const s = this.near(x, y); if (s >= 0) want = s; }, join(s) { want = s; },
    tag() { return S.toScreen(V(you.position.x, you.position.y + .74, you.position.z)); },
    debug: { state: () => ({ mine, gap, held: !!S.held, hops: hops.length }) },
  };
}
