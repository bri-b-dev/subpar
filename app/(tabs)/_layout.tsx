import { Tabs } from 'expo-router'
import { Ionicons } from '@expo/vector-icons'
import { colors } from '@/theme/colors'

function TrainingTabIcon({ color, size }: Readonly<{ color: string; size: number }>) {
  return <Ionicons name="golf" size={size} color={color} />
}

function HandicapTabIcon({ color, size }: Readonly<{ color: string; size: number }>) {
  return <Ionicons name="bar-chart" size={size} color={color} />
}

function VideoTabIcon({ color, size }: Readonly<{ color: string; size: number }>) {
  return <Ionicons name="videocam-outline" size={size} color={color} />
}

function ProfileTabIcon({ color, size }: Readonly<{ color: string; size: number }>) {
  return <Ionicons name="person" size={size} color={color} />
}

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.textPrimary,
        tabBarLabelStyle: { fontWeight: '700', letterSpacing: 0.2 },
      }}
    >
      <Tabs.Screen
        name="training"
        options={{
          title: 'Training',
          tabBarIcon: TrainingTabIcon,
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Handicap',
          tabBarIcon: HandicapTabIcon,
        }}
      />
      <Tabs.Screen
        name="video"
        options={{
          title: 'Video',
          tabBarIcon: VideoTabIcon,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Profil',
          tabBarIcon: ProfileTabIcon,
        }}
      />
    </Tabs>
  )
}
