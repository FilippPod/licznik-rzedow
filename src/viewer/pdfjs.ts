import { Directory, File, Paths } from 'expo-file-system';

/**
 * pdf.js (czytnik PDF od Mozilli) pobieramy raz do katalogu apki – potem
 * wzory PDF otwierają się offline. Wersja 3.x, bo ma klasyczny skrypt UMD,
 * który działa w stronie wczytanej z pliku (moduły ES z file:// bywają blokowane).
 */
export const PDFJS_VERSION = '3.11.174';
export const PDFJS_DIR = `pdfjs-${PDFJS_VERSION}`;
const CDN = `https://cdn.jsdelivr.net/npm/pdfjs-dist@${PDFJS_VERSION}/build`;
const FILES = ['pdf.min.js', 'pdf.worker.min.js'] as const;

function dir() {
  return new Directory(Paths.document, PDFJS_DIR);
}

export function isPdfJsReady(): boolean {
  try {
    return FILES.every((f) => {
      const file = new File(dir(), f);
      return file.exists && (file.size ?? 0) > 1000;
    });
  } catch {
    return false;
  }
}

let pending: Promise<boolean> | null = null;

/** Zwraca true, gdy pdf.js jest na miejscu (pobiera go przy pierwszym użyciu). */
export function ensurePdfJs(): Promise<boolean> {
  if (isPdfJsReady()) return Promise.resolve(true);
  if (!pending) {
    pending = (async () => {
      try {
        const d = dir();
        if (!d.exists) d.create({ intermediates: true });
        for (const f of FILES) {
          const target = new File(d, f);
          if (target.exists) target.delete();
          await File.downloadFileAsync(`${CDN}/${f}`, target);
        }
        return isPdfJsReady();
      } catch {
        return false;
      } finally {
        pending = null;
      }
    })();
  }
  return pending;
}
