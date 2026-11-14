import assert from 'node:assert/strict';
import { createRequire, Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createMemoryRouter } from 'react-router-dom';

// Deterministic unit/integration checks; no backend, browser, or mock bootstrap required.
const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const cache = new Map();
function load(file, overrides = {}, bundle = false) {
  const key = `${file}:${bundle}`;
  if (!cache.has(key)) cache.set(key, buildSync({
    absWorkingDir: root, entryPoints: [file], bundle: true, write: false,
    format: 'cjs', platform: 'node', external: bundle ? ['react', 'react-dom', 'react/jsx-runtime'] : ['*'],
    define: { 'import.meta.env': '{}' },
  }).outputFiles[0].text);
  const mod = new Module(`${root}game-check.cjs`);
  mod.filename = `${root}game-check.cjs`;
  mod.require = name => Object.hasOwn(overrides, name) ? overrides[name] : require(name);
  mod._compile(cache.get(key), mod.filename);
  return mod.exports;
}
const settle = async () => { for (let i = 0; i < 25; i++) await Promise.resolve(); };
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const stateModule = load('src/hooks/game/gameState.ts');
const { gameReducer, initialGameState, questionTiming, remainingSeconds } = stateModule;
const question = (index = 0, remaining = 15) => ({
  questionIndex: index, totalQuestions: 5, timeRemainingSeconds: remaining, timeLimitSeconds: 15,
  question: { id: `q${index}`, content: `Question ${index}`, answers: [{ id: `a${index}`, content: 'Answer' }] },
});
const player = { userId: 'me', nickname: 'Demo', avatarUrl: null, score: 100 };
const snapshot = (index = 0, overrides = {}) => ({
  requestedAt: Date.now(), live: question(index), game: {
    roomCode: 'TEST', gameId: 'game', status: 'IN_PROGRESS', currentQuestionIndex: index,
    totalQuestions: 5, currentQuestion: question(index).question, timeRemainingSeconds: 15,
    hasUserAnsweredCurrentQuestion: false, playerScores: [player], ...overrides,
  },
});
let state = gameReducer(initialGameState, { type: 'snapshot', snapshot: snapshot(), now: Date.now() });
assert.equal(state.phase, 'playing');
state = gameReducer(state, { type: 'question', event: question(1), now: Date.now() });
assert.equal(state.question.id, 'q1');
assert.equal(gameReducer(state, { type: 'snapshot', snapshot: snapshot(0), now: Date.now() }).question.id, 'q1');
assert.equal(gameReducer(state, { type: 'scores', event: { questionIndex: 0, correctAnswerId: 'a0', playerScores: [] } }).phase, 'playing');
state = gameReducer(state, { type: 'select', optionId: 'a1' });
state = gameReducer(state, { type: 'question', event: question(1), now: Date.now() });
assert.equal(state.submission, 'submitting', 'duplicate broadcasts must not reset an answer');
state = gameReducer(state, { type: 'snapshot', snapshot: snapshot(1, { hasUserAnsweredCurrentQuestion: true, userSelectedAnswerId: 'a1' }), now: Date.now() });
assert.equal(state.submission, 'accepted');
state = gameReducer(state, { type: 'left', playerId: 'ME' });
state = gameReducer(state, { type: 'scores', event: { questionIndex: 1, correctAnswerId: 'a1', playerScores: [player] } });
assert.equal(state.players[0].hasLeft, true);
assert.equal(state.phase, 'revealed');
assert.equal(state.question.correctOptionId, 'a1');
state = gameReducer(state, { type: 'snapshot', snapshot: snapshot(1), now: Date.now() });
assert.equal(state.phase, 'revealed', 'a snapshot must not undo an already received reveal');
state = gameReducer(state, { type: 'finished' });
assert.equal(gameReducer(state, { type: 'question', event: question(2), now: Date.now() }).phase, 'finished');
assert.equal(remainingSeconds(questionTiming(question(0, 0), 1000), 1000), 0, 'zero remaining is not a missing value');
assert.equal(remainingSeconds(questionTiming(question(), 3000, 1000), 3000), 13, 'subtract snapshot request latency');
assert.equal(remainingSeconds(questionTiming({ ...question(), questionStartedAtEpochMs: 90000000 }, 1000), 1000), 15, 'server clock skew must not affect duration');

// The HTTP endpoints can cross a round boundary; retry rather than merge them.
let httpCalls = 0;
let liveIndex = 1;
const { GameService } = load('src/services/game.service.ts', {
  './api': { ApiClient: { async get(path) {
    httpCalls++;
    if (path.endsWith('/live')) return { data: question(liveIndex) };
    return { data: snapshot(httpCalls > 2 ? 1 : 0).game };
  } } },
});
assert.equal((await GameService.getSnapshot('TEST')).game.currentQuestionIndex, 1);
assert.equal(httpCalls, 4);
liveIndex = 2;
await assert.rejects(GameService.getSnapshot('TEST'), /question changed/);

const original = { window: globalThis.window, document: globalThis.document, setTimeout: globalThis.setTimeout, clearTimeout: globalThis.clearTimeout, now: Date.now };
let now = 100000, nextTimer = 1;
const timers = new Map();
const events = new Map();
const eventTarget = prefix => ({
  addEventListener(name, callback) { const key = `${prefix}:${name}`; const set = events.get(key) ?? new Set(); set.add(callback); events.set(key, set); },
  removeEventListener(name, callback) { events.get(`${prefix}:${name}`)?.delete(callback); },
});
globalThis.window = { ...eventTarget('window'), location: { protocol: 'https:', hostname: 'localhost', host: 'localhost:3000', port: '3000' } };
globalThis.document = { ...eventTarget('document'), visibilityState: 'visible' };
Date.now = () => now;
globalThis.setTimeout = (callback, delay = 0) => { const id = nextTimer++; timers.set(id, { callback, at: now + delay }); return id; };
globalThis.clearTimeout = id => timers.delete(id);
async function advance(ms) {
  now += ms;
  const ready = [...timers].filter(([, timer]) => timer.at <= now);
  for (const [id, timer] of ready) if (timers.delete(id)) timer.callback();
  await settle();
}

// Execute the real hook logic with a deterministic scheduler. This does not test DOM layout.
function hookHarness(file, exportName, overrides) {
  const slots = []; let cursor = 0, effects = [], disposed = false, lateUpdates = 0;
  const hooks = {
    ...React,
    useState(initial) {
      const index = cursor++;
      slots[index] ??= { value: typeof initial === 'function' ? initial() : initial };
      return [slots[index].value, value => {
        if (disposed) { lateUpdates++; return; }
        slots[index].value = typeof value === 'function' ? value(slots[index].value) : value;
      }];
    },
    useReducer(reducer, initial) {
      const [value, set] = hooks.useState(initial);
      const dispatch = hooks.useCallback(action => set(previous => reducer(previous, action)), []);
      return [value, dispatch];
    },
    useRef(initial) { const index = cursor++; slots[index] ??= { current: initial }; return slots[index]; },
    useCallback(callback, deps) {
      const index = cursor++, old = slots[index];
      if (!old || deps.some((value, i) => !Object.is(value, old.deps[i]))) slots[index] = { deps, callback };
      return slots[index].callback;
    },
    useEffect(effect, deps) {
      const index = cursor++, old = slots[index];
      if (!old || deps.some((value, i) => !Object.is(value, old.deps[i]))) effects.push(() => {
        old?.cleanup?.(); slots[index] = { deps, effect, cleanup: effect() };
      });
    },
  };
  const hook = load(file, { ...overrides, react: hooks })[exportName];
  return {
    render(...args) { cursor = 0; const result = hook(...args); const pending = effects; effects = []; pending.forEach(effect => effect()); return result; },
    replayEffects() { slots.filter(slot => slot.effect).forEach(slot => slot.cleanup?.()); slots.filter(slot => slot.effect).forEach(slot => { slot.cleanup = slot.effect(); }); },
    unmount() { slots.forEach(slot => slot.cleanup?.()); disposed = true; },
    get lateUpdates() { return lateUpdates; },
  };
}
function sessionHarness(initial = snapshot()) {
  let authoritative = initial, getSnapshot = async () => structuredClone(authoritative), connected = true, publish = true;
  const subscriptions = new Set(), connections = new Set(), sent = [], requests = [];
  const service = {
    get connected() { return connected; }, connect() {},
    subscribeToRoom(code, callbacks) { subscriptions.add(callbacks); return () => subscriptions.delete(callbacks); },
    onConnectionChange(callback) { connections.add(callback); return () => connections.delete(callback); },
    trySubmitAnswer(code, id) { sent.push(id); return publish; },
  };
  const harness = hookHarness('src/hooks/game/useGameSession.ts', 'useGameSession', {
    './gameState': stateModule,
    '@/services/stomp.service': { stompService: service },
    '@/services/game.service': { GameService: { getSnapshot: (code, signal) => { requests.push({ code, signal }); return getSnapshot(); } } },
    '@/services/api': { getApiErrorMessage: error => error.message },
  });
  return {
    ...harness, render: () => harness.render('TEST'), sent, subscriptions, requests,
    get lateUpdates() { return harness.lateUpdates; },
    emit(name, data) { subscriptions.forEach(callbacks => callbacks[name]?.(data)); },
    connection(value) { connected = value; connections.forEach(callback => callback(value)); },
    set snapshot(value) { authoritative = value; },
    set fetch(value) { getSnapshot = value; },
    set publish(value) { publish = value; },
  };
}

try {
  const focus = () => events.get('window:focus')?.forEach(callback => callback());
  const visibilityChange = () => events.get('document:visibilitychange')?.forEach(callback => callback());

  // Focus/visibility share a silent refresh, without hiding important foreground work.
  let focusSession = sessionHarness();
  const initialRequest = deferred(); focusSession.fetch = () => initialRequest.promise;
  focusSession.render(); focus(); visibilityChange();
  assert.equal(focusSession.requests.length, 1, 'focus must not replace initial hydration');
  assert.equal(focusSession.render().state.showSyncStatus, true);
  initialRequest.resolve(snapshot()); await settle();
  const focusRequest = deferred(); focusSession.fetch = () => focusRequest.promise;
  focus(); visibilityChange(); focus();
  assert.equal(focusSession.requests.length, 2, 'overlapping focus/visibility events must share one request');
  assert.equal(focusSession.render().state.syncing, true, 'silent checks retain answer-safety guards');
  assert.equal(focusSession.render().state.showSyncStatus, false);
  focusRequest.resolve(snapshot()); await settle();
  visibilityChange();
  assert.equal(focusSession.requests.length, 2, 'paired events remain deduplicated even after a fast response');
  await advance(250);
  document.visibilityState = 'hidden'; focus(); visibilityChange();
  assert.equal(focusSession.requests.length, 2, 'hidden tabs must not refresh on focus events');
  document.visibilityState = 'visible';
  const backgroundRequest = deferred(); focusSession.fetch = () => backgroundRequest.promise;
  visibilityChange();
  assert.equal(focusSession.requests.length, 3);
  assert.equal(focusSession.render().state.showSyncStatus, false);
  const manualRequest = deferred(); focusSession.fetch = () => manualRequest.promise;
  focusSession.render().retry();
  assert.equal(focusSession.requests[2].signal.aborted, true, 'manual retry may replace a background request');
  assert.equal(focusSession.render().state.showSyncStatus, true);
  backgroundRequest.resolve(snapshot()); await settle();
  focus();
  assert.equal(focusSession.requests.length, 4, 'stale cleanup must not release the newer request guard');
  assert.equal(focusSession.render().state.showSyncStatus, true);
  manualRequest.resolve(snapshot()); await settle();
  assert.equal(focusSession.render().state.showSyncStatus, false);
  const reconnectRequest = deferred(); focusSession.fetch = () => reconnectRequest.promise;
  focusSession.connection(false); focusSession.connection(true);
  assert.equal(focusSession.render().state.showSyncStatus, true, 'reconnect must retain visible feedback');
  reconnectRequest.resolve(snapshot()); await settle();
  await advance(250);
  focusSession.fetch = async () => { throw Error('Background refresh failed'); };
  focus(); await settle();
  assert.equal(focusSession.render().state.error, 'Background refresh failed', 'silent refresh failures must still be surfaced');
  focusSession.unmount();
  assert.equal(events.get('window:focus').size, 0);
  assert.equal(events.get('document:visibilitychange').size, 0);

  let session = sessionHarness();
  session.render(); await settle();
  let result = session.render();
  assert.equal(result.state.phase, 'playing');
  result.selectOption('a0'); result.selectOption('a0');
  result = session.render();
  assert.equal(result.state.submission, 'submitting');
  assert.deepEqual(session.sent, ['a0'], 'synchronous duplicate clicks must send once');
  session.render().retry(); await settle();
  // An explicit retry is authoritative reconciliation; no automatic resend occurs.
  assert.equal(session.render().state.submission, 'idle');
  session.render().selectOption('a0');
  session.snapshot = snapshot(0, { hasUserAnsweredCurrentQuestion: true, userSelectedAnswerId: 'a0' });
  session.emit('onAnswerReceipt', {}); await settle();
  assert.equal(session.render().state.submission, 'accepted');
  session.connection(false);
  result = session.render();
  assert.equal(result.state.connected, false);
  session.snapshot = snapshot(2);
  session.connection(true); await settle();
  assert.equal(session.render().state.question.id, 'q2', 'reconnect must restore missed questions');
  session.snapshot = snapshot(2, { status: 'FINISHED' });
  session.connection(false); session.connection(true); await settle();
  assert.equal(session.render().state.phase, 'finished');
  session.unmount();
  assert.equal(session.subscriptions.size, 0);

  session = sessionHarness(); session.render(); await settle();
  session.render().selectOption('a0');
  events.get('window:focus').forEach(callback => callback()); await settle();
  assert.equal(session.render().state.submission, 'submitting', 'focus synchronization must not unlock an in-flight answer');
  session.emit('onError', 'Error: Answer rejected'); await settle();
  assert.equal(session.render().state.submission, 'idle');
  assert.equal(session.render().state.error, 'Answer rejected', 'rejected answers need a persistent explanation');
  session.unmount();

  // Delayed REST must never roll back a newer broadcast.
  session = sessionHarness();
  const slow = deferred(); session.fetch = () => slow.promise;
  session.render();
  session.emit('onQuestion', question(1));
  slow.resolve(snapshot(0)); await settle();
  assert.equal(session.render().state.question.id, 'q1');
  session.snapshot = snapshot(1); session.fetch = async () => snapshot(1);
  await advance(0);
  assert.equal(session.render().state.syncing, false);
  session.unmount();

  // Missing acknowledgements reconcile rather than falsely reporting success.
  session = sessionHarness(); session.render(); await settle();
  session.render().selectOption('a0');
  await advance(8000);
  assert.equal(session.render().state.submission, 'idle');
  assert.equal(session.sent.length, 1, 'reconciliation must not automatically resend');
  session.publish = false;
  session.render().selectOption('a0'); await settle();
  assert.equal(session.render().state.submission, 'idle');
  session.connection(false); session.render().selectOption('a0');
  assert.equal(session.sent.length, 2, 'disconnected selection must not publish');
  session.unmount();

  // Expired rounds cannot publish, and a missed finish event is recovered by polling.
  session = sessionHarness({ ...snapshot(), live: question(0, 0) });
  session.render(); await settle(); session.render().selectOption('a0');
  assert.equal(session.sent.length, 0);
  session.snapshot = snapshot(0, { status: 'FINISHED' });
  await advance(1500);
  assert.equal(session.render().state.phase, 'finished');
  session.unmount();

  // StrictMode replay/unmount invalidates old asynchronous requests and timers.
  session = sessionHarness();
  const abandoned = deferred(); session.fetch = () => abandoned.promise;
  session.render(); session.replayEffects(); session.unmount();
  abandoned.resolve(snapshot()); await settle();
  assert.equal(session.lateUpdates, 0);
  assert.equal(session.subscriptions.size, 0);

  // Real React Router blocker state: Back, Stay, failed leave, retry, links, terminal bypass.
  const router = createMemoryRouter([{ path: '*' }], { initialEntries: ['/home', '/game/TEST', '/settings'], initialIndex: 1 });
  const navigate = (path, options) => { void router.navigate(path, options); };
  let leaveFails = true, leaveCalls = 0, leftCalls = 0;
  const guard = hookHarness('src/hooks/game/useGameNavigationGuard.ts', 'useGameNavigationGuard', {
    'react-router-dom': { useBlocker: predicate => router.getBlocker('game', predicate), useNavigate: () => navigate },
    '@/services/room.service': { RoomService: { async leaveRoom() { leaveCalls++; if (leaveFails) throw Error('Offline'); } } },
    '@/services/api': { getApiErrorMessage: error => error.message, getApiErrorStatus: error => error.status },
  });
  const renderGuard = () => guard.render('TEST', true, () => { leftCalls++; });
  renderGuard();
  const unload = { prevented: false, preventDefault() { this.prevented = true; } };
  events.get('window:beforeunload').forEach(callback => callback(unload));
  assert.equal(unload.prevented, true);
  await router.navigate(-1); await settle();
  let navigation = renderGuard();
  assert.equal(navigation.isOpen, true);
  assert.equal(router.state.location.pathname, '/game/TEST');
  navigation.cancelLeave();
  assert.equal(renderGuard().isOpen, false);
  await router.navigate(1); await settle();
  navigation = renderGuard();
  assert.equal(navigation.isOpen, true, 'Forward navigation must also be blocked');
  navigation.cancelLeave();
  assert.equal(router.state.location.pathname, '/game/TEST');
  await router.navigate(-1); await settle();
  navigation = renderGuard(); await navigation.confirmLeave();
  navigation = renderGuard();
  assert.equal(navigation.leaveError, 'Offline');
  assert.equal(router.state.location.pathname, '/game/TEST');
  assert.equal(leftCalls, 0);
  leaveFails = false;
  await navigation.confirmLeave(); await settle();
  assert.equal(router.state.location.pathname, '/home');
  assert.equal(leftCalls, 1);
  assert.equal(leaveCalls, 2);
  guard.unmount(); router.dispose();
  assert.equal(events.get('window:beforeunload').size, 0, 'unload guards must be removed on unmount');

  const terminalRouter = createMemoryRouter([{ path: '*' }], { initialEntries: ['/game/TEST'] });
  const terminalGuard = hookHarness('src/hooks/game/useGameNavigationGuard.ts', 'useGameNavigationGuard', {
    'react-router-dom': { useBlocker: predicate => terminalRouter.getBlocker('game', predicate), useNavigate: () => (path, options) => { void terminalRouter.navigate(path, options); } },
    '@/services/room.service': { RoomService: { leaveRoom() { throw Error('A completed game must not forfeit'); } } },
    '@/services/api': { getApiErrorMessage: error => error.message, getApiErrorStatus: () => undefined },
  });
  terminalGuard.render('TEST', true, () => {});
  await terminalRouter.navigate('/profile/Demo');
  assert.equal(terminalGuard.render('TEST', true, () => {}).isOpen, true);
  terminalGuard.render('TEST', true, () => {}).navigateAway('/game/TEST/results', { replace: true });
  await settle();
  assert.equal(terminalRouter.state.location.pathname, '/game/TEST/results');
  terminalGuard.unmount(); terminalRouter.dispose();

  // Leaving twice sends one request; a late response after unmount cannot navigate.
  const leaveRequest = deferred(); let sends = 0, lateNavigations = 0;
  const leaveGuard = hookHarness('src/hooks/game/useGameNavigationGuard.ts', 'useGameNavigationGuard', {
    'react-router-dom': { useBlocker: () => ({ state: 'unblocked' }), useNavigate: () => () => { lateNavigations++; } },
    '@/services/room.service': { RoomService: { leaveRoom() { sends++; return leaveRequest.promise; } } },
    '@/services/api': { getApiErrorMessage: error => error.message, getApiErrorStatus: () => undefined },
  });
  const pendingLeave = leaveGuard.render('TEST', true, () => {});
  const operation = pendingLeave.confirmLeave();
  await pendingLeave.confirmLeave();
  assert.equal(sends, 1);
  leaveGuard.unmount();
  leaveRequest.resolve(); await operation;
  assert.equal(lateNavigations, 0);
  assert.equal(leaveGuard.lateUpdates, 0);

  // Transport reports failed publishes and installs subscriptions before reconnect notifications.
  let client;
  class FakeClient {
    constructor(config) { this.config = config; this.active = false; this.connected = false; this.destinations = []; client = this; }
    activate() { this.active = true; }
    subscribe(destination) { this.destinations.push(destination); return { unsubscribe() {} }; }
    publish() { if (this.failPublish) throw Error('Socket closed'); }
  }
  const { QuizStompService } = load('src/services/stomp.service.ts', { '@stomp/stompjs': { Client: FakeClient } });
  const transport = new QuizStompService();
  const transitions = [];
  transport.subscribeToRoom('TEST', { onQuestion() {}, onAnswerReceipt() {} });
  transport.onConnectionChange(connected => { transitions.push(connected); if (connected) assert.ok(client.destinations.includes('/user/queue/answer-receipt')); });
  transport.connect();
  assert.equal(transport.trySubmitAnswer('TEST', 'a0'), false);
  client.connected = true; client.config.onConnect();
  assert.equal(transport.trySubmitAnswer('TEST', 'a0'), true);
  client.failPublish = true;
  assert.equal(transport.trySubmitAnswer('TEST', 'a0'), false);
  client.config.onWebSocketClose();
  assert.equal(transport.connected, false);
  client.config.onConnect();
  assert.deepEqual(transitions, [true, false, true]);

  // Presentation keeps shared primitives, accessible answer buttons, and error-aware leave dialogs.
  const { GameQuestionPanel } = load('src/components/game/GameQuestionPanel.tsx', {}, true);
  const markup = renderToStaticMarkup(React.createElement(GameQuestionPanel, {
    question: { id: 'q', number: 1, totalQuestions: 5, category: 'General', text: 'Question?', options: [{ id: 'a', text: 'Answer' }], timeLimitSeconds: 15 },
    timerSeconds: 0, timeLimitSeconds: 15, selectedOptionId: null, isRevealed: false, disabled: true, onSelect() {},
  }));
  assert.match(markup, /disabled=""/);
  assert.match(markup, /aria-pressed="false"/);
  assert.match(markup, /role="group"/);
  assert.doesNotMatch(markup, /role="radio"/);

  // The same leave dialog must be mounted in loading, error, and playable states.
  let pageState = { ...initialGameState }, pageRoom = 'TEST', pageTimer = 0;
  const pageToasts = [];
  const showPageToast = (message, type) => pageToasts.push({ message, type });
  const ui = name => load(`src/components/ui/${name}.tsx`, {}, true)[name];
  const pageOverrides = {
    'react-router-dom': { useParams: () => ({ gameId: pageRoom }) },
    '@/app/providers/AuthProvider': { useAuth: () => ({ user: { id: 'me' } }) },
    '@/app/providers/RoomProvider': { useRoom: () => ({ setRoom() {}, setPlayers() {} }) },
    '@/components/layout/BackgroundDecoration': { BackgroundDecoration: () => null },
    '@/components/ui/Button': { Button: ui('Button') },
    '@/components/ui/LoadingSpinner': { LoadingSpinner: ui('LoadingSpinner') },
    '@/components/ui/Toast': { useToast: () => ({ showToast: showPageToast }) },
    '@/components/game/GameLeaderboard': load('src/components/game/GameLeaderboard.tsx', {}, true),
    '@/components/game/GameQuestionPanel': { GameQuestionPanel },
    '@/components/game/LeaveGameModal': load('src/components/game/LeaveGameModal.tsx', {}, true),
    '@/hooks/game/useGameSession': { useGameSession: () => ({ state: pageState, selectOption() {}, retry() {} }) },
    '@/hooks/game/useGameNavigationGuard': { useGameNavigationGuard: () => ({ isOpen: true, isLeaving: false, leaveError: null, requestLeave() {}, confirmLeave() {}, cancelLeave() {}, navigateAway() {} }) },
    '@/hooks/game/useQuestionTimer': { useQuestionTimer: () => pageTimer },
    '@/services/room.service': { normalizeRoomCode: code => code.toUpperCase() },
  };
  const { GamePage } = load('src/pages/GamePage.tsx', pageOverrides);

  // Toasts belong to round events, not timer ticks, refreshes, or effect replays.
  const notifications = hookHarness('src/pages/GamePage.tsx', 'GamePage', pageOverrides);
  const playingState = (index = 0, overrides = {}) => ({
    ...gameReducer(initialGameState, { type: 'snapshot', snapshot: snapshot(index, overrides), now }), connected: true,
  });
  pageState = playingState(); pageTimer = 8;
  notifications.render();
  assert.equal(pageToasts.length, 0);
  pageState = playingState(0, { hasUserAnsweredCurrentQuestion: true, userSelectedAnswerId: 'a0' });
  notifications.render(); notifications.render(); notifications.replayEffects();
  assert.deepEqual(pageToasts, [{ message: 'Answer submitted. Waiting for the round to finish.', type: 'success' }]);
  pageState = { ...pageState, syncing: true, showSyncStatus: false }; notifications.render();
  pageState = { ...pageState, syncing: false }; pageTimer = 0; notifications.render();
  assert.equal(pageToasts.length, 1, 'accepted answers must not also receive a timeout toast');
  pageState = playingState(1); pageTimer = 10; notifications.render();
  pageTimer = 0; notifications.render(); notifications.replayEffects();
  assert.deepEqual(pageToasts[1], { message: 'Time is up. Waiting for the server…', type: 'info' });
  pageTimer = 2; notifications.render(); pageTimer = 0; notifications.render();
  assert.equal(pageToasts.length, 2, 'a corrected countdown must not repeat the timeout toast');
  pageState = { ...playingState(2), submission: 'submitting' }; notifications.render();
  pageState = { ...pageState, submission: 'uncertain', error: 'Not confirmed' }; notifications.render();
  assert.equal(pageToasts.length, 2, 'in-flight or uncertain answers must not produce misleading timeout notifications');
  pageState = { ...playingState(2), syncing: true, showSyncStatus: true }; notifications.render();
  pageState = { ...playingState(2), connected: false }; notifications.render();
  pageState = { ...playingState(2), phase: 'revealed' }; notifications.render();
  assert.equal(pageToasts.length, 2, 'recovery, disconnected, and revealed states must not produce timeout notifications');
  pageState = playingState(2, { hasUserAnsweredCurrentQuestion: true }); notifications.render();
  assert.equal(pageToasts.length, 3, 'the next question may produce its own confirmation');
  pageRoom = 'NEXT'; notifications.render();
  assert.equal(pageToasts.length, 3, 'route changes must not toast the previous room’s stale question');
  pageState = { ...initialGameState }; notifications.render();
  pageState = playingState(2, { hasUserAnsweredCurrentQuestion: true }); notifications.render();
  assert.equal(pageToasts.length, 4, 'notification deduplication is scoped to the room');
  notifications.unmount();
  assert.equal(events.get('window:keydown')?.size ?? 0, 0);
  pageRoom = 'TEST'; pageTimer = 0;

  globalThis.document = undefined; // Render dialogs inline through their supported SSR path.
  for (const phase of ['loading', 'error', 'playing']) {
    pageState = phase === 'playing'
      ? gameReducer(initialGameState, { type: 'snapshot', snapshot: snapshot(), now })
      : { ...initialGameState, phase, syncing: phase === 'loading', error: phase === 'error' ? 'Offline' : null };
    const pageMarkup = renderToStaticMarkup(React.createElement(GamePage));
    assert.match(pageMarkup, /id="main-content"/);
    assert.match(pageMarkup, /role="dialog"/);
    assert.match(pageMarkup, /Stay in Game/);
    if (phase === 'playing') {
      assert.match(pageMarkup, /0s/);
      assert.doesNotMatch(pageMarkup, /Time is up/);
    }
    if (phase === 'error') assert.match(pageMarkup, /Retry synchronization/);
  }
  pageState = { ...gameReducer(initialGameState, { type: 'snapshot', snapshot: snapshot(), now }), syncing: true, showSyncStatus: false };
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(GamePage)), /Synchronizing game state/);
  pageState.showSyncStatus = true;
  assert.match(renderToStaticMarkup(React.createElement(GamePage)), /Synchronizing game state/);
  pageState = { ...playingState(), submission: 'submitting', announcement: 'Submitting your answer.' };
  const submittingMarkup = renderToStaticMarkup(React.createElement(GamePage));
  assert.match(submittingMarkup, /Submitting your answer…/);
  assert.doesNotMatch(submittingMarkup, /Submitting your answer\./, 'the hidden live region must not repeat the inline submission message');
  assert.match(submittingMarkup, /aria-hidden="true"/);
  pageState = { ...playingState(), submission: 'uncertain', error: 'Answer not confirmed', announcement: 'Answer not confirmed' };
  const uncertainMarkup = renderToStaticMarkup(React.createElement(GamePage));
  assert.match(uncertainMarkup, /Your answer has not been confirmed/);
  assert.match(uncertainMarkup, /Retry synchronization/);
  pageState = { ...playingState(), submission: 'accepted', announcement: 'Answer submitted. Waiting for the round to finish.' };
  assert.doesNotMatch(renderToStaticMarkup(React.createElement(GamePage)), /Answer submitted/, 'the toast owns the submission-success announcement');
  pageState = playingState(); pageTimer = 5;
  assert.match(renderToStaticMarkup(React.createElement(GamePage)), /Warning: 5 seconds remaining/);
  console.log('Game checks passed: once-per-round toasts, persistent recovery feedback, live announcements, silent/deduplicated focus refresh, reducer ordering, snapshot consistency, receipts/timeouts, reconnect, expiry, cleanup, router Back/Stay/Leave, failed leave, and transport recovery.');
} finally {
  globalThis.window = original.window;
  globalThis.document = original.document;
  globalThis.setTimeout = original.setTimeout;
  globalThis.clearTimeout = original.clearTimeout;
  Date.now = original.now;
}
