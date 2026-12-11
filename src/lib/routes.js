import { POSTS } from '../blog/posts';

export const SITE_NAME = 'Charles Conner';

/**
 * Maps a pathname to a page. Unknown paths keep rendering the homepage, matching
 * the Worker's single-page-application fallback to index.html.
 */
export function resolveRoute(pathname = '/') {
  const path = pathname.replace(/\/+$/, '') || '/';

  if (path === '/blog') {
    return { page: 'blog', path, title: `Blog · ${SITE_NAME}`, description: 'Writing by Charles Conner.' };
  }

  const slug = /^\/blog\/([a-z0-9-]+)$/.exec(path)?.[1];
  const post = POSTS.find((candidate) => candidate.slug === slug);
  if (post) {
    return { page: 'post', path, post, title: `${post.title} · ${SITE_NAME}`, description: post.description };
  }

  return { page: 'home', path: '/', title: SITE_NAME };
}

/** Every path the build prerenders to its own HTML file. */
export function prerenderPaths() {
  return ['/', '/blog', ...POSTS.map((post) => `/blog/${post.slug}`)];
}
