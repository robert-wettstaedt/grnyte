import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { Button } from 'react-native'
import { checkName } from '../../areas/form/device/saveArea'
import { m } from '../../paraglide/messages'
import { lineOf, picked, shown, typed, type Choice, type FieldConflicts, type Side } from '../conflict/choices'
import { CheckContext, createClaim } from '../fields/check/CheckContext'
import { FormBody } from '../FormBody'
import { EditFields, type NameField } from './EditFields'
import { useLate } from './state/late.harness'

const FILLED = {
  description: 'Park at the barrier, not in front of it.\nClosed from February to June for the eagle owl.',
  name: 'North face',
}

// Getters: read while it draws, in the language of the moment.
const AREA: NameField = {
  check: checkName,
  get hint() {
    return m.areas_nameHint()
  },
  get label() {
    return m.areas_namePlaceholder()
  },
}
const BLOCK: NameField = {
  get hint() {
    return m.blocks_add_nameHint()
  },
  get label() {
    return m.blocks_add_nameLabel()
  },
  optional: true,
}

const meta = {
  args: { name: AREA, onChange: () => undefined, onOpenDescription: () => undefined, values: FILLED },
  component: EditFields,
  render: function Fields({ values: initial, ...args }) {
    const [values, setValues] = useState(initial)
    return (
      <FormBody busy={false}>
        <EditFields
          {...args}
          onChange={(change) => setValues((current) => current && { ...current, ...change })}
          values={values}
        />
      </FormBody>
    )
  },
} satisfies Meta<typeof EditFields>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {}
export const WithoutDescription: Story = { args: { values: { description: '', name: 'North face' } } }
export const OptionalName: Story = { args: { name: BLOCK } }
export const Empty: Story = { args: { name: BLOCK, values: { description: '', name: '' } } }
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
  render: function Conflicting({ name, onOpenDescription, values: initial = FILLED }) {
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
    const versions = Object.fromEntries(held.map(({ field, picks }) => [field, `0-${picks}`]))
    const missing = (['name', 'description'] as const).find((field) => !held.some((choice) => choice.field === field))
    return (
      <FormBody
        busy={false}
        footer={missing && <Button onPress={() => setHeld([...held, choiceOf(missing)])} title="Conflict" />}
        subtitle={lineOf(held)}
      >
        <EditFields
          conflicts={conflicts}
          name={name}
          onChange={(change) => {
            setHeld((current) => typed(current, change))
            setValues((current) => current && { ...current, ...change })
          }}
          onOpenDescription={onOpenDescription}
          values={values}
          versions={versions}
        />
      </FormBody>
    )
  },
})
export const Conflicts = conflicting(['name', 'description'])
export const OneConflict = conflicting(['description'])
export const ConflictArrives = conflicting([])
export const ConflictWithoutName: Story = {
  ...conflicting(['name']),
  args: { name: BLOCK, values: { ...FILLED, name: '' } },
}
/** Not read yet. */
export const Waiting: Story = { args: { values: undefined } }
/** Read after three seconds. */
export const Arriving: Story = {
  render: function Arriving(args) {
    const values = useLate(FILLED)
    return (
      <FormBody busy={false}>
        <EditFields {...args} values={values} />
      </FormBody>
    )
  },
}
