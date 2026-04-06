import { useState, useEffect } from 'react'
import { View, Text, Pressable, ScrollView, StyleSheet, Alert } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import * as Crypto from 'expo-crypto'
import { getDrillById } from '@/modules/drills/library'
import { resolveHcpTarget, formatTarget } from '@/modules/drills/hcp-targets'
import { createSession } from '@/modules/drills/repository'
import { getLatestSnapshot } from '@/modules/handicap/repository'
import { useAuthStore } from '@/store/auth-store'
import { colors } from '@/theme/colors'
import { radii, spacing } from '@/theme/spacing'
import { typography } from '@/theme/typography'
import { AppTextInput } from '@/theme/components/text-input'
import { PrimaryButton } from '@/theme/components/primary-button'

export default function DrillDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useAuthStore()
  const router = useRouter()
  const drillData = getDrillById(id)

  const [currentHI, setCurrentHI] = useState<number | null>(null)
  const [resultValue, setResultValue] = useState('')
  const [feeling, setFeeling] = useState<1 | 2 | 3 | 4 | 5>(3)
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (user) {
      getLatestSnapshot(user.id).then(s => setCurrentHI(s?.handicapIndex ?? null))
    }
  }, [user])

  if (!drillData) return <View style={styles.container}><Text style={styles.error}>Drill nicht gefunden</Text></View>

  const drill = drillData
  const durationMin = drill.duration.hardStop

  const target = currentHI === null ? null : resolveHcpTarget(drill.hcpTargets, currentHI)

  async function handleLogSession() {
    if (!user) return
    const numericValue = Number.parseFloat(resultValue)
    const parsedValue = drill.metric.type === 'qualitative' || Number.isNaN(numericValue)
      ? resultValue || undefined
      : numericValue

    try {
      await createSession({
        id: Crypto.randomUUID(),
        userId: user.id,
        date: new Date().toISOString().split('T')[0],
        durationMin,
        type: 'drill',
        drillTemplateId: drill.id,
        resultValue: parsedValue,
        hcpAtSession: currentHI ?? undefined,
        feeling,
        notes: notes || undefined,
      })
      Alert.alert('Gespeichert!', 'Session wurde eingetragen.', [
        { text: 'OK', onPress: () => router.back() },
      ])
    } catch {
      Alert.alert('Fehler', 'Session konnte nicht gespeichert werden.')
    }
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>{drill.title}</Text>
      <Text style={styles.category}>{drill.category} · {drill.duration.hardStop} min</Text>
      <Text style={styles.summary}>{drill.summary}</Text>

      {target != null && (
        <View style={styles.targetBox}>
          <Text style={styles.targetLabel}>Dein Ziel (HCP {currentHI?.toFixed(1)})</Text>
          <Text style={styles.targetValue}>{formatTarget(target, drill.metric.unit)}</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Aufbau</Text>
      <Text style={styles.body}>{drill.instructions.training}</Text>

      <Text style={styles.sectionTitle}>Test</Text>
      <Text style={styles.body}>{drill.instructions.test}</Text>

      <View style={styles.divider} />
      <Text style={styles.sectionTitle}>Session loggen</Text>

      <Text style={styles.label}>Ergebnis ({drill.metric.unit})</Text>
      <AppTextInput
        style={styles.input}
        value={resultValue}
        onChangeText={setResultValue}
        keyboardType={drill.metric.type === 'qualitative' ? 'default' : 'decimal-pad'}
        placeholder={`z.B. ${target === null ? '—' : formatTarget(target, '')}`}
      />

      <Text style={styles.label}>Gefühl</Text>
      <View style={styles.stars}>
        {([1, 2, 3, 4, 5] as const).map(n => (
          <Pressable key={n} onPress={() => setFeeling(n)}>
            <Text style={[styles.star, n <= feeling && styles.starActive]}>★</Text>
          </Pressable>
        ))}
      </View>

      <Text style={styles.label}>Notizen</Text>
      <AppTextInput
        style={[styles.input, styles.textArea]}
        value={notes}
        onChangeText={setNotes}
        multiline
        placeholder="Optional..."
      />

      <PrimaryButton label="Session speichern" onPress={handleLogSession} containerStyle={styles.saveButton} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background, padding: spacing.md },
  error: { color: '#F08A8A', fontSize: 16 },
  title: { ...typography.title, color: colors.textPrimary, marginBottom: 4 },
  category: { color: colors.textMuted, fontSize: 14, marginBottom: spacing.sm },
  summary: { color: colors.textMuted, fontSize: 15, marginBottom: spacing.md, lineHeight: 22 },
  targetBox: {
    backgroundColor: colors.surfaceElevated,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    marginBottom: spacing.md,
  },
  targetLabel: { color: colors.textMuted, fontSize: 13 },
  targetValue: { color: colors.parHighlight, fontSize: 24, fontWeight: '800', marginTop: 4 },
  sectionTitle: { color: colors.textPrimary, fontSize: 16, fontWeight: '700', marginTop: spacing.sm, marginBottom: spacing.xs },
  body: { color: colors.textMuted, fontSize: 14, lineHeight: 20 },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.lg },
  label: { color: colors.textMuted, fontSize: 14, marginBottom: 6, marginTop: spacing.sm, fontWeight: '600' },
  input: { fontSize: 16 },
  textArea: { height: 80, textAlignVertical: 'top' },
  stars: { flexDirection: 'row', gap: spacing.xs },
  star: { fontSize: 32, color: colors.border },
  starActive: { color: colors.parHighlight },
  saveButton: { marginTop: spacing.lg, marginBottom: spacing.xl },
})
