import { createContext, useContext, useRef, useState } from 'react';
import { sanitizeSaved } from './savedState.js';

export const LibraryContext = createContext(null);

export function useSaved(field, fallback) {
  const { library, reportFailure } = useContext(LibraryContext);
  const [value, setValue] = useState(() => sanitizeSaved(field, library.read(field), fallback));
  const latest = useRef(value);

  function save(update) {
    const next = typeof update === 'function' ? update(latest.current) : update;
    latest.current = next;
    setValue(next);
    library.write(field, next).catch(reportFailure);
  }
  return [value, save];
}
