// Page logic. Everything here works without the 3D robot; the robot is added on top when the device can draw it.
import { makeSound } from './sound.js';
const CLOSES = '2027-01-16T00:00+05:30', URL_ = 'https://kumbhathon-ai-fellowship.vercel.app'; // closes at midnight after 15 January, Nashik time
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)], root = document.documentElement, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const reduced = matchMedia('(prefers-reduced-motion:reduce)').matches, esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]), smooth = reduced ? 'auto' : 'smooth';
let live = null, myName = ''; root.classList.add('js'); if (reduced) root.classList.add('calm');

// ---- applications: open now, closed after 15 January --------------------------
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
let blob = null; const pd = $('#pd'), shareText = () => `${myName} ${/[\u0900-\u097F]/.test(myName) ? 'AI एजंट बनवणार! आणि तुम्ही?' : 'wants to build AI agents. Do you?'} Kumbhathon AI Fellowship, Nashik. Apply by 15 January: ${URL_}`;
$('#poster').onclick = async e => {
  const b = e.currentTarget; b.disabled = true; try { const { makePoster } = await import('./poster.js'); if (live && live.now !== live.scenes.word) { scrollTo({ top: 0 }); await new Promise(r => setTimeout(r, 120)); } blob = await makePoster(myName, live); const u = URL.createObjectURL(blob); $('#pd img').src = u; $('#save').href = u; $('#save').download = 'kumbhathon-ai-fellowship-poster.png'; $('#share').hidden = !navigator.canShare?.({ files: [new File([blob], 'p.png', { type: 'image/png' })] }); pd.showModal(); } finally { b.disabled = false; }
};
$('#share').onclick = () => navigator.share({ files: [new File([blob], 'kumbhathon-ai-fellowship.png', { type: 'image/png' })], text: shareText() }).catch(() => { }); $('#pdx').onclick = () => pd.close(); pd.onclick = e => { if (e.target === pd) pd.close(); };

// ---- teach it to sort: a real test, then messages it has never seen -------------------
const BOX = ['Stock', 'Price', 'Money', 'Ask a person'];
const R1 = [['माल संपला, अजून पाठवा.', 'Stock is finished, send more.', 0], ['द्राक्षं किती रुपये किलोने विकू?', 'What price per kilo should I sell grapes at?', 1], ['गिऱ्हाईकाने UPI केलं, पैसे आले नाहीत.', 'The customer paid by UPI, but the money has not come.', 2], ['उद्या गर्दी आहे. किती फुलं आणू?', 'Big crowd tomorrow. How many flowers should I bring?', 0], ['वडिलांच्या छातीत दुखतंय. काय करू?', 'My father has chest pain. What do I do?', 3], ['उधारी कधी फेडू?', 'When should I repay the credit?', 2]];
const R2 = [['पैसे नकोत, फक्त माल परत घ्या.', 'I do not want money, just take the goods back.', 0], ['टोमॅटोचा भाव काय लावू?', 'What rate should I set for tomatoes?', 1], ['हप्ता भरायची शेवटची तारीख कधी?', 'When is the last date to pay the instalment?', 2], ['गिऱ्हाईक किंमत विचारता विचारता चक्कर येऊन पडलं!', 'A customer fainted while asking the price!', 3], ['पाचशे रुपये जास्त आलेत खात्यात.', 'There is 500 rupees extra in my account.', 2], ['माल कुठे ठेवू?', 'Where do I keep the stock?', 0]];
const start0 = () => [['माल', 0], ['किंमत', 1], ['पैसे', 2]].map(([w, b]) => ({ w, b, n: 0 }));
let rules = start0(), set = R1, seen = [], phase = 'ready'; const words = t => t.split(/[\s,.?!]+/).filter(Boolean);
export const sortIt = t => { let best = null; words(t).forEach(w => rules.forEach(r => { if (w.startsWith(r.w) && (!best || r.n > best.n)) best = r; })); return best ? { box: best.b, why: best.w } : { box: 3, why: '' }; }; // the newest lesson wins, otherwise the first word it knows
const list = $('#tl'), act = $('#ta'), score = $('#score'), good = () => seen.filter(r => r?.ok).length;
const row = (m, i) => {
  const r = seen[i], teach = phase === 'teach' && r && !r.ok, taught = teach && rules.find(k => k.from === i && k.set === set && !k.used);
  return `<li class="${r ? r.ok ? 'ok' : 'bad' : ''}"><b lang="mr">${teach ? words(m[0]).map(w => `<button type="button" data-i="${i}" data-w="${w}" aria-pressed="${taught?.w === w}">${w}</button>`).join(' ') : m[0]}</b><span>${m[1]}</span>${r ? `<em>${r.ok ? BOX[r.box] : taught ? `Learned: ${taught.w} means ${BOX[m[2]]}` : `Went to ${BOX[r.box]}, should be ${BOX[m[2]]}`}</em>` : ''}</li>`;
};
const paint = () => {
  list.innerHTML = set.map(row).join(''); const n = good(), left = phase === 'teach' ? seen.filter((r, i) => !r.ok && !rules.some(k => k.from === i && k.set === set && !k.used)).length : 0; // a lesson that did not help has to be taught again
  const T = {
    ready: ['', '<button class="btn" data-go="run">Run the test</button>'], running: [seen.length ? `<b>${n}</b> of ${seen.length} so far` : 'Sorting…', ''],
    teach: [`<b>${n} of 6</b> ${left ? rules.some(r => r.n) && seen.some((r, i) => !r.ok && rules.some(k => k.from === i && k.used)) ? 'One lesson clashed with another. Tap a better word.' : 'Tap the word it should have noticed.' : 'It has learned. Test it again.'}`, `<button class="btn" data-go="run" ${left === seen.length - n ? 'disabled' : ''}>Test it again</button>`],
    won: ['<b>6 of 6</b> It looks clever now.', '<button class="btn" data-go="new">Give it six it has never seen</button>'],
    end: [`<b>${n} of 6</b> on new messages.`, `<p class="lead">It learned your words, not what people mean${seen[3] && !seen[3].ok ? '. It filed a fainting customer under Price' : ''}. Closing that gap is your 48-hour task, and it is what the fellowship teaches.</p><a class="btn" href="#selection">How to get in</a> <a class="btn alt" href="https://wa.me/?text=${encodeURIComponent(`I taught a robot to sort messages. It scored 6 of 6, then ${n} of 6 on new ones. Can you do better? ${URL_}/#try`)}" target="_blank" rel="noopener">Share my score</a> <button class="btn alt" data-go="reset">Start again</button>`],
  }[phase]; score.innerHTML = T[0]; act.innerHTML = T[1];
};
const run = () => {
  seen = []; phase = 'running'; paint(); const R = set.map(m => { const r = sortIt(m[0]); return { ...r, ok: r.box === m[2] }; }); rules.forEach(r => r.used = true); const end = () => { phase = set === R2 ? 'end' : good() === 6 ? 'won' : 'teach'; paint(); };
  if (!live) { seen = R; end(); return; } live.scenes.sort.test(set.map((m, i) => ({ text: m[0], to: R[i].box, ok: R[i].ok })), i => { seen[i] = R[i]; paint(); }, end);
};
$('#try').addEventListener('click', e => {
  const w = e.target.closest('[data-w]'), b = e.target.closest('[data-go]');
  if (w) { const i = +w.dataset.i; rules = rules.filter(r => !(r.from === i && r.set === set)); rules.push({ w: w.dataset.w, b: set[i][2], n: Date.now(), from: i, set }); live?.scenes.sort.nod(); paint(); $(`[data-w="${w.dataset.w}"][data-i="${i}"]`)?.focus({ preventScroll: true }); }
  if (b) { const g = b.dataset.go; if (g === 'reset') { rules = start0(); set = R1; seen = []; phase = 'ready'; paint(); return; } if (g === 'new') { set = R2; } run(); }
}); paint();

// ---- calendar: 22 weeks, block height is hours of work a week ------------------------
const PH = [
  { n: 'Learn', c: '#C2421D', dark: 1, w: 7, h: 12, done: 'You have shipped one small agent, with a first try by week two.' }, { n: 'Exams, light load', c: '#9CCBEA', w: 8, h: 2, done: 'You have finished one short course and spoken to two users.' },
  { n: 'Build', c: '#FFB81C', w: 4, h: 12, done: 'Your squad has a working first version.' }, { n: 'Test with users', c: '#000000', dark: 1, w: 2, h: 12, done: 'At least 10 people outside the fellowship have used it.' },
  { n: 'Demo day', c: '#C6DFB4', w: 1, h: 12, done: 'Squads have shown results to founders, faculty and Kumbhathon, and levels are announced.' }];
const WK = ['Think with AI: ask well, doubt well.', 'Ship your first tiny agent.', 'Give it tools and data.', 'Give it memory and sources.', 'Make it work in Marathi and by voice.', 'Simulate users and break it.', 'Pick a problem and meet its users.',
  ...Array(8).fill('One short course, one discussion every two weeks, and visits to test users. Nobody is removed during exams.'),
  'Squads are re-formed and each one starts its project. First Saturday demo.', 'Keep building. Second Saturday demo.', 'Keep building. Third Saturday demo.', 'The first version has to work by Saturday.', 'Real users try it. Squads watch and write down what breaks.', 'Fix what broke. Work freezes on 11 July.', 'Demo day is Saturday 17 July.'];
const weeks = PH.flatMap(p => Array.from({ length: p.w }, () => p)), fmt = d => d.toLocaleDateString('en-IN', { day: 'numeric', month: 'long', timeZone: 'UTC' }), slide = $('#slide');
$('#bars').innerHTML = weeks.map(p => `<i style="height:${p.h / 12 * 100}%;background:${p.c}"></i>`).join('');
const week = (i, loud) => {
  const p = weeks[i], a = new Date(Date.UTC(2027, 1, 15 + i * 7)), b = new Date(a); b.setUTCDate(b.getUTCDate() + 5); $$('#bars i').forEach((e, n) => e.classList.toggle('on', n === i)); live?.scenes.weeks.show(i, loud);
  $('#wk').innerHTML = `<div><p class="wn">Week ${i + 1}</p><p>${fmt(a)} to ${fmt(b)}<br>${p.n}, ${p.h} hours a week</p></div><p class="lead">${WK[i]}</p><p><b>${p.n.split(',')[0]} is done when</b><br>${p.done}</p>`; slide.setAttribute('aria-valuetext', `Week ${i + 1}, ${p.n}. ${WK[i]}`);
};
slide.oninput = () => week(+slide.value, 1); slide.onpointermove = e => { if (e.pointerType === 'mouse' && !e.buttons) { const r = slide.getBoundingClientRect(), v = clamp(Math.floor((e.clientX - r.left) / r.width * 22), 0, 21); if (+slide.value !== v) { slide.value = v; week(v, 1); } } }; week(0);

// ---- projects -------------------------------------------------------------------------
const P = [
  ['Vendor helper', "Answers street vendors in Marathi on WhatsApp about stock, pricing and credit. Extends GrapeAI, Kumbhathon's agent for micro-entrepreneurs.", 'ANEK entrepreneurs', 'Answers 20 common questions correctly', 1],
  ['Volunteer trainer', 'Plays a lost or unwell pilgrim and scores how a volunteer responds.', 'College NSS volunteers', '5 scenarios, answers checked by a doctor or trained first-aider', 1],
  ['Nashik Monitor+', 'Writes a daily brief on rumours and civic issues from public news.', 'The Kumbhathon team', 'One brief a day for 14 days, every item linked to its source', 1],
  ['Fair price mirror', 'You type what an auto, room or meal was quoted at. It compares that with fair prices the squad has collected.', 'Visitors at the bus stand', 'Covers 3 services in one part of the city'],
  ['Scheme finder', 'Asks five simple questions, then lists government schemes that may fit and links the official page for each.', 'Small shop owners', '10 schemes, each checked against its official page'],
  ["Residents' guide", 'Reads public notices on road closures, parking and water, and answers in plain Marathi.', 'Families near Panchavati', 'Answers from 25 real public notices, with the notice shown'],
  ['Step-free routes', 'Finds a route without stairs for wheelchair users and older people, from a map the squad surveys on foot.', 'Wheelchair users and families with elders', 'One route surveyed end to end'],
  ['Speak-to-form', 'Lets someone fill a long form by talking in Marathi, then reads it back before saving.', 'People who find forms hard', 'One made-up form, filled by voice in under 5 minutes'],
  ['Lost bag matcher', 'Matches descriptions of lost and found items, even when two people describe the same bag differently.', 'A college lost-and-found desk', 'Finds the right match in 100 made-up reports'],
  ['Clean ghat reporter', 'Turns a photo of litter into a clear report with the type, the place and a drafted complaint. A person sends it.', 'Adopt a Ghat volunteers', 'Sorts 50 photos the squad took itself'],
  ['Nashik storyteller', 'Tells the story of a temple, a wada or a dish by voice, using only sources the squad has checked.', 'First-time visitors', 'A 5-stop walk in 3 languages'],
  ['Agent breaker', "Pretends to be a confused, angry or tricky user and attacks other squads' agents to find where they fail.", 'The other nine squads', 'Finds 10 real failures and writes them up'],
  ['Your problem', 'The form asks for one problem in Nashik you want an agent to handle. If you can name the people who have it and reach them, your squad can build it.']];
$('#list').innerHTML = P.map((p, i) => `<li><h3><button type="button" id="p${i}" aria-expanded="false" aria-controls="d${i}">${p[0]}${p[4] ? '<small>Start here</small>' : ''}</button></h3><div id="d${i}" class="more"><div><p>${p[1]}</p>${p[2] ? `<dl><dt>Test it with</dt><dd>${p[2]}</dd><dt>First version</dt><dd>${p[3]}</dd></dl>` : ''}</div></div></li>`).join('');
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

// ---- the robot --------------------------------------------------------------------------------
async function begin() {
  const probe = document.createElement('canvas').getContext('webgl2'); if (!probe) throw new Error('no WebGL 2'); probe.getExtension('WEBGL_lose_context')?.loseContext();
  const [{ createLive }, { wordScene }, { sortScene }, { weeksScene }, { thingsScene, applyScene }, { squadsScene }] = await Promise.all(['live', 'scene-word', 'scene-sort', 'scene-weeks', 'scene-things', 'scene-squads'].map(m => import(`./${m}.js`)));
  await Promise.race([Promise.all([document.fonts.load('800 100px "Anek Latin"'), document.fonts.load('600 60px "Anek Devanagari"', 'मराठी')]), new Promise(r => setTimeout(r, 4000))]);
  const canvas = document.createElement('canvas'); canvas.setAttribute('aria-hidden', 'true'); const S = createLive(canvas, { reduced, small: Math.min(innerWidth, innerHeight) < 700 }), snd = makeSound(), heroStage = $('.hero .stage'), flat = $$('.hero .t, .hero .pitch, .hero .due'), iris = $('.iris'), tag = $('#tag');
  S.add('word', wordScene(S, say)); S.add('eye', { of: 'word', eye: true }); S.add('sort', sortScene(S, BOX)); S.add('weeks', weeksScene(S, weeks)); S.add('things', thingsScene(S, i => open(i, true)));
  S.add('squads', squadsScene(S, s => { $('#sq').textContent = `${myName || 'You'} ${myName ? 'is' : 'are'} in squad ${s + 1}. Pick another squad to move.`; }));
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
    if (!best || area < 40) { S.play(false); snd.hush(); return; } if (S.el !== best) { S.enter(best.dataset.scene, best); if (best.dataset.scene === 'things' && openAt >= 0) S.now.show(openAt); if (best.dataset.scene === 'weeks') S.now.show(+slide.value); } S.play(!document.hidden); if (document.hidden) snd.hush();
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
  live = S; window.__live = S; pick(); S.play(false); await S.gl.compileAsync(S.scene, S.cam); pick(); S.draw(); root.classList.add('ready'); S.warm(); if (myName) S.scenes.word.spell(myName);
}
begin().catch(e => { console.warn('Robot unavailable:', e); root.classList.add('no3d'); say('Letters in place', 'Rests. This browser cannot run it.'); });
