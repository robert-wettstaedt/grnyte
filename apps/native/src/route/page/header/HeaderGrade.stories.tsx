import { DASH } from '@grnyte/shared/entities/guidebook/grade/label'
import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { HeaderGrade } from './HeaderGrade'

const meta = {
  args: { grade: '6A', gradeFk: 7, rating: 2 },
  component: HeaderGrade,
  decorators: [
    (Story) => (
      <View style={{ alignItems: 'flex-end', padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof HeaderGrade>
export default meta

type Story = StoryObj<typeof meta>

export const Rated: Story = {}
export const LongGrade: Story = { args: { grade: '8C+/9A', gradeFk: 26, rating: 3 } }
export const Ungraded: Story = { args: { grade: DASH, gradeFk: undefined, rating: 0 } }
