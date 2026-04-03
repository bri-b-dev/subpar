# SubPar — Design Spec (Phase 1)

**Datum:** 2026-04-03
**Status:** Approved

---

## Überblick

SubPar ist eine All-in-One-Golf-App für ambitionierte Freizeitgolfer. Phase 1 deckt die Kernmodule **Range & Drills** und **Handicap-Tracking** ab, inklusive Auth- und Sync-Infrastruktur. Phase 2 (eigener Spec) ergänzt Rundendaten/Platz und Equipment.

**Name & Branding**

- Name: SubPar
- Logo-Konzepte:
  - A: `SUB` schräg/klein über `PAR` fett — wie ein mathematisches Vorzeichen
  - B: Wortmarke `SubPar`, das `b` als Golfball-Silhouette
  - C: Horizontale Linie (= Par), Ball knapp darunter, daneben Wortmarke
  - D: Flagge, deren Fahne die Kurve einer Under-Par-Scorecard bildet
- Farben: Fairway-Grün + Off-White + Gold/Gelb (Birdie/Eagle-Akzent)

---

## Plattform & Stack

| Schicht | Technologie |
|---|---|
| Framework | React Native + Expo (Expo Router) |
| Sprache | TypeScript (strict) |
| Offline-Storage | expo-sqlite |
| State | Zustand |
| Backend | Supabase (Auth, Postgres, Realtime) |
| Charts | Victory Native |
| PDF-Verarbeitung | pdfjs-dist (portiert aus handycap) |
| Plattformen | Web (PWA) + Android; iOS vorbereitet |

---

## Architektur

```
SubPar
├── app/                    Expo Router (file-based)
│   ├── (tabs)/
│   │   ├── training/       Range & Drills
│   │   ├── stats/          Progress & Handicap
│   │   └── profile/        Settings & Sync
│   └── auth/               Login / Onboarding
├── src/
│   ├── db/                 SQLite-Schema, Migrations
│   ├── sync/               Supabase-Sync-Service
│   ├── modules/
│   │   ├── handicap/       Portierte Logik aus handycap
│   │   └── drills/         Drill-Bibliothek, HCP-Target-Logik
│   └── assets/drills/      Bilder + drills.json aus parformance
```

**Datenfluss:**
1. Schreiboperationen → lokale SQLite (sofort, immer)
2. Bei Verbindung → Background-Sync zu Supabase
3. Conflict-Resolution Phase 1: last-write-wins (per `synced_at`)

---

## Feature-Struktur

### Range & Drills

**Freie Session**
- Datum, Dauer (min), Ballanzahl, Notizen, Gefühl (1–5 Sterne)
- Kein Drill-Template erforderlich

**Drill-Session**
- Drill aus Bibliothek wählen (Kategorie-Filter, Suche, Favoriten)
- Zielbereich wird anhand des aktuellen Handicap-Index berechnet (`hcpTargets`)
- Ergebnis eingeben (je nach `metric.type`: Zahl, Streak, qualitativ)
- Gefühl (1–5 Sterne), optionale Notiz

**Drill-Bibliothek**
- Statisch gebundelte `drills.json` aus parformance (Putting, Chipping, Pitching, Bunker, Driving Range, Technik)
- Drill-Bilder aus parformance `/public/drills` als Expo-Assets
- Eigene Drills erstellen (freie Felder: Name, Kategorie, Zielmetrik als Text)
- Favoriten markieren

**Progress (Training)**
- Sessions pro Woche (Balkendiagramm)
- Gefühl-Verlauf pro Drill (Liniengraph)
- Treffquote-Verlauf für Score/Streak-Metriken

---

### Handicap

Portiert aus [handycap](https://github.com/bri-b-dev/handycap).

**Berechnung**
- WHS/DGV-konform: Score Differential pro Runde
- Handicap Index = Ø der besten 8 von letzten 20 Differentials
- Logik wird als reines TypeScript-Modul extrahiert (framework-unabhängig)

**Runde eintragen**
- Manuell: Datum, Platzname, Course Rating, Slope, Brutto-Score
- PDF-Import: DGV Scoring Record PDF via `pdfjs-dist` (extrahiert Datum, Platz, CR, Slope, Differential automatisch)

**History & Analytics**
- Letzter HI, Anzahl Runden, niedrigster HI (12 Monate), Ø der besten 5 Differentials
- Handicap-Verlauf als Zeitreihengraph (Victory Native)

---

### Auth & Onboarding

- Supabase Auth: E-Mail + Passwort (kein Social-Login in Phase 1)
- Onboarding: Name + aktuelles Handicap eingeben (wird als erster `HcpSnapshot` gespeichert)

---

### Sync

- Lokale SQLite ↔ Supabase Postgres
- Sync bei App-Start (automatisch, wenn Verbindung)
- Manueller Sync-Button im Profil
- Offline-Indikator in der Profil-Ansicht
- `synced_at`-Feld pro Datensatz (null = noch nicht gesynct)

---

## Datenmodell

```sql
-- Nutzer (via Supabase Auth, lokal gecacht)
User { id, email, name, created_at }

-- Drill-Templates (statisch, aus drills.json)
DrillTemplate {
  id, title, category, tags[],
  equipment[], setup { location, diagram },
  duration { hardStop, timerPreset },
  difficulty,
  metric { type, unit, ... },
  hcpTargets { "54-27": [...], "26-12": [...], "11-0": [...] },
  instructions { training, test, tooEasy },
  variants[]
}

-- Training-Sessions
TrainingSession {
  id, user_id, date, duration_min,
  type: "free" | "drill",
  drill_template_id?,       -- null bei freier Session
  result_value?,            -- Zahl oder String je nach metric.type
  hcp_at_session?,          -- HI-Snapshot bei Drill-Session (für Target-Auswertung)
  feeling,                  -- 1–5
  notes?,
  synced_at?
}

-- Handicap-Runden
HcpRound {
  id, user_id, date,
  course_name, course_rating, slope,
  score_differential,       -- berechnet
  gross_score?,
  source: "manual" | "pdf_import",
  synced_at?
}

-- Handicap-Snapshots (historischer Verlauf)
HcpSnapshot {
  id, user_id, date, handicap_index
}
```

---

## Navigation

```
Tab Bar (3 Tabs)
├── Training
│   ├── Übersicht (letzte Sessions + "Session starten"-Button)
│   ├── Drill-Bibliothek (Filter, Suche, Favoriten)
│   ├── Session starten → [Frei | Drill wählen → Drill-Detail]
│   └── Drill-History & Graph
│
├── Stats
│   ├── Handicap-Karte (aktueller HI + Trend-Pfeil)
│   ├── Handicap-Verlauf (Graph)
│   ├── Runde eintragen (manuell | PDF-Import)
│   └── Training-Übersicht (Sessions/Woche, Ø Gefühl)
│
└── Profil
    ├── Name, HI-Startwert
    ├── Sync-Status + manueller Sync
    └── Logout
```

---

## Phase 2 (separater Spec)

- Rundendaten mit Platz (Scorekarte, Loch-für-Loch, GPS)
- Equipment-Verwaltung (Bag, Schläger, Distanzen)
- Erweitertes Progress-Tracking (Schwächen-Analyse, Strokes Gained)
- Social-Features / Vergleiche

---

## Abgrenzung

Phase 1 enthält **nicht:**
- Platz-Datenbank / GPS
- Equipment
- Social-Login
- Push-Notifications
- Multiplayer / Leaderboards
