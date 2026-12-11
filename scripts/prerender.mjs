import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname } from 'node:path';
import { createElement } from 'react';
import { renderToString } from 'react-dom/server';
import { createServer } from 'vite';

const SITE_URL = 'https://charlieconner.com';

// Inline the built stylesheet so first paint needs no extra CSS request.
async function inlineStylesheets(html) {
  let output = html;
  for (const match of html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*href="(\/assets\/[^"]+\.css)"[^>]*>/g)) {
    const css = (await readFile(`dist${match[1]}`, 'utf8')).replace(/<\/style/gi, '<\\/style');
    output = output.replace(match[0], () => `<style>${css}</style>`);
  }
  return output;
}

const escapeAttribute = (value) => value
  .replaceAll('&', '&amp;')
  .replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;');

// Finds the <tag> carrying `marker` (tags may span lines) and sets one attribute.
function setAttribute(html, tag, marker, attribute, value) {
  const element = new RegExp(`<${tag}\\s[^>]*${marker}[^>]*>`).exec(html)?.[0];
  if (!element) throw new Error(`Template is missing <${tag} ${marker}>`);
  const updated = element.replace(
    new RegExp(`(\\s${attribute}=")[^"]*"`),
    (_, prefix) => `${prefix}${escapeAttribute(value)}"`,
  );
  return html.replace(element, () => updated);
}

/** Gives a blog page its own title, description, and canonical URL. */
function withHead(html, route) {
  if (route.page === 'home') return html;

  const url = `${SITE_URL}${route.path}`;
  const description = route.description || 'Writing by Charles Conner.';
  let page = html.replace(/<title>[^<]*<\/title>/, () => `<title>${escapeAttribute(route.title)}</title>`);
  page = setAttribute(page, 'meta', 'name="description"', 'content', description);
  page = setAttribute(page, 'meta', 'property="og:type"', 'content', route.page === 'post' ? 'article' : 'website');
  page = setAttribute(page, 'meta', 'property="og:title"', 'content', route.title);
  page = setAttribute(page, 'meta', 'property="og:description"', 'content', description);
  page = setAttribute(page, 'meta', 'property="og:url"', 'content', url);
  page = setAttribute(page, 'meta', 'name="twitter:title"', 'content', route.title);
  page = setAttribute(page, 'meta', 'name="twitter:description"', 'content', description);
  return setAttribute(page, 'link', 'rel="canonical"', 'href', url);
}

// `/blog` → dist/blog.html and `/blog/<slug>` → dist/blog/<slug>.html, which
// both Cloudflare assets and GitHub Pages serve without a trailing slash.
const outputFile = (path) => (path === '/' ? 'dist/index.html' : `dist${path}.html`);

const server = await createServer({
  appType: 'custom',
  server: { middlewareMode: true },
});

try {
  const { default: App } = await server.ssrLoadModule('/src/App.jsx');
  const { prerenderPaths, resolveRoute } = await server.ssrLoadModule('/src/lib/routes.js');
  const template = await inlineStylesheets(await readFile('dist/index.html', 'utf8'));
  const root = '<div id="root"></div>';
  if (!template.includes(root)) throw new Error('Build output is missing the app root');

  const paths = prerenderPaths();
  for (const path of paths) {
    const rendered = renderToString(createElement(App, { path }));
    const file = outputFile(path);
    await mkdir(dirname(file), { recursive: true });
    // A function replacement keeps `$&`-style text in posts' code samples literal.
    await writeFile(file, withHead(template, resolveRoute(path)).replace(root, () => `<div id="root">${rendered}</div>`));
  }

  const blogPaths = paths.filter((path) => path !== '/');
  if (blogPaths.length) {
    const sitemap = await readFile('dist/sitemap.xml', 'utf8');
    const entries = blogPaths
      .map((path) => `  <url>\n    <loc>${SITE_URL}${path}</loc>\n  </url>\n`)
      .join('');
    await writeFile('dist/sitemap.xml', sitemap.replace('</urlset>', `${entries}</urlset>`));
  }

  // The Markdown copies of the site say "No posts yet." until there are posts.
  const { POSTS } = await server.ssrLoadModule('/src/blog/posts.js');
  if (POSTS.length) {
    const list = POSTS
      .map((post) => `- [${post.title}](${SITE_URL}/blog/${post.slug}) (${post.date})${post.description ? `: ${post.description}` : ''}`)
      .join('\n');
    for (const file of ['dist/index.md', 'dist/llms-full.txt']) {
      const markdown = await readFile(file, 'utf8');
      if (!markdown.includes('\nNo posts yet.\n')) throw new Error(`${file} is missing the blog placeholder`);
      await writeFile(file, markdown.replace('\nNo posts yet.\n', () => `\n${list}\n`));
    }
  }
} finally {
  await server.close();
}
