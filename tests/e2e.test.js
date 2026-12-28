'use strict';

const { spawnSync } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');

function findBrowser() {
  if (process.env.CHROME_PATH && fs.existsSync(process.env.CHROME_PATH)) return process.env.CHROME_PATH;
  const pf = process.env.PROGRAMFILES || 'C:\\Program Files';
  const pf86 = process.env['PROGRAMFILES(X86)'] || 'C:\\Program Files (x86)';
  const local = process.env.LOCALAPPDATA || '';
  const candidates = process.platform === 'win32'
    ? [
        path.join(pf, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(pf86, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(local, 'Google', 'Chrome', 'Application', 'chrome.exe'),
        path.join(pf, 'Microsoft', 'Edge', 'Application', 'msedge.exe'),
        path.join(pf86, 'Microsoft', 'Edge', 'Application', 'msedge.exe')
      ]
    : process.platform === 'darwin'
      ? [
          '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
          '/Applications/Chromium.app/Contents/MacOS/Chromium',
          '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge'
        ]
      : ['/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser', '/snap/bin/chromium'];
  return candidates.find(p => p && fs.existsSync(p)) || null;
}

const browser = findBrowser();
if (!browser) {
  console.log('SKIP e2e tests: no Chrome/Chromium/Edge found. Set CHROME_PATH to a browser binary to run them.');
  process.exit(0);
}

const harness = pathToFileURL(path.join(__dirname, 'harness.html')).href;
const tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'erdrill-e2e-'));

function decode(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function run(width, height, scenario, theme) {
  const profile = fs.mkdtempSync(path.join(tmpRoot, 'profile-'));
  const url = `${harness}?w=${width}&h=${height}&s=${scenario}${theme ? '&theme=' + theme : ''}`;
  const args = [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--allow-file-access-from-files',
    '--disable-background-networking',
    '--proxy-server=http://127.0.0.1:9',
    '--host-resolver-rules=MAP * ~NOTFOUND',
    '--no-first-run',
    '--user-data-dir=' + profile,
    '--window-size=1300,1000',
    '--virtual-time-budget=15000',
    '--dump-dom',
    url
  ];
  const res = spawnSync(browser, args, { encoding: 'utf8', timeout: 90000, maxBuffer: 64 * 1024 * 1024 });
  if (res.error) throw res.error;
  const out = res.stdout || '';
  const hit = out.match(/METRICS (\{[^<]*\})<\/pre>/);
  if (!hit) {
    const err = out.match(/ERROR [^<]*/);
    throw new Error(`no metrics from "${scenario}" ${width}x${height}${err ? ': ' + err[0] : ''}`);
  }
  return JSON.parse(decode(hit[1]));
}

let checks = 0;
let scenarios = 0;
let failures = 0;

function scenario(name, fn) {
  scenarios++;
  try {
    fn();
    console.log('  ok   ' + name);
  } catch (err) {
    failures++;
    console.error('  FAIL ' + name + '\n       ' + String(err.message).split('\n').join('\n       '));
  }
}

function expect(cond, msg) {
  checks++;
  if (!cond) throw new Error(msg || 'expectation failed');
}

const noErrors = m => expect(m.errors.length === 0, 'page errors: ' + JSON.stringify(m.errors));
const savedOf = m => JSON.parse(m.saved);

try {
  scenario('desktop 1280x900: brief rail and workspace fill the viewport', () => {
    const m = run(1280, 900, 'layout');
    noErrors(m);
    expect(m.view === 'schema', 'expected schema view, got ' + m.view);
    expect(m.title.length > 0, 'missing question title');
    expect(m.stats === '0 of 28 solved', 'unexpected stats: ' + m.stats);
    expect(m.tabsDisplay === 'none', 'tabs should be hidden at 1280px, got ' + m.tabsDisplay);
    expect(m.tabBriefDisplay === 'none', 'brief tab should be hidden at 1280px');
    expect(m.doc[0] === m.inner[0] && m.doc[1] === m.inner[1], `page should not scroll: doc ${m.doc} vs viewport ${m.inner}`);
    expect(m.brief.w >= 300 && m.brief.w <= 370 && m.brief.h > 300, 'brief rail size unexpected: ' + JSON.stringify(m.brief));
    expect(m.schema.w > 0 && m.diagram.w > 0, 'both panels should be visible at 1280px');
    expect(m.cm.h > 300 && m.cmLines >= 4, 'editor should be visible and rendered: ' + JSON.stringify(m.cm) + ' lines=' + m.cmLines);
    expect(m.fontsLoaded >= 1, 'vendored fonts should load with the network blocked, loaded=' + m.fontsLoaded);
    expect(m.outputHidden === true, 'output tray should start hidden');
    expect(m.briefRole === 'tabpanel', 'brief should be a tabpanel');
    expect(m.viewLabel === 'Diagram preview: 1 entity, 0 relationships', 'unexpected diagram label: ' + m.viewLabel);
  });

  scenario('mid 1000x800: brief rail stays, tabs switch between schema and diagram', () => {
    const m = run(1000, 800, 'layout');
    noErrors(m);
    expect(m.view === 'schema', 'expected schema view, got ' + m.view);
    expect(m.tabsDisplay === 'flex', 'tabs should be visible at 1000px, got ' + m.tabsDisplay);
    expect(m.tabBriefDisplay === 'none', 'brief tab should be hidden at 1000px');
    expect(m.brief.w >= 300 && m.brief.w <= 370, 'brief rail should stay visible at 1000px, got ' + JSON.stringify(m.brief));
    expect(m.tabs === 'tabBrief:false:-1,tabSchema:true:0,tabDiagram:false:-1', 'tab roving state: ' + m.tabs);
    expect(m.schema.w > 0, 'schema panel should be visible on the schema tab');
    expect(m.diagram.w === 0, 'diagram panel should be hidden while on schema tab, got ' + m.diagram.w);
    expect(m.work.w > 0 && m.work.h > 300, 'workspace size unexpected: ' + JSON.stringify(m.work));
    expect(m.cm.h > 300 && m.cmLines >= 4, 'editor should be visible: ' + JSON.stringify(m.cm));
    expect(m.doc[0] === m.inner[0] && m.doc[1] === m.inner[1], `page should not scroll: doc ${m.doc} vs viewport ${m.inner}`);
  });

  scenario('mid 1000x800: diagram tab swaps the schema panel', () => {
    const m = run(1000, 800, 'diagram');
    noErrors(m);
    expect(m.view === 'diagram', 'expected diagram view, got ' + m.view);
    expect(m.diagram.w > 0, 'diagram panel should be visible on diagram tab');
    expect(m.schema.w === 0, 'schema panel should be hidden on diagram tab, got ' + m.schema.w);
    expect(m.canvas.w > 0 && m.canvas.h > 0, 'diagram canvas size unexpected: ' + JSON.stringify(m.canvas));
    expect(m.tabs === 'tabBrief:false:-1,tabSchema:false:-1,tabDiagram:true:0', 'tab roving state: ' + m.tabs);
    expect(m.doc[0] === m.inner[0] && m.doc[1] === m.inner[1], `page should not scroll: doc ${m.doc} vs viewport ${m.inner}`);
  });

  scenario('mobile 390x844: brief tab is the default view', () => {
    const m = run(390, 844, 'layout');
    noErrors(m);
    expect(m.view === 'brief', 'expected brief view, got ' + m.view);
    expect(m.tabsDisplay === 'flex', 'tabs should be visible on mobile');
    expect(m.tabBriefDisplay !== 'none', 'brief tab should be visible on mobile');
    expect(m.brief.w > 0 && m.brief.h > 0, 'brief panel should be visible on mobile');
    expect(m.work.w === 0, 'workspace should be hidden on brief tab, got ' + m.work.w);
    expect(m.outputHidden === true, 'output tray should start hidden');
    expect(m.doc[0] <= 390, 'horizontal overflow on mobile: ' + m.doc[0]);
    expect(m.briefRole === 'tabpanel', 'brief should be a tabpanel');
    expect(m.tabs === 'tabBrief:true:0,tabSchema:false:-1,tabDiagram:false:-1', 'tab roving state: ' + m.tabs);
  });

  scenario('mobile 390x844: schema tab shows only the editor', () => {
    const m = run(390, 844, 'schema');
    noErrors(m);
    expect(m.view === 'schema', 'expected schema view, got ' + m.view);
    expect(m.brief.w === 0, 'brief panel should be hidden on schema tab, got ' + m.brief.w);
    expect(m.work.w > 0 && m.work.h > 0, 'workspace should be visible on schema tab');
    expect(m.schema.w > 0, 'schema panel should be visible on schema tab');
    expect(m.diagram.w === 0, 'diagram panel should be hidden on schema tab');
    expect(m.cm.h > 300 && m.cmLines >= 4, 'editor should be visible: ' + JSON.stringify(m.cm));
    expect(m.doc[0] <= 390, 'horizontal overflow on mobile: ' + m.doc[0]);
  });

  scenario('mobile 390x844: arrow keys move between visible tabs', () => {
    const m = run(390, 844, 'arrow');
    noErrors(m);
    expect(m.view === 'diagram', 'expected diagram view, got ' + m.view);
    expect(m.canvas.w > 0 && m.canvas.h > 0, 'diagram canvas size unexpected: ' + JSON.stringify(m.canvas));
    expect(m.tabs === 'tabBrief:false:-1,tabSchema:false:-1,tabDiagram:true:0', 'tab roving state: ' + m.tabs);
    expect(m.focused === 'tabDiagram', 'focus should move with selection, got ' + m.focused);
  });

  scenario('mobile 390x844: starter schema fails the check without saving progress', () => {
    const m = run(390, 844, 'checkfail');
    noErrors(m);
    expect(m.outputHidden === false, 'feedback should be visible after checking');
    expect(m.resultScore !== null && m.resultScore < 75, 'starter should fail, score=' + m.resultScore);
    expect(m.resultText.includes('Not there yet'), 'verdict text: ' + m.resultText);
    expect(m.saved === null, 'failed check should not save progress, got ' + m.saved);
    expect(m.solvedHidden === true, 'solved note should stay hidden');
  });

  scenario('mobile 390x844: help opens the dialog', () => {
    const m = run(390, 844, 'help');
    noErrors(m);
    expect(m.dialogOpen === true, 'help dialog should be open');
  });

  scenario('desktop 1280x900: a correct answer passes, scores 100 and saves progress', () => {
    const m = run(1280, 900, 'pass');
    noErrors(m);
    const saved = savedOf(m);
    expect(m.resultScore === 100, 'expected 100%, got ' + m.resultScore);
    expect(m.resultText.includes('Passed'), 'verdict text: ' + m.resultText);
    expect(m.outputHidden === false, 'feedback should be visible after checking');
    expect(m.solvedHidden === false, 'solved note should be visible');
    expect(m.stats.startsWith('1 of 28'), 'stats should count the solved question: ' + m.stats);
    expect(Array.isArray(saved.done) && saved.done.length === 1 && saved.done[0] === m.passedTitle, 'saved progress: ' + m.saved);
    expect(m.refOpen === false, 'reference answer should stay closed');
    expect(m.doc[0] === m.inner[0] && m.doc[1] === m.inner[1], `page should not scroll: doc ${m.doc} vs viewport ${m.inner}`);
  });

  scenario('desktop 1280x900: solved progress survives a reload', () => {
    const m = run(1280, 900, 'persist');
    noErrors(m);
    const saved = savedOf(m);
    expect(m.stats.startsWith('1 of 28'), 'stats should persist across reload: ' + m.stats);
    expect(Array.isArray(saved.done) && saved.done.includes(m.passedTitle), 'saved progress: ' + m.saved);
    expect(m.saved.includes(m.passedTitle), 'saved progress should reference the passed question');
    expect(m.view === 'schema', 'desktop should return to the schema view, got ' + m.view);
    expect(m.outputHidden === true, 'feedback tray should reset for the next question');
  });

  scenario('desktop 1280x900 light: reference answer opens inside the bounded output tray', () => {
    const m = run(1280, 900, 'passshow', 'light');
    noErrors(m);
    expect(m.refOpen === true, 'reference answer should be rendered');
    expect(m.showText === 'Hide reference answer', 'toggle label: ' + m.showText);
    expect(m.outputHidden === false, 'output tray should be visible');
    expect(m.output.h > 0 && m.output.h <= 301, 'output tray should stay within its max height: ' + m.output.h);
    expect(m.doc[1] === m.inner[1], `page should not scroll: doc ${m.doc} vs viewport ${m.inner}`);
    expect(m.doc[0] === m.inner[0], `page should not scroll sideways: doc ${m.doc}`);
  });

  scenario('desktop 1280x900: reset clears the draft, feedback and solved state', () => {
    const m = run(1280, 900, 'reset');
    noErrors(m);
    const saved = savedOf(m);
    expect(m.outputHidden === true, 'output tray should hide after reset');
    expect(m.resultScore === null, 'feedback should be cleared after reset');
    expect(m.refOpen === false, 'reference answer should be cleared after reset');
    expect(m.showText === 'Show reference answer', 'toggle label: ' + m.showText);
    expect(m.solvedHidden === true, 'solved note should hide after reset');
    expect(m.stats === '0 of 28 solved', 'stats should reset: ' + m.stats);
    expect(saved.done.length === 0 && Object.keys(saved.code).length === 0, 'saved progress should be empty: ' + m.saved);
    expect(m.cmLines >= 4, 'starter schema should be restored, lines=' + m.cmLines);
  });

  scenario('desktop 1280x900: next moves to a fresh question and clears feedback', () => {
    const m = run(1280, 900, 'next');
    noErrors(m);
    const saved = savedOf(m);
    expect(m.title !== m.passedTitle, 'next should move to a different question');
    expect(m.outputHidden === true, 'output tray should hide for the next question');
    expect(m.resultScore === null, 'feedback should be cleared');
    expect(m.refOpen === false, 'reference answer should stay closed');
    expect(m.solvedHidden === true, 'next question is unsolved');
    expect(m.stats.startsWith('1 of 28'), 'progress should be kept: ' + m.stats);
    expect(saved.done.length === 1 && saved.done[0] === m.passedTitle, 'saved progress: ' + m.saved);
    expect(m.view === 'schema', 'desktop should stay on the schema view, got ' + m.view);
  });

  scenario('mid 1000x800: stale saved state is sanitized and drafts still persist', () => {
    const m = run(1000, 800, 'seed');
    noErrors(m);
    const saved = savedOf(m);
    const store = JSON.parse(m.store);
    expect(m.stats === '1 of 28 solved', 'stale progress should be dropped: ' + m.stats);
    expect(JSON.stringify(store.done) === '["Warehouse"]', 'store.done after sanitize: ' + m.store);
    expect(!('Stale thing' in store.code), 'stale draft should be dropped: ' + m.store);
    expect(JSON.stringify(saved.done) === '["Warehouse"]', 'saved done: ' + m.saved);
    expect(!('Stale thing' in saved.code), 'saved stale draft: ' + m.saved);
    expect(typeof saved.code.Warehouse === 'string' && saved.code.Warehouse.startsWith('user {'), 'list draft should be kept: ' + m.saved);
    expect(m.title in saved.code, 'editing should persist a draft for the current question');
  });
} finally {
  fs.rmSync(tmpRoot, { recursive: true, force: true });
}

console.log(`\n${scenarios - failures} of ${scenarios} scenarios passed (${checks} checks)`);
process.exit(failures ? 1 : 0);
