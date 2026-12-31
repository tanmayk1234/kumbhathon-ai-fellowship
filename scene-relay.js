// White stage: what happens to an agent after its maker leaves. Build it, hand it over, come back and break it.
import { T, V, clamp } from './live.js';
import { Kit, box, drum, tube, plain } from './robot.js';
import { makeCrew, HUE, rnd, lerp } from './crew.js';

const PI = Math.PI, FRONT = .58, BACK = -.62;
export function relayScene(S, { on = () => { }, name = () => 'You' } = {}) {
  const m = Object.fromEntries(Object.entries(HUE).map(([k, c]) => [k, plain(c)])), aim = V(), q = new T.Quaternion(), says = new Map(), dip = [0, 0, 0], dv = [0, 0, 0];
  let g, crew, wide = 2.4, tops = [.92, 1.36, 1.82], blocks = [], cap, prop, gift, hammer, parts = [], main = null, grabbed = null, went = false, step = 0, flying = 0;
  const X = i => (i - 1) * wide, at = x => clamp(Math.floor(x / wide + 1.5), 0, 2), ground = x => tops[at(x)], off = v => v * Math.min(1, wide / 2);

  // ---- the agent in pieces ---------------------------------------------------------------------------
  const makeParts = () => {
    const add = (home, make, r = .06) => { const o = new T.Group(), k = new Kit(); make(k); k.to(o); o.visible = false; g.add(o); parts.push({ o, home: V(...home), v: V(), spin: V(), r, live: false, t: 1, a: V(), qa: new T.Quaternion() }); };
    add([0, .17, 0], k => k.add(m.black, box(.34, .33, .28, .075)).add(m.white, box(.13, .036, .02, .006), 0, -.115, .135), .13);
    add([0, .235, .1], k => k.add(m.white, new T.SphereGeometry(.13, 28, 18)).add(m.black, new T.SphereGeometry(.075, 20, 14), 0, 0, .07), .1);
    add([0, .235, .128], k => k.add(m.clay, new T.TorusGeometry(.134, .02, 12, 44)), .06);
    for (const s of [-1, 1]) add([s * .072, -.12, .02], k => { const b = new T.SphereGeometry(1, 18, 12); b.scale(.055, .043, .083); k.add(m.gold, b); }, .035);
    add([-.05, .2, -.02], k => { for (let i = 0; i < 5; i++) k.add(m.steel, new T.TorusGeometry(.035, .008, 6, 18), 0, i * .02 - .04, 0, PI / 2 + .12); }, .04);
    add([.06, .12, 0], k => { k.add(m.gold, drum(.05, .022, .005, 20), 0, -.011); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; k.add(m.gold, box(.022, .02, .02, .003), Math.cos(a) * .056, 0, Math.sin(a) * .056, 0, -a); } }, .02);
  };
  const seat = (p, out, qq) => { const a = crew.by.Agent; out.copy(p.home).applyMatrix4(a.M); qq?.copy(a.q); };
  const burst = (hard = 1) => { const a = crew.by.Agent; a.hide = false; for (const p of parts) { seat(p, p.o.position, p.o.quaternion); p.o.scale.setScalar(a.def.s); p.o.visible = true; p.live = true; p.t = 1; p.v.set(rnd(-1, 1) * .95, rnd(1.4, 3) , rnd(-.2, .55)).multiplyScalar(hard); p.spin.set(rnd(-9, 9), rnd(-9, 9), rnd(-9, 9)).multiplyScalar(hard); } a.hide = true; S.fx?.('crumple'); S.fx?.('knock', 1); };
  const pull = p => { p.live = false; p.t = 0; p.a.copy(p.o.position); p.qa.copy(p.o.quaternion); }; // back to where it belongs
  const drift = dt => { // loose parts bounce and roll on their block
    for (const p of parts) {
      if (p.t < 1) { p.t = Math.min(1, p.t + dt * 3.6); const u = p.t * p.t * (3 - 2 * p.t); seat(p, aim, q); p.o.position.lerpVectors(p.a, aim, u); p.o.position.y += Math.sin(PI * u) * .22; p.o.quaternion.slerpQuaternions(p.qa, q, u); if (p.t === 1) S.fx?.('tap'); continue; }
      if (!p.live) continue; const o = p.o, i = at(o.position.x), y = ground(o.position.x) + p.r * crew.by.Agent.def.s; p.v.y -= 9 * dt; o.position.addScaledVector(p.v, dt); const lo = X(i) - wide / 2 + .1, hi = X(i) + wide / 2 - .1; if (o.position.x < lo || o.position.x > hi) { p.v.x *= -.5; o.position.x = clamp(o.position.x, lo, hi); } if (o.position.z > .42 || o.position.z < -.42) { p.v.z *= -.5; o.position.z = clamp(o.position.z, -.42, .42); }
      if (o.position.y < y) { o.position.y = y; if (p.v.y < -.6) S.fx?.('step', .5); p.v.y *= -.42; p.v.x *= .72; p.v.z *= .72; p.spin.multiplyScalar(.6); if (Math.abs(p.v.y) < .3) p.v.y = 0; } q.setFromAxisAngle(aim.copy(p.spin).normalize(), p.spin.length() * dt); o.quaternion.premultiply(q);
    }
  };
  const whole = () => { const a = crew.by.Agent; for (const p of parts) { p.o.visible = false; p.live = false; p.t = 1; } a.hide = false; a.sq = .7; a.sqv = 7; S.fx?.('pop'); };

  // ---- talking and knocking ------------------------------------------------------------------------------
  const say = (r, text, t = 1.6) => { r.talk = Math.min(t * .8, .3 + text.length * .03); let b = says.get(r); if (!b) { b = document.createElement('span'); says.set(r, b); } b.textContent = text; b.till = S.time + t; b.w = 0; S.el?.querySelector('.says')?.append(b); S.fx?.('talk', r.i + 3); };
  const place = (b, x, y) => { if (!b.w) { b.w = b.offsetWidth; b.h = b.offsetHeight; } const l = clamp(x - b.w / 2, 4, S.w - b.w - 4), t = Math.max(2, y - b.h); b.style.transform = `translate(${l.toFixed(1)}px,${t.toFixed(1)}px)`; b.style.setProperty('--t', clamp(x - l, 14, b.w - 14).toFixed(0) + 'px'); };
  const bubbles = () => { for (const [r, b] of says) { if (S.time > b.till) { b.remove(); says.delete(r); } else { const [x, y] = S.toScreen(crew.top(r, aim)); place(b, x, y - (r.name === 'You' ? cap.visible ? 48 : 32 : 6)); } } };
  function* knock(r, p, n = 1) { // hammer up, hammer down
    r.item = hammer; r.carry = 'one'; r.mix = 1; hammer.visible = true; r.look = p; for (; n--;) { r.quick = 26; r.reach[1] = V(r.x + Math.sign(p.x - r.x) * .06, r.base + .98 * r.s, r.z + .08); r.bow = -.16; yield* crew.wait(.17); r.quick = 70; r.reach[1] = V(p.x - Math.sign(p.x - r.x) * .05, p.y + .02, p.z + .03); r.bow = .26; yield* crew.wait(.075); S.fx?.('knock', .8); dv[at(p.x)] -= .35; }
  }
  const drop = r => { r.item = null; r.reach[0] = r.reach[1] = null; r.bow = 0; r.quick = 0; r.look = null; hammer.visible = false; };
  const calm = () => { for (const r of crew.list) { r.job = null; r.pose = ''; r.reach[0] = r.reach[1] = null; r.look = r.turn = r.face = r.held = null; r.lidTo = r.tiltTo = r.bow = r.wag = r.quick = 0; r.item = null; r.s = r.def.s * crew.size; } hammer.visible = false; };
  const up = (r, x, z = 0) => crew.leap(r, x, 0, z, .42, .46);
  const cheer = r => { r.pose = 'up'; r.job = (function* () { yield* crew.hop(r, .14); yield* crew.hop(r, .1); r.pose = ''; })(); };

  // ---- the three steps --------------------------------------------------------------------------------------
  function* build() {
    const { wait, go, turn, hop } = crew, { You, Agent } = crew.by, x = X(0) + off(.3); step = 0; on(0); cap.visible = false; prop.visible = false; if (at(You.x) !== 0 || You.y > .1) yield* up(You, X(0) - off(.4)); Agent.hide = true; crew.put(Agent, x, .02, .1); Agent.hide = true; Agent.s = Agent.def.s * crew.size;
    for (const p of parts) { p.o.visible = true; p.o.scale.setScalar(Agent.def.s); p.o.position.set(x + rnd(-.22, .3) * Math.min(1, wide / 2), ground(x) + rnd(1.5, 2.5), rnd(-.12, .26)); p.v.set(rnd(-.3, .3), 0, 0); p.spin.set(rnd(-5, 5), rnd(-5, 5), rnd(-5, 5)); p.live = true; p.t = 1; } You.look = V(x, ground(x) + .3, .1);
    yield* wait(1); yield* go(You, x - .46, .04, 1.4); yield* turn(You, x + .15, .4); const mid = V(x, ground(x) + .3, .04); for (let i = 0; i < parts.length; i += i ? 2 : 1) { yield* knock(You, mid); pull(parts[i]); if (i && parts[i + 1]) pull(parts[i + 1]); yield* wait(.12); } yield* wait(.25); yield* knock(You, mid); whole(); drop(You); yield* wait(.15);
    Agent.look = V(You.x, ground(x) + .5, .3); Agent.blink = -.01; You.look = V(Agent.x, Agent.base + .3, .2); yield* hop(Agent, .12); say(You, 'It works!', 1.5); cheer(You); yield* wait(1.1); Agent.look = S.cam.position; yield* turn(Agent, x, 5); yield* wait(.4);
  }
  function* hand() {
    const { wait, both, go, turn, hop } = crew, { You, Kid, Agent } = crew.by; step = 1; on(1); Kid.look = V(You.x, 1.2, 0); Kid.pose = 'up'; Kid.job = (function* () { for (;;) { yield* hop(Kid, .1); yield* wait(.25); } })();
    yield* both(up(You, X(1) - off(.62)), (function* () { yield* wait(.2); yield* up(Agent, X(1) - off(.12), .06); })()); Kid.job = null; Kid.pose = ''; yield* turn(You, X(1), .5); You.look = V(Agent.x, Agent.base + .3, .1); Agent.look = V(You.x, You.base + .5, .1); yield* turn(Agent, You.x, .4); say(You, 'Look after it.', 1.7); yield* wait(1.1);
    Agent.look = V(Kid.x, Kid.base + .5, 0); yield* go(Agent, Kid.x - .4, .08, 1.5); Kid.look = Agent.look = null; yield* turn(Kid, Kid.x - .2, .6);
    // up it goes
    Agent.held = { x: Kid.x, y: .56, z: .1 }; S.fx?.('pass'); Kid.pose = 'up'; for (let e = 0; e < 1.25;) { e += yield; const r = Kid.reach; for (const i of [0, 1]) (r[i] ||= V()).set(Agent.x + (i ? .11 : -.11), Agent.base + Agent.y + .1, .06); Kid.wag = Math.sin(e * 12) * .12; Agent.held.x = Kid.x + Math.sin(e * 12) * .05; } Kid.wag = 0; Kid.reach[0] = Kid.reach[1] = null; Kid.pose = ''; Agent.held = null; Agent.drop = [Kid.x - .42, .1]; Agent.y = Math.max(.03, Agent.y); say(Kid, 'Mine now!', 1.3);
    You.look = V(Kid.x, 1.8, .2); You.pose = 'wave'; yield* wait(1.0); You.pose = ''; You.look = null; const bye = (function* () { yield* up(You, X(0) + off(.1)); yield* turn(You, X(0) + .3, 2); })();
    yield* both(bye, (function* () { yield* wait(.3); yield* turn(Kid, Agent.x, .3); const p = V(Agent.x, Agent.base + .42, .06); yield* knock(Kid, p, 3); drop(Kid); prop.visible = true; prop.scale.setScalar(.01); for (let e = 0; e < .3;) { e += yield; prop.scale.setScalar(Math.min(1, e / .22) * 1.0); } S.fx?.('pop'); say(Kid, 'Better.', 1.2); flying = 1; Agent.held = { x: Agent.x, y: .34, z: .08 }; yield* wait(1.2); flying = 0; Agent.held = null; Agent.vy = 0; Agent.y = Math.max(.03, Agent.y); yield* wait(.4); })());
  }
  function* wreck() {
    const { wait, both, go, turn, hop } = crew, { You, Kid, Agent } = crew.by; step = 2; on(2); yield* both(up(Kid, X(2) + off(.55)), (function* () { yield* wait(.18); yield* up(Agent, X(2) + off(.02), .08); })()); yield* both(turn(Kid, X(2), 1), turn(Agent, X(2), 3)); You.look = V(X(1), 2, 0); yield* wait(.2);
    cap.visible = true; cap.scale.setScalar(.01); for (let e = 0; e < .28;) { e += yield; cap.scale.setScalar(1.15 - Math.abs(e / .28 - .8) * .4); } cap.scale.setScalar(1); S.fx?.('pop'); yield* wait(.2); yield* up(You, X(1), .1); yield* up(You, X(2) - off(.6), .1); yield* turn(You, X(2), .4); Kid.look = V(You.x, You.base + .5, .1); say(You, 'Let me try it.', 1.4); yield* wait(.8);
    const p = V(Agent.x, Agent.base + .34, .1); yield* go(You, Agent.x - .46, .06, 1.6); yield* turn(You, Agent.x, .3); Agent.look = V(You.x, You.base + .6, .2); yield* knock(You, p); Agent.yv += 9; Agent.lidTo = -.2; yield* wait(.35); yield* knock(You, p); Agent.dizzy = .4; Agent.wag = .2; yield* wait(.22); prop.visible = false; burst(); dv[2] -= .5; Agent.wag = 0;
    Kid.lidTo = -.2; Kid.pose = 'up'; Kid.look = V(Agent.x, Agent.base + .1, .2); yield* hop(Kid, .22); drop(You); yield* wait(.5); Kid.pose = ''; You.look = S.cam.position; say(You, 'Found one.', 1.7); You.pose = 'hips'; yield* wait(1.5); You.pose = ''; Kid.tiltTo = .35; Kid.lidTo = .1;
    // together this time
    const mid = V(Agent.x, Agent.base + .3, .04); yield* go(Kid, Agent.x + .44, .04, 1.8); yield* turn(Kid, Agent.x, .3); for (let i = 0; i < parts.length; i += 2) { yield* knock(i % 4 ? You : Kid, mid); const r = i % 4 ? You : Kid; pull(parts[i]); if (parts[i + 1]) pull(parts[i + 1]); r.reach[1] = null; r.bow = 0; r.item = null; } yield* wait(.3); drop(You); drop(Kid); Kid.tiltTo = Kid.lidTo = 0; Agent.lidTo = 0; Agent.s = Agent.def.s * crew.size * 1.2; whole(); prop.visible = true; prop.scale.setScalar(1); yield* wait(.1); yield* hop(Agent, .2); say(Agent, 'Stronger.', 1.5); Agent.look = S.cam.position; yield* wait(.4);
    // high five over its head, then it goes to work
    You.look = Kid.look = V(Agent.x, Agent.base + 1.05, .1); const hi = V((You.x + Kid.x) / 2, You.base + 1.0, .1); You.job = hop(You, .2); Kid.job = hop(Kid, .26); You.reach[1] = hi; Kid.reach[0] = hi; yield* wait(.26); S.fx?.('yes'); yield* wait(.3); You.reach[1] = Kid.reach[0] = null; yield* wait(.5); You.look = Kid.look = null; flying = 1; Agent.look = null;
    const h = Agent.held = { x: Agent.x, y: .3, z: .1 }; Agent.turn = .5; yield* wait(.5); say(You, 'झालं!', 1.6); You.pose = Kid.pose = 'wave'; for (let e = 0; e < 1.9;) { const dt = yield; e += dt; h.y += dt * (1.1 + e * 1.3); h.x += dt * e * .5; You.look = Kid.look = V(Agent.x, Agent.base + Agent.y, .2); } Agent.hide = true; Agent.held = null; Agent.turn = null; flying = 0; You.pose = Kid.pose = ''; yield* wait(1);
  }
  function* home() { const { both, wait, turn } = crew, { You, Kid } = crew.by; You.look = Kid.look = null; yield* both((function* () { yield* up(You, X(1) - off(.4), .1); cap.visible = false; yield* up(You, X(0) - off(.4)); yield* turn(You, X(0), 2); })(), (function* () { yield* wait(1.2); yield* up(Kid, X(1) + off(.5)); yield* turn(Kid, X(1), 2); })()); }
  const ready = i => { // where everybody stands when a step begins
    calm(); flying = 0; const { You, Kid, Agent } = crew.by; for (const p of parts) { p.o.visible = false; p.live = false; p.t = 1; } cap.visible = false; prop.visible = i === 2; Agent.hide = !i; if (at(You.x) !== 0) { crew.put(You, X(0) - off(.4), 0, .3); You.y = .3; } if (at(Kid.x) !== 1) { crew.put(Kid, X(1) + off(.5), 0, -.3); Kid.y = .3; } if (i) { crew.put(Agent, i === 1 ? X(0) + off(.3) : X(1) + off(.06), .06, .1); Agent.y = .35; }
  };
  function* play(from) { if (from >= 0) { ready(from); yield* crew.wait(.35); } for (let i = Math.max(0, from); ; i = 0) { if (i < 1) yield* build(); if (i < 2) yield* hand(); yield* wreck(); yield* home(); if (S.reduced) { on(-1); return; } yield* crew.wait(2.5); } }

  return {
    build(group) {
      g = group; blocks = ['#C6DFB4', '#9CCBEA', '#FFB81C'].map((c, i) => { // the front is flat colour, the same as the page; the top catches shadows
        const side = new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(.72), toneMapped: false }), top = new T.MeshStandardMaterial({ color: ['#B9D8A3', '#86BEE6', '#FFAE0A'][i], roughness: .8 }), b = new T.Mesh(new T.BoxGeometry(1, 1, 1), [side, side, top, side, new T.MeshBasicMaterial({ color: c, toneMapped: false }), side]); b.receiveShadow = b.castShadow = true; g.add(b); return b; });
      crew = makeCrew(S, g, ['You', 'Kid', 'Agent'], { area: [-9, -.36, 9, .36], ground, size: 1.12 }); crew.size = 1.12; makeParts(); const { You, Kid, Agent } = crew.by;
      cap = new T.Group(); new Kit().add(m.black, box(.3, .016, .3, .004), 0, .062, 0, 0, PI / 4).add(m.black, drum(.1, .06, .01, 28), 0, 0).add(m.gold, tube(.005, .13, 6), .15, .015, .06).add(m.gold, new T.SphereGeometry(.018, 10, 8), .15, -.055, .06).to(cap); cap.position.set(0, .485, -.02); cap.rotation.set(-.12, 0, .08); You.mesh.add(cap);
      const rotor = () => { const r = new T.Group(), k = new Kit(); for (const s of [-1, 1]) { const b = new T.SphereGeometry(1, 14, 8); b.scale(.07, .006, .024); k.add(m.gold, b, s * .066, 0, 0, s * .3, 0, 0); } k.add(m.clay, new T.SphereGeometry(.014, 10, 8)).to(r); return r; }; Kid.spin = rotor(); Kid.spin.position.set(0, .5, -.085); Kid.mesh.add(Kid.spin); prop = new T.Group(); new Kit().add(m.gold, tube(.011, .1, 8), 0, .05).to(prop); prop.spin = rotor(); prop.spin.scale.setScalar(1.7); prop.spin.position.y = .105; prop.add(prop.spin); prop.position.set(0, .33, 0); Agent.mesh.add(prop);
      hammer = new T.Group(); new Kit().add(m.gold, tube(.014, .2, 10), 0, .05).add(m.black, box(.06, .06, .12, .012), 0, .15).to(hammer); hammer.userData = { w: .06, rx: .6, up: .0 }; hammer.visible = false; g.add(hammer);
      crew.put(You, X(0) - off(.4), 0, .35); crew.put(Kid, X(1) + off(.5), 0, -.35); crew.put(Agent, X(0) + off(.3), 0); Agent.hide = true; cap.visible = prop.visible = false;
    },
    enter() { S.bot.root.visible = S.floor.visible = false; if (!went) { went = !S.reduced; main = S.reduced ? null : play(0); if (S.reduced) { const { Agent } = crew.by; Agent.hide = false; } } else if (!main) main = play(step); },
    leave() { S.bot.root.visible = S.floor.visible = true; main = null; calm(); flying = 0; for (const [, b] of says) b.remove(); says.clear(); grabbed = null; went = true; },
    layout() {
      const slim = innerWidth <= 900, w0 = wide; wide = slim ? S.w < 600 ? 1.42 : 2.1 : 2.4; const full = { width: wide * 3 * 1.005, height: slim ? 2.7 : 3.28, foot: 0, z: FRONT, eye: slim ? 2.7 : 3.05, aim: slim ? 2.7 : 3.05 }; const u = S.fit(full), li = [...S.el.querySelectorAll('.stairs li')]; tops = slim ? [.5, .85, 1.2] : [.8, 1.24, 1.68];
      if (!slim && !S.region) { li.forEach(e => { e.style.cssText = `width:${(wide * u).toFixed(1)}px`; }); li.forEach((e, i) => { tops[i] = Math.max(tops[i], (e.offsetHeight + 4) / u); }); } // a step is at least as tall as its words
      if (tops[1] < tops[0] + .3) tops[1] = tops[0] + .3; if (tops[2] < tops[1] + .3) tops[2] = tops[1] + .3;
      blocks.forEach((b, i) => { b.scale.set(wide - .001, tops[i] + .2, FRONT - BACK); b.position.set(X(i), tops[i] / 2 - .1, (FRONT + BACK) / 2); });
      if (!S.region) li.forEach((e, i) => { if (slim) { e.style.cssText = ''; return; } const [x, y] = S.toScreen(aim.set(X(i) - wide / 2, tops[i], FRONT)), [x2, y2] = S.toScreen(aim.set(X(i) + wide / 2, 0, FRONT)); e.style.cssText = `left:${x.toFixed(1)}px;top:${y.toFixed(1)}px;width:${(x2 - x).toFixed(1)}px;height:${(y2 - y).toFixed(1)}px`; });
      for (const r of crew.list) if (w0 !== wide || Math.abs(r.base - ground(r.x)) > .001) { const i = at(r.x / wide * w0 * (wide / w0)); r.x = clamp(r.x * wide / w0, X(0) - wide / 2 + .2, X(2) + wide / 2 - .2); crew.put(r, r.x, r.z, r.yaw); } if (w0 !== wide && main) main = play(step);
    },
    before(dt) {
      const p = S.pointer; if (grabbed?.held) { const ray = S.rayAt(p.x, p.y).ray, t = (.15 - ray.origin.z) / ray.direction.z; ray.at(t, aim); const h = grabbed.held; h.x = clamp(aim.x, X(0) - wide / 2 + .2, X(2) + wide / 2 - .2); h.z = .15; h.y = Math.max(ground(h.x) + .12, aim.y - .3) - grabbed.base; }
      dt *= 1.08; main?.next(dt); for (const r of crew.list) if (!main && p.inside && S.time - p.last < 4) { S.onPlane(p.x, p.y, 1.2, aim); (r.look ||= V()).copy(aim); }
      if (flying && crew.by.Agent.held) crew.by.Agent.held.y += Math.cos(S.time * 5) * dt * .12; prop.spin.rotation.y += dt * (flying ? 38 : 5); const k = crew.by.Kid; k.spin.rotation.y += dt * (3 + Math.hypot(k.vx, k.vz) * 14 + (k.fly || k.held ? 30 : 0));
      const b0 = crew.list.map(r => !!r.fly); crew.step(dt); crew.list.forEach((r, i) => { if (b0[i] && !r.fly) dv[at(r.x)] -= .55 * r.s; }); drift(dt);
      blocks.forEach((b, i) => { dv[i] += (-dip[i] * 260 - dv[i] * 13) * dt; dip[i] += dv[i] * dt; b.position.y = tops[i] / 2 - .1 + dip[i] * .6; });
    },
    after() { bubbles(); const t = S.el.querySelector('.me'); if (t) { const r = crew.by.You, [x, y] = S.toScreen(crew.top(r, aim)), n = name(); if (t.textContent !== n) t.textContent = n; t.style.transform = `translate(${x.toFixed(1)}px,${(y - (cap.visible ? 14 : -4)).toFixed(1)}px) translate(-50%,-100%)`; } },
    go(i) { main = play(i); went = true; },
    over(x, y) { const r = crew.hit(x, y); S.el.classList.toggle('grab', !!r && !r.hide); return r && !r.hide ? r.name === 'You' ? `${name()}, batch 1` : r.name === 'Kid' ? 'Next batch' : 'Your agent' : ''; },
    press(x, y) { const r = crew.hit(x, y); if (!r || r.hide || r.held) return false; grabbed = r; crew.lift(r); S.el.classList.add('grabbing'); S.fx?.('hop', 1.3); say(r, 'अरे!', .8); return true; },
    release() { const r = grabbed; grabbed = null; S.el.classList.remove('grabbing'); if (r?.held) crew.letGo(r); }, tap(x, y) { const r = crew.hit(x, y); if (r && !r.hide) say(r, { You: 'I built that.', Kid: 'I am batch 2.', Agent: 'Hello.' }[r.name], 1.8); },
    debug: { get crew() { return crew; }, state: () => ({ step, running: !!main, tops, says: [...says].map(([r, b]) => r.name + ': ' + b.textContent) }) },
  };
}
