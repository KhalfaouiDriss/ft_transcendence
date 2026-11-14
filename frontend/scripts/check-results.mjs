import assert from 'node:assert/strict';
import { createRequire, Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

// Focused frontend-only checks. No backend process or demo mock bootstrap required.
const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const compiled = new Map();
function load(file, overrides = {}, bundle = false) {
  const key = `${file}:${bundle}`;
  if (!compiled.has(key)) compiled.set(key, buildSync({
    absWorkingDir: root, entryPoints: [file], bundle: true, write: false, format: 'cjs', platform: 'node',
    external: bundle ? ['react', 'react-dom', 'react/jsx-runtime'] : ['*'],
  }).outputFiles[0].text);
  const mod = new Module(`${root}results-check.cjs`);
  mod.filename = `${root}results-check.cjs`;
  mod.require = name => Object.hasOwn(overrides, name) ? overrides[name] : name.startsWith('@/assets/') ? name : require(name);
  mod._compile(compiled.get(key), mod.filename);
  return mod.exports;
}
const settle = async () => { for (let i = 0; i < 20; i++) await Promise.resolve(); };
function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
function harness(file, exportName, overrides) {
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
    useCallback(callback, deps) {
      const index = cursor++, previous = slots[index];
      if (!previous || deps.some((value, i) => !Object.is(value, previous.deps[i]))) slots[index] = { deps, callback };
      return slots[index].callback;
    },
    useEffect(effect, deps) {
      const index = cursor++, previous = slots[index];
      if (!previous || deps.some((value, i) => !Object.is(value, previous.deps[i]))) effects.push(() => {
        previous?.cleanup?.(); slots[index] = { deps, effect, cleanup: effect() };
      });
    },
  };
  const component = load(file, { ...overrides, react: hooks })[exportName];
  return {
    render(...args) { cursor = 0; const result = component(...args); const pending = effects; effects = []; pending.forEach(effect => effect()); return result; },
    replayEffects() { const pending = slots.filter(slot => slot.effect); pending.forEach(slot => slot.cleanup?.()); pending.forEach(slot => { slot.cleanup = slot.effect(); }); },
    unmount() { slots.forEach(slot => slot.cleanup?.()); disposed = true; },
    get lateUpdates() { return lateUpdates; },
  };
}
const gameId = '10000000-0000-0000-0000-000000000001';
const me = { id: 'me', nickname: 'Renamed', avatarUrl: '', score: 100, rank: 2 };
const winner = { id: 'opponent', nickname: 'Winner', avatarUrl: '', score: 200, rank: 1 };
const result = (id = gameId) => ({ gameId: id, players: [winner, me] });
const personal = { score: 100, pointsGained: 100, correctAnswers: 1, incorrectAnswers: 1, accuracy: 50,
  avgSpeedSeconds: 3.2, bestStreak: 1, categoryPerformance: {}, previousRank: 8, newRank: 6, rankGained: 2, currentTotalScore: 900 };

// Results service uses only existing endpoints, not a new /results backend endpoint.
const requests = [];
let response = { gameId, roomCode: 'ROOM42', status: 'FINISHED', playerScores: [
  { userId: 'me', nickname: 'Renamed', avatarUrl: null, score: 100 },
  { userId: 'opponent', nickname: 'Winner', avatarUrl: null, score: 200 },
] };
const { UserService } = load('src/services/user.service.ts', {
  './api': { ApiClient: { async get(path, options) { requests.push([path, options]); return { data: response }; } } },
});
const controller = new AbortController();
let data = await UserService.getMatchResults('room42', 'me', controller.signal);
assert.equal(requests.at(-1)[0], '/rooms/ROOM42/game');
assert.equal(data.players[0].id, 'opponent');
assert.equal(data.players[1].score, 100);
assert.equal(data.players[1].rank, 2);
assert.equal(requests.at(-1)[1].signal, controller.signal);
assert.equal(requests.at(-1)[1].timeout, 10000);
response.status = 'IN_PROGRESS';
await assert.rejects(UserService.getMatchResults('room42', 'me'), /not finished/);
response = [
  { id: 'newest', userRank: 1, opponents: [{ rank: 1, name: 'Wrong match', score: 999 }] },
  { id: gameId, userRank: 2, opponents: [{ rank: 1, name: 'Winner', score: 200 }, { rank: 2, name: 'Old nickname', score: 100 }] },
];
data = await UserService.getMatchResults(gameId, 'me');
assert.equal(data.gameId, gameId);
assert.equal(data.players.find(player => player.id === 'me').nickname, 'Old nickname');
assert.equal(data.players.find(player => player.id === 'me').score, 100);
assert.equal(requests.at(-1)[0], '/users/me/matches');
response = [];
await assert.rejects(UserService.getMatchResults(gameId, 'me'), /not available in your recent match history/);
response = personal;
await UserService.getMatchPersonalStats('room/code', controller.signal);
assert.equal(requests.at(-1)[0], '/users/me/matches/room%2Fcode/stats');
assert.ok(requests.every(([path]) => !path.endsWith('/results')));

const calls = [];
let fetchResults = async identifier => result(identifier), fetchStats = async () => personal;
function makeHook() {
  return harness('src/hooks/results/useMatchResults.ts', 'useMatchResults', {
    '@/services/api': { getApiErrorMessage: (error, fallback) => error.message || fallback },
    '@/services/user.service': { UserService: {
      getMatchResults(identifier, userId, signal) { calls.push(['results', identifier, signal]); return fetchResults(identifier); },
      getMatchPersonalStats(identifier, signal) { calls.push(['stats', identifier, signal]); return fetchStats(identifier); },
    } },
  });
}
let hook = makeHook();
hook.render('room42', 'ME'); await settle();
let context = hook.render('room42', 'ME');
assert.equal(context.currentPlayer.rank, 2);
assert.equal(context.stats.data.newRank, 6);
assert.equal(calls[0][1], 'ROOM42');
context.retryResults(); hook.render('room42', 'ME'); await settle();
assert.equal(calls.filter(([kind]) => kind === 'stats').length, 1);
hook.render('room42', 'ME').retryStats(); hook.render('room42', 'ME'); await settle();
assert.equal(calls.filter(([kind]) => kind === 'results').length, 2);
hook.unmount();

const old = deferred();
fetchResults = id => id === 'OLD' ? old.promise : Promise.resolve(result(id));
hook = makeHook(); hook.render('OLD', 'me');
const oldSignal = calls.at(-2)[2];
assert.equal(hook.render('NEW', 'me').results.data, null, 'hide the old match before effects run');
assert.equal(oldSignal.aborted, true);
await settle();
old.resolve(result('OLD')); await settle();
assert.equal(hook.render('NEW', 'me').results.data.gameId, 'NEW');
assert.equal(hook.render('NEW', 'another-user').currentPlayer, null);
hook.unmount();

fetchResults = async id => result(id);
fetchStats = async () => { throw Error('Stats unavailable'); };
hook = makeHook(); hook.render('ROOM42', 'me'); await settle();
context = hook.render('ROOM42', 'me');
assert.ok(context.results.data);
assert.equal(context.stats.error, 'Stats unavailable');
fetchStats = async () => ({ ...personal, newRank: 0 });
context.retryStats(); hook.render('ROOM42', 'me'); await settle();
assert.equal(hook.render('ROOM42', 'me').stats.data.newRank, 0, 'unknown global rank cannot fall back to match placement');
hook.unmount();

const late = deferred(); fetchResults = () => late.promise; fetchStats = () => late.promise;
hook = makeHook(); hook.render('ROOM42', 'me'); hook.replayEffects(); hook.unmount();
late.resolve(result()); await settle();
assert.equal(hook.lateUpdates, 0);
assert.ok(calls.slice(-4).every(([, , signal]) => signal.aborted));

const primitives = Object.fromEntries(['Card', 'Avatar', 'Button', 'Badge', 'LoadingSpinner'].map(name => [
  `@/components/ui/${name}`, { [name]: load(`src/components/ui/${name}.tsx`, {}, true)[name] },
]));
const resource = data => ({ data, loading: false, error: null });
let fixture = { results: resource(result()), stats: resource(personal), currentPlayer: me, retryResults() {}, retryStats() {} };
const notifications = [];
const page = harness('src/pages/ResultsPage.tsx', 'ResultsPage', {
  ...primitives,
  'react-router-dom': { useParams: () => ({ gameId: 'ROOM42' }), useNavigate: () => () => {} },
  '@/app/providers/AuthProvider': { useAuth: () => ({ user: { id: 'me', nickname: 'Renamed' }, addNotification: (...args) => notifications.push(args) }) },
  '@/hooks/results/useMatchResults': { useMatchResults: () => fixture },
  '@/components/layout/BackgroundDecoration': { BackgroundDecoration: () => null },
  '@/components/leaderboard/GlobalLeaderboardProgressModal': { GlobalLeaderboardProgressModal: ({ isOpen, stats }) => isOpen ? React.createElement('aside', { role: 'dialog' }, `Global #${stats.newRank}`) : null },
});
let markup = renderToStaticMarkup(page.render());
assert.ok(markup.includes('<main id="main-content"'));
assert.ok(markup.includes('#2 Place') && markup.includes('Global #6'));
assert.equal(notifications[0][2], `match-complete-${gameId}`);
fixture = { ...fixture, currentPlayer: null };
markup = renderToStaticMarkup(page.render());
assert.ok(markup.includes('Your result is unavailable for this match.'));
assert.ok(!markup.includes('Congratulations!') && !markup.includes('role="dialog"'));
assert.equal(notifications.length, 1);
fixture = { ...fixture, currentPlayer: me, stats: { data: null, loading: false, error: 'Offline' } };
markup = renderToStaticMarkup(page.render());
assert.ok(markup.includes('Winner') && markup.includes('Retry statistics'));
fixture = { ...fixture, results: { data: null, loading: false, error: 'Missing match' } };
markup = renderToStaticMarkup(page.render());
assert.ok(markup.includes('Retry results') && markup.includes('id="main-content"'));
page.unmount();
console.log('Results checks passed: existing APIs only, exact match selection, server scores, stable identity, retries, cancellation, route/user changes, rank separation, notifications, and skip-link targets.');
