import demoPosts from 'blog-demo-posts';

// Each post is `src/posts/<slug>.mdx`. The file name becomes the URL: /blog/<slug>.
const modules = {
  ...import.meta.glob('../posts/*.mdx', { eager: true }),
  ...demoPosts,
};

function toPost([file, module]) {
  const slug = file.split('/').pop().replace(/\.mdx$/, '');
  const { title, description = '', date } = module.meta ?? {};
  if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) {
    throw new Error(`Post "${slug}" needs \`export const meta = { title, date: 'YYYY-MM-DD' }\``);
  }
  return { slug, title, description, date, readingTime: module.readingTime, Content: module.default };
}

/** Published posts, newest first. */
export const POSTS = Object.entries(modules)
  .map(toPost)
  .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));

const DATE_FORMATS = {
  short: new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
  long: new Intl.DateTimeFormat('en-US', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }),
};

/** Formats a `YYYY-MM-DD` date the same way on the server and in the browser. */
export function formatDate(date, style = 'short') {
  return DATE_FORMATS[style].format(new Date(`${date}T00:00:00Z`));
}
