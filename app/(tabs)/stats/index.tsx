import { useCallback, useState } from 'react'
import { View, Text, Pressable, ScrollView, StyleSheet, Platform } from 'react-native'
import { useRouter, useFocusEffect } from 'expo-router'
import { CartesianChart, Line } from 'victory-native'
import { useAuthStore } from '@/store/auth-store'
import { getRoundsByUser, getSnapshotHistory } from '@/modules/handicap/repository'
import type { HcpRound, HcpSnapshot } from '@/types'
import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'

export default function StatsScreen() {
  const { user } = useAuthStore()
  const router = useRouter()
  const [rounds, setRounds] = useState<HcpRound[]>([])
  const [snapshots, setSnapshots] = useState<HcpSnapshot[]>([])
  const [currentHI, setCurrentHI] = useState<number | null>(null)

  useFocusEffect(useCallback(() => {
    if (!user) return
    getRoundsByUser(user.id).then(setRounds).catch(console.error)
    getSnapshotHistory(user.id).then(snaps => {
      setSnapshots(snaps)
      if (snaps.length > 0) setCurrentHI(snaps[snaps.length - 1].handicapIndex)
    }).catch(console.error)
  }, [user]))

  const chartData = snapshots.map((s, i) => ({ x: i + 1, y: s.handicapIndex }))
  const canRenderNativeChart = Platform.OS !== 'web' && chartData.length > 1

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.heading}>Handicap</Text>

      <View style={styles.hiCard}>
        <Text style={styles.hiLabel}>Aktuelles Handicap</Text>
        <Text style={styles.hiValue}>{currentHI?.toFixed(1) ?? '—'}</Text>
        <Text style={styles.hiSub}>{rounds.length} Runden eingetragen</Text>
      </View>

      {canRenderNativeChart && (
        <View style={styles.chartContainer}>
          <Text style={styles.sectionTitle}>Handicap-Verlauf</Text>
          <View style={{ height: 200 }}>
            <CartesianChart
              data={chartData}
              xKey="x"
              yKeys={['y']}
            >
              {({ points }) => (
                <Line
                  points={points.y}
                  color={colors.accent}
                  strokeWidth={2}
                  curveType="linear"
                />
              )}
            </CartesianChart>
          </View>
        </View>
      )}

      {Platform.OS === 'web' && chartData.length > 1 && (
        <View style={styles.chartFallback}>
          <Text style={styles.chartFallbackTitle}>Handicap-Verlauf</Text>
          <Text style={styles.chartFallbackText}>
            Chart-Ansicht ist im Web-Build derzeit deaktiviert. Bitte mobil in der App öffnen.
          </Text>
        </View>
      )}

      <Pressable style={styles.addButton} onPress={() => router.push('/stats/add-round')}>
        <Text style={styles.addText}>+ Runde eintragen</Text>
      </Pressable>

      <Text style={styles.sectionTitle}>Letzte Runden</Text>
      {rounds.slice(0, 5).map(round => (
        <View key={round.id} style={styles.roundCard}>
          <Text style={styles.roundDate}>{round.date}</Text>
          <Text style={styles.roundCourse}>{round.courseName}</Text>
          <Text style={styles.roundDiff}>SD: {round.scoreDifferential.toFixed(1)}</Text>
        </View>
      ))}
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  heading: { ...typography.title, color: colors.textPrimary, marginBottom: spacing.lg },
  hiCard: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    alignItems: 'center',
  },
  hiLabel: { color: colors.textMuted, fontSize: 14 },
  hiValue: { fontSize: 56, fontWeight: '900', color: colors.textPrimary },
  hiSub: { color: colors.textMuted, fontSize: 13, marginTop: 4 },
  chartContainer: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xs,
    marginBottom: spacing.md,
  },
  chartFallback: {
    backgroundColor: colors.surface,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    marginBottom: spacing.md,
  },
  chartFallbackTitle: {
    color: colors.textMuted,
    fontSize: 15,
    fontWeight: '700',
    marginBottom: spacing.xs,
  },
  chartFallbackText: {
    color: colors.textPrimary,
    ...typography.body,
  },
  sectionTitle: { color: colors.textMuted, fontSize: 15, fontWeight: '700', marginBottom: spacing.sm, marginTop: spacing.xs },
  addButton: {
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  addText: { color: colors.accent, fontSize: 16, fontWeight: '700' },
  roundCard: {
    backgroundColor: colors.surface,
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    marginBottom: spacing.xs,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  roundDate: { color: colors.textMuted, fontSize: 12 },
  roundCourse: { color: colors.textPrimary, fontSize: 14, flex: 1, marginHorizontal: 8 },
  roundDiff: { color: colors.parHighlight, fontSize: 14, fontWeight: '600' },
})
