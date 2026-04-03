import { useEffect } from 'react'
import { Stack, useRouter, useSegments } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'
import { initDb } from '@/db/schema'

export default function RootLayout() {
  const { user, isLoading, initialize } = useAuthStore()
  const router = useRouter()
  const segments = useSegments()

  useEffect(() => {
    initDb()
    initialize()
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

  return <Stack screenOptions={{ headerShown: false }} />
}
