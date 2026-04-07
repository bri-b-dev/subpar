import { Stack } from 'expo-router'

export default function VideoLayout() {
  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: '#1a2e1a' },
        headerTintColor: '#fff',
        headerBackTitle: '',
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Videos' }} />
      <Stack.Screen name="player" options={{ title: 'Analyse' }} />
    </Stack>
  )
}
