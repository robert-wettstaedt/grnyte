import type { Meta, StoryObj } from '@storybook/react-native'
import { useEffect, useState } from 'react'
import { View } from 'react-native'
import { getLocale } from '../../../../paraglide/runtime'
import { loadEmoji, type Emoji } from '../search'
import { EmojiGrid } from './EmojiGrid'

const meta = {
  args: { emoji: [], onChoose: () => undefined, own: undefined, query: '' },
  component: EmojiGrid,
  render: function Loads(args) {
    const [emoji, setEmoji] = useState<Emoji[]>()
    useEffect(() => void loadEmoji(getLocale(), 14).then(setEmoji), [])
    return <View style={{ height: 420 }}>{emoji && <EmojiGrid {...args} emoji={emoji} />}</View>
  },
} satisfies Meta<typeof EmojiGrid>
export default meta
type Story = StoryObj<typeof meta>

export const Groups: Story = {}
export const Found: Story = { args: { query: 'bear' } }
export const NothingFound: Story = { args: { query: 'qqq' } }
