'use strict';

const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = path.resolve(__dirname, '..');
const read = rel => fs.readFileSync(path.join(root, rel), 'utf8');

const ctx = {};
vm.createContext(ctx);
vm.runInContext(
  read('js/diagram.js') + '\n' + read('js/questions.js') + '\nthis.api = { Q, parse, compare, reference, links, norm, draw, esc };',
  ctx
);
const { Q, parse, compare, reference, links, norm, draw, esc } = ctx.api;

let passed = 0;
let failed = 0;

function test(name, fn) {
  try {
    fn();
    passed++;
    console.log('  ok   ' + name);
  } catch (err) {
    failed++;
    console.error('  FAIL ' + name + '\n       ' + String(err.message).split('\n').join('\n       '));
  }
}

function eq(actual, expected, label) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) throw new Error(`${label || 'value'}: expected ${e}, got ${a}`);
}

function ok(cond, msg) {
  if (!cond) throw new Error(msg || 'assertion failed');
}

console.log('Question bank');

test('has 28 questions split 8 easy / 10 medium / 10 hard', () => {
  eq(Q.length, 28, 'question count');
  eq([1, 2, 3].map(lv => Q.filter(q => q.level === lv).length), [8, 10, 10], 'per-level counts');
});

test('every question has a unique title, prompt, details and ref', () => {
  const titles = new Set();
  for (const q of Q) {
    ok(typeof q.title === 'string' && q.title.trim().length > 0, 'question with empty title');
    ok(!titles.has(q.title), 'duplicate title: ' + q.title);
    titles.add(q.title);
    ok([1, 2, 3].includes(q.level), q.title + ': invalid level');
    ok(typeof q.prompt === 'string' && q.prompt.length > 20, q.title + ': prompt too short');
    ok(Array.isArray(q.details) && q.details.length > 0 && q.details.every(d => typeof d === 'string' && d.trim()), q.title + ': details missing');
    ok(typeof q.ref === 'string' && q.ref.trim().length > 0, q.title + ': ref missing');
  }
});

test('every reference parses to tables and relationships that exist', () => {
  for (const q of Q) {
    const g = parse(q.ref);
    ok(g.ents.size >= 2, q.title + ': reference needs at least two entities');
    ok(g.rels.length >= 1, q.title + ': reference needs at least one relationship');
    for (const r of g.rels) {
      ok(g.ents.has(r.a) && g.ents.has(r.b), q.title + ': relationship points at a missing entity');
    }
  }
});

test('every reference scores 100% against itself and draws cleanly', () => {
  for (const q of Q) {
    eq(compare(parse(q.ref), parse(q.ref)).score, 100, q.title + ': self score');
    const svg = draw(reference(q.ref));
    ok(svg.startsWith('<svg'), q.title + ': reference should draw an SVG');
    ok(!/NaN/.test(svg), q.title + ': drawing contains NaN');
  }
});

test('every reference names at least one identifying column per table', () => {
  for (const q of Q) {
    for (const e of parse(q.ref).ents.values()) {
      ok(e.name.length > 0, q.title + ': entity without a name');
    }
    const withPk = reference(q.ref);
    for (const e of withPk.ents.values()) {
      ok(e.cols.some(c => /\bpk\b/.test(c)), q.title + ': reference table without pk: ' + e.name);
    }
  }
});

console.log('Matching');

test('norm() folds plurals and irregulars', () => {
  eq(norm('Posts'), 'post');
  eq(norm('categories'), 'category');
  eq(norm('quizzes'), 'quiz');
  eq(norm('status'), 'status');
  eq(norm('statuses'), 'status');
  eq(norm('addresses'), 'address');
  eq(norm('classes'), 'class');
  eq(norm('boxes'), 'box');
  eq(norm('post_tags'), 'posttag');
});

test('relationship syntax accepts either direction, column names and spacing', () => {
  eq(compare(parse('post > user'), parse('post>user')).score, 100);
  eq(compare(parse('user < post'), parse('post>user')).score, 100);
  eq(compare(parse('post.user_id > user.id'), parse('post>user')).score, 100);
  eq(compare(parse('// comment\npost   >   user  '), parse('post>user')).score, 100);
});

test('plural entity names score the same as singular ones', () => {
  const r = compare(parse('posts > users'), parse('post>user'));
  eq(r.score, 100);
  eq(r.xe, []);
  eq(r.me, []);
});

test('a join table with two many-to-one links matches many-to-many', () => {
  const r = compare(parse('post_tag>post;post_tag>tag'), parse('post<>tag'));
  eq(r.score, 100);
  eq(r.xe, []);
  eq(r.wrong, []);
});

test('wrong cardinality is reported and lowers the score', () => {
  const r = compare(parse('post-tag'), parse('post<>tag'));
  ok(r.score < 100, 'score should drop, got ' + r.score);
  eq(r.wrong.length, 1);
  ok(/many-to-many/i.test(r.wrong[0]), 'wrong row should explain the expected cardinality: ' + r.wrong[0]);
});

test('missing entities and relationships lower the score and are listed', () => {
  const missingRel = compare(parse('post;user'), parse('post>user'));
  eq(missingRel.score, 40);
  eq(missingRel.miss, ['post and user']);
  const missingEnt = compare(parse('post>user'), parse('post>user;comment>post'));
  ok(missingEnt.score < 100, 'score should drop');
  eq(missingEnt.me, ['comment']);
  eq(missingEnt.miss, ['comment and post']);
});

test('extra entities and relationships are reported without failing the match', () => {
  const r = compare(parse('post>user;tag'), parse('post>user'));
  eq(r.xe, ['tag']);
  eq(r.score, 100);
  const extraRel = compare(parse('post>user;tag>post'), parse('post>user'));
  eq(extraRel.extra, ['tag and post']);
});

test('tables without a primary key are flagged', () => {
  const r = compare(parse('post {\n  id int pk\n}\nuser {\n  name string\n}'), parse('post>user'));
  eq(r.nopk, ['user']);
  eq(compare(parse('post {\n  id int pk\n}\nuser {\n  id int pk\n}'), parse('post>user')).nopk, []);
});

test('self relationships parse and match', () => {
  const r = compare(parse('message>message'), parse('message>message'));
  eq(r.score, 100);
});

console.log('Reference answers and drawing');

test('reference() fills tables with pk and fk columns', () => {
  const g = reference('user;post>user;post<>tag');
  eq([...g.ents.values()].map(e => [e.name, e.cols]), [
    ['user', ['id int pk']],
    ['post', ['id int pk', 'user_id fk']],
    ['tag', ['id int pk']]
  ]);
});

test('draw() returns an empty-state hint when there are no tables', () => {
  const html = draw(parse(''));
  ok(html.includes('canvas-empty') && html.includes('Add a table'), 'unexpected empty state: ' + html);
});

test('draw() escapes labels and never emits NaN', () => {
  const svg = draw(parse('order_item {\n  id int pk\n  note text\n}\norder_item>order'));
  ok(svg.startsWith('<svg'), 'expected svg');
  ok(!/NaN/.test(svg), 'svg contains NaN');
  ok(svg.includes('order_item') && svg.includes('note text'), 'labels missing from svg');
  eq(esc('<a href="x">&</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&lt;/a&gt;');
});

console.log('Static assets');

test('index.html loads only local assets and every referenced file exists', () => {
  const html = read('index.html');
  const refs = [...html.matchAll(/<(?:script[^>]*\ssrc|link[^>]*\shref)="(?!data:)([^"]+)"/g)].map(m => m[1]);
  ok(refs.length >= 8, 'expected stylesheet and script tags, found ' + refs.length);
  for (const ref of refs) {
    ok(!/^https?:\/\//i.test(ref), 'external asset reference: ' + ref);
    ok(fs.existsSync(path.join(root, ref)), 'missing asset: ' + ref);
  }
});

test('vendored font CSS points at files that exist', () => {
  const css = read('vendor/fonts/ibm-plex.css');
  const files = [...new Set([...css.matchAll(/url\(([^)]+)\)/g)].map(m => m[1].replace(/['"]/g, '')))];
  eq(files.sort(), ['ibm-plex-mono-400.woff2', 'ibm-plex-mono-500.woff2', 'ibm-plex-mono-600.woff2', 'ibm-plex-sans.woff2'].sort());
  for (const f of files) ok(fs.existsSync(path.join(root, 'vendor/fonts', f)), 'missing font file: ' + f);
  ok(fs.existsSync(path.join(root, 'vendor/fonts/LICENSE.txt')), 'missing font license');
  ok(fs.existsSync(path.join(root, 'vendor/codemirror/LICENSE')), 'missing CodeMirror license');
});

test('app code has no external URLs', () => {
  const files = ['index.html', 'styles.css', 'js/app.js', 'js/diagram.js', 'js/questions.js'];
  for (const f of files) {
    const src = read(f).replace(/href="data:[^"]*"/g, '');
    const hit = src.match(/https?:\/\/[^\s'"`)]+/);
    ok(!hit, f + ' references an external URL: ' + (hit && hit[0]));
  }
});

console.log(`\n${passed} passed, ${failed} failed`);
process.exit(failed ? 1 : 0);
