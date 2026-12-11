import SiteFooter from '../components/SiteFooter';
import { MDX_COMPONENTS } from '../components/blog/mdx';
import { formatDate } from '../blog/posts';

export default function BlogPost({ post }) {
  const { Content } = post;

  return (
    <div className="page">
      <article className="post section-shell" aria-labelledby="post-title">
        <h1 id="post-title">{post.title}</h1>
        <p className="post__meta">
          <time dateTime={post.date}>{formatDate(post.date, 'long')}</time>
          {' · '}
          {post.readingTime} min read
        </p>
        <div className="post-body">
          <Content components={MDX_COMPONENTS} />
        </div>
      </article>

      <div className="page-footer section-shell">
        <SiteFooter />
      </div>
    </div>
  );
}
