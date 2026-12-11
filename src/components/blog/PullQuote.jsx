/**
 * A large serif quote set between hairlines, wider than the text column.
 *
 *   <PullQuote cite="Someone">The line worth repeating.</PullQuote>
 */
export default function PullQuote({ cite, children }) {
  return (
    <figure className="pull-quote">
      <blockquote>{children}</blockquote>
      {cite && <figcaption>{cite}</figcaption>}
    </figure>
  );
}
