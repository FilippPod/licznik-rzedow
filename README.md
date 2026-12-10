# Row Counter

An iPhone app (Expo / React Native) for counting rows while knitting. It has projects, repeats, a row goal, a full-screen pattern view with a floating counter and a row ruler, notes, knitting sessions and weekly stats. The app's UI is in Polish.

## Running on a phone

1. Install **Expo Go** from the App Store and sign in with your Expo account.
2. The phone and the computer must be on the same Wi-Fi network.
3. In this folder, run:

   ```
   npm install
   npx expo start
   ```

4. Scan the QR code with the iPhone camera.

If the network blocks the connection, use `npx expo start --tunnel`.

## Commands

| Command | What it does |
|---|---|
| `npm test` | unit tests for the core logic (repeats, stats, sessions, ruler) |
| `npm run typecheck` | TypeScript type check |
| `npx expo lint` | lint |

## Structure

```
src/
├── app/                 # screens (Expo Router)
│   ├── (tabs)/          # Home, Projects, Settings
│   └── project/         # new, counter [id], pattern [id]/pattern, edit [id]/edit
├── components/          # BigCounter, FloatingCounter, PatternViewer, Glass, ProjectForm…
├── db/                  # SQLite: migrations, repositories, backup
├── domain/              # pure logic + tests (repeats, stats, session, ruler)
├── hooks/  lib/  store/ # counter actions, files, haptics, settings
├── viewer/              # pattern viewer page (pdf.js) shown in a WebView
└── theme/               # colors (glass, baby blue), dark mode
```

## Key decisions

- **Database:** SQLite stores **relative** paths to photos and patterns (`media/…`). The app container's absolute path on iOS changes after an update.
- **Session:** starts on the first +1 and ends after 10 minutes without a tap. Coming back to the app within 10 minutes resumes the same session.
- **Pattern ruler:** the pattern (PDF or image) is shown by a viewer page in a WebView (`src/viewer/viewerHtml.ts`). The ruler is part of that page, so it scrolls and zooms together with the pattern. Its position and height are stored as a fraction of the document height, and the bar is always one row tall.
  - **Movement:** by default the ruler stays put on +1 and you move it with your finger. On the pattern screen you can switch it to move one row down on +1 (written patterns) or up (charts).
  - **Row detection:** the viewer detects the pattern's rows by itself. It looks for continuous, evenly spaced horizontal chart grid lines (small print is not mistaken for a grid) or for lines of text (bands with many characters).
  - **Snapping:** the bar snaps to the detected row, and +1/−1 jumps exactly one row, even when the spacing is uneven. Where nothing is detected, the bar has a fixed height.
- **Look:** a glass theme in baby blue (`src/components/Glass.tsx`).
  - On iOS 26 it uses the system "liquid glass" (`expo-glass-effect`). On older systems it falls back to a blurred translucent layer (`expo-blur`).
  - All screens share a background with soft color blobs (`Backdrop`), and the bottom tab bar is a floating glass capsule.
- **PDF:** rendered with pdf.js 3.11, downloaded once from jsDelivr into the app's folder (about 1.4 MB). After that it works offline. Without internet on the first open, the app shows a plain preview without the ruler.
- **Without a computer:** the app is published with EAS Update (`runtimeVersion` `exposdk:58.0.0`), so Expo Go can open it without the dev server.
