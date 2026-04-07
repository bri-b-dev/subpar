import * as SQLite from 'expo-sqlite'
import { Platform } from 'react-native'

const DB_NAME = 'subpar.db'
const LOCK_NAME = 'subpar-db'

export class AnotherTabError extends Error {
  constructor() {
    super('ANOTHER_TAB')
    this.name = 'AnotherTabError'
  }
}

async function openDb(): Promise<SQLite.SQLiteDatabase> {
  // On web, use the Web Locks API to ensure only one tab can hold the DB at a time.
  // navigator.locks.request with ifAvailable:true fails immediately (lock=null) if
  // another tab already holds it, rather than queueing.
  if (Platform.OS === 'web' && typeof navigator !== 'undefined' && navigator.locks) {
    const acquired = await new Promise<boolean>(resolve => {
      navigator.locks.request(
        LOCK_NAME,
        { ifAvailable: true },
        async (lock) => {
          if (!lock) {
            resolve(false)
            return // another tab holds the lock
          }
          resolve(true)
          // Hold the lock for the entire tab lifetime; the browser releases it on close.
          await new Promise<void>(() => {})
        }
      )
    })
    if (!acquired) throw new AnotherTabError()
  }
  return SQLite.openDatabaseAsync(DB_NAME)
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null

export function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = openDb()
  }
  return dbPromise
}
