import { memo, useEffect, useRef } from 'react';
import ContributionGraph from './ContributionGraph';

// The graph is static, so production clients keep the prerendered markup
// instead of shipping its data and hydrating ~400 nodes. React leaves an
// element's existing children alone when it owns them via innerHTML, and
// memo keeps App re-renders (theme, menu) from ever resetting that innerHTML.
const RENDER_GRAPH = import.meta.env.SSR || import.meta.env.DEV;
const KEEP_PRERENDERED = { __html: '' };

function ContributionIsland() {
  const island = useRef(null);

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

    let controller;
    let disposed = false;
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
