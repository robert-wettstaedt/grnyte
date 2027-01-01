import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { useStoryConflicts } from '../../forms/conflict/story.harness'
import { useLate } from '../../forms/edit/state/late.harness'
import { FONT_LADDER } from '../../forms/fields/grade/fixture'
import { FormBody } from '../../forms/FormBody'
import { RouteLine } from '../../route/RouteLine'
import { AscentFields } from './AscentFields'
import type { AscentEdit } from './device/editedAscent'

const ROUTE = <RouteLine grade="8A" gradeFk={17} name="Karma" rating={2} />
const FILLED: AscentEdit = {
  dateTime: '2026-04-12',
  gradeFk: 12,
  humidity: 45,
  notes: 'Left heel high, then go for the sloper.\nCold and dry, the last move finally stuck.',
  rating: 3,
  temperature: 12,
  type: 'redpoint',
}
/** The day after `today`, as from a time zone further ahead. */
const THEIRS: AscentEdit = {
  dateTime: '2026-05-02',
  gradeFk: 14,
  humidity: 70,
  notes: 'Toe hook on the arete.',
  rating: null,
  temperature: 4,
  type: 'repeat',
}

const meta = {
  args: {
    grades: FONT_LADDER,
    imperial: false,
    onChange: () => undefined,
    onOpenNotes: () => undefined,
    routeGrade: 17,
    scale: 'FB',
    today: '2026-05-01',
    values: { dateTime: '2026-05-01', gradeFk: null, humidity: null, notes: '', rating: null, temperature: null },
  },
  component: AscentFields,
  render: function Fields({ values: initial, ...args }) {
    const [values, setValues] = useState(initial)
    return (
      <FormBody about={ROUTE} busy={false}>
        <AscentFields
          {...args}
          onChange={(change) => setValues((current) => current && { ...current, ...change })}
          values={values}
        />
      </FormBody>
    )
  },
} satisfies Meta<typeof AscentFields>

export default meta
type Story = StoryObj<typeof meta>

export const Empty: Story = {}
export const Filled: Story = { args: { values: FILLED } }
export const Fahrenheit: Story = { args: { imperial: true, values: FILLED } }

const EMPTIED: AscentEdit = { ...THEIRS, gradeFk: null, humidity: null, temperature: null }

/** The form after a refused save. The choices work, and each version keeps what is changed. */
const conflicting = (fields: (keyof AscentEdit)[], theirs = THEIRS): Story => ({
  render: function Conflicting(args) {
    const { subtitle, ...form } = useStoryConflicts(FILLED, fields, theirs)
    return (
      <FormBody about={ROUTE} busy={false} subtitle={subtitle}>
        <AscentFields {...args} {...form} />
      </FormBody>
    )
  },
})
export const Conflicts = conflicting(['type', 'gradeFk', 'rating', 'dateTime', 'temperature', 'humidity', 'notes'])
export const GradeConflict = conflicting(['gradeFk'])
export const TemperatureConflict = conflicting(['temperature'])
export const EmptiedConflicts = conflicting(['gradeFk', 'rating', 'temperature', 'humidity'], EMPTIED)
/** Not read yet. */
export const Waiting: Story = { args: { values: undefined } }
/** Read after three seconds. */
export const Arriving: Story = {
  render: function Arriving(args) {
    const values = useLate(FILLED)
    return (
      <FormBody about={ROUTE} busy={false}>
        <AscentFields {...args} values={values} />
      </FormBody>
    )
  },
}
