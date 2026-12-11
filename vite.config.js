import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@mdx-js/rollup';
import remarkGfm from 'remark-gfm';
import remarkReadingTime from './scripts/remark-reading-time.mjs';

// Asset base must match where the site is actually served:
// - `charlieconner.com` is set in `public/CNAME`, so GitHub Pages serves this
//   project at the **domain root** (`/assets/...`), not `/portfolio-site/`.
// - A `base` of `/portfolio-site/` makes the HTML request
//   `/portfolio-site/assets/*.js`; that path does not exist on the custom
//   domain → GitHub returns an HTML error/404 page → the browser loads it
//   as JS and reports “disallowed MIME type (text/html)”.
//
// Visitors to `https://USER.github.io/REPO/` are redirected to the custom
// domain after it is configured, so root `base` is correct for production.
export default defineConfig(() => {
  // Sample posts in src/posts/demo preview every blog element. They load only
  // with BLOG_DEMO=1 (`BLOG_DEMO=1 pnpm run dev`), so they never ship by accident.
  const demoPosts = process.env.BLOG_DEMO === '1' ? './src/posts/demo/index.js' : './src/blog/no-demo-posts.js';

  return {
    base: '/',
    // Lets date-relative copy hydrate from the same date it was prerendered with.
    define: {
      'import.meta.env.VITE_BUILD_DATE': JSON.stringify(new Date().toISOString()),
    },
    resolve: {
      alias: {
        'blog-demo-posts': fileURLToPath(new URL(demoPosts, import.meta.url)),
      },
    },
    plugins: [
      { enforce: 'pre', ...mdx({ remarkPlugins: [remarkGfm, remarkReadingTime] }) },
      react({ include: /\.(mdx|js|jsx)$/ }),
      tailwindcss(),
    ],
  };
});
