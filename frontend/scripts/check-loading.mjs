import assert from 'node:assert/strict';
import { createRequire, Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const compiled = new Map();

function load(file, overrides = {}, isolated = false) {
  const key = `${file}:${isolated}`;
  if (!compiled.has(key)) {
    compiled.set(key, buildSync({
      absWorkingDir: root,
      entryPoints: [file], bundle: true, write: false, format: 'cjs', platform: 'node',
      external: isolated ? ['*'] : ['react', 'react-dom', 'react/jsx-runtime'],
    }).outputFiles[0].text);
  }
  const filename = `${root}loading-check.cjs`;
  const mod = new Module(filename);
  mod.filename = filename;
  mod.require = name => {
    if (Object.hasOwn(overrides, name)) return overrides[name];
    if (isolated && name.startsWith('@/assets/')) return name;
    if (isolated && (name.startsWith('@/components/') || name === 'recharts')) {
      // Unrelated visual children need not render charts, portals, or images here.
      return new Proxy({}, { get: (_, key) => key === '__esModule' ? false : ({ children }) => React.createElement(React.Fragment, null, children) });
    }
    return require(name);
  };
  mod._compile(compiled.get(key), filename);
  return mod.exports;
}

const { LoadingSpinner } = load('src/components/ui/LoadingSpinner.tsx');
const { Button } = load('src/components/ui/Button.tsx');
const html = element => renderToStaticMarkup(element);
const spinnerMarkup = html(React.createElement(LoadingSpinner, { label: 'Loading data...' }));
assert.match(spinnerMarkup, /role="status"/);
assert.match(spinnerMarkup, /aria-live="polite"/);
assert.match(spinnerMarkup, /motion-reduce:animate-none/);
assert.match(spinnerMarkup, /Loading data/);
const inline = html(React.createElement(LoadingSpinner, { size: 'xs', variant: 'inline', tone: 'current' }));
assert.match(inline, /w-\[18px\]/);
assert.match(inline, /border-current/);
assert.doesNotMatch(inline, /p-\[40px\]/);
const decorative = html(React.createElement(LoadingSpinner, { decorative: true, label: '' }));
assert.match(decorative, /aria-hidden="true"/);
assert.doesNotMatch(decorative, /role="status"|aria-live/);
const button = html(React.createElement(Button, { isLoading: true }, 'Save'));
assert.match(button, /disabled=""/);
assert.match(button, /aria-busy="true"/);
assert.match(button, /<span class="sr-only">Save<\/span>/);
assert.doesNotMatch(button, /Loading\.\.\./);
assert.doesNotMatch(button, /<div/);

function deferred() {
  let resolve, reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}
const settle = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const user = { id: 'me', nickname: 'Demo', score: 500, globalRank: 4 };
const auth = { user, addNotification() {} };
let profileContext = { stats: null, isLoadingStats: true, statsError: false, displayName: 'Demo' };
const navigation = { state: null };
const listeners = new Map();
const originalWindow = globalThis.window;
globalThis.window = {
  addEventListener(name, callback) { listeners.set(name, callback); },
  removeEventListener(name, callback) { if (listeners.get(name) === callback) listeners.delete(name); },
};

// Run page state/effect transitions without a backend. This is not a browser test.
function pageHarness(file, exportName, service, state = null) {
  const slots = [];
  let cursor = 0, pending = [], disposed = false, lateUpdates = 0;
  const location = { ...navigation, state };
  const hooks = {
    ...React,
    useCallback: callback => callback,
    useState(initial) {
      const index = cursor++;
      slots[index] ??= { value: typeof initial === 'function' ? initial() : initial };
      return [slots[index].value, value => {
        if (disposed) { lateUpdates++; return; }
        slots[index].value = typeof value === 'function' ? value(slots[index].value) : value;
      }];
    },
    useEffect(effect, deps) {
      const index = cursor++;
      const old = slots[index];
      if (!old || deps.some((value, i) => !Object.is(value, old.deps[i]))) {
        pending.push(() => { old?.cleanup?.(); slots[index] = { deps, cleanup: effect() }; });
      }
    },
  };
  const { useMatchResults } = load('src/hooks/results/useMatchResults.ts', {
    react: hooks,
    '@/services/user.service': { UserService: service },
    '@/services/api': { getApiErrorMessage: () => 'Detailed match statistics are unavailable.' },
  }, true);
  const Component = load(file, {
    react: hooks,
    'react-router-dom': { useNavigate: () => () => {}, useLocation: () => location, useParams: () => ({ gameId: 'game', username: 'Demo' }) },
    '@/app/providers/AuthProvider': { useAuth: () => auth },
    '@/layouts/ProfileLayout': { useProfileLayout: () => profileContext },
    '@/hooks/results/useMatchResults': { useMatchResults },
    '@/components/ui/Toast': { useToast: () => ({ showToast() {} }) },
    '@/components/ui/LoadingSpinner': { LoadingSpinner },
    '@/services/user.service': { UserService: service },
    '@/services/stomp.service': { stompService: { connect() {}, subscribeToPublicRooms: () => () => {} } },
    '@/services/api': { getApiErrorMessage: () => 'Failed' },
  }, true)[exportName];
  return {
    render(props = {}) {
      cursor = 0;
      const tree = Component(props);
      const effects = pending; pending = [];
      effects.forEach(effect => effect());
      return tree;
    },
    unmount() { slots.forEach(slot => slot.cleanup?.()); disposed = true; },
    get lateUpdates() { return lateUpdates; },
  };
}

try {
  const statsRequest = deferred(), matchesRequest = deferred(), achievementsRequest = deferred();
  // Header statistics now arrive from the shared layout's outlet context.
  statsRequest.promise.then(stats => { profileContext = { ...profileContext, stats, isLoadingStats: false }; });
  const profile = pageHarness('src/pages/ProfilePage.tsx', 'ProfilePage', {
    getUserStats: () => statsRequest.promise,
    getUserMatches: () => matchesRequest.promise,
    getUserAchievements: () => achievementsRequest.promise,
  });
  let markup = html(profile.render());
  assert.match(markup, /Loading profile analytics/);
  assert.doesNotMatch(markup, /No recent matches|No score history/);
  statsRequest.resolve({ globalRank: 4, totalScore: 500, totalRooms: 3, scoreHistory: [], categoryStats: [], accuracy: 75 });
  matchesRequest.resolve([]); achievementsRequest.resolve([]);
  await settle();
  markup = html(profile.render());
  assert.doesNotMatch(markup, /Loading profile analytics/);
  assert.match(markup, /75%/);
  assert.match(markup, /No recent matches/);
  listeners.get('focus')();
  assert.doesNotMatch(html(profile.render()), /Loading profile analytics/);
  await settle(); profile.unmount();

  profileContext = { stats: null, isLoadingStats: false, statsError: true, displayName: 'Demo' };
  const failedProfile = pageHarness('src/pages/ProfilePage.tsx', 'ProfilePage', {
    getUserMatches: () => Promise.reject(new Error('Offline')),
    getUserAchievements: () => Promise.reject(new Error('Offline')),
  });
  failedProfile.render(); await settle();
  markup = html(failedProfile.render());
  assert.match(markup, /Score history is unavailable/);
  assert.match(markup, /Unable to load recent matches/);
  assert.match(markup, /Unable to load achievements/);
  failedProfile.unmount();

  const history = deferred(), detail = deferred();
  const results = pageHarness('src/pages/ResultsPage.tsx', 'ResultsPage', {
    getMatchResults: () => history.promise, getMatchPersonalStats: () => detail.promise,
  });
  assert.match(html(results.render()), /Loading match results/);
  history.resolve({ gameId: 'game', players: [{ id: 'me', nickname: 'Demo', avatarUrl: '', rank: 1, score: 100 }] });
  await settle();
  markup = html(results.render());
  assert.match(markup, /Game Leaderboard/);
  assert.match(markup, /Loading match statistics/);
  assert.doesNotMatch(markup, /Questions Solved/);
  detail.resolve({ score: 100, newRank: 4, previousRank: 5, pointsGained: 100, accuracy: 80, correctAnswers: 4, incorrectAnswers: 1, avgSpeedSeconds: 4, bestStreak: 2 });
  await settle();
  markup = html(results.render());
  assert.match(markup, /80%/);
  assert.doesNotMatch(markup, /Loading match statistics/);
  results.unmount();

  const realtime = pageHarness('src/pages/ResultsPage.tsx', 'ResultsPage', {
    getMatchResults: () => Promise.resolve({ gameId: 'game', players: [{ id: 'me', nickname: 'Demo', avatarUrl: '', rank: 1, score: 100 }] }),
    getMatchPersonalStats: () => Promise.reject(new Error('Offline')),
  }, { players: [{ id: 'me', nickname: 'Demo', score: 100 }] });
  realtime.render(); await settle();
  markup = html(realtime.render());
  assert.match(markup, /Game Leaderboard/);
  assert.match(markup, /Detailed match statistics are unavailable/);
  assert.doesNotMatch(markup, /Questions Solved/);
  realtime.unmount();

  for (const getMatchResults of [() => Promise.reject(new Error('No match results were found.')), () => Promise.reject(new Error('Offline'))]) {
    const failed = pageHarness('src/pages/ResultsPage.tsx', 'ResultsPage', { getMatchResults, getMatchPersonalStats: () => Promise.reject(new Error('Offline')) });
    failed.render(); await settle();
    markup = html(failed.render());
    assert.match(markup, /Retry results/);
    assert.doesNotMatch(markup, /Champion|Congratulations|Loading match results/);
    failed.unmount();
  }

  const lateRequest = deferred();
  const unmounted = pageHarness('src/pages/ResultsPage.tsx', 'ResultsPage', { getMatchResults: () => lateRequest.promise, getMatchPersonalStats: () => lateRequest.promise });
  unmounted.render(); unmounted.unmount(); lateRequest.resolve([]); await settle();
  assert.equal(unmounted.lateUpdates, 0);

  const qrRequest = deferred();
  auth.generate2FASecret = () => qrRequest.promise;
  const qr = pageHarness('src/components/profile/EnableTwoFactorModal.tsx', 'EnableTwoFactorModal', {});
  const qrProps = { isOpen: true, onClose() {} };
  assert.match(html(qr.render(qrProps)), /Loading QR code/);
  qrRequest.resolve({ qrCodeUri: 'otpauth://totp/test', secret: 'test-key' });
  await settle();
  let qrTree = qr.render(qrProps);
  assert.match(html(qrTree), /Loading QR code/);
  function findImage(node) {
    if (!node || typeof node !== 'object') return undefined;
    if (node.type === 'img') return node;
    return React.Children.toArray(node.props?.children).map(findImage).find(Boolean);
  }
  const image = findImage(qrTree);
  assert.ok(image);
  image.props.onLoad();
  assert.doesNotMatch(html(qr.render(qrProps)), /Loading QR code/);
  image.props.onError();
  assert.match(html(qr.render(qrProps)), /QR code unavailable/);
  qr.unmount();
  console.log('Loading checks passed: spinner accessibility, compact buttons, profile loading/refresh/errors, result loading/success/errors, cancellation, and QR image loading/errors.');
} finally {
  if (originalWindow === undefined) delete globalThis.window;
  else globalThis.window = originalWindow;
}
