import { useEffect, useRef, useState } from 'react';
import { copyText } from '../lib/clipboard';

/** Copies text and reports 'idle' | 'copied' | 'error' for two seconds. */
export default function useCopy() {
  const [status, setStatus] = useState('idle');
  const timer = useRef(null);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const copy = async (text) => {
    window.clearTimeout(timer.current);
    try {
      await copyText(text);
      setStatus('copied');
    } catch {
      setStatus('error');
    } finally {
      timer.current = window.setTimeout(() => setStatus('idle'), 2000);
    }
  };

  return [status, copy];
}
