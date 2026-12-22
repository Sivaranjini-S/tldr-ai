import { useCallback, useEffect, useRef } from "react";

/** Reads the current value from async code that started a few renders ago. */
export function useLatest<T>(value: T): () => T {
  const latest = useRef(value);
  useEffect(() => {
    latest.current = value;
  });
  return useCallback(() => latest.current, []);
}
