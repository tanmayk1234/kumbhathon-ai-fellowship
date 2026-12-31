// Marigold stage: the arm runs a test. Six message cards, four boxes, one card a second. Wrong ones turn red.
import { T, V, clamp } from './live.js';
import { Kit, box, plate, plain, canvasTexture } from './robot.js';

const X = [-2.22, -.74, .74, 2.22], UP = .6, CW = 1.24, CH = .8, FWD = V(0, 0, 1), IN = V(-.72, 0, 1.5);
const round = (w, h, r) => { const s = new T.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; };
const FONT = '"Anek Latin","Anek Devanagari",sans-serif';
const wrap = (g, text, width) => { const out = []; let line = ''; for (const w of text.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > width && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; };

export function sortScene(S, names) {
  const { bot, hand } = S, filed = [[], [], [], []], stack = [], away = []; let g, cardGeo, blank = null, running = false, nod = 0;
  const makeCard = text => { // one mesh per card, the message is printed on it; empty cards share a texture
    const mat = (!text && blank) || new T.MeshStandardMaterial({ roughness: .7, map: canvasTexture(640, 413, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      if (text) { let size = 104, lines; do { size -= 5; c.font = `600 ${size}px ${FONT}`; lines = wrap(c, text, w - 76); } while (size > 30 && (lines.length * size * 1.22 > h - 60 || lines.some(l => c.measureText(l).width > w - 66))); c.fillStyle = '#000'; c.textBaseline = 'middle'; const lh = size * 1.22; lines.forEach((l, i) => c.fillText(l, 38, h / 2 + (i - (lines.length - 1) / 2) * lh)); }
      else { c.fillStyle = '#cfcfcb'; for (let i = 0; i < 3; i++) c.fillRect(40, 58 + i * 62, [467, 508, 275][i], 22); }
    }) }); if (!text) blank = mat;
    const m = new T.Mesh(cardGeo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  const trash = m => { g.remove(m); if (m.material !== blank) { m.material.map.dispose(); m.material.dispose(); } };
  const slot = (i, back) => V(X[i], UP + CH / 2 + .13 + Math.min(back, 4) * .045, .2 - Math.min(back, 5) * .085); // newest card stands in front
  const place = k => V(IN.x + k * .012, CH / 2 + k * .03, IN.z - k * .075);

  function* exam(list, each, done) {
    running = true; bot.stiff = 2.5; bot.look('#FFB414'); filed.forEach(f => f.splice(0).forEach(m => away.push({ m, t: 0 }))); stack.splice(0).forEach(m => away.push({ m, t: 0 }));
    list.forEach((c, k) => { const m = makeCard(c.text), p = place(k); m.position.set(-8 - k * .3, p.y, p.z); stack.push(m); });
    for (let t = 0; t < .5;) { t += yield; S.watch(V(IN.x, .5, IN.z), .016, { near: 1, high: 2.5, k: 9 }); }
    for (let n = 0; n < list.length; n++) {
      const m = stack[0], c = list[n], at = V(IN.x, CH - .09, IN.z), over = V(IN.x, CH + .5, IN.z - .05), s = slot(c.to, 0), up = V((IN.x + s.x) / 2, 2.35, .9), hi = V(s.x, s.y + CH / 2 + .75, s.z + .05), to = V(s.x, s.y + CH / 2 - .09, s.z), f = { v: 13, min: .13 };
      bot.gapGoal = .16; yield* S.glide(over, S.lean(over), FWD, f); yield* S.glide(at, S.lean(at), FWD, f); yield* S.settle(.06, .3); stack.shift(); bot.gapGoal = .034; S.hold(m, CH / 2 - .09); S.fx?.('grip'); yield* S.wait(.05);
      yield* S.glide(up, S.lean(up), null, f); yield* S.glide(hi, S.lean(hi), null, f); yield* S.glide(to, S.lean(to), null, f); yield* S.settle(.06, .3);
      S.letGo(); m.position.copy(s); m.rotation.set(-.04, 0, ((n * 5) % 7 - 3) * .012); filed[c.to].push(m); bot.gapGoal = .16; S.fx?.(c.ok ? 'yes' : 'no'); if (!c.ok) m.material.color.set('#FF7B5E'); each(n); yield* S.wait(.04); yield* S.glide(hi, S.lean(hi), null, f);
    }
    bot.stiff = 1.45; bot.look('#ffffff'); running = false; done();
  }

  return {
    build(group) {
      g = group; cardGeo = plate(round(CW, CH, .07), .04, .008, 5); { const p = cardGeo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / CW + .5; uv[i * 2 + 1] = p.getY(i) / CH + .5; } cardGeo.setAttribute('uv', new T.BufferAttribute(uv, 2)); }
      const white = plain('#ffffff'), black = plain('#0c0c0c'); new Kit().add(plain('#FFB414'), box(6.25, UP, 1.05, .05), 0, UP / 2).to(g);
      names.forEach((name, i) => {
        const mat = i === 3 ? black : white, W = 1.36, k = new Kit(), y = UP; k.add(mat, box(W, .66, .05, .02), X[i], y + .33, .33).add(mat, box(W, .84, .05, .02), X[i], y + .42, -.33).add(mat, box(.05, .74, .66, .02), X[i] - W / 2 + .025, y + .37, 0).add(mat, box(.05, .74, .66, .02), X[i] + W / 2 - .025, y + .37, 0).add(mat, box(W, .05, .66, .02), X[i], y + .03, 0).to(g);
        const words = name.split(' '), lines = words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)] : [name];
        const map = canvasTexture(544, 256, (c, w, h) => { c.fillStyle = i === 3 ? '#fff' : '#000'; c.textAlign = 'center'; c.textBaseline = 'middle'; const fs = lines.length > 1 ? 104 : 128; c.font = `800 ${fs}px ${FONT}`; c.fontStretch = 'expanded'; lines.forEach((l, n) => c.fillText(l, w / 2, h / 2 + 8 + (n - (lines.length - 1) / 2) * fs * .92, w - 40)); });
        const lab = new T.Mesh(new T.PlaneGeometry(1.3, .612), new T.MeshStandardMaterial({ map, transparent: true, roughness: .6 })); lab.position.set(X[i], y + .33, .3565); g.add(lab);
      });
      for (let i = 0; i < 4; i++) for (let n = 0, c = [2, 3, 1, 2][i]; n < c; n++) { const m = makeCard(''); m.position.copy(slot(i, c - 1 - n)); m.rotation.set(-.04, 0, ((n * 5) % 7 - 3) * .012); filed[i].push(m); }
    },
    enter() { bot.root.position.set(0, 0, -1.75); bot.dress('#C9431C', '#F3F3F0'); bot.stiff = 1.45; bot.gapGoal = .2; hand.p.set(.8, 2.6, .7); hand.d.set(0, -.2, 1).normalize(); hand.j.set(1, 0, 0); bot.solve(hand.p, hand.d, hand.j); bot.snap(); if (this.next) { const n = this.next; this.next = null; S.run(exam(...n)); } },
    leave() { if (running) { this.next = this.args; running = false; } S.script = null; if (S.held) { const m = S.letGo(); trash(m); } },
    layout() { S.fit({ width: 6.35, height: 4.15, foot: 56, z: .6, eye: 3.2 }); },
    before(dt) {
      const k = Math.min(1, dt * 14); stack.forEach((m, n) => { const p = place(n); m.position.lerp(p, k); });
      filed.forEach((f, i) => f.forEach((m, n) => { const s = slot(i, f.length - 1 - n), q = Math.min(1, dt * 9); m.position.y += (s.y - m.position.y) * q; m.position.z += (s.z - m.position.z) * q; }));
      for (let i = away.length; i--;) { const o = away[i]; o.t += dt * 3.2; o.m.position.y += dt * 3; o.m.scale.setScalar(Math.max(.001, 1 - o.t)); if (o.t >= 1) { trash(o.m); away.splice(i, 1); } }
    },
    idle(dt) { const p = S.pointer, a = V(); nod = Math.max(0, nod - dt * 2.2); if (p.inside && S.time - p.last < 6) S.onPlane(p.x, p.y, 1.6, a); else a.set((S.reduced ? 0 : 1) * Math.sin(S.time * .4) * 2.2, .8, 2); bot.gapGoal = .24; S.watch(a, dt, { k: 5 }); if (nod) hand.d.y -= Math.sin(nod * Math.PI * 2) * .09; },
    test(list, each, done) { this.args = [list, each, done]; if (S.now === this) S.run(exam(list, each, done)); else this.next = this.args; }, nod() { nod = 1; S.fx?.('yes'); }, busy: () => running,
    debug: { filed, state: () => ({ filed: filed.map(f => f.length).join(','), running, left: stack.length }) },
  };
}
