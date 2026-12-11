import { memo, useEffect, useLayoutEffect, useRef } from 'react';
import ContributionGraph from './ContributionGraph';

// The graph is static, so production clients keep the prerendered markup
// instead of shipping its data and hydrating ~400 nodes. React leaves an
// element's existing children alone when it owns them via innerHTML, and
// memo keeps App re-renders (theme, menu) from ever resetting that innerHTML.
const RENDER_GRAPH = import.meta.env.SSR || import.meta.env.DEV;
const KEEP_PRERENDERED = { __html: '' };

// Switching pages in place can mount the island without server markup: on a
// return to the homepage, or when the visit started on the blog. The last
// markup this page held is reused; otherwise it loads once and is shared.
let latestMarkup = '';
let pendingMarkup = null;

async function fetchLiveMarkup() {
  const response = await fetch('/api/contributions', { cache: 'no-cache' });
  if (!response.ok || !response.headers.has('X-Contributions-Source')) {
    throw new Error('Live contributions unavailable');
  }
  return response.text();
}

/** Loads the graph markup for a homepage that was not the first page of the visit. */
export function preloadContributionGraph() {
  if (RENDER_GRAPH || latestMarkup) return Promise.resolve(latestMarkup);
  pendingMarkup ??= fetchLiveMarkup()
    .catch(() => import('../lib/contributionFallback').then((module) => module.default))
    .then((html) => {
      latestMarkup ||= html;
      return latestMarkup;
    })
    .catch(() => {
      pendingMarkup = null;
      return '';
    });
  return pendingMarkup;
}

function ContributionIsland() {
  const island = useRef(null);

  // Fill an empty island before paint so the about section never shows a gap.
  useLayoutEffect(() => {
    const node = island.current;
    if (RENDER_GRAPH || !node) return undefined;
    if (node.firstChild) latestMarkup = node.innerHTML;
    else if (latestMarkup) node.innerHTML = latestMarkup;
    return () => {
      if (node.firstChild) latestMarkup = node.innerHTML;
    };
  }, []);

  useEffect(() => {
    const node = island.current;
    if (!node) return undefined;

    function scrollToToday() {
      const scroller = node.querySelector('.contributions__scroll');
      const today = scroller?.querySelector('.contributions__day[data-future]');
      if (today && scroller.scrollWidth > scroller.clientWidth) {
        scroller.scrollLeft = today.offsetLeft - scroller.clientWidth + today.offsetWidth * 2;
      }
    }

    // Defer the horizontal scroll measurement until the graph approaches the
    // viewport so initial page load does not force layout on a below-the-fold grid.
    let scrollFrame = null;
    let observer = null;
    const watchForToday = () => {
      if (typeof IntersectionObserver === 'function') {
        observer = new IntersectionObserver(([entry]) => {
          if (!entry.isIntersecting) return;
          observer.disconnect();
          observer = null;
          scrollToToday();
        }, { rootMargin: '250px 0px' });
        observer.observe(node);
      } else {
        scrollFrame = window.requestAnimationFrame(scrollToToday);
      }
    };
    watchForToday();

    // Production keeps server-rendered markup; refresh only this small island.
    // The Worker already injected the latest KV snapshot into the HTML, so
    // skip an immediate duplicate fetch on mount and refresh on interval,
    // tab return, or bfcache restore.
    if (RENDER_GRAPH) {
      return () => {
        observer?.disconnect();
        if (scrollFrame !== null) window.cancelAnimationFrame(scrollFrame);
      };
    }

    let disposed = false;
    if (!node.firstChild) {
      void preloadContributionGraph().then((html) => {
        if (disposed || node.firstChild || !html) return;
        node.innerHTML = html;
        observer?.disconnect();
        watchForToday();
      });
    }

    let controller;
    async function refresh() {
      if (document.hidden || controller) return;
      controller = new AbortController();
      const timeout = window.setTimeout(() => controller?.abort(), 10000);
      try {
        const response = await fetch('/api/contributions', { signal: controller.signal, cache: 'no-cache' });
        if (!response.ok || !response.headers.has('X-Contributions-Source')) return;
        const html = await response.text();
        if (disposed || !island.current || island.current.innerHTML === html) return;
        const previous = island.current.querySelector('.contributions__scroll')?.scrollLeft;
        island.current.innerHTML = html;
        latestMarkup = html;
        const scroller = island.current.querySelector('.contributions__scroll');
        if (scroller && previous !== undefined) scroller.scrollLeft = previous;
        else scrollToToday();
      } catch {
        // Offline/upstream failures leave the current graph intact; retry later.
      } finally {
        window.clearTimeout(timeout);
        controller = undefined;
      }
    }
    const onPageShow = (event) => {
      if (event.persisted) void refresh();
    };
    const interval = window.setInterval(refresh, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', refresh);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      disposed = true;
      observer?.disconnect();
      if (scrollFrame !== null) window.cancelAnimationFrame(scrollFrame);
      controller?.abort();
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', refresh);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, []);

  return RENDER_GRAPH ? (
    <div className="contributions-island" ref={island}>
      <ContributionGraph />
    </div>
  ) : (
    <div
      className="contributions-island"
      ref={island}
      suppressHydrationWarning
      dangerouslySetInnerHTML={KEEP_PRERENDERED}
    />
  );
}

export default memo(ContributionIsland);
