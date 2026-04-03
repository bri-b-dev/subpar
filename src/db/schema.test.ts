import { initDb } from './schema'

const mockDb = {
  execAsync: jest.fn().mockResolvedValue(undefined),
  runAsync: jest.fn().mockResolvedValue(undefined),
  getAllAsync: jest.fn().mockResolvedValue([]),
  getFirstAsync: jest.fn().mockResolvedValue(null),
}

jest.mock('expo-sqlite', () => ({
  openDatabaseAsync: jest.fn(() => Promise.resolve(mockDb)),
}))

// Reset the client singleton and mock call counts between tests
beforeEach(() => {
  jest.resetModules()
  mockDb.execAsync.mockClear()
  mockDb.runAsync.mockClear()
  mockDb.getAllAsync.mockClear()
  mockDb.getFirstAsync.mockClear()
})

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
