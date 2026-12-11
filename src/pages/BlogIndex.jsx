import SiteFooter from '../components/SiteFooter';
import { POSTS, formatDate } from '../blog/posts';

export default function BlogIndex() {
  return (
    <div className="page">
      <div className="blog section-shell">
        <h1>Blog</h1>
        {POSTS.length === 0 ? (
          <p className="blog__empty">No posts yet.</p>
        ) : (
          <ul className="post-list">
            {POSTS.map((post) => (
              <li key={post.slug}>
                <a href={`/blog/${post.slug}`}>
                  <span className="post-list__title">{post.title}</span>
                  <time dateTime={post.date}>{formatDate(post.date)}</time>
                </a>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="page-footer section-shell">
        <SiteFooter />
      </div>
    </div>
  );
}
