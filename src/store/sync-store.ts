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
