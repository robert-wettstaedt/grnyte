import type { Meta, StoryObj } from '@storybook/react-native'
import { useState } from 'react'
import { useStoryConflicts } from '../../forms/conflict/story.harness'
import { useLate } from '../../forms/edit/state/late.harness'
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
            onChange={(change) => setValues((current) => current && { ...current, ...change })}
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
  render: function Conflicting({ values: initial = FILLED, ...args }) {
    const { subtitle, ...form } = useStoryConflicts(initial, fields, THEIRS)
    return (
      <FormBody busy={false} subtitle={subtitle}>
        <RouteFields {...args} {...form} />
      </FormBody>
    )
  },
})
export const Conflicts = conflicting(['name', 'description', 'gradeFk', 'rating', 'firstAscentYear'])
export const YearConflict = conflicting(['firstAscentYear'])
/** Not read yet. */
export const Waiting: Story = { args: { values: undefined } }
/** Read after three seconds. */
export const Arriving: Story = {
  render: function Arriving(args) {
    const values = useLate(FILLED)
    return (
      <FormBody busy={false}>
        <RouteFields {...args} values={values} />
      </FormBody>
    )
  },
}
