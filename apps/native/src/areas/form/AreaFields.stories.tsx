import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button } from 'react-native'
import { lineOf, picked, shown, typed, type Choice, type FieldConflicts, type Side } from '../../forms/conflict/choices'
import { CheckContext, createClaim } from '../../forms/fields/check/CheckContext'
import { FormBody } from '../../forms/FormBody'
import { AreaFields } from './AreaFields'

const FILLED = {
  description: 'Park at the barrier, not in front of it.\nClosed from February to June for the eagle owl.',
  name: 'North face',
}

const meta = {
  args: { onChange: () => undefined, onOpenDescription: () => undefined, values: FILLED },
  component: AreaFields,
  render: function Fields({ values: initial, ...args }) {
    const [values, setValues] = useState(initial)
    return (
      <FormBody busy={false}>
        <AreaFields
          {...args}
          onChange={(change) => setValues((current) => ({ ...current, ...change }))}
          values={values}
        />
      </FormBody>
    )
  },
} satisfies Meta<typeof AreaFields>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {}
export const WithoutDescription: Story = { args: { values: { description: '', name: 'North face' } } }
export const NameTaken: Story = {
  decorators: [
    (Story) => {
      const [check] = useState(() => ({
        asked: 0,
        claim: createClaim(),
        refusal: { code: 'areas_nameExists', field: 'name', params: { name: 'North face' } },
      }))
      return (
        <CheckContext value={check}>
          <Story />
        </CheckContext>
      )
    },
  ],
}

const THEIRS = { description: 'Park at the mill and walk up from there.', name: 'North wall' }

/** The form as it is after a refused save: each press on the button at the end brings the next conflict. */
const conflicting = (start: (keyof typeof THEIRS)[]): Story => ({
  render: function Conflicting({ onOpenDescription, values: initial }) {
    const [values, setValues] = useState(initial)
    const choiceOf = (field: keyof typeof THEIRS): Choice => ({
      again: false,
      at: new Date(Date.now() - 120_000).toISOString(),
      by: 2,
      field,
      mine: initial[field],
      picks: 0,
      theirs: THEIRS[field],
      was: '',
    })
    const [held, setHeld] = useState(() => start.map(choiceOf))
    const conflicts = Object.fromEntries(
      held.map((choice) => {
        const field = choice.field as keyof typeof THEIRS
        const pick = (side: Side) => {
          const next = picked(held, field, side)
          setHeld(next.held)
          setValues((current) => ({ ...current, [field]: next.value }))
        }
        return [field, shown(choice, values[field], { author: 'Anna', you: false }, pick)]
      }),
    ) as FieldConflicts<typeof THEIRS>
    const missing = (['name', 'description'] as const).find((field) => !held.some((choice) => choice.field === field))
    return (
      <FormBody
        busy={false}
        footer={missing && <Button onPress={() => setHeld([...held, choiceOf(missing)])} title="Conflict" />}
        subtitle={lineOf(held)}
      >
        <AreaFields
          conflicts={conflicts}
          onChange={(change) => {
            setHeld((current) => typed(current, change))
            setValues((current) => ({ ...current, ...change }))
          }}
          onOpenDescription={onOpenDescription}
          values={values}
        />
      </FormBody>
    )
  },
})
export const Conflicts = conflicting(['name', 'description'])
export const OneConflict = conflicting(['description'])
export const ConflictArrives = conflicting([])
