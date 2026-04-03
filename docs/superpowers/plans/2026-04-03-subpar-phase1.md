# SubPar Phase 1 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build SubPar Phase 1 — Range & Drills + Handicap Tracking as an offline-first React Native app running on Web and Android, with Supabase sync.

**Architecture:** Expo Router (file-based navigation) with expo-sqlite for local-first storage and Zustand for in-memory state. All writes go to SQLite immediately; a sync service mirrors data to Supabase Postgres when online. Handicap logic is ported as pure TypeScript from [handycap](https://github.com/bri-b-dev/handycap); drill data is bundled from [parformance](https://github.com/bri-b-dev/parformance).

**Tech Stack:** TypeScript (strict), Expo SDK 52+, Expo Router, expo-sqlite, @supabase/supabase-js, Zustand, Victory Native (charts), pdfjs-dist (PDF import, web-first)

---

## File Map

```
subpar/
├── app/
│   ├── _layout.tsx                   Auth guard + root navigator
│   ├── auth/
│   │   ├── _layout.tsx
│   │   ├── login.tsx
│   │   └── onboarding.tsx
│   └── (tabs)/
│       ├── _layout.tsx               Tab bar definition
│       ├── training/
│       │   ├── index.tsx             Training overview + start button
│       │   ├── library.tsx           Drill browser (filter/search)
│       │   └── drill/
│       │       └── [id].tsx          Drill detail + log result
│       ├── stats/
│       │   ├── index.tsx             HI card + graphs + recent rounds
│       │   └── add-round.tsx         Manual entry + PDF import
│       └── profile/
│           └── index.tsx             Settings, sync status, logout
├── src/
│   ├── types.ts                      All shared domain types
│   ├── db/
│   │   ├── client.ts                 expo-sqlite singleton
│   │   └── schema.ts                 CREATE TABLE + seed logic
│   ├── modules/
│   │   ├── handicap/
│   │   │   ├── calculator.ts         WHS/DGV HI calculation (ported)
│   │   │   ├── calculator.test.ts
│   │   │   ├── pdf-import.ts         DGV PDF parser (ported)
│   │   │   └── repository.ts         HcpRound + HcpSnapshot DB ops
│   │   └── drills/
│   │       ├── library.ts            Load + filter drills.json
│   │       ├── library.test.ts
│   │       ├── hcp-targets.ts        Resolve target for user's HI
│   │       ├── hcp-targets.test.ts
│   │       └── repository.ts         TrainingSession DB ops
│   ├── store/
│   │   ├── auth-store.ts             Supabase Auth state (Zustand)
│   │   └── sync-store.ts             Sync status (Zustand)
│   └── sync/
│       ├── supabase.ts               Supabase client singleton
│       └── sync-service.ts           Local ↔ Supabase sync
├── assets/
│   └── drills/
│       ├── drills.json               Bundled from parformance
│       └── images/                   SVG drill images from parformance
├── jest.config.js
├── jest.setup.ts
└── app.json
```

---

## Task 1: Project Bootstrap

**Files:**
- Create: `app.json`, `package.json`, `tsconfig.json`, `jest.config.js`, `jest.setup.ts`
- Create: `app/_layout.tsx` (stub)

- [ ] **Step 1: Init Expo project in existing directory**

```bash
cd /Users/brigittebohm/Workspace/golf/subpar
npx create-expo-app@latest . --template blank-typescript
```

Expected: Expo project created with TypeScript. If prompted about existing files, confirm.

- [ ] **Step 2: Install Expo Router and navigation deps**

```bash
npx expo install expo-router react-native-safe-area-context react-native-screens expo-linking expo-constants expo-status-bar
```

- [ ] **Step 3: Install app dependencies**

```bash
npx expo install expo-sqlite expo-document-picker
npm install @supabase/supabase-js zustand victory-native react-native-svg
npm install pdfjs-dist
```

- [ ] **Step 4: Install dev dependencies**

```bash
npm install --save-dev @testing-library/react-native @types/jest jest-expo
```

- [ ] **Step 5: Update `package.json` — set Expo Router entry point**

In `package.json`, change or add:
```json
{
  "main": "expo-router/entry",
  "scripts": {
    "start": "expo start",
    "android": "expo start --android",
    "web": "expo start --web",
    "test": "jest --watchAll=false"
  }
}
```

- [ ] **Step 6: Update `app.json` — add scheme and web output**

```json
{
  "expo": {
    "name": "SubPar",
    "slug": "subpar",
    "scheme": "subpar",
    "version": "1.0.0",
    "orientation": "portrait",
    "platforms": ["ios", "android", "web"],
    "web": {
      "bundler": "metro",
      "output": "static"
    },
    "plugins": [
      "expo-router",
      "expo-sqlite"
    ]
  }
}
```

- [ ] **Step 7: Update `tsconfig.json`**

```json
{
  "extends": "expo/tsconfig.base",
  "compilerOptions": {
    "strict": true,
    "paths": {
      "@/*": ["./src/*"]
    }
  }
}
```

- [ ] **Step 8: Create `jest.config.js`**

```js
module.exports = {
  preset: 'jest-expo',
  setupFilesAfterFramework: ['./jest.setup.ts'],
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|react-navigation|@react-navigation/.*|victory-native|react-native-svg)',
  ],
  testPathPattern: ['src/**/*.test.ts', 'src/**/*.test.tsx'],
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
  },
}
```

- [ ] **Step 9: Create `jest.setup.ts`**

```typescript
import 'react-native-gesture-handler/jestSetup'

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(() => Promise.resolve({
    execAsync: jest.fn(),
    runAsync: jest.fn(),
    getAllAsync: jest.fn(() => Promise.resolve([])),
    getFirstAsync: jest.fn(() => Promise.resolve(null)),
  })),
}))
```

- [ ] **Step 10: Create stub `app/_layout.tsx`**

```typescript
import { Stack } from 'expo-router'

export default function RootLayout() {
  return <Stack />
}
```

- [ ] **Step 11: Init git and commit**

```bash
git init
git add .
git commit -m "feat: bootstrap Expo project with TypeScript and dependencies"
```

---

## Task 2: Shared Types

**Files:**
- Create: `src/types.ts`

- [ ] **Step 1: Create `src/types.ts`**

```typescript
export type UserId = string

export type DrillCategory =
  | 'Putting'
  | 'Chipping'
  | 'Pitching'
  | 'Bunker'
  | 'Driving Range'
  | 'Technik'

export type MetricType = 'streak' | 'score' | 'count' | 'time' | 'qualitative'

export type SessionType = 'free' | 'drill'

export type RoundSource = 'manual' | 'pdf_import'

export interface DrillMetric {
  type: MetricType
  unit: string
  evaluationCriteria?: string
}

export type HcpTarget = number | number[] | { radius: string }

export interface DrillTemplate {
  id: string
  title: string
  category: DrillCategory
  tags: string[]
  equipment: string[]
  setup: {
    schema: string
    diagram?: string
    location: string
  }
  duration: {
    hardStop: number
    timerPreset: number
  }
  difficulty: number
  instructions: {
    training: string
    test: string
    tooEasy: string
  }
  metric: DrillMetric
  hcpTargets: Record<string, HcpTarget>
  variants: Array<{ description: string }>
  summary: string
}

export interface TrainingSession {
  id: string
  userId: UserId
  date: string           // ISO date string "YYYY-MM-DD"
  durationMin: number
  type: SessionType
  drillTemplateId?: string
  resultValue?: number | string
  hcpAtSession?: number
  feeling: 1 | 2 | 3 | 4 | 5
  notes?: string
  syncedAt?: string      // ISO timestamp, null = not yet synced
}

export interface HcpRound {
  id: string
  userId: UserId
  date: string
  courseName: string
  courseRating: number
  slope: number
  scoreDifferential: number
  grossScore?: number
  source: RoundSource
  syncedAt?: string
}

export interface HcpSnapshot {
  id: string
  userId: UserId
  date: string
  handicapIndex: number
}

export interface UserProfile {
  id: UserId
  email: string
  name: string
  createdAt: string
}
```

- [ ] **Step 2: Commit**

```bash
git add src/types.ts
git commit -m "feat: add shared domain types"
```

---

## Task 3: SQLite Database Setup

**Files:**
- Create: `src/db/client.ts`
- Create: `src/db/schema.ts`

- [ ] **Step 1: Create `src/db/client.ts`**

```typescript
import * as SQLite from 'expo-sqlite'

let db: SQLite.SQLiteDatabase | null = null

export async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!db) {
    db = await SQLite.openDatabaseAsync('subpar.db')
  }
  return db
}
```

- [ ] **Step 2: Create `src/db/schema.ts`**

```typescript
import { getDb } from './client'

export async function initDb(): Promise<void> {
  const db = await getDb()

  await db.execAsync(`
    PRAGMA journal_mode = WAL;

    CREATE TABLE IF NOT EXISTS training_sessions (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      duration_min INTEGER NOT NULL DEFAULT 0,
      type TEXT NOT NULL CHECK (type IN ('free', 'drill')),
      drill_template_id TEXT,
      result_value TEXT,
      hcp_at_session REAL,
      feeling INTEGER NOT NULL CHECK (feeling BETWEEN 1 AND 5),
      notes TEXT,
      synced_at TEXT
    );

    CREATE TABLE IF NOT EXISTS hcp_rounds (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      course_name TEXT NOT NULL,
      course_rating REAL NOT NULL,
      slope INTEGER NOT NULL,
      score_differential REAL NOT NULL,
      gross_score INTEGER,
      source TEXT NOT NULL CHECK (source IN ('manual', 'pdf_import')),
      synced_at TEXT
    );

    CREATE TABLE IF NOT EXISTS hcp_snapshots (
      id TEXT PRIMARY KEY NOT NULL,
      user_id TEXT NOT NULL,
      date TEXT NOT NULL,
      handicap_index REAL NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_user_date
      ON training_sessions (user_id, date DESC);

    CREATE INDEX IF NOT EXISTS idx_rounds_user_date
      ON hcp_rounds (user_id, date DESC);
  `)
}
```

- [ ] **Step 3: Write test for schema initialization**

Create `src/db/schema.test.ts`:

```typescript
import { initDb } from './schema'
import * as SQLite from 'expo-sqlite'

const mockDb = {
  execAsync: jest.fn().mockResolvedValue(undefined),
  runAsync: jest.fn().mockResolvedValue(undefined),
  getAllAsync: jest.fn().mockResolvedValue([]),
  getFirstAsync: jest.fn().mockResolvedValue(null),
}

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(() => Promise.resolve(mockDb)),
}))

describe('initDb', () => {
  it('executes CREATE TABLE statements without throwing', async () => {
    await expect(initDb()).resolves.not.toThrow()
    expect(mockDb.execAsync).toHaveBeenCalledWith(
      expect.stringContaining('CREATE TABLE IF NOT EXISTS training_sessions')
    )
    expect(mockDb.execAsync).toHaveBeenCalledWith(
      expect.stringContaining('CREATE TABLE IF NOT EXISTS hcp_rounds')
    )
    expect(mockDb.execAsync).toHaveBeenCalledWith(
      expect.stringContaining('CREATE TABLE IF NOT EXISTS hcp_snapshots')
    )
  })
})
```

- [ ] **Step 4: Run test**

```bash
npm test -- src/db/schema.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/db/
git commit -m "feat: add SQLite database client and schema"
```

---

## Task 4: Handicap Calculator

Porting `calculations.ts` from [handycap](https://github.com/bri-b-dev/handycap/blob/main/src/utils/calculations.ts). The logic implements WHS with adjustment factors and soft/hard cap.

**Files:**
- Create: `src/modules/handicap/calculator.ts`
- Create: `src/modules/handicap/calculator.test.ts`

- [ ] **Step 1: Write failing tests**

Create `src/modules/handicap/calculator.test.ts`:

```typescript
import {
  computeScoreDifferential,
  computeHandicapIndex,
  applyCap,
} from './calculator'

describe('computeScoreDifferential', () => {
  it('calculates differential correctly', () => {
    // (113 / 125) * (92 - 72.4) = 0.904 * 19.6 ≈ 17.7
    const result = computeScoreDifferential(92, 72.4, 125)
    expect(result).toBeCloseTo(17.7, 1)
  })

  it('rounds to 1 decimal place', () => {
    const result = computeScoreDifferential(85, 70.1, 113)
    expect(Number.isInteger(result * 10)).toBe(true)
  })
})

describe('computeHandicapIndex', () => {
  it('returns 54.0 for empty rounds', () => {
    expect(computeHandicapIndex([])).toBe(54.0)
  })

  it('uses lowest 1 differential for 1 round', () => {
    const rounds = [{ scoreDifferential: 22.4 }]
    // 1 round: use lowest 1, adjustment -2.0 → 22.4 - 2.0 = 20.4
    expect(computeHandicapIndex(rounds)).toBeCloseTo(20.4, 1)
  })

  it('uses lowest 8 differentials for 20 rounds', () => {
    const differentials = [30, 28, 25, 22, 20, 18, 15, 14, 13, 12, 11, 10, 10, 9, 8, 8, 7, 6, 5, 4]
    const rounds = differentials.map(d => ({ scoreDifferential: d }))
    const result = computeHandicapIndex(rounds)
    // best 8: 4,5,6,7,8,8,9,10 → avg = 7.125, adjustment 0
    expect(result).toBeCloseTo(7.1, 1)
  })

  it('never returns a value above 54.0', () => {
    const rounds = Array(20).fill({ scoreDifferential: 80 })
    expect(computeHandicapIndex(rounds)).toBeLessThanOrEqual(54.0)
  })
})

describe('applyCap', () => {
  it('allows unrestricted decreases', () => {
    const lowHI = 10.0
    const recentLow = 15.0
    expect(applyCap(lowHI, recentLow)).toBeCloseTo(10.0)
  })

  it('applies soft cap for increases between 3 and 5', () => {
    // recentLow = 10.0, raw = 14.0, increase = 4 → capped = 10 + 3 + (4-3)*0.5 = 13.5
    expect(applyCap(14.0, 10.0)).toBeCloseTo(13.5)
  })

  it('applies hard cap at +5 above recent low', () => {
    // recentLow = 10.0, raw = 20.0 → hard cap at 10 + 5 = 15
    expect(applyCap(20.0, 10.0)).toBeCloseTo(15.0)
  })
})
```

- [ ] **Step 2: Run tests to verify they fail**

```bash
npm test -- src/modules/handicap/calculator.test.ts
```

Expected: FAIL — "Cannot find module './calculator'"

- [ ] **Step 3: Implement `src/modules/handicap/calculator.ts`**

```typescript
// Ported from github.com/bri-b-dev/handycap/blob/main/src/utils/calculations.ts
// WHS/DGV handicap calculation

interface RoundForCalc {
  scoreDifferential: number
}

// WHS: number of best differentials to use based on available rounds
const BEST_DIFFERENTIAL_COUNT: Record<number, number> = {
  3: 1, 4: 1, 5: 1,
  6: 2, 7: 2,
  8: 2,
  9: 3, 10: 3, 11: 3,
  12: 4, 13: 4, 14: 4,
  15: 5, 16: 5,
  17: 6, 18: 6,
  19: 7,
  20: 8,
}

// WHS adjustment factors applied to the average (index = count of rounds used - 1)
const ADJUSTMENT_FACTORS = [-2.0, -1.0, -0.5, 0, 0, 0, 0, 0]

export function computeScoreDifferential(
  grossScore: number,
  courseRating: number,
  slope: number
): number {
  const raw = (113 / slope) * (grossScore - courseRating)
  return Math.round(raw * 10) / 10
}

export function computeHandicapIndex(rounds: RoundForCalc[]): number {
  if (rounds.length < 3) return 54.0

  const count = Math.min(rounds.length, 20)
  const recentRounds = [...rounds].slice(-20)
  const bestCount = BEST_DIFFERENTIAL_COUNT[count] ?? 8

  const sorted = recentRounds
    .map(r => r.scoreDifferential)
    .sort((a, b) => a - b)

  const best = sorted.slice(0, bestCount)
  const avg = best.reduce((sum, d) => sum + d, 0) / best.length
  const adjustment = ADJUSTMENT_FACTORS[bestCount - 1] ?? 0
  const hi = avg + adjustment

  // Truncate to 1 decimal (WHS: truncate, not round)
  const truncated = Math.floor(hi * 10) / 10
  return Math.min(54.0, truncated)
}

export function applyCap(rawHI: number, recentLow: number): number {
  const increase = rawHI - recentLow
  if (increase <= 3) return rawHI
  if (increase <= 5) return recentLow + 3 + (increase - 3) * 0.5
  return recentLow + 5 // hard cap
}
```

- [ ] **Step 4: Run tests**

```bash
npm test -- src/modules/handicap/calculator.test.ts
```

Expected: PASS (all tests)

- [ ] **Step 5: Commit**

```bash
git add src/modules/handicap/
git commit -m "feat: add WHS/DGV handicap calculator (ported from handycap)"
```

---

## Task 5: HCP Target Resolver

**Files:**
- Create: `src/modules/drills/hcp-targets.ts`
- Create: `src/modules/drills/hcp-targets.test.ts`

The `hcpTargets` field in `drills.json` uses keys like `"54-27"` (high to low) meaning the drill target applies when the user's HI falls between 27 and 54.

- [ ] **Step 1: Write failing tests**

Create `src/modules/drills/hcp-targets.test.ts`:

```typescript
import { resolveHcpTarget, formatTarget } from './hcp-targets'
import type { HcpTarget } from '@/types'

const targets: Record<string, HcpTarget> = {
  '54-27': 6,
  '26-12': 8,
  '11-0': 10,
}

describe('resolveHcpTarget', () => {
  it('resolves for high handicap player', () => {
    expect(resolveHcpTarget(targets, 36)).toBe(6)
  })

  it('resolves for mid handicap player', () => {
    expect(resolveHcpTarget(targets, 18)).toBe(8)
  })

  it('resolves for low handicap player', () => {
    expect(resolveHcpTarget(targets, 5)).toBe(10)
  })

  it('resolves at exact boundary', () => {
    expect(resolveHcpTarget(targets, 27)).toBe(6)
    expect(resolveHcpTarget(targets, 26)).toBe(8)
  })

  it('returns null when no range matches', () => {
    expect(resolveHcpTarget(targets, 55)).toBeNull()
  })
})

describe('formatTarget', () => {
  it('formats a number target', () => {
    expect(formatTarget(8, 'Treffer')).toBe('8 Treffer')
  })

  it('formats an array target as range', () => {
    expect(formatTarget([7, 8, 9], 'Treffer')).toBe('7–9 Treffer')
  })

  it('formats a qualitative target', () => {
    expect(formatTarget({ radius: '≤ 8 m' }, '')).toBe('≤ 8 m')
  })
})
```

- [ ] **Step 2: Run to verify failure**

```bash
npm test -- src/modules/drills/hcp-targets.test.ts
```

Expected: FAIL

- [ ] **Step 3: Implement `src/modules/drills/hcp-targets.ts`**

```typescript
import type { HcpTarget } from '@/types'

export function resolveHcpTarget(
  hcpTargets: Record<string, HcpTarget>,
  handicapIndex: number
): HcpTarget | null {
  for (const [range, target] of Object.entries(hcpTargets)) {
    const [highStr, lowStr] = range.split('-')
    const high = Number(highStr)
    const low = Number(lowStr)
    if (handicapIndex >= low && handicapIndex <= high) {
      return target
    }
  }
  return null
}

export function formatTarget(target: HcpTarget, unit: string): string {
  if (typeof target === 'number') {
    return `${target}${unit ? ' ' + unit : ''}`
  }
  if (Array.isArray(target)) {
    const min = Math.min(...target)
    const max = Math.max(...target)
    return `${min}–${max}${unit ? ' ' + unit : ''}`
  }
  if ('radius' in target) {
    return target.radius
  }
  return String(target)
}
```

- [ ] **Step 4: Run tests**

```bash
npm test -- src/modules/drills/hcp-targets.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/drills/
git commit -m "feat: add HCP target resolver for drills"
```

---

## Task 6: Drill Library Asset Setup

**Files:**
- Create: `assets/drills/drills.json` (copied from parformance)
- Create: `assets/drills/images/` (SVG files from parformance)
- Create: `src/modules/drills/library.ts`
- Create: `src/modules/drills/library.test.ts`

- [ ] **Step 1: Copy drill data from parformance repo**

```bash
# Download drills.json
curl -o assets/drills/drills.json \
  https://raw.githubusercontent.com/bri-b-dev/parformance/main/src/data/drills.json

mkdir -p assets/drills/images

# Download SVG drill images (run from project root)
for img in bunker_hit_it_close bunker_sandy_par bunker_shots bunker_target_circle_12 bunker_updown_6_ball_par12 \
  chipping_18m_chip chipping_9m_chip chipping_carry_zone chipping_landing_spot_5x10 chipping_up_and_down_9_balls \
  driving_14_fairways driving_fade_and_draw driving_hit_three_greens driving_nine_drives driving_short_aims \
  pitching_9_box_distance_grid pitching_attack_the_flag pitching_four_stations pitching_long_pitch pitching_mixed_clubs pitching_short_pitch \
  putting_around_the_world putting_circle putting_draw_back putting_five_balls putting_hit_the_hall putting_ladder_distance_control putting_pace_putting putting_pace_stop_zone putting_roll_control putting_shootout putting_star_pressure_20 putting_under_pressure \
  course_iron_play course_on_track course_scoring_clubs course_spot_on_targets course_worst_ball \
  comfort_zone lag_putting_5_min_sprint lag_putts_15m range_drives range_irons short_game_par18 shortgame_beat_21 \
  shortgame_hit_the_spot shortgame_towel_target shortgame_up_and_down shortgame_up_and_down_series shortgame_worstball_chipping \
  tempo_find_your_tempo tempo_improve_your_feeling tempo_stay_in_the_rhythm tempo_swing_like_a_pro \
  wedge_ladder_50_70_90; do
  curl -s -o "assets/drills/images/${img}.svg" \
    "https://raw.githubusercontent.com/bri-b-dev/parformance/main/public/drills/${img}.svg"
done
```

- [ ] **Step 2: Write failing tests**

Create `src/modules/drills/library.test.ts`:

```typescript
import { getDrills, getDrillById, getDrillsByCategory, searchDrills } from './library'

describe('getDrills', () => {
  it('returns a non-empty array of drills', () => {
    const drills = getDrills()
    expect(drills.length).toBeGreaterThan(0)
  })

  it('each drill has required fields', () => {
    getDrills().forEach(drill => {
      expect(drill.id).toBeTruthy()
      expect(drill.title).toBeTruthy()
      expect(drill.category).toBeTruthy()
      expect(drill.hcpTargets).toBeDefined()
      expect(drill.metric).toBeDefined()
    })
  })
})

describe('getDrillById', () => {
  it('returns the drill with matching id', () => {
    const drills = getDrills()
    const first = drills[0]
    expect(getDrillById(first.id)).toEqual(first)
  })

  it('returns null for unknown id', () => {
    expect(getDrillById('nonexistent')).toBeNull()
  })
})

describe('getDrillsByCategory', () => {
  it('filters by category', () => {
    const putting = getDrillsByCategory('Putting')
    expect(putting.length).toBeGreaterThan(0)
    putting.forEach(d => expect(d.category).toBe('Putting'))
  })
})

describe('searchDrills', () => {
  it('matches by title (case-insensitive)', () => {
    const results = searchDrills('putt')
    expect(results.length).toBeGreaterThan(0)
    results.forEach(d =>
      expect(d.title.toLowerCase() + d.tags.join(' ').toLowerCase()).toContain('putt')
    )
  })

  it('returns all drills for empty query', () => {
    expect(searchDrills('').length).toBe(getDrills().length)
  })
})
```

- [ ] **Step 3: Run to verify failure**

```bash
npm test -- src/modules/drills/library.test.ts
```

Expected: FAIL

- [ ] **Step 4: Implement `src/modules/drills/library.ts`**

```typescript
import type { DrillTemplate, DrillCategory } from '@/types'

// drills.json is bundled at build time
const drillData = require('../../assets/drills/drills.json') as DrillTemplate[]

export function getDrills(): DrillTemplate[] {
  return drillData
}

export function getDrillById(id: string): DrillTemplate | null {
  return drillData.find(d => d.id === id) ?? null
}

export function getDrillsByCategory(category: DrillCategory): DrillTemplate[] {
  return drillData.filter(d => d.category === category)
}

export function searchDrills(query: string): DrillTemplate[] {
  if (!query.trim()) return drillData
  const q = query.toLowerCase()
  return drillData.filter(d =>
    d.title.toLowerCase().includes(q) ||
    d.tags.some(tag => tag.toLowerCase().includes(q)) ||
    d.category.toLowerCase().includes(q)
  )
}

export function getDrillImagePath(drillId: string): string {
  // Maps drill id to bundled SVG asset path
  return `../../assets/drills/images/${drillId}.svg`
}
```

- [ ] **Step 5: Run tests**

```bash
npm test -- src/modules/drills/library.test.ts
```

Expected: PASS

- [ ] **Step 6: Commit**

```bash
git add assets/drills/ src/modules/drills/library.ts src/modules/drills/library.test.ts
git commit -m "feat: bundle drill library from parformance"
```

---

## Task 7: Training Session Repository

**Files:**
- Create: `src/modules/drills/repository.ts`

- [ ] **Step 1: Write test**

Create `src/modules/drills/repository.test.ts`:

```typescript
import { createSession, getSessionsByUser, getSessionsForDrill } from './repository'
import type { TrainingSession } from '@/types'

const mockRun = jest.fn().mockResolvedValue({ lastInsertRowId: 1, changes: 1 })
const mockGetAll = jest.fn()
jest.mock('@/db/client', () => ({
  getDb: jest.fn(() => Promise.resolve({ runAsync: mockRun, getAllAsync: mockGetAll })),
}))

const session: TrainingSession = {
  id: 'abc-123',
  userId: 'user-1',
  date: '2026-04-03',
  durationMin: 30,
  type: 'drill',
  drillTemplateId: 'putting_comfort_zone',
  resultValue: 8,
  hcpAtSession: 18.4,
  feeling: 4,
  notes: 'Good session',
}

describe('createSession', () => {
  it('inserts session into DB', async () => {
    await createSession(session)
    expect(mockRun).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO training_sessions'),
      expect.arrayContaining(['abc-123', 'user-1', '2026-04-03'])
    )
  })
})

describe('getSessionsByUser', () => {
  it('queries sessions for user', async () => {
    mockGetAll.mockResolvedValueOnce([])
    const results = await getSessionsByUser('user-1')
    expect(mockGetAll).toHaveBeenCalledWith(
      expect.stringContaining('WHERE user_id = ?'),
      ['user-1']
    )
    expect(results).toEqual([])
  })
})

describe('getSessionsForDrill', () => {
  it('queries sessions filtered by drill id', async () => {
    mockGetAll.mockResolvedValueOnce([])
    await getSessionsForDrill('user-1', 'putting_comfort_zone')
    expect(mockGetAll).toHaveBeenCalledWith(
      expect.stringContaining('drill_template_id = ?'),
      ['user-1', 'putting_comfort_zone']
    )
  })
})
```

- [ ] **Step 2: Run to verify failure**

```bash
npm test -- src/modules/drills/repository.test.ts
```

Expected: FAIL

- [ ] **Step 3: Implement `src/modules/drills/repository.ts`**

```typescript
import { getDb } from '@/db/client'
import type { TrainingSession } from '@/types'

export async function createSession(session: TrainingSession): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    `INSERT INTO training_sessions
     (id, user_id, date, duration_min, type, drill_template_id, result_value,
      hcp_at_session, feeling, notes, synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      session.id,
      session.userId,
      session.date,
      session.durationMin,
      session.type,
      session.drillTemplateId ?? null,
      session.resultValue != null ? String(session.resultValue) : null,
      session.hcpAtSession ?? null,
      session.feeling,
      session.notes ?? null,
      session.syncedAt ?? null,
    ]
  )
}

export async function getSessionsByUser(userId: string): Promise<TrainingSession[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM training_sessions WHERE user_id = ? ORDER BY date DESC`,
    [userId]
  )
  return rows.map(rowToSession)
}

export async function getSessionsForDrill(
  userId: string,
  drillTemplateId: string
): Promise<TrainingSession[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM training_sessions
     WHERE user_id = ? AND drill_template_id = ?
     ORDER BY date DESC`,
    [userId, drillTemplateId]
  )
  return rows.map(rowToSession)
}

function rowToSession(row: Record<string, unknown>): TrainingSession {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    date: row.date as string,
    durationMin: row.duration_min as number,
    type: row.type as 'free' | 'drill',
    drillTemplateId: (row.drill_template_id as string) ?? undefined,
    resultValue: row.result_value != null
      ? (isNaN(Number(row.result_value)) ? String(row.result_value) : Number(row.result_value))
      : undefined,
    hcpAtSession: (row.hcp_at_session as number) ?? undefined,
    feeling: row.feeling as 1 | 2 | 3 | 4 | 5,
    notes: (row.notes as string) ?? undefined,
    syncedAt: (row.synced_at as string) ?? undefined,
  }
}
```

- [ ] **Step 4: Run tests**

```bash
npm test -- src/modules/drills/repository.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/drills/repository.ts src/modules/drills/repository.test.ts
git commit -m "feat: add training session repository"
```

---

## Task 8: Handicap Round Repository

**Files:**
- Create: `src/modules/handicap/repository.ts`

- [ ] **Step 1: Write test**

Create `src/modules/handicap/repository.test.ts`:

```typescript
import { createRound, getRoundsByUser, createSnapshot, getLatestSnapshot } from './repository'
import type { HcpRound, HcpSnapshot } from '@/types'

const mockRun = jest.fn().mockResolvedValue({ lastInsertRowId: 1, changes: 1 })
const mockGetAll = jest.fn()
const mockGetFirst = jest.fn()
jest.mock('@/db/client', () => ({
  getDb: jest.fn(() => Promise.resolve({
    runAsync: mockRun,
    getAllAsync: mockGetAll,
    getFirstAsync: mockGetFirst,
  })),
}))

const round: HcpRound = {
  id: 'round-1',
  userId: 'user-1',
  date: '2026-04-01',
  courseName: 'Golf Club Musterstadt',
  courseRating: 72.4,
  slope: 125,
  scoreDifferential: 17.7,
  grossScore: 92,
  source: 'manual',
}

describe('createRound', () => {
  it('inserts round into DB', async () => {
    await createRound(round)
    expect(mockRun).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO hcp_rounds'),
      expect.arrayContaining(['round-1', 'user-1'])
    )
  })
})

describe('getRoundsByUser', () => {
  it('returns mapped rounds', async () => {
    mockGetAll.mockResolvedValueOnce([{
      id: 'round-1', user_id: 'user-1', date: '2026-04-01',
      course_name: 'Golf Club Musterstadt', course_rating: 72.4, slope: 125,
      score_differential: 17.7, gross_score: 92, source: 'manual', synced_at: null,
    }])
    const rounds = await getRoundsByUser('user-1')
    expect(rounds[0].id).toBe('round-1')
    expect(rounds[0].scoreDifferential).toBe(17.7)
  })
})

describe('getLatestSnapshot', () => {
  it('returns null when no snapshot exists', async () => {
    mockGetFirst.mockResolvedValueOnce(null)
    expect(await getLatestSnapshot('user-1')).toBeNull()
  })
})
```

- [ ] **Step 2: Run to verify failure**

```bash
npm test -- src/modules/handicap/repository.test.ts
```

Expected: FAIL

- [ ] **Step 3: Implement `src/modules/handicap/repository.ts`**

```typescript
import { getDb } from '@/db/client'
import type { HcpRound, HcpSnapshot } from '@/types'

export async function createRound(round: HcpRound): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    `INSERT INTO hcp_rounds
     (id, user_id, date, course_name, course_rating, slope,
      score_differential, gross_score, source, synced_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      round.id, round.userId, round.date, round.courseName,
      round.courseRating, round.slope, round.scoreDifferential,
      round.grossScore ?? null, round.source, round.syncedAt ?? null,
    ]
  )
}

export async function getRoundsByUser(userId: string): Promise<HcpRound[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM hcp_rounds WHERE user_id = ? ORDER BY date DESC`,
    [userId]
  )
  return rows.map(rowToRound)
}

export async function getUnsynced(): Promise<HcpRound[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM hcp_rounds WHERE synced_at IS NULL`
  )
  return rows.map(rowToRound)
}

export async function markRoundSynced(id: string, syncedAt: string): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    `UPDATE hcp_rounds SET synced_at = ? WHERE id = ?`,
    [syncedAt, id]
  )
}

export async function createSnapshot(snapshot: HcpSnapshot): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    `INSERT INTO hcp_snapshots (id, user_id, date, handicap_index) VALUES (?, ?, ?, ?)`,
    [snapshot.id, snapshot.userId, snapshot.date, snapshot.handicapIndex]
  )
}

export async function getLatestSnapshot(userId: string): Promise<HcpSnapshot | null> {
  const db = await getDb()
  const row = await db.getFirstAsync<Record<string, unknown>>(
    `SELECT * FROM hcp_snapshots WHERE user_id = ? ORDER BY date DESC LIMIT 1`,
    [userId]
  )
  if (!row) return null
  return {
    id: row.id as string,
    userId: row.user_id as string,
    date: row.date as string,
    handicapIndex: row.handicap_index as number,
  }
}

export async function getSnapshotHistory(userId: string): Promise<HcpSnapshot[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM hcp_snapshots WHERE user_id = ? ORDER BY date ASC`,
    [userId]
  )
  return rows.map(row => ({
    id: row.id as string,
    userId: row.user_id as string,
    date: row.date as string,
    handicapIndex: row.handicap_index as number,
  }))
}

function rowToRound(row: Record<string, unknown>): HcpRound {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    date: row.date as string,
    courseName: row.course_name as string,
    courseRating: row.course_rating as number,
    slope: row.slope as number,
    scoreDifferential: row.score_differential as number,
    grossScore: (row.gross_score as number) ?? undefined,
    source: row.source as 'manual' | 'pdf_import',
    syncedAt: (row.synced_at as string) ?? undefined,
  }
}
```

- [ ] **Step 4: Run tests**

```bash
npm test -- src/modules/handicap/repository.test.ts
```

Expected: PASS

- [ ] **Step 5: Commit**

```bash
git add src/modules/handicap/repository.ts src/modules/handicap/repository.test.ts
git commit -m "feat: add handicap round and snapshot repository"
```

---

## Task 9: PDF Import (Port from handycap)

**Files:**
- Create: `src/modules/handicap/pdf-import.ts`

Note: `pdfjs-dist` works in the Expo web build. For native Android, this feature requires the user to share a PDF file; the parsing runs via the web layer. For Phase 1, PDF import is fully functional on web; on Android the file picker opens but parsing falls back to a "use web version" message if pdfjs is unavailable.

- [ ] **Step 1: Create `src/modules/handicap/pdf-import.ts`**

```typescript
// Ported from github.com/bri-b-dev/handycap/blob/main/src/utils/pdfParser.ts
// Parses DGV "Scoring Record (Detailliert)" PDFs

export interface ImportedRound {
  date: string           // "YYYY-MM-DD"
  courseName: string
  holes: number
  courseRating: number
  slope: number
  handicapIndex: number
  adjustedGrossScore: number
  scoreDifferential: number
}

async function extractText(file: File): Promise<string> {
  // pdfjs-dist is browser-only; import dynamically
  const pdfjsLib = await import('pdfjs-dist')
  pdfjsLib.GlobalWorkerOptions.workerSrc = `//cdnjs.cloudflare.com/ajax/libs/pdf.js/${pdfjsLib.version}/pdf.worker.min.js`

  const arrayBuffer = await file.arrayBuffer()
  const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise

  let fullText = ''
  for (let i = 1; i <= pdf.numPages; i++) {
    const page = await pdf.getPage(i)
    const content = await page.getTextContent()
    fullText += content.items.map((item: { str?: string }) => item.str ?? '').join(' ') + '\n'
  }
  return fullText
}

function parseDateDe(dateStr: string): string {
  // Converts "DD.MM.YYYY" → "YYYY-MM-DD"
  const [day, month, year] = dateStr.split('.')
  return `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`
}

function parseRounds(text: string): ImportedRound[] {
  const rounds: ImportedRound[] = []
  // DGV Scoring Record format:
  // Line: DD.MM.YYYY <ClubNr> <Name> <Holes> <Type> <GBE> <SD>
  // Detail line: Course Rating / Slope / HI / AGS
  const entryRegex = /(\d{2}\.\d{2}\.\d{4})\s+\S+\s+.+?\s+(\d+)\s+\S+\s+[\d,]+\s+([\d,]+)/g
  const detailRegex = /(\d+[,.]?\d*)\s*\/\s*(\d+)\s*\/\s*([\d,]+)\s*\/\s*([\d,]+)/

  const lines = text.split('\n')

  for (let i = 0; i < lines.length; i++) {
    const entryMatch = entryRegex.exec(lines[i])
    if (!entryMatch) continue

    const date = parseDateDe(entryMatch[1])
    const holes = parseInt(entryMatch[2])
    const sd = parseFloat(entryMatch[3].replace(',', '.'))

    // Look ahead for course detail line
    const detailLine = lines.slice(i + 1, i + 4).join(' ')
    const detailMatch = detailRegex.exec(detailLine)

    if (detailMatch) {
      rounds.push({
        date,
        holes,
        scoreDifferential: sd,
        courseName: '',   // extracted from tournament name if needed
        courseRating: parseFloat(detailMatch[1].replace(',', '.')),
        slope: parseInt(detailMatch[2]),
        handicapIndex: parseFloat(detailMatch[3].replace(',', '.')),
        adjustedGrossScore: parseInt(detailMatch[4]),
      })
    }
  }

  return rounds
}

export async function parsePdf(file: File): Promise<ImportedRound[]> {
  const text = await extractText(file)
  return parseRounds(text)
}

export function isWebPlatform(): boolean {
  return typeof window !== 'undefined' && typeof window.document !== 'undefined'
}
```

- [ ] **Step 2: Commit**

```bash
git add src/modules/handicap/pdf-import.ts
git commit -m "feat: port DGV PDF import from handycap"
```

---

## Task 10: Supabase Setup & Auth Store

**Files:**
- Create: `src/sync/supabase.ts`
- Create: `src/store/auth-store.ts`
- Create: `.env.local` (not committed)

**Prerequisites:** Create a Supabase project at supabase.com. Run this SQL in the Supabase SQL editor to create the tables and policies:

```sql
CREATE TABLE training_sessions (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  date DATE NOT NULL,
  duration_min INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL CHECK (type IN ('free', 'drill')),
  drill_template_id TEXT,
  result_value TEXT,
  hcp_at_session REAL,
  feeling INTEGER NOT NULL CHECK (feeling BETWEEN 1 AND 5),
  notes TEXT,
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE hcp_rounds (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  date DATE NOT NULL,
  course_name TEXT NOT NULL,
  course_rating REAL NOT NULL,
  slope INTEGER NOT NULL,
  score_differential REAL NOT NULL,
  gross_score INTEGER,
  source TEXT NOT NULL CHECK (source IN ('manual', 'pdf_import')),
  synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE hcp_snapshots (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users NOT NULL,
  date DATE NOT NULL,
  handicap_index REAL NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Row Level Security
ALTER TABLE training_sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE hcp_rounds ENABLE ROW LEVEL SECURITY;
ALTER TABLE hcp_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users see own sessions" ON training_sessions FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users see own rounds" ON hcp_rounds FOR ALL USING (auth.uid() = user_id);
CREATE POLICY "Users see own snapshots" ON hcp_snapshots FOR ALL USING (auth.uid() = user_id);
```

- [ ] **Step 1: Add Supabase environment variables**

Create `.env.local`:
```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

Add `.env.local` to `.gitignore`:
```bash
echo ".env.local" >> .gitignore
```

- [ ] **Step 2: Create `src/sync/supabase.ts`**

```typescript
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!

export const supabase = createClient(supabaseUrl, supabaseAnonKey)
```

- [ ] **Step 3: Create `src/store/auth-store.ts`**

```typescript
import { create } from 'zustand'
import { supabase } from '@/sync/supabase'
import type { UserProfile } from '@/types'

interface AuthState {
  user: UserProfile | null
  isLoading: boolean
  signIn: (email: string, password: string) => Promise<string | null>
  signUp: (email: string, password: string, name: string) => Promise<string | null>
  signOut: () => Promise<void>
  initialize: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  user: null,
  isLoading: true,

  initialize: async () => {
    const { data: { session } } = await supabase.auth.getSession()
    if (session?.user) {
      set({
        user: {
          id: session.user.id,
          email: session.user.email ?? '',
          name: session.user.user_metadata?.name ?? '',
          createdAt: session.user.created_at,
        },
        isLoading: false,
      })
    } else {
      set({ user: null, isLoading: false })
    }

    supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user) {
        set({
          user: {
            id: session.user.id,
            email: session.user.email ?? '',
            name: session.user.user_metadata?.name ?? '',
            createdAt: session.user.created_at,
          },
        })
      } else {
        set({ user: null })
      }
    })
  },

  signIn: async (email, password) => {
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    return error?.message ?? null
  },

  signUp: async (email, password, name) => {
    const { error } = await supabase.auth.signUp({
      email,
      password,
      options: { data: { name } },
    })
    return error?.message ?? null
  },

  signOut: async () => {
    await supabase.auth.signOut()
    set({ user: null })
  },
}))
```

- [ ] **Step 4: Commit**

```bash
git add src/sync/supabase.ts src/store/auth-store.ts .gitignore
git commit -m "feat: add Supabase client and auth store"
```

---

## Task 11: Sync Service

**Files:**
- Create: `src/store/sync-store.ts`
- Create: `src/sync/sync-service.ts`

- [ ] **Step 1: Create `src/store/sync-store.ts`**

```typescript
import { create } from 'zustand'

interface SyncState {
  lastSyncAt: string | null
  isSyncing: boolean
  hasPendingChanges: boolean
  setIsSyncing: (v: boolean) => void
  setLastSyncAt: (ts: string) => void
  setHasPendingChanges: (v: boolean) => void
}

export const useSyncStore = create<SyncState>((set) => ({
  lastSyncAt: null,
  isSyncing: false,
  hasPendingChanges: false,
  setIsSyncing: (v) => set({ isSyncing: v }),
  setLastSyncAt: (ts) => set({ lastSyncAt: ts }),
  setHasPendingChanges: (v) => set({ hasPendingChanges: v }),
}))
```

- [ ] **Step 2: Create `src/sync/sync-service.ts`**

```typescript
import { supabase } from './supabase'
import { getUnsynced as getUnsyncedRounds, markRoundSynced } from '@/modules/handicap/repository'
import { useSyncStore } from '@/store/sync-store'

export async function syncAll(userId: string): Promise<void> {
  const { setIsSyncing, setLastSyncAt } = useSyncStore.getState()

  setIsSyncing(true)
  try {
    await syncHcpRounds(userId)
    setLastSyncAt(new Date().toISOString())
  } finally {
    setIsSyncing(false)
  }
}

async function syncHcpRounds(userId: string): Promise<void> {
  const unsynced = await getUnsyncedRounds()
  if (unsynced.length === 0) return

  const rows = unsynced.map(r => ({
    id: r.id,
    user_id: userId,
    date: r.date,
    course_name: r.courseName,
    course_rating: r.courseRating,
    slope: r.slope,
    score_differential: r.scoreDifferential,
    gross_score: r.grossScore ?? null,
    source: r.source,
  }))

  const { error } = await supabase
    .from('hcp_rounds')
    .upsert(rows, { onConflict: 'id' })

  if (error) throw new Error(`Sync failed: ${error.message}`)

  const now = new Date().toISOString()
  for (const round of unsynced) {
    await markRoundSynced(round.id, now)
  }
}
```

- [ ] **Step 3: Commit**

```bash
git add src/store/sync-store.ts src/sync/sync-service.ts
git commit -m "feat: add sync service and sync state store"
```

---

## Task 12: Navigation Shell + Auth Screens

**Files:**
- Modify: `app/_layout.tsx`
- Create: `app/auth/_layout.tsx`, `app/auth/login.tsx`, `app/auth/onboarding.tsx`
- Create: `app/(tabs)/_layout.tsx`
- Create stub screens: `app/(tabs)/training/index.tsx`, `app/(tabs)/stats/index.tsx`, `app/(tabs)/profile/index.tsx`

- [ ] **Step 1: Update `app/_layout.tsx` — auth guard**

```typescript
import { useEffect } from 'react'
import { Stack, useRouter, useSegments } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'
import { initDb } from '@/db/schema'

export default function RootLayout() {
  const { user, isLoading, initialize } = useAuthStore()
  const router = useRouter()
  const segments = useSegments()

  useEffect(() => {
    initDb()
    initialize()
  }, [])

  useEffect(() => {
    if (isLoading) return
    const inAuth = segments[0] === 'auth'
    if (!user && !inAuth) {
      router.replace('/auth/login')
    } else if (user && inAuth) {
      router.replace('/(tabs)/training')
    }
  }, [user, isLoading, segments])

  return <Stack screenOptions={{ headerShown: false }} />
}
```

- [ ] **Step 2: Create `app/auth/_layout.tsx`**

```typescript
import { Stack } from 'expo-router'

export default function AuthLayout() {
  return <Stack screenOptions={{ headerShown: false }} />
}
```

- [ ] **Step 3: Create `app/auth/login.tsx`**

```typescript
import { useState } from 'react'
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'

export default function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const { signIn, signUp } = useAuthStore()
  const router = useRouter()

  async function handleSubmit() {
    if (!email || !password) return
    let error: string | null
    if (isSignUp) {
      error = await signUp(email, password, email.split('@')[0])
      if (!error) router.replace('/auth/onboarding')
    } else {
      error = await signIn(email, password)
    }
    if (error) Alert.alert('Fehler', error)
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>SubPar</Text>
      <Text style={styles.subtitle}>Dein Golf-Begleiter</Text>
      <TextInput
        style={styles.input}
        placeholder="E-Mail"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextInput
        style={styles.input}
        placeholder="Passwort"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <Pressable style={styles.button} onPress={handleSubmit}>
        <Text style={styles.buttonText}>{isSignUp ? 'Registrieren' : 'Anmelden'}</Text>
      </Pressable>
      <Pressable onPress={() => setIsSignUp(!isSignUp)}>
        <Text style={styles.link}>
          {isSignUp ? 'Bereits ein Konto? Anmelden' : 'Neu hier? Registrieren'}
        </Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#1a2e1a' },
  title: { fontSize: 48, fontWeight: '900', color: '#fff', textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#a0c080', textAlign: 'center', marginBottom: 40 },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 14, marginBottom: 12, fontSize: 16 },
  button: { backgroundColor: '#4a9040', borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  link: { color: '#a0c080', textAlign: 'center', marginTop: 16 },
})
```

- [ ] **Step 4: Create `app/auth/onboarding.tsx`**

```typescript
import { useState } from 'react'
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'
import { createSnapshot } from '@/modules/handicap/repository'
import * as Crypto from 'expo-crypto'

export default function OnboardingScreen() {
  const [name, setName] = useState('')
  const [handicap, setHandicap] = useState('')
  const { user } = useAuthStore()
  const router = useRouter()

  async function handleContinue() {
    if (!user) return
    const hi = parseFloat(handicap.replace(',', '.'))
    if (isNaN(hi) || hi < 0 || hi > 54) return

    await createSnapshot({
      id: Crypto.randomUUID(),
      userId: user.id,
      date: new Date().toISOString().split('T')[0],
      handicapIndex: hi,
    })

    router.replace('/(tabs)/training')
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Willkommen{name ? `, ${name}` : ''}!</Text>
      <Text style={styles.subtitle}>Dein aktuelles Handicap?</Text>
      <TextInput
        style={styles.input}
        placeholder="z.B. 18.4"
        value={handicap}
        onChangeText={setHandicap}
        keyboardType="decimal-pad"
      />
      <Pressable style={styles.button} onPress={handleContinue}>
        <Text style={styles.buttonText}>Loslegen</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#1a2e1a' },
  title: { fontSize: 32, fontWeight: '800', color: '#fff', marginBottom: 8 },
  subtitle: { fontSize: 18, color: '#a0c080', marginBottom: 32 },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 14, marginBottom: 12, fontSize: 20, textAlign: 'center' },
  button: { backgroundColor: '#4a9040', borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})
```

- [ ] **Step 5: Create `app/(tabs)/_layout.tsx`**

```typescript
import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#4a9040',
        tabBarInactiveTintColor: '#888',
        tabBarStyle: { backgroundColor: '#1a2e1a', borderTopColor: '#2a3e2a' },
        headerStyle: { backgroundColor: '#1a2e1a' },
        headerTintColor: '#fff',
      }}
    >
      <Tabs.Screen
        name="training"
        options={{
          title: 'Training',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="golf" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Stats',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="bar-chart" size={size} color={color} />
          ),
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="person" size={size} color={color} />
          ),
        }}
      />
    </Tabs>
  )
}
```

- [ ] **Step 6: Install Ionicons**

```bash
npx expo install @expo/vector-icons
```

- [ ] **Step 7: Create stub screens**

`app/(tabs)/training/index.tsx`:
```typescript
import { View, Text } from 'react-native'
export default function TrainingScreen() {
  return <View style={{ flex: 1, backgroundColor: '#1a2e1a' }}><Text style={{ color: '#fff' }}>Training</Text></View>
}
```

`app/(tabs)/stats/index.tsx`:
```typescript
import { View, Text } from 'react-native'
export default function StatsScreen() {
  return <View style={{ flex: 1, backgroundColor: '#1a2e1a' }}><Text style={{ color: '#fff' }}>Stats</Text></View>
}
```

`app/(tabs)/profile/index.tsx`:
```typescript
import { View, Text } from 'react-native'
export default function ProfileScreen() {
  return <View style={{ flex: 1, backgroundColor: '#1a2e1a' }}><Text style={{ color: '#fff' }}>Profil</Text></View>
}
```

- [ ] **Step 8: Verify app starts**

```bash
npx expo start --web
```

Expected: Browser opens, login screen shows (dark green background, "SubPar" title)

- [ ] **Step 9: Commit**

```bash
git add app/
git commit -m "feat: add auth screens, tab navigation shell"
```

---

## Task 13: Training Tab — Overview + Drill Library

**Files:**
- Modify: `app/(tabs)/training/index.tsx`
- Create: `app/(tabs)/training/library.tsx`
- Create: `app/(tabs)/training/drill/[id].tsx`

- [ ] **Step 1: Implement Training Overview `app/(tabs)/training/index.tsx`**

```typescript
import { useEffect, useState } from 'react'
import { View, Text, Pressable, FlatList, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'
import { getSessionsByUser } from '@/modules/drills/repository'
import type { TrainingSession } from '@/types'

export default function TrainingScreen() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [sessions, setSessions] = useState<TrainingSession[]>([])

  useEffect(() => {
    if (user) getSessionsByUser(user.id).then(s => setSessions(s.slice(0, 10)))
  }, [user])

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Training</Text>

      <Pressable style={styles.ctaButton} onPress={() => router.push('/training/library')}>
        <Text style={styles.ctaText}>+ Session starten</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Letzte Sessions</Text>
      {sessions.length === 0 ? (
        <Text style={styles.empty}>Noch keine Sessions. Leg los!</Text>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={s => s.id}
          renderItem={({ item }) => (
            <View style={styles.sessionCard}>
              <Text style={styles.sessionDate}>{item.date}</Text>
              <Text style={styles.sessionType}>
                {item.type === 'free' ? 'Freie Session' : item.drillTemplateId ?? 'Drill'}
              </Text>
              <Text style={styles.sessionFeeling}>{'★'.repeat(item.feeling)}</Text>
            </View>
          )}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2e1a', padding: 16 },
  heading: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 20 },
  ctaButton: { backgroundColor: '#4a9040', borderRadius: 12, padding: 18, alignItems: 'center', marginBottom: 24 },
  ctaText: { color: '#fff', fontSize: 18, fontWeight: '700' },
  sectionTitle: { fontSize: 16, color: '#a0c080', fontWeight: '600', marginBottom: 12 },
  empty: { color: '#666', textAlign: 'center', marginTop: 40 },
  sessionCard: { backgroundColor: '#2a3e2a', borderRadius: 8, padding: 14, marginBottom: 8 },
  sessionDate: { color: '#a0c080', fontSize: 13 },
  sessionType: { color: '#fff', fontSize: 15, fontWeight: '600', marginTop: 2 },
  sessionFeeling: { color: '#f0c040', marginTop: 4 },
})
```

- [ ] **Step 2: Implement Drill Library `app/(tabs)/training/library.tsx`**

```typescript
import { useState } from 'react'
import { View, Text, TextInput, FlatList, Pressable, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { getDrills, getDrillsByCategory, searchDrills } from '@/modules/drills/library'
import type { DrillCategory, DrillTemplate } from '@/types'

const CATEGORIES: DrillCategory[] = ['Putting', 'Chipping', 'Pitching', 'Bunker', 'Driving Range', 'Technik']

export default function LibraryScreen() {
  const router = useRouter()
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<DrillCategory | null>(null)

  const drills = query
    ? searchDrills(query)
    : activeCategory
    ? getDrillsByCategory(activeCategory)
    : getDrills()

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Drill-Bibliothek</Text>

      <TextInput
        style={styles.search}
        placeholder="Drill suchen..."
        placeholderTextColor="#666"
        value={query}
        onChangeText={setQuery}
      />

      <View style={styles.categories}>
        {CATEGORIES.map(cat => (
          <Pressable
            key={cat}
            style={[styles.chip, activeCategory === cat && styles.chipActive]}
            onPress={() => setActiveCategory(activeCategory === cat ? null : cat)}
          >
            <Text style={[styles.chipText, activeCategory === cat && styles.chipTextActive]}>
              {cat}
            </Text>
          </Pressable>
        ))}
      </View>

      <FlatList
        data={drills}
        keyExtractor={d => d.id}
        renderItem={({ item }) => <DrillCard drill={item} onPress={() => router.push(`/training/drill/${item.id}`)} />}
      />
    </View>
  )
}

function DrillCard({ drill, onPress }: { drill: DrillTemplate; onPress: () => void }) {
  return (
    <Pressable style={styles.card} onPress={onPress}>
      <View style={styles.cardHeader}>
        <Text style={styles.cardTitle}>{drill.title}</Text>
        <Text style={styles.cardCategory}>{drill.category}</Text>
      </View>
      <Text style={styles.cardSummary}>{drill.summary}</Text>
      <Text style={styles.cardMeta}>{drill.duration.hardStop} min · {'◆'.repeat(drill.difficulty)}</Text>
    </Pressable>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2e1a', padding: 16 },
  heading: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 12 },
  search: { backgroundColor: '#2a3e2a', borderRadius: 8, padding: 12, color: '#fff', marginBottom: 12 },
  categories: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { backgroundColor: '#2a3e2a', borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6 },
  chipActive: { backgroundColor: '#4a9040' },
  chipText: { color: '#a0c080', fontSize: 13 },
  chipTextActive: { color: '#fff' },
  card: { backgroundColor: '#2a3e2a', borderRadius: 10, padding: 14, marginBottom: 10 },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 6 },
  cardTitle: { color: '#fff', fontSize: 15, fontWeight: '700', flex: 1 },
  cardCategory: { color: '#a0c080', fontSize: 12 },
  cardSummary: { color: '#ccc', fontSize: 13, marginBottom: 6 },
  cardMeta: { color: '#888', fontSize: 12 },
})
```

- [ ] **Step 3: Implement Drill Detail + Session Logger `app/(tabs)/training/drill/[id].tsx`**

```typescript
import { useState, useEffect } from 'react'
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import * as Crypto from 'expo-crypto'
import { getDrillById } from '@/modules/drills/library'
import { resolveHcpTarget, formatTarget } from '@/modules/drills/hcp-targets'
import { createSession } from '@/modules/drills/repository'
import { getLatestSnapshot } from '@/modules/handicap/repository'
import { useAuthStore } from '@/store/auth-store'
import type { DrillTemplate } from '@/types'

export default function DrillDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useAuthStore()
  const router = useRouter()
  const drill = getDrillById(id)

  const [currentHI, setCurrentHI] = useState<number | null>(null)
  const [resultValue, setResultValue] = useState('')
  const [feeling, setFeeling] = useState<1 | 2 | 3 | 4 | 5>(3)
  const [notes, setNotes] = useState('')
  const [durationMin, setDurationMin] = useState(drill?.duration.hardStop ?? 30)

  useEffect(() => {
    if (user) {
      getLatestSnapshot(user.id).then(s => setCurrentHI(s?.handicapIndex ?? null))
    }
  }, [user])

  if (!drill) return <View style={styles.container}><Text style={styles.error}>Drill nicht gefunden</Text></View>

  const target = currentHI != null
    ? resolveHcpTarget(drill.hcpTargets, currentHI)
    : null

  async function handleLogSession() {
    if (!user) return
    await createSession({
      id: Crypto.randomUUID(),
      userId: user.id,
      date: new Date().toISOString().split('T')[0],
      durationMin,
      type: 'drill',
      drillTemplateId: drill!.id,
      resultValue: drill!.metric.type === 'qualitative' ? resultValue : (parseFloat(resultValue) || undefined),
      hcpAtSession: currentHI ?? undefined,
      feeling,
      notes: notes || undefined,
    })
    Alert.alert('Gespeichert!', 'Session wurde eingetragen.', [
      { text: 'OK', onPress: () => router.back() },
    ])
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{drill.title}</Text>
      <Text style={styles.category}>{drill.category} · {drill.duration.hardStop} min</Text>
      <Text style={styles.summary}>{drill.summary}</Text>

      {target != null && (
        <View style={styles.targetBox}>
          <Text style={styles.targetLabel}>Dein Ziel (HCP {currentHI?.toFixed(1)})</Text>
          <Text style={styles.targetValue}>{formatTarget(target, drill.metric.unit)}</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Aufbau</Text>
      <Text style={styles.body}>{drill.instructions.training}</Text>

      <Text style={styles.sectionTitle}>Test</Text>
      <Text style={styles.body}>{drill.instructions.test}</Text>

      <View style={styles.divider} />
      <Text style={styles.sectionTitle}>Session loggen</Text>

      <Text style={styles.label}>Ergebnis ({drill.metric.unit})</Text>
      <TextInput
        style={styles.input}
        value={resultValue}
        onChangeText={setResultValue}
        keyboardType={drill.metric.type === 'qualitative' ? 'default' : 'decimal-pad'}
        placeholder={`z.B. ${target != null ? formatTarget(target, '') : '—'}`}
        placeholderTextColor="#666"
      />

      <Text style={styles.label}>Gefühl</Text>
      <View style={styles.stars}>
        {([1, 2, 3, 4, 5] as const).map(n => (
          <Pressable key={n} onPress={() => setFeeling(n)}>
            <Text style={[styles.star, n <= feeling && styles.starActive]}>★</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Notizen</Text>
      <TextInput
        style={[styles.input, styles.textArea]}
        value={notes}
        onChangeText={setNotes}
        multiline
        placeholder="Optional..."
        placeholderTextColor="#666"
      />

      <Pressable style={styles.saveButton} onPress={handleLogSession}>
        <Text style={styles.saveText}>Session speichern</Text>
      </Pressable>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2e1a', padding: 16 },
  error: { color: '#f00', fontSize: 16 },
  title: { fontSize: 26, fontWeight: '800', color: '#fff', marginBottom: 4 },
  category: { color: '#a0c080', fontSize: 14, marginBottom: 12 },
  summary: { color: '#ccc', fontSize: 15, marginBottom: 16 },
  targetBox: { backgroundColor: '#4a9040', borderRadius: 10, padding: 14, marginBottom: 16 },
  targetLabel: { color: '#c0e0a0', fontSize: 13 },
  targetValue: { color: '#fff', fontSize: 24, fontWeight: '800', marginTop: 4 },
  sectionTitle: { color: '#a0c080', fontSize: 15, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  body: { color: '#ccc', fontSize: 14, lineHeight: 20 },
  divider: { height: 1, backgroundColor: '#2a3e2a', marginVertical: 20 },
  label: { color: '#a0c080', fontSize: 14, marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: '#2a3e2a', borderRadius: 8, padding: 12, color: '#fff', fontSize: 16 },
  textArea: { height: 80, textAlignVertical: 'top' },
  stars: { flexDirection: 'row', gap: 8 },
  star: { fontSize: 32, color: '#444' },
  starActive: { color: '#f0c040' },
  saveButton: { backgroundColor: '#4a9040', borderRadius: 12, padding: 18, alignItems: 'center', marginTop: 24, marginBottom: 40 },
  saveText: { color: '#fff', fontSize: 17, fontWeight: '700' },
})
```

- [ ] **Step 4: Install expo-crypto**

```bash
npx expo install expo-crypto
```

- [ ] **Step 5: Commit**

```bash
git add app/(tabs)/training/
git commit -m "feat: implement training overview, drill library and session logging"
```

---

## Task 14: Stats Tab — Handicap Card + Round Entry

**Files:**
- Modify: `app/(tabs)/stats/index.tsx`
- Create: `app/(tabs)/stats/add-round.tsx`

- [ ] **Step 1: Implement Stats Overview `app/(tabs)/stats/index.tsx`**

```typescript
import { useEffect, useState, useCallback } from 'react'
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native'
import { useRouter, useFocusEffect } from 'expo-router'
import { VictoryLine, VictoryChart, VictoryAxis, VictoryTheme } from 'victory-native'
import { useAuthStore } from '@/store/auth-store'
import { getRoundsByUser, getSnapshotHistory, getLatestSnapshot } from '@/modules/handicap/repository'
import { computeHandicapIndex } from '@/modules/handicap/calculator'
import type { HcpRound, HcpSnapshot } from '@/types'

export default function StatsScreen() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [rounds, setRounds] = useState<HcpRound[]>([])
  const [snapshots, setSnapshots] = useState<HcpSnapshot[]>([])
  const [currentHI, setCurrentHI] = useState<number | null>(null)

  useFocusEffect(useCallback(() => {
    if (!user) return
    getRoundsByUser(user.id).then(setRounds)
    getSnapshotHistory(user.id).then(snaps => {
      setSnapshots(snaps)
      if (snaps.length > 0) setCurrentHI(snaps[snaps.length - 1].handicapIndex)
    })
  }, [user]))

  const chartData = snapshots.map((s, i) => ({ x: i + 1, y: s.handicapIndex }))

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>Stats</Text>

      <View style={styles.hiCard}>
        <Text style={styles.hiLabel}>Aktuelles Handicap</Text>
        <Text style={styles.hiValue}>{currentHI?.toFixed(1) ?? '—'}</Text>
        <Text style={styles.hiSub}>{rounds.length} Runden eingetragen</Text>
      </View>

      {chartData.length > 1 && (
        <View style={styles.chartContainer}>
          <Text style={styles.sectionTitle}>Handicap-Verlauf</Text>
          <VictoryChart theme={VictoryTheme.material} height={200}>
            <VictoryAxis style={{ tickLabels: { fill: '#a0c080', fontSize: 10 } }} />
            <VictoryAxis dependentAxis style={{ tickLabels: { fill: '#a0c080', fontSize: 10 } }} />
            <VictoryLine
              data={chartData}
              style={{ data: { stroke: '#4a9040', strokeWidth: 2 } }}
            />
          </VictoryChart>
        </View>
      )}

      <Pressable style={styles.addButton} onPress={() => router.push('/stats/add-round')}>
        <Text style={styles.addText}>+ Runde eintragen</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Letzte Runden</Text>
      {rounds.slice(0, 5).map(round => (
        <View key={round.id} style={styles.roundCard}>
          <Text style={styles.roundDate}>{round.date}</Text>
          <Text style={styles.roundCourse}>{round.courseName}</Text>
          <Text style={styles.roundDiff}>SD: {round.scoreDifferential.toFixed(1)}</Text>
        </View>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2e1a', padding: 16 },
  heading: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 20 },
  hiCard: { backgroundColor: '#4a9040', borderRadius: 16, padding: 24, marginBottom: 20, alignItems: 'center' },
  hiLabel: { color: '#c0e0a0', fontSize: 14 },
  hiValue: { fontSize: 56, fontWeight: '900', color: '#fff' },
  hiSub: { color: '#c0e0a0', fontSize: 13, marginTop: 4 },
  chartContainer: { backgroundColor: '#2a3e2a', borderRadius: 12, padding: 8, marginBottom: 16 },
  sectionTitle: { color: '#a0c080', fontSize: 15, fontWeight: '700', marginBottom: 10, marginTop: 8 },
  addButton: { backgroundColor: '#2a3e2a', borderRadius: 10, padding: 16, alignItems: 'center', marginBottom: 16 },
  addText: { color: '#4a9040', fontSize: 16, fontWeight: '700' },
  roundCard: { backgroundColor: '#2a3e2a', borderRadius: 8, padding: 12, marginBottom: 8, flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  roundDate: { color: '#a0c080', fontSize: 12 },
  roundCourse: { color: '#fff', fontSize: 14, flex: 1, marginHorizontal: 8 },
  roundDiff: { color: '#f0c040', fontSize: 14, fontWeight: '600' },
})
```

- [ ] **Step 2: Implement Add Round Screen `app/(tabs)/stats/add-round.tsx`**

```typescript
import { useState } from 'react'
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert, Platform } from 'react-native'
import { useRouter } from 'expo-router'
import * as Crypto from 'expo-crypto'
import * as DocumentPicker from 'expo-document-picker'
import { createRound, createSnapshot, getLatestSnapshot, getRoundsByUser } from '@/modules/handicap/repository'
import { computeScoreDifferential, computeHandicapIndex } from '@/modules/handicap/calculator'
import { parsePdf, isWebPlatform } from '@/modules/handicap/pdf-import'
import { useAuthStore } from '@/store/auth-store'

export default function AddRoundScreen() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [date, setDate] = useState(new Date().toISOString().split('T')[0])
  const [courseName, setCourseName] = useState('')
  const [courseRating, setCourseRating] = useState('')
  const [slope, setSlope] = useState('')
  const [grossScore, setGrossScore] = useState('')

  async function handleSave() {
    if (!user) return
    const cr = parseFloat(courseRating.replace(',', '.'))
    const sl = parseInt(slope)
    const gs = parseInt(grossScore)
    if (!courseName || isNaN(cr) || isNaN(sl) || isNaN(gs)) {
      Alert.alert('Bitte alle Felder ausfüllen')
      return
    }

    const sd = computeScoreDifferential(gs, cr, sl)
    const roundId = Crypto.randomUUID()

    await createRound({
      id: roundId,
      userId: user.id,
      date, courseName,
      courseRating: cr, slope: sl,
      scoreDifferential: sd,
      grossScore: gs,
      source: 'manual',
    })

    await updateHandicapSnapshot(user.id)
    Alert.alert('Gespeichert!', `Score Differential: ${sd.toFixed(1)}`, [
      { text: 'OK', onPress: () => router.back() },
    ])
  }

  async function handlePdfImport() {
    if (!isWebPlatform()) {
      Alert.alert('PDF-Import', 'PDF-Import ist im Browser verfügbar. Öffne die Web-Version auf subpar.app.')
      return
    }
    // Web-only: use file input via document picker
    const result = await DocumentPicker.getDocumentAsync({ type: 'application/pdf' })
    if (result.canceled || !result.assets?.[0]) return

    const asset = result.assets[0]
    const response = await fetch(asset.uri)
    const blob = await response.blob()
    const file = new File([blob], asset.name, { type: 'application/pdf' })

    try {
      const rounds = await parsePdf(file)
      if (!user) return
      for (const r of rounds) {
        await createRound({
          id: Crypto.randomUUID(),
          userId: user.id,
          date: r.date,
          courseName: r.courseName || 'Importiert',
          courseRating: r.courseRating,
          slope: r.slope,
          scoreDifferential: r.scoreDifferential,
          source: 'pdf_import',
        })
      }
      await updateHandicapSnapshot(user.id)
      Alert.alert('Importiert!', `${rounds.length} Runden importiert.`, [
        { text: 'OK', onPress: () => router.back() },
      ])
    } catch (e) {
      Alert.alert('Fehler beim Import', 'Bitte "Scoring Record (Detailliert)" PDF verwenden.')
    }
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>Runde eintragen</Text>

      {[
        { label: 'Datum', value: date, onChangeText: setDate, placeholder: 'YYYY-MM-DD' },
        { label: 'Platzname', value: courseName, onChangeText: setCourseName, placeholder: 'z.B. GC Musterstadt' },
        { label: 'Course Rating', value: courseRating, onChangeText: setCourseRating, placeholder: 'z.B. 72.4', keyboardType: 'decimal-pad' as const },
        { label: 'Slope', value: slope, onChangeText: setSlope, placeholder: 'z.B. 125', keyboardType: 'number-pad' as const },
        { label: 'Brutto Score', value: grossScore, onChangeText: setGrossScore, placeholder: 'z.B. 92', keyboardType: 'number-pad' as const },
      ].map(field => (
        <View key={field.label}>
          <Text style={styles.label}>{field.label}</Text>
          <TextInput
            style={styles.input}
            value={field.value}
            onChangeText={field.onChangeText}
            placeholder={field.placeholder}
            placeholderTextColor="#666"
            keyboardType={field.keyboardType ?? 'default'}
          />
        </View>
      ))}

      <Pressable style={styles.saveButton} onPress={handleSave}>
        <Text style={styles.saveText}>Runde speichern</Text>
      </Pressable>

      <Pressable style={styles.pdfButton} onPress={handlePdfImport}>
        <Text style={styles.pdfText}>DGV Scoring Record importieren (PDF)</Text>
      </Pressable>
    </ScrollView>
  )
}

async function updateHandicapSnapshot(userId: string) {
  const rounds = await getRoundsByUser(userId)
  const hi = computeHandicapIndex(rounds)
  await createSnapshot({
    id: Crypto.randomUUID(),
    userId,
    date: new Date().toISOString().split('T')[0],
    handicapIndex: hi,
  })
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2e1a', padding: 16 },
  heading: { fontSize: 24, fontWeight: '800', color: '#fff', marginBottom: 20 },
  label: { color: '#a0c080', fontSize: 14, marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: '#2a3e2a', borderRadius: 8, padding: 12, color: '#fff', fontSize: 16 },
  saveButton: { backgroundColor: '#4a9040', borderRadius: 12, padding: 18, alignItems: 'center', marginTop: 24 },
  saveText: { color: '#fff', fontSize: 17, fontWeight: '700' },
  pdfButton: { backgroundColor: '#2a3e2a', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 12, marginBottom: 40 },
  pdfText: { color: '#a0c080', fontSize: 15 },
})
```

- [ ] **Step 3: Commit**

```bash
git add app/(tabs)/stats/
git commit -m "feat: implement stats screen with handicap card and round entry"
```

---

## Task 15: Profile Tab + Final Wiring

**Files:**
- Modify: `app/(tabs)/profile/index.tsx`

- [ ] **Step 1: Implement Profile Screen `app/(tabs)/profile/index.tsx`**

```typescript
import { View, Text, Pressable, StyleSheet, Alert } from 'react-native'
import { useAuthStore } from '@/store/auth-store'
import { useSyncStore } from '@/store/sync-store'
import { syncAll } from '@/sync/sync-service'

export default function ProfileScreen() {
  const { user, signOut } = useAuthStore()
  const { lastSyncAt, isSyncing } = useSyncStore()

  async function handleSync() {
    if (!user) return
    try {
      await syncAll(user.id)
      Alert.alert('Sync abgeschlossen')
    } catch (e) {
      Alert.alert('Sync fehlgeschlagen', String(e))
    }
  }

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Profil</Text>

      <View style={styles.card}>
        <Text style={styles.label}>E-Mail</Text>
        <Text style={styles.value}>{user?.email ?? '—'}</Text>
      </View>

      <View style={styles.card}>
        <Text style={styles.label}>Sync</Text>
        <Text style={styles.value}>
          {lastSyncAt ? `Zuletzt: ${new Date(lastSyncAt).toLocaleString('de-DE')}` : 'Noch nicht synchronisiert'}
        </Text>
        <Pressable style={styles.syncButton} onPress={handleSync} disabled={isSyncing}>
          <Text style={styles.syncText}>{isSyncing ? 'Synchronisiere...' : 'Jetzt synchronisieren'}</Text>
        </Pressable>
      </View>

      <Pressable style={styles.logoutButton} onPress={signOut}>
        <Text style={styles.logoutText}>Abmelden</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2e1a', padding: 16 },
  heading: { fontSize: 28, fontWeight: '800', color: '#fff', marginBottom: 24 },
  card: { backgroundColor: '#2a3e2a', borderRadius: 12, padding: 16, marginBottom: 12 },
  label: { color: '#a0c080', fontSize: 13, marginBottom: 4 },
  value: { color: '#fff', fontSize: 15 },
  syncButton: { backgroundColor: '#4a9040', borderRadius: 8, padding: 12, alignItems: 'center', marginTop: 10 },
  syncText: { color: '#fff', fontWeight: '600' },
  logoutButton: { backgroundColor: '#3a1a1a', borderRadius: 12, padding: 16, alignItems: 'center', marginTop: 24 },
  logoutText: { color: '#f06060', fontSize: 15, fontWeight: '600' },
})
```

- [ ] **Step 2: Run full test suite**

```bash
npm test
```

Expected: All tests pass (calculator, hcp-targets, library, repositories, schema)

- [ ] **Step 3: Run app on web**

```bash
npx expo start --web
```

Verify:
- Login screen loads
- After sign-up → onboarding → training tab
- Drill library shows drills, filterable by category
- Drill detail shows HCP target
- Stats tab shows HI card, chart after rounds are added
- Profile tab shows sync button

- [ ] **Step 4: Run app on Android**

```bash
npx expo start --android
```

Verify: All tabs navigate, sessions and rounds save locally, sync button works when connected.

- [ ] **Step 5: Final commit**

```bash
git add .
git commit -m "feat: complete SubPar Phase 1 — training, handicap, sync"
```

---

## Self-Review

**Spec coverage check:**
- ✅ Range & Drills: free sessions + drill library + HCP targets (Tasks 5, 6, 7, 13)
- ✅ Handicap calculation: WHS/DGV, soft/hard cap (Task 4)
- ✅ PDF import: DGV Scoring Record (Task 9, Task 14)
- ✅ Progress tracking: session history, HI graph (Tasks 13, 14)
- ✅ Auth: email/password, onboarding with initial HI (Task 10, 12)
- ✅ Offline-first: SQLite for all writes (Task 3, 7, 8)
- ✅ Sync: Supabase upsert for unsynced records (Tasks 10, 11)
- ✅ Web + Android: Expo Router supports both (Task 1)
- ✅ drills.json + drill images from parformance bundled (Task 6)
- ✅ Handicap calculator ported from handycap (Task 4)

**Type consistency check:** All functions reference `TrainingSession`, `HcpRound`, `HcpSnapshot`, `DrillTemplate` from `src/types.ts`. `rowToSession` and `rowToRound` map DB rows to these types consistently. `computeScoreDifferential` and `computeHandicapIndex` accept `{ scoreDifferential: number }[]` — compatible with `HcpRound[]`.

**No placeholders:** All steps contain actual code or exact commands.
