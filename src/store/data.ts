import { create } from 'zustand';

/**
 * Baza działa synchronicznie, więc zamiast cache'ować dane trzymamy tu tylko
 * licznik wersji. Każdy zapis do bazy woła `notifyDataChanged()`, a hooki
 * `useLiveQuery` odczytują dane ponownie – dzięki temu licznik w pływającym
 * oknie, na ekranie projektu i na Home zawsze pokazuje to samo.
 */
const useDataVersion = create<{ version: number }>(() => ({ version: 0 }));

export function notifyDataChanged() {
  useDataVersion.setState((s) => ({ version: s.version + 1 }));
}

// `version` jest jawnym argumentem, żeby React Compiler przeliczał wynik po każdej zmianie danych.
function run<T>(query: () => T, _version: number): T {
  return query();
}

export function useLiveQuery<T>(query: () => T): T {
  const version = useDataVersion((s) => s.version);
  return run(query, version);
}
