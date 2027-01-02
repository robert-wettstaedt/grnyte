import type { Meta, StoryObj } from '@storybook/react-native'
import { useState, type ComponentProps } from 'react'
import { BothMap } from '../../blocks/form/location/section/both/BothMap'
import { LocationPicture } from '../../blocks/form/location/section/LocationPicture'
import { GradeChip } from '../../forms/fields/grade/GradeChip'
import { RatingStars } from '../../forms/fields/tapped/rating/RatingStars'
import { FormBody } from '../../forms/FormBody'
import { withMedia } from '../../media/stories.fixture'
import type { Choice } from '../data/save'
import { ValueSection } from './ValueSection'
import { ValueText } from './ValueText'

const CAPTIONS = { source: 'From Kante', survivor: 'On Linke Kante, which stays' }
const LONG =
  'Start low on the two crimps and go left along the edge. The top is often wet after rain, so bring a brush and a towel. Please keep off the moss on the right, and do not use the tree.'

const sides = (survivor: SideValue, source: SideValue): Props['sides'] => ({
  source: { caption: CAPTIONS.source, ...source },
  survivor: { caption: CAPTIONS.survivor, ...survivor },
})
type Props = ComponentProps<typeof ValueSection>
type SideValue = Pick<Props['sides'][Choice], 'said' | 'shown' | 'wordless'>

const text = (value: string) => ({ said: value, shown: <ValueText>{value}</ValueText> })

const meta = {
  args: {
    chosen: 'survivor',
    label: 'Name',
    onChoose: () => undefined,
    sides: sides(text('Linke Kante'), text('Kante')),
  },
  component: ValueSection,
  decorators: [withMedia],
  parameters: { layout: 'fullscreen' },
  render: function Render(args) {
    const [chosen, setChosen] = useState(args.chosen)
    return (
      <FormBody busy={false} subtitle="Both have a value here. Pick the one to keep.">
        <ValueSection {...args} chosen={chosen} onChoose={setChosen} />
      </FormBody>
    )
  },
} satisfies Meta<typeof ValueSection>
export default meta
type Story = StoryObj<typeof meta>

export const Name: Story = {}
export const Grade: Story = {
  args: {
    label: 'Grade',
    sides: sides(
      { said: '7A', shown: <GradeChip easier={false} gradeId={14} label="7A" /> },
      { said: '6B', shown: <GradeChip easier={false} gradeId={9} label="6B" /> },
    ),
  },
}
export const LongText: Story = { args: { label: 'Description', sides: sides(text(LONG), text(`${LONG}\n\n${LONG}`)) } }
export const Rating: Story = {
  args: {
    label: 'Rating',
    sides: sides(
      { said: '3 stars', shown: <RatingStars value={3} />, wordless: true },
      { said: '1 star', shown: <RatingStars value={1} />, wordless: true },
    ),
  },
}
/** The rows only name the sides, and the marker follows the choice. */
export const Location: Story = {
  render: function Render(args) {
    const [chosen, setChosen] = useState<Choice>('survivor')
    return (
      <FormBody busy={false}>
        <ValueSection
          {...args}
          chosen={chosen}
          label="Location"
          onChoose={setChosen}
          picture={
            <LocationPicture label="Both locations">
              <BothMap
                mine={{ estimated: false, lat: 47.9959, long: 7.8522 }}
                names={{ mine: 'Linke Kante', theirs: 'Kante' }}
                side={chosen === 'survivor' ? 'mine' : 'theirs'}
                theirs={{ estimated: false, lat: 47.99615, long: 7.85355 }}
              />
            </LocationPicture>
          }
          sides={sides({}, {})}
        />
      </FormBody>
    )
  },
}
