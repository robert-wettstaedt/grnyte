import { Host } from '@expo/ui'
import type { Meta, StoryObj } from '@storybook/react-native'
import type { ComponentProps } from 'react'
import { useTileColors } from './look/colors'
import { TileFace } from './TileFace'

const meta = {
  args: { count: 12, icon: 'bookmark', label: 'Favorite', selected: false },
  render: function Face(args) {
    const { ink } = useTileColors().plain
    return (
      <Host matchContents style={{ margin: 16 }}>
        <TileFace {...args} ink={ink} />
      </Host>
    )
  },
} satisfies Meta<Omit<ComponentProps<typeof TileFace>, 'ink'>>
export default meta

type Story = StoryObj<typeof meta>

export const Off: Story = {}
export const On: Story = { args: { selected: true } }
