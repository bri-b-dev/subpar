export type UserId = string

export type DrillCategory =
  | 'Putting'
  | 'Chipping'
  | 'Pitching'
  | 'Bunker'
  | 'Driving Range'
  | 'Technik'
  | 'Platz'
  | 'Simulation'

export type MetricType =
  | 'streak'
  | 'score'
  | 'count'
  | 'time'
  | 'qualitative'
  | 'points_total'
  | 'sum'
  | 'dual'
  | 'series'
  | 'record'
  | 'scorecard'
  | 'binary'
  | 'comparison'
  | 'points'
  | 'corridor_hits'
  | 'score_vs_par'
  | 'count_in_time'

export type SessionType = 'free' | 'drill'

export type RoundSource = 'manual' | 'pdf_import'

export interface DrillMetric {
  type: MetricType
  unit: string
  hcpTargets?: Record<string, HcpTarget>
  evaluation?: string[]
}

export type HcpTarget = number | number[] | { radius: string }

export interface DrillEquipment {
  balls?: number
  clubs?: string[]
  other?: string[]
}

export interface DrillTemplate {
  id: string
  title: string
  category: DrillCategory
  tags: string[]
  equipment: DrillEquipment
  setup: {
    schema: string
    diagram?: string
    location: string
  }
  duration: {
    /** Total drill duration in minutes */
    hardStop: number
    /** Timer preset in seconds for individual attempts */
    timerPreset: number
  }
  difficulty: {
    base: 1 | 2 | 3 | 4 | 5
    scale: string
  }
  instructions: {
    training: string
    test: string
    tooEasy: string
  }
  metric: DrillMetric
  /** hcpTargets is also surfaced at the top level for convenience (same data as metric.hcpTargets) */
  hcpTargets: Record<string, HcpTarget>
  variants: string[]
  summary: string
  zockerTip?: string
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
  syncedAt?: string      // ISO timestamp; undefined = not yet synced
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
  syncedAt?: string      // ISO timestamp; undefined = not yet synced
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
