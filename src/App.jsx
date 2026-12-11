import { useEffect, useRef, useState } from 'react';
import Cursor from './components/Cursor';
import Home from './pages/Home';
import BlogIndex from './pages/BlogIndex';
import BlogPost from './pages/BlogPost';
import { resolveRoute } from './lib/routes';
import useTheme from './hooks/useTheme';

function App({ path = '/' }) {
  const route = resolveRoute(path);
  const onHome = route.page === 'home';
  const inBlog = route.page === 'blog' || route.page === 'post';
  const { theme, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuToggle = useRef(null);

  // Built pages already carry their title; this covers the dev server.
  useEffect(() => {
    document.title = route.title;
  }, [route.title]);

  useEffect(() => {
    if (!menuOpen) return undefined;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        menuToggle.current?.focus();
      }
    };
    const onResize = () => {
      if (window.innerWidth > 720) setMenuOpen(false);
    };

    document.addEventListener('keydown', onKeyDown);
    window.addEventListener('resize', onResize);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('resize', onResize);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);
  // Section links scroll in place on the homepage and navigate there from the blog.
  const sectionHref = (id) => (onHome ? `#${id}` : `/#${id}`);

  return (
    <>
      <Cursor />
      <a className="skip-link" href="#main-content">Skip to content</a>
      <header className="site-header">
        <a className="wordmark" href="/">Charles Conner</a>

        <button
          ref={menuToggle}
          className="menu-toggle"
          type="button"
          aria-label={menuOpen ? 'Close menu' : 'Open menu'}
          aria-expanded={menuOpen}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className={menuOpen ? 'menu-icon is-open' : 'menu-icon'} />
        </button>

        <nav className={menuOpen ? 'site-nav is-open' : 'site-nav'} aria-label="Primary">
          <a href={sectionHref('work')} onClick={closeMenu}>Work</a>
          <a href={sectionHref('about')} onClick={closeMenu}>Me</a>
          <a
            href="/blog"
            className={inBlog ? 'is-active' : undefined}
            aria-current={route.page === 'blog' ? 'page' : undefined}
            onClick={closeMenu}
          >
            Blog
          </a>
          <a href={sectionHref('contact')} onClick={closeMenu}>Contact</a>
        </nav>

        <button
          className="theme-toggle"
          type="button"
          onClick={toggleTheme}
          aria-label="Toggle color theme"
        >
          <span className="theme-toggle__icon" aria-hidden="true" />
        </button>
      </header>

      <main id="main-content" inert={menuOpen}>
        {route.page === 'blog' && <BlogIndex />}
        {route.page === 'post' && <BlogPost post={route.post} />}
        {onHome && <Home theme={theme} />}
      </main>
    </>
  );
}

export default App;
