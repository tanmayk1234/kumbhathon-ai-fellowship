// Marigold stage: an office run by five small agents. The big arm lowers a message over the wall and they work it out together.
import { T, V, clamp } from './live.js';
import { Kit, box, drum, plate, tube, plain, canvasTexture } from './robot.js';
import { makeCrew, HUE, rnd, lerp } from './crew.js';

const PI = Math.PI, PACE = 1.12, FONT = '"Anek Latin","Anek Devanagari",sans-serif', FLOOR = '#99341C';
const TABLE = { x0: -1, x1: 1, z0: .1, z1: .62, y: .37 }, STOOL = { x: -1.34, y: .27, z: .36, yaw: PI * .35, ox: -.02, oz: -.36 }, BIN = [-1.86, .9], MAT = [-2.35, .85], BOARD = { x: -1.45, y: .64, w: 1.3, h: .6 }, SHELF = { x0: 1, x1: 2.7, z: -1.32 }, HOME = [-.9, -2.5], LINE = { x0: .15, x1: 3.45, y: 2.08, z: -1.86 };
const POST = { plan: [-.52, -.98], shelf: [1.82, -.86], check: [1.34, .37], tea: [2.62, .98] };
const BLOCKS = [[TABLE.x0, TABLE.z0, TABLE.x1, TABLE.z1], [-1.48, .22, -1.2, .5], [SHELF.x0, -1.5, SHELF.x1, -1.14], [2.7, .18, 3.2, .72], [BIN[0] - .13, BIN[1] - .13, BIN[0] + .13, BIN[1] + .13], [-3.3, -1.6, -2.72, -1.0]];

const rounded = (w, h, r, S = T.Shape) => { const s = new S(), x = w / 2, y = h / 2; s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.absarc(x - r, -y + r, r, -PI / 2, 0); s.lineTo(x, y - r); s.absarc(x - r, y - r, r, 0, PI / 2); s.lineTo(-x + r, y); s.absarc(-x + r, y - r, r, PI / 2, PI); s.lineTo(-x, -y + r); s.absarc(-x + r, -y + r, r, PI, PI * 1.5); return s; };
const lathe = (pts, n = 32) => new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n);

export function officeScene(S, { jobs, on = () => { } }) {
  const { bot, hand } = S, m = Object.fromEntries(Object.entries({ ...HUE, floor: FLOOR, line: '#7E2813', band: '#C6DFB4', wood: '#B77B43', leaf: '#2F7A3B', deep: '#F08A00' }).map(([k, c]) => [k, plain(c)]));
  let g, crew, blades, fan, cat = {}, clock = [], roll, main = null, now = null, queue = [], auto = jobs.slice(), rest = 0, quake = 0, grabbed = null, marching = false, started = false; const camP = V(), focus = V(-1, 0, .5), aim = V(), props = new Set(), done = [], hung = [], says = new Map(), arm = { low: false, free: false };

  const room = () => {
    const k = new Kit(), W = 6.7, back = -1.66;
    k.add(m.floor, plate(rounded(W, 3.5, .22), .16, .03, 10), 0, -.08, .06, -PI / 2);
    for (const [x, z, w, d] of [[0, 1.58, 6.2, .028], [0, -1.45, 6.2, .028]]) k.add(m.line, box(w, .006, d, .002), x, .001, z); for (const x of [-3.1, 3.1]) k.add(m.line, box(.028, .006, 3.03, .002), x, .001, .065);
    const wall = new T.Shape(); wall.moveTo(-W / 2, 0); wall.lineTo(W / 2, 0); wall.lineTo(W / 2, 1.08); wall.lineTo(-W / 2, 1.08); wall.closePath(); const hole = (x, y, w, h) => { const p = new T.Path(); p.moveTo(x, y); p.lineTo(x, y + h); p.lineTo(x + w, y + h); p.lineTo(x + w, y); p.closePath(); wall.holes.push(p); }; hole(-3.02, .46, .66, .44);
    k.add(m.white, plate(wall, .1, .012, 4), 0, 0, back).add(m.band, box(W - .04, .4, .012, .004), 0, .2, back + .055); k.add(m.sky, box(.7, .48, .02, .005), -2.69, .68, back - .03).add(m.white, box(.025, .46, .04, .006), -2.69, .68, back + .02).add(m.white, box(.68, .025, .04, .006), -2.69, .68, back + .02);
    const side = new T.Shape(); side.moveTo(0, 0); side.lineTo(2.35, 0); side.lineTo(2.35, .17); side.quadraticCurveTo(2.3, .2, 2.2, .22); side.lineTo(.62, 1.08); side.lineTo(0, 1.08); side.closePath();
    for (const x of [-1, 1]) { k.add(m.white, plate(side, .1, .012, 6), x * (W / 2 - .05), 0, back + .02, 0, -PI / 2); const b = new T.Shape(); b.moveTo(.03, 0); b.lineTo(2.32, 0); b.lineTo(2.32, .16); b.lineTo(1.86, .4); b.lineTo(.03, .4); b.closePath(); k.add(m.band, plate(b, .012, .002, 2), x * (W / 2 - .106), 0, back + .02, 0, -PI / 2); }
    // the board
    k.add(m.wood, box(BOARD.w + .07, BOARD.h + .07, .03, .012), BOARD.x, BOARD.y, back + .07).add(m.black, box(BOARD.w, BOARD.h, .03, .006), BOARD.x, BOARD.y, back + .078);
    // shelves full of folders
    const D = .34, sz = SHELF.z, cols = ['clay', 'sky', 'gold', 'pista', 'white', 'sky', 'clay', 'gold']; for (const x of [SHELF.x0 + .02, (SHELF.x0 + SHELF.x1) / 2, SHELF.x1 - .02]) k.add(m.black, box(.04, 1.2, D, .008), x, .6, sz); for (const y of [.05, .43, .81, 1.19]) k.add(m.black, box(SHELF.x1 - SHELF.x0, .035, D, .008), (SHELF.x0 + SHELF.x1) / 2, y, sz);
    let n = 0; for (const y of [.07, .45, .83]) for (const x0 of [SHELF.x0 + .05, (SHELF.x0 + SHELF.x1) / 2 + .03]) for (let x = x0; x < x0 + .72;) { const w = [.062, .085, .07, .1][n * 7 % 4], h = [.26, .29, .24, .28][n * 5 % 4], c = cols[(n * 3 + (n >> 2)) % 8]; if (n++ % 9 === 6) { x += .09; continue; } k.add(m[c], box(w - .008, h, .26, .008), x + w / 2, y + h / 2, sz + .02, 0, 0, n % 9 === 7 ? -.16 : 0).add(m[c === 'white' ? 'clay' : 'white'], box(w - .03, .06, .008, .002), x + w / 2, y + h * .62, sz + .151, 0, 0, n % 9 === 7 ? -.16 : 0); x += w; }
    // the long table
    const tw = TABLE.x1 - TABLE.x0, td = TABLE.z1 - TABLE.z0, tz = (TABLE.z0 + TABLE.z1) / 2; k.add(m.sky, box(tw, .05, td, .02), 0, TABLE.y - .025, tz); for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(m.black, tube(.022, TABLE.y - .04, 14), x * (tw / 2 - .07), (TABLE.y - .04) / 2, tz + z * (td / 2 - .06));
    k.add(m.black, drum(.085, .022, .008, 28), .06, TABLE.y, .24).add(m.black, tube(.011, .3, 10), .06, TABLE.y + .16, .24, 0, 0, .12).add(m.black, tube(.011, .2, 10), .115, TABLE.y + .33, .3, .9, 0, -.5).add(m.gold, lathe([[.03, .07], [.05, .06], [.105, 0], [.098, 0], [.045, .05], [0, .056]], 28), .16, TABLE.y + .29, .37, .28, 0, 0);
    // typewriter
    k.add(m.black, box(.33, .09, .3, .03), -.72, TABLE.y + .045, .36, 0, PI * .35).add(m.clay, box(.3, .07, .13, .03), -.655, TABLE.y + .115, .345, 0, PI * .35); for (let r = 0; r < 3; r++) for (let c = 0; c < 6; c++) { const a = PI * .35, u = (c - 2.5) * .044, v = -.115 + r * .042; k.add(m.white, drum(.0155, .016, .004, 10), -.72 + Math.cos(a) * u + Math.sin(a) * v, TABLE.y + .09 + (2 - r) * -.0, .36 - Math.sin(a) * u + Math.cos(a) * v); }
    k.add(m.black, drum(.06, .02, .006, 24), .55, TABLE.y, .5).add(m.clay, drum(.05, .008, .003, 24), .55, TABLE.y + .018, .5); // ink pad
    k.add(m.black, drum(.15, .035, .012, 32), STOOL.x, STOOL.y - .035, STOOL.z).add(m.gold, drum(.145, .03, .012, 32), STOOL.x, STOOL.y - .018, STOOL.z).add(m.steel, tube(.02, STOOL.y - .04, 12), STOOL.x, (STOOL.y - .04) / 2, STOOL.z).add(m.black, drum(.12, .02, .008, 28), STOOL.x, 0, STOOL.z);
    k.add(m.steel, lathe([[0, .008], [.098, .008], [.122, .26], [.13, .26], [.104, 0], [0, 0]], 28), BIN[0], 0, BIN[1]);
    // tea corner
    k.add(m.wood, box(.5, .035, .54, .012), 2.95, .3, .45); for (const x of [-1, 1]) for (const z of [-1, 1]) k.add(m.wood, tube(.016, .29, 10), 2.95 + x * .2, .145, .45 + z * .22); k.add(m.steel, lathe([[0, 0], [.085, 0], [.095, .02], [.09, .1], [.05, .14], [.045, .15], [0, .155]], 28), 3.0, .318, .32).add(m.black, new T.SphereGeometry(.016, 12, 8), 3.0, .483, .32).add(m.black, new T.TorusGeometry(.075, .011, 8, 24, PI), 3.0, .43, .32, 0, PI / 2).add(m.steel, new T.CylinderGeometry(.012, .02, .1, 10), 2.9, .4, .32, 0, 0, .9);
    // a marigold in a pot
    k.add(m.clay, lathe([[0, 0], [.12, 0], [.165, .24], [.18, .245], [.18, .285], [.155, .285], [.15, .26], [0, .26]], 28), -3.0, 0, -1.27); const petal = new T.SphereGeometry(.05, 7, 5); petal.scale(1, .45, 1.2); for (const [x, y, z, r] of [[-3.05, .62, -1.25, .11], [-2.9, .5, -1.16, .085], [-3.08, .47, -1.13, .08]]) { k.add(m.leaf, tube(.012, y - .24, 8), (x - 3) / 2 + .0, (y + .22) / 2, (z - 1.27) / 2, 0, 0, (x + 3) * -.6); k.add(m.deep, new T.SphereGeometry(r * .8, 14, 10), x, y, z); for (let i = 0; i < 26; i++) { const yy = 1 - (i + .5) / 26 * 1.5, q = Math.sqrt(1 - yy * yy), a = i * 2.4; k.add(i % 3 ? m.gold : m.deep, petal, x + Math.cos(a) * q * r, y + yy * r * .8, z + Math.sin(a) * q * r, -Math.asin(yy) * Math.sin(a), 0, 0, r / .11); } }
    for (const [x, z, a] of [[-2.86, -1.2, .7], [-3.12, -1.2, 2.4], [-3.0, -1.08, 1.6], [-2.93, -1.35, 4]]) k.add(m.leaf, (() => { const s = new T.SphereGeometry(.09, 10, 6); s.scale(1.5, .14, .55); return s; })(), x, .33, z, 0, a, .35);
    // washing line for finished answers
    for (const x of [LINE.x0, LINE.x1]) k.add(m.black, tube(.022, LINE.y + .02, 12), x, LINE.y / 2, LINE.z).add(m.gold, new T.SphereGeometry(.045, 16, 12), x, LINE.y + .03, LINE.z);
    k.to(g);
    const rope = new T.Mesh(new T.TubeGeometry(new T.QuadraticBezierCurve3(V(LINE.x0, LINE.y - .02, LINE.z), V((LINE.x0 + LINE.x1) / 2, LINE.y - .16, LINE.z), V(LINE.x1, LINE.y - .02, LINE.z)), 30, .008, 6), new T.MeshStandardMaterial({ color: HUE.black })); g.add(rope);

    const print = (w, h, W, H, draw, o = {}) => new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: canvasTexture(W, H, draw), roughness: .8, transparent: true, ...o }));
    const mat = print(.86, .56, 430, 280, (c, w, h) => { c.fillStyle = '#FFB81C'; c.beginPath(); c.roundRect(0, 0, w, h, 34); c.fill(); c.fillStyle = '#000'; c.font = `800 190px ${FONT}`; c.fontStretch = 'expanded'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('IN', w / 2, h / 2 + 14); }); mat.rotation.x = -PI / 2; mat.position.set(MAT[0], .004, MAT[1]); mat.receiveShadow = true; g.add(mat);
    const head = print(BOARD.w, .13, 780, 78, (c, w, h) => { c.fillStyle = '#fff'; c.font = `700 52px ${FONT}`; c.textBaseline = 'middle'; ['To do', 'Doing', 'Done'].forEach((t, i) => c.fillText(t, 22 + i * w / 3, h / 2 + 4)); }); head.position.set(BOARD.x, BOARD.y + .22, back + .0945); g.add(head);
    const rule = new Kit(); for (const x of [-1, 1]) rule.add(m.steel, box(.006, .5, .004, .001), BOARD.x + x * BOARD.w / 6, BOARD.y - .02, back + .094); rule.to(g);

    // clock with the real time in Nashik
    const cl = new T.Group(); cl.position.set(.3, .74, back + .07); new Kit().add(m.black, drum(.17, .035, .01, 40), 0, 0, 0, PI / 2).add(m.white, drum(.145, .012, .004, 40), 0, 0, .03, PI / 2).to(cl); for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2, t = new T.Mesh(new T.BoxGeometry(.01, i % 3 ? .018 : .034, .004), m.black); t.position.set(Math.sin(a) * .118, Math.cos(a) * .118, .044); t.rotation.z = -a; cl.add(t); }
    clock = [[.02, .075], [.014, .108]].map(([w, l]) => { const p = new T.Group(), b = new T.Mesh(new T.BoxGeometry(w, l, .006), m.black); b.position.y = l / 2 - .012; p.position.z = .05; p.add(b); cl.add(p); return p; }); g.add(cl);

    // pedestal fan that looks left and right
    fan = new T.Group(); fan.position.set(.62, .74, -1.33); new Kit().add(m.black, drum(.13, .03, .012, 28), .62, 0, -1.33).add(m.steel, tube(.016, .7, 12), .62, .36, -1.33).to(g); const cage = new Kit(); for (const r of [.19, .14, .09]) cage.add(m.steel, new T.TorusGeometry(r, .0055, 6, 40), 0, 0, .1); for (let i = 0; i < 10; i++) { const a = i / 10 * PI * 2; cage.add(m.steel, tube(.004, .17, 5), Math.cos(a) * .105, Math.sin(a) * .105, .1, 0, 0, a - PI / 2); } cage.add(m.steel, new T.TorusGeometry(.19, .007, 6, 40), 0, 0, .02).add(m.black, drum(.055, .13, .02, 24), 0, 0, -.1, PI / 2).to(fan);
    blades = new T.Group(); const bl = new Kit(); for (let i = 0; i < 3; i++) { const s = new T.SphereGeometry(.09, 12, 8); s.scale(.62, 1, .1); const a = i / 3 * PI * 2; bl.add(m.sky, s, -Math.sin(a) * .09, Math.cos(a) * .09, 0, .0, .35, a); } bl.add(m.clay, drum(.032, .03, .01, 20), 0, 0, -.01, PI / 2).to(blades); blades.position.z = .06; fan.add(blades); g.add(fan);
  };

  // ---- the cat, asleep on the shelf -----------------------------------------------------------------------------
  const makeCat = () => {
    const c = cat.g = new T.Group(), ball = (rx, ry, rz) => { const s = new T.SphereGeometry(1, 24, 16); s.scale(rx, ry, rz); return s; }; c.position.set(2.24, 1.208, -1.3); c.rotation.y = -.35; g.add(c);
    cat.body = new T.Group(); new Kit().add(m.white, ball(.17, .105, .115), 0, .085).add(m.gold, ball(.09, .06, .1), .07, .135, -.012).add(m.black, ball(.055, .035, .07), -.055, .168, -.03).add(m.white, ball(.042, .022, .05), -.13, .02, .075).add(m.white, ball(.042, .022, .05), -.06, .02, .1).to(cat.body); c.add(cat.body);
    cat.head = new T.Group(); cat.head.position.set(-.15, .13, .05); const ear = new T.ConeGeometry(.034, .06, 4); new Kit().add(m.white, ball(.078, .066, .068), 0, 0).add(m.gold, ear, -.045, .065, 0, 0, .7, .2).add(m.black, ear, .045, .065, 0, 0, .7, -.2).add(m.clay, ball(.01, .007, .008), 0, -.008, .068).to(cat.head); c.add(cat.head);
    cat.shut = new T.Group(); cat.open = new T.Group(); const kS = new Kit(), kO = new Kit(); for (const s of [-1, 1]) { kS.add(m.black, new T.TorusGeometry(.017, .0042, 6, 14, PI), s * .032, .018, .063, 0, s * .3, PI); kO.add(m.leaf, ball(.017, .019, .008), s * .032, .016, .062).add(m.black, ball(.006, .016, .006), s * .032, .016, .068); } kS.to(cat.shut); kO.to(cat.open); cat.open.visible = false; cat.head.add(cat.shut, cat.open);
    cat.tail = []; let p = new T.Group(); p.position.set(.15, .05, .02); c.add(p); for (let n = 0; n < 7; n++) { new Kit().add(n > 4 ? m.black : m.white, new T.CapsuleGeometry(.021 - n * .0012, .032, 4, 10), 0, .016).to(p); cat.tail.push(p); const q = new T.Group(); q.position.y = .036; p.add(q); p = q; } cat.up = 0; cat.flick = 2;
  };
  const wake = (t = 1.4) => { cat.up = Math.max(cat.up, t); };
  const catLife = dt => { // breathes, flicks its tail, wakes up for noise and for anything dangling
    cat.up = Math.max(0, cat.up - dt); cat.flick -= dt; if (cat.flick < -.7) cat.flick = rnd(1.5, 5); const f = cat.flick < 0 ? Math.sin(-cat.flick / .7 * PI * 2) : 0, a = cat.up > 0; cat.body.scale.y = 1 + Math.sin(S.time * 1.7) * .035; cat.open.visible = a; cat.shut.visible = !a; const k = 1 - Math.exp(-dt * 9); cat.head.position.y += ((a ? .19 : .105) - cat.head.position.y) * k; cat.head.rotation.z += ((a ? 0 : .22) - cat.head.rotation.z) * k; let y = 0, x = a ? -.1 : .25; if (a) { S.tip(); aim.copy(S.tip()).sub(cat.g.position); y = clamp(Math.atan2(aim.x, aim.z) + .35, -1.1, 1.1); x = -clamp(aim.y * .35, -.3, .7); } cat.head.rotation.y += (y - cat.head.rotation.y) * k; cat.head.rotation.x += (x - cat.head.rotation.x) * k;
    cat.tail.forEach((t, n) => { t.rotation.z = n ? .22 + f * .22 * (n / 6) + Math.sin(S.time * 1.3 - n * .5) * .05 + (a ? -.18 : 0) : -1.75 + (a ? .9 : 0); });
  };

  // ---- paper ---------------------------------------------------------------------------------------------
  const wrapText = (c, text, width) => { const out = []; let line = ''; for (const w of text.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (c.measureText(t).width > width && line) { out.push(line); line = w; } else line = t; } if (line) out.push(line); return out; };
  const fitText = (c, text, x, y, w, h, max, weight) => { let size = max, lines; do { size -= 3; c.font = `${weight} ${size}px ${FONT}`; lines = wrapText(c, text, w); } while (size > 24 && (lines.length * size * 1.16 > h || lines.some(l => c.measureText(l).width > w))); c.textBaseline = 'top'; lines.forEach((l, n) => c.fillText(l, x, y + n * size * 1.16)); return lines.length * size * 1.16; };
  const paper = (w, h, W, draw, col = 'white') => { const o = new T.Group(); new Kit().add(m[col], plate(rounded(w, h, .02), .014, .004, 4)).to(o); const map = canvasTexture(W, Math.round(W * h / w), draw), f = new T.Mesh(new T.PlaneGeometry(w - .012, h - .012), new T.MeshStandardMaterial({ map, roughness: .8 })); f.position.z = .0085; f.receiveShadow = true; o.add(f); o.userData = { w, h, map }; g.add(o); props.add(o); return o; };
  const bin = o => { if (!props.delete(o)) return; g.remove(o); o.traverse(x => { if (x.isMesh && x.material.map) { x.material.map.dispose(); x.material.dispose(); } }); };
  const slipOf = J => paper(.78, .5, 624, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#C2421D'; c.fillRect(0, 0, w, 58); c.fillStyle = '#fff'; c.font = `700 36px ${FONT}`; c.textBaseline = 'middle'; c.fillText('New message', 28, 33); c.fillStyle = '#000'; fitText(c, J.msg, 28, 92, w - 56, h - 120, 84, 650); });
  const draftOf = () => paper(.24, .31, 192, (c, w, h) => { c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#222'; for (let n = 0; n < 7; n++) c.fillRect(20, 30 + n * 30, [150, 140, 152, 96, 148, 130, 70][n], 11); });
  const cardOf = J => paper(1.56, .86, 1040, (c, w, h) => {
    c.fillStyle = '#fff'; c.fillRect(0, 0, w, h); c.fillStyle = '#000'; fitText(c, J.answer, 48, 46, w - 96, h - 170, 122, 780);
    c.save(); c.translate(w - (J.own ? 178 : 118), h - 84); c.rotate(-.16); c.strokeStyle = c.fillStyle = '#C2421D'; c.lineWidth = 9; c.beginPath(); c.roundRect(J.own ? -140 : -80, -50, J.own ? 280 : 160, 100, 18); c.stroke(); c.font = `800 72px ${FONT}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(J.own ? 'OPEN' : 'OK', 0, 7); c.restore();
  });
  const folder = new T.Group(), stamp = new T.Group(), ball = new T.Group(), cup = new T.Group();
  const kits = () => {
    new Kit().add(m.gold, box(.27, .34, .012, .005), 0, 0, -.016).add(m.white, box(.245, .31, .02, .004), .004, 0).add(m.gold, box(.27, .34, .012, .005), 0, 0, .016).add(m.gold, box(.09, .03, .012, .004), -.07, .18, -.016).add(m.white, box(.13, .07, .006, .002), 0, .05, .024).to(folder); folder.userData = { w: .27, h: .34 };
    new Kit().add(m.wood, lathe([[0, .13], [.028, .125], [.034, .1], [.02, .07], [.018, .035], [0, .035]], 20), 0, 0).add(m.black, box(.12, .035, .085, .008), 0, .018).add(m.clay, box(.108, .01, .074, .003), 0, -.002).to(stamp); stamp.userData = { w: .1, up: -.09, out: .02 };
    const b = new T.IcosahedronGeometry(.062, 1), p = b.attributes.position; for (let n = 0; n < p.count; n++) { const k = .82 + .34 * Math.abs(Math.sin(p.getX(n) * 90 + p.getY(n) * 70 + p.getZ(n) * 110)); p.setXYZ(n, p.getX(n) * k, p.getY(n) * k, p.getZ(n) * k); } b.computeVertexNormals(); const bm = new T.Mesh(b, new T.MeshStandardMaterial({ color: '#F8F8F5', roughness: .9, flatShading: true })); bm.castShadow = true; ball.add(bm);
    new Kit().add(plain('#A8551F'), drum(.026, .045, .004, 18), 0, .006).add(m.white, drum(.031, .008, .003, 18), 0, 0).to(cup); const gl = new T.Mesh(new T.CylinderGeometry(.034, .028, .075, 18, 1, true), new T.MeshStandardMaterial({ color: '#dff1ff', transparent: true, opacity: .4, roughness: .05 })); gl.position.y = .038; cup.add(gl); cup.userData = { w: .06, up: -.02, out: .03 };
    for (const o of [folder, stamp, ball, cup]) { o.visible = false; g.add(o); } stamp.visible = true; stamp.position.set(.8, TABLE.y, .36); roll = new T.Group(); new Kit().add(m.white, box(.22, .2, .008, .003), 0, .1).to(roll); g.add(roll); roll.rotation.set(-.35, PI * .35 + PI, 0, 'YXZ'); roll.position.set(-.6, TABLE.y + .1, .33); roll.scale.y = .1;
  };

  // ---- talking --------------------------------------------------------------------------------------------
  const say = (r, text, t = 1.7) => { r.talk = Math.min(t * .8, .3 + text.length * .03); let b = says.get(r); if (!b) { b = document.createElement('span'); says.set(r, b); } b.textContent = text; b.till = S.time + t; b.w = 0; S.el?.querySelector('.says')?.append(b); if (r !== cat) focus.set(r.x, 0, r.z); S.fx?.('talk', r.i ?? 6); };
  const bubbles = () => { // keep each bubble over its robot, inside the picture and off the others
    const put = []; for (const [r, b] of says) { if (S.time > b.till) { b.remove(); says.delete(r); continue; } if (!b.w) { b.w = b.offsetWidth; b.h = b.offsetHeight; } const [x, y] = S.toScreen(r === cat ? aim.set(2.12, 1.52, -1.25) : crew.top(r, aim)), l = clamp(x - b.w / 2, 8, S.w - b.w - 8); put.push([y, l, b, x]); }
    put.sort((a, b) => b[0] - a[0]); const at = []; for (const [y0, l, b, x] of put) { let y = Math.max(b.h + 6, y0); for (const o of at) if (l < o.r + 4 && l + b.w > o.l - 4 && y > o.t - 4 && y - b.h < o.b) y = o.t - 8; at.push({ l, r: l + b.w, t: y - b.h, b: y }); b.style.transform = `translate(${l.toFixed(1)}px,${(y - b.h).toFixed(1)}px)`; b.style.setProperty('--t', clamp(x - l, 16, b.w - 16).toFixed(0) + 'px'); }
  };

  // ---- the big arm --------------------------------------------------------------------------------------------
  const FWD = V(0, 0, 1);
  function* bring(slip) { // a message comes over the wall
    bot.look('#FFB414'); const hide = V(-2.0, .95, -2.25), over = V(MAT[0] + .15, 2.35, -.55), low = V(MAT[0] + .05, 1.62, MAT[1] - .06); bot.gapGoal = .2; yield* S.glide(hide, S.lean(hide), FWD, { v: 8, lift: .35 }); slip.position.copy(S.tip()); slip.position.y -= .25; slip.visible = true; S.hold(slip, .24, { mix: 1 }); bot.gapGoal = .034; S.fx?.('grip'); yield* S.wait(.12);
    yield* S.glide(over, S.lean(over), null, { v: 6.6, lift: .3 }); yield* S.glide(low, S.lean(low), null, { v: 5 }); yield* S.settle(.06, .4); arm.low = true; while (!arm.free) yield; S.letGo(); bot.gapGoal = .16; bot.look('#ffffff'); yield* S.wait(.12); const off = V(-1.5, 2.6, -.5); yield* S.glide(off, S.lean(off), null, { v: 5 });
  }
  const slot = n => V(LINE.x0 + .64 + n * 1.01, LINE.y - .13 + Math.abs(n - 1) * .035, LINE.z + .03);
  function* hang(card) { // the finished answer goes on the line
    const n = done.length % 3, old = hung[n]; done.push(card); bot.look('#FFB414'); const H = card.userData.h / 2 - .05, top = V(0, H, 0).applyMatrix4(card.matrixWorld), over = top.clone(); over.y += .5; over.z -= .1; bot.gapGoal = .16; yield* S.glide(over, S.lean(over), FWD, { v: 7, lift: .3 }); yield* S.glide(top, S.lean(top), FWD, { v: 4, min: .2 }); yield* S.settle(.06, .4); bot.gapGoal = .034; S.hold(card, H); S.fx?.('grip'); arm.free = true; yield* S.wait(.1);
    wake(4); const p = slot(n), up = V(.6, 2.75, -.2), hi = p.clone(); hi.y += .22; hi.z += .12; S.held.sizeTo = .62; if (old) old.fall = .001; yield* S.glide(up, S.lean(up), null, { v: 5 }); yield* S.glide(hi, S.lean(hi), null, { v: 5 }); yield* S.glide(p, S.lean(p), null, { v: 3 }); yield* S.settle(.05, .4);
    S.letGo(); card.scale.setScalar(.62); card.quaternion.identity(); card.position.set(p.x, p.y - H * .62, p.z); hung[n] = { card, y: p.y, t: 0 }; S.fx?.('place'); bot.gapGoal = .16; yield* S.wait(.1); yield* S.glide(hi, S.lean(hi), null, { v: 5 }); bot.look('#ffffff');
  }

  // ---- one message, start to finish ------------------------------------------------------------------------------
  const calm = r => { r.job = null; r.pose = ''; r.reach[0] = r.reach[1] = null; r.look = r.turn = r.face = null; r.lidTo = r.tiltTo = r.bow = r.wag = 0; r.quick = 0; r.firm = r.spare = false; if (r.item === cup) { r.item = null; cup.visible = false; } };
  const fly = function* (o, to, t, h = .2, turn = null, size = null) { const a = o.position.clone(), q0 = o.quaternion.clone(), s0 = o.scale.x; for (let e = 0; e < t;) { e = Math.min(t, e + (yield)); const u = e / t, k = u * u * (3 - 2 * u); o.position.lerpVectors(a, to, k); o.position.y += Math.sin(PI * u) * h; if (turn) o.quaternion.slerpQuaternions(q0, turn, k); if (size) o.scale.setScalar(lerp(s0, size, k)); } };
  const flat = new T.Quaternion().setFromEuler(new T.Euler(-PI / 2, 0, 0)), wallQ = new T.Quaternion(), pin = (n, row) => V(BOARD.x + (n - 1) * BOARD.w / 3, BOARD.y + .085 - row * .1, -1.558 + row * .005);
  function* type(t, keys = V(-.72, TABLE.y + .13, .36)) { // hands take turns on the keys, the paper climbs
    const { wait, sit } = crew, W = crew.by.Writer; let n = 0, next = 0; W.quick = 34; for (let e = 0; e < t;) { const dt = yield; if (!W.seat) { W.reach[0] = W.reach[1] = null; W.bow = 0; if (!crew.loose(W)) { yield* sit(W, STOOL); } continue; } e += dt; W.bow = .16; W.look = keys; next -= dt; if (next < 0) { next = rnd(.05, .1); n++; const a = n & 1; W.reach[a] = V(keys.x + rnd(-.03, .03), keys.y - .01, keys.z + (a ? -.07 : .07) + rnd(-.03, .03)); W.reach[1 - a] = V(keys.x - .01, keys.y + .055, keys.z + (a ? .08 : -.08)); S.fx?.('tap'); } roll.scale.y = clamp(roll.scale.y + dt / t * .95, .1, 1); }
    W.reach[0] = W.reach[1] = null; W.quick = 0; W.bow = 0; W.look = null;
  }
  function* draft() { // pull the page out and slide it down the table
    const { wait } = crew, W = crew.by.Writer, C = crew.by.Checker, P0 = crew.by.Planner, d = draftOf(); roll.scale.y = .1; d.position.set(-.62, TABLE.y + .22, .34); d.quaternion.setFromEuler(new T.Euler(-.3, .3, 0)); W.reach[1] = V(-.55, TABLE.y + .26, .3); yield* wait(.12); W.reach[1] = null; S.fx?.('pass'); C.look = P0.look = d.position; yield* fly(d, V(-.3, TABLE.y + .012, .36), .24, .12, flat); const a = d.position.x; for (let e = 0; e < .62;) { e = Math.min(.62, e + (yield)); const u = 1 - (1 - e / .62) ** 3; d.position.x = lerp(a, .72, u); d.rotation.set(-PI / 2, 0, Math.sin(u * 2.4) * .22); } return d;
  }
  function* reject(d) { // crumple it, throw it back at the writer
    const { wait, shake } = crew, C = crew.by.Checker, W = crew.by.Writer; C.reach[0] = V(d.position.x + .02, TABLE.y + .05, .42); C.reach[1] = V(d.position.x + .02, TABLE.y + .05, .3); yield* wait(.22); ball.visible = true; ball.position.copy(d.position); for (let e = 0; e < .24;) { e += yield; const u = Math.min(1, e / .24); d.scale.setScalar(Math.max(.01, 1 - u)); d.rotation.z += .3; ball.scale.setScalar(.3 + u * .7); ball.rotation.x += .4; } bin(d); S.fx?.('crumple');
    C.reach[0] = null; C.quick = 30; for (let e = 0; e < .3;) { e += yield; C.reach[1] = V(C.x + .16, .95, C.z + .1); ball.position.lerp(C.reach[1], .3); C.bow = -.22; } C.bow = .3; C.reach[1] = V(C.x - .3, .75, C.z); const a = ball.position.clone(), b = crew.top(W, V()); b.y -= .12; b.x += .1; W.look = crew.by.Planner.look = ball.position; for (let e = 0; e < .42;) { e += yield; const u = Math.min(1, e / .42); ball.position.lerpVectors(a, b, u); ball.position.y += Math.sin(PI * u) * .5; ball.rotation.x += .3; }
    C.reach[1] = null; C.bow = 0; C.quick = 0; S.fx?.('knock', .7); W.sqv = -3.6; W.yv += 5; W.dizzy = .55; W.lidTo = .45; W.tiltTo = -.4; const c = ball.position.clone(), to = V(BIN[0], .16, BIN[1]); for (let e = 0; e < .5;) { e += yield; const u = Math.min(1, e / .5); ball.position.lerpVectors(c, to, u); ball.position.y += Math.sin(PI * u) * .42; ball.rotation.z += .25; } S.fx?.('place'); W.look = crew.by.Planner.look = null;
  }
  const thump = () => { quake = 1; wake(1.6); S.fx?.('stamp'); for (const r of crew.list) if (r !== crew.by.Checker && !r.held && r.y <= 0 && !r.fly) { r.vy = 1.35; r.y = .001; } else if (r.seat) r.sqv = 2.5; };
  function* approve(d) { // ink, wind up, stamp
    const { wait, take } = crew, C = crew.by.Checker; take(C, stamp, 'one'); C.reach[1] = V(.62, TABLE.y + .16, .5); yield* wait(.24); C.reach[1] = V(.56, TABLE.y + .1, .5); C.look = C.reach[1]; yield* wait(.1); C.quick = 26; C.reach[1] = V(C.x - .12, 1.2, C.z + .02); C.bow = -.26; C.sqv = 2.6; C.look = d.position; yield* wait(.36); C.quick = 70; C.bow = .36; C.reach[1] = V(d.position.x, TABLE.y + .1, .38); yield* wait(.09); thump(); d.position.y = TABLE.y + .012; yield* wait(.24); C.bow = 0; C.quick = 0; C.reach[1] = V(.86, TABLE.y + .12, .36); yield* wait(.2); C.item = null; C.reach[1] = null; stamp.position.set(.8, TABLE.y, .36); stamp.quaternion.identity(); C.look = null;
  }
  function* parade(J, d) { // everyone under the card, then out to the front with it
    const { go, both, wait, hop, turn } = crew, { Reader, Planner, Finder, Writer, Checker } = crew.by, card = cardOf(J), HH = card.userData.h / 2, z0 = 1.16, x1 = S.w < 640 ? 0 : -.25; let cx = 1.6, lean = 0, high = .98, live = true;
    card.position.copy(d.position); card.quaternion.copy(flat); card.scale.setScalar(.16); bin(d); folder.visible = false;
    const spots = [[Reader, -.6, .02], [Writer, -.16, .1], [Checker, .3, -.06]], hold = (r, x) => { const u = lean; for (const i of [0, 1]) (r.reach[i] ||= V()).set(x + (i ? -.1 : .1), lerp(0, -HH + .03, u), -.012).applyMatrix4(card.matrixWorld); };
    say(Checker, J.ok, 1.5); marching = true;
    yield* both(...spots.map(([r, x, z]) => go(r, cx + x, z0 + z, 2.7)), go(Finder, cx + .72, z0 + .12, 2.7), go(Planner, cx - 1.15, z0 + .06, 2.6), (function* () { yield* wait(.25); S.fx?.('pop'); yield* fly(card, V(cx, high + .55, z0), .7, .5, null, 1); })());
    for (const [r] of spots) { r.firm = true; r.pose = 'up'; r.turn = -PI / 2 + .5; r.look = null; } Finder.pose = 'up'; Finder.look = card.position; Planner.turn = -PI / 2 + .4; yield* wait(.18); const p = V(cx, high, z0); yield* fly(card, p, .26, 0); S.fx?.('place'); for (const [r] of spots) r.sqv = -2.4;
    // the short one cannot reach, so it hangs on
    yield* hop(Finder, .3); Finder.pose = ''; Finder.held = { x: cx + .74, y: .16, z: z0 + .04 }; Finder.turn = -PI / 2 + .5; say(Finder, 'Wait for me!', 1.4);
    const carry = () => { card.position.set(cx, high + Math.abs(Math.sin(S.time * 9)) * .022 * (cx > x1 + .02 ? 1 : 0), z0 + lean * .02); card.quaternion.setFromEuler(new T.Euler(lerp(-PI / 2, -.5, lean), 0, Math.sin(S.time * 4.5) * .02 * (1 - lean))); if (lean) card.position.y += lean * (HH * .94 - .02); card.updateMatrixWorld(); for (const [r, x, z] of spots) { r.path = [[cx + x, z0 + z]]; r.speed = 1.6; hold(r, x); } if (Finder.held) { const h = Finder.held; h.x = cx + .72; h.y = .1 + lean * .1; h.z = z0 + .02; (Finder.reach[0] ||= V()).set(.66, lerp(0, -HH + .03, lean), 0).applyMatrix4(card.matrixWorld); (Finder.reach[1] ||= V()).set(.76, lerp(0, -HH + .03, lean), 0).applyMatrix4(card.matrixWorld); } };
    Planner.pose = 'point'; Planner.goal = null; while (cx > x1) { const dt = yield; cx = Math.max(x1, cx - dt * 1.02); carry(); if (!crew.loose(Planner)) { Planner.path = [[cx - 1.15, z0 + .06]]; Planner.speed = 1.4; } focus.set(cx, 0, 1); }
    for (const [r] of spots) { r.turn = 0; r.look = S.cam.position; } Finder.turn = 0; Finder.look = S.cam.position; Planner.turn = .35; Planner.pose = 'up'; Planner.look = S.cam.position; for (let e = 0; e < .55;) { e += yield; const u = Math.min(1, e / .55); lean = u * u * (3 - 2 * u); carry(); } S.fx?.('yes'); on('answer', J); say(Planner, 'झालं!', 2.2);
    for (let e = 0; e < 2.5;) { e += yield; carry(); if (e > .4 && e < 1.6) Planner.wag = Math.sin(e * 14) * .16; else Planner.wag = 0; }
    arm.free = false; S.run(hang(card)); while (!arm.free) { yield; carry(); }
    live = false; marching = false; for (const r of crew.list) { calm(r); r.path.length = 0; } const F = Finder; F.held = null; F.drop = crew.free(F.x, F.z); if (F.y <= .02) F.y = .03; F.vy = 0;
    yield* both(...crew.list.map((r, i) => (function* () { yield* wait(i * .09); r.pose = 'up'; yield* hop(r, .17); yield* hop(r, .12); r.pose = ''; })()));
  }
  function* work(J) {
    const { go, both, wait, hop, turn, take, give, shake, nod, sit } = crew, { Reader: R, Planner: P, Finder: F, Writer: W, Checker: C } = crew.by; crew.list.forEach(calm); arm.low = arm.free = false; const slip = slipOf(J); slip.visible = false; const row = Math.min(3, scene.count++ % 4);
    // 1. the message comes in
    yield* both((function* () { while (S.script) yield; S.run(bring(slip)); })(), (function* () { yield* go(R, MAT[0], MAT[1], 2.4); R.turn = .2; R.look = slip.position; R.pose = 'up'; while (!arm.low) { yield* hop(R, .09); yield* wait(.12); } yield* wait(.15); R.sqv = -4; yield* wait(.1); R.vy = 2.5; R.y = .001; while (R.vy > .35) yield; take(R, slip, 'front'); slip.userData.k = 1; arm.free = true; R.pose = ''; while (R.y > 0) yield; })(), go(P, ...POST.plan, 1.6), (function* () { yield* sit(W, STOOL); W.look = slip.position; })(), (function* () { yield* go(C, ...POST.check, 1.7); yield* turn(C, .2, 1.0); C.look = slip.position; })(), (function* () { yield* go(F, .55, -.72, 1.9); yield* turn(F, MAT[0], MAT[1]); F.look = slip.position; })());
    R.turn = null; R.carry = 'read'; slip.userData.to = .52; say(R, J.read, 2); yield* wait(.95); R.carry = 'front'; yield* give(R, P, 'read', 2.9);
    // 2. the planner pins it up and calls it out
    R.spare = true; yield* wait(.25); yield* go(P, BOARD.x + .12, -1.2, 2.8); yield* turn(P, BOARD.x - .2, -2); P.item = null; P.sqv = 2; slip.userData.to = .3; yield* both(fly(slip, pin(0, row), .3, .12, wallQ), hop(P, .1)); S.fx?.('place'); yield* turn(P, .5, 1.2); P.pose = 'point'; say(P, J.plan, 2.4); F.look = W.look = C.look = V(P.x, .6, P.z); yield* wait(.75); yield* fly(slip, pin(1, row), .3, .06); P.pose = ''; P.job = (function* () { yield* wait(.4); yield* go(P, .06, -.3, 1.5); yield* turn(P, .1, 3); })();
    // 3. two at once: one looks it up, one starts before the facts are in
    folder.visible = false; let d; const spot = V(1.92, 1.0, SHELF.z + .1), other = F.look = null; W.look = C.look = null;
    yield* both((function* () { yield* go(F, ...POST.shelf, 3.1); yield* turn(F, POST.shelf[0], -3); F.look = spot; yield* hop(F, .12); yield* wait(.12); yield* hop(F, .2); F.sqv = -4; yield* wait(.16); F.vy = 3.05; F.y = .001; F.pose = 'up'; while (F.vy > .2) yield; folder.visible = true; folder.position.copy(spot); folder.quaternion.identity(); folder.scale.setScalar(1); take(F, folder, 'over'); S.fx?.('grip'); while (F.y > 0) yield; F.pose = ''; F.look = null; say(F, J.found, 2.6); })(),
      (function* () { yield* wait(.15); yield* type(1.15); say(W, J.guess, 1.7); d = yield* draft(); C.look = d.position; C.bow = .28; C.lidTo = -.1; yield* wait(.5); C.bow = 0; C.tiltTo = .4; C.look = V(W.x, .6, W.z); say(C, J.object, 1.9); yield* shake(C, 2.5); yield* reject(d); C.tiltTo = 0; C.lidTo = 0; })());
    // 4. now with the facts
    W.lidTo = W.tiltTo = 0; yield* give(F, W, 'read', 3); say(W, 'Oh.', .9); yield* wait(.4); W.item = null; yield* fly(folder, V(-.42, TABLE.y + .022, .3), .26, .1, flat); F.spare = true; yield* type(.95); d = yield* draft(); C.look = d.position; C.bow = .28; yield* wait(.4); C.bow = 0; yield* nod(C, 1); yield* approve(d);
    // 5. out it goes
    [R, P, F].forEach(calm); yield* both(fly(slip, pin(2, row), .3, .06), wait(.1)); if (pins[row]) bin(pins[row]); pins[row] = slip; yield* parade(J, d);
  }
  const pins = [];

  // ---- when there is no work --------------------------------------------------------------------------------------
  function* idle(r) {
    const { go, wait, hop, turn } = crew, C = crew; r.look = null; if (S.reduced) return; const pick = Math.random();
    if (r.name === 'Reader' && pick < .5) { yield* go(r, MAT[0] + rnd(-.1, .1), MAT[1] + rnd(-.05, .1), 1.3); r.turn = .15; r.look = V(-1.4, 2.6, -.5); yield* wait(rnd(1, 2)); yield* hop(r, .08); yield* hop(r, .08); r.turn = null; }
    else if (r.name === 'Writer' && pick < .5) { yield* C.sit(r, STOOL); yield* wait(rnd(1, 2)); if (Math.random() < .6 && !now) yield* type(rnd(.6, 1.6)); yield* wait(rnd(.6, 1.6)); }
    else if (pick < .68 && !cup.visible) { yield* go(r, ...POST.tea, 1.2); yield* turn(r, 3, .5); yield* wait(.3); if (cup.visible) return; cup.visible = true; cup.position.set(2.88, .34, .5); cup.quaternion.identity(); C.take(r, cup, 'one'); yield* wait(.3); if (Math.random() < .6) say(r, 'चहा!', 1.2); yield* turn(r, rnd(-1, 1.5), 3); for (let n = 0; n < 3; n++) { r.reach[1] = C.local(r, .075, .36, .24, V()); r.lidTo = .75; r.bow = -.12; yield* wait(.55); r.reach[1] = null; r.lidTo = .1; r.bow = 0; yield* wait(rnd(.5, .9)); } yield* go(r, ...POST.tea, 1.2); r.item = null; cup.visible = false; r.lidTo = 0; }
    else if (pick < .8 && r.name === 'Checker') { yield* go(r, ...POST.check, 1.2); yield* turn(r, .2, 1.4); for (let t = 0; t < 1.4;) { t += yield; r.lidTo = Math.min(1, t); r.bow = Math.min(.3, t * .2); } say(r, 'z z z', 1.8); yield* wait(rnd(1.4, 2.4)); r.lidTo = 0; r.bow = 0; yield* hop(r, .1); }
    else { const [x, z] = C.free(rnd(-2.4, 2.4), Math.random() < .5 ? rnd(-.8, -.4) : rnd(.95, 1.4)); yield* go(r, x, z, rnd(.9, r.name === 'Finder' ? 2.6 : 1.4)); yield* turn(r, x + rnd(-1, 1), 4); yield* wait(rnd(.8, 2.4)); if (Math.random() < .25) yield* hop(r, .1); }
  }
  function* day() {
    yield* crew.wait(.7);
    for (;;) {
      if (queue.length) { now = queue.shift(); on('start', now); yield* work(now); on('done', now); now = null; rest = 0; }
      else { rest += yield; if (!S.reduced && auto.length && rest > (started ? 6.5 : .3) && !grabbed) { started = true; queue.push(auto.shift()); } }
    }
  }
  const stop = () => { // leaving in the middle of a job: put it back on the pile
    if (now) { queue.unshift(now); on('wait', now); now = null; } main = null; marching = false; arm.low = arm.free = false; for (const o of [...props]) if (!pins.includes(o) && !hung.some(h => h?.card === o)) bin(o); if (crew) for (const r of crew.list) { calm(r); r.item = null; if (r.held) { r.held = null; r.drop = crew.free(r.x, r.z); r.y = Math.max(r.y, .03); } } folder.visible = ball.visible = cup.visible = false; stamp.position.set(.8, TABLE.y, .36); stamp.quaternion.identity(); if (roll) roll.scale.y = .1; for (const [, b] of says) b.remove(); says.clear(); grabbed = null;
  };
  const onCat = (x, y) => S.rayAt(x, y).ray.distanceToPoint(aim.set(2.2, 1.33, -1.3)) < .2;
  const LINES = { Reader: 'I read what comes in.', Planner: 'I decide who does what.', Finder: 'I look things up. Fast.', Writer: 'I write. Sometimes too early.', Checker: 'I say no until it is right.' };

  const scene = {
    count: 0,
    build(group) {
      g = group; room(); kits(); makeCat(); crew = makeCrew(S, g, ['Reader', 'Planner', 'Finder', 'Writer', 'Checker'], { blocks: BLOCKS, size: 1.12 });
      const { Reader, Planner, Finder, Writer, Checker } = crew.by; crew.put(Reader, ...MAT, .3); crew.put(Planner, ...POST.plan, .1); crew.put(Finder, .5, -.7, -.3); crew.put(Writer, -1.75, .1, .8); crew.put(Checker, ...POST.check, -1.1);
    },
    enter() { bot.root.position.set(HOME[0], 0, HOME[1]); bot.dress('#C9431C', '#F3F3F0'); bot.stiff = 1.5; bot.gapGoal = .2; hand.p.set(-.6, 2.7, -.6); hand.d.set(.1, -.3, 1).normalize(); hand.j.set(1, 0, 0); bot.solve(hand.p, hand.d, hand.j); bot.snap(); S.floor.position.y = -.16; main = day(); },
    leave() { S.floor.position.y = 0; stop(); },
    layout() { const slim = S.w < 640; S.fit({ width: slim ? 3.5 : 5.65, height: slim ? 2.7 : 4.05, foot: slim ? 18 : 34, z: 1.8, eye: 8.6, aim: .9 }); camP.copy(S.cam.position); this.slim = slim; },
    before(dt) {
      const p = S.pointer; if (grabbed) { const ray = S.rayAt(p.x, p.y).ray, t = (.92 - ray.origin.y) / ray.direction.y; ray.at(t, aim); const h = grabbed.held; if (h) { h.x = clamp(aim.x, -3, 3); h.z = clamp(aim.z, -1.3, 1.6); h.y = .52; } grabbed.look = S.cam.position; }
      dt *= PACE; main?.next(dt); for (const r of crew.list) { if (!r.job && (!now || r.spare) && r !== grabbed && !crew.loose(r) && Math.random() < dt * 1.6) r.job = idle(r); if (!now && !r.job && p.inside && S.time - p.last < 3 && r !== grabbed) { S.onPlane(p.x, p.y, 1.9, aim); (r.look ||= V()).copy(aim); } else if (!now && !r.job) r.look = null; }
      crew.step(dt); for (const o of props) { const u = o.userData; if (u.to && Math.abs(o.scale.x - u.to) > .002) o.scale.setScalar(lerp(o.scale.x, u.to, 1 - Math.exp(-dt * 9))); }
      hung.forEach((h, i) => { if (!h) return; h.t += dt; const { card } = h; if (h.fall) { h.fall += dt; card.position.y -= dt * h.fall * 6; card.rotation.z += dt; card.scale.setScalar(Math.max(.01, .62 - h.fall)); if (h.fall > .6) { bin(card); if (hung[i] === h) hung[i] = null; } } else { const sway = Math.sin(S.time * 1.4 + i) * .035 + Math.sin(h.t * 5) * .3 * Math.exp(-h.t * 1.6); card.rotation.set(sway, 0, 0); card.position.y = h.y - Math.cos(sway) * (card.userData.h / 2 - .05) * .62; card.position.z = slot(i).z + Math.sin(-sway) * .24; } });
      catLife(dt); blades.rotation.z -= dt * 14; fan.rotation.y = Math.sin(S.time * .5) * .7; const n = new Date(Date.now() + 19800000), h = n.getUTCHours() % 12 + n.getUTCMinutes() / 60; clock[0].rotation.z = -h / 12 * PI * 2; clock[1].rotation.z = -n.getUTCMinutes() / 60 * PI * 2;
    },
    idle(dt) { bot.gapGoal = .2; const p = S.pointer; if (!now && p.inside && S.time - p.last < 5) S.onPlane(p.x, p.y, 1.4, aim); else aim.set(focus.x, .2, focus.z + .4); S.watch(aim, dt, { near: .3, high: 2.75, k: 3.5 }); },
    after(dt) {
      quake = Math.max(0, quake - dt * 4); const px = this.slim ? clamp(focus.x, -1.45, 1.45) : 0; this.pan = lerp(this.pan || 0, px, 1 - Math.exp(-dt * 2.6)); const c = S.cam; if (!S.region) { c.position.set(camP.x + this.pan, camP.y + (S.reduced ? 0 : Math.sin(S.time * 70) * quake * quake * .035), camP.z); c.updateMatrixWorld(); } bubbles();
    },
    send(J) { auto = auto.filter(a => a !== J); if (queue.includes(J) || now === J) return; started = true; queue.push(J); on('wait', J); },
    over(x, y) { const r = crew.hit(x, y); S.el.classList.toggle('grab', !!r && !marching); return r ? marching ? r.name : `${r.name}. Pick it up.` : onCat(x, y) ? 'The cat. Do not pick it up.' : ''; },
    press(x, y) { const r = crew.hit(x, y); if (!r || marching) return false; grabbed = r; crew.lift(r); S.el.classList.add('grabbing'); S.fx?.('hop', 1.3); say(r, 'अरे!', .8); wake(.8); return true; },
    release() { const r = grabbed; grabbed = null; S.el.classList.remove('grabbing'); if (r?.held) { r.look = null; crew.letGo(r); } }, tap(x, y) { const r = crew.hit(x, y); if (r) say(r, LINES[r.name], 2.2); else if (onCat(x, y)) { wake(2.5); say(cat, 'म्याऊ', 1.2); } },
    debug: { get crew() { return crew; }, state: () => ({ now: now?.id ?? null, queue: queue.length, marching, hung: hung.filter(Boolean).length, paper: props.size, pins: pins.filter(Boolean).length, says: [...says].map(([r, b]) => r.name + ': ' + b.textContent) }) },
  };
  return scene;
}
