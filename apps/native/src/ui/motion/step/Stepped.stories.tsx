import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button, Text, View } from 'react-native'
import { useTheme } from '../../../theme/useTheme'
import { Stepped } from './Stepped'
import type { Direction } from './travel'
import { useStep } from './useStep'

function BackAndForth() {
  const { surface, text } = useTheme()
  const [id, setId] = useState(3)
  const { motion, take } = useStep()
  const step = (direction: Direction) => {
    take(direction)
    setId(direction === 'next' ? id + 1 : id - 1)
  }
  return (
    <View style={{ gap: 16, padding: 24 }}>
      <Button onPress={() => step('previous')} title="Previous" />
      <Button onPress={() => step('next')} title="Next" />
      <Stepped id={id} motion={motion}>
        <Text style={{ backgroundColor: surface, color: text, height: 200, padding: 16 }}>Route {id}</Text>
      </Stepped>
    </View>
  )
}

const meta = { component: BackAndForth } satisfies Meta<typeof BackAndForth>
export default meta

export const Default: StoryObj<typeof meta> = {}
