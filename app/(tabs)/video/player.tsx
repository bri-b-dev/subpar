import { useState } from 'react'
import { View, Text, Pressable, StyleSheet, Dimensions } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { VideoView, useVideoPlayer, useEventListener } from 'expo-video'
import {
  Canvas,
  Path,
  Line,
  Circle,
  Skia,
} from '@shopify/react-native-skia'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import {
  calculateAngle,
  PRESET_COLORS,
  STROKE_WIDTH,
} from '@/modules/video/annotation'
import type { Stroke, StrokeType, Point } from '@/modules/video/annotation'

const TOOL_LABELS: Record<StrokeType, string> = {
  freehand: '〰',
  line: '╱',
  angle: '∠',
  circle: '○',
}

const REQUIRED_POINTS: Record<StrokeType, number> = {
  freehand: 0,
  line: 2,
  angle: 3,
  circle: 2,
}

export default function PlayerScreen() {
  const { uri } = useLocalSearchParams<{ uri: string }>()
  const router = useRouter()
  const videoUri = decodeURIComponent(uri)

  const player = useVideoPlayer(videoUri, p => {
    p.loop = false
  })
  const [videoError, setVideoError] = useState<string | null>(null)

  useEventListener(player, 'statusChange', ({ status, error }) => {
    if (status === 'error') {
      setVideoError((error as any)?.message ?? 'Video konnte nicht geladen werden')
    }
  })

  const [strokes, setStrokes] = useState<Stroke[]>([])
  const [inProgress, setInProgress] = useState<Stroke | null>(null)
  const [activeTool, setActiveTool] = useState<StrokeType>('freehand')
  const [activeColor, setActiveColor] = useState(PRESET_COLORS[0])
  const [mode, setMode] = useState<'video' | 'draw'>('video')

  const switchMode = (next: 'video' | 'draw') => {
    setMode(next)
    setInProgress(null)
    if (next === 'video') player.play()
    else player.pause()
  }

  const panGesture = Gesture.Pan()
    .enabled(mode === 'draw' && activeTool === 'freehand')
    .onStart(e => {
      setInProgress({ type: 'freehand', points: [{ x: e.x, y: e.y }], color: activeColor })
    })
    .onUpdate(e => {
      setInProgress(prev =>
        prev ? { ...prev, points: [...prev.points, { x: e.x, y: e.y }] } : null
      )
    })
    .onEnd(() => {
      setInProgress(prev => {
        if (prev && prev.points.length > 1) {
          setStrokes(s => [...s, prev])
        }
        return null
      })
    })

  const tapGesture = Gesture.Tap()
    .enabled(mode === 'draw' && activeTool !== 'freehand')
    .onEnd(e => {
      const point: Point = { x: e.x, y: e.y }
      const required = REQUIRED_POINTS[activeTool]
      setInProgress(prev => {
        const points = [...(prev?.points ?? []), point]
        if (points.length >= required) {
          setStrokes(s => [...s, { type: activeTool, points, color: activeColor }])
          return null
        }
        return { type: activeTool, points, color: activeColor }
      })
    })

  const composed = Gesture.Exclusive(panGesture, tapGesture)

  const renderStroke = (stroke: Stroke, key: number | string) => {
    switch (stroke.type) {
      case 'freehand': {
        if (stroke.points.length < 2) return null
        const path = Skia.Path.Make()
        path.moveTo(stroke.points[0].x, stroke.points[0].y)
        stroke.points.slice(1).forEach(p => path.lineTo(p.x, p.y))
        return (
          <Path
            key={key}
            path={path}
            color={stroke.color}
            strokeWidth={STROKE_WIDTH}
            style="stroke"
            strokeJoin="round"
            strokeCap="round"
          />
        )
      }
      case 'line': {
        if (stroke.points.length < 2) return null
        return (
          <Line
            key={key}
            p1={stroke.points[0]}
            p2={stroke.points[1]}
            color={stroke.color}
            strokeWidth={STROKE_WIDTH}
          />
        )
      }
      case 'angle': {
        if (stroke.points.length < 2) return null
        return (
          <>
            <Line
              key={`${key}a`}
              p1={stroke.points[1]}
              p2={stroke.points[0]}
              color={stroke.color}
              strokeWidth={STROKE_WIDTH}
            />
            {stroke.points.length >= 3 && (
              <Line
                key={`${key}b`}
                p1={stroke.points[1]}
                p2={stroke.points[2]}
                color={stroke.color}
                strokeWidth={STROKE_WIDTH}
              />
            )}
          </>
        )
      }
      case 'circle': {
        if (stroke.points.length < 2) return null
        const [center, edge] = stroke.points
        const r = Math.sqrt((edge.x - center.x) ** 2 + (edge.y - center.y) ** 2)
        return (
          <Circle
            key={key}
            cx={center.x}
            cy={center.y}
            r={r}
            color={stroke.color}
            strokeWidth={STROKE_WIDTH}
            style="stroke"
          />
        )
      }
    }
  }

  const { width, height } = Dimensions.get('window')

  if (videoError) {
    return (
      <View style={styles.errorContainer}>
        <Text style={styles.errorText}>Video konnte nicht geladen werden</Text>
        <Text style={styles.errorDetail}>{videoError}</Text>
        <Pressable style={styles.errorButton} onPress={() => router.back()}>
          <Text style={styles.modeBtnText}>Zurück zur Liste</Text>
        </Pressable>
      </View>
    )
  }

  return (
    <View style={styles.container}>
      {/* Video layer */}
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="contain"
        nativeControls={mode === 'video'}
      />

      {/* Annotation layer */}
      <GestureDetector gesture={composed}>
        <Canvas style={{ width, height }}>
          {strokes.map((s, i) => renderStroke(s, i))}
          {inProgress && renderStroke(inProgress, 'wip')}
        </Canvas>
      </GestureDetector>

      {/* Angle degree labels */}
      {strokes
        .filter(s => s.type === 'angle' && s.points.length === 3)
        .map((s, i) => (
          <Text
            key={i}
            style={[
              styles.angleLabel,
              { left: s.points[1].x + 8, top: s.points[1].y - 20 },
            ]}
          >
            {Math.round(calculateAngle(s.points[0], s.points[1], s.points[2]))}°
          </Text>
        ))}

      {/* Toolbar */}
      <View style={styles.toolbar}>
        <View style={styles.row}>
          <Pressable
            style={[styles.modeBtn, mode === 'video' && styles.activeModeBtn]}
            onPress={() => switchMode('video')}
          >
            <Text style={styles.modeBtnText}>▶ Video</Text>
          </Pressable>
          <Pressable
            style={[styles.modeBtn, mode === 'draw' && styles.activeModeBtn]}
            onPress={() => switchMode('draw')}
          >
            <Text style={styles.modeBtnText}>✏ Zeichen</Text>
          </Pressable>
        </View>

        {mode === 'draw' && (
          <>
            <View style={styles.row}>
              {(['freehand', 'line', 'angle', 'circle'] as StrokeType[]).map(tool => (
                <Pressable
                  key={tool}
                  style={[styles.toolBtn, activeTool === tool && styles.activeToolBtn]}
                  onPress={() => {
                    setActiveTool(tool)
                    setInProgress(null)
                  }}
                >
                  <Text style={styles.toolBtnText}>{TOOL_LABELS[tool]}</Text>
                </Pressable>
              ))}
              <View style={styles.spacer} />
              <Pressable
                style={styles.toolBtn}
                onPress={() => setStrokes(s => s.slice(0, -1))}
              >
                <Text style={styles.toolBtnText}>↩</Text>
              </Pressable>
              <Pressable
                style={styles.toolBtn}
                onPress={() => {
                  setStrokes([])
                  setInProgress(null)
                }}
              >
                <Text style={styles.toolBtnText}>✕</Text>
              </Pressable>
            </View>

            <View style={styles.row}>
              {PRESET_COLORS.map(color => (
                <Pressable
                  key={color}
                  style={[
                    styles.colorBtn,
                    { backgroundColor: color },
                    activeColor === color && styles.activeColorBtn,
                  ]}
                  onPress={() => setActiveColor(color)}
                />
              ))}
            </View>
          </>
        )}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000' },
  errorContainer: {
    flex: 1, backgroundColor: '#07161D',
    alignItems: 'center', justifyContent: 'center', padding: 24,
  },
  errorText: { color: '#ECF7FA', fontSize: 18, fontWeight: '700', marginBottom: 8 },
  errorDetail: { color: '#9FB8C3', fontSize: 13, textAlign: 'center', marginBottom: 24 },
  errorButton: { backgroundColor: '#0FA3B1', borderRadius: 10, padding: 14 },
  angleLabel: {
    position: 'absolute',
    color: '#fff',
    fontSize: 14,
    fontWeight: '700',
    textShadowColor: '#000',
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 3,
  },
  toolbar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(7,22,29,0.92)',
    padding: 12,
    gap: 8,
  },
  row: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  modeBtn: {
    flex: 1, padding: 10, borderRadius: 8,
    backgroundColor: '#11262F', alignItems: 'center',
  },
  activeModeBtn: { backgroundColor: '#0FA3B1' },
  modeBtnText: { color: '#ECF7FA', fontWeight: '600', fontSize: 14 },
  toolBtn: {
    width: 40, height: 40, borderRadius: 8,
    backgroundColor: '#11262F', alignItems: 'center', justifyContent: 'center',
  },
  activeToolBtn: { backgroundColor: '#0FA3B1' },
  toolBtnText: { color: '#ECF7FA', fontSize: 18 },
  colorBtn: { width: 28, height: 28, borderRadius: 14 },
  activeColorBtn: { borderWidth: 3, borderColor: '#ECF7FA' },
  spacer: { flex: 1 },
})
