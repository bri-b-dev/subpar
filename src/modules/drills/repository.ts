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

export async function getUnsyncedSessions(userId: string): Promise<TrainingSession[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM training_sessions WHERE synced_at IS NULL AND user_id = ?`,
    [userId]
  )
  return rows.map(rowToSession)
}

export async function markSessionSynced(id: string, syncedAt: string): Promise<void> {
  const db = await getDb()
  await db.runAsync(
    `UPDATE training_sessions SET synced_at = ? WHERE id = ?`,
    [syncedAt, id]
  )
}

function rowToSession(row: Record<string, unknown>): TrainingSession {
  const resultValueRaw = row.result_value as string | null
  let resultValue: number | string | undefined
  if (resultValueRaw != null) {
    const asNum = Number(resultValueRaw)
    resultValue = isNaN(asNum) ? resultValueRaw : asNum
  }

  return {
    id: row.id as string,
    userId: row.user_id as string,
    date: row.date as string,
    durationMin: (row.duration_min as number) ?? 0,
    type: row.type as 'free' | 'drill',
    drillTemplateId: (row.drill_template_id as string) || undefined,
    resultValue,
    hcpAtSession: (row.hcp_at_session as number) || undefined,
    feeling: ((row.feeling as number) ?? 3) as 1 | 2 | 3 | 4 | 5,
    notes: (row.notes as string) || undefined,
    syncedAt: (row.synced_at as string) || undefined,
  }
}
