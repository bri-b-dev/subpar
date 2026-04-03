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
