import { Directory, File, Paths } from 'expo-file-system';

import { uuid } from '@/db/client';

/**
 * Zdjęcia i wzory kopiujemy do katalogu dokumentów apki (nie trzymamy URI z
 * galerii). W bazie zapisujemy ścieżkę WZGLĘDNĄ (`media/<id>.<ext>`), bo na iOS
 * absolutna ścieżka kontenera apki zmienia się po aktualizacji.
 */
const MEDIA_DIR = 'media';

function mediaDir(): Directory {
  const dir = new Directory(Paths.document, MEDIA_DIR);
  if (!dir.exists) dir.create({ intermediates: true });
  return dir;
}

export function extensionOf(uri: string, fallback: string): string {
  const clean = uri.split('?')[0].split('#')[0];
  const match = /\.([a-zA-Z0-9]{1,5})$/.exec(clean);
  return (match?.[1] ?? fallback).toLowerCase();
}

/** Kopiuje plik spod `sourceUri` do katalogu apki i zwraca ścieżkę względną. */
export function importMedia(sourceUri: string, ext: string): string {
  const name = `${uuid()}.${ext}`;
  const target = new File(mediaDir(), name);
  new File(sourceUri).copySync(target);
  return `${MEDIA_DIR}/${name}`;
}

/** Pełny URI do wyświetlenia (Image / WebView). */
export function resolveMedia(rel: string | null | undefined): string | null {
  if (!rel) return null;
  return new File(Paths.document, rel).uri;
}

export function deleteMedia(rel: string | null | undefined) {
  if (!rel) return;
  try {
    const f = new File(Paths.document, rel);
    if (f.exists) f.delete();
  } catch {
    // plik już nie istnieje – nic nie robimy
  }
}

export function readMediaBase64(rel: string): string | null {
  try {
    const f = new File(Paths.document, rel);
    return f.exists ? f.base64Sync() : null;
  } catch {
    return null;
  }
}

export function writeMediaBase64(rel: string, base64: string) {
  mediaDir();
  const f = new File(Paths.document, rel);
  if (f.exists) f.delete();
  f.create({ intermediates: true });
  f.writeSync(base64, { encoding: 'base64' });
}
