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
