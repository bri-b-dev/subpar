import { useState } from 'react'
import { View, Text, TextInput, Pressable, StyleSheet, Alert } from 'react-native'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'

export default function LoginScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isSignUp, setIsSignUp] = useState(false)
  const { signIn, signUp } = useAuthStore()
  const router = useRouter()

  async function handleSubmit() {
    if (!email || !password) return
    let error: string | null
    if (isSignUp) {
      error = await signUp(email, password, email.split('@')[0])
      if (!error) router.replace('/auth/onboarding')
    } else {
      error = await signIn(email, password)
    }
    if (error) Alert.alert('Fehler', error)
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>SubPar</Text>
      <Text style={styles.subtitle}>Dein Golf-Begleiter</Text>
      <TextInput
        style={styles.input}
        placeholder="E-Mail"
        value={email}
        onChangeText={setEmail}
        autoCapitalize="none"
        keyboardType="email-address"
      />
      <TextInput
        style={styles.input}
        placeholder="Passwort"
        value={password}
        onChangeText={setPassword}
        secureTextEntry
      />
      <Pressable style={styles.button} onPress={handleSubmit}>
        <Text style={styles.buttonText}>{isSignUp ? 'Registrieren' : 'Anmelden'}</Text>
      </Pressable>
      <Pressable onPress={() => setIsSignUp(!isSignUp)}>
        <Text style={styles.link}>
          {isSignUp ? 'Bereits ein Konto? Anmelden' : 'Neu hier? Registrieren'}
        </Text>
      </Pressable>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: '#1a2e1a' },
  title: { fontSize: 48, fontWeight: '900', color: '#fff', textAlign: 'center' },
  subtitle: { fontSize: 16, color: '#a0c080', textAlign: 'center', marginBottom: 40 },
  input: { backgroundColor: '#fff', borderRadius: 8, padding: 14, marginBottom: 12, fontSize: 16 },
  button: { backgroundColor: '#4a9040', borderRadius: 8, padding: 16, alignItems: 'center', marginTop: 8 },
  buttonText: { color: '#fff', fontSize: 16, fontWeight: '700' },
  link: { color: '#a0c080', textAlign: 'center', marginTop: 16 },
})
