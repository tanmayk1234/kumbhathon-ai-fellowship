// Marigold stage: a message arrives on a card, the arm reads it and files it in one of four boxes.
import { T, V, DOWN, clamp, ease } from './live.js';
import { Kit, box, plate, plain, canvasTexture } from './robot.js';

const X = [-2.22, -.74, .74, 2.22], CW = 1.24, CH = .8, BIG = 1.42, FWD = V(0, 0, 1), INX = -1.3, INZ = 1.15;
const round = (w, h, r) => { const s = new T.Shape(); s.moveTo(-w / 2 + r, -h / 2); s.lineTo(w / 2 - r, -h / 2); s.quadraticCurveTo(w / 2, -h / 2, w / 2, -h / 2 + r); s.lineTo(w / 2, h / 2 - r); s.quadraticCurveTo(w / 2, h / 2, w / 2 - r, h / 2); s.lineTo(-w / 2 + r, h / 2); s.quadraticCurveTo(-w / 2, h / 2, -w / 2, h / 2 - r); s.lineTo(-w / 2, -h / 2 + r); s.quadraticCurveTo(-w / 2, -h / 2, -w / 2 + r, -h / 2); return s; };
const FONT = '"Anek Latin","Anek Devanagari",sans-serif';
export function wrap(g, text, width) { const out = []; let line = ''; for (const w of text.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (g.measureText(t).width > width && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; }

export function sortScene(S, names) {
  const { bot, hand } = S, filed = [[], [], [], []], queue = []; let g, busy = null, scan, cardGeo, blank = null, watchCard = null;
  const makeCard = text => { // one mesh per card, the message is printed on it; empty cards share a texture
    const mat = (!text && blank) || new T.MeshStandardMaterial({ roughness: .7, map: canvasTexture(768, 496, (c, w, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, w, h);
      if (text) { let size = 122, lines; do { size -= 6; c.font = `600 ${size}px ${FONT}`; lines = wrap(c, text, w - 92); } while (size > 34 && (lines.length * size * 1.22 > h - 76 || lines.some(l => c.measureText(l).width > w - 80))); c.fillStyle = '#000'; c.textBaseline = 'middle'; const lh = size * 1.22; lines.forEach((l, i) => c.fillText(l, 46, h / 2 + (i - (lines.length - 1) / 2) * lh)); }
      else { c.fillStyle = '#cfcfcb'; for (let i = 0; i < 3; i++) c.fillRect(48, 70 + i * 74, [560, 610, 330][i], 26); }
    }) }); if (!text) blank = mat;
    const m = new T.Mesh(cardGeo, mat); m.castShadow = m.receiveShadow = true; g.add(m); return m;
  };
  const trash = m => { g.remove(m); if (m.material !== blank) { m.material.map.dispose(); m.material.dispose(); } };
  // newest card stands at the front of its box, older ones move back
  const slot = (i, back) => V(X[i], CH / 2 + .13 + Math.min(back, 4) * .045, .2 - Math.min(back, 5) * .085);
  const settleIn = i => { while (filed[i].length > 5) trash(filed[i].shift()); };

  function* pickUp(m, z) { // take a card by its top edge
    const at = V(m.position.x, m.position.y + (CH / 2 - .09) * m.scale.x, m.position.z), over = at.clone(); over.y += .7; bot.gapGoal = .2;
    yield* S.glide(over, S.lean(over), FWD, { v: 6.4, lift: .15 }); yield* S.glide(at, S.lean(at), FWD, { v: 4, min: .22 }); yield* S.settle(.05, .4); bot.gapGoal = .034; yield* S.wait(.12); S.hold(m, CH / 2 - .09, { sizeTo: 1 });
    const up = V(at.x, 2.25, at.z * .7 + .1); yield* S.glide(up, S.lean(up), null, { v: 5.4 });
  }
  function* putIn(m, i) {
    const n = filed[i].length, s = slot(i, 0), over = V(s.x, 2.2, s.z + .05), to = V(s.x, s.y + CH / 2 - .09, s.z);
    yield* S.glide(over, S.lean(over), null, { v: 5.6, lift: .1 }); yield* S.settle(.12, .4); yield* S.glide(to, S.lean(to), null, { v: 3.8, min: .3 }); yield* S.settle(.04, .4);
    S.letGo(); m.scale.setScalar(1); m.position.copy(s); m.rotation.set(-.04, 0, ((n * 5) % 7 - 3) * .012); filed[i].push(m); bot.gapGoal = .2; yield* S.wait(.08); const up = V(s.x * .8, 2.3, .7); yield* S.glide(up, V(0, -.5, .8).normalize(), null, { v: 6 }); settleIn(i);
  }
  function* job(j) {
    busy = j; const m = j.m = makeCard(j.text); bot.look('#FFB414'); m.scale.setScalar(BIG); m.position.set(-S.w / S.perU, CH / 2 * BIG, INZ); watchCard = m;
    const x0 = Math.min(-5.5, m.position.x), track = dt => S.watch(m.position, dt, { near: 1.0, high: 2.25, k: 7 });
    for (let t = 0; t < .75;) { const dt = yield; t += dt; m.position.x = x0 + (INX - x0) * ease(clamp(t / .75, 0, 1)); m.rotation.z = Math.sin(clamp(t / .75, 0, 1) * Math.PI) * -.08; track(dt); }
    scan.visible = true; for (let t = 0; t < .85;) { const dt = yield; t += dt; scan.position.set(INX, CH * BIG * (1 - clamp(t / .8, 0, 1)), INZ + .04); track(dt); } scan.visible = false; j.read?.();
    yield* pickUp(m); yield* putIn(m, j.box); bot.look('#ffffff'); busy = null; j.box0 = j.box; j.done?.();
  }
  function* rehouse(j, i) { // the visitor said it was wrong: move the card
    bot.look('#FFB414'); const from = filed[j.box0], k = from.indexOf(j.m); if (k < 0) { j.moved?.(); return; } from.splice(k, 1); yield* pickUp(j.m); yield* putIn(j.m, i); j.box0 = i; bot.look('#ffffff'); j.moved?.();
  }

  return {
    build(group) {
      g = group; cardGeo = plate(round(CW, CH, .07), .04, .008, 5); { const p = cardGeo.attributes.position, uv = new Float32Array(p.count * 2); for (let i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / CW + .5; uv[i * 2 + 1] = p.getY(i) / CH + .5; } cardGeo.setAttribute('uv', new T.BufferAttribute(uv, 2)); }
      const white = plain('#ffffff'), black = plain('#0c0c0c');
      names.forEach((name, i) => {
        const mat = i === 3 ? black : white, W = 1.36, k = new Kit(); k.add(mat, box(W, .66, .05, .02), X[i], .33, .33).add(mat, box(W, .84, .05, .02), X[i], .42, -.33).add(mat, box(.05, .74, .66, .02), X[i] - W / 2 + .025, .37, 0).add(mat, box(.05, .74, .66, .02), X[i] + W / 2 - .025, .37, 0).add(mat, box(W, .05, .66, .02), X[i], .03, 0).to(g);
        const words = name.split(' '), lines = words.length > 1 ? [words.slice(0, -1).join(' '), words.at(-1)] : [name];
        const map = canvasTexture(544, 256, (c, w, h) => { c.fillStyle = i === 3 ? '#fff' : '#000'; c.textAlign = 'center'; c.textBaseline = 'middle'; const fs = lines.length > 1 ? 104 : 128; c.font = `800 ${fs}px ${FONT}`; c.fontStretch = 'expanded'; lines.forEach((l, n) => c.fillText(l, w / 2, h / 2 + 8 + (n - (lines.length - 1) / 2) * fs * .92, w - 40)); });
        const lab = new T.Mesh(new T.PlaneGeometry(1.3, .612), new T.MeshStandardMaterial({ map, transparent: true, roughness: .6 })); lab.position.set(X[i], .33, .3565); g.add(lab);
      });
      scan = new T.Mesh(new T.BoxGeometry(CW * BIG + .08, .026, .02), new T.MeshBasicMaterial({ color: '#C2421D', toneMapped: false })); scan.visible = false; g.add(scan);
      for (let i = 0; i < 4; i++) for (let n = 0; n < [2, 3, 1, 2][i]; n++) { const m = makeCard(''); m.position.copy(slot(i, [2, 3, 1, 2][i] - 1 - n)); m.rotation.set(-.04, 0, ((n * 5) % 7 - 3) * .012); filed[i].push(m); }
    },
    enter() { bot.root.position.set(0, 0, -1.75); bot.dress('#C9431C', '#F3F3F0'); bot.stiff = 1.45; bot.gapGoal = .2; hand.p.set(.8, 2.4, .7); hand.d.set(0, -.2, 1).normalize(); hand.j.set(1, 0, 0); bot.solve(hand.p, hand.d, hand.j); bot.snap(); },
    leave() { if (busy) { const j = busy; busy = null; scan.visible = false; const s = slot(j.box, 0); S.held = null; j.m.position.copy(s); j.m.rotation.set(-.04, 0, 0); j.m.scale.setScalar(1); filed[j.box].push(j.m); j.box0 = j.box; j.done?.(); } S.script = null; },
    layout() { S.fit({ width: 6.25, height: 3.75, foot: 34, z: .35, eye: 3.1 }); },
    before(dt) { filed.forEach((f, i) => f.forEach((m, n) => { const s = slot(i, f.length - 1 - n + (S.held && busy?.box === i ? 1 : 0)), k = Math.min(1, dt * 7); m.position.y += (s.y - m.position.y) * k; m.position.z += (s.z - m.position.z) * k; })); },
    idle(dt) {
      if (queue.length) { S.run(queue.shift()()); return; }
      bot.look('#ffffff'); const p = S.pointer, a = V(); if (p.inside && S.time - p.last < 6) S.onPlane(p.x, p.y, 1.6, a); else a.set((S.reduced ? 0 : 1) * Math.sin(S.time * .4) * 2.2, .6, 1.5); bot.gapGoal = .24; S.watch(a, dt, { k: 5 });
    },
    file(j) { queue.push(() => job(j)); }, move(j, i) { queue.push(() => rehouse(j, i)); }, busy: () => !!busy || queue.length > 0,
    debug: { filed, state: () => ({ filed: filed.map(f => f.length).join(','), busy: !!busy }) },
  };
}
