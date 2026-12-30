import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { nothing } from '../../auth/story.harness'
import { m } from '../../paraglide/messages'
import { FieldGroup } from '../fields/group/FieldGroup'
import { TextField } from '../fields/text/TextField'
import { FormBody } from '../FormBody'
import type { Side } from './choices'
import { ConflictField } from './ConflictField'

const HOUR_AGO = Date.now() - 60 * 60_000

const meta = {
  args: {
    at: Date.now() - 2 * 60_000,
    author: 'Anna',
    label: 'Area name',
    name: 'name',
    onPick: nothing,
    ready: true,
    side: 'mine',
    you: false,
  },
  component: ConflictField,
  // The switches work and each version keeps what is typed, as in a form.
  render: function Render(args) {
    const [name, setName] = useState(args.side)
    const [names, setNames] = useState({ mine: 'North face', theirs: 'Northern face' })
    const [description, setDescription] = useState<Side>('mine')
    const [descriptions, setDescriptions] = useState({ mine: '', theirs: 'Park behind the mill.' })
    return (
      <FormBody busy={false} subtitle={m.queued_conflictCountEditing({ count: 2 })} title="Sample form">
        <FieldGroup key="name">
          <TextField
            conflicting
            label="Area name"
            name="name"
            onChangeText={(text) => setNames({ ...names, [name]: text })}
            value={names[name]}
            version={name}
          />
          <ConflictField {...args} onPick={setName} side={name} />
        </FieldGroup>
        <FieldGroup key="description">
          <TextField
            conflicting
            label="Description"
            name="description"
            onChangeText={(text) => setDescriptions({ ...descriptions, [description]: text })}
            value={descriptions[description]}
            version={description}
          />
          <ConflictField
            at={HOUR_AGO}
            author="Ben"
            label="Description"
            name="description"
            onPick={setDescription}
            ready
            side={description}
            you={false}
          />
        </FieldGroup>
      </FormBody>
    )
  },
} satisfies Meta<typeof ConflictField>

export default meta
type Story = StoryObj<typeof meta>

export const Mine: Story = {}
export const Theirs: Story = { args: { side: 'theirs' } }
/** Their version is still on its way. */
export const NotReady: Story = { args: { ready: false } }
/** Changed from the person's other device. */
export const You: Story = { args: { author: 'Mara', you: true } }
/** Their account is gone. */
export const Unnamed: Story = { args: { author: null } }
export const NameLoading: Story = { args: { author: undefined } }
export const WithoutTime: Story = { args: { at: null } }
export const LongName: Story = { args: { author: 'annemarie-hinterwaldner-oberhuber' } }
