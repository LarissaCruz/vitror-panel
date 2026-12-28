import { useEffect, useRef } from 'react';

const EVENT = 'vitror:data-changed';

/** Avisa a tela aberta que o assistente criou registros. */
export function notifyDataChanged() {
  window.dispatchEvent(new Event(EVENT));
}

export function useDataChanged(callback: () => void) {
  const ref = useRef(callback);
  useEffect(() => { ref.current = callback; });
  useEffect(() => {
    const handler = () => ref.current();
    window.addEventListener(EVENT, handler);
    return () => window.removeEventListener(EVENT, handler);
  }, []);
}
