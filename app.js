// Page logic. Everything here works without the 3D robot; the robot is added on top when the device can draw it.
export const FORM_URL = 'https://docs.google.com/forms/d/e/1FAIpQLScpS477U9Q-2JKn9quCsasBKOZ04yNB3YfDQImMeCUY26-jbA/viewform';
const CLOSES = '2027-01-16T00:00+05:30'; // midnight after 15 January, Nashik time
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement;
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches, esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
root.classList.add('js');

// ---- applications: open now, closed after 15 January --------------------------
const two = n => String(n).padStart(2, '0');
(function tick() {
  const s = Math.floor((Date.parse(CLOSES) - Date.now()) / 1e3);
  if (s <= 0) { $$('.open').forEach(e => e.hidden = true); $$('.shut').forEach(e => e.hidden = false); return; }
  const d = Math.floor(s / 86400), h = Math.floor(s / 3600) % 24, m = Math.floor(s / 60) % 60;
  $('#left').textContent = d ? `${d} day${d > 1 ? 's' : ''} ${h} hour${h === 1 ? '' : 's'} left` : `${h} h ${m} min left`;
  $$('#count b').forEach((b, i) => { const v = [d, two(h), two(m), two(s % 60)][i]; if (b.textContent !== '' + v) b.textContent = v; }); setTimeout(tick, 1000);
})();

// ---- hero: the robot's own log ---------------------------------------------------
const say = (sees, does) => { $('#sees').textContent = sees; $('#does').textContent = does; };

// ---- sorting by matching words: deliberately simple, so it can be fooled ------------
export const BOXES = ['Stock', 'Price', 'Money', 'Ask a person'];
const RULES = [
  [3, 'दुख दवाखान डॉक्टर आजारी अपघात चक्कर पोलिस पोलीस हरवल चोरी आग वाचवा दर्द बीमार pain doctor hospital sick ill accident ambulance police stolen theft lost fire emergency dukh dawakhana aajari bimar apghat chori harav'],
  [1, 'किंमत किमत भाव दर रुपये रुपय किलोने विकू विकाय महाग स्वस्त दाम price rate cost rupee rs charge expensive cheap sell bhav kimat kimmat dar daam vikaych viku mahag swasta mehnga'],
  [0, 'माल स्टॉक साठा संपल संपत फुल आणू आणाय मागव उरल शिल्लक गर्दी खत्म stock order bring supply flower finished sold crowd left many quantity maal sampl phul phool aanu anu mangav gardi khatam khatm'],
  [2, 'पैसे पैसा यूपीआय पेमेंट उधार कर्ज बँक हप्ता money payment paid pay loan credit bank upi gpay phonepe paise paisa udhar udhaar karj'],
].map(([b, w]) => [b, w.split(' ')]);
export function classify(text) {
  const words = text.split(/[\s,.?!;:।"'()]+/).filter(Boolean), hits = {};
  for (const [b, list] of RULES) hits[b] = words.filter(w => list.some(k => /[ऀ-ॿ]/.test(k) ? w.startsWith(k) : k.length < 4 ? w.toLowerCase() === k : w.toLowerCase().startsWith(k)));
  if (hits[3].length) return { box: 3, why: hits[3], urgent: true };
  const best = [1, 0, 2].sort((a, b) => hits[b].length - hits[a].length)[0];
  return hits[best].length ? { box: best, why: hits[best] } : { box: 3, why: [] };
}
const SAMPLES = [
  ['उद्या गर्दी आहे. किती फुलं आणू?', 'Big crowd tomorrow. How many flowers should I bring?'],
  ['द्राक्षं किती रुपये किलोने विकू?', 'What price per kilo should I sell grapes at?'],
  ['गिऱ्हाईकाने UPI केलं, पण पैसे आले नाहीत.', 'The customer paid by UPI, but the money has not come.'],
  ['वडिलांच्या छातीत दुखतंय. काय करू?', 'My father has chest pain. What do I do?'],
  ['पैसे नकोत, आंबे घेऊन जा.', 'I do not want money, just take the mangoes. (This one fools it.)'],
];
let live = null, job = null; const out = $('#out');
$('#msgs').innerHTML = SAMPLES.map((m, i) => `<button type="button" data-i="${i}"><b lang="mr">${m[0]}</b>${m[1]}</button>`).join('');
const verdict = r => r.urgent ? `It saw ${list(r.why)}, treats that as urgent, and does not try to answer.` : r.why.length ? `Because it saw ${list(r.why)}.` : 'It knows none of these words, so it hands over instead of guessing.';
const list = w => [...new Set(w)].map(x => `<mark>${esc(x)}</mark>`).join(' and ');
const showResult = j => { if (j !== job) return; out.innerHTML = `<p class="res">Filed under <b>${BOXES[j.box]}</b></p><p>${verdict(j.r)}</p><div class="yn"><button type="button" class="btn" data-y="1">That is right</button><button type="button" class="btn alt" data-y="0">That is wrong</button></div>`; };
function send(text, quiet) {
  text = text.trim().slice(0, 140); if (!text) { $('#own').focus(); return; } const r = classify(text), j = job = { text, r, box: r.box };
  out.innerHTML = '<p class="res">Reading it…</p>'; if (!live) { showResult(j); return; }
  j.done = () => showResult(j); live.scenes.sort.file(j); if (!quiet && innerWidth < 900) $('#out').scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
}
const choose = (b, quiet) => { $$('#msgs button').forEach(x => x.setAttribute('aria-pressed', x === b)); send(SAMPLES[b.dataset.i][0], quiet); };
$('#msgs').onclick = e => { const b = e.target.closest('button'); if (b) choose(b); };
$('#say').onsubmit = e => { e.preventDefault(); $$('#msgs button').forEach(x => x.setAttribute('aria-pressed', false)); send($('#own').value); };
out.onclick = e => {
  const b = e.target.closest('[data-y]'); if (!b || !job) return; const j = job;
  if (b.dataset.y === '1') { out.innerHTML = '<p class="res">Good. Now send a harder one.</p><p>Try a joke, a spelling mistake, or two needs in one message.</p>'; return; }
  if (j.box === 3) { out.innerHTML = '<p class="res">You found a miss.</p><p>It gave up when it could have helped. Which words would you teach it?</p>'; return; }
  out.innerHTML = `<p class="res">You found a failure.</p><p>The card goes to a person. Matching words is not understanding, and week six of the fellowship is all about finding cases like this one.</p>`; if (live) live.scenes.sort.move(j, 3);
};

// ---- calendar: 22 weeks, bar height is hours of work a week ------------------------
const PH = [
  { n: 'Learn', c: 'clay', w: 7, h: 12, done: 'You have shipped one small agent, with a first try by week two.' },
  { n: 'Exams, light load', c: 'sky', w: 8, h: 2, done: 'You have finished one short course and spoken to two users.' },
  { n: 'Build', c: 'gold', w: 4, h: 12, done: 'Your squad has a working first version.' },
  { n: 'Test with users', c: 'ink', w: 2, h: 12, done: 'At least 10 people outside the fellowship have used it.' },
  { n: 'Demo day', c: 'pista', w: 1, h: 12, done: 'Squads have shown results to founders, faculty and Kumbhathon, and levels are announced.' }];
const WK = ['Think with AI: ask well, doubt well.', 'Ship your first tiny agent.', 'Give it tools and data.', 'Give it memory and sources.', 'Make it work in Marathi and by voice.', 'Simulate users and break it.', 'Pick a problem and meet its users.',
  ...Array(8).fill('One short course, one discussion every two weeks, and visits to test users. Nobody is removed during exams.'),
  'Squads are re-formed and each one starts its project. First Saturday demo.', 'Keep building. Second Saturday demo.', 'Keep building. Third Saturday demo.', 'The first version has to work by Saturday.', 'Real users try it. Squads watch and write down what breaks.', 'Fix what broke. Work freezes on 11 July.', 'Demo day is Saturday 17 July.'];
const all = PH.flatMap(p => Array.from({ length: p.w }, (_, i) => ({ ...p, k: i + 1 }))), fmt = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' });
$('#bars').innerHTML = all.map((p, i) => `<i class="${p.c}" style="--h:${p.h / 12}"></i>`).join(''); $('#phases').innerHTML = PH.map(p => `<span style="flex:${p.w}">${p.n.split(',')[0].replace(' with users', '').replace(' day', '')}</span>`).join('');
const week = i => {
  const p = all[i], a = new Date(Date.UTC(2027, 1, 15 + i * 7)), b = new Date(a); b.setUTCDate(b.getUTCDate() + 5); $$('#bars i').forEach((e, n) => e.classList.toggle('on', n === i)); $('#cal').style.setProperty('--at', (i + .5) / 22);
  $('#wk').innerHTML = `<div><p class="wn">Week ${i + 1}</p><p>${fmt(a)} to ${fmt(b)}<br>${p.n}, ${p.h} hours a week</p></div><p class="lead">${WK[i]}</p><p><b>${p.n.split(',')[0]} is done when</b><br>${p.done}</p>`; $('#slide').setAttribute('aria-valuetext', `Week ${i + 1}, ${p.n}. ${WK[i]}`);
};
$('#slide').oninput = e => week(+e.target.value); $('#slide').onpointermove = e => { if (e.pointerType === 'mouse' && !e.buttons) { const r = e.target.getBoundingClientRect(), v = Math.max(0, Math.min(21, Math.floor((e.clientX - r.left) / r.width * 22))); if (+e.target.value !== v) { e.target.value = v; week(v); } } }; week(0);

// ---- projects -------------------------------------------------------------------------
const P = [
  ['Vendor helper', 'Vendors', "Answers street vendors in Marathi on WhatsApp about stock, pricing and credit. Extends GrapeAI, Kumbhathon's agent for micro-entrepreneurs.", 'ANEK entrepreneurs', 'Answers 20 common questions correctly', 1],
  ['Volunteer trainer', 'Volunteers', 'Plays a lost or unwell pilgrim and scores how a volunteer responds.', 'College NSS volunteers', '5 scenarios, answers checked by a doctor or trained first-aider', 1],
  ['Nashik Monitor+', 'City', 'Writes a daily brief on rumours and civic issues from public news.', 'The Kumbhathon team', 'One brief a day for 14 days, every item linked to its source', 1],
  ['Fair price mirror', 'Visitors', 'You type what an auto, room or meal was quoted at. It compares that with fair prices the squad has collected.', 'Visitors at the bus stand', 'Covers 3 services in one part of the city'],
  ['Scheme finder', 'Vendors', 'Asks five simple questions, then lists government schemes that may fit and links the official page for each.', 'Small shop owners', '10 schemes, each checked against its official page'],
  ["Residents' guide", 'City', 'Reads public notices on road closures, parking and water, and answers in plain Marathi.', 'Families near Panchavati', 'Answers from 25 real public notices, with the notice shown'],
  ['Step-free routes', 'Visitors', 'Finds a route without stairs for wheelchair users and older people, from a map the squad surveys on foot.', 'Wheelchair users and families with elders', 'One route surveyed end to end'],
  ['Speak-to-form', 'City', 'Lets someone fill a long form by talking in Marathi, then reads it back before saving.', 'People who find forms hard', 'One made-up form, filled by voice in under 5 minutes'],
  ['Lost bag matcher', 'Visitors', 'Matches descriptions of lost and found items, even when two people describe the same bag differently.', 'A college lost-and-found desk', 'Finds the right match in 100 made-up reports'],
  ['Clean ghat reporter', 'City', 'Turns a photo of litter into a clear report with the type, the place and a drafted complaint. A person sends it.', 'Adopt a Ghat volunteers', 'Sorts 50 photos the squad took itself'],
  ['Nashik storyteller', 'Visitors', 'Tells the story of a temple, a wada or a dish by voice, using only sources the squad has checked.', 'First-time visitors', 'A 5-stop walk in 3 languages'],
  ['Agent breaker', 'Volunteers', "Pretends to be a confused, angry or tricky user and attacks other squads' agents to find where they fail.", 'The other nine squads', 'Finds 10 real failures and writes them up'],
  ['Your problem', 'You', 'The form asks for one problem in Nashik you want an agent to handle. If you can name the people who have it and reach them, your squad can build it.']];
$('#list').innerHTML = P.map((p, i) => `<li><h3><button type="button" id="p${i}" aria-expanded="false" aria-controls="d${i}">${p[0]}${p[5] ? '<small>Start here</small>' : ''}</button></h3><div id="d${i}" class="more"><div><p>${p[2]}</p>${p[3] ? `<dl><dt>Test it with</dt><dd>${p[3]}</dd><dt>First version</dt><dd>${p[4]}</dd></dl>` : ''}</div></div></li>`).join('');
let hover = null, wait = 0, openAt = -1;
const open = (i, scroll) => { openAt = i; $$('#list li').forEach((l, n) => { const on = n === i; l.classList.toggle('on', on); $('button', l).setAttribute('aria-expanded', on); $('.more', l).inert = !on; }); if (i >= 0) live?.scenes.things.show(i); if (scroll) setTimeout(() => $('#p' + i).scrollIntoView({ block: innerWidth < 900 ? 'end' : 'center', behavior: reduced ? 'auto' : 'smooth' }), 60); };
$('#list').onclick = e => { const b = e.target.closest('button'); if (b) { const i = +b.id.slice(1); clearTimeout(wait); hover = b.closest('li'); open(i === openAt ? -1 : i); } };
if (matchMedia('(hover:hover)').matches) { let hx = 0, hy = 0; $('#list').onpointermove = e => { if (Math.hypot(e.clientX - hx, e.clientY - hy) < 5) return; hx = e.clientX; hy = e.clientY; const l = e.target.closest('li'); if (!l || l === hover) return; hover = l; clearTimeout(wait); wait = setTimeout(() => live?.scenes.things.show($$('#list li').indexOf(l)), 130); }; $('#list').onpointerleave = () => { hover = null; clearTimeout(wait); if (openAt >= 0) live?.scenes.things.show(openAt); }; }
open(0);

// ---- nav takes the colour of the section under it ----------------------------------------
const tones = $$('[data-tone]'), nav = $('nav'), links = $$('nav li a'); let queued = 0;
const look = () => { queued = 0; let t = tones[0], id = ''; for (const e of tones) if (e.getBoundingClientRect().top <= 66) t = e; for (const e of $$('main section[id]')) if (e.getBoundingClientRect().top <= innerHeight * .4) id = e.id; if (nav.dataset.on !== t.dataset.tone) nav.dataset.on = t.dataset.tone; links.forEach(a => a.classList.toggle('on', a.hash === '#' + id)); };
addEventListener('scroll', () => { if (!queued) queued = requestAnimationFrame(look); }, { passive: true }); look();

// ---- the robot --------------------------------------------------------------------------------
async function start() {
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) throw new Error('no WebGL 2'); probe.getExtension('WEBGL_lose_context')?.loseContext();
  const [{ createLive }, { wordScene }, { sortScene }, { thingsScene, applyScene }] = await Promise.all([import('./live.js'), import('./scene-word.js'), import('./scene-sort.js'), import('./scene-things.js')]);
  await Promise.race([Promise.all([document.fonts.load('800 100px "Anek Latin"'), document.fonts.load('600 60px "Anek Devanagari"', 'मराठी')]), new Promise(r => setTimeout(r, 4000))]);
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); const S = createLive(canvas, { reduced, small: Math.min(innerWidth, innerHeight) < 700 });
  S.add('word', wordScene(S, say)); S.add('sort', sortScene(S, BOXES)); S.add('things', thingsScene(S, i => open(i, true)));
  S.add('apply', applyScene(S, () => { const g = $('#go'); if (!S.el || g.hidden || !g.offsetParent) return null; const r = g.getBoundingClientRect(), s = S.el.getBoundingClientRect(); return [r.right - s.left, r.top + r.height / 2 - s.top]; }));
  const stages = $$('[data-scene]'); let demo = false;
  const pick = () => { // run only the stage you can see
    let best = null, area = 0; for (const e of stages) { const r = e.getBoundingClientRect(), a = Math.min(innerHeight, r.bottom) - Math.max(0, r.top); if (a > area) { area = a; best = e; } }
    if (!best || area < 40) { S.play(false); return; } if (S.el !== best) { S.enter(best.dataset.scene, best); if (best.dataset.scene === 'things' && openAt >= 0) S.now.show(openAt); }
    if (best.dataset.scene === 'sort' && !demo && area > innerHeight * .55 && !job) { demo = true; if (!reduced) choose($('#msgs button'), true); } S.play(!document.hidden);
  };
  let p = 0; const later = () => { if (!p) p = requestAnimationFrame(() => { p = 0; pick(); }); };
  addEventListener('scroll', later, { passive: true }); document.addEventListener('visibilitychange', pick); new ResizeObserver(() => { S.resize(); later(); }).observe(document.body); addEventListener('resize', () => { S.resize(); later(); });
  // pointer: look, grab, bowl
  let taken = false, sx = 0, sy = 0, st = 0; const at = (e, el) => { const r = el.getBoundingClientRect(), q = S.pointer; q.x = e.clientX - r.left; q.y = e.clientY - r.top; q.inside = true; q.last = S.time; return q; };
  for (const el of stages) {
    el.addEventListener('pointermove', e => { if (S.el !== el) return; const q = at(e, el); if (e.pointerType === 'mouse') S.now.over?.(q.x, q.y); });
    el.addEventListener('pointerleave', () => { if (S.el === el && !taken) S.pointer.inside = false; });
    el.addEventListener('pointerdown', e => { if (S.el !== el || e.target !== canvas || e.button) return; const q = at(e, el); sx = e.clientX; sy = e.clientY; st = performance.now(); taken = !!S.now.press?.(q.x, q.y); if (taken) canvas.setPointerCapture(e.pointerId); });
    el.addEventListener('touchstart', e => { if (taken) e.preventDefault(); }, { passive: false }); el.addEventListener('touchmove', e => { if (taken) e.preventDefault(); }, { passive: false });
    const up = e => { if (!taken) return; S.now.release?.(); if (e.type === 'pointerup' && Math.hypot(e.clientX - sx, e.clientY - sy) < 7 && performance.now() - st < 350) S.now.tap?.(S.pointer.x, S.pointer.y); setTimeout(() => taken = false, 0); }; el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('click', e => { if (S.el === el && e.target === canvas && !taken) { const q = at(e, el); S.now.tap?.(q.x, q.y); } });
  }
  live = S; pick(); S.play(false); await S.gl.compileAsync(S.scene, S.cam); pick(); S.draw(); root.classList.add('ready'); S.warm(); if (S.now?.name === 'word' || !S.now) say('Letters are out of place', 'Starts work'); window.__live = S;
}
start().catch(e => { console.warn('Robot unavailable:', e.message); root.classList.add('no3d'); say('Six letters in place', 'Rests. This browser cannot run it.'); });
