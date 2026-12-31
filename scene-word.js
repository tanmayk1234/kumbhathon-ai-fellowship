// Hero: a word made of loose letters. The arm's only goal is to keep it in order. The word can be the visitor's name.
import * as C from './vendor/cannon-es.min.js';
import { T, V, DOWN, clamp, glyphShape } from './live.js';
import { plate, plain, box, Kit, canvasTexture } from './robot.js';

const SPAN = 7.05, GAP = .085, FWD = V(0, 0, 1), HI = '#FFB414';
export const isMarathi = t => /[\u0900-\u097F]/.test(t);
export const cleanName = t => { // first name only, in one script
  const w = (t.trim().split(/\s+/)[0] || ''); if (isMarathi(w)) return [...new Intl.Segmenter('mr', { granularity: 'grapheme' }).segment(w.replace(/[^\u0900-\u0963\u200c\u200d]/g, ''))].slice(0, 7).map(s => s.segment).join('');
  return w.normalize('NFD').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 12);
};

export function wordScene(S, say) {
  const { bot, hand } = S, world = new C.World({ gravity: new C.Vec3(0, -15, 0) }); world.allowSleep = true; world.solver.iterations = 14;
  const mat = new C.Material(), ballMat = new C.Material(); world.addContactMaterial(new C.ContactMaterial(mat, mat, { friction: .45, restitution: .12 })); world.addContactMaterial(new C.ContactMaterial(mat, ballMat, { friction: .3, restitution: .45 }));
  const wall = (x, y, z, rx, ry) => { const b = new C.Body({ mass: 0, material: mat, shape: new C.Plane() }); b.position.set(x, y, z); b.quaternion.setFromEuler(rx, ry, 0); world.addBody(b); return b; };
  wall(0, 0, 0, -Math.PI / 2, 0); wall(0, 0, -.62, 0, 0); const front = wall(0, 0, 1.5, 0, Math.PI), left = wall(-3.4, 0, 0, 0, Math.PI / 2), right = wall(3.4, 0, 0, 0, -Math.PI / 2);
  const ink = new T.MeshStandardMaterial({ color: '#0b0b0b', roughness: .3 }), L = [], gone = [];
  let g, ball = null, grabbed = null, held = null, touched = false, idleFor = 0, bowls = 0, shown = '', calm = 0, word = 'AGENTS', sweep = 0;
  const q0 = new C.Quaternion(), up = new C.Vec3(), tmp = new C.Vec3(), a = V(), b = V(), tq = new T.Quaternion(), eul = new T.Euler(), fx = (n, v) => S.fx?.(n, v);
  const tell = (s, d, step) => { const k = s + d; if (k !== shown) { shown = k; say(s, d, step); } };

  const free = l => l !== grabbed && l !== held && l.fall === undefined, speed = l => l.body.velocity.length() + l.body.angularVelocity.length();
  const home = l => { l.body.quaternion.vmult(new C.Vec3(0, 1, 0), up); if (up.y < .985) return false; l.body.quaternion.vmult(new C.Vec3(0, 0, 1), tmp); return tmp.z > .985 && Math.hypot(l.body.position.x - l.x, l.body.position.z) < .055 && l.body.position.y < l.h / 2 + .06; };
  const covers = (o, x, w, z, d = o.d) => { o.body.updateAABB(); const { lowerBound: lo, upperBound: hi } = o.body.aabb, m = .02; return lo.x < x + w / 2 - m && hi.x > x - w / 2 + m && lo.z < z + d / 2 + m && hi.z > z - d / 2 - m; };
  const under = l => L.some(o => { if (o === l || !free(o)) return false; l.body.updateAABB(); const b = l.body.aabb, c = l.body.position; o.body.updateAABB(); return o.body.aabb.lowerBound.y > c.y && covers(o, (b.lowerBound.x + b.upperBound.x) / 2, b.upperBound.x - b.lowerBound.x, (b.lowerBound.z + b.upperBound.z) / 2, b.upperBound.z - b.lowerBound.z); });
  const still = l => { l.body.velocity.setZero(); l.body.angularVelocity.setZero(); };

  // ---- making words ---------------------------------------------------------
  const pieces = (w, H) => isMarathi(w)
    ? [...new Intl.Segmenter('mr', { granularity: 'grapheme' }).segment(w)].map(s => { // Marathi: one printed block per akshara
      const c = document.createElement('canvas').getContext('2d'); c.font = '700 100px "Anek Devanagari",sans-serif'; const m = c.measureText(s.segment).width / 100, wd = Math.max(.72, m * .74 + .3); return { ch: s.segment, tile: 1, w: wd * H, h: H, face: m }; })
    : [...w].map(ch => ({ ch, ...glyphShape(ch, H) }));
  const makeWord = w => {
    word = w; const t1 = pieces(w, 1), total = t1.reduce((s, p) => s + p.w, 0) + GAP * (t1.length - 1), H = clamp(SPAN / total, .42, 1.16), gap = GAP * H, d = .3 * Math.pow(H / 1.06, .7), P = pieces(w, H); let x = -(P.reduce((s, p) => s + p.w, 0) + gap * (P.length - 1)) / 2; S.wordWidth = SPAN;
    for (const p of P) {
      let mesh; if (p.tile) {
        mesh = new T.Mesh(box(p.w, p.h, d, .05 * H), ink); const tx = canvasTexture(256, Math.round(256 * p.h / p.w), (c, cw, ch) => { c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'alphabetic'; const f = ch * .64; c.font = `700 ${f}px "Anek Devanagari",sans-serif`; c.fillText(p.ch, cw / 2, ch * .69, cw * .92); });
        const m = new T.Mesh(new T.PlaneGeometry(p.w * .97, p.h * .97), new T.MeshStandardMaterial({ map: tx, transparent: true, roughness: .5 })); m.position.z = d / 2 + .002; mesh.add(m);
      } else mesh = new T.Mesh(plate(p.shape, d, .026 * Math.min(1, H), 9), ink);
      mesh.castShadow = mesh.receiveShadow = true; const pick = new T.Mesh(new T.BoxGeometry(p.w * 1.02, p.h * 1.05, d * 1.4)); pick.visible = false; mesh.add(pick); g.add(mesh);
      const body = new C.Body({ mass: 1, material: mat, shape: new C.Box(new C.Vec3(p.w / 2 - .012, p.h / 2, d / 2)), linearDamping: .08, angularDamping: .18, sleepSpeedLimit: .18, sleepTimeLimit: .35 });
      const l = { ch: p.ch, w: p.w, h: p.h, d, x: x + p.w / 2, mesh, pick, body, quiet: 0 }; body.addEventListener('collide', e => { const v = Math.abs(e.contact.getImpactVelocityAlongNormal()); if (v > 1.4 && S.time - l.quiet > .08) { l.quiet = S.time; fx('knock', Math.min(1, v / 9)); } }); world.addBody(body); pick.userData.l = l; L.push(l); x += p.w + gap;
    }
  };
  const lie = (l, x, z, ry) => { l.body.position.set(x, l.d / 2 + .01, z); l.body.quaternion.setFromEuler(-Math.PI / 2, ry, 0, 'YXZ'); still(l); l.body.wakeUp(); };
  const setHome = l => { l.body.type = C.Body.DYNAMIC; l.body.collisionResponse = true; l.body.position.set(l.x, l.h / 2, 0); l.body.quaternion.copy(q0); still(l); l.body.sleep(); };
  const odd = () => { const n = L.length, i = Math.min(n - 1, 2), j = n > 3 ? n - 2 : -1; return [i, j].filter(k => k >= 0); }; // letters that start out of place

  const spell = w => { // old letters fly off, the new ones drop in, two of them in the wrong place
    drop(); if (held) { held = null; } S.script = null; bot.gapGoal = .33; endBall();
    for (const l of L.splice(0)) { world.removeBody(l.body); gone.push({ m: l.mesh, t: 0, vx: (Math.random() - .5) * 5, r: (Math.random() - .5) * 9 }); }
    makeWord(w); const o = odd(); L.forEach((l, i) => { setHome(l); if (S.reduced) return; const k = o.indexOf(i); l.body.wakeUp(); if (k < 0) { l.fall = -2; l.body.type = C.Body.KINEMATIC; l.body.collisionResponse = false; l.body.position.y = l.h / 2 + 2.6 + i * .32; } else { lie(l, clamp(l.x + (k ? .3 : -.35), -2.9, 2.9), .95, k ? -.3 : .35); l.body.position.y = 3 + i * .3; } });
    touched = true; idleFor = 0; shown = ''; fx('grip');
  };

  // ---- the arm's jobs ---------------------------------------------------------
  function* fetch(l, tx = l.x, tz = 0) {
    const name = l.ch, base = bot.root.position, grip = Math.min(.08, l.h * .1);
    const top = () => { l.mesh.localToWorld(a.set(0, l.h / 2 - grip, 0)); a.y = Math.max(a.y, .2); return a; };
    const facing = () => { l.mesh.getWorldQuaternion(tq); b.set(0, 0, 1).applyQuaternion(tq); if (Math.abs(b.y) > .7) b.set(0, 1, 0).applyQuaternion(tq).multiplyScalar(-Math.sign(b.y) || 1); b.y = 0; return Math.atan2(b.x, b.z); };
    const yaw = facing(), jaw = () => V(Math.sin(yaw), 0, Math.cos(yaw));
    tell(`${name} is out of place`, `Reaches for ${name}`, 1); bot.look(HI); bot.gapGoal = .33;
    const over = top().clone(); over.y += .75; yield* S.glide(over, S.lean(over), jaw(), { v: 6.6, lift: .35 });
    if (!free(l) || speed(l) > .6) return; const at = top().clone(), dir = S.lean(at);
    yield* S.glide(at, dir, jaw(), { v: 4.4, min: .2 }); yield* S.settle(.09, .5); if (!free(l) || top().distanceTo(at) > .35) return;
    held = l; l.body.type = C.Body.KINEMATIC; l.body.collisionResponse = false; still(l); fx('grip');
    l.from = { p: l.mesh.position.clone(), q: l.mesh.quaternion.clone() }; l.mix = 0; l.yaw = yaw; l.sway = l.swayV = 0; l.grip = grip; bot.gapGoal = l.d / 2 + .012;
    tell(`${name} is in the hand`, tz ? 'Moves it aside, it is in the way' : 'Carries it to its place', 1); yield* S.wait(.1);
    const dest = V(tx, l.h - grip, tz), lifted = V(at.x, l.h + 1.05, at.z * .8 + .1), above = V(tx, l.h + .95, tz + .06);
    const spin = g => (function* () { let r = g.next(.016); while (!r.done) { const dt = yield; l.yaw *= Math.exp(-dt * 4.6); hand.j.set(Math.sin(l.yaw), 0, Math.cos(l.yaw)); r = g.next(dt); } })();
    yield* spin(S.glide(lifted, S.lean(lifted), null, { v: 5.4 })); yield* spin(S.glide(above, S.lean(above), null, { v: 6, lift: .1 }));
    for (let t = 0; t < .5 && (Math.abs(l.yaw) > .02 || S.tip().distanceTo(hand.p) > .08);) { const dt = yield; t += dt; l.yaw *= Math.exp(-dt * 9); hand.j.set(Math.sin(l.yaw), 0, Math.cos(l.yaw)); }
    l.yaw = 0; hand.j.set(0, 0, 1); yield* S.glide(dest, S.lean(dest), FWD, { v: 3.8, min: .26 }); yield* S.settle(.03, .5);
    if (held !== l) return; bot.gapGoal = .33; held = null; l.body.type = C.Body.DYNAMIC; l.body.collisionResponse = true; l.body.position.set(tx, l.h / 2 + .002, tz); l.body.quaternion.copy(q0); still(l); l.body.wakeUp(); fx('place');
    if (!tz) tell(`${name} is back in place`, 'Checks the word again', 2); yield* S.wait(.1); const upw = V(tx + (base.x - tx) * .12, 2.2, tz + .15); yield* S.glide(upw, S.lean(upw), null, { v: 6.6 });
  }
  function* clear(l) { // it lies where another letter has to go: stand it at the front for now
    const spots = []; for (let x = -2.9; x <= 2.9; x += .2) if (!L.some(o => o !== l && covers(o, x, l.w + .1, .98))) spots.push(x);
    const px = l.body.position.x; yield* fetch(l, spots.sort((p, q) => Math.abs(p - px) - Math.abs(q - px))[0] ?? 0, .98);
  }
  const decide = () => { // look at every letter and choose the next useful move
    const out = L.filter(l => !home(l)); if (!out.length) return null;
    let can = out.filter(l => free(l) && speed(l) < .35 && !under(l)); if (!can.length) { if (S.time - calm < 2.5) return { wait: out[0] }; can = out.filter(free); if (!can.length) return { wait: out[0] }; } calm = S.time;
    const d = l => Math.abs(l.body.position.x - hand.p.x), open = can.filter(l => !out.some(o => o !== l && covers(o, l.x, l.w, 0))).sort((p, q) => d(p) - d(q)); if (open[0]) return { go: fetch(open[0]) };
    const block = can.filter(l => out.some(o => o !== l && covers(l, o.x, o.w, 0))).sort((p, q) => d(p) - d(q))[0]; return { go: block ? clear(block) : fetch(can[0]) };
  };
  const letGo = () => { if (!held) return; const l = held; held = null; l.body.type = C.Body.DYNAMIC; l.body.collisionResponse = true; l.body.wakeUp(); bot.gapGoal = .33; };

  // ---- the visitor's hands ---------------------------------------------------------
  const grab = l => { if (held === l) { letGo(); S.script = null; tell(`You took ${l.ch}`, 'Waits for you to let go', 0); } grabbed = l; l.body.type = C.Body.DYNAMIC; l.body.collisionResponse = true; l.body.wakeUp(); l.body.allowSleep = false; touched = true; S.el.classList.add('grabbing'); fx('grip'); };
  const drop = () => { if (!grabbed) return; const v = grabbed.body.velocity, m = v.length(); if (m > 9) v.scale(9 / m, v); grabbed.body.allowSleep = true; grabbed = null; S.el?.classList.remove('grabbing'); };
  const hit = (x, y) => { const r = S.rayAt(x, y).intersectObjects(L.map(l => l.pick), false)[0]; return r && r.object.userData.l; };
  const endBall = () => { ball.on = false; ball.mesh.visible = false; ball.body.position.set(0, -9, 0); ball.body.velocity.setZero(); ball.body.sleep(); front.collisionResponse = true; };
  const bowlAt = to => { // a cricket ball, aimed at a point on the word
    to.y = clamp(to.y, .25, 2.4); to.x = clamp(to.x, -3.2, 3.2); const from = V(to.x * .55, 1.5, 5.6), t = .42; ball.body.position.set(from.x, from.y, from.z); ball.body.velocity.set((to.x - from.x) / t, (to.y - from.y) / t + 7.5 * t, (to.z - from.z) / t); ball.body.angularVelocity.set(-14, 3, 0); ball.body.wakeUp(); ball.life = 0; ball.on = true; ball.hit = false; ball.mesh.visible = true; front.collisionResponse = false; };
  const bowl = (x, y) => bowlAt(S.onPlane(x, y, 0, V()) || V(0, .6, 0));

  const corner = V(), box8 = [-1, 1].flatMap(x => [-1, 1].flatMap(y => [-1, 1].map(z => [x, y, z])));
  return {
    build(group) {
      g = group; const seam = plain('#f1e6d2'), m = new Kit().add(plain('#A3160F'), new T.SphereGeometry(.19, 36, 24)).add(seam, new T.TorusGeometry(.189, .006, 6, 48), 0, 0, -.018).add(seam, new T.TorusGeometry(.189, .006, 6, 48), 0, 0, .018).to(new T.Group()); m.visible = false; g.add(m);
      ball = { mesh: m, on: false, life: 0, body: new C.Body({ mass: 1.5, material: ballMat, shape: new C.Sphere(.19), linearDamping: .12, angularDamping: .2 }) }; ball.body.position.set(0, -9, 0); world.addBody(ball.body); ball.body.sleep(); ball.body.addEventListener('collide', e => { if (!ball.hit && L.some(l => l.body === e.body)) { ball.hit = true; fx('bat'); } });
      makeWord(word); L.forEach(setHome); if (!S.reduced) { lie(L[2], -1.35, .86, .35); lie(L[4], 1.95, .88, -.3); }
    },
    enter() { bot.root.position.set(.55, 0, -1.55); bot.dress('#C9431C', '#F3F3F0'); bot.stiff = 1.45; hand.p.set(-.6, 2.5, .7); hand.d.set(-.3, -.3, 1).normalize(); hand.j.set(1, 0, 0); bot.solve(hand.p, hand.d, hand.j); bot.snap(); drop(); this.after(0); },
    leave() { drop(); letGo(); S.script = null; endBall(); },
    layout() { const wide = S.w / S.h > 1.05; S.fit({ width: SPAN + (wide ? 1.0 : .4), height: 3.62, foot: 26, z: .15, eye: 2.5 }); if (!S.region) { const half = Math.min(3.55, S.w / S.perU / 2); left.position.x = -half; right.position.x = half; } },
    before(dt) {
      idleFor += dt; const p = S.pointer; if (S.gaze > .02 && S.script) { S.script = null; letGo(); } if (S.gaze > .02) drop();
      if (grabbed) { const t = S.onPlane(p.x, p.y, .42, a); if (t) { const bd = grabbed.body, lim = S.w / S.perU / 2 - grabbed.w / 2 + .1; t.x = clamp(t.x, -lim, lim); t.y = clamp(t.y, grabbed.h * .5, 3.2); bd.velocity.set(clamp((t.x - bd.position.x) * 14, -16, 16), clamp((t.y - bd.position.y) * 14, -16, 16), clamp((t.z - bd.position.z) * 14, -16, 16)); bd.quaternion.vmult(new C.Vec3(0, 1, 0), up); bd.quaternion.vmult(new C.Vec3(0, 0, 1), tmp); bd.angularVelocity.set(up.z * -9 + tmp.y * 4, -Math.atan2(tmp.x, tmp.z) * 9, up.x * 9); } }
      for (const l of L) if (l.fall !== undefined) { // new letters drop straight into their places
        l.fall -= 16 * dt; const y = l.body.position.y + l.fall * dt; if (y > l.h / 2) l.body.position.y = y; else { fx('knock', Math.min(1, -l.fall / 9)); l.body.position.y = l.h / 2; l.fall *= -.24; if (l.fall < .5) { l.fall = undefined; setHome(l); } } }
      world.step(1 / 60, dt, 4);
      if (ball.on) { ball.life += dt; if (ball.life > 3.2 || ball.body.position.z > 7) endBall(); }
      for (let i = gone.length; i--;) { const o = gone[i]; o.t += dt * 2.1; o.m.position.x += o.vx * dt; o.m.position.y += (4 - o.t * 3) * dt; o.m.rotation.z += o.r * dt; o.m.scale.setScalar(Math.max(.001, 1 - o.t)); if (o.t >= 1) { g.remove(o.m); o.m.traverse(x => { x.geometry?.dispose(); if (x.material && x.material !== ink) { x.material.map?.dispose(); x.material.dispose(); } }); gone.splice(i, 1); } }
    },
    idle(dt) {
      const seen = S.cam === S.eye, p = S.pointer;
      if (S.gaze > .02) { bot.look('#ffffff'); bot.gapGoal = .36; a.copy(S.main.position); S.watch(a, dt, { near: 1.75, high: 1.95, k: 8 }); return; }
      if (seen && !S.reduced && idleFor > 4.2 && !grabbed && !decide()) { idleFor = 0; const l = L[Math.floor(Math.random() * L.length)]; bowlAt(V(l.x, l.h * .7, 0)); }
      if (!seen && !S.reduced && !touched && idleFor > 13 && bowls < 2 && p.last < S.time - 4) { idleFor = 0; bowls++; bowl(S.w * (.3 + bowls * .2), S.h * .72); }
      if (grabbed) { bot.look(HI); tell(`You are holding ${grabbed.ch}`, 'Waits for you to let go', 0); S.watch(grabbed.mesh.position, dt, { near: 1.5, high: 2.2, k: 7 }); bot.gapGoal = .24 + Math.sin(S.time * 9) * .06; return; }
      const todo = decide();
      if (todo?.wait) { bot.look(HI); tell('Letters are still moving', 'Waits until they settle', 0); if (!seen) { S.watch(todo.wait.mesh.position, dt, { k: 6 }); return; } } else if (todo) { idleFor = 0; S.run(todo.go); return; }
      if (!todo) { bot.look('#ffffff'); tell(`All ${L.length} letters in place`, word === 'AGENTS' ? 'Nothing to fix. Take a letter.' : 'Done. Try taking a letter.', 0); S.settled?.(word); } bot.gapGoal = .27;
      if (seen) { // hold the hand over the word and read along it
        sweep += dt * (S.reduced ? 0 : .6); const x = Math.sin(sweep) * 2.5, s = 1 - Math.exp(-dt * 4); hand.p.lerp(a.set(x, L[0].h + .62, .1), s); hand.d.lerp(DOWN, s).normalize(); hand.j.lerp(b.set(.2, 0, 1).normalize(), s).normalize(); return; }
      if (p.inside && S.time - p.last < 6) S.onPlane(p.x, p.y, 1.6, a); else a.set((S.reduced ? 0 : 1) * Math.sin(S.time * .35) * 2.4, .9 + Math.sin(S.time * .5) * .5, 3.5); S.watch(a, dt, { k: 5 });
    },
    after(dt) {
      if (held) { // the letter hangs from its top edge and swings a little
        const l = held, tp = S.tip(); l.mix = Math.min(1, l.mix + dt * 5); const vx = dt ? (tp.x - (l.px ?? tp.x)) / dt : 0; l.px = tp.x; l.swayV += (-l.sway * 90 - l.swayV * 9 - clamp(vx, -6, 6) * 5) * dt; l.sway += l.swayV * dt;
        eul.set(0, l.yaw, clamp(l.sway, -.35, .35), 'YXZ'); tq.setFromEuler(eul); b.set(0, -(l.h / 2 - l.grip), 0).applyQuaternion(tq).add(tp); const m = l.mix * l.mix * (3 - 2 * l.mix);
        l.mesh.position.lerpVectors(l.from.p, b, m); l.mesh.quaternion.slerpQuaternions(l.from.q, tq, m); l.body.position.copy(l.mesh.position); l.body.quaternion.copy(l.mesh.quaternion);
      } else L.forEach(l => l.px = undefined);
      for (const l of L) if (l !== held) { l.mesh.position.copy(l.body.position); l.mesh.quaternion.copy(l.body.quaternion); }
      if (ball.on) { ball.mesh.position.copy(ball.body.position); ball.mesh.quaternion.copy(ball.body.quaternion); }
    },
    marks() { // where each letter sits in the wrist camera's picture
      S.onMarks?.(L.map(l => { l.mesh.updateMatrixWorld(); let x0 = 9, y0 = 9, x1 = -9, y1 = -9, n = 0; for (const [x, y, z] of box8) { corner.set(x * l.w / 2, y * l.h / 2, z * l.d / 2).applyMatrix4(l.mesh.matrixWorld).applyMatrix4(S.eye.matrixWorldInverse); if (corner.z > -.05) continue; corner.applyMatrix4(S.eye.projectionMatrix); n++; x0 = Math.min(x0, corner.x); x1 = Math.max(x1, corner.x); y0 = Math.min(y0, corner.y); y1 = Math.max(y1, corner.y); }
        return { ch: l.ch, on: n > 5 && x1 > -1 && x0 < 1 && y1 > -1 && y0 < 1 && l !== held, ok: home(l), x: (x0 + 1) / 2 * S.w, y: (1 - y1) / 2 * S.h, w: (x1 - x0) / 2 * S.w, h: (y1 - y0) / 2 * S.h }; })); },
    over(x, y) { const l = S.cam === S.main && hit(x, y); S.el.classList.toggle('grab', !grabbed && !!l); return grabbed ? 'Let go' : l ? 'Drag it' : 'Bowl'; },
    press(x, y) { if (S.cam === S.eye || S.gaze > .02) return false; const l = hit(x, y); if (l && l.fall === undefined) { grab(l); return true; } return false; },
    release() { drop(); }, tap(x, y) { touched = true; idleFor = 0; bowl(x, y); }, spell, word: () => word,
    // all letters home, arm looking at you, ready for a picture
    pose() { const keep = L.map(l => [l.mesh.position.clone(), l.mesh.quaternion.clone()]), last = L.at(-1); L.forEach(l => { l.mesh.position.set(l.x, l.h / 2, 0); l.mesh.quaternion.identity(); l.mesh.updateMatrixWorld(); }); const p = V(last.x, last.h + 1.0, 0), gh = [hand.p.clone(), hand.d.clone(), hand.j.clone()], gp = bot.gap; last.mesh.position.set(last.x, last.h / 2 + 1.0, 0); bot.solve(V(last.x, last.h + .92, 0), S.lean(p), FWD); bot.goal.forEach((v, i) => bot.q[i] = v); bot.gap = last.d / 2 + .012; ball.mesh.visible = false; return () => { L.forEach((l, i) => { l.mesh.position.copy(keep[i][0]); l.mesh.quaternion.copy(keep[i][1]); }); bot.gap = gp; ball.mesh.visible = ball.on; bot.solve(...gh); }; },
    debug: { L, home, decide, bowl, spell, ballOn: () => ball.on, state: () => ({ held: held?.ch, grabbed: grabbed?.ch, home: L.filter(home).map(l => l.ch).join(''), n: L.length, shown }) },
  };
}
