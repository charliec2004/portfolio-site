import { useRef } from 'react';
import useCopy from '../../hooks/useCopy';

/** Fenced code on a dark block, with a quiet copy button in the corner. */
export default function CodeBlock({ children, ...props }) {
  const pre = useRef(null);
  const [status, copy] = useCopy();

  return (
    <div className="code-block">
      {/* Focusable so keyboard users can scroll long lines. */}
      <pre ref={pre} tabIndex={0} {...props}>{children}</pre>
      <button
        className="code-block__copy"
        type="button"
        onClick={() => copy(pre.current?.textContent ?? '')}
        aria-live="polite"
        aria-atomic="true"
      >
        {status === 'copied' ? 'Copied' : status === 'error' ? 'Couldn’t copy' : <>Copy<span className="sr-only"> code</span></>}
      </button>
    </div>
  );
}
