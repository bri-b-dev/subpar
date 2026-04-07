# SubPar — Golf App

All-in-One-Golf-App für ambitionierte Freizeitgolfer. Phase 1 (in progress): Range & Drills + Handicap-Tracking. Phase 2 (offen): Platz/Runden, Equipment.

## Befehle

```bash
npm start                    # Expo Dev Server
npx expo run:android         # Android Build + Deploy
npm test                     # Jest (--passWithNoTests)
npx expo install <pkg>       # Pakete installieren (Expo-kompatible Versionen!)
```

> **Wichtig:** Immer `npx expo install` statt `npm install` für Expo-Pakete — sonst falsche Versionen.

## Stack

| Schicht | Technologie |
|---|---|
| Framework | React Native + Expo SDK 55 (Expo Router) |
| Sprache | TypeScript strict |
| Offline-Storage | expo-sqlite |
| State | Zustand |
| Backend | Supabase (Auth, Postgres) |
| Charts | Victory Native |
| Video | expo-video |
| Annotation | @shopify/react-native-skia |
| Gesten | react-native-gesture-handler |
| PDF | pdfjs-dist |
| Plattformen | Android (primär), Web (PWA), iOS (vorbereitet) |

## Architektur

```
app/                    Expo Router (file-based)
├── (tabs)/
│   ├── training/       Range & Drills
│   ├── stats/          Handicap-Tracking
│   ├── video/          Garmin-Video-Analyse (Android only)
│   └── profile/        Einstellungen & Sync
└── auth/               Login / Onboarding

src/
├── db/
│   ├── client.ts       SQLite-Client (getDb)
│   ├── schema.ts       CREATE TABLE + Migrations
│   └── settings.ts     Key-Value-Store (getSetting/setSetting)
├── store/
│   ├── auth-store.ts
│   ├── sync-store.ts
│   └── video-store.ts  folderPath, hasPermission
├── modules/
│   ├── handicap/       WHS/DGV-Berechnung (aus handycap portiert)
│   ├── drills/         Drill-Bibliothek, HCP-Target-Logik
│   └── video/
│       ├── file-access.ts   MANAGE_EXTERNAL_STORAGE + Dateizugriff
│       └── annotation.ts    Stroke-Typen + calculateAngle
└── theme/
    ├── colors.ts
    ├── spacing.ts
    └── typography.ts
```

## Design-System

```
Splash/BG:    #07161D  (Haupt-Hintergrund)
Akzent:       #0FA3B1  (Teal, Buttons/aktive Elemente)
Surface:      #11262F  (Karten, Toolbar-Buttons)
Sekundärtext: #9FB8C3  (Hellblau-Grau)
```

Immer Theme-Tokens aus `src/theme/colors.ts` verwenden — nie Hex-Werte hardcoden.

Tab-Reihenfolge: **Training | Stats | Video | Profil**

## Datenfluss

1. Schreiboperationen → SQLite (immer, sofort)
2. Bei Verbindung → Background-Sync zu Supabase
3. Conflict-Resolution: last-write-wins per `synced_at`

## Video-Tab (Android only)

- Zugriff auf Garmin-Ordner via `MANAGE_EXTERNAL_STORAGE` (nicht SAF — SAF funktioniert nicht für `Android/obb/`)
- Garmin-Pfad: `/sdcard/Android/obb/com.garmin.android.apps.golf/`
- Pfad wird in `settings`-Tabelle (Key: `garmin_video_path`) persistiert
- Annotationen leben nur im RAM — kein Speichern/Exportieren vorgesehen
- iOS **nicht** unterstützt im Video-Tab

## Gotchas

- **Web: zweiter Tab (OPFS):** OPFS `createSyncAccessHandle` ist exklusiv per Browser-Spec. `src/db/client.ts` verwendet `navigator.locks` (`ifAvailable: true`) — zweiter Tab wirft `AnotherTabError`, `_layout.tsx` zeigt Hinweis-Screen.
- **Timer auf Android:** Tick-basierte `setInterval`-Timer frieren ein, wenn Screen aus/App im Hintergrund. Wall-clock-Muster: `endAt = Date.now() + remaining * 1000`; Resync via `AppState`-Listener auf `'active'`.
- **Multi-User-Sync:** `getUnsyncedSessions` / `getUnsynced` müssen `userId`-Parameter haben — ohne Filter würden alle User-Daten unter dem eingeloggten User gesynct.
- **Supabase RLS:** `auth.uid() = user_id` (server-verifiziert) ist der echte Security-Layer. Client-seitiger `user_id`-Filter nur für Korrektheit, nicht Sicherheit.
- **SAF vs. MANAGE_EXTERNAL_STORAGE:** `Android/obb/` und `Android/data/` sind auf Android 11+ vom SAF-Picker ausgeschlossen. Kein `expo-file-system` SAF dort — direkter Pfadzugriff via `MANAGE_EXTERNAL_STORAGE` ist der einzige Weg.
- **expo-video API:** `useVideoPlayer` + `useEventListener` (nicht `onError`-Prop). Player-Status über `'statusChange'`-Event.
- **Skia + GestureDetector:** Pan (freehand) und Tap (line/angle/circle) via `Gesture.Exclusive()` kombinieren.
- **Angle-Tool:** 3 Punkte via Taps; Scheitelpunkt ist `points[1]`. Grad als RN `<Text>` über dem Canvas (nicht Skia-Text).
- **HCP-Logik:** Portiert aus `handycap`-Repo. WHS/DGV-konform: beste 8 von 20 Differentials.
- **New Architecture:** `newArchEnabled: true` in `app.json` — Worklets und Skia erfordern dies.

## Tests

```bash
npm test                  # alle Tests
npm test -- --watch       # Watch-Modus
npm test src/db/schema    # einzelne Datei
```

Tests liegen direkt neben dem Quellcode (`schema.test.ts`, `settings.test.ts`).

## Aktuelle Arbeit (Branch: f/design)

Video-Tab-Implementierung (Garmin Golf Video Analysis):
- `app/(tabs)/video/index.tsx` — Video-Liste + Permission-Flow
- `src/modules/video/file-access.ts` — Dateizugriff-Modul
- Specs: `docs/superpowers/specs/2026-04-06-garmin-video-analysis-design.md`
- Plan: `docs/superpowers/plans/2026-04-06-garmin-video-analysis.md`

## Docs

```
docs/superpowers/
├── specs/
│   ├── 2026-04-03-subpar-design.md          Phase-1-Spec (approved)
│   └── 2026-04-06-garmin-video-analysis-design.md  Video-Spec (approved)
└── plans/
    ├── 2026-04-03-subpar-phase1.md           Phase-1-Implementierungsplan
    └── 2026-04-06-garmin-video-analysis.md  Video-Implementierungsplan (Checkboxen)
```
