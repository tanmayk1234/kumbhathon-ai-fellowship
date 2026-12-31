// The live robot. One canvas moves between the page's stages; each stage gives the arm a different job.
import * as T from './vendor/three.module.min.js';
import { RoomEnvironment } from './vendor/RoomEnvironment.js';
import { makeRobot, plate, TOOL } from './robot.js';
import glyphs from './glyphs.js';

export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const DOWN = V(0, -1, 0), clamp = T.MathUtils.clamp, ease = t => t * t * t * (t * (6 * t - 15) + 10);
export { T };

export function glyphShape(ch, H) { // a letter outline scaled so capitals are H tall, centred on 0,0
  const g = glyphs[ch], s = H / 1278, w = g.w * s, h = g.h * s, p = new T.ShapePath(), X = v => v * s - w / 2, Y = v => v * s - h / 2;
  for (const [c, ...a] of g.c) {
    if (c === 'M') p.moveTo(X(a[0]), Y(a[1])); else if (c === 'L') p.lineTo(X(a[0]), Y(a[1]));
    else if (c === 'Q') p.quadraticCurveTo(X(a[0]), Y(a[1]), X(a[2]), Y(a[3])); else if (c === 'C') p.bezierCurveTo(X(a[0]), Y(a[1]), X(a[2]), Y(a[3]), X(a[4]), Y(a[5]));
  }
  // counters sit inside the biggest outline
  const shapes = p.subPaths.map(q => { const pts = q.getPoints(10); return { q, a: Math.abs(T.ShapeUtils.area(pts)) }; }).sort((a, b) => b.a - a.a), out = new T.Shape(); out.curves = shapes[0].q.curves; out.holes = shapes.slice(1).map(o => { const h = new T.Path(); h.curves = o.q.curves; return h; });
  return { shape: out, w, h };
}

export function createLive(canvas, { reduced = false, small = false } = {}) {
  const gl = new T.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  gl.shadowMap.enabled = true; gl.shadowMap.type = T.PCFSoftShadowMap; gl.toneMapping = T.NeutralToneMapping; gl.setClearColor(0, 0);
  const scene = new T.Scene(), pm = new T.PMREMGenerator(gl); scene.environment = pm.fromScene(new RoomEnvironment(), .04).texture; scene.environmentIntensity = .5; pm.dispose();
  const cam = new T.PerspectiveCamera(24, 1, .5, 60), eye = new T.PerspectiveCamera(56, 1, .05, 40); // the studio camera, and the one riding on the robot's wrist
  const key = new T.DirectionalLight('#fff', 2.6); key.position.set(-4, 9, 6.5); key.target.position.set(0, .8, 0); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); gl.shadowMap.autoUpdate = false; Object.assign(key.shadow.camera, { left: -5.2, right: 5.2, top: 4.6, bottom: -3.4, near: 2, far: 20 }); key.shadow.bias = -.0004; key.shadow.normalBias = .02; key.shadow.radius = 5;
  const sky = new T.HemisphereLight('#fff', '#9CCBEA', 1.15); scene.add(key, key.target, sky);
  const floor = new T.Mesh(new T.PlaneGeometry(12, 9), new T.ShadowMaterial({ opacity: .28, color: '#08263c' })); floor.rotation.x = -Math.PI / 2; floor.position.z = -1.6; floor.receiveShadow = true; scene.add(floor);
  const bot = makeRobot(); scene.add(bot.root);

  const S = { gl, scene, cam, main: cam, eye, bot, key, sky, floor, reduced, small, T, w: 1, h: 1, time: 0, hand: { p: V(0, 2.2, 1), d: V(0, 0, 1), j: V(0, 0, 1) }, script: null, pointer: { x: 0, y: 0, inside: false, down: false, last: -99 }, scenes: {}, now: null };
  const ray = new T.Raycaster(), ndc = new T.Vector2(), pl = new T.Plane();
  S.rayAt = (x, y) => { ndc.set(x / S.w * 2 - 1, 1 - y / S.h * 2); ray.setFromCamera(ndc, S.cam); return ray; };
  S.onPlane = (x, y, z, out) => { pl.normal.set(0, 0, 1); pl.constant = -z; return S.rayAt(x, y).ray.intersectPlane(pl, out); };
  S.toScreen = v => { const p = v.clone().project(S.cam); return [(p.x + 1) / 2 * S.w, (1 - p.y) / 2 * S.h]; };

  // Fit a width and height (world units at depth z) into the stage's .room box, floor `foot` pixels above its bottom edge.
  // The picture is shifted like a view camera, so upright things stay upright on any screen shape.
  S.fit = ({ width, height, foot = 30, z = 0, eye = 2.6, aim = .9, fov = 24, cx = 0 }) => {
    let rw, rh, rx, rb; if (S.region) ({ rw, rh, rx, rb } = S.region); else { const st = S.el.getBoundingClientRect(), room = (S.el.querySelector('.room') || S.el).getBoundingClientRect(); rw = room.width; rh = room.height; rx = room.left - st.left + rw / 2; rb = room.bottom - st.top; } rb -= foot;
    const perU = Math.min(rw / width, (rh - foot) / height), dist = S.h / perU / 2 / Math.tan(fov * Math.PI / 360);
    cam.fov = fov; cam.aspect = S.w / S.h; cam.position.set(cx, eye, z + dist); cam.rotation.set(-Math.atan2(eye - aim, dist), 0, 0); cam.clearViewOffset(); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
    const p = V(cx, 0, z).project(cam), x = (p.x + 1) / 2 * S.w, y = (1 - p.y) / 2 * S.h; S.base = [x - rx, y - rb]; S.perU = perU; S.setZoom(); return perU;
  };
  // Optical zoom: shows the picture k times larger, with the point (lx, ly) of the unzoomed picture moved to (mx, my)
  S.setZoom = z => { const [ox, oy] = S.base; S.zoom = z || null; if (z) cam.setViewOffset(S.w, S.h, ox + z.lx - z.mx / z.k, oy + z.ly - z.my / z.k, S.w / z.k, S.h / z.k); else cam.setViewOffset(S.w, S.h, ox, oy, S.w, S.h); cam.updateProjectionMatrix(); };
  const lensAt = V(); S.lens = () => { const z = S.zoom; cam.setViewOffset(S.w, S.h, ...S.base, S.w, S.h); lensAt.set(0, .54, 0).applyMatrix4(bot.head.matrixWorld); const d = cam.position.distanceTo(lensAt), p = lensAt.project(cam), out = [(p.x + 1) / 2 * S.w, (1 - p.y) / 2 * S.h, .1 * S.h / 2 / Math.tan(cam.fov * Math.PI / 360) / d]; S.setZoom(z); return out; };
  // The wrist camera rides just in front of the hand on a steadied mount, so you can see what it is doing
  const ep = V(), et = V(), el = V(); let fresh = true;
  S.aimEye = dt => {
    const p = S.tip(), k = fresh ? 1 : 1 - Math.exp(-dt * 7); ep.set(p.x + (p.x > .55 ? -.18 : .18), p.y + .62, p.z + 1.5); et.set(p.x, p.y - .42, p.z - .25);
    if (fresh) { eye.position.copy(ep); el.copy(et); fresh = false; } else { eye.position.lerp(ep, k); el.lerp(et, k); } eye.up.set(0, 1, 0); eye.lookAt(el); eye.updateMatrixWorld();
  };

  // ---- arm scripts are generators, so any of them can be interrupted -----------
  S.run = g => { S.script = g; };
  S.wait = function* (t) { for (let e = 0; e < t;) e += yield; };
  S.glide = function* (to, dir, jaw, { v = 5.2, min = .26, lift = 0 } = {}) {
    const a = S.hand.p.clone(), d0 = S.hand.d.clone(), j0 = S.hand.j.clone(), b = V(), f = typeof to === 'function' ? to : () => to; b.copy(f());
    if (jaw && j0.dot(jaw) < 0) j0.negate();
    const Tm = Math.max(min, a.distanceTo(b) / v);
    for (let t = 0; t < Tm;) { t = Math.min(Tm, t + (yield)); const s = ease(t / Tm); b.copy(f()); S.hand.p.lerpVectors(a, b, s); S.hand.p.y += Math.sin(Math.PI * s) * lift; if (dir) S.hand.d.lerpVectors(d0, dir, s).normalize(); if (jaw) S.hand.j.lerpVectors(j0, jaw, s).normalize(); }
  };
  const tip = V(); S.tip = () => bot.tip.getWorldPosition(tip);
  S.settle = function* (tol = .05, max = .5) { for (let t = 0; t < max && S.tip().distanceTo(S.hand.p) > tol;) t += yield; };
  S.grip = function* (g, t = .16) { bot.gapGoal = g; yield* S.wait(t); };
  // Far targets make the hand lean outwards, which buys extra reach
  S.lean = (p, base = bot.root.position) => { const x = p.x - base.x, z = p.z - base.z, r = Math.hypot(x, z), k = clamp((r - 3.15) / 1.1, 0, 1) * .75; return V(x / r * k, -1, z / r * k).normalize(); };

  // Look at a point like a curious animal: hand held high, eye on the target
  const eyeAt = V(), rest = V(), want = V(), dirW = V();
  S.watch = (target, dt, { near = 1.25, high = 2.35, k = 5 } = {}) => {
    const b = bot.root.position; want.copy(target); const dx = want.x - b.x;
    rest.set(b.x + clamp(dx * .52, -1.7, 1.7), clamp(high + (want.y - 1.4) * .42, 1.35, 3.0), b.z + near + 1.0 - Math.abs(clamp(dx * .52, -1.7, 1.7)) * .28);
    if (!reduced) { rest.y += Math.sin(S.time * 1.1) * .025; rest.x += Math.sin(S.time * .7) * .03; }
    const s = 1 - Math.exp(-dt * k); S.hand.p.lerp(rest, s); dirW.copy(want).sub(S.hand.p); dirW.z = Math.max(dirW.z, .55); dirW.normalize(); S.hand.d.lerp(dirW, s).normalize();
    eyeAt.set(1, reduced ? 0 : .12 * Math.sin(S.time * .5), 0); S.hand.j.lerp(eyeAt, s).normalize();
  };

  // Carry something by its top edge: it swings upright under the hand and sways a little
  const cq = new T.Quaternion(), ce = new T.Euler(), cv = V();
  S.hold = (mesh, drop, o = {}) => { S.held = { mesh, drop, yaw: 0, tilt: 0, size: mesh.scale.x, sizeTo: mesh.scale.x, p: mesh.position.clone(), q: mesh.quaternion.clone(), mix: 0, sway: 0, sv: 0, px: null, ...o }; };
  S.letGo = () => { const h = S.held; S.held = null; return h?.mesh; };
  const carry = dt => {
    const h = S.held; if (!h) return; const tp = S.tip(); h.mix = Math.min(1, h.mix + dt * 5.5); const vx = h.px === null || !dt ? 0 : (tp.x - h.px) / dt; h.px = tp.x; h.sv += (-h.sway * 90 - h.sv * 9 - clamp(vx, -6, 6) * 5) * dt; h.sway += h.sv * dt;
    h.size += (h.sizeTo - h.size) * Math.min(1, dt * 6); ce.set(h.tilt, h.yaw, clamp(h.sway, -.35, .35), 'YXZ'); cq.setFromEuler(ce); cv.set(0, -h.drop * h.size, 0).applyQuaternion(cq).add(tp); const m = h.mix * h.mix * (3 - 2 * h.mix);
    h.mesh.position.lerpVectors(h.p, cv, m); h.mesh.quaternion.slerpQuaternions(h.q, cq, m); h.mesh.scale.setScalar(h.size);
  };

  // ---- stage switching ---------------------------------------------------------
  S.add = (name, def) => { S.scenes[name] = { name, ...def }; };
  const ready = s => { if (s.group) return s; s.group = new T.Group(); s.group.visible = false; scene.add(s.group); s.build?.(s.group); return s; }; // built the first time it is needed
  const paint = { sky: ['#9CCBEA', '#08263c'], gold: ['#FFB81C', '#6b3a00'], pista: ['#C6DFB4', '#22391a'], ink: ['#9CCBEA', '#08263c'], clay: ['#C2421D', '#4a1002'], white: ['#ffffff', '#1c2630'] };
  S.enter = (name, el) => {
    if (S.el === el) return; const def = S.scenes[name], next = ready(def.of ? S.scenes[def.of] : def), same = next === S.now; if (!same) { S.now?.leave?.(); if (S.now) S.now.group.visible = false; S.script = null; S.held = null; }
    S.el = el; S.now = next; S.cam = def.eye ? eye : cam; fresh = true; S.zoom = null; next.group.visible = true; el.prepend(canvas);
    const c = paint[el.closest('[data-tone]')?.dataset.tone] || paint.sky; sky.groundColor.set(c[0]); floor.material.color.set(c[1]);
    S.resize(true); if (!same) S.now.enter?.(); frames = -25; slow = 0; odd = 0;
  };
  let ratio = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.6);
  S.resize = force => { if (!S.el) return; const r = S.el.getBoundingClientRect(), w = Math.round(r.width), h = Math.round(r.height); if (!force && w === S.w && h === S.h) return; S.w = w; S.h = h; gl.setPixelRatio(ratio); gl.setSize(w, h, false); if (S.cam === eye) { eye.aspect = w / h; eye.fov = w / h > 1.25 ? 56 : 66; eye.updateProjectionMatrix(); } else S.now?.layout?.(); };

  // Take a still at any size without disturbing the page, used for the poster
  S.photo = (w, h, region, setup) => {
    const kw = S.w, kh = S.h, kc = S.cam, q = bot.q.slice(), zoom = S.zoom; S.w = w; S.h = h; S.cam = cam; S.region = region; gl.setPixelRatio(1); gl.setSize(w, h, false); S.now.layout(); const undo = setup?.(); bot.apply(); gl.shadowMap.needsUpdate = true; gl.render(scene, cam);
    const c = document.createElement('canvas'); c.width = w; c.height = h; c.getContext('2d').drawImage(canvas, 0, 0); undo?.(); q.forEach((v, i) => bot.q[i] = v); S.region = null; S.w = kw; S.h = kh; S.cam = kc; S.resize(true); if (zoom) S.setZoom(zoom); bot.apply(); S.draw(); return c;
  };

  let raf = 0, last = 0, slow = 0, frames = -25;
  const loop = t => {
    raf = requestAnimationFrame(loop); const raw = (t - last) / 1000; last = t; const dt = clamp(raw, .001, .05);
    // drop the resolution when a device cannot keep up
    if (++frames > 0) { if (raw > .024) slow++; if (frames === 60) { if (slow > 36 && ratio > .76) { ratio = Math.max(.75, ratio * .82); S.resize(true); } frames = slow = 0; } }
    S.step(dt); S.draw();
  };
  S.step = dt => { S.time += dt; const s = S.now; if (!s) return; s.before?.(dt); if (S.script) { const r = S.script.next(dt); if (r.done && S.script) S.script = null; } else s.idle?.(dt); bot.solve(S.hand.p, S.hand.d, S.hand.j); bot.update(dt); carry(dt); s.after?.(dt); if (S.cam === eye) { S.aimEye(dt); s.marks?.(); } S.tick?.(dt); };
  let odd = 0; S.draw = () => { gl.info.render.frame++; gl.shadowMap.needsUpdate = !(odd++ & 1); gl.render(scene, S.cam); }; // shadows refresh every other frame. The extra count makes three.js send moving parts again after a shadow pass, so nothing lags a frame behind
  S.warm = async () => { // draw every stage once, small and unseen, so nothing stutters when you scroll to it
    const t = new T.WebGLRenderTarget(16, 16); for (const s of Object.values(S.scenes)) if (s !== S.now && !s.of) { await new Promise(r => (window.requestIdleCallback || setTimeout)(r, { timeout: 1500 })); ready(s); const v = S.now?.group; if (v) v.visible = false; s.group.visible = true; gl.setRenderTarget(t); gl.render(scene, cam); gl.setRenderTarget(null); s.group.visible = s === S.now; if (S.now) S.now.group.visible = true; } t.dispose(); };
  S.play = on => { if (on && !raf) { last = performance.now(); raf = requestAnimationFrame(loop); } if (!on && raf) { cancelAnimationFrame(raf); raf = 0; } };
  S.playing = () => !!raf;
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); S.play(false); document.documentElement.classList.add('no3d'); });
  return S;
}
