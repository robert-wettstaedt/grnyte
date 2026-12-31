import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Text, View } from 'react-native'
import { LoadingScreen } from '../../../../loading/screen/LoadingScreen'
import { Measured } from '../../../../loading/screen/Measured'
import { ResultRow } from '../list/ResultRow'
import { ResultWaiting } from './ResultWaiting'

const meta = {
  component: ResultWaiting,
  decorators: [
    (Story) => (
      <LoadingScreen>
        <View style={{ paddingVertical: 16 }}>
          <Story />
        </View>
      </LoadingScreen>
    ),
  ],
} satisfies Meta<typeof ResultWaiting>
export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const One: Story = { args: { count: 1 } }
/** One waiting row and a real route row, each measured, for the device pass to compare. */
export const Compare: Story = {
  render: function CompareStory() {
    const [heights, setHeights] = useState<Record<string, number>>({})
    return (
      <View style={{ gap: 8 }}>
        <Measured onHeight={(height) => setHeights((all) => ({ ...all, route: height }))}>
          <ResultRow
            grade="7A"
            onPress={() => {}}
            result={{
              blockFk: 1,
              gradeFk: 16,
              id: 1,
              kind: 'route',
              name: 'Egg Dyno',
              rating: 2,
              score: 80,
              where: 'Paese',
            }}
          />
        </Measured>
        <Measured onHeight={(height) => setHeights((all) => ({ ...all, waiting: height }))}>
          <ResultWaiting count={1} />
        </Measured>
        {Object.entries(heights).map(([name, height]) => (
          <Text key={name}>{`${name}: ${height}`}</Text>
        ))}
      </View>
    )
  },
}
