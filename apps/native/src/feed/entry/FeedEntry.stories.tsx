import { stringifyDeletionScale } from '@grnyte/shared/entities/feed/event/metadata'
import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView, View } from 'react-native'
import { nothing } from '../../auth/story.harness'
import { useTheme } from '../../theme/useTheme'
import { FeedEntry } from './FeedEntry'
import { cardOf, FEED_NOW, READER } from './stories.fixture'

const kante = { climberFk: 1, name: 'Kante direkt' }
const session = [
  { entity: { climbedAt: Date.UTC(2026, 11, 20), climberFk: 1, name: 'Riss' }, objectId: 1 },
  { entity: { climbedAt: Date.UTC(2026, 11, 20), climberFk: 1, name: 'Dach' }, objectId: 2 },
  { entity: { climbedAt: Date.UTC(2026, 11, 20), climberFk: 1, name: 'Platte' }, objectId: 3 },
].map((each) => ({ ...each, objectType: 'ascent', verb: 'create' }) as const)
const edited = (climberName: string | undefined) =>
  cardOf({
    changes: [{ columnName: 'notes', newValue: 'b', objectId: undefined, objectType: undefined, oldValue: 'a' }],
    entity: { climberFk: 2, climberName, name: 'Riss' },
    objectType: 'ascent',
  })

const meta = {
  args: { last: true, now: FEED_NOW, onPerson: nothing, view: cardOf({ entity: kante, verb: 'create' }) },
  component: FeedEntry,
  decorators: [
    (Story) => {
      const { background } = useTheme()
      return (
        <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: background }}>
          <Story />
        </ScrollView>
      )
    },
  ],
} satisfies Meta<typeof FeedEntry>
export default meta
type Story = StoryObj<typeof meta>

export const Added: Story = {}
export const LeadsSomewhere: Story = { args: { onOpen: nothing } }
export const Session: Story = { args: { view: cardOf(...session) } }
export const Joined: Story = { args: { view: cardOf({ objectType: 'user', verb: 'accept' }) } }
export const Left: Story = { args: { view: cardOf({ objectType: 'user', verb: 'leave' }) } }
export const RoleChanged: Story = {
  args: {
    view: cardOf({
      changes: [{ columnName: 'role', newValue: 'b', objectId: undefined, objectType: undefined, oldValue: 'a' }],
      entity: { name: 'Lea' },
      objectType: 'user',
    }),
  },
}
export const MemberOnTheirWay: Story = {
  args: { view: cardOf({ entity: { name: '' }, objectType: 'user', verb: 'remove' }) },
}
export const Deleted: Story = {
  args: {
    view: cardOf({
      entity: { name: 'Nordblock' },
      metadata: stringifyDeletionScale({ routes: 9 }),
      objectType: 'block',
      verb: 'delete',
    }),
  },
}
export const Import: Story = { args: { view: cardOf({ batch: 'a', batchSize: 1240, verb: 'create' }) } }
export const Own: Story = {
  args: { view: cardOf({ actor: { id: READER, name: 'Robin' }, actorFk: READER, entity: kante, verb: 'create' }) },
}
export const OwnNameOnItsWay: Story = {
  args: { view: cardOf({ actor: { id: READER, name: '' }, actorFk: READER, entity: kante, verb: 'create' }) },
}
export const NameOnItsWay: Story = {
  args: { view: cardOf({ actor: { id: 1, name: '' }, entity: kante, verb: 'create' }) },
}
export const DeletedAccount: Story = {
  args: { view: cardOf({ actor: { id: null, name: 'Deleted user' }, actorFk: null, entity: kante, verb: 'create' }) },
}
export const FormerMember: Story = {
  args: { view: cardOf({ actor: { id: null, name: 'Someone' }, entity: kante, verb: 'create' }) },
}
export const SomebodyElsesAscent: Story = { args: { view: edited('Mara') } }
export const ClimberOnTheirWay: Story = { args: { view: edited(undefined) } }
export const ClimberIsFormerMember: Story = { args: { view: edited('Someone') } }
export const Unnamed: Story = { args: { view: cardOf({ entity: { name: '' }, verb: 'create' }) } }
export const LongNames: Story = {
  args: {
    view: cardOf({
      actor: { id: 1, name: 'maximiliane.von.der.schwaebischen.alb' },
      entity: { name: 'Die unendliche Geschichte vom linken Pfeiler, direkter Ausstieg' },
      verb: 'create',
    }),
  },
}
export const WithContent: Story = {
  args: { children: <View style={{ backgroundColor: '#8886', borderRadius: 16, height: 120 }} /> },
}
export const BelowEachOther: Story = {
  render: () => (
    <>
      <FeedEntry now={FEED_NOW} onPerson={nothing} view={cardOf(...session)}>
        <View style={{ backgroundColor: '#8886', borderRadius: 16, height: 120 }} />
      </FeedEntry>
      <FeedEntry now={FEED_NOW} onPerson={nothing} view={cardOf({ objectType: 'user', verb: 'accept' })} />
      <FeedEntry last now={FEED_NOW} onPerson={nothing} view={cardOf({ entity: kante, verb: 'create' })} />
    </>
  ),
}
