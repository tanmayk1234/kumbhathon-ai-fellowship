// White stage: the calendar. 22 blocks, one a week, as tall as the hours of work. The arm lifts the week you point at.
import { T, V, clamp } from './live.js';
import { box, canvasTexture } from './robot.js';
import { mergeGeometries } from './vendor/BufferGeometryUtils.js';

const W = .3, STEP = .345, D = .46, N = 22, FWD = V(0, 0, 1), xOf = i => (i - (N - 1) / 2) * STEP;
export function weeksScene(S, weeks) { // weeks: [{ h: hours, c: css colour, dark: white digits }]
  const { bot, hand } = S, B = []; let want = 0, wave = 0, seen = false; const a = V();
  return {
    build(g) {
      const map = canvasTexture(1024, 384, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.textAlign = 'center'; c.textBaseline = 'middle'; weeks.forEach((k, i) => { const x = i % 8 * 128, y = Math.floor(i / 8) * 128; c.fillStyle = k.c; c.fillRect(x, y, 128, 128); c.fillStyle = k.dark ? '#fff' : '#000'; c.font = '800 82px "Anek Latin",sans-serif'; c.fillText(i + 1, x + 64, y + 70); }); });
      const mat = new T.MeshStandardMaterial({ map, vertexColors: true, roughness: .5 }), col = new T.Color();
      weeks.forEach((k, i) => {
        const h = .3 + (k.h - 2) / 10 * 1.3, b = box(W, h, D, .035), q = new T.PlaneGeometry(W * .8, W * .8).toNonIndexed(), n = b.attributes.position.count, cb = new Float32Array(n * 3), ub = b.attributes.uv; col.set(k.c); for (let j = 0; j < n; j++) { col.toArray(cb, j * 3); ub.setXY(j, .98, .05); }
        const u0 = i % 8 / 8, v1 = 1 - Math.floor(i / 8) / 3, uq = q.attributes.uv; for (let j = 0; j < uq.count; j++) uq.setXY(j, u0 + uq.getX(j) / 8, v1 - (1 - uq.getY(j)) / 3); q.translate(0, h / 2 - Math.min(h / 2, .2), D / 2 + .0015); q.setAttribute('color', new T.BufferAttribute(new Float32Array(uq.count * 3).fill(1), 3)); b.setAttribute('color', new T.BufferAttribute(cb, 3));
        const m = new T.Mesh(mergeGeometries([b, q]), mat); m.castShadow = m.receiveShadow = true; m.position.set(xOf(i), h / 2, 0); g.add(m); B.push({ m, h, y: 0, v: 0 });
      });
    },
    enter() { bot.root.position.set(0, 0, -1.5); bot.dress('#C9431C', '#F3F3F0'); bot.stiff = 2.1; bot.look('#ffffff'); hand.p.set(xOf(want), 2.6, 0); hand.d.copy(S.lean(hand.p)); hand.j.copy(FWD); bot.gapGoal = D / 2 + .05; bot.solve(hand.p, hand.d, hand.j); bot.snap(); if (!seen && !S.reduced) { seen = true; wave = .001; } },
    leave() { bot.stiff = 1.45; B.forEach(b => { b.y = b.v = 0; b.m.position.y = b.h / 2; }); },
    layout() { S.fit({ width: N * STEP + .25, height: 3.35, foot: 34, z: D / 2, eye: 3.0 }); const l = S.toScreen(V(xOf(-.5), 0, D / 2))[0], r = S.toScreen(V(xOf(N - .5), 0, D / 2))[0]; S.el.style.setProperty('--l', l + 'px'); S.el.style.setProperty('--r', S.w - r + 'px'); },
    idle(dt) {
      let i = want; if (wave) { wave += dt * 21; i = wave < N ? Math.floor(wave) : wave < 2 * N ? Math.floor(2 * N - wave) : want; i = clamp(i, 0, N - 1); if (i !== this.at) { this.at = i; S.fx?.('note', i); } if (wave >= 2 * N) wave = 0; }
      const b = B[i], x = xOf(i), dx = Math.abs(hand.p.x - x), near = dx < .1, top = b.h + b.y; let clear = 0; const lo = Math.min(hand.p.x, x), hi = Math.max(hand.p.x, x); B.forEach((o, n) => { const ox = xOf(n); if (ox > lo - .2 && ox < hi + .2) clear = Math.max(clear, o.h + o.y); });
      hand.p.x += (x - hand.p.x) * (1 - Math.exp(-dt * (near || hand.p.y > clear + .02 ? 15 : 6))); const y = near ? top - .09 : clear + .16; hand.p.y += (y - hand.p.y) * (1 - Math.exp(-dt * 18)); hand.p.z = 0; hand.d.lerp(S.lean(hand.p), Math.min(1, dt * 10)).normalize(); hand.j.copy(FWD);
      const held = near && Math.abs(hand.p.y - (top - .09)) < .12; bot.gapGoal = held ? D / 2 + .012 : D / 2 + .07; bot.look(held ? '#FFB414' : '#ffffff'); this.lift = held || (wave && near) ? i : -1;
    },
    after(dt) { B.forEach((b, n) => { const goal = n === this.lift ? .42 : 0; b.v += ((goal - b.y) * 190 - b.v * 17) * dt; b.y = Math.max(-.02, b.y + b.v * dt); b.m.position.y = b.h / 2 + Math.max(0, b.y); }); },
    show(i, loud) { if (i !== want) { want = i; wave = 0; if (loud) S.fx?.('note', i); } }, over() { return ''; },
    debug: { state: () => ({ want, x: +hand.p.x.toFixed(2), up: B.findIndex(b => b.y > .3) }) },
  };
}
