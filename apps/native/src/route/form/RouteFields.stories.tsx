import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { lineOf, picked, shown, typed, type Choice, type FieldConflicts, type Side } from '../../forms/conflict/choices'
import { FONT_LADDER } from '../../forms/fields/grade/fixture'
import { FormBody } from '../../forms/FormBody'
import type { RouteValues } from './device/values'
import { RatingGuideSheet } from './RatingGuideSheet'
import { RouteFields } from './RouteFields'

const FILLED: RouteValues = {
  description: 'Sit start on the left arete, then up the slab.\nThe big block on the right is out.',
  firstAscensionists: [
    { name: 'Lena Vogel', userFk: null },
    { name: 'robin', userFk: 7 },
  ],
  firstAscentYear: 2019,
  gradeFk: FONT_LADDER[5].id,
  name: 'Karma',
  rating: 2,
  tags: ['SD', 'high'],
}
const EMPTY: RouteValues = {
  description: '',
  firstAscensionists: [],
  firstAscentYear: null,
  gradeFk: null,
  name: '',
  rating: null,
  tags: [],
}
const THEIRS = {
  description: 'Stand start from the ledge.',
  firstAscentYear: 1994,
  gradeFk: FONT_LADDER[7].id,
  name: 'Karma sit',
  rating: 3,
}
type Field = keyof typeof THEIRS

const meta = {
  args: {
    grades: FONT_LADDER,
    hasTags: true,
    onChange: () => undefined,
    onGuide: () => undefined,
    onOpen: () => undefined,
    scale: 'FB',
    values: FILLED,
  },
  component: RouteFields,
  render: function Fields({ values: initial, ...args }) {
    const [values, setValues] = useState(initial)
    const [guide, setGuide] = useState(false)
    return (
      <>
        <FormBody busy={false}>
          <RouteFields
            {...args}
            onChange={(change) => setValues((current) => ({ ...current, ...change }))}
            onGuide={() => setGuide(true)}
            values={values}
          />
        </FormBody>
        <RatingGuideSheet onClose={() => setGuide(false)} open={guide} />
      </>
    )
  },
} satisfies Meta<typeof RouteFields>

export default meta
type Story = StoryObj<typeof meta>

export const Filled: Story = {}
export const Empty: Story = { args: { values: EMPTY } }
/** Neither the region nor the route has one. */
export const WithoutTags: Story = { args: { hasTags: false, values: EMPTY } }

/** The form after a refused save. The choices work, and each version keeps what is changed. */
const conflicting = (fields: Field[]): Story => ({
  render: function Conflicting({ values: initial, ...args }) {
    const [values, setValues] = useState(initial)
    const [held, setHeld] = useState(() =>
      fields.map((field): Choice => ({
        again: false,
        at: new Date(Date.now() - 120_000).toISOString(),
        by: 2,
        field,
        mine: initial[field],
        picks: 0,
        theirs: THEIRS[field],
        was: null,
      })),
    )
    const pick = (field: string, side: Side) => {
      const next = picked(held, field, side)
      setHeld(next.held)
      setValues((current) => ({ ...current, [field]: next.value }))
    }
    const conflicts = Object.fromEntries(
      held.map((choice) => {
        const field = choice.field as Field
        return [field, shown(choice, values[field], { author: 'Anna', you: false }, (side) => pick(field, side))]
      }),
    ) as FieldConflicts<RouteValues>
    return (
      <FormBody busy={false} subtitle={lineOf(held)}>
        <RouteFields
          {...args}
          conflicts={conflicts}
          onChange={(change) => {
            setHeld((current) => typed(current, change))
            setValues((current) => ({ ...current, ...change }))
          }}
          values={values}
        />
      </FormBody>
    )
  },
})
export const Conflicts = conflicting(['name', 'description', 'gradeFk', 'rating', 'firstAscentYear'])
export const YearConflict = conflicting(['firstAscentYear'])
