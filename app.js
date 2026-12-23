// Learn site: no build, no server. Courses are JSON files in /courses (see COURSE-GUIDE.md).
const $app = document.getElementById('app'), $crumb = document.getElementById('crumb');
const KEY = 'learn:v1';
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
const save = (d) => { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch (e) {} };
const esc = (s) => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const md = (s) => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\n/g, '<br>');
const cache = {};
const get = async (url) => cache[url] || (cache[url] = await (await fetch(url)).json());
const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// Lesson position (separate key, so old saved results stay as they are): { courseId: { partId: {m: furthest slide index, n: slides} } }
const POS = 'learn:v1:pos';
const loadPos = () => { try { return JSON.parse(localStorage.getItem(POS)) || {}; } catch (e) { return {}; } };
const savePos = (cid, pid, m, n) => { try { const d = loadPos(); d[cid] = d[cid] || {}; const o = d[cid][pid]; if (o && o.m >= m && o.n === n) return; d[cid][pid] = { m: Math.max(m, o ? o.m : 0), n }; localStorage.setItem(POS, JSON.stringify(d)); } catch (e) {} };
// How much of one part is done, 0 to 1. A finished test = 1. Otherwise the share of slides seen.
const partFrac = (cid, pid, st, pos) => { if ((st[cid] || {})[pid]) return 1; const p = (pos[cid] || {})[pid]; return p ? Math.min(0.99, (p.m + 1) / p.n) : 0; };
const pct = (f) => Math.round(f * 100) + '%';
const barHTML = (f, cls) => `<div class="bar ${cls || ''}"><i style="width:${f * 100}%"></i></div>`;

let cleanup = null;
async function route() {
  if (cleanup) { cleanup(); cleanup = null; }
  const [, cid, pid, mode] = location.hash.replace('#', '').split('/');
  window.scrollTo(0, 0);
  try {
    if (!cid) return home();
    const course = await get(`courses/${cid}/course.json`);
    if (!pid) return coursePage(course);
    if (pid === 'perguntas') return perguntas(course, await get(`courses/${cid}/perguntas.json`));
    if (pid === 'review') return runTest(course, null, await reviewQuestions(course), 'Quick review');
    const part = course.parts.find(p => p.id === pid);
    const data = await get(`courses/${cid}/${pid}.json`);
    if (mode === 'test') return runTest(course, part, data.test, part.title);
    return slides(course, part, data);
  } catch (e) { $app.innerHTML = '<p>Sorry, this page could not load.</p><a class="btn" href="#/">Back to courses</a>'; }
}
window.addEventListener('hashchange', route); route();

async function home() {
  $crumb.textContent = '';
  const list = await get('courses/index.json'), st = load();
  $app.innerHTML = '<h1>What do you want to learn?</h1><p class="mute">Short slides, a summary, then a small test. Your progress stays on this device.</p><div class="list">' +
    list.map(c => { const n = Object.keys((st[c.id] || {})).length, tot = (c.subtitle.match(/in (\d+)/) || [])[1];
      return `<a class="row" href="#/${c.id}"><div class="t"><b>${esc(c.title)}</b><span class="s">${esc(c.subtitle)}${n ? ' · ' + n + ' parts done' : ''}</span>${n && tot ? barHTML(Math.min(1, n / tot), 'mini') : ''}</div>›</a>`; }).join('') + '</div>';
}

function coursePage(c) {
  $crumb.textContent = c.title;
  const stAll = load(), st = (stAll[c.id] || {}), pos = loadPos(), N = c.parts.length;
  const done = c.parts.filter(p => st[p.id]).length;
  const next = c.parts.find(p => !st[p.id]);
  const overall = c.parts.reduce((a, p) => a + partFrac(c.id, p.id, stAll, pos), 0) / N;
  const cur = next ? c.parts.indexOf(next) : -1, cf = next ? partFrac(c.id, next.id, stAll, pos) : 1;
  $app.innerHTML = `<h1>${esc(c.title)}</h1><p>${esc(c.description)}</p>
  <div class="over"><div class="ot"><b>Whole course: ${pct(overall)}</b><span>${done} of ${N} parts done</span></div>${barHTML(overall)}</div>
  ${next ? `<div class="cur"><span class="tag">Where you are now</span><b>Part ${cur + 1} of ${N}: ${esc(next.title)}</b>${cf ? `<span class="s">This part: ${pct(cf)} done</span>${barHTML(cf)}` : ''}
  <a class="btn" href="#/${c.id}/${next.id}">${done || cf ? 'Continue' : 'Start'} part ${cur + 1}</a></div>` : '<p><b>All parts done. Well done!</b></p>'}
  ${done ? `<a class="btn alt" href="#/${c.id}/review">Quick review (5 questions from parts you did)</a>` : ''}
  ${c.questions ? `<a class="btn alt" href="#/${c.id}/perguntas">Perguntas e respostas</a>` : ''}
  <h2 style="margin-top:22px">All parts</h2>
  <div class="list">${c.parts.map((p, i) => { const r = st[p.id], f = partFrac(c.id, p.id, stAll, pos);
    return `<a class="row ${r ? 'done' : ''} ${p === next ? 'now' : ''}" href="#/${c.id}/${p.id}"><span class="n">${r ? '✓' : i + 1}</span><div class="t"><b>${esc(p.title)}</b><span class="s">${r ? 'Done · best score ' + r.score + '/' + r.total : f ? pct(f) + ' of this part seen' : esc(p.goal)}</span>${!r && f ? barHTML(f, 'mini') : ''}</div></a>`; }).join('')}</div>
  <h2 style="margin-top:28px">Sources</h2><div class="src">${c.sources.map(s => `<p><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a></p>`).join('')}</div>
  <p class="mute">${esc(c.note || '')}</p>`;
}

function slideHTML(s) {
  const tag = (t) => `<div class="tag">${t}</div>`;
  switch (s.t) {
    case 'key': return tag('Key idea') + `<div class="big">${esc(s.term)}</div><p>${md(s.def)}</p>` + (s.note ? `<div class="box">${md(s.note)}</div>` : '');
    case 'example': return tag('Worked example') + `<h2>${esc(s.title)}</h2><p>${md(s.problem)}</p><ol class="steps">${s.steps.map(x => `<li>${md(x)}</li>`).join('')}</ol><div class="box"><b>${md(s.answer)}</b></div>`;
    case 'flow': return tag('Picture') + `<h2>${esc(s.title)}</h2><div class="flow">${s.items.map((x, i) => (i ? '<span>↓</span>' : '') + `<div>${md(x)}</div>`).join('')}</div><p class="cap">${md(s.caption || '')}</p>`;
    case 'bars': { const max = Math.max(...s.data.map(d => d[1]));
      return tag('Picture') + `<h2>${esc(s.title)}</h2><div class="bars">${s.data.map(d => `<div class="b"><div class="l"><span>${esc(d[0])}</span><b>${esc(d[1])}${esc(s.unit || '')}</b></div><div class="tr"><i style="width:${Math.max(2, d[1] / max * 100)}%"></i></div></div>`).join('')}</div><p class="cap">${md(s.caption || '')}</p>`; }
    case 'think': return tag('Stop and think') + `<h2>${md(s.q)}</h2>` + (s.options ? `${optionsHTML(s)}<div id="tfb"></div>` : `<button class="btn alt" data-reveal>Show the answer</button><div class="box" hidden>${md(s.a)}</div>`);
    case 'summary': return tag('Summary') + `<h2>${esc(s.title)}</h2><ul>${s.items.map(x => `<li>${md(x)}</li>`).join('')}</ul>`;
    default: return (s.title ? `<h2>${esc(s.title)}</h2>` : '') + `<ul>${(s.bullets || []).map(x => `<li>${md(x)}</li>`).join('')}</ul>` + (s.note ? `<div class="box">${md(s.note)}</div>` : '');
  }
}

// Multiple choice options, in random order (data-k keeps the original index).
const norm = (q) => q.type === 'tf' ? Object.assign({}, q, { options: ['True', 'False'], answer: q.answer ? 0 : 1 }) : q;
const optionsHTML = (q) => shuffle(q.options.map((o, k) => k)).map(k => `<button class="opt" data-k="${k}">${md(q.options[k])}</button>`).join('');
const markOptions = (right, pick) => $app.querySelectorAll('.opt').forEach(o => { const k = +o.dataset.k; o.classList.remove('sel'); if (k === right) o.classList.add('right'); else if (k === pick) o.classList.add('wrong'); });
const feedback = (ok, why) => `<div class="fb ${ok ? 'ok' : 'no'}"><b>${ok ? 'Correct.' : 'Not quite.'}</b> ${md(why || '')}</div>`;

function slides(c, part, data) {
  $crumb.textContent = part.title;
  const all = data.slides.concat([{ t: 'summary', title: 'Summary of this part', items: data.summary }]);
  let i = 0;
  const idx = c.parts.indexOf(part), N = c.parts.length;
  function draw() {
    savePos(c.id, part.id, i, all.length);
    const stAll = load(), pos = loadPos(), f = partFrac(c.id, part.id, stAll, pos);
    const overall = c.parts.reduce((a, p) => a + partFrac(c.id, p.id, stAll, pos), 0) / N;
    $app.innerHTML = `<p class="mute">Part ${idx + 1} of ${N} · slide ${i + 1} of ${all.length}</p>
    <div class="lbl"><span>This part</span><b>${pct(f)} done</b></div>${barHTML(f)}
    <div class="lbl"><span>Whole course</span><b>${pct(overall)} done</b></div>${barHTML(overall, 'thin')}
    <div class="card" id="card">${slideHTML(all[i])}</div>
    <div class="nav"><button class="btn alt" id="prev" ${i ? '' : 'disabled'}>‹ Back</button>
    ${i < all.length - 1 ? '<button class="btn" id="next">Next ›</button>' : `<a class="btn" href="#/${c.id}/${part.id}/test">Start the test ›</a>`}</div>`;
    const r = $app.querySelector('[data-reveal]');
    if (r) r.onclick = () => { r.hidden = true; r.nextElementSibling.hidden = false; };
    const s = all[i]; let done = false;
    $app.querySelectorAll('.opt').forEach(o => o.onclick = () => { if (done) return; done = true; const k = +o.dataset.k; markOptions(s.answer, k); document.getElementById('tfb').innerHTML = feedback(k === s.answer, s.why); });
    const p = document.getElementById('prev'), n = document.getElementById('next');
    if (p) p.onclick = () => go(-1); if (n) n.onclick = () => go(1);
  }
  function go(d) { const j = i + d; if (j < 0 || j >= all.length) return; i = j; draw(); window.scrollTo(0, 0); }
  const key = (e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); };
  let x0 = null, y0 = null;
  const ts = (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; };
  const te = (e) => { if (x0 === null) return; const dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) go(dx < 0 ? 1 : -1); };
  document.addEventListener('keydown', key); document.addEventListener('touchstart', ts, { passive: true }); document.addEventListener('touchend', te);
  cleanup = () => { document.removeEventListener('keydown', key); document.removeEventListener('touchstart', ts); document.removeEventListener('touchend', te); };
  draw();
}

async function reviewQuestions(c) {
  const st = load()[c.id] || {}; let pool = [];
  for (const p of c.parts) if (st[p.id]) pool = pool.concat((await get(`courses/${c.id}/${p.id}.json`)).test.map(q => Object.assign({ from: p.title }, q)));
  return shuffle(pool).slice(0, 5);
}

function runTest(c, part, qs, title) {
  $crumb.textContent = title;
  let i = 0, score = 0, checked = false, pick = null;
  function draw() {
    const q = norm(qs[i]);
    $app.innerHTML = `<p class="mute">${q.from ? 'From: ' + esc(q.from) + ' · ' : ''}${q.review ? 'Review from ' + esc(q.review) + ' · ' : ''}Question ${i + 1} of ${qs.length}</p><div class="bar"><i style="width:${i / qs.length * 100}%"></i></div>
    <h2>${md(q.q)}</h2>${optionsHTML(q)}<div id="fb"></div><button class="btn" id="go" disabled>Check</button>`;
    const go = document.getElementById('go');
    $app.querySelectorAll('.opt').forEach(o => o.onclick = () => { if (checked) return; pick = +o.dataset.k; $app.querySelectorAll('.opt').forEach(x => x.classList.remove('sel')); o.classList.add('sel'); go.disabled = false; });
    go.onclick = () => {
      checked = true; const ok = pick === q.answer; if (ok) score++;
      markOptions(q.answer, pick); document.getElementById('fb').innerHTML = feedback(ok, q.why);
      go.textContent = i < qs.length - 1 ? 'Next question ›' : 'See my score ›';
      go.onclick = () => { i++; checked = false; pick = null; i < qs.length ? draw() : finish(); window.scrollTo(0, 0); };
    };
  }
  function finish() {
    const total = qs.length, pass = score / total >= 0.7;
    if (part) { const d = load(); d[c.id] = d[c.id] || {}; const old = d[c.id][part.id]; d[c.id][part.id] = { score: Math.max(score, old ? old.score : 0), total, date: new Date().toISOString().slice(0, 10) }; save(d); }
    const idx = part ? c.parts.indexOf(part) : -1, nxt = part && c.parts[idx + 1];
    $app.innerHTML = `<h1>${pass ? 'Well done!' : 'Good try.'}</h1><div class="score">${score} / ${total}</div>
    <p>${pass ? (part ? 'This part is marked as done.' : 'Nice memory.') : 'Look at the summary again, then try the test once more. Trying to remember is how learning sticks.'}</p>
    ${part ? `<a class="btn alt" href="#/${c.id}/${part.id}">Read the slides again</a><a class="btn alt" href="#/${c.id}/${part.id}/test" id="again">Try the test again</a>` : ''}
    ${nxt ? `<a class="btn" href="#/${c.id}/${nxt.id}">Next part: ${esc(nxt.title)} ›</a>` : ''}<a class="btn ${nxt ? 'alt' : ''}" href="#/${c.id}">Back to the course</a>`;
    const a = document.getElementById('again'); if (a) a.onclick = (e) => { e.preventDefault(); i = 0; score = 0; qs = shuffle(qs); draw(); };
  }
  if (!qs.length) { $app.innerHTML = '<p>No questions yet.</p>'; return; }
  draw();
}

// Perguntas page: Q&A saved for a course (see QUESTIONS-GUIDE.md). Newest first.
function perguntas(c, d) {
  $crumb.textContent = d.title;
  $app.innerHTML = `<h1>${esc(d.title)}</h1><p class="mute">${esc(d.intro || '')}</p>` +
    d.entries.slice().reverse().map(e => `<div class="card qa" style="min-height:0;margin:14px 0">
      <div class="tag">Pergunta</div><h2>${esc(e.q)}</h2>
      <p>${(e.methods || []).map(m => `<span class="chip">${esc(m)}</span>`).join(' ')}</p>
      ${e.a.map(x => `<p>${md(x)}</p>`).join('')}
      <div class="box"><b>Exemplo:</b> ${md(e.example)}</div></div>`).join('') +
    `<a class="btn alt" href="#/${c.id}">Voltar ao curso</a>`;
}
