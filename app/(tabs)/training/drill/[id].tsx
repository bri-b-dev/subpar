import { useState, useEffect } from 'react'
import { View, Text, TextInput, Pressable, ScrollView, StyleSheet, Alert } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import * as Crypto from 'expo-crypto'
import { getDrillById } from '@/modules/drills/library'
import { resolveHcpTarget, formatTarget } from '@/modules/drills/hcp-targets'
import { createSession } from '@/modules/drills/repository'
import { getLatestSnapshot } from '@/modules/handicap/repository'
import { useAuthStore } from '@/store/auth-store'

export default function DrillDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const { user } = useAuthStore()
  const router = useRouter()
  const drill = getDrillById(id)

  const [currentHI, setCurrentHI] = useState<number | null>(null)
  const [resultValue, setResultValue] = useState('')
  const [feeling, setFeeling] = useState<1 | 2 | 3 | 4 | 5>(3)
  const [notes, setNotes] = useState('')
  const [durationMin, setDurationMin] = useState(drill?.duration.hardStop ?? 30)

  useEffect(() => {
    if (user) {
      getLatestSnapshot(user.id).then(s => setCurrentHI(s?.handicapIndex ?? null))
    }
  }, [user])

  if (!drill) return <View style={styles.container}><Text style={styles.error}>Drill nicht gefunden</Text></View>

  const target = currentHI != null
    ? resolveHcpTarget(drill.hcpTargets, currentHI)
    : null

  async function handleLogSession() {
    if (!user) return
    try {
      await createSession({
        id: Crypto.randomUUID(),
        userId: user.id,
        date: new Date().toISOString().split('T')[0],
        durationMin,
        type: 'drill',
        drillTemplateId: drill!.id,
        resultValue: drill!.metric.type === 'qualitative' ? resultValue : (isNaN(parseFloat(resultValue)) ? undefined : parseFloat(resultValue)),
        hcpAtSession: currentHI ?? undefined,
        feeling,
        notes: notes || undefined,
      })
      Alert.alert('Gespeichert!', 'Session wurde eingetragen.', [
        { text: 'OK', onPress: () => router.back() },
      ])
    } catch (e) {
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
      <TextInput
        style={styles.input}
        value={resultValue}
        onChangeText={setResultValue}
        keyboardType={drill.metric.type === 'qualitative' ? 'default' : 'decimal-pad'}
        placeholder={`z.B. ${target != null ? formatTarget(target, '') : '—'}`}
        placeholderTextColor="#666"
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
      <TextInput
        style={[styles.input, styles.textArea]}
        value={notes}
        onChangeText={setNotes}
        multiline
        placeholder="Optional..."
        placeholderTextColor="#666"
      />

      <Pressable style={styles.saveButton} onPress={handleLogSession}>
        <Text style={styles.saveText}>Session speichern</Text>
      </Pressable>
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#1a2e1a', padding: 16 },
  error: { color: '#f00', fontSize: 16 },
  title: { fontSize: 26, fontWeight: '800', color: '#fff', marginBottom: 4 },
  category: { color: '#a0c080', fontSize: 14, marginBottom: 12 },
  summary: { color: '#ccc', fontSize: 15, marginBottom: 16 },
  targetBox: { backgroundColor: '#4a9040', borderRadius: 10, padding: 14, marginBottom: 16 },
  targetLabel: { color: '#c0e0a0', fontSize: 13 },
  targetValue: { color: '#fff', fontSize: 24, fontWeight: '800', marginTop: 4 },
  sectionTitle: { color: '#a0c080', fontSize: 15, fontWeight: '700', marginTop: 12, marginBottom: 6 },
  body: { color: '#ccc', fontSize: 14, lineHeight: 20 },
  divider: { height: 1, backgroundColor: '#2a3e2a', marginVertical: 20 },
  label: { color: '#a0c080', fontSize: 14, marginBottom: 6, marginTop: 12 },
  input: { backgroundColor: '#2a3e2a', borderRadius: 8, padding: 12, color: '#fff', fontSize: 16 },
  textArea: { height: 80, textAlignVertical: 'top' },
  stars: { flexDirection: 'row', gap: 8 },
  star: { fontSize: 32, color: '#444' },
  starActive: { color: '#f0c040' },
  saveButton: { backgroundColor: '#4a9040', borderRadius: 12, padding: 18, alignItems: 'center', marginTop: 24, marginBottom: 40 },
  saveText: { color: '#fff', fontSize: 17, fontWeight: '700' },
})
