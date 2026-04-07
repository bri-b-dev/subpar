import { useEffect, useState } from 'react'
import { View, Text, FlatList, ScrollView, Pressable, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'
import { getSessionsByUser } from '@/modules/drills/repository'
import type { TrainingSession } from '@/types'
import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'
import { PrimaryButton } from '@/theme/components/primary-button'

const SESSION_TYPE_LABEL: Record<string, string> = {
  free: 'Freie Session',
}

function StarRating({ feeling }: { feeling: number }) {
  return (
    <Text style={styles.stars}>
      {Array.from({ length: 5 }, (_, i) => (
        <Text key={i} style={i < feeling ? styles.starFilled : styles.starEmpty}>
          {i < feeling ? '★' : '☆'}
        </Text>
      ))}
    </Text>
  )
}

export default function TrainingScreen() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [sessions, setSessions] = useState<TrainingSession[]>([])

  useEffect(() => {
    if (user) getSessionsByUser(user.id).then(s => setSessions(s.slice(0, 10)))
  }, [user])

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Text style={styles.heading}>Training</Text>

      <PrimaryButton
        label="+ Session starten"
        onPress={() => router.push('/training/library')}
        containerStyle={styles.cta}
      />

      <Text style={styles.sectionTitle}>Letzte Sessions</Text>
      {sessions.length === 0 ? (
        <View style={styles.emptyState}>
          <Text style={styles.emptyIcon}>⛳</Text>
          <Text style={styles.emptyText}>Noch keine Sessions — leg los!</Text>
        </View>
      ) : (
        sessions.map(item => (
          <Pressable
            key={item.id}
            style={({ pressed }) => [styles.sessionCard, pressed && styles.sessionCardPressed]}
          >
            <View style={styles.sessionAccent} />
            <View style={styles.sessionBody}>
              <View style={styles.sessionRow}>
                <Text style={styles.sessionType}>
                  {item.type === 'free' ? 'Freie Session' : (SESSION_TYPE_LABEL[item.drillTemplateId ?? ''] ?? 'Drill')}
                </Text>
                <StarRating feeling={item.feeling} />
              </View>
              <Text style={styles.sessionDate}>{item.date}</Text>
            </View>
          </Pressable>
        ))
      )}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.md, paddingBottom: spacing.xl },
  heading: { ...typography.title, color: colors.textPrimary, marginBottom: spacing.lg },
  cta: { marginBottom: spacing.xl },
  sectionTitle: {
    fontSize: 12,
    color: colors.textMuted,
    fontWeight: '700',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  emptyState: { alignItems: 'center', paddingVertical: spacing.xl },
  emptyIcon: { fontSize: 32, marginBottom: spacing.sm },
  emptyText: { color: colors.textMuted, fontSize: 15 },
  sessionCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    marginBottom: spacing.xs,
    flexDirection: 'row',
    overflow: 'hidden',
  },
  sessionCardPressed: { opacity: 0.7 },
  sessionAccent: {
    width: 3,
    backgroundColor: colors.accent,
    borderRadius: 2,
  },
  sessionBody: { flex: 1, padding: spacing.sm },
  sessionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  sessionType: { color: colors.textPrimary, fontSize: 15, fontWeight: '600' },
  sessionDate: { color: colors.textMuted, fontSize: 12, marginTop: 3 },
  stars: { flexDirection: 'row' },
  starFilled: { color: colors.parHighlight, fontSize: 13 },
  starEmpty: { color: colors.border, fontSize: 13 },
})
