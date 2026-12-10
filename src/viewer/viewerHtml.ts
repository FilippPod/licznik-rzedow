/**
 * Strona czytnika wzoru wyświetlana w WebView. Obrazek albo strony PDF
 * (wyrenderowane przez pdf.js) układa jedna pod drugą w #doc, a linijka jest
 * elementem #doc – dlatego przewija się i przybliża razem ze wzorem.
 *
 * Komunikacja z apką:
 *  apka → strona:  KC.init(cfg), KC.setState({ y, step, mode }), KC.loadPdfData(base64)
 *  apka → strona:  KC.loadImageData(base64, mime) – gdy obrazka z pliku nie da się przeanalizować
 *  strona → apka:  { type: 'ready', docHeight } | { type: 'ruler', y, step } | { type: 'lines', count }
 *                  (count > 0 – pasek stoi teraz na linijce tekstu i sam się do niej dopasowuje)
 *                  | { type: 'needData' } | { type: 'needImageData' } | { type: 'error', message }
 *
 * Rzędy wzoru: czytnik szuka na stronach (1) poziomych linii kratki wykresu w równych
 * odstępach i (2) linijek tekstu – pasów z wieloma znakami rozdzielonych odstępami.
 * Pasek ma zawsze wysokość jednego rzędu, przyciąga się do niego, a +1/−1 przeskakuje
 * dokładnie o jeden rząd. Gdzie nic nie wykryto, pasek ma stałą wysokość DEFAULT_ROW_PX.
 *
 * Pozycje są ułamkami wysokości dokumentu (0..1), więc nie zależą od przybliżenia.
 * W kodzie strony nie ma backticków ani `${`, żeby nie mieszać się z tym plikiem TS.
 */
export const VIEWER_VERSION = 4;

export const viewerHtml = String.raw`<!doctype html>
<html lang="pl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, minimum-scale=1, maximum-scale=8, user-scalable=yes">
<style>
  html, body { margin: 0; padding: 0; background: transparent; -webkit-user-select: none; user-select: none;
    -webkit-touch-callout: none; -webkit-tap-highlight-color: transparent; font-family: -apple-system, system-ui, sans-serif; }
  #doc { position: relative; width: 100%; }
  #doc > img { display: block; width: 100%; height: auto; background: #fff; }
  .page { position: relative; width: 100%; background: #fff; margin-bottom: 10px; box-shadow: 0 2px 10px rgba(30, 90, 140, 0.12); }
  .page > img { display: block; width: 100%; height: 100%; }
  #ruler { position: absolute; left: 0; right: 0; top: 0; height: 28px; display: none; z-index: 5;
    box-sizing: border-box; background: rgba(137, 207, 240, 0.30); border-top: 1.5px solid rgba(47, 134, 200, 0.85);
    border-bottom: 1.5px solid rgba(47, 134, 200, 0.85); touch-action: none; transition: top 0.18s ease-out, height 0.18s ease-out; }
  #ruler.active { background: rgba(137, 207, 240, 0.45); transition: none; }
  /* szklany uchwyt do przeciągania */
  #grip { position: absolute; right: 8px; top: 50%; width: 38px; height: 38px; margin-top: -19px; border-radius: 50%;
    background: rgba(255, 255, 255, 0.55); -webkit-backdrop-filter: blur(12px) saturate(180%); backdrop-filter: blur(12px) saturate(180%);
    border: 1px solid rgba(255, 255, 255, 0.95); box-shadow: 0 4px 14px rgba(30, 90, 140, 0.25), inset 0 0 0 1px rgba(137, 207, 240, 0.6);
    display: flex; align-items: center; justify-content: center; }
  #grip i { display: block; width: 14px; height: 2px; background: #0D3B66; margin: 2px auto; border-radius: 1px; }
  #msg { padding: 48px 24px; text-align: center; color: #2F5F8A; font-size: 15px; line-height: 1.4; }
</style>
</head>
<body>
<div id="doc">
  <div id="ruler" aria-label="Linijka">
    <div id="grip"><div><i></i><i></i><i></i></div></div>
  </div>
</div>
<div id="msg">Wczytuję wzór…</div>
<script>
(function () {
  var DEFAULT_ROW_PX = 28;
  var doc = document.getElementById('doc');
  var ruler = document.getElementById('ruler');
  var msg = document.getElementById('msg');
  var cfg = null;
  var started = false;
  var ready = false;
  var dragging = null;
  var state = { y: null, step: 0, mode: 'off' };
  var mainImg = null;
  var triedImageData = false;
  // Linijki tekstu: komórki { t, b } (ułamki wysokości dokumentu) i fragmenty już przeanalizowane.
  var found = [];
  var cells = [];
  var covered = [];
  var cellIdx = -1;

  function post(m) {
    var s = JSON.stringify(m);
    if (window.ReactNativeWebView) window.ReactNativeWebView.postMessage(s);
    else (window.__KC_LOG = window.__KC_LOG || []).push(m);
  }
  function docH() { return doc.offsetHeight || 1; }
  function fail(text) { msg.textContent = text; msg.style.display = 'block'; post({ type: 'error', message: text }); }

  function layout() {
    if (!ready || state.y == null) { ruler.style.display = 'none'; return; }
    var h = docH();
    var stepPx = state.step > 0 ? state.step * h : DEFAULT_ROW_PX;
    ruler.style.display = 'block';
    ruler.style.height = stepPx + 'px';
    ruler.style.top = Math.max(0, Math.min(h - stepPx, state.y * h)) + 'px';
  }

  // Gdy linijka wyjedzie poza widoczny fragment, przewijamy do niej.
  function ensureVisible() {
    var vv = window.visualViewport;
    var top = doc.offsetTop + ruler.offsetTop;
    var viewTop = vv ? vv.pageTop : window.scrollY;
    var viewH = vv ? vv.height : window.innerHeight;
    if (top < viewTop + 40 || top + ruler.offsetHeight > viewTop + viewH - 140) {
      window.scrollTo({ top: Math.max(0, top - viewH * 0.4), behavior: 'smooth' });
    }
  }

  // Bez wykrytych rzędów pasek ma zawsze tę samą, stałą wysokość.
  function fillDefaultStep() {
    if (!ready || state.y == null) return;
    var def = DEFAULT_ROW_PX / docH();
    if (Math.abs(state.step - def) > 1e-6) {
      state.step = def;
      post({ type: 'ruler', y: state.y, step: state.step });
    }
  }

  // ----- linijki tekstu -----
  function median(a) {
    if (!a.length) return 0;
    var b = a.slice().sort(function (x, y) { return x - y; });
    return b[Math.floor(b.length / 2)];
  }

  // Szuka linijek tekstu na obrazku/płótnie zajmującym w dokumencie pas od topPx o wysokości heightPx.
  // Zwraca komórki w pikselach dokumentu; tekst jest w środku komórki. Rzuca SecurityError,
  // gdy WebView nie pozwala czytać pikseli obrazka z pliku.
  function findLines(source, sw, sh, topPx, heightPx) {
    var AW = Math.min(600, Math.round(sw));
    if (AW < 60 || !(sh > 0)) return [];
    var AH = Math.round(sh * AW / sw);
    if (AH < 20 || AH > 24000) return [];
    var c = document.createElement('canvas');
    c.width = AW;
    c.height = AH;
    var x = c.getContext('2d', { willReadFrequently: true });
    x.fillStyle = '#fff';
    x.fillRect(0, 0, AW, AH);
    x.drawImage(source, 0, 0, AW, AH);
    var data = x.getImageData(0, 0, AW, AH).data;
    c.width = 0;
    c.height = 0;
    var grid = gridCells(data, AW, AH, topPx, heightPx / AH);
    var text = textLines();
    // Drobny druk potrafi udawać kratkę (cienkie linijki w równych odstępach). Jeśli „linie kratki”
    // wypadają w środku linijek tekstu, to jest tekst – a nie wykres.
    if (grid.length && text.length) {
      var inside = 0;
      grid.forEach(function (g) {
        for (var q = 0; q < text.length; q++) {
          var h = text[q].b - text[q].t;
          if (g.t > text[q].t + h * 0.2 && g.t < text[q].b - h * 0.2) { inside++; break; }
        }
      });
      if (inside > grid.length * 0.5) grid = [];
    }
    // Tekst leżący na kratce (np. numery, legenda w polach) nie tworzy osobnych rzędów.
    return grid.concat(text.filter(function (t) {
      for (var g = 0; g < grid.length; g++) if (t.t < grid[g].b && t.b > grid[g].t) return false;
      return true;
    }));

    function textLines() {
      function dark(o) { return data[o] * 0.299 + data[o + 1] * 0.587 + data[o + 2] * 0.114 < 150; }
      // Tekst to wiele osobnych znaków w poziomie; kratka wykresu, kolorowe pola i numer rzędu – kilka plam.
      function looksLikeText(q) {
        var blobs = 0;
        var inBlob = false;
        for (var col = 0; col < AW; col++) {
          var any = false;
          for (var row = q[0]; row < q[1] && !any; row++) any = dark((row * AW + col) * 4);
          if (any && !inBlob) blobs++;
          inBlob = any;
        }
        return blobs >= 6;
      }
      var minInk = Math.max(2, Math.round(AW * 0.004));
      var runs = [];
      var start = -1;
      for (var r = 0; r <= AH; r++) {
        var ink = false;
        if (r < AH) {
          var n = 0;
          for (var i = 0, o = r * AW * 4; i < AW; i++, o += 4) {
            if (dark(o)) n++;
          }
          ink = n >= minInk;
        }
        if (ink && start < 0) start = r;
        else if (!ink && start >= 0) { runs.push([start, r]); start = -1; }
      }
      // Cienkie pasy to linie kratki, ramki, kropki nad literami – nie wyznaczają wysokości linijki.
      var minH = Math.max(4, AW * 0.008);
      var m = median(runs.filter(function (q) { return q[1] - q[0] >= minH; }).map(function (q) { return q[1] - q[0]; }));
      if (!m) return [];
      // Sklejamy kropki i ogonki liter (ż, ó, ą) z resztą linijki.
      var merged = [];
      runs.forEach(function (q) {
        var last = merged[merged.length - 1];
        if (last && q[0] - last[1] <= Math.max(2, m * 0.35) && q[1] - last[0] <= m * 1.9) last[1] = q[1];
        else merged.push([q[0], q[1]]);
      });
      var lines = merged.filter(function (q) { return q[1] - q[0] >= minH && q[1] - q[0] <= m * 3 && looksLikeText(q); });
      if (!lines.length) return [];
      return textCells(lines, m, AH, topPx, heightPx / AH);
    }
  }

  // Linie kratki: cienkie (do 3 px) poziome pasy wyraźnie ciemniejsze albo jaśniejsze od
  // pól nad i pod nimi, na dużej części szerokości. Rzędy = odstępy między kolejnymi liniami.
  function gridCells(data, AW, AH, topPx, k) {
    function lum(r, col) { var o = (r * AW + col) * 4; return data[o] * 0.299 + data[o + 1] * 0.587 + data[o + 2] * 0.114; }
    var isLine = new Array(AH);
    for (var r = 0; r < AH; r++) {
      isLine[r] = false;
      if (r < 3 || r > AH - 4) continue;
      // Linia kratki to prawie ciągła kreska (przerwy tylko na skrzyżowaniach z pionowymi liniami),
      // a tekst w poprzek – rozrzucone kawałki liter. Liczymy najdłuższy ciągły odcinek.
      var best = 0;
      var segStart = -1;
      var segHits = 0;
      var lastHit = -10;
      for (var col = 0; col < AW; col++) {
        var v = lum(r, col);
        var hit = false;
        for (var d = 2; d <= 3 && !hit; d++) {
          var up = v - lum(r - d, col);
          var dn = v - lum(r + d, col);
          hit = (up <= -10 && dn <= -10) || (up >= 10 && dn >= 10);
        }
        if (!hit) continue;
        if (col - lastHit > 4) { segStart = col; segHits = 0; }
        segHits++;
        lastHit = col;
        var len = col - segStart + 1;
        if (segHits >= len * 0.75 && segHits > best) best = segHits;
      }
      isLine[r] = best >= AW * 0.25;
    }
    var centers = [];
    var s0 = -1;
    for (var r2 = 0; r2 <= AH; r2++) {
      var on = r2 < AH && isLine[r2];
      if (on && s0 < 0) s0 = r2;
      else if (!on && s0 >= 0) { centers.push((s0 + r2 - 1) / 2); s0 = -1; }
    }
    if (centers.length < 5) return [];
    var diffs = [];
    for (var i = 1; i < centers.length; i++) if (centers[i] - centers[i - 1] >= Math.max(5, AW * 0.01)) diffs.push(centers[i] - centers[i - 1]);
    var pitch = median(diffs);
    if (!pitch) return [];
    var out = [];
    for (var j = 1; j < centers.length; j++) {
      var dd = centers[j] - centers[j - 1];
      if (Math.abs(dd - pitch) <= pitch * 0.25) out.push({ t: topPx + centers[j - 1] * k, b: topPx + centers[j] * k });
    }
    return out.length >= 4 ? out : [];
  }

  function textCells(lines, m, AH, topPx, k) {
    var gaps = [];
    for (var g = 1; g < lines.length; g++) gaps.push(lines[g][0] - lines[g - 1][1]);
    var gap = median(gaps) || m * 0.6;
    return lines.map(function (q, j) {
      var above = j > 0 ? q[0] - lines[j - 1][1] : gap;
      var below = j < lines.length - 1 ? lines[j + 1][0] - q[1] : gap;
      var pad = Math.max(1, Math.min(gap, above, below) / 2);
      return { t: topPx + Math.max(0, q[0] - pad) * k, b: topPx + Math.min(AH, q[1] + pad) * k };
    });
  }

  function addLines(list, topPx, heightPx) {
    var h = docH();
    covered.push({ t: topPx / h, b: (topPx + heightPx) / h });
    list.forEach(function (c) { found.push({ t: c.t / h, b: c.b / h }); });
    found.sort(function (a, b) { return a.t - b.t; });
    // Pojedyncze napisy (np. numery na wykresie) to jeszcze nie tekst do czytania linijka po linijce.
    cells = found.length >= 3 ? found : [];
    if (ready && !dragging && cellIdx < 0) snapNearest(true);
  }

  function setCellIdx(i) {
    var was = cellIdx >= 0;
    cellIdx = i;
    ruler.classList.toggle('snap', i >= 0);
    if (was !== i >= 0) post({ type: 'lines', count: i >= 0 ? 1 : 0 });
  }

  function isCovered(f) {
    for (var i = 0; i < covered.length; i++) if (f >= covered[i].t && f <= covered[i].b) return true;
    return false;
  }

  function nearestCell(y, step) {
    var c = y + (step > 0 ? step : 0) / 2;
    var best = -1;
    var bestD = Infinity;
    for (var i = 0; i < cells.length; i++) {
      var d = Math.abs((cells[i].t + cells[i].b) / 2 - c);
      if (d < bestD) { bestD = d; best = i; }
    }
    return best;
  }

  // Ustawia pasek na komórce i (o ile coś się zmieniło) zapisuje to w apce.
  function useCell(i, notify) {
    var cl = cells[i];
    var changed = Math.abs(cl.t - state.y) > 1e-6 || Math.abs(cl.b - cl.t - state.step) > 1e-6;
    setCellIdx(i);
    state.y = cl.t;
    state.step = cl.b - cl.t;
    layout();
    if (notify && changed) post({ type: 'ruler', y: state.y, step: state.step });
  }

  // Przyciąga tylko wtedy, gdy pasek jest przy linijce tekstu (nie na wykresie obok tekstu).
  function snapNearest(notify) {
    if (!cells.length || state.y == null) { setCellIdx(-1); return false; }
    var center = state.y + Math.max(0, state.step) / 2;
    if (!isCovered(center)) return false; // ta strona jeszcze się analizuje
    var i = nearestCell(state.y, state.step);
    var cl = cells[i];
    if (Math.abs((cl.t + cl.b) / 2 - center) > (cl.b - cl.t)) { setCellIdx(-1); return false; }
    useCell(i, notify);
    return true;
  }

  function setState(s) {
    var prev = state;
    state = { y: s.y == null ? null : s.y, step: s.step || 0, mode: s.mode || 'off' };
    if (dragging || !ready) return;
    var moved = state.y != null && (prev.y == null || Math.abs(state.y - prev.y) > 1e-6);
    if (state.y == null) setCellIdx(-1);
    if (cells.length && state.y != null) {
      // +1/−1 z apki przesuwa o krok; tutaj zamieniamy to na tyle samo linijek tekstu.
      var rows = cellIdx >= 0 && moved && prev.y != null && prev.step > 0 ? Math.round((state.y - prev.y) / prev.step) : 0;
      if (rows !== 0) useCell(Math.max(0, Math.min(cells.length - 1, cellIdx + rows)), true);
      else if (!snapNearest(true)) { fillDefaultStep(); layout(); }
    } else {
      fillDefaultStep();
      layout();
    }
    if (moved) ensureVisible();
  }

  function markReady() {
    ready = true;
    msg.style.display = 'none';
    post({ type: 'ready', docHeight: docH() });
    if (!snapNearest(true)) fillDefaultStep();
    layout();
    if (state.y != null) ensureVisible();
  }

  // ----- przeciąganie i zmiana wysokości linijki -----
  ruler.addEventListener('pointerdown', function (e) {
    e.preventDefault();
    e.stopPropagation();
    dragging = {
      id: e.pointerId,
      startY: e.pageY,
      top: ruler.offsetTop,
      height: ruler.offsetHeight,
    };
    try { ruler.setPointerCapture(e.pointerId); } catch (_) {}
    ruler.classList.add('active');
  });
  ruler.addEventListener('pointermove', function (e) {
    if (!dragging || e.pointerId !== dragging.id) return;
    e.preventDefault();
    var dy = e.pageY - dragging.startY;
    var h = docH();
    ruler.style.top = Math.max(0, Math.min(h - ruler.offsetHeight, dragging.top + dy)) + 'px';
  });
  function endDrag() {
    if (!dragging) return;
    dragging = null;
    ruler.classList.remove('active');
    var h = docH();
    state.y = ruler.offsetTop / h;
    state.step = ruler.offsetHeight / h;
    setCellIdx(-1);
    if (!snapNearest(false)) {
      state.step = DEFAULT_ROW_PX / h;
      layout();
    }
    post({ type: 'ruler', y: state.y, step: state.step });
  }
  ruler.addEventListener('pointerup', endDrag);
  ruler.addEventListener('pointercancel', endDrag);

  // ----- obrazek -----
  function loadImage(src) {
    var img = new Image();
    img.draggable = false;
    img.onload = function () {
      doc.appendChild(img);
      mainImg = img;
      requestAnimationFrame(function () {
        analyseImage(img);
        markReady();
      });
    };
    img.onerror = function () { fail('Nie udało się wczytać obrazu wzoru.'); };
    img.src = src;
  }

  function analyseImage(source) {
    try {
      addLines(findLines(source, source.naturalWidth, source.naturalHeight, mainImg.offsetTop, mainImg.offsetHeight),
        mainImg.offsetTop, mainImg.offsetHeight);
    } catch (e) {
      // Obrazek z pliku: WebView nie daje czytać pikseli – apka przyśle jego zawartość.
      if (!triedImageData) { triedImageData = true; post({ type: 'needImageData' }); }
    }
  }

  function loadImageData(b64, mime) {
    if (!mainImg) return;
    var im = new Image();
    im.onload = function () { analyseImage(im); };
    im.src = 'data:' + (mime || 'image/jpeg') + ';base64,' + b64;
  }

  // ----- PDF (pdf.js) -----
  function loadScript(src) {
    return new Promise(function (resolve, reject) {
      var s = document.createElement('script');
      s.src = src;
      s.onload = resolve;
      s.onerror = function () { reject(new Error('Nie można wczytać ' + src)); };
      document.head.appendChild(s);
    });
  }

  function openPdf(source, canAskForData) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = cfg.worker;
    window.pdfjsLib.getDocument(source).promise.then(layoutPdf, function (err) {
      if (canAskForData) post({ type: 'needData' });
      else fail('Nie udało się otworzyć PDF: ' + (err && err.message ? err.message : err));
    });
  }

  function layoutPdf(pdf) {
    var W = doc.clientWidth || window.innerWidth;
    var pages = [];
    var chain = Promise.resolve();
    for (var i = 1; i <= pdf.numPages; i++) {
      (function (n) {
        chain = chain.then(function () {
          return pdf.getPage(n).then(function (page) {
            var vp = page.getViewport({ scale: 1 });
            var wrap = document.createElement('div');
            wrap.className = 'page';
            wrap.style.height = (W * vp.height / vp.width) + 'px';
            doc.appendChild(wrap);
            pages.push({ page: page, vp: vp, wrap: wrap });
          });
        });
      })(i);
    }
    chain
      .then(function () {
        // Wysokości stron są już znane, więc pozycje linijki są stabilne – można pokazać.
        markReady();
        return renderPages(pages, W);
      })
      .catch(function (err) { fail('Błąd PDF: ' + (err && err.message ? err.message : err)); });
  }

  // Każdą stronę rysujemy na jednym płótnie i zamieniamy w obrazek – oszczędza pamięć iPhone'a.
  function renderPages(pages, W) {
    var canvas = document.createElement('canvas');
    var ctx = canvas.getContext('2d');
    var dpr = Math.min(window.devicePixelRatio || 1, 3);
    var chain = Promise.resolve();
    pages.forEach(function (p) {
      chain = chain.then(function () {
        var scale = Math.min(W * dpr * 2, 2400) / p.vp.width;
        var maxPx = 6000000;
        if (p.vp.width * scale * p.vp.height * scale > maxPx) scale = Math.sqrt(maxPx / (p.vp.width * p.vp.height));
        var vp = p.page.getViewport({ scale: scale });
        canvas.width = Math.floor(vp.width);
        canvas.height = Math.floor(vp.height);
        ctx.fillStyle = '#fff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        return p.page.render({ canvasContext: ctx, viewport: vp }).promise.then(function () {
          try {
            addLines(findLines(canvas, canvas.width, canvas.height, p.wrap.offsetTop, p.wrap.offsetHeight),
              p.wrap.offsetTop, p.wrap.offsetHeight);
          } catch (_) {}
          return new Promise(function (resolve) {
            canvas.toBlob(function (blob) {
              var img = document.createElement('img');
              img.draggable = false;
              img.src = URL.createObjectURL(blob);
              p.wrap.appendChild(img);
              resolve();
            }, 'image/jpeg', 0.92);
          });
        });
      });
    });
    return chain.then(function () { canvas.width = 0; canvas.height = 0; });
  }

  function start(c) {
    if (started || !c) return;
    started = true;
    cfg = c;
    if (c.state) state = { y: c.state.y == null ? null : c.state.y, step: c.state.step || 0, mode: c.state.mode || 'off' };
    if (c.type === 'image') loadImage(c.src);
    else if (c.type === 'pdf') {
      loadScript(c.pdfjs)
        .then(function () { openPdf({ url: c.src }, true); })
        .catch(function (e) { fail(e.message); });
    } else fail('Nieznany typ wzoru.');
  }

  window.KC = {
    init: start,
    setState: setState,
    loadImageData: loadImageData,
    loadPdfData: function (b64) {
      var bin = atob(b64);
      var bytes = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      openPdf({ data: bytes }, false);
    },
  };

  if (window.__KC_CFG) start(window.__KC_CFG);
})();
</script>
</body>
</html>
`;
