import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';

import { projectsRepo } from '@/db/projectsRepo';
import type { Project } from '@/db/types';
import { clampRulerY } from '@/domain/ruler';
import { extensionOf, readMediaBase64, resolveMedia } from '@/lib/files';
import { spacing, useColors } from '@/theme';
import { ensurePdfJs, PDFJS_DIR } from '@/viewer/pdfjs';
import { VIEWER_VERSION, viewerHtml } from '@/viewer/viewerHtml';

import { Button, Txt } from './ui';

const VIEWER_FILE = `pattern-viewer-v${VIEWER_VERSION}.html`;

/** Zapisuje stronę czytnika obok katalogu `media/`, żeby mogła czytać wzory po ścieżce względnej. */
function viewerUri(): string {
  const file = new File(Paths.document, VIEWER_FILE);
  if (!file.exists || file.textSync() !== viewerHtml) {
    if (file.exists) file.delete();
    file.create();
    file.writeSync(viewerHtml);
  }
  return file.uri;
}

type Message =
  | { type: 'ready'; docHeight: number }
  | { type: 'ruler'; y: number; step: number }
  | { type: 'lines'; count: number }
  | { type: 'needData' }
  | { type: 'needImageData' }
  | { type: 'error'; message: string };

const IMAGE_MIME: Record<string, string> = {
  png: 'image/png',
  gif: 'image/gif',
  webp: 'image/webp',
  heic: 'image/heic',
  svg: 'image/svg+xml',
};

type Status = 'preparing' | 'ready' | 'noPdfJs';

/** Wspólne typy WebView nie deklarują `ref`, choć komponent go obsługuje (forwardRef na iOS/Androidzie). */
type WebViewHandle = { injectJavaScript: (script: string) => void };

/**
 * Wzór (PDF albo obraz) w WebView z linijką przyklejoną do dokumentu.
 * Pozycja i wysokość linijki żyją w bazie; strona dostaje je przez `KC.setState`
 * i odsyła zmiany po przeciągnięciu. `onTextLines` mówi, czy pasek stoi na wykrytym rzędzie
 * (linii kratki albo linijce tekstu) i sam się do niego dopasowuje.
 */
export function PatternViewer({ project, onTextLines }: { project: Project; onTextLines?: (found: boolean) => void }) {
  const c = useColors();
  const ref = useRef<WebViewHandle>(null);
  const [status, setStatus] = useState<Status>('preparing');
  const [uri, setUri] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const loaded = useRef(false);
  const isPdf = project.pattern_type === 'pdf';

  useEffect(() => {
    let alive = true;
    loaded.current = false;
    (async () => {
      const ok = isPdf ? await ensurePdfJs() : true;
      if (!alive) return;
      setUri(viewerUri());
      setStatus(ok ? 'ready' : 'noPdfJs');
    })();
    return () => {
      alive = false;
    };
  }, [isPdf, project.pattern_uri, attempt]);

  const rulerState = { y: project.ruler_y, step: project.ruler_step, mode: project.ruler_mode };
  const stateJson = JSON.stringify(rulerState);

  // Każda zmiana w bazie (+1 z pływającego licznika, cofnięcie, przyciski) trafia do strony.
  useEffect(() => {
    if (loaded.current) ref.current?.injectJavaScript(`window.KC && KC.setState(${stateJson}); true;`);
  }, [stateJson]);

  const config = {
    type: project.pattern_type,
    src: project.pattern_uri,
    pdfjs: `${PDFJS_DIR}/pdf.min.js`,
    worker: `${PDFJS_DIR}/pdf.worker.min.js`,
    state: rulerState,
  };
  const configJs = `window.__KC_CFG = ${JSON.stringify(config)}; true;`;

  const onMessage = (e: WebViewMessageEvent) => {
    let msg: Message;
    try {
      msg = JSON.parse(e.nativeEvent.data);
    } catch {
      return;
    }
    if (msg.type === 'ready') {
      loaded.current = true;
      ref.current?.injectJavaScript(`window.KC && KC.setState(${stateJson}); true;`);
    } else if (msg.type === 'ruler') {
      if (project.ruler_y == null) return; // linijka została właśnie ukryta
      projectsRepo.update(
        project.id,
        { ruler_y: clampRulerY(msg.y, msg.step), ruler_step: msg.step },
        { touch: false },
      );
    } else if (msg.type === 'lines') {
      onTextLines?.(msg.count > 0);
    } else if (msg.type === 'needImageData' && project.pattern_uri) {
      // Do szukania linijek strona musi czytać piksele, a obrazka z pliku WebView jej nie pokaże.
      const b64 = readMediaBase64(project.pattern_uri);
      const mime = IMAGE_MIME[extensionOf(project.pattern_uri, 'jpg')] ?? 'image/jpeg';
      if (b64) {
        ref.current?.injectJavaScript(
          `window.KC && KC.loadImageData(${JSON.stringify(b64)}, ${JSON.stringify(mime)}); true;`,
        );
      }
    } else if (msg.type === 'needData' && project.pattern_uri) {
      // WebView nie przeczytał pliku sam – podajemy zawartość PDF bezpośrednio.
      const b64 = readMediaBase64(project.pattern_uri);
      if (b64) ref.current?.injectJavaScript(`window.KC && KC.loadPdfData(${JSON.stringify(b64)}); true;`);
    }
  };

  if (status === 'preparing' || !uri) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm }}>
        <ActivityIndicator color={c.accent} />
        <Txt muted>{isPdf ? 'Przygotowuję czytnik PDF…' : 'Wczytuję wzór…'}</Txt>
      </View>
    );
  }

  if (status === 'noPdfJs') {
    return (
      <PdfFallback
        project={project}
        onRetry={() => {
          setStatus('preparing');
          setAttempt((a) => a + 1);
        }}
      />
    );
  }

  return (
    <WebView
      {...({ ref } as object)}
      key={`${project.pattern_uri}`}
      source={{ uri }}
      originWhitelist={['*']}
      allowFileAccess
      allowFileAccessFromFileURLs
      allowUniversalAccessFromFileURLs
      allowingReadAccessToURL={Paths.document.uri}
      injectedJavaScriptBeforeContentLoaded={configJs}
      onLoadEnd={() => ref.current?.injectJavaScript(`window.KC && KC.init(${JSON.stringify(config)}); true;`)}
      onMessage={onMessage}
      setBuiltInZoomControls
      setDisplayZoomControls={false}
      scalesPageToFit
      bounces={false}
      style={{ flex: 1, backgroundColor: 'transparent' }}
    />
  );
}

/** Bez internetu przy pierwszym otwarciu PDF: zwykły podgląd bez linijki. */
function PdfFallback({ project, onRetry }: { project: Project; onRetry: () => void }) {
  const c = useColors();
  const uri = resolveMedia(project.pattern_uri);
  return (
    <View style={{ flex: 1 }}>
      <View style={{ padding: spacing.md, backgroundColor: c.surfaceTint, gap: spacing.sm }}>
        <Txt variant="caption">
          Linijka przy wzorze potrzebuje czytnika PDF, który apka pobiera raz z internetu (ok. 1,4 MB). Połącz się z
          siecią i spróbuj ponownie.
        </Txt>
        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button compact icon="refresh" title="Spróbuj ponownie" onPress={onRetry} />
          {uri ? (
            <Button
              compact
              variant="ghost"
              icon="open-outline"
              title="Otwórz PDF"
              onPress={() => Sharing.shareAsync(uri, { mimeType: 'application/pdf' })}
            />
          ) : null}
        </View>
      </View>
      {uri ? (
        <WebView
          source={{ uri }}
          originWhitelist={['*']}
          allowFileAccess
          allowingReadAccessToURL={Paths.document.uri}
          style={{ flex: 1 }}
        />
      ) : null}
    </View>
  );
}
