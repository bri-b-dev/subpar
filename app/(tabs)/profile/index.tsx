import { View, Text, Pressable, StyleSheet, Alert } from 'react-native'
import { useAuthStore } from '@/store/auth-store'
import { useSyncStore } from '@/store/sync-store'
import { syncAll } from '@/sync/sync-service'
import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'
import { PrimaryButton } from '@/theme/components/primary-button'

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
        <PrimaryButton
          label={isSyncing ? 'Synchronisiere...' : 'Jetzt synchronisieren'}
          onPress={handleSync}
          disabled={isSyncing}
          containerStyle={styles.syncButton}
        />
      </View>

      <Pressable style={styles.logoutButton} onPress={signOut}>
        <Text style={styles.logoutText}>Abmelden</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  heading: { ...typography.title, color: colors.textPrimary, marginBottom: spacing.lg },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  label: { color: colors.textMuted, fontSize: 13, marginBottom: 4 },
  value: { color: colors.textPrimary, fontSize: 15 },
  syncButton: { marginTop: spacing.sm },
  logoutButton: {
    backgroundColor: colors.dangerSurface,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  logoutText: { color: '#F08A8A', fontSize: 15, fontWeight: '700' },
})
