import { useEffect, useState } from 'react'
import { View, Text, StyleSheet } from 'react-native'
import { Stack, useRouter, useSegments } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'
import { initDb } from '@/db/schema'
import { AnotherTabError } from '@/db/client'

export default function RootLayout() {
  const { user, isLoading, initialize } = useAuthStore()
  const router = useRouter()
  const segments = useSegments()
  const [anotherTab, setAnotherTab] = useState(false)

  useEffect(() => {
    initDb()
      .then(() => initialize())
      .catch(err => {
        if (err instanceof AnotherTabError) {
          setAnotherTab(true)
        } else {
          console.error('DB init failed:', err)
        }
      })
  }, [])

  useEffect(() => {
    if (isLoading) return
    const inAuth = segments[0] === 'auth'
    if (!user && !inAuth) {
      router.replace('/auth/login')
    } else if (user && inAuth) {
      router.replace('/(tabs)/training')
    }
  }, [user, isLoading, segments])

  if (anotherTab) {
    return (
      <View style={styles.screen}>
        <Text style={styles.title}>Bereits geöffnet</Text>
        <Text style={styles.body}>
          SubPar ist bereits in einem anderen Browser-Tab geöffnet.{'\n'}
          Bitte diesen Tab schließen.
        </Text>
      </View>
    )
  }

  return <Stack screenOptions={{ headerShown: false }} />
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: '#07161D',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  title: {
    color: '#ECF7FA',
    fontSize: 22,
    fontWeight: '800',
    marginBottom: 12,
  },
  body: {
    color: '#9FB8C3',
    fontSize: 15,
    textAlign: 'center',
    lineHeight: 24,
  },
})
