// One particle swarm behind the page. Each section names a shape; the swarm flies into it.
const still = matchMedia('(prefers-reduced-motion:reduce)').matches;
const small = matchMedia('(max-width:900px)').matches;
const N = small ? 3600 : 9000, TAU = Math.PI * 2;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const g = () => (rnd() + rnd() + rnd() - 1.5) / 1.5;
const build = f => { const a = new Float32Array(N * 3); for (let i = 0; i < N; i++) { const p = f(i / N, i); a[i * 3] = p[0]; a[i * 3 + 1] = p[1]; a[i * 3 + 2] = p[2]; } return a; };
const ball = (c, r) => { const u = rnd() * 2 - 1, t = rnd() * TAU, s = Math.sqrt(1 - u * u), q = r * Math.cbrt(rnd()); return [c[0] + q * s * Math.cos(t), c[1] + q * u, c[2] + q * s * Math.sin(t)]; };
const seg = (a, b, j = .012) => { const t = rnd(); return [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * t + g() * j); };
const A = [-.98, .58, 0], B = [.98, .58, 0], C = [0, -1.1, 0];
const outside = p => p[1] > .58 || p[1] < -1.1 + Math.abs(p[0]) * 1.714;
const leaf = (o, d) => { const t = rnd(), w = Math.sin(t * Math.PI) * .085 * (rnd() * 2 - 1), n = [-d[1], d[0]]; return [o[0] + d[0] * t * .32 + n[0] * w, o[1] + d[1] * t * .32 + n[1] * w, g() * .03]; };
const phi = (1 + Math.sqrt(5)) / 2, ico = [];
for (const s of [-1, 1]) for (const t of [-phi, phi]) ico.push([0, s, t], [s, t, 0], [t, 0, s]);
ico.forEach((v, i) => ico[i] = v.map(x => x / 1.65));
const edges = []; ico.forEach((a, i) => ico.forEach((b, j) => { if (j > i && Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < 1.3) edges.push([a, b]); }));
const shapes = {
  emblem: () => build(u => {
    if (u < .24) { let p; do { const t = rnd() * TAU; p = [.86 * Math.cos(t), .86 * Math.sin(t), g() * .02]; } while (!outside(p)); return p; }
    if (u < .4) { let p; do { const k = Math.floor(rnd() * 46), t = (k + rnd() * .58) / 46 * TAU; p = [.96 * Math.cos(t), .96 * Math.sin(t), g() * .02]; } while (!outside(p)); return p; }
    if (u < .66) return seg(...[[A, B], [B, C], [C, A]][Math.floor(rnd() * 3)]);
    if (u < .73) return seg([0, .86, 0], C);
    if (u < .91) return ball([0, 0, 0], .28);
    return leaf(...[[A, [-.72, .69]], [B, [.72, .69]], [C, [0, -1]]][Math.floor(rnd() * 3)]);
  }),
  scatter: () => build(() => [g() * 2.6, g() * 1.7, g() * 1.8]),
  loop: () => build(u => { const n = Math.floor(rnd() * 4), t = n * TAU / 4 + TAU / 8; if (u < .5) return ball([Math.cos(t), Math.sin(t), 0], .24); const q = rnd() * TAU, w = rnd() * TAU; return [(1 + .05 * Math.cos(w)) * Math.cos(q), (1 + .05 * Math.cos(w)) * Math.sin(q), .05 * Math.sin(w)]; }),
  funnel: () => build(u => { if (u < .16) return ball([0, -1.12, 0], .17); const y = 1.15 - 2.05 * Math.pow(rnd(), .8), r = .07 + 1.25 * Math.pow((y + .9) / 2.05, 2), t = rnd() * TAU, q = r * (.82 + rnd() * .22); return [q * Math.cos(t), y, q * Math.sin(t)]; }),
  river: () => build(() => { const x = rnd() * 2 - 1, z = rnd() * 2 - 1; return [x * 2.3, -.25 + g() * .015, z * 1.15]; }),
  helix: () => build(u => { const t = rnd(), a = t * TAU * 3, s = u < .5 ? 0 : Math.PI; if (u > .84) { const k = Math.floor(rnd() * 13) / 12, b = k * TAU * 3; return seg([.62 * Math.cos(b), k * 2.5 - 1.25, .62 * Math.sin(b)], [-.62 * Math.cos(b), k * 2.5 - 1.25, -.62 * Math.sin(b)], .01); } return [.62 * Math.cos(a + s) + g() * .05, t * 2.5 - 1.25, .62 * Math.sin(a + s) + g() * .05]; }),
  network: () => build(u => u < .42 ? ball(ico[Math.floor(rnd() * 12)], .13) : u < .48 ? ball([0, 0, 0], .16) : seg(...edges[Math.floor(rnd() * edges.length)], .008)),
  rings: () => build(u => { const t = rnd() * TAU, o = u < .4 ? .55 : u < .5 ? 0 : 1.2; if (!o) return ball([0, 0, 0], .2); const w = rnd() * TAU, r = o + .07 * Math.cos(w), y = .07 * Math.sin(w), p = [r * Math.cos(t), y, r * Math.sin(t)], k = o < 1 ? .9 : .45; return [p[0], p[1] * Math.cos(k) - p[2] * Math.sin(k), p[1] * Math.sin(k) + p[2] * Math.cos(k)]; }),
  squads: () => build((u, i) => { const s = i % 10, m = Math.floor(rnd() * 5), a = s / 10 * TAU, b = m / 5 * TAU; if (u < .12) return ball([0, 0, 0], .2); return ball([1.12 * Math.cos(a) + .15 * Math.cos(b), 1.12 * Math.sin(a) + .15 * Math.sin(b), .3 * Math.sin(a * 3)], .062); }),
  steps: () => build(() => { const k = Math.floor(rnd() * 6), c = k < 1 ? 0 : k < 3 ? 1 : 2, h = [.6, 1.3, 2.1][c], x = (c - 1) * .86, f = Math.floor(rnd() * 3), p = [rnd() - .5, rnd(), rnd() - .5]; if (f === 0) p[0] = Math.sign(p[0]) * .5; else if (f === 1) p[2] = Math.sign(p[2]) * .5; else p[1] = 1; return [x + p[0] * .66, -1.05 + p[1] * h, p[2] * .66]; })
};
export async function start(canvas) {
  const T = await import('./vendor/three.module.min.js');
  const R = new T.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' });
  const dpr = Math.min(devicePixelRatio || 1, small ? 1.5 : 1.75); R.setPixelRatio(dpr);
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(45, 1, .1, 50); cam.position.z = 5.2;
  const geo = new T.BufferGeometry(), cache = {}, get = n => cache[n] ||= shapes[n]();
  const from = new T.BufferAttribute(shapes.scatter(), 3), to = new T.BufferAttribute(get('emblem').slice(), 3);
  geo.setAttribute('position', to); geo.setAttribute('aFrom', from);
  geo.setAttribute('aSeed', new T.BufferAttribute(Float32Array.from({ length: N }, rnd), 1));
  const U = { uT: { value: 0 }, uM: { value: still ? 1 : 0 }, uA: { value: 1 }, uWave: { value: 0 }, uP: { value: new T.Vector2(9, 9) }, uS: { value: 1 } };
  const mat = new T.ShaderMaterial({
    uniforms: U, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
    vertexShader: `attribute vec3 aFrom;attribute float aSeed;uniform float uT,uM,uWave,uS;uniform vec2 uP;varying float vS,vB;
    void main(){float m=smoothstep(0.,1.,clamp(uM*1.6-aSeed*.6,0.,1.));vec3 p=mix(aFrom,position,m);float k=sin(m*3.14159);
    float a=k*1.5*(aSeed-.5);p.xz=mat2(cos(a),-sin(a),sin(a),cos(a))*p.xz;p+=k*.35*vec3(sin(aSeed*91.+uT),cos(aSeed*57.+uT),sin(aSeed*33.));
    p+=.012*vec3(sin(uT*1.3+aSeed*80.),cos(uT*1.1+aSeed*60.),sin(uT+aSeed*40.));
    p.y+=uWave*(.17*sin(p.x*2.6+uT*1.5)+.1*sin(p.z*4.+p.x*1.3+uT*1.1));
    vec4 w=modelMatrix*vec4(p,1.);vec2 d=w.xy-uP;float r=length(d);w.xy+=normalize(d+.0001)*.28*exp(-r*r*7.);
    vec4 v=viewMatrix*w;gl_Position=projectionMatrix*v;vS=aSeed;vB=.55+.45*pow(.5+.5*sin(uT*2.2+aSeed*120.),4.);
    gl_PointSize=uS*(.55+aSeed*.9)/-v.z;}`,
    fragmentShader: `uniform float uA;varying float vS,vB;void main(){float d=length(gl_PointCoord-.5);if(d>.5)discard;
    vec3 c=vS<.52?vec3(.96,.33,.16):vS<.88?vec3(.98,.64,.16):vec3(.86,.87,1.);gl_FragColor=vec4(c,smoothstep(.5,.05,d)*vB*uA*.8);}`
  });
  const pts = new T.Points(geo, mat); pts.frustumCulled = false; const grp = new T.Group(); grp.add(pts); scene.add(grp);
  let W, H, vw, cur = 'emblem', goal = { a: 1, x: 0, y: 0, s: 1.3, wave: 0 }, spin = 0, mx = 0, my = 0, side = 1, bright = 1;
  const dot = () => { U.uS.value = dpr * (small ? 21 : 25) * (.4 + .6 * Math.min(1, grp.scale.x / (small ? .85 : 1.3))); };
  // width, height and vertical centre of each shape, so it can be fitted into the space beside (or above) the text
  const FIT = { emblem: [2.4, 2.4, -.23], loop: [2.5, 2.5, 0], funnel: [2.7, 2.45, -.07], river: [4.6, 1.4, -.25], helix: [1.4, 2.6, 0], network: [2.5, 2.5, 0], rings: [2.7, 1.9, 0], squads: [2.75, 2.75, 0], steps: [2.8, 2.7, 0], scatter: [4, 3, 0] };
  const NAV = 69; let stage = null;
  const place = () => {
    const u = H / (2 * 5.2 * Math.tan(Math.PI / 8)), [w, h, o] = FIT[cur]; goal.wave = cur === 'river' ? 1 : 0;
    if (!bright || !stage) { goal.a = small ? .16 : .24; goal.x = small ? 0 : side * vw * .235; goal.y = 0; goal.s = small ? .85 : 1.3; return; }
    const t = stage.firstElementChild.getBoundingClientRect(), b = stage.getBoundingClientRect();
    if (small) {
      const top = stage.closest('header') ? t.top + scrollY : H / 2 - b.height / 2 + t.top - b.top, room = Math.max(0, top - NAV - 14), tight = room < 110;
      goal.s = tight ? vw / w : Math.min(vw / w * (cur === 'river' ? 1.6 : 1), room / u / h); goal.a = tight ? .25 : .85; goal.x = 0;
      goal.y = tight ? .4 : (H / 2 - NAV - 4 - room / 2) / u - o * goal.s;
    } else {
      const l = side > 0 ? t.right + 24 : 0, r = side > 0 ? W : t.left - 24; goal.a = 1;
      goal.s = Math.min(1.4, cur === 'river' ? 1.05 : (r - l) * .94 / u / w, (H - NAV) * .94 / u / h);
      const c = cur === 'river' ? l + 2.15 * goal.s * u : (l + r) / 2; goal.x = (c - W / 2) / u; goal.y = -NAV / 2 / u - o * goal.s;
    }
  };
  const size = () => { W = innerWidth; H = innerHeight; if (small && size.h && Math.abs(H - size.h) < 130 && W === size.w) return; size.h = H; size.w = W; R.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix(); vw = 2 * 5.2 * Math.tan(Math.PI / 8) * cam.aspect; place(); if (still) snap(); };
  const snap = () => { U.uM.value = 1; U.uA.value = goal.a; U.uWave.value = goal.wave; grp.position.set(goal.x, goal.y, 0); grp.scale.setScalar(goal.s); grp.rotation.set(tilt(), cur === 'emblem' ? 0 : .5, 0); dot(); R.render(scene, cam); };
  const tilt = () => cur === 'river' ? .38 : cur === 'steps' ? .3 : cur === 'network' ? .25 : 0;
  const flat = () => cur === 'emblem' || cur === 'loop' || cur === 'squads' || cur === 'river';
  addEventListener('resize', size); size();
  addEventListener('pointermove', e => { mx = e.clientX / W * 2 - 1; my = 1 - e.clientY / H * 2; if (e.pointerType !== 'touch') U.uP.value.set(mx * vw / 2, my * vw / 2 / cam.aspect); }, { passive: true });
  const clock = new T.Clock(); let last = 0;
  const frame = () => {
    const dt = Math.min(clock.getDelta(), .05), e = 1 - Math.exp(-dt * 3.2); last += dt; U.uT.value = last; U.uM.value = Math.min(1, U.uM.value + dt * .62);
    U.uA.value += (goal.a - U.uA.value) * e; U.uWave.value += (goal.wave - U.uWave.value) * e;
    grp.position.x += (goal.x - grp.position.x) * e; grp.position.y += (goal.y - grp.position.y) * e; grp.scale.setScalar(grp.scale.x + (goal.s - grp.scale.x) * e);
    spin += dt * .22; const ry = flat() ? Math.sin(last * .45) * .32 + mx * .25 : spin + mx * .3;
    const near = Math.round((grp.rotation.y - ry) / TAU) * TAU; grp.rotation.y += (ry + near - grp.rotation.y) * e; grp.rotation.x += (tilt() - my * .16 - grp.rotation.x) * e;
    dot(); R.render(scene, cam); requestAnimationFrame(frame);
  };
  if (still) snap(); else requestAnimationFrame(frame);
  document.fonts?.ready.then(() => { place(); if (still) snap(); });
  return (name, on, dir, el) => {
    bright = on; side = dir; stage = el;
    if (name !== cur) {
      const m = U.uM.value, f = from.array, t = to.array, s = geo.attributes.aSeed.array;
      for (let i = 0; i < N; i++) { let k = Math.min(1, Math.max(0, m * 1.6 - s[i] * .6)); k = k * k * (3 - 2 * k); for (let j = i * 3; j < i * 3 + 3; j++) f[j] += (t[j] - f[j]) * k; }
      t.set(get(name)); from.needsUpdate = to.needsUpdate = true; U.uM.value = 0; cur = name;
    }
    place(); if (still) snap();
  };
}
