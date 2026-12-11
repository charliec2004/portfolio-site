/**
 * An image, or any component passed as children (diagrams), with an optional caption.
 *
 *   <Figure src="/blog/shot.png" alt="What the image shows" width={1200} height={630} caption="..." />
 *   <Figure caption="..."><Diagram /></Figure>
 */
export default function Figure({ src, alt, width, height, caption, children }) {
  return (
    <figure className="figure">
      {children ? (
        <div className="figure__drawing">{children}</div>
      ) : (
        <img src={src} alt={alt ?? ''} width={width} height={height} loading="lazy" decoding="async" />
      )}
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
