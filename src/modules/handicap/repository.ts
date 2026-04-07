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
      round.id,
      round.userId,
      round.date,
      round.courseName,
      round.courseRating,
      round.slope,
      round.scoreDifferential,
      round.grossScore ?? null,
      round.source,
      round.syncedAt ?? null,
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

export async function getUnsynced(userId: string): Promise<HcpRound[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM hcp_rounds WHERE synced_at IS NULL AND user_id = ?`,
    [userId]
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
  return rowToSnapshot(row)
}

export async function getSnapshotHistory(userId: string): Promise<HcpSnapshot[]> {
  const db = await getDb()
  const rows = await db.getAllAsync<Record<string, unknown>>(
    `SELECT * FROM hcp_snapshots WHERE user_id = ? ORDER BY date ASC`,
    [userId]
  )
  return rows.map(rowToSnapshot)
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

function rowToSnapshot(row: Record<string, unknown>): HcpSnapshot {
  return {
    id: row.id as string,
    userId: row.user_id as string,
    date: row.date as string,
    handicapIndex: row.handicap_index as number,
  }
}
