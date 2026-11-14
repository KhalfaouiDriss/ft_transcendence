import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire, Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// Source/component regression checks, NOT a browser or WCAG conformance audit.
const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const source = path => readFileSync(root + path, 'utf8');
function load(file, overrides = {}, bundle = false) {
  const code = buildSync({ absWorkingDir: root, entryPoints: [file], bundle: true, write: false,
    format: 'cjs', platform: 'node', external: bundle ? ['react', 'react-dom', 'react/jsx-runtime', 'react-router-dom'] : ['*'],
    loader: { '.png': 'dataurl', '.svg': 'dataurl' }, define: { 'import.meta.env': '{}' },
  }).outputFiles[0].text;
  const mod = new Module(root + 'a11y-check.cjs');
  mod.filename = root + 'a11y-check.cjs';
  mod.require = name => {
    if (Object.hasOwn(overrides, name)) return overrides[name];
    if (name.startsWith('@/assets/')) return '';
    if (name.startsWith('@/components/')) return new Proxy({}, { get: (_, key) => key === '__esModule' ? false : () => null });
    return require(name);
  };
  mod._compile(code, mod.filename);
  return mod.exports;
}
const html = element => renderToStaticMarkup(element);
const ui = name => load(`src/components/ui/${name}.tsx`, {}, true)[name];
const Input = ui('Input'), Button = ui('Button'), RadioGroup = ui('RadioGroup');
const field = html(React.createElement(Input, { id: 'email', label: 'Email', type: 'email', autoComplete: 'email', error: 'Enter your email' }));
assert.match(field, /for="email"/);
assert.match(field, /aria-invalid="true"/);
assert.match(field, /aria-describedby="email-error"/);
assert.match(field, /id="email-error" role="alert"/);
assert.match(field, /autoComplete="email"/);
const loading = html(React.createElement(Button, { isLoading: true }, 'Save account'));
assert.match(loading, /aria-busy="true"/);
assert.match(loading, /class="sr-only">Save account/);
assert.doesNotMatch(loading, /Loading\.\.\./);
const radios = html(React.createElement(RadioGroup, { label: 'Category', value: 'a', options: [{ value: 'a', label: 'Science' }, { value: 'b', label: 'History' }], onChange() {} }));
assert.match(radios, /<fieldset/);
assert.match(radios, /<legend[^>]*>Category/);
assert.equal((radios.match(/type="radio"/g) || []).length, 2);
assert.equal((radios.match(/checked=""/g) || []).length, 1);
assert.equal(new Set([...radios.matchAll(/name="([^"]+)"/g)].map(match => match[1])).size, 1);
assert.doesNotMatch(radios, /role="radio"|tabindex/);

// Catch invalid nested interactive elements in every production TSX file.
function files(directory) {
  return readdirSync(root + directory, { withFileTypes: true }).flatMap(entry => {
    const path = `${directory}/${entry.name}`;
    return entry.isDirectory() ? files(path) : path.endsWith('.tsx') ? [path] : [];
  });
}
for (const path of files('src').filter(path => !path.includes('/mocks/'))) {
  const ast = ts.createSourceFile(path, source(path), ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const visit = node => {
    if (ts.isJsxElement(node) && ['a', 'Link', 'NavLink', 'button', 'Button'].includes(node.openingElement.tagName.getText(ast))) {
      const checkChild = child => {
        const opening = ts.isJsxElement(child) ? child.openingElement : ts.isJsxSelfClosingElement(child) ? child : null;
        if (opening) assert.ok(!['a', 'Link', 'NavLink', 'button', 'Button', 'input', 'select', 'textarea'].includes(opening.tagName.getText(ast)), `${path}: nested interactive element`);
        ts.forEachChild(child, checkChild);
      };
      node.children.forEach(checkChild);
    }
    ts.forEachChild(node, visit);
  };
  visit(ast);
}
for (const page of ['Landing', 'Home', 'Lobby', 'Game', 'Results', 'GlobalLeaderboard', 'PrivacyPolicy', 'TermsOfService']) {
  assert.match(source(`src/pages/${page}Page.tsx`), /id="main-content"/);
}
assert.match(source('src/components/auth/AuthContainerLayout.tsx'), /id="main-content"/);
assert.match(source('src/layouts/ProfileLayout.tsx'), /id="main-content"/);
assert.match(source('src/styles/index.css'), /prefers-reduced-motion/);
assert.match(source('src/styles/index.css'), /forced-colors/);
assert.doesNotMatch(source('src/components/ui/Toast.tsx'), /setTimeout|slice\(/, 'notifications must not silently expire or evict unread messages');

// Deterministic sRGB contrast checks include tinted surfaces and button hover states.
const colors = Object.fromEntries([...source('src/styles/tokens.css').matchAll(/--([\w-]+):\s*(#[\da-f]{6});/gi)].map(match => [match[1], match[2]]));
const rgb = hex => hex.slice(1).match(/../g).map(value => parseInt(value, 16) / 255);
const luminance = values => values.map(value => value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4).reduce((sum, value, i) => sum + value * [.2126, .7152, .0722][i], 0);
const contrast = (fg, bg) => { const a = luminance(fg), b = luminance(bg); return (Math.max(a, b) + .05) / (Math.min(a, b) + .05); };
for (const name of ['muted', 'yellow', 'purple', 'green', 'red']) {
  const fg = rgb(colors[name]), base = rgb('#252525');
  const bg = fg.map((value, i) => .2 * value + .8 * base[i]);
  assert.ok(contrast(fg, name === 'muted' ? base : bg) >= 4.5, `${name}: insufficient contrast on a dark/tinted surface`);
}
assert.ok(contrast(rgb('#111111'), rgb(colors.red)) >= 4.5, 'solid danger buttons');

const { LeaderboardAPI } = load('src/services/leaderboard.service.ts', {
  './api': { ApiClient: { async get() { throw Error('Offline'); } } },
});
assert.match((await LeaderboardAPI.getLeaderboard({ page: 1, limit: 10 })).error, /Unable to load/);

const original = Object.fromEntries(['window', 'document', 'HTMLElement', 'HTMLFormElement', 'MutationObserver', 'setTimeout', 'clearTimeout'].map(key => [key, globalThis[key]]));
const listeners = new Map();
const target = prefix => ({
  addEventListener(name, callback) { listeners.set(`${prefix}:${name}`, callback); },
  removeEventListener(name) { listeners.delete(`${prefix}:${name}`); },
});
class Element {
  inert = false; isConnected = true; tabIndex = 0;
  constructor(insideAnswers = false) { this.insideAnswers = insideAnswers; }
  closest(selector) { return selector === '[data-game-answers]' && this.insideAnswers ? this : null; }
  focus() { globalThis.document.activeElement = this; }
  getClientRects() { return [{}]; }
  matches() { return false; }
}
class Observer {
  constructor(callback) { this.callback = callback; }
  observe() {}
  disconnect() { this.disconnected = true; }
}
let timer;
try {
  globalThis.HTMLElement = Element;
  globalThis.MutationObserver = Observer;
  globalThis.window = { ...target('window'), scrollTo() {} };
  const app = new Element(), preInert = new Element(), layerA = new Element(), layerB = new Element();
  preInert.inert = true;
  globalThis.document = { ...target('document'), body: { children: [app, preInert, layerA], style: { overflow: 'auto' } } };
  const { isolateModal, isTopModal } = load('src/components/ui/modalIsolation.ts');
  const releaseA = isolateModal(layerA);
  assert.equal(app.inert, true); assert.equal(layerA.inert, false);
  document.body.children.push(layerB);
  const releaseB = isolateModal(layerB);
  assert.equal(layerA.inert, true); assert.equal(isTopModal(layerB), true);
  releaseA(); // An underlying dialog may unmount before its child.
  assert.equal(app.inert, true); assert.equal(layerB.inert, false);
  releaseB();
  assert.equal(app.inert, false); assert.equal(preInert.inert, true);
  assert.equal(document.body.style.overflow, 'auto');

  // Exercise the real Modal lifecycle: initial focus, Tab wrapping, containment,
  // Escape, restoring the trigger, and cleanup. Browser/AT behavior is separate.
  const trigger = new Element(), first = new Element(), last = new Element();
  const dialog = new Element(); dialog.parentElement = layerA;
  dialog.querySelectorAll = () => [first, last];
  dialog.contains = element => [dialog, first, last].includes(element);
  document.activeElement = trigger;
  globalThis.setTimeout = callback => { timer = callback; return 1; };
  globalThis.clearTimeout = () => {};
  const effects = []; let refs = 0, closes = 0;
  const hooks = { ...React, useId: () => 'dialog-title', useRef: value => ({ current: refs++ === 0 ? dialog : value }), useEffect: callback => effects.push(callback) };
  const { Modal } = load('src/components/ui/Modal.tsx', {
    react: hooks, 'react-dom': { createPortal: content => content },
    './modalIsolation': { isolateModal: () => () => {}, isTopModal: () => true },
  });
  Modal({ isOpen: true, title: 'Example', onClose: () => { closes++; }, children: null });
  const cleanups = effects.map(effect => effect()); timer();
  assert.equal(document.activeElement, first);
  last.focus(); listeners.get('window:keydown')({ key: 'Tab', preventDefault() {} });
  assert.equal(document.activeElement, first);
  listeners.get('window:keydown')({ key: 'Tab', shiftKey: true, preventDefault() {} });
  assert.equal(document.activeElement, last);
  listeners.get('document:focusin')({ target: trigger }); assert.equal(document.activeElement, first);
  listeners.get('window:keydown')({ key: 'Escape', preventDefault() {} }); assert.equal(closes, 1);
  cleanups.forEach(cleanup => cleanup?.()); assert.equal(document.activeElement, trigger);

  const { initialGameState, gameReducer } = load('src/hooks/game/gameState.ts');
  const question = { questionIndex: 0, totalQuestions: 5, timeRemainingSeconds: 15, question: { id: 'q', content: 'Question?', answers: [{ id: 'a', content: 'Answer' }] } };
  const state = { ...gameReducer(initialGameState, { type: 'question', event: question, now: Date.now() }), connected: true, syncing: false };
  let submissions = 0;
  const gameEffects = [];
  const { GamePage } = load('src/pages/GamePage.tsx', {
    react: { ...React, useRef: value => ({ current: value }), useEffect: callback => gameEffects.push(callback) },
    'react-router-dom': { useParams: () => ({ gameId: 'TEST' }) },
    '@/app/providers/AuthProvider': { useAuth: () => ({ user: { id: 'me' } }) },
    '@/app/providers/RoomProvider': { useRoom: () => ({ setRoom() {}, setPlayers() {} }) },
    '@/components/ui/Toast': { useToast: () => ({ showToast() {} }) },
    '@/hooks/game/useGameSession': { useGameSession: () => ({ state, selectOption() { submissions++; }, retry() {} }) },
    '@/hooks/game/useGameNavigationGuard': { useGameNavigationGuard: () => ({ isOpen: false, isLeaving: false }) },
    '@/hooks/game/useQuestionTimer': { useQuestionTimer: () => 10 },
    '@/services/room.service': { normalizeRoomCode: value => value },
  });
  GamePage(); const gameCleanups = gameEffects.map(effect => effect());
  const keydown = listeners.get('window:keydown');
  keydown({ key: 'a', target: new Element(), preventDefault() {} }); assert.equal(submissions, 0);
  keydown({ key: 'a', target: new Element(true), preventDefault() {} }); assert.equal(submissions, 1);
  keydown({ key: '1', ctrlKey: true, target: new Element(true), preventDefault() {} }); assert.equal(submissions, 1);
  gameCleanups.forEach(cleanup => cleanup?.());
  assert.equal(listeners.has('window:keydown'), false);

  const { pageTitle } = load('src/components/layout/RouteAccessibility.tsx');
  assert.equal(pageTitle('/login'), 'Log in');
  assert.equal(pageTitle('/game/TEST/results'), 'Match results');
  assert.equal(pageTitle('/settings'), 'Account settings');
} finally {
  for (const [key, value] of Object.entries(original)) globalThis[key] = value;
}
console.log('Accessibility source/component checks passed: form associations, native radios, names while busy, no nested controls, main targets, contrast tokens, modal focus/isolation/cleanup, scoped shortcuts, and route titles. Browser, zoom, axe, and assistive-technology audit still required.');
