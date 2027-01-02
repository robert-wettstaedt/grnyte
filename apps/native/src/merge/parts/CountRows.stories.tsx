import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button } from 'react-native'
import { FormBody } from '../../forms/FormBody'
import { CountRows } from './CountRows'

const COUNTS = { ascents: 12, children: 4, photos: 3, topoLinesRemoved: 0, topos: 2 }

const meta = {
  args: { counts: COUNTS, kind: 'blocks', losesLines: false },
  component: CountRows,
  parameters: { layout: 'fullscreen' },
  render: (args) => (
    <FormBody about={<CountRows {...args} />} busy={false} subtitle="Kante will be merged into Linke Kante.">
      {null}
    </FormBody>
  ),
} satisfies Meta<typeof CountRows>
export default meta
type Story = StoryObj<typeof meta>

export const Counted: Story = {}
export const Counting: Story = { args: { counts: undefined } }
export const Route: Story = { args: { kind: 'routes' } }
export const LinesGo: Story = {
  args: { counts: { ...COUNTS, topoLinesRemoved: 2 }, kind: 'routes', losesLines: true },
}
/** Press the button: the counts fade in, and nothing moves. */
export const Arriving: Story = {
  args: { counts: { ...COUNTS, topoLinesRemoved: 1 }, kind: 'routes', losesLines: true },
  render: function CountsArrive(args) {
    const [there, setThere] = useState(false)
    return (
      <FormBody
        about={<CountRows {...args} counts={there ? args.counts : undefined} />}
        busy={false}
        pinned={<Button onPress={() => setThere(!there)} title="Count" />}
      >
        {null}
      </FormBody>
    )
  },
}
