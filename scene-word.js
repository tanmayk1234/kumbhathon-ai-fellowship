// Hero: the word AGENTS is six loose letters. The arm's only goal is to keep them in order.
import * as C from './vendor/cannon-es.min.js';
import { T, V, DOWN, clamp, glyphShape } from './live.js';
import { plate } from './robot.js';

const WORD = 'AGENTS', H = 1.06, DEPTH = .3, GAP = .09, FWD = V(0, 0, 1);

export function wordScene(S, say) {
  const { bot, hand } = S, world = new C.World({ gravity: new C.Vec3(0, -15, 0) }); world.allowSleep = true; world.solver.iterations = 14;
  const mat = new C.Material(), ballMat = new C.Material(); world.addContactMaterial(new C.ContactMaterial(mat, mat, { friction: .45, restitution: .12 })); world.addContactMaterial(new C.ContactMaterial(mat, ballMat, { friction: .3, restitution: .45 }));
  const wall = (x, y, z, rx, ry) => { const b = new C.Body({ mass: 0, material: mat, shape: new C.Plane() }); b.position.set(x, y, z); b.quaternion.setFromEuler(rx, ry, 0); world.addBody(b); return b; };
  wall(0, 0, 0, -Math.PI / 2, 0); wall(0, 0, -.62, 0, 0); const front = wall(0, 0, 1.5, 0, Math.PI), left = wall(-3.4, 0, 0, 0, Math.PI / 2), right = wall(3.4, 0, 0, 0, -Math.PI / 2);
  const ink = new T.MeshPhysicalMaterial({ color: '#0c0c0c', roughness: .42, clearcoat: .5, clearcoatRoughness: .3 });
  const L = []; let ball = null, grabbed = null, held = null, touched = false, idleFor = 0, bowls = 0, shown = '', calm = 0;
  const q0 = new C.Quaternion(), up = new C.Vec3(), tmp = new C.Vec3(), a = V(), b = V(), tq = new T.Quaternion(), eul = new T.Euler(), Y = V(0, 1, 0);
  const tell = (s, d) => { const k = s + d; if (k !== shown) { shown = k; say(s, d); } };

  const free = l => l !== grabbed && l !== held, speed = l => l.body.velocity.length() + l.body.angularVelocity.length();
  const home = l => { l.body.quaternion.vmult(new C.Vec3(0, 1, 0), up); if (up.y < .985) return false; l.body.quaternion.vmult(new C.Vec3(0, 0, 1), tmp); return tmp.z > .985 && Math.hypot(l.body.position.x - l.x, l.body.position.z) < .055 && l.body.position.y < l.h / 2 + .06; };
  const covers = (o, x, w, z, d = DEPTH) => { o.body.updateAABB(); const { lowerBound: lo, upperBound: hi } = o.body.aabb, m = .02; return lo.x < x + w / 2 - m && hi.x > x - w / 2 + m && lo.z < z + d / 2 + m && hi.z > z - d / 2 - m; };
  const under = l => L.some(o => { if (o === l || !free(o)) return false; l.body.updateAABB(); const b = l.body.aabb, c = l.body.position; o.body.updateAABB(); return o.body.aabb.lowerBound.y > c.y && covers(o, (b.lowerBound.x + b.upperBound.x) / 2, b.upperBound.x - b.lowerBound.x, (b.lowerBound.z + b.upperBound.z) / 2, b.upperBound.z - b.lowerBound.z); });

  const scatter = () => { // start two letters short of the word, so there is a job to do at once
    L.forEach(l => { l.body.type = C.Body.DYNAMIC; l.body.position.set(l.x, l.h / 2, 0); l.body.quaternion.copy(q0); l.body.velocity.setZero(); l.body.angularVelocity.setZero(); l.body.sleep(); });
    const put = (l, x, z, rx, ry) => { l.body.position.set(x, DEPTH / 2 + .01, z); l.body.quaternion.setFromEuler(rx, ry, 0, 'YXZ'); l.body.wakeUp(); };
    put(L[2], -1.35, .86, -Math.PI / 2, .35); put(L[4], 1.95, .88, -Math.PI / 2, -.3);
  };

  function* fetch(l, tx = l.x, tz = 0) {
    const name = l.ch, base = bot.root.position;
    // grip the top edge; lying letters swing upright as they leave the floor
    const top = () => { l.mesh.localToWorld(a.set(0, l.h / 2 - .08, 0)); a.y = Math.max(a.y, .2); return a; };
    const facing = () => { l.mesh.getWorldQuaternion(tq); b.set(0, 0, 1).applyQuaternion(tq); if (Math.abs(b.y) > .7) b.set(0, 1, 0).applyQuaternion(tq).multiplyScalar(-Math.sign(b.y) || 1); b.y = 0; return Math.atan2(b.x, b.z); };
    let yaw = facing(); const jaw = () => V(Math.sin(yaw), 0, Math.cos(yaw));
    tell(`${name} is out of place`, `Reaches for the ${name}`); bot.look('#FFB414'); bot.gapGoal = .33;
    const over = top().clone(); over.y += .75; yield* S.glide(over, S.lean(over), jaw(), { v: 6, lift: .35 });
    if (!free(l) || speed(l) > .6) return; const at = top().clone(), dir = S.lean(at);
    yield* S.glide(at, dir, jaw(), { v: 4, min: .22 }); yield* S.settle(.09, .5); if (!free(l) || top().distanceTo(at) > .35) return;
    // take hold
    held = l; l.body.type = C.Body.KINEMATIC; l.body.collisionResponse = false; l.body.velocity.setZero(); l.body.angularVelocity.setZero();
    l.from = { p: l.mesh.position.clone(), q: l.mesh.quaternion.clone() }; l.mix = 0; l.yaw = yaw; l.sway = l.swayV = 0; bot.gapGoal = DEPTH / 2 + .012;
    tell(`${name} is in the hand`, tz ? 'Moves it aside, it is in the way' : 'Carries it to its place'); yield* S.wait(.1);
    const dest = V(tx, l.h - .08, tz), lifted = V(at.x, 2.1, at.z * .8 + .1), above = V(tx, 2.0, tz + .06);
    const spin = (g) => (function* () { let r = g.next(.016); while (!r.done) { const dt = yield; l.yaw *= Math.exp(-dt * 4.2); hand.j.set(Math.sin(l.yaw), 0, Math.cos(l.yaw)); r = g.next(dt); } })();
    yield* spin(S.glide(lifted, S.lean(lifted), null, { v: 5 })); yield* spin(S.glide(above, S.lean(above), null, { v: 5.4, lift: .1 }));
    for (let t = 0; t < .5 && (Math.abs(l.yaw) > .02 || S.tip().distanceTo(hand.p) > .08);) { const dt = yield; t += dt; l.yaw *= Math.exp(-dt * 9); hand.j.set(Math.sin(l.yaw), 0, Math.cos(l.yaw)); }
    l.yaw = 0; hand.j.set(0, 0, 1);
    yield* S.glide(dest, S.lean(dest), FWD, { v: 3.6, min: .28 }); yield* S.settle(.03, .5);
    if (held !== l) return; bot.gapGoal = .33; held = null; l.body.type = C.Body.DYNAMIC; l.body.collisionResponse = true; l.body.position.set(tx, l.h / 2 + .002, tz); l.body.quaternion.copy(q0); l.body.velocity.setZero(); l.body.angularVelocity.setZero(); l.body.wakeUp();
    if (!tz) tell(`${name} is back in place`, 'Checks the word again'); yield* S.wait(.1); const upw = V(tx + (base.x - tx) * .12, 2.2, tz + .15); yield* S.glide(upw, S.lean(upw), null, { v: 6 });
  }
  function* clear(l) { // it lies where another letter has to go: stand it at the front for now
    const spots = []; for (let x = -2.9; x <= 2.9; x += .2) if (!L.some(o => o !== l && covers(o, x, l.w + .1, .98))) spots.push(x);
    const px = l.body.position.x; yield* fetch(l, spots.sort((p, q) => Math.abs(p - px) - Math.abs(q - px))[0] ?? 0, .98);
  }
  const decide = () => { // look at every letter and choose the next useful move
    const out = L.filter(l => !home(l)); if (!out.length) return null;
    let can = out.filter(l => free(l) && speed(l) < .35 && !under(l)); if (!can.length) { if (S.time - calm < 2.5) return { wait: out[0] }; can = out.filter(free); if (!can.length) return { wait: out[0] }; } calm = S.time;
    const d = l => Math.abs(l.body.position.x - hand.p.x), open = can.filter(l => !out.some(o => o !== l && covers(o, l.x, l.w, 0))).sort((p, q) => d(p) - d(q));
    if (open[0]) return { go: fetch(open[0]) };
    const block = can.filter(l => out.some(o => o !== l && covers(l, o.x, o.w, 0))).sort((p, q) => d(p) - d(q))[0]; return { go: block ? clear(block) : fetch(can[0]) };
  };

  const grab = l => { if (held === l) { held = null; bot.gapGoal = .33; S.script = null; tell(`You took the ${l.ch}`, 'Waits for you to let go'); } grabbed = l; l.body.type = C.Body.DYNAMIC; l.body.collisionResponse = true; l.body.wakeUp(); l.body.allowSleep = false; touched = true; S.el.classList.add('grabbing'); };
  const drop = () => { if (!grabbed) return; const v = grabbed.body.velocity, m = v.length(); if (m > 9) v.scale(9 / m, v); grabbed.body.allowSleep = true; grabbed = null; S.el.classList.remove('grabbing'); };
  const hit = (x, y) => { const r = S.rayAt(x, y).intersectObjects(L.map(l => l.pick), false)[0]; return r && r.object.userData.l; };
  const bowl = (x, y, auto) => { // a cricket ball, aimed at the point you tapped
    const to = S.onPlane(x, y, 0, V()) || V(0, .6, 0); to.y = clamp(to.y, .25, 2.4); to.x = clamp(to.x, -3.2, 3.2);
    const from = V(to.x * .55 + (auto ? 1.6 : 0), 1.5, 5.6), t = .42; ball.body.position.set(from.x, from.y, from.z); ball.body.velocity.set((to.x - from.x) / t, (to.y - from.y) / t + 7.5 * t, (to.z - from.z) / t); ball.body.angularVelocity.set(-14, 3, 0); ball.body.wakeUp(); ball.life = 0; ball.on = true; ball.mesh.visible = true; front.collisionResponse = false;
  };

  return {
    build(g) {
      const parts = [...WORD].map(ch => ({ ch, ...glyphShape(ch, H) })), total = parts.reduce((s, p) => s + p.w, 0) + GAP * (WORD.length - 1); let x = -total / 2; S.wordWidth = total;
      for (const p of parts) {
        const mesh = new T.Mesh(plate(p.shape, DEPTH, .028, 10), ink); mesh.castShadow = mesh.receiveShadow = true;
        const pick = new T.Mesh(new T.BoxGeometry(p.w * 1.02, p.h * 1.05, DEPTH * 1.4)); pick.visible = false; pick.layers.enable(0); mesh.add(pick); g.add(mesh);
        const body = new C.Body({ mass: 1, material: mat, shape: new C.Box(new C.Vec3(p.w / 2 - .01, p.h / 2, DEPTH / 2)), linearDamping: .08, angularDamping: .18, sleepSpeedLimit: .18, sleepTimeLimit: .35 }); world.addBody(body);
        const l = { ch: p.ch, w: p.w, h: p.h, x: x + p.w / 2, mesh, pick, body }; pick.userData.l = l; L.push(l); x += p.w + GAP;
      }
      const bm = new T.MeshPhysicalMaterial({ color: '#A3160F', roughness: .35, clearcoat: .6 }), seam = new T.MeshStandardMaterial({ color: '#f1e6d2', roughness: .8 }), m = new T.Mesh(new T.SphereGeometry(.19, 40, 28), bm);
      for (const y of [-.018, .018]) { const s = new T.Mesh(new T.TorusGeometry(.189, .006, 6, 60), seam); s.position.z = y; m.add(s); } m.castShadow = true; m.visible = false; g.add(m);
      ball = { mesh: m, on: false, life: 0, body: new C.Body({ mass: 1.5, material: ballMat, shape: new C.Sphere(.19), linearDamping: .12, angularDamping: .2 }) }; ball.body.position.set(0, -9, 0); ball.body.type = C.Body.DYNAMIC; world.addBody(ball.body); ball.body.sleep();
      scatter();
    },
    enter() { bot.root.position.set(.55, 0, -1.55); bot.dress('#C9431C', '#F3F3F0'); bot.stiff = 1.45; hand.p.set(-.6, 2.5, .7); hand.d.set(-.3, -.3, 1).normalize(); hand.j.set(1, 0, 0); bot.solve(hand.p, hand.d, hand.j); bot.snap(); drop(); this.layout(); if (S.reduced) { L.forEach(l => { l.body.position.set(l.x, l.h / 2, 0); l.body.quaternion.copy(q0); }); this.after(0); } },
    leave() { drop(); if (held) { held.body.type = C.Body.DYNAMIC; held.body.collisionResponse = true; held = null; } S.script = null; ball.on = false; ball.mesh.visible = false; ball.body.position.set(0, -9, 0); ball.body.sleep(); },
    layout() { const wide = S.w / S.h > 1.05; S.fit({ width: S.wordWidth + (wide ? 1.0 : .4), height: 3.62, foot: 26, z: DEPTH / 2, eye: 2.5 }); const half = Math.min(3.55, S.w / S.perU / 2); left.position.x = -half; right.position.x = half; },
    before(dt) {
      idleFor += dt; const p = S.pointer;
      if (grabbed) { const t = S.onPlane(p.x, p.y, .42, a); if (t) { const bd = grabbed.body, lim = S.w / S.perU / 2 - grabbed.w / 2 + .1; t.x = clamp(t.x, -lim, lim); t.y = clamp(t.y, grabbed.h * .5, 3.2); bd.velocity.set(clamp((t.x - bd.position.x) * 14, -16, 16), clamp((t.y - bd.position.y) * 14, -16, 16), clamp((t.z - bd.position.z) * 14, -16, 16)); bd.quaternion.vmult(new C.Vec3(0, 1, 0), up); bd.quaternion.vmult(new C.Vec3(0, 0, 1), tmp); bd.angularVelocity.set(up.z * -9 + tmp.y * 4, -tmp.x * 0 - Math.atan2(tmp.x, tmp.z) * 9, up.x * 9 - bd.velocity.x * .0); } }
      world.step(1 / 60, dt, 4);
      if (ball.on) { ball.life += dt; if (ball.body.position.z < .9) front.collisionResponse = false; if (ball.life > 3.2 || ball.body.position.z > 7) { ball.on = false; ball.mesh.visible = false; ball.body.position.set(0, -9, 0); ball.body.velocity.setZero(); ball.body.sleep(); front.collisionResponse = true; } }
    },
    idle(dt) {
      if (!S.reduced && !touched && idleFor > 13 && bowls < 2 && S.pointer.last < S.time - 4) { idleFor = 0; bowls++; bowl(S.w * (.3 + bowls * .2), S.h * .72, true); }
      if (grabbed) { bot.look('#FFB414'); tell(`You are holding the ${grabbed.ch}`, 'Waits for you to let go'); S.watch(grabbed.mesh.position, dt, { near: 1.5, high: 2.2, k: 7 }); bot.gapGoal = .24 + Math.sin(S.time * 9) * .06; return; }
      const todo = decide();
      if (todo?.wait) { bot.look('#FFB414'); tell('Letters are still moving', 'Waits until they settle'); S.watch(todo.wait.mesh.position, dt, { k: 6 }); return; }
      if (todo) { S.run(todo.go); return; }
      bot.look('#ffffff'); bot.gapGoal = .27; const p = S.pointer; tell('All six letters in place', 'Nothing to fix. Take a letter.');
      if (p.inside && S.time - p.last < 6) S.onPlane(p.x, p.y, 1.6, a); else a.set((S.reduced ? 0 : 1) * Math.sin(S.time * .35) * 2.4, .9 + Math.sin(S.time * .5) * .5, 3.5); S.watch(a, dt, { k: 5 });
    },
    after(dt) {
      if (held) { // the letter hangs from its top edge and swings a little
        const l = held, tp = S.tip(); l.mix = Math.min(1, l.mix + dt * 5); const vx = dt ? (tp.x - (l.px ?? tp.x)) / dt : 0; l.px = tp.x; l.swayV += (-l.sway * 90 - l.swayV * 9 - clamp(vx, -6, 6) * 5) * dt; l.sway += l.swayV * dt;
        eul.set(0, l.yaw, clamp(l.sway, -.35, .35), 'YXZ'); tq.setFromEuler(eul); b.set(0, -(l.h / 2 - .08), 0).applyQuaternion(tq).add(tp); const m = l.mix * l.mix * (3 - 2 * l.mix);
        l.mesh.position.lerpVectors(l.from.p, b, m); l.mesh.quaternion.slerpQuaternions(l.from.q, tq, m); l.body.position.copy(l.mesh.position); l.body.quaternion.copy(l.mesh.quaternion);
      } else L.forEach(l => l.px = undefined);
      for (const l of L) if (l !== held) { l.mesh.position.copy(l.body.position); l.mesh.quaternion.copy(l.body.quaternion); }
      if (ball.on) { ball.mesh.position.copy(ball.body.position); ball.mesh.quaternion.copy(ball.body.quaternion); }
    },
    over(x, y) { S.el.classList.toggle('grab', !grabbed && !!hit(x, y)); },
    press(x, y) { const l = hit(x, y); if (l) { grab(l); return true; } return false; },
    release() { drop(); },
    tap(x, y) { touched = true; idleFor = 0; bowl(x, y); },
    debug: { L, home, decide, bowl, ballOn: () => ball.on, state: () => ({ held: held?.ch, grabbed: grabbed?.ch, home: L.filter(home).map(l => l.ch).join(''), shown }) },
  };
}
