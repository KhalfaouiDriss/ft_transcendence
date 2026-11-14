import { useEffect, useRef } from 'react';
import { useLocation } from 'react-router-dom';

export function pageTitle(path: string) {
  if (path.endsWith('/results')) return 'Match results';
  if (path.startsWith('/game/')) return 'Quiz game';
  if (path.startsWith('/lobby/')) return 'Game lobby';
  if (path.startsWith('/profile/')) return 'Player analytics';
  return ({ '/': 'Welcome', '/login': 'Log in', '/signup': 'Create account', '/forgot-password': 'Reset password',
    '/home': 'Home', '/settings': 'Account settings', '/leaderboard': 'Global leaderboard',
    '/privacy': 'Privacy policy', '/terms': 'Terms of service' } as Record<string, string>)[path] ?? 'Page not found';
}

export function RouteAccessibility() {
  const { pathname, hash } = useLocation();
  const previous = useRef<string | null>(null);
  useEffect(() => {
    document.title = `${pageTitle(pathname)} | Aitquiz`;
    const route = pathname + hash;
    if (previous.current === route) return;
    const initial = previous.current === null;
    previous.current = route;
    if (initial && !hash) return;
    const focusContent = () => {
      if (document.querySelector('[aria-modal="true"]')) return false;
      let target: HTMLElement | null = null;
      if (hash) {
        try { target = document.getElementById(decodeURIComponent(hash.slice(1))); } catch { /* Invalid fragment: use main. */ }
      }
      target ??= document.querySelector<HTMLElement>('#main-content:not([data-route-loading])');
      if (!target || !target.getClientRects().length) return false;
      target.tabIndex = -1;
      target.focus({ preventScroll: true });
      if (hash) target.scrollIntoView({ behavior: 'instant' });
      else window.scrollTo({ top: 0, behavior: 'instant' });
      return true;
    };
    if (focusContent()) return;
    // Lazy pages and protected-route initialization can mount after this effect.
    const observer = new MutationObserver(() => { if (focusContent()) observer.disconnect(); });
    observer.observe(document.body, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [pathname, hash]);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const focusInvalidField = (event: Event) => {
      const form = event.target;
      if (!(form instanceof HTMLFormElement)) return;
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (form.isConnected) form.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)')?.focus();
      }, 0);
    };
    document.addEventListener('submit', focusInvalidField, true);
    return () => { clearTimeout(timer); document.removeEventListener('submit', focusInvalidField, true); };
  }, []);
  return null;
}
