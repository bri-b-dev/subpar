import { useEffect, useState } from 'react'
import { View, Text, Pressable, FlatList, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'
import { getSessionsByUser } from '@/modules/drills/repository'
import type { TrainingSession } from '@/types'
import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'

export default function TrainingScreen() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [sessions, setSessions] = useState<TrainingSession[]>([])

  useEffect(() => {
    if (user) getSessionsByUser(user.id).then(s => setSessions(s.slice(0, 10)))
  }, [user])

  return (
    <View style={styles.container}>
      <Text style={styles.heading}>Training</Text>
      <Text style={styles.subheading}>Drills, Range und Platz mit klarer Progress-Sicht.</Text>

      <Pressable style={styles.ctaButton} onPress={() => router.push('/training/library')}>
        <Text style={styles.ctaText}>+ Session starten</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Letzte Sessions</Text>
      {sessions.length === 0 ? (
        <Text style={styles.empty}>Noch keine Sessions. Leg los!</Text>
      ) : (
        <FlatList
          data={sessions}
          keyExtractor={s => s.id}
          renderItem={({ item }) => (
            <View style={styles.sessionCard}>
              <Text style={styles.sessionDate}>{item.date}</Text>
              <Text style={styles.sessionType}>
                {item.type === 'free' ? 'Freie Session' : item.drillTemplateId ?? 'Drill'}
              </Text>
              <Text style={styles.sessionFeeling}>{'★'.repeat(item.feeling)}</Text>
            </View>
          )}
        />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  heading: { ...typography.title, color: colors.textPrimary, marginBottom: spacing.sm },
  subheading: { ...typography.subtitle, color: colors.textMuted, marginBottom: spacing.lg },
  ctaButton: {
    backgroundColor: colors.accent,
    borderRadius: radii.md,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  ctaText: { color: colors.accentText, ...typography.button },
  sectionTitle: { fontSize: 16, color: colors.textMuted, fontWeight: '700', marginBottom: spacing.sm },
  empty: { color: colors.textMuted, textAlign: 'center', marginTop: spacing.xl },
  sessionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    marginBottom: spacing.xs,
  },
  sessionDate: { color: colors.textMuted, fontSize: 13 },
  sessionType: { color: colors.textPrimary, fontSize: 15, fontWeight: '600', marginTop: 2 },
  sessionFeeling: { color: colors.parHighlight, marginTop: 4 },
})
