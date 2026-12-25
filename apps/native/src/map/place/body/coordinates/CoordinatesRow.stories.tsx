import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { CoordinatesRow } from './CoordinatesRow'

const meta = {
  args: { copied: false, onCopy: () => undefined, words: '50.50000°N, 8.25000°E' },
  component: CoordinatesRow,
} satisfies Meta<typeof CoordinatesRow>
export default meta

type Story = StoryObj<typeof meta>

export const Rest: Story = {}
export const Copied: Story = { args: { copied: true } }
export const SouthWest: Story = { args: { words: '33.90000°S, 118.42000°W' } }

/** Each tap is the other state, to see how the icon changes. */
function Sample() {
  const [copied, setCopied] = useState(false)
  return <CoordinatesRow copied={copied} onCopy={() => setCopied(!copied)} words="50.50000°N, 8.25000°E" />
}

export const Changing: Story = { render: () => <Sample /> }
