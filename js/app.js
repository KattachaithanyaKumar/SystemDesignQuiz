const $ = id => document.getElementById(id);
const LEVELS = ['Easy', 'Medium', 'Hard'];
const STARTER = 'user {\n  id int pk\n  name string\n}\n';
const reduceMotion = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const reveal = el => el && el.scrollIntoView({ behavior: reduceMotion() ? 'auto' : 'smooth', block: 'nearest' });
const shuffle = a => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
};

CodeMirror.defineMode('erd', () => ({
  token(st) {
    if (st.match('//')) { st.skipToEnd(); return 'comment'; }
    if (st.match(/^(<>|<|>|-)/)) return 'operator';
    if (st.match(/^(int|bigint|string|text|boolean|decimal|float|date|timestamp|uuid|json|enum)\b/)) return 'atom';
    if (st.match(/^(pk|fk|unique|null)\b/)) return 'keyword';
    if (!st.match(/^\w+/)) st.next();
    return null;
  }
}));

function hint(cm) {
  const c = cm.getCursor(), before = cm.getLine(c.line).slice(0, c.ch), word = before.match(/\w*$/)[0];
  const head = before.slice(0, c.ch - word.length);
  const g = parse(cm.getValue()), tables = [...g.ents.values()];
  const cols = e => e.cols.map(x => x.split(/\s+/)[0]);
  const text = cm.getRange({ line: 0, ch: 0 }, c), inside = text.lastIndexOf('{') > text.lastIndexOf('}');
  const dot = head.match(/(\w+)\.$/);
  let list;
  if (dot) { const e = g.ents.get(norm(dot[1])); list = e ? cols(e) : []; }
  else if (inside) {
    const n = head.trim().split(/\s+/).filter(Boolean).length;
    list = n === 0 ? ['id', 'name', 'title', 'email', 'status', 'created_at', 'updated_at', ...tables.map(e => norm(e.name) + '_id')]
      : n === 1 ? ['int', 'bigint', 'string', 'text', 'boolean', 'decimal', 'float', 'date', 'timestamp', 'uuid', 'json', 'enum']
      : ['pk', 'fk', 'unique', 'null'];
  } else list = [...tables.map(e => e.name), ...tables.flatMap(e => cols(e).map(x => e.name + '.' + x))];
  const w = word.toLowerCase();
  list = [...new Set(list)].filter(x => x.toLowerCase().startsWith(w) && x !== word);
  return { list, from: { line: c.line, ch: c.ch - word.length }, to: c };
}

const suggest = cm => cm.showHint({ hint, completeSingle: false });
const ed = CodeMirror.fromTextArea($('code'), {
  mode: 'erd',
  lineNumbers: true,
  autoCloseBrackets: true,
  matchBrackets: true,
  indentUnit: 2,
  extraKeys: {
    'Ctrl-Space': suggest,
    Tab: cm => cm.somethingSelected() ? cm.indentSelection('add') : cm.replaceSelection('  ')
  }
});
ed.on('inputRead', (cm, o) => {
  if (!cm.state.completionActive && /[\w.]$/.test(o.text[0])) suggest(cm);
});

let cur = -1, deck = [], store = { code: {}, done: [] };
try {
  const saved = JSON.parse(localStorage.getItem('erdojo'));
  const titles = new Set(Q.map(q => q.title));
  if (saved && typeof saved === 'object') {
    const code = {};
    if (saved.code && typeof saved.code === 'object') {
      for (const [k, v] of Object.entries(saved.code)) if (titles.has(k) && typeof v === 'string') code[k] = v;
    }
    const done = Array.isArray(saved.done) ? [...new Set(saved.done.filter(t => titles.has(t)))] : [];
    store = { code, done };
  }
} catch (e) {}
const save = () => { try { localStorage.setItem('erdojo', JSON.stringify(store)); } catch (e) {} };

function stats() {
  $('stats').textContent = `${store.done.length} of ${Q.length} solved`;
  $('progressBar').style.width = (Q.length ? Math.min(100, store.done.length / Q.length * 100) : 0) + '%';
}

const render = () => {
  const g = parse(ed.getValue()), n = g.ents.size, r = g.rels.length;
  $('view').innerHTML = draw(g);
  $('view').setAttribute('aria-label', n
    ? `Diagram preview: ${n} ${n === 1 ? 'entity' : 'entities'}, ${r} ${r === 1 ? 'relationship' : 'relationships'}`
    : 'Diagram preview: no tables yet');
};

function renderQuestion(q) {
  $('title').textContent = q.title;
  $('prompt').textContent = q.prompt;
  $('badge').textContent = LEVELS[q.level - 1];
  $('badge').dataset.level = q.level;
  $('expect-list').replaceChildren(...q.details.map(text => {
    const li = document.createElement('li');
    li.textContent = text;
    return li;
  }));
  const g = parse(q.ref), rels = links(g).map.size;
  $('target').textContent = `Target scope: about ${g.ents.size} entities and ${rels} relationship${rels === 1 ? '' : 's'}.`;
  $('solved').hidden = !store.done.includes(q.title);
}

const page = $('page');
const tabs = { brief: $('tabBrief'), schema: $('tabSchema'), diagram: $('tabDiagram') };
const wideMq = window.matchMedia('(min-width: 900px)');
const refreshEditor = () => { if (ed.getWrapperElement().offsetParent !== null) ed.refresh(); };
const syncOutput = () => { $('output').hidden = !$('result').innerHTML && !$('ref').innerHTML; };

function setView(name) {
  if (!tabs[name]) name = 'schema';
  page.dataset.view = name;
  for (const [key, btn] of Object.entries(tabs)) {
    const on = key === name;
    btn.setAttribute('aria-selected', on);
    btn.tabIndex = on ? 0 : -1;
  }
  if (name === 'schema') { refreshEditor(); requestAnimationFrame(refreshEditor); }
}

for (const [name, btn] of Object.entries(tabs)) {
  btn.onclick = () => setView(name);
  btn.addEventListener('keydown', e => {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    const visible = Object.values(tabs).filter(b => b.offsetParent !== null);
    if (visible.length < 2) return;
    e.preventDefault();
    const nextBtn = visible[(visible.indexOf(btn) + (e.key === 'ArrowRight' ? 1 : visible.length - 1)) % visible.length];
    setView(Object.keys(tabs).find(k => tabs[k] === nextBtn));
    nextBtn.focus();
  });
}

let resizeTick = 0;
const onViewportChange = () => {
  if (wideMq.matches && page.dataset.view === 'brief') setView('schema');
  cancelAnimationFrame(resizeTick);
  resizeTick = requestAnimationFrame(refreshEditor);
};
if (wideMq.addEventListener) wideMq.addEventListener('change', onViewportChange);
else if (wideMq.addListener) wideMq.addListener(onViewportChange);
window.addEventListener('resize', onViewportChange);

const helpDialog = $('helpDialog');
$('help').onclick = () => { helpDialog.showModal(); helpDialog.focus(); };
$('helpClose').onclick = () => helpDialog.close();
helpDialog.addEventListener('click', e => { if (e.target === helpDialog) helpDialog.close(); });

function next() {
  const lv = +$('level').value;
  if (!deck.length) {
    deck = shuffle(Q.map((q, i) => i).filter(i => (!lv || Q[i].level === lv) && i !== cur));
    deck.sort((a, b) => store.done.includes(Q[b].title) - store.done.includes(Q[a].title));
  }
  cur = deck.pop();
  const q = Q[cur];
  ed.setValue(store.code[q.title] ?? STARTER);
  ed.clearHistory();
  $('result').innerHTML = '';
  $('ref').innerHTML = '';
  $('show').textContent = 'Show reference answer';
  renderQuestion(q);
  setView(wideMq.matches ? 'schema' : 'brief');
  render();
  syncOutput();
}

ed.on('change', (cm, o) => {
  if (o.origin === 'setValue') return;
  store.code[Q[cur].title] = cm.getValue();
  save();
  render();
  $('result').innerHTML = '';
  syncOutput();
});

$('next').onclick = next;
$('level').onchange = () => { deck = []; next(); };

$('check').onclick = () => {
  const q = Q[cur];
  const r = compare(parse(ed.getValue()), parse(q.ref));
  const pass = r.score >= 75;
  if (pass && !store.done.includes(q.title)) { store.done.push(q.title); save(); stats(); }
  $('solved').hidden = !store.done.includes(q.title);
  const rows = [];
  const row = (cls, label, items) => {
    if (items.length) rows.push(`<div class="frow ${cls}"><span class="frow-label">${label}</span> <span class="frow-val">${items.map(esc).join(', ')}</span></div>`);
  };
  row('bad', 'Missing entities', r.me);
  row('bad', 'Missing relationships', r.miss);
  row('bad', 'Wrong cardinality', r.wrong);
  row('plain', 'Extra entities (may still be valid)', r.xe);
  row('plain', 'Extra relationships', r.extra);
  row('warn', 'Entities without a primary key', r.nopk);
  $('result').innerHTML = `<div class="feedback ${pass ? 'pass' : 'fail'}">
    <div class="feedback-top">
      <span class="score">${r.score}%</span>
      <div class="feedback-verdict">
        <strong>${pass ? 'Passed' : 'Not there yet'}</strong>
        <span>${pass ? '75% match is needed to pass.' : '75% match is needed to pass — close the gaps below and check again.'}</span>
      </div>
    </div>
    ${rows.length ? `<div class="feedback-rows">${rows.join('')}</div>` : ''}
  </div>`;
  syncOutput();
  reveal($('result'));
};

$('show').onclick = () => {
  const open = $('ref').innerHTML;
  $('ref').innerHTML = open ? '' : `<div class="panel ref-panel">
    <div class="panel-head">
      <h2 class="panel-title">Reference answer</h2>
      <span class="panel-meta">One valid solution</span>
    </div>
    <div class="canvas">${draw(reference(Q[cur].ref))}</div>
  </div>`;
  $('show').textContent = open ? 'Show reference answer' : 'Hide reference answer';
  syncOutput();
  if (!open) reveal($('ref'));
};

$('reset').onclick = () => {
  const q = Q[cur];
  delete store.code[q.title];
  const i = store.done.indexOf(q.title);
  if (i > -1) store.done.splice(i, 1);
  save();
  stats();
  ed.setValue(STARTER);
  ed.clearHistory();
  $('result').innerHTML = '';
  $('ref').innerHTML = '';
  $('show').textContent = 'Show reference answer';
  $('solved').hidden = true;
  syncOutput();
  render();
};

stats();
next();
