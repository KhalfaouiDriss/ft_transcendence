import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire, Module } from 'node:module';
import { fileURLToPath } from 'node:url';
import { buildSync } from 'esbuild';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createMemoryRouter, matchRoutes } from 'react-router-dom';

const require = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
const cache = new Map(), placeholders = new Map();
const placeholder = name => {
  if (!placeholders.has(name)) {
    const component = ({ children }) => React.createElement(React.Fragment, null, children);
    component.displayName = name;
    placeholders.set(name, component);
  }
  return placeholders.get(name);
};
function load(file, overrides = {}, isolated = true) {
  if (!cache.has(`${file}:${isolated}`)) {
    const options = { absWorkingDir: root, bundle: true, write: false, format: 'cjs', platform: 'node', external: isolated ? ['*'] : ['react', 'react-dom', 'react/jsx-runtime'] };
    if (file.startsWith('/tmp/')) options.stdin = { contents: readFileSync(file, 'utf8'), sourcefile: 'src/pages/ProfilePage.tsx', resolveDir: root, loader: 'tsx' };
    else options.entryPoints = [file];
    cache.set(`${file}:${isolated}`, buildSync(options).outputFiles[0].text);
  }
  const filename = `${root}profile-settings-check.cjs`, mod = new Module(filename);
  mod.filename = filename;
  mod.require = name => {
    if (Object.hasOwn(overrides, name)) return overrides[name];
    if (name.startsWith('@/assets/')) return name;
    if (name.startsWith('@/components/') || name.startsWith('@/pages/') || name === '@/layouts/RouteGuards' || name === 'recharts') {
      return new Proxy({}, { get: (_, key) => key === '__esModule' ? false : placeholder(key) });
    }
    return require(name);
  };
  mod._compile(cache.get(`${file}:${isolated}`), filename);
  return mod.exports;
}
const ui = Object.fromEntries(['Button', 'Input', 'Card', 'Badge', 'Avatar', 'Modal', 'LoadingSpinner', 'ProgressBar'].map(name => [name, load(`src/components/ui/${name}.tsx`, {}, false)[name]]));
const uiOverrides = Object.fromEntries(Object.entries(ui).map(([name, value]) => [`@/components/ui/${name}`, { [name]: value }]));
const ticks = async () => { for (let i = 0; i < 12; i++) await Promise.resolve(); };
const deferred = () => { let resolve; const promise = new Promise(yes => { resolve = yes; }); return { promise, resolve }; };
const nodes = tree => {
  if (!React.isValidElement(tree)) return [];
  return [tree, ...React.Children.toArray(tree.props.children).flatMap(nodes)];
};
const find = (tree, predicate) => { const result = nodes(tree).find(predicate); assert.ok(result, 'Expected element not found'); return result; };
const input = (tree, id) => find(tree, node => node.type === ui.Input && node.props.id === id);
const modal = (tree, name) => find(tree, node => node.type === placeholder(name));
const submit = { preventDefault() {} };
const user = { id: 'me', nickname: 'Demo', email: 'demo@example.com', score: 500, globalRank: 4, is2faEnabled: false, oauthProvider: null };
const stats = { globalRank: 4, totalScore: 500, totalRooms: 3, accuracy: 75, scoreHistory: [], categoryStats: [] };
const calls = [], toasts = [], listeners = new Map();
let auth, sharedContext = { stats, isLoadingStats: false, statsError: false, displayName: 'Demo' };
function resetAuth(overrides = {}) {
  auth = {
    user: { ...user, ...overrides },
    updateUser(data) { auth.user = { ...auth.user, ...data }; },
    addNotification() {},
    async logout() { calls.push('logout'); auth.user = null; },
    async enable2FA(code) { if (code !== '123456') throw Error('Invalid code'); auth.user = { ...auth.user, is2faEnabled: true }; },
    async disable2FA(code) { if (code !== '123456') throw Error('Invalid code'); auth.user = { ...auth.user, is2faEnabled: false }; },
  };
  calls.length = 0; toasts.length = 0;
}
const originalWindow = globalThis.window;
globalThis.window = {
  addEventListener(name, callback) { const set = listeners.get(name) ?? new Set(); set.add(callback); listeners.set(name, set); },
  removeEventListener(name, callback) { listeners.get(name)?.delete(callback); },
};

// Deterministic hook harness: exercises page handlers and effects, not browser layout.
function harness(file, exportName, service = {}) {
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
    useEffect(effect, deps) {
      const index = cursor++, old = slots[index];
      if (!old || deps.some((value, i) => !Object.is(value, old.deps[i]))) effects.push(() => { old?.cleanup?.(); slots[index] = { deps, cleanup: effect() }; });
    },
  };
  const defaultService = { getUserStats: async () => stats, getUserMatches: async () => [], getUserAchievements: async () => [] };
  const Component = load(file, {
    ...uiOverrides, react: hooks,
    'react-router-dom': { ...require('react-router-dom'), useNavigate: () => path => calls.push(`navigate:${path}`), useParams: () => ({ username: 'Demo' }), Outlet: placeholder('Outlet') },
    '@/app/providers/AuthProvider': { useAuth: () => auth },
    '@/layouts/ProfileLayout': { useProfileLayout: () => sharedContext },
    '@/components/ui/Toast': { useToast: () => ({ showToast: (message, type) => toasts.push([message, type]) }) },
    '@/services/user.service': { UserService: { ...defaultService, ...service } },
    '@/services/api': { getApiErrorMessage: (error, fallback) => error.message || fallback },
    '@/services/stomp.service': { stompService: { connect() {}, disconnect() { calls.push('disconnect'); }, subscribeToPublicRooms: () => () => {} } },
  })[exportName];
  return {
    render(props = {}) { cursor = 0; const tree = Component(props); const pending = effects; effects = []; pending.forEach(effect => effect()); return tree; },
    unmount() { slots.forEach(slot => slot.cleanup?.()); disposed = true; },
    get lateUpdates() { return lateUpdates; },
  };
}

try {
  resetAuth();
  let deleted = false;
  const settings = harness('src/pages/SettingsPage.tsx', 'SettingsPage', {
    async updateMe(data) { calls.push(['update', data]); return { ...auth.user, ...data }; },
    async changePassword(data) { calls.push(['password', data]); },
    async deleteMe() { deleted = true; calls.push('delete'); },
    getUserMatches() { throw Error('Settings must not fetch match history'); },
    getUserAchievements() { throw Error('Settings must not fetch achievements'); },
  });
  let tree = settings.render();
  input(tree, 'profile-nickname').props.onChange({ target: { value: 'NewName' } });
  input(tree, 'profile-email').props.onChange({ target: { value: 'new@example.com' } });
  tree = settings.render();
  await find(tree, node => node.type === 'form').props.onSubmit(submit);
  assert.deepEqual(calls.at(-1), ['update', { nickname: 'NewName', email: 'new@example.com' }]);
  assert.equal(auth.user.nickname, 'NewName');
  tree = settings.render();
  const passwordForm = () => nodes(tree).filter(node => node.type === 'form')[1];
  await passwordForm().props.onSubmit(submit);
  tree = settings.render();
  assert.match(input(tree, 'profile-current-password').props.error, /current password/);
  for (const [id, value] of [['profile-current-password', 'old-password'], ['profile-new-password', 'new-password'], ['profile-confirm-password', 'mismatch']]) input(tree, id).props.onChange({ target: { value } });
  tree = settings.render(); await passwordForm().props.onSubmit(submit);
  tree = settings.render();
  assert.match(input(tree, 'profile-confirm-password').props.error, /do not match/);
  input(tree, 'profile-confirm-password').props.onChange({ target: { value: 'new-password' } });
  tree = settings.render(); await passwordForm().props.onSubmit(submit);
  assert.deepEqual(calls.at(-1), ['password', { currentPassword: 'old-password', newPassword: 'new-password' }]);
  tree = settings.render(); assert.equal(input(tree, 'profile-new-password').props.value, '');

  find(tree, node => node.props.role === 'switch').props.onClick();
  tree = settings.render(); assert.equal(modal(tree, 'EnableTwoFactorModal').props.isOpen, true);
  await modal(tree, 'EnableTwoFactorModal').props.onVerify('bad');
  tree = settings.render(); assert.equal(modal(tree, 'EnableTwoFactorModal').props.isOpen, true);
  assert.match(modal(tree, 'EnableTwoFactorModal').props.error, /Invalid code/);
  await modal(tree, 'EnableTwoFactorModal').props.onVerify('123456');
  tree = settings.render(); assert.equal(find(tree, node => node.props.role === 'switch').props['aria-checked'], true);
  assert.equal(modal(tree, 'EnableTwoFactorModal').props.isOpen, false);
  find(tree, node => node.props.role === 'switch').props.onClick();
  tree = settings.render(); assert.equal(modal(tree, 'DisableTwoFactorModal').props.isOpen, true);
  await modal(tree, 'DisableTwoFactorModal').props.onConfirm('123456');
  tree = settings.render(); assert.equal(find(tree, node => node.props.role === 'switch').props['aria-checked'], false);
  assert.equal(deleted, false);
  find(tree, node => node.type === ui.Button && node.props.children === 'Delete My Account').props.onClick();
  tree = settings.render(); assert.equal(modal(tree, 'DeleteAccountModal').props.isOpen, true);
  await modal(tree, 'DeleteAccountModal').props.onConfirm();
  assert.equal(deleted, true);
  assert.deepEqual(calls.slice(-4), ['disconnect', 'delete', 'logout', 'navigate:/login']);
  settings.unmount();

  resetAuth({ oauthProvider: 'forty-two' });
  const locked = harness('src/pages/SettingsPage.tsx', 'SettingsPage', { updateMe() { throw Error('OAuth update was not blocked'); } });
  tree = locked.render();
  assert.equal(input(tree, 'profile-nickname').props.disabled, true);
  assert.equal(input(tree, 'profile-email').props.disabled, true);
  assert.equal(input(tree, 'profile-managed-current-password').props.disabled, true);
  await find(tree, node => node.type === 'form').props.onSubmit(submit);
  assert.match(toasts.at(-1)[0], /cannot change nickname or email/);
  locked.unmount();

  resetAuth();
  const failedDelete = harness('src/pages/SettingsPage.tsx', 'SettingsPage', { async deleteMe() { throw Error('Delete failed'); } });
  tree = failedDelete.render();
  await modal(tree, 'DeleteAccountModal').props.onConfirm();
  tree = failedDelete.render();
  assert.equal(auth.user.id, 'me');
  assert.deepEqual(toasts.at(-1), ['Delete failed', 'error']);
  assert.equal(modal(tree, 'DeleteAccountModal').props.isLoading, false);
  failedDelete.unmount();

  resetAuth();
  let statsCalls = 0;
  const request = deferred();
  const layout = harness('src/layouts/ProfileLayout.tsx', 'ProfileLayout', { getUserStats() { statsCalls++; return request.promise; } });
  tree = layout.render();
  assert.equal(modal(tree, 'Outlet').props.context.isLoadingStats, true);
  request.resolve(stats); await ticks();
  tree = layout.render(); sharedContext = modal(tree, 'Outlet').props.context;
  assert.equal(sharedContext.stats.accuracy, 75);
  assert.equal(sharedContext.isLoadingStats, false);
  layout.render(); assert.equal(statsCalls, 1);
  const markup = renderToStaticMarkup(React.createElement(require('react-router-dom').MemoryRouter, { initialEntries: ['/settings'] }, tree));
  assert.match(markup, /<a (?=[^>]*aria-current="page")(?=[^>]*href="\/settings")/);
  assert.match(markup, /href="\/profile\/Demo"/);
  layout.unmount();

  let historyCalls = 0, achievementCalls = 0;
  const history = Array.from({ length: 5 }, (_, index) => ({ id: String(index), name: `Match ${index}`, date: 'Today', userRank: 1, opponents: [] }));
  const analyticsService = {
    getUserStats() { throw Error('Analytics must reuse shared statistics'); },
    async getUserMatches() { historyCalls++; return history; },
    async getUserAchievements() { achievementCalls++; return []; },
  };
  const analytics = harness('src/pages/ProfilePage.tsx', 'ProfilePage', analyticsService);
  tree = analytics.render();
  assert.equal(find(tree, node => node.type === ui.LoadingSpinner).props.label, 'Loading profile analytics...');
  await ticks(); tree = analytics.render();
  assert.equal(historyCalls, 1); assert.equal(achievementCalls, 1);
  assert.match(renderToStaticMarkup(tree), /75%/);
  find(tree, node => node.type === ui.Button && nodes(node).some(child => child.props.children === 'Match 0')).props.onClick();
  tree = analytics.render();
  assert.equal(find(tree, node => node.type === ui.Modal && node.props.title === 'Match Results: Match 0').props.isOpen, true);
  find(tree, node => node.type === ui.Button && node.props.children === 'View All').props.onClick();
  tree = analytics.render();
  assert.equal(find(tree, node => node.type === ui.Modal && node.props.title === 'All Recent Games').props.isOpen, true);
  analytics.unmount();

  const late = deferred();
  const gone = harness('src/layouts/ProfileLayout.tsx', 'ProfileLayout', { getUserStats: () => late.promise });
  gone.render(); gone.unmount(); late.resolve(stats); await ticks(); assert.equal(gone.lateUpdates, 0);

  const routes = load('src/app/router.tsx', { 'react-router-dom': { ...require('react-router-dom'), createBrowserRouter: routes => routes } }).router;
  const profileMatch = matchRoutes(routes, '/profile/Demo'), settingsMatch = matchRoutes(routes, '/settings');
  assert.equal(profileMatch.at(-2).route, settingsMatch.at(-2).route);
  assert.equal(profileMatch[0].route, settingsMatch[0].route);
  const router = createMemoryRouter(routes, { initialEntries: ['/profile/Demo'] });
  await router.navigate('/settings'); assert.equal(router.state.location.pathname, '/settings');
  await router.navigate(-1); assert.equal(router.state.location.pathname, '/profile/Demo');
  await router.navigate(1); assert.equal(router.state.location.pathname, '/settings');
  router.dispose();

  const baseline = process.argv.indexOf('--baseline');
  if (baseline !== -1) {
    for (const oauthProvider of [null, 'forty-two']) {
      resetAuth({ oauthProvider });
      const oldPage = harness(process.argv[baseline + 1], 'ProfilePage');
      const newPage = harness('src/pages/SettingsPage.tsx', 'SettingsPage');
      const oldTree = oldPage.render({ initialTab: 'settings' }), newTree = newPage.render();
      assert.equal(renderToStaticMarkup(find(oldTree, node => node.props.id === 'settings')), renderToStaticMarkup(find(newTree, node => node.props.id === 'settings')));
      const sharedLayout = harness('src/layouts/ProfileLayout.tsx', 'ProfileLayout');
      const headerTree = sharedLayout.render();
      assert.equal(renderToStaticMarkup(find(oldTree, node => node.type === ui.Card && node.props.as === 'section')), renderToStaticMarkup(find(headerTree, node => node.type === ui.Card && node.props.as === 'section')));
      oldPage.unmount(); newPage.unmount(); sharedLayout.unmount();

      const oldAnalytics = harness(process.argv[baseline + 1], 'ProfilePage');
      const newAnalytics = harness('src/pages/ProfilePage.tsx', 'ProfilePage');
      oldAnalytics.render(); newAnalytics.render(); await ticks();
      const oldSection = find(oldAnalytics.render(), node => node.props.id === 'analytics');
      const newSection = find(newAnalytics.render(), node => node.props.id === 'analytics');
      assert.equal(renderToStaticMarkup(oldSection), renderToStaticMarkup(newSection));
      oldAnalytics.unmount(); newAnalytics.unmount();
    }
  }
  assert.doesNotMatch(readFileSync(`${root}src/pages/SettingsPage.tsx`, 'utf8'), /import.*ProfilePage/);
  assert.doesNotMatch(readFileSync(`${root}src/pages/ProfilePage.tsx`, 'utf8'), /initialTab|handleSaveAccount|handleUpdatePassword|EnableTwoFactorModal/);
  console.log('Profile/settings checks passed: account updates, password validation, OAuth locks, 2FA dialogs, deletion success/failure, analytics and match dialogs, shared statistics, cancellation, routes, and Back/Forward navigation.');
} finally {
  if (originalWindow === undefined) delete globalThis.window;
  else globalThis.window = originalWindow;
}
