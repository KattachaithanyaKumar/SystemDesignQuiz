const SYN = { conversation: 'chat', account_: 'user' };

function norm(n) {
  let k = n.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/ies$/, 'y').replace(/(ss|x|ch|tus)es$/, '$1').replace(/^quizzes$/, 'quiz');
  if (!/(ss|us|ia)$/.test(k)) k = k.replace(/s$/, '');
  return SYN[k] || k;
}

const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function parse(src) {
  const ents = new Map(), rels = [];
  let open = null;
  const ent = n => {
    const k = norm(n);
    if (!ents.has(k)) ents.set(k, { name: n, cols: [] });
    return k;
  };
  for (let line of src.split(/[\n;]/)) {
    line = line.replace(/\/\/.*/, '').replace(/\[.*?\]/g, '').trim();
    if (!line) continue;
    if (line === '}') { open = null; continue; }
    const m = line.match(/^([\w ]+?)\s*\{\s*(\})?$/);
    if (m) { const k = ent(m[1]); open = m[2] ? null : k; continue; }
    if (open) { ents.get(open).cols.push(line); continue; }
    const r = line.match(/^(\w+)(?:\.\w+)?\s*(<>|<|>|-)\s*(\w+)(?:\.\w+)?/);
    if (r) {
      let a = ent(r[1]), b = ent(r[3]), t = r[2];
      if (t === '<') { [a, b] = [b, a]; t = '>'; }
      rels.push({ a, b, t });
    } else if (/^\w+$/.test(line)) ent(line);
  }
  return { ents, rels };
}

function draw(g) {
  if (!g.ents.size) {
    return '<div class="canvas-empty">Add a table like <code>user {</code> with one column per line to see it here.</div>';
  }
  const list = [...g.ents], n = Math.ceil(Math.sqrt(list.length)), pos = {};
  let y = 22, W = 0;
  const HEAD = 32;
  for (let i = 0; i < list.length; i += n) {
    let h = 0;
    list.slice(i, i + n).forEach(([k, e], c) => {
      const w = Math.min(200, Math.max(150, ...[e.name, ...e.cols].map(t => t.length * 7.7 + 24)));
      const ht = HEAD + e.cols.length * 20 + 8;
      pos[k] = { x: 22 + c * 270, y, w, h: ht };
      h = Math.max(h, ht);
      W = Math.max(W, 252 + c * 270);
    });
    y += h + 68;
  }
  let lines = '', marks = '', boxes = '';
  for (const r of g.rels) {
    const a = pos[r.a], b = pos[r.b];
    const ends = { '>': ['*', '1'], '-': ['1', '1'], '<>': ['*', '*'] }[r.t];
    if (r.a === r.b) {
      const x = a.x + a.w, t = a.y + 8;
      lines += `<path d="M${x} ${t}h18q6 0 6 6v12q0 6 -6 6h-18" fill="none" stroke="var(--accent)" stroke-width="1.5" stroke-linejoin="round"/>`;
      marks += `<text x="${x + 34}" y="${t + 5}">${ends[0]}</text><text x="${x + 34}" y="${t + 28}">${ends[1]}</text>`;
      continue;
    }
    const ax = a.x + a.w / 2, ay = a.y + a.h / 2, dx = b.x + b.w / 2 - ax, dy = b.y + b.h / 2 - ay;
    const cut = p => Math.min(dx ? p.w / 2 / Math.abs(dx) : 9, dy ? p.h / 2 / Math.abs(dy) : 9);
    const p = cut(a), q = 1 - cut(b), len = Math.hypot(dx, dy);
    lines += `<line x1="${ax + dx * p}" y1="${ay + dy * p}" x2="${ax + dx * q}" y2="${ay + dy * q}" stroke="var(--accent)" stroke-width="1.5"/>`;
    [p + 15 / len, q - 15 / len].forEach((f, i) => {
      marks += `<text x="${ax + dx * f}" y="${ay + dy * f - 3}">${ends[i]}</text>`;
    });
  }
  const R = 9;
  for (const [k, e] of list) {
    const p = pos[k];
    const headerPath = `M${p.x} ${p.y + R}a${R} ${R} 0 0 1 ${R} -${R}h${p.w - 2 * R}a${R} ${R} 0 0 1 ${R} ${R}v${HEAD - R}h-${p.w}z`;
    boxes += `<g>` +
      `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${R}" fill="var(--surface)"/>` +
      `<path d="${headerPath}" fill="var(--surface-2)"/>` +
      `<rect x="${p.x}" y="${p.y}" width="${p.w}" height="${p.h}" rx="${R}" fill="none" stroke="var(--line-strong)" stroke-width="1.5"/>` +
      `<line x1="${p.x}" x2="${p.x + p.w}" y1="${p.y + HEAD}" y2="${p.y + HEAD}" stroke="var(--line)"/>` +
      `<text x="${p.x + 12}" y="${p.y + 21}" font-weight="600" fill="var(--ink)">${esc(e.name)}</text>` +
      e.cols.map((c, i) => `<text x="${p.x + 12}" y="${p.y + HEAD + 17 + i * 20}" fill="var(--mute)">${esc(c)}</text>`).join('') +
      `</g>`;
  }
  return `<svg width="${W}" height="${y}" font-size="12.5">${lines}<g fill="var(--ink)" font-weight="600" font-size="14" text-anchor="middle">${marks}</g>${boxes}</svg>`;
}

function links(g, ref) {
  let rels = g.rels;
  const ents = new Map(g.ents);
  if (ref) {
    for (const k of g.ents.keys()) {
      if (ref.ents.has(k)) continue;
      const out = rels.filter(r => r.a === k && r.t === '>');
      if (out.length === 2 && rels.filter(r => r.a === k || r.b === k).length === 2) {
        rels = rels.filter(r => r.a !== k).concat({ a: out[0].b, b: out[1].b, t: '<>' });
        ents.delete(k);
      }
    }
  }
  const map = new Map();
  for (const r of rels) {
    const [x, y] = [r.a, r.b].sort(), key = x + '|' + y;
    const type = r.t === '>' && r.a !== r.b
      ? 'many ' + g.ents.get(r.a).name + ' to one ' + g.ents.get(r.b).name
      : r.t === '>' ? 'many-to-one'
      : r.t === '-' ? 'one-to-one'
      : 'many-to-many';
    const sig = r.t === '>' ? '>' + r.a : r.t;
    if (!map.has(key)) map.set(key, { label: g.ents.get(r.a).name + ' and ' + g.ents.get(r.b).name, types: new Map() });
    map.get(key).types.set(sig, type);
  }
  return { ents, map };
}

function compare(user, ref) {
  const u = links(user, ref), r = links(ref);
  const me = [...r.ents].filter(([k]) => !u.ents.has(k)).map(x => x[1].name);
  const xe = [...u.ents].filter(([k]) => !r.ents.has(k)).map(x => x[1].name);
  const miss = [], wrong = [], extra = [];
  let found = 0, right = 0;
  for (const [k, v] of r.map) {
    const m = u.map.get(k);
    if (!m) { miss.push(v.label); continue; }
    found++;
    if ([...v.types.keys()].every(s => m.types.has(s))) right++;
    else wrong.push(`${v.label} should be ${[...v.types.values()].join(' and ')}`);
  }
  for (const [k, v] of u.map) if (!r.map.has(k)) extra.push(v.label);
  const score = Math.round(40 * (r.ents.size - me.length) / r.ents.size + 30 * found / r.map.size + 20 * right / r.map.size + (u.map.size ? 10 * found / u.map.size : 0));
  const nopk = [...user.ents.values()].filter(e => !e.cols.some(c => /\bpk\b/i.test(c))).map(e => e.name);
  return { score, me, miss, wrong, xe, extra, nopk };
}

function reference(src) {
  const g = parse(src);
  for (const e of g.ents.values()) e.cols = ['id int pk'];
  for (const r of g.rels) if (r.t !== '<>') g.ents.get(r.a).cols.push(norm(g.ents.get(r.b).name) + '_id fk');
  return g;
}
