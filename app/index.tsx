import { useEffect } from 'react'
import { useRouter } from 'expo-router'
import { useAuthStore } from '@/store/auth-store'

export default function Index() {
  const { user, isLoading, initialize } = useAuthStore()
  const router = useRouter()

  useEffect(() => {
    initialize()
  }, [])

  useEffect(() => {
    if (isLoading) return
    if (!user) {
      router.replace('/auth/login')
    } else {
      router.replace('/(tabs)/training')
    }
  }, [user, isLoading])

  return null
}
