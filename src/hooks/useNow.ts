import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';

/** Aktualny czas odświeżany co minutę i przy każdym wejściu na ekran („10 min temu”). */
export function useNow(intervalMs = 60_000): number {
  const [now, setNow] = useState(() => Date.now());
  useFocusEffect(
    useCallback(() => {
      setNow(Date.now());
      const t = setInterval(() => setNow(Date.now()), intervalMs);
      return () => clearInterval(t);
    }, [intervalMs]),
  );
  return now;
}
