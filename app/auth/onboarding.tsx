import { useState } from 'react'
import { View, Text, TextInput, Pressable, StyleSheet } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'
import { createSnapshot } from '@/modules/handicap/repository'
import * as Crypto from 'expo-crypto'

export default function OnboardingScreen() {
  const [name, setName] = useState('')
  const [handicap, setHandicap] = useState('')
  const { user } = useAuthStore()
  const router = useRouter()

  async function handleContinue() {
    if (!user) return
    const hi = parseFloat(handicap.replace(',', '.'))
    if (isNaN(hi) || hi < 0 || hi > 54) return

    await createSnapshot({
      id: Crypto.randomUUID(),
      userId: user.id,
      date: new Date().toISOString().split('T')[0],
      handicapIndex: hi,
    })

    router.replace('/(tabs)/training')
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Willkommen{name ? `, ${name}` : ''}!</Text>
      <Text style={styles.subtitle}>Dein aktuelles Handicap?</Text>
      <TextInput
        style={styles.input}
        placeholder="z.B. 18.4"
        value={handicap}
        onChangeText={setHandicap}
        keyboardType="decimal-pad"
      />
      <Pressable style={styles.button} onPress={handleContinue}>
        <Text style={styles.buttonText}>Loslegen</Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#1a2e1a' },
  title: { fontSize: 32, fontWeight: '800', color: '#fff', marginBottom: 8 },
  subtitle: { fontSize: 18, color: '#a0c080', marginBottom: 32 },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 14, marginBottom: 12, fontSize: 20, textAlign: 'center' },
  button: { backgroundColor: '#4a9040', borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
})
