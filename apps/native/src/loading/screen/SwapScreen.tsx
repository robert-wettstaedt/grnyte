import { useState } from 'react'
import { Button, ScrollView, Text } from 'react-native'
import { useLoadingColors } from '../colors'
import { LoadingScreen } from './LoadingScreen'
import { SwapBody } from './SwapBody'
import { LOADED, LOADING } from './swapSections'

type Heights = Record<string, number>

/** Swaps a screen between loading and loaded, and prints each section's height in both states. */
export function SwapScreen() {
  const [state, setState] = useState<'loaded' | 'loading'>('loading')
  const [heights, setHeights] = useState<{ loaded: Heights; loading: Heights }>({ loaded: {}, loading: {} })
  const color = useLoadingColors().ink
  return (
    <LoadingScreen>
      <ScrollView contentContainerStyle={{ gap: 12, padding: 16 }}>
        <Button
          onPress={() => setState(state === 'loaded' ? 'loading' : 'loaded')}
          title={state === 'loaded' ? 'Show loading' : 'Show loaded'}
        />
        {/* A new key per state: a box that keeps its size reports no second layout. */}
        <SwapBody
          key={state}
          onHeights={(name, height) => setHeights((all) => ({ ...all, [state]: { ...all[state], [name]: height } }))}
          sections={state === 'loaded' ? LOADED : LOADING}
        />
        {Object.keys(heights.loading).map((name) => (
          <Text key={name} style={{ color }}>
            {name}: loading {heights.loading[name]}, loaded {heights.loaded[name]},{' '}
            {heights.loading[name] === heights.loaded[name] ? 'same' : 'DIFFERENT'}
          </Text>
        ))}
      </ScrollView>
    </LoadingScreen>
  )
}
