import { useEffect, useState } from 'react';
import { flushSync } from 'react-dom';

const STORAGE_KEY = 'portfolio-theme';
const THEME_COLOR = { light: '#f4f4f0', dark: '#0a0a0a' };

function getInitialTheme() {
  if (typeof window === 'undefined') return 'light';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Safari can deny storage access in private or restricted browsing modes.
  }

  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

/**
 * Light/dark theme with persistence. Applies `data-theme` to <html> and keeps
 * the mobile browser chrome colour in sync.
 */
export default function useTheme() {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      window.localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // The selected theme still applies for this session when storage is unavailable.
    }
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', THEME_COLOR[theme]);
  }, [theme]);

  const toggleTheme = () => {
    const root = document.documentElement;
    const apply = () => {
      // Read the theme when the switch runs: quick repeat clicks each flip once.
      const next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      // Element transitions would finish at different times, so hold them off
      // until the new colors are computed; the crossfade below moves everything.
      root.classList.add('is-theme-switching');
      root.dataset.theme = next;
      flushSync(() => setTheme(next));
      window.getComputedStyle(root).getPropertyValue('color');
      root.classList.remove('is-theme-switching');
    };

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (!reducedMotion && typeof document.startViewTransition === 'function') {
      // One crossfade of the whole page, hero canvas included.
      document.startViewTransition(apply);
    } else {
      apply();
    }
  };

  return { theme, toggleTheme };
}
