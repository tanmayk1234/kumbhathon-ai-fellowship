// Page logic. Everything here works without the 3D robot; the robot is added on top when the device can draw it.
import { makeSound } from './sound.js';
const CLOSES = '2027-01-11T00:00+05:30', URL_ = 'https://kumbhathon-ai-fellowship.vercel.app'; // closes at midnight after 10 January, Nashik time
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches, esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), smooth = reduced ? 'auto' : 'smooth';
let live = null, myName = ''; root.classList.add('js'); if (reduced) root.classList.add('calm');

// ---- applications: open now, closed after 10 January --------------------------
const two = n => String(n).padStart(2, '0');
(function tick() {
  const s = Math.floor((Date.parse(CLOSES) - Date.now()) / 1e3);
  if (s <= 0) { $$('.open').forEach(e => e.hidden = true); $$('.shut').forEach(e => e.hidden = false); return; }
  const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
  $('#left').textContent = d ? `${d} day${d > 1 ? 's' : ''} ${h} hour${h === 1 ? '' : 's'} left` : `${h} h ${m} min left`;
  $$('#count b').forEach((b, i) => { const v = [d, two(h), two(m), two(s % 60)][i]; if (b.textContent !== '' + v) b.textContent = v; }); setTimeout(tick, 1000);
})();

// ---- the robot's own log, and the visitor's name ---------------------------------
const say = (sees, does, step = 0) => { $$('.sees').forEach(e => e.textContent = sees); $$('.does').forEach(e => e.textContent = does); $$('#loop li').forEach((l, i) => l.classList.toggle('on', i === step + 1)); };
const nameForm = $('#named'), mine = $('#mine');
nameForm.onsubmit = async e => {
  e.preventDefault(); const { cleanName, isMarathi } = await import('./scene-word.js'), n = cleanName($('#nm').value); if (!n) { $('#nm').value = ''; $('#nm').focus(); $('#nmhint').textContent = 'Use English or Marathi letters'; return; }
  myName = n; if (isMarathi(n)) await document.fonts.load('700 90px "Anek Devanagari"', n); $$('.goal').forEach(g => g.textContent = `Spell ${n}`); $('#comma').textContent = ','; $('h1 .word').textContent = n; $('#nm').blur();
  if (live) { live.name = n; if (live.now !== live.scenes.word) scrollTo({ top: 0 }); live.scenes.word.spell(n); $('#nmhint').textContent = 'Building it…'; } else named();
};
const named = () => { nameForm.hidden = true; mine.hidden = false; $('#nmhint').textContent = ''; };
$('#again').onclick = () => { mine.hidden = true; nameForm.hidden = false; $('#nm').value = ''; $('#nm').focus(); };
let blob = null; const pd = $('#pd'), shareText = () => `${myName} ${/[\u0900-\u097F]/.test(myName) ? 'AI एजंट बनवणार! आणि तुम्ही?' : 'wants to build AI agents. Do you?'} Kumbhathon AI Fellowship, Nashik. Apply by 10 January: ${URL_}`;
$('#poster').onclick = async e => {
  const b = e.currentTarget; b.disabled = true; try { const { makePoster } = await import('./poster.js'); if (live && live.now !== live.scenes.word) { scrollTo({ top: 0 }); await new Promise(r => setTimeout(r, 120)); } blob = await makePoster(myName, live); const u = URL.createObjectURL(blob); $('#pd img').src = u; $('#save').href = u; $('#save').download = 'kumbhathon-ai-fellowship-poster.png'; $('#share').hidden = !navigator.canShare?.({ files: [new File([blob], 'p.png', { type: 'image/png' })] }); pd.showModal(); } finally { b.disabled = false; }
};
$('#share').onclick = () => navigator.share({ files: [new File([blob], 'kumbhathon-ai-fellowship.png', { type: 'image/png' })], text: shareText() }).catch(() => { }); $('#pdx').onclick = () => pd.close(); pd.onclick = e => { if (e.target === pd) pd.close(); };

// ---- the office: pick a message, or send your own -------------------------------------
const JOBS = [
  { msg: 'I lost a red bag near the bus stand.', read: 'A lost red bag.', plan: 'Finder, check the lost list. Writer, reply.', guess: 'We found your bag!', object: 'Did we? Nobody checked.', found: 'सापडलं! One came in at noon.', ok: 'Good. It asks for proof.', answer: 'A red bag came in at noon. What is in its front pocket?' },
  { msg: 'Is the bridge really shut today?', read: 'Is the bridge shut?', plan: 'Finder, look for a notice. Writer, reply.', guess: 'Yes, stay home!', object: 'Who told you that?', found: 'No notice. Just one old post.', ok: 'Now it is true.', answer: 'We found no notice. The post going around is a year old.' },
  { msg: 'My mother uses a wheelchair. Which way has no steps?', read: 'A way with no steps.', plan: 'Finder, get the map. Writer, reply.', guess: 'Take the short lane!', object: 'That lane has 14 steps.', found: 'The long road has a ramp.', ok: 'Yes. Send it.', answer: 'Take the long road. It has a ramp and no steps.' },
  { msg: 'Big crowd tomorrow. How many garlands do I make?', read: 'How many garlands?', plan: 'Finder, last sales. Writer, reply.', guess: 'Make five hundred!', object: 'Why five hundred?', found: 'Last time, 120 were sold.', ok: 'That I can believe.', answer: 'Make about 150. You sold 120 last time.' }].map((j, id) => ({ id, ...j }));
const mine_ = text => ({ id: 'own', own: true, msg: text, read: `“${text.length > 44 ? text.slice(0, 42).trimEnd() + '…' : text}”`, plan: 'This one is new. Finder, look anyway.', guess: 'I could make something up…', object: 'No guessing here.', found: 'This folder is empty.', ok: 'We need a person.', answer: 'Nobody has built this yet. Will you?' });
const inbox = $('#inbox'), reply = $('#reply'), MARK = { wait: 'In the queue', start: 'They are on it', answer: 'Answered', done: 'Answered' }, post = []; let flat3d = false, tale = 0;
inbox.innerHTML = JOBS.map(j => `<li><button type="button" data-job="${j.id}"><span>${j.msg}</span><em></em></button></li>`).join('');
const mark = (J, k) => { const b = $(`[data-job="${J.id}"]`); if (b) { b.className = k; $('em', b).textContent = MARK[k] || ''; } };
const office = (k, J) => { // what the office reports back
  mark(J, k); if (k === 'start') reply.innerHTML = J.own ? `<p>They are reading it now.</p>` : ''; if (k !== 'answer') return;
  reply.innerHTML = J.own ? `<p class="a">Nobody here can do that yet.</p><p>Put it in your application. The form asks for one problem in Nashik.</p>${Date.now() < Date.parse(CLOSES) ? '<a class="btn" href="#apply">Apply by 10 January</a>' : ''}` : `<p class="q">${J.msg}</p><p class="a">${J.answer}</p>`;
};
const tell = async J => { // the same story in words, for browsers that cannot draw it
  const me = ++tale, box = $('#try .says'); box.innerHTML = ''; office('start', J); for (const [who, line] of [['Reader', J.read], ['Planner', J.plan], ['Writer', J.guess], ['Checker', J.object], ['Finder', J.found], ['Checker', J.ok]]) { const s = document.createElement('span'), b = document.createElement('b'); b.textContent = who; s.append(b, line); box.append(s); await new Promise(r => setTimeout(r, reduced ? 0 : 900)); if (me !== tale) { mark(J, ''); return; } } office('answer', J);
};
const send = J => { if (live) live.scenes.office.send(J); else if (flat3d) tell(J); else { post.push(J); mark(J, 'wait'); } };
inbox.onclick = e => { const b = e.target.closest('button'); if (b) send(JOBS[+b.dataset.job]); };
$('#own').onsubmit = e => { e.preventDefault(); const t = $('#om').value.replace(/\s+/g, ' ').trim(); if (!t) { $('#om').focus(); return; } $('#om').value = ''; $('#om').blur(); reply.innerHTML = '<p>Sent. They will get to it next.</p>'; send(mine_(t)); };

// ---- projects -------------------------------------------------------------------------
const P = [
  ['Vendor helper', "Answers street vendors in Marathi on WhatsApp about stock, pricing and credit. Extends GrapeAI, Kumbhathon's agent for micro-entrepreneurs."],
  ['Volunteer trainer', 'Plays a lost or unwell pilgrim and scores how a volunteer responds.'],
  ['Nashik Monitor+', 'Writes a daily brief on rumours and civic issues from public news.'],
  ['Fair price mirror', 'You type what an auto, room or meal was quoted at. It compares that with fair prices the squad has collected.'],
  ['Scheme finder', 'Asks five simple questions, then lists government schemes that may fit and links the official page for each.'],
  ["Residents' guide", 'Reads public notices on road closures, parking and water, and answers in plain Marathi.'],
  ['Step-free routes', 'Finds a route without stairs for wheelchair users and older people, from a map the squad surveys on foot.'],
  ['Speak-to-form', 'Lets someone fill a long form by talking in Marathi, then reads it back before saving.'],
  ['Lost bag matcher', 'Matches descriptions of lost and found items, even when two people describe the same bag differently.'],
  ['Clean ghat reporter', 'Turns a photo of litter into a clear report with the type, the place and a drafted complaint. A person sends it.'],
  ['Nashik storyteller', 'Tells the story of a temple, a wada or a dish by voice, using only sources the squad has checked.'],
  ['Agent breaker', "Pretends to be a confused, angry or tricky user and attacks other squads' agents to find where they fail."],
  ['Your problem', 'The form asks for one problem in Nashik you want an agent to handle. If you can name the people who have it and reach them, your squad can build it.']];
$('#list').innerHTML = P.map((p, i) => `<li><h3><button type="button" id="p${i}" aria-expanded="false" aria-controls="d${i}">${p[0]}</button></h3><div id="d${i}" class="more"><div><p>${p[1]}</p></div></div></li>`).join('');
let hover = null, wait = 0, openAt = -1;
const open = (i, scroll) => { openAt = i; $$('#list li').forEach((l, n) => { const on = n === i; l.classList.toggle('on', on); $('button', l).setAttribute('aria-expanded', on); $('.more', l).inert = !on; }); if (i >= 0) live?.scenes.things.show(i); if (scroll) setTimeout(() => $('#p' + i).scrollIntoView({ block: innerWidth < 900 ? 'end' : 'center', behavior: smooth }), 60); };
$('#list').onclick = e => { const b = e.target.closest('button'); if (b) { const i = +b.id.slice(1); clearTimeout(wait); hover = b.closest('li'); open(i === openAt ? -1 : i); } };
if (matchMedia('(hover:hover)').matches) { let hx = 0, hy = 0; $('#list').onpointermove = e => { if (Math.hypot(e.clientX - hx, e.clientY - hy) < 5) return; hx = e.clientX; hy = e.clientY; const l = e.target.closest('li'); if (!l || l === hover) return; hover = l; clearTimeout(wait); wait = setTimeout(() => live?.scenes.things.show($$('#list li').indexOf(l)), 130); }; $('#list').onpointerleave = () => { hover = null; clearTimeout(wait); if (openAt >= 0) live?.scenes.things.show(openAt); }; }
open(0);

// ---- photo prints you can push around ------------------------------------------------------
{ let top = 3; $$('.prints figure').forEach(f => { let x = 0, y = 0, sx, sy, on = false; f.addEventListener('pointerdown', e => { if (e.pointerType !== 'mouse' && innerWidth < 700) return; on = true; sx = e.clientX - x; sy = e.clientY - y; f.style.zIndex = ++top; f.setPointerCapture(e.pointerId); f.classList.add('up'); }); f.addEventListener('pointermove', e => { if (!on) return; x = e.clientX - sx; y = e.clientY - sy; f.style.translate = `${x}px ${y}px`; }); const off = () => { on = false; f.classList.remove('up'); }; f.addEventListener('pointerup', off); f.addEventListener('pointercancel', off); f.addEventListener('dragstart', e => e.preventDefault()); }); }

// ---- the menu takes the colour of the section under it ----------------------------------------
const tones = $$('[data-tone]'), nav = $('nav'), links = $$('nav li a'), dive = $('.dive'), hero = $('.hero'), NAV = 64; let queued = 0, deep = 0;
const look = () => { queued = 0; let t = tones[0], id = ''; for (const e of tones) if (e.getBoundingClientRect().top <= NAV + 2) t = e; for (const e of $$('main section[id]')) if (e.getBoundingClientRect().top <= innerHeight * .4) id = e.id; const tone = t === hero && deep > .8 ? 'ink' : t.dataset.tone; if (nav.dataset.on !== tone) nav.dataset.on = tone; links.forEach(a => a.classList.toggle('on', a.hash === '#' + id)); };
addEventListener('scroll', () => { if (!queued) queued = requestAnimationFrame(look); }, { passive: true }); look();
// a shared link to a section has to land on it, even though the page grows when the robot arrives
let moved = false; for (const t of ['wheel', 'touchmove', 'keydown', 'pointerdown']) addEventListener(t, () => { moved = true; }, { once: true, passive: true });
const land = () => { const e = !moved && location.hash.length > 1 && document.getElementById(location.hash.slice(1)); if (e) scrollTo({ top: Math.ceil(e.getBoundingClientRect().top + scrollY - NAV), behavior: 'instant' }); }, settle = () => [0, 200, 700].forEach(t => setTimeout(land, t)); addEventListener('load', settle);

// ---- the robot --------------------------------------------------------------------------------
async function begin() {
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) throw new Error('no WebGL 2'); probe.getExtension('WEBGL_lose_context')?.loseContext();
  const [{ createLive }, { wordScene }, { officeScene }, { thingsScene, applyScene }, { squadsScene }, { relayScene }] = await Promise.all(['live', 'scene-word', 'scene-office', 'scene-things', 'scene-squads', 'scene-relay'].map(m => import(`./${m}.js`)));
  await Promise.race([Promise.all([document.fonts.load('800 100px "Anek Latin"'), document.fonts.load('600 60px "Anek Devanagari"', 'मराठी')]), new Promise(r => setTimeout(r, 4000))]);
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); const S = createLive(canvas, { reduced, small: Math.min(innerWidth, innerHeight) < 700 }), snd = makeSound(), heroStage = $('.hero .stage'), flat = $$('.hero .t, .hero .pitch, .hero .due'), iris = $('.iris'), tag = $('#tag');
  S.add('word', wordScene(S, say)); S.add('eye', { of: 'word', eye: true }); S.add('office', officeScene(S, { jobs: JOBS, on: office })); S.add('things', thingsScene(S, i => open(i, true)));
  S.add('squads', squadsScene(S, s => { $('#sq').textContent = `${myName || 'You'} ${myName ? 'is' : 'are'} in squad ${s + 1}. Pick another squad to move.`; }));
  S.add('relay', relayScene(S, { name: () => myName || 'You', on: i => $$('.stairs li').forEach((l, n) => l.classList.toggle('on', n === i)) })); $('.stairs').onclick = e => { const b = e.target.closest('[data-step]'); if (b && S.now?.name === 'relay') S.now.go(+b.dataset.step); };
  S.add('apply', applyScene(S, () => { const g = $('#go'); if (!S.el || g.hidden || !g.offsetParent) return null; const r = g.getBoundingClientRect(), s = S.el.getBoundingClientRect(); return [r.right - s.left, r.top + r.height / 2 - s.top]; }));
  S.fx = snd.fx; S.settled = w => { if (w === myName && mine.hidden && nameForm.hidden === false && $('#nmhint').textContent) named(); };

  // scrolling down from the top pushes the camera into the robot's lens
  const push = p => {
    S.gaze = p; if (p < .004) { if (deep) { S.setZoom(); flat.forEach(e => e.style.cssText = ''); iris.style.display = ''; deep = 0; } return; }
    const [lx, ly, lr] = S.lens(), H = hero.offsetHeight, t = clamp((p - .06) / .84, 0, 1), e = t * t * (3 - 2 * t), K = 1.3 * Math.hypot(S.w, H) / 2 / lr, k = Math.exp(Math.log(K) * e), mx = lx + (S.w / 2 - lx) * e, my = ly + (H / 2 - ly) * e; deep = p; S.setZoom({ k, lx, ly, mx, my });
    const st = heroStage.getBoundingClientRect(); flat.forEach(el => { const x = el.dataset.x ??= el.getBoundingClientRect().left - st.left, y = el.dataset.y ??= el.getBoundingClientRect().top - st.top; el.style.transformOrigin = `${lx - x}px ${ly - y}px`; el.style.transform = `translate(${mx - lx}px,${my - ly}px) scale(${Math.min(k, 9)})`; el.style.opacity = clamp(1.6 - k / 2.6, 0, 1); el.style.pointerEvents = k > 1.4 ? 'none' : ''; });
    const o = clamp((e - .3) / .42, 0, 1), R = lr * k * o * (2 - o) * 1.02; iris.style.cssText = `display:${R > 1 ? 'block' : 'none'};left:${mx}px;top:${my}px;width:${2 * R}px;height:${2 * R}px`;
  };
  const marks = $('.marks'); S.onMarks = m => { while (marks.children.length < m.length) marks.append(document.createElement('i')); [...marks.children].forEach((d, i) => { const k = m[i]; d.style.display = k?.on ? 'block' : 'none'; if (!k?.on) return; d.style.transform = `translate(${k.x}px,${k.y}px)`; d.style.width = k.w + 'px'; d.style.height = k.h + 'px'; const c = k.ok ? '' : 'off', t = `${k.ch} ${k.ok ? 'in place' : 'out of place'}`; if (d.className !== c) d.className = c; if (d.dataset.t !== t) d.dataset.t = t; }); };
  S.tick = () => {
    if (S.el === heroStage) { const r = dive.getBoundingClientRect(), len = r.height - hero.offsetHeight; push(!reduced && len > 40 ? clamp((NAV - r.top) / len, 0, 1) : 0); } else S.gaze = 0;
    if (snd.on) snd.servo(S.bot.speed()); if (S.now?.name === 'squads') { const [x, y] = S.now.tag(); tag.style.transform = `translate(${x}px,${y}px) translate(-50%,-100%)`; const n = myName || 'You'; if (tag.textContent !== n) tag.textContent = n; }
  };

  const stages = $$('[data-scene]'), pick = () => { // run only the stage you can see
    let best = null, area = 0; for (const e of stages) { const r = e.getBoundingClientRect(), a = Math.min(innerHeight, r.bottom) - Math.max(0, r.top); if (a > area) { area = a; best = e; } }
    if (!best || area < 40) { S.play(false); snd.hush(); return; } if (S.el !== best) { S.enter(best.dataset.scene, best); if (best.dataset.scene === 'things' && openAt >= 0) S.now.show(openAt); } S.play(!document.hidden); if (document.hidden) snd.hush();
  };
  let p = 0; const later = () => { if (!p) p = requestAnimationFrame(() => { p = 0; pick(); }); }, sized = () => { flat.forEach(e => { delete e.dataset.x; delete e.dataset.y; e.style.cssText = ''; }); S.resize(); later(); };
  addEventListener('scroll', () => { later(); $('#cur').classList.remove('on'); }, { passive: true }); document.addEventListener('visibilitychange', pick); new ResizeObserver(sized).observe(document.body); addEventListener('resize', sized);

  // pointer: look, grab, bowl, and a small label that says what a click will do
  const cur = $('#cur'); let taken = false, sx = 0, sy = 0, st = 0; const at = (e, el) => { const r = el.getBoundingClientRect(), q = S.pointer; q.x = e.clientX - r.left; q.y = e.clientY - r.top; q.inside = true; q.last = S.time; return q; };
  const label = (t, e) => { cur.classList.toggle('on', !!t); if (t) { if (cur.textContent !== t) cur.textContent = t; cur.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; } };
  for (const el of stages) {
    el.addEventListener('pointermove', e => { if (S.el !== el) return; const q = at(e, el); if (e.pointerType === 'mouse') label(e.target === canvas && deep < .02 || el !== heroStage && e.target === canvas ? S.now.over?.(q.x, q.y) || '' : '', e); });
    el.addEventListener('pointerleave', e => { label('', e); if (S.el === el && !taken) S.pointer.inside = false; });
    el.addEventListener('pointerdown', e => { if (S.el !== el || e.target !== canvas || e.button) return; const q = at(e, el); sx = e.clientX; sy = e.clientY; st = performance.now(); taken = !!S.now.press?.(q.x, q.y); if (taken) canvas.setPointerCapture(e.pointerId); });
    el.addEventListener('touchstart', e => { if (taken) e.preventDefault(); }, { passive: false }); el.addEventListener('touchmove', e => { if (taken) e.preventDefault(); }, { passive: false });
    const up = e => { if (!taken) return; S.now.release?.(); if (e.type === 'pointerup' && Math.hypot(e.clientX - sx, e.clientY - sy) < 7 && performance.now() - st < 350) S.now.tap?.(S.pointer.x, S.pointer.y); setTimeout(() => taken = false, 0); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('click', e => { if (S.el === el && e.target === canvas && !taken) { const q = at(e, el); S.now.tap?.(q.x, q.y); } });
  }
  const sb = $('#snd'); sb.hidden = false; sb.onclick = () => { const on = snd.toggle(); sb.setAttribute('aria-pressed', on); };
  live = S; window.__live = S; pick(); S.play(false); await S.gl.compileAsync(S.scene, S.cam); pick(); S.draw(); root.classList.add('ready'); settle(); S.warm(); if (myName) S.scenes.word.spell(myName); post.splice(0).forEach(J => S.scenes.office.send(J));
}
begin().catch(e => { console.warn('Robot unavailable:', e); root.classList.add('no3d'); settle(); flat3d = true; tell(post.pop() || JOBS[0]); say('Letters in place', 'Rests. This browser cannot run it.'); });
