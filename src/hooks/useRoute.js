import { useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { resolveRoute } from '../lib/routes';

/** Fired on window after the app swaps pages without a document load. */
export const ROUTE_CHANGE_EVENT = 'portfolio:route-change';

const normalize = (pathname) => pathname.replace(/\/+$/, '') || '/';
const newKey = () => Math.random().toString(36).slice(2);

/** Each history entry carries a key so back/forward can restore its scroll position. */
function currentEntryKey() {
  const state = window.history.state;
  if (state?.key) return state.key;
  const key = newKey();
  window.history.replaceState({ ...state, key }, '');
  return key;
}

/** A same-origin link to a page this app renders, or null to let the browser load it. */
function appUrl(anchor) {
  if (anchor.target && anchor.target !== '_self') return null;
  if (anchor.hasAttribute('download')) return null;
  const url = new URL(anchor.href);
  if (url.origin !== window.location.origin) return null;
  // Unknown paths and files such as /index.md fall back to the browser.
  const route = resolveRoute(url.pathname);
  if (route.path !== normalize(url.pathname)) return null;
  url.pathname = route.path;
  return url;
}

/**
 * Jumps the way a fresh page load would land. The explicit behavior overrides
 * the page's smooth scrolling, which would otherwise glide from the old page's
 * position.
 */
function jumpTo(top, hash) {
  const target = hash && document.getElementById(decodeURIComponent(hash.slice(1)));
  if (typeof top === 'number') window.scrollTo({ top, left: 0, behavior: 'instant' });
  else if (target) target.scrollIntoView({ block: 'start', behavior: 'instant' });
  else window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
}

/**
 * The current page path. Links to the app's own pages swap content in place, so
 * the header, theme, cursor and hero canvas never reload or flash between pages.
 */
export default function useRoute(initialPath) {
  const [path, setPath] = useState(initialPath);
  const shownPath = useRef(normalize(initialPath));

  useEffect(() => {
    let key = currentEntryKey();
    const scrollPositions = new Map();
    const rememberScroll = () => scrollPositions.set(key, window.scrollY);

    const show = (pathname, top, hash) => {
      shownPath.current = normalize(pathname);
      flushSync(() => setPath(pathname));
      jumpTo(top, hash);
      document.getElementById('main-content')?.focus({ preventScroll: true });
      window.dispatchEvent(new Event(ROUTE_CHANGE_EVENT));
    };

    const onClick = (event) => {
      if (
        event.defaultPrevented
        || event.button !== 0
        || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey
      ) return;
      const anchor = event.target instanceof Element ? event.target.closest('a[href]') : null;
      if (!(anchor instanceof HTMLAnchorElement)) return;
      const url = appUrl(anchor);
      if (!url) return;

      const samePage = url.pathname === window.location.pathname && url.search === window.location.search;
      // The browser already scrolls smoothly to sections on the same page.
      if (samePage && url.hash) return;

      event.preventDefault();
      rememberScroll();
      if (url.href !== window.location.href) {
        key = newKey();
        window.history.pushState({ key }, '', url.href);
      }
      if (samePage) {
        window.scrollTo({ top: 0 });
        return;
      }
      show(url.pathname, undefined, url.hash);
    };

    const onPopState = () => {
      key = currentEntryKey();
      // Section links on the same page keep the browser's own scroll restoration.
      if (normalize(window.location.pathname) === shownPath.current) return;
      show(window.location.pathname, scrollPositions.get(key), window.location.hash);
    };

    const onHashChange = () => {
      key = currentEntryKey();
    };

    document.addEventListener('click', onClick);
    window.addEventListener('popstate', onPopState);
    window.addEventListener('hashchange', onHashChange);
    window.addEventListener('scroll', rememberScroll, { passive: true });
    return () => {
      document.removeEventListener('click', onClick);
      window.removeEventListener('popstate', onPopState);
      window.removeEventListener('hashchange', onHashChange);
      window.removeEventListener('scroll', rememberScroll);
    };
  }, []);

  return path;
}
