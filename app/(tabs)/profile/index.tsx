import { useState } from 'react'
import { View, Text, Pressable, ScrollView, StyleSheet } from 'react-native'
import { useAuthStore } from '@/store/auth-store'
import { useSyncStore } from '@/store/sync-store'
import { syncAll } from '@/sync/sync-service'
import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'
import { PrimaryButton } from '@/theme/components/primary-button'

function getInitials(email: string) {
  const name = email.split('@')[0]
  const parts = name.split(/[._-]/)
  if (parts.length >= 2) return (parts[0][0] + parts[1][0]).toUpperCase()
  return name.slice(0, 2).toUpperCase()
}

export default function ProfileScreen() {
  const { user, signOut } = useAuthStore()
  const { lastSyncAt, isSyncing } = useSyncStore()
  const [syncStatus, setSyncStatus] = useState<'idle' | 'success' | 'error'>('idle')
  const [syncError, setSyncError] = useState<string | null>(null)

  async function handleSync() {
    if (!user) return
    setSyncStatus('idle')
    setSyncError(null)
    try {
      await syncAll(user.id)
      setSyncStatus('success')
    } catch (e) {
      setSyncStatus('error')
      setSyncError(String(e))
    }
  }

  const email = user?.email ?? ''
  const initials = email ? getInitials(email) : '?'

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Profil</Text>

      {/* Avatar + Email */}
      <View style={styles.avatarSection}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>{initials}</Text>
        </View>
        <Text style={styles.email}>{email}</Text>
      </View>

      {/* Sync card */}
      <View style={styles.card}>
        <View style={styles.cardHeader}>
          <Text style={styles.label}>Synchronisation</Text>
          {syncStatus === 'success' && (
            <View style={styles.statusBadge}>
              <Text style={styles.statusBadgeText}>✓ Aktuell</Text>
            </View>
          )}
          {syncStatus === 'error' && (
            <View style={[styles.statusBadge, styles.statusBadgeError]}>
              <Text style={[styles.statusBadgeText, styles.statusBadgeErrorText]}>Fehler</Text>
            </View>
          )}
        </View>
        <Text style={styles.value}>
          {lastSyncAt
            ? `Zuletzt: ${new Date(lastSyncAt).toLocaleString('de-DE')}`
            : 'Noch nicht synchronisiert'}
        </Text>
        {syncError && <Text style={styles.errorText}>{syncError}</Text>}
        <PrimaryButton
          label={isSyncing ? 'Synchronisiere...' : 'Jetzt synchronisieren'}
          onPress={handleSync}
          disabled={isSyncing}
          containerStyle={styles.syncButton}
        />
      </View>

      <Pressable
        style={({ pressed }) => [styles.logoutButton, pressed && styles.logoutButtonPressed]}
        onPress={signOut}
      >
        <Text style={styles.logoutText}>Abmelden</Text>
      </Pressable>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  heading: { ...typography.title, color: colors.textPrimary, marginBottom: spacing.lg },
  avatarSection: { alignItems: 'center', marginBottom: spacing.xl },
  avatar: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.sm,
  },
  avatarText: { color: colors.accentText, fontSize: 24, fontWeight: '800' },
  email: { color: colors.textMuted, fontSize: 15 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  label: { color: colors.textMuted, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  value: { color: colors.textPrimary, fontSize: 14, marginBottom: spacing.sm },
  statusBadge: {
    backgroundColor: 'rgba(15,163,177,0.15)',
    borderRadius: radii.pill,
    paddingHorizontal: 8,
    paddingVertical: 3,
  },
  statusBadgeText: { color: colors.accent, fontSize: 12, fontWeight: '700' },
  statusBadgeError: { backgroundColor: 'rgba(240,138,138,0.15)' },
  statusBadgeErrorText: { color: '#F08A8A' },
  errorText: { color: '#FF8F8F', fontSize: 13, marginBottom: spacing.xs },
  syncButton: { marginTop: 0 },
  logoutButton: {
    backgroundColor: colors.dangerSurface,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  logoutButtonPressed: { opacity: 0.75 },
  logoutText: { color: '#F08A8A', fontSize: 15, fontWeight: '700' },
})
