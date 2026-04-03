import {
  createRound,
  getRoundsByUser,
  getUnsynced,
  markRoundSynced,
  createSnapshot,
  getLatestSnapshot,
  getSnapshotHistory,
} from './repository'
import type { HcpRound, HcpSnapshot } from '@/types'

const mockDb = {
  runAsync: jest.fn().mockResolvedValue({ lastInsertRowId: 1, changes: 1 }),
  getAllAsync: jest.fn().mockResolvedValue([]),
  getFirstAsync: jest.fn().mockResolvedValue(null),
  execAsync: jest.fn().mockResolvedValue(undefined),
}

jest.mock('@/db/client', () => ({
  getDb: jest.fn(() => Promise.resolve(mockDb)),
}))

beforeEach(() => {
  jest.clearAllMocks()
})

const round: HcpRound = {
  id: 'round-1',
  userId: 'user-1',
  date: '2026-04-01',
  courseName: 'GC Musterstadt',
  courseRating: 72.4,
  slope: 125,
  scoreDifferential: 17.7,
  grossScore: 92,
  source: 'manual',
}

describe('createRound', () => {
  it('inserts round with correct SQL and params', async () => {
    await createRound(round)
    expect(mockDb.runAsync).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO hcp_rounds'),
      expect.arrayContaining(['round-1', 'user-1', '2026-04-01'])
    )
  })

  it('stores null for optional grossScore when missing', async () => {
    const noScore: HcpRound = { ...round, id: 'round-2', grossScore: undefined }
    await createRound(noScore)
    const params = mockDb.runAsync.mock.calls[0][1] as unknown[]
    expect(params).toContain(null)
  })
})

describe('getRoundsByUser', () => {
  it('queries by user_id ordered by date DESC', async () => {
    await getRoundsByUser('user-1')
    expect(mockDb.getAllAsync).toHaveBeenCalledWith(
      expect.stringContaining('ORDER BY date DESC'),
      ['user-1']
    )
  })

  it('maps DB rows to HcpRound objects', async () => {
    mockDb.getAllAsync.mockResolvedValueOnce([{
      id: 'round-1',
      user_id: 'user-1',
      date: '2026-04-01',
      course_name: 'GC Musterstadt',
      course_rating: 72.4,
      slope: 125,
      score_differential: 17.7,
      gross_score: 92,
      source: 'manual',
      synced_at: null,
    }])
    const rounds = await getRoundsByUser('user-1')
    expect(rounds).toHaveLength(1)
    expect(rounds[0].courseName).toBe('GC Musterstadt')
    expect(rounds[0].scoreDifferential).toBe(17.7)
    expect(rounds[0].syncedAt).toBeUndefined()
  })
})

describe('getUnsynced', () => {
  it('queries rows where synced_at IS NULL', async () => {
    await getUnsynced()
    expect(mockDb.getAllAsync).toHaveBeenCalledWith(
      expect.stringContaining('synced_at IS NULL'),
      expect.anything()
    )
  })
})

describe('markRoundSynced', () => {
  it('updates synced_at for given id', async () => {
    await markRoundSynced('round-1', '2026-04-03T10:00:00Z')
    expect(mockDb.runAsync).toHaveBeenCalledWith(
      expect.stringContaining('UPDATE hcp_rounds'),
      expect.arrayContaining(['2026-04-03T10:00:00Z', 'round-1'])
    )
  })
})

describe('createSnapshot', () => {
  it('inserts snapshot with all fields', async () => {
    const snapshot: HcpSnapshot = {
      id: 'snap-1',
      userId: 'user-1',
      date: '2026-04-01',
      handicapIndex: 18.4,
    }
    await createSnapshot(snapshot)
    expect(mockDb.runAsync).toHaveBeenCalledWith(
      expect.stringContaining('INSERT INTO hcp_snapshots'),
      expect.arrayContaining(['snap-1', 'user-1', 18.4])
    )
  })
})

describe('getLatestSnapshot', () => {
  it('returns null when no snapshot exists', async () => {
    expect(await getLatestSnapshot('user-1')).toBeNull()
  })

  it('returns mapped snapshot when one exists', async () => {
    mockDb.getFirstAsync.mockResolvedValueOnce({
      id: 'snap-1',
      user_id: 'user-1',
      date: '2026-04-01',
      handicap_index: 18.4,
    })
    const snap = await getLatestSnapshot('user-1')
    expect(snap?.handicapIndex).toBe(18.4)
  })
})

describe('getSnapshotHistory', () => {
  it('queries snapshots ordered by date ASC', async () => {
    await getSnapshotHistory('user-1')
    expect(mockDb.getAllAsync).toHaveBeenCalledWith(
      expect.stringContaining('ORDER BY date ASC'),
      ['user-1']
    )
  })
})
