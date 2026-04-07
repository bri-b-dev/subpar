import { supabase } from './supabase'
import { getUnsynced as getUnsyncedRounds, markRoundSynced } from '@/modules/handicap/repository'
import { getUnsyncedSessions, markSessionSynced } from '@/modules/drills/repository'
import { useSyncStore } from '@/store/sync-store'

export async function syncAll(userId: string): Promise<void> {
  const { setIsSyncing, setLastSyncAt } = useSyncStore.getState()

  setIsSyncing(true)
  try {
    await syncHcpRounds(userId)
    await syncTrainingSessions(userId)
    setLastSyncAt(new Date().toISOString())
  } finally {
    setIsSyncing(false)
  }
}

async function syncHcpRounds(userId: string): Promise<void> {
  const unsynced = await getUnsyncedRounds(userId)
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

  if (error) throw new Error(`HCP rounds sync failed: ${error.message}`)

  const now = new Date().toISOString()
  for (const round of unsynced) {
    await markRoundSynced(round.id, now)
  }
}

async function syncTrainingSessions(userId: string): Promise<void> {
  const unsynced = await getUnsyncedSessions(userId)
  if (unsynced.length === 0) return

  const rows = unsynced.map(s => ({
    id: s.id,
    user_id: userId,
    date: s.date,
    duration_min: s.durationMin,
    type: s.type,
    drill_template_id: s.drillTemplateId ?? null,
    result_value: s.resultValue != null ? String(s.resultValue) : null,
    hcp_at_session: s.hcpAtSession ?? null,
    feeling: s.feeling,
    notes: s.notes ?? null,
  }))

  const { error } = await supabase
    .from('training_sessions')
    .upsert(rows, { onConflict: 'id' })

  if (error) throw new Error(`Training sessions sync failed: ${error.message}`)

  const now = new Date().toISOString()
  for (const session of unsynced) {
    await markSessionSynced(session.id, now)
  }
}
