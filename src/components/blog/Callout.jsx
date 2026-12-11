/**
 * A softly shaded aside. `label` is optional.
 *
 *   <Callout>
 *   Text in **Markdown**.
 *   </Callout>
 */
export default function Callout({ label, children }) {
  return (
    <div className="callout" role="note">
      {label && <p className="callout__label">{label}</p>}
      {children}
    </div>
  );
}
