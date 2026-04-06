# Garmin Golf Video Analysis — Design Spec

**Datum:** 2026-04-06
**Status:** Approved
**Plattform:** Android only

---

## Ziel

Einen neuen "Video"-Tab in der Subpar-App hinzufügen, der Zugriff auf Swing-Videos der Garmin Golf App ermöglicht. Videos können abgespielt und mit Annotations-Werkzeugen (Linien, Winkel, Kreise, Freihand) analysiert werden. Annotationen werden nicht gespeichert — sie dienen der flüchtigen visuellen Analyse.

---

## Architektur

### Neue Screens

```
app/(tabs)/video/_layout.tsx      — Stack-Navigator für den Video-Tab
app/(tabs)/video/index.tsx        — Video-Liste aus dem Garmin-Ordner
app/(tabs)/video/player.tsx       — Video-Player mit Skia-Annotation-Layer
```

### Neue Module

```
src/store/video-store.ts          — Zustand: folderPath, hasPermission
src/modules/video/file-access.ts  — MANAGE_EXTERNAL_STORAGE + Dateizugriff
src/modules/video/annotation.ts   — Skia-Stroke-Typen + Render-Logik
```

### Neue Abhängigkeit

- `expo-video` — offizielle Expo-Video-Komponente (SDK 55-kompatibel)

Alle anderen benötigten Pakete (`@shopify/react-native-skia`, `react-native-gesture-handler`) sind bereits installiert.

---

## Dateisystem-Zugriff

### Problem

`Android/obb/` und `Android/data/` sind auf Android 11+ vom SAF-Ordner-Picker ausgeschlossen. StorageAccessFramework funktioniert dort nicht.

### Lösung

`MANAGE_EXTERNAL_STORAGE`-Berechtigung via Expo-Config-Plugin in `app.json`. Da die App nicht im Play Store veröffentlicht wird, ist diese Berechtigung unproblematisch.

**Ablauf:**
1. App prüft beim Start ob `MANAGE_EXTERNAL_STORAGE` erteilt wurde
2. Falls nicht: System-Dialog führt zur "Alle Dateien verwalten"-Einstellung
3. Nach Erteilung: direkter Zugriff via `expo-file-system` auf den Garmin-Pfad

### Garmin-Pfad

Basispfad: `/sdcard/Android/obb/com.garmin.android.apps.golf/` (mit Unterpfad zu Videos — z.B. `data/videos/`).
Der exakte Unterpfad wird beim ersten Start bestätigt/angepasst und in SQLite persistiert.

---

## Datenpersistenz

### SQLite (bestehendes Schema erweitern)

Neuer Eintrag in einer `settings`-Tabelle (Key-Value):

```
key: 'garmin_video_path'
value: '/sdcard/Android/obb/com.garmin.android.apps.golf/data/videos'
```

### Zustand (`video-store.ts`)

```ts
interface VideoStore {
  folderPath: string | null
  hasPermission: boolean
  setFolderPath: (path: string) => void
  setHasPermission: (v: boolean) => void
}
```

---

## Video-Liste (`video/index.tsx`)

**Leer-Zustand (kein Zugriff):**
- Hinweis-Text
- Button "Zugriff einrichten" → öffnet System-Dialog für `MANAGE_EXTERNAL_STORAGE`

**Mit Zugriff:**
- Liste aller `.mp4`/`.mov`-Dateien aus dem Garmin-Ordner
- Sortierung: nach Datei-Timestamp, neueste zuerst
- Jede Karte zeigt: Dateiname, Datum
- Button "Ordner ändern" (öffnet einfachen Text-Input für Pfad-Anpassung)

**Navigation:**
- Tap auf Video-Karte → `video/player.tsx` mit URI als Param

---

## Player + Annotation (`video/player.tsx`)

### Layout

```
┌─────────────────────────────────┐
│                                 │
│         expo-video              │
│         (Vollbild)              │
│                                 │
│   [Skia Canvas — transparent]   │
│                                 │
├─────────────────────────────────┤
│  [Modus-Toggle: Video | Zeichen]│
│  [Werkzeuge] [Farben] [Undo][X] │
└─────────────────────────────────┘
```

### Modi

- **Video-Modus:** Touches steuern Wiedergabe (Play/Pause, Scrubbar)
- **Zeichen-Modus:** Touches zeichnen auf Skia-Canvas; Video bleibt im Hintergrund

### Werkzeuge (Zeichen-Modus)

| Werkzeug | Geste | Skia-Primitiv |
|----------|-------|---------------|
| Freihand | Finger ziehen | `Path` |
| Linie | Zwei Punkte | `Line` |
| Winkel | Drei Punkte (gemeinsamer Scheitelpunkt) | Zwei `Line` + Winkel-Label |
| Kreis/Oval | Mittelpunkt + Radius-Punkt | `Oval` |

### Farben (6 Presets)

Weiß, Gelb, Rot, Grün, Blau, Orange

### Aktionen

- **Rückgängig:** letzter Strich entfernen
- **Alles löschen:** alle Strokes löschen

### Annotation-State (lokal, kein Store)

```ts
type StrokeType = 'freehand' | 'line' | 'angle' | 'circle'

interface Stroke {
  type: StrokeType
  points: { x: number; y: number }[]
  color: string
}

// Lokaler State im Player-Screen
strokes: Stroke[]
activeTool: StrokeType
activeColor: string
mode: 'video' | 'draw'
```

Annotationen leben nur im RAM. Beim Verlassen des Screens werden sie verworfen.

---

## Tab-Navigation

Neuer Tab "Video" mit `camera-outline`-Icon (Ionicons), gleiche Styling-Konventionen wie bestehende Tabs (Hintergrund `#1a2e1a`, Aktiv-Farbe `#4a9040`).

Reihenfolge: Training | Stats | Video | Profil

---

## Fehlerbehandlung

- Berechtigung verweigert → Hinweis mit Link zu Einstellungen
- Ordner nicht gefunden → Hinweis + "Ordner ändern"-Button
- Video-Datei nicht lesbar → Fehlermeldung auf Player-Screen, zurück zur Liste
- Leerer Ordner → leerer Zustand mit erklärenden Text

---

## Nicht im Scope

- Annotationen speichern/exportieren
- Video-Upload zu Supabase
- iOS-Unterstützung
- Video-Thumbnails in der Liste
- Slow-Motion / Frame-by-Frame
