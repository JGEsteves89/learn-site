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
    list.map(c => { const n = Object.keys((st[c.id] || {})).length;
      return `<a class="row" href="#/${c.id}"><div class="t"><b>${esc(c.title)}</b><span class="s">${esc(c.subtitle)}${n ? ' · ' + n + ' parts done' : ''}</span></div>›</a>`; }).join('') + '</div>';
}

function coursePage(c) {
  $crumb.textContent = c.title;
  const st = (load()[c.id] || {}), done = c.parts.filter(p => st[p.id]).length;
  const next = c.parts.find(p => !st[p.id]);
  $app.innerHTML = `<h1>${esc(c.title)}</h1><p>${esc(c.description)}</p>
  <div class="bar"><i style="width:${done / c.parts.length * 100}%"></i></div><p class="mute">${done} of ${c.parts.length} parts done</p>
  ${next ? `<a class="btn" href="#/${c.id}/${next.id}">${done ? 'Continue: ' : 'Start: '}${esc(next.title)}</a>` : '<p><b>All parts done. Well done!</b></p>'}
  ${done ? `<a class="btn alt" href="#/${c.id}/review">Quick review (5 questions from parts you did)</a>` : ''}
  ${c.questions ? `<a class="btn alt" href="#/${c.id}/perguntas">Perguntas e respostas</a>` : ''}
  <div class="list">${c.parts.map((p, i) => { const r = st[p.id];
    return `<a class="row ${r ? 'done' : ''}" href="#/${c.id}/${p.id}"><span class="n">${r ? '✓' : i + 1}</span><div class="t"><b>${esc(p.title)}</b><span class="s">${r ? 'Best score ' + r.score + '/' + r.total : esc(p.goal)}</span></div></a>`; }).join('')}</div>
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
    case 'think': return tag('Stop and think') + `<h2>${md(s.q)}</h2><p class="mute">Try to answer in your head first.</p><button class="btn alt" data-reveal>Show the answer</button><div class="box" hidden>${md(s.a)}</div>`;
    case 'summary': return tag('Summary') + `<h2>${esc(s.title)}</h2><ul>${s.items.map(x => `<li>${md(x)}</li>`).join('')}</ul>`;
    default: return (s.title ? `<h2>${esc(s.title)}</h2>` : '') + `<ul>${(s.bullets || []).map(x => `<li>${md(x)}</li>`).join('')}</ul>` + (s.note ? `<div class="box">${md(s.note)}</div>` : '');
  }
}

function slides(c, part, data) {
  $crumb.textContent = part.title;
  const all = data.slides.concat([{ t: 'summary', title: 'Summary of this part', items: data.summary }]);
  let i = 0;
  const idx = c.parts.indexOf(part);
  function draw() {
    $app.innerHTML = `<p class="mute">Part ${idx + 1} · slide ${i + 1} of ${all.length}</p><div class="bar"><i style="width:${(i + 1) / all.length * 100}%"></i></div>
    <div class="card" id="card">${slideHTML(all[i])}</div>
    <div class="nav"><button class="btn alt" id="prev" ${i ? '' : 'disabled'}>‹ Back</button>
    ${i < all.length - 1 ? '<button class="btn" id="next">Next ›</button>' : `<a class="btn" href="#/${c.id}/${part.id}/test">Start the test ›</a>`}</div>`;
    const r = $app.querySelector('[data-reveal]');
    if (r) r.onclick = () => { r.hidden = true; r.nextElementSibling.hidden = false; };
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
  function check(ok, q) { checked = true; if (ok) score++;
    document.getElementById('fb').innerHTML = `<div class="fb ${ok ? 'ok' : 'no'}"><b>${ok ? 'Correct.' : 'Not quite.'}</b> ${md(q.why || q.model || '')}</div>`;
    const b = document.getElementById('go'); b.textContent = i < qs.length - 1 ? 'Next question ›' : 'See my score ›'; b.disabled = false; b.onclick = () => { i++; checked = false; pick = null; i < qs.length ? draw() : finish(); window.scrollTo(0, 0); }; }
  function draw() {
    const q = qs[i];
    let body = '';
    if (q.type === 'mc') body = q.options.map((o, k) => `<button class="opt" data-k="${k}">${md(o)}</button>`).join('');
    if (q.type === 'tf') body = ['True', 'False'].map((o, k) => `<button class="opt" data-k="${k}">${o}</button>`).join('');
    if (q.type === 'num') body = `<input class="num" id="num" inputmode="decimal" placeholder="Your number"><p class="mute">${esc(q.unit || '')}</p>`;
    if (q.type === 'recall') body = '<p class="mute">Say the answer in your head, or write it down. Then check.</p>';
    $app.innerHTML = `<p class="mute">${q.from ? 'From: ' + esc(q.from) + ' · ' : ''}${q.review ? 'Review from ' + esc(q.review) + ' · ' : ''}Question ${i + 1} of ${qs.length}</p><div class="bar"><i style="width:${i / qs.length * 100}%"></i></div>
    <h2>${md(q.q)}</h2>${body}<div id="fb"></div><button class="btn" id="go" ${q.type === 'mc' || q.type === 'tf' ? 'disabled' : ''}>${q.type === 'recall' ? 'Show the answer' : 'Check'}</button>`;
    const go = document.getElementById('go');
    if (q.type === 'mc' || q.type === 'tf') {
      $app.querySelectorAll('.opt').forEach(o => o.onclick = () => { if (checked) return; pick = +o.dataset.k; $app.querySelectorAll('.opt').forEach(x => x.classList.remove('sel')); o.classList.add('sel'); go.disabled = false; });
      go.onclick = () => { const right = q.type === 'tf' ? (q.answer ? 0 : 1) : q.answer; $app.querySelectorAll('.opt').forEach((o, k) => { if (k === right) o.classList.add('right'); else if (k === pick) o.classList.add('wrong'); }); check(pick === right, q); };
    } else if (q.type === 'num') {
      go.onclick = () => { const v = parseFloat(document.getElementById('num').value.replace(',', '.')); if (isNaN(v)) return; const ok = Math.abs(v - q.answer) <= (q.tol || 0); check(ok, Object.assign({}, q, { why: `The answer is **${q.answer}${q.unit ? ' ' + q.unit : ''}**. ${q.why}` })); };
    } else {
      go.onclick = () => { go.hidden = true; document.getElementById('fb').innerHTML = `<div class="box"><b>Answer:</b> ${md(q.model)}</div><p>Did you get it?</p><button class="btn" id="y">Yes, I got it</button><button class="btn alt" id="n">Not quite</button>`;
        const fin = (ok) => { if (ok) score++; i++; i < qs.length ? draw() : finish(); window.scrollTo(0, 0); };
        document.getElementById('y').onclick = () => fin(true); document.getElementById('n').onclick = () => fin(false); };
    }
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
