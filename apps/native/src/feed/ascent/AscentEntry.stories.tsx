import type { EventListItem } from '@grnyte/shared/entities/feed/event/item'
import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { renderNote } from '../../ascents/stories.fixture'
import { nothing } from '../../auth/story.harness'
import { aFile, withMedia } from '../../media/stories.fixture'
import { useTheme } from '../../theme/useTheme'
import { cardOf, FEED_NOW, READER } from '../entry/stories.fixture'
import { Reacting } from '../reaction/Reacting.fixture'
import type { FeedEntity } from '../rows/entity'
import { AscentEntry } from './AscentEntry'

const LONG =
  'Finally. Left heel high, then no hesitation at the lip. The last move is easier than it looks once you trust the foot, and the crimp stays dry even after rain.'
const DAYS_AGO = Date.UTC(2026, 11, 20)
const PROJECT = { days: 41, kind: 'project', sessions: 5 } as const
const GRADES: Record<number, string> = { 10: '5C', 13: '6B', 15: '6C+', 16: '7A', 17: '7A+' }

const file = (id: string, more: Parameters<typeof aFile>[0] = {}) => ({
  ...aFile({ id, ofAscent: true, ...more }),
  bunnyStreamFk: more.guid,
})
const FILES = [file('a', { aspect: 9 / 16 }), file('b', { aspect: undefined, guid: 'v' }), file('c')]

const REACTIONS = [
  { emoji: '🔥', userFk: 1, userName: 'Mira' },
  { emoji: '🔥', userFk: 2, userName: 'Tom' },
  { emoji: '💪', userFk: READER, userName: 'Ada' },
]

let objectId = 0
const ascent = (entity: Partial<FeedEntity>, more: Partial<EventListItem<FeedEntity>> = {}) => ({
  entity: {
    ascentType: 'redpoint' as const,
    climbedAt: Date.UTC(2026, 11, 24),
    climberFk: 1,
    gradeFk: 16,
    name: 'Riss',
    rating: 3,
    routeId: 1,
    ...entity,
  },
  objectId: ++objectId,
  objectType: 'ascent' as const,
  verb: 'create' as const,
  ...more,
})
const full = (more: Partial<FeedEntity> = {}) =>
  ascent({ ascentGradeFk: 15, ascentRating: 3, humidity: 60, note: LONG, temperature: 4, ...more })
const kante = (more: Partial<FeedEntity> = {}) =>
  ascent({ ascentRating: 2, ascentType: 'flash', gradeFk: 13, name: 'Kante direkt', rating: 2, ...more })
const dach = (more: Partial<FeedEntity> = {}) =>
  ascent({ ascentType: 'attempt', gradeFk: 17, name: 'Dach', note: 'One hang.', ...more })
const platte = () => ascent({ ascentType: 'repeat', gradeFk: 10, name: 'Platte', rating: 1 })

const meta = {
  args: {
    gradeOf: (id) => GRADES[id],
    imperial: false,
    last: true,
    now: FEED_NOW,
    onMedia: nothing,
    onPerson: nothing,
    onReact: nothing,
    onRoute: nothing,
    renderNote,
    view: cardOf<FeedEntity>(full()),
  },
  component: AscentEntry,
  decorators: [
    withMedia,
    (Story) => {
      const { background } = useTheme()
      return (
        <ScrollView contentInsetAdjustmentBehavior="automatic" style={{ backgroundColor: background }}>
          <Story />
        </ScrollView>
      )
    },
  ],
} satisfies Meta<typeof AscentEntry>
export default meta
type Story = StoryObj<typeof meta>

export const One: Story = {}
/** Nothing to open: the climb is no button. */
export const Bare: Story = { args: { view: cardOf<FeedEntity>(platte()) } }
export const NoGradeAndStars: Story = {
  args: { view: cardOf<FeedEntity>(ascent({ gradeFk: undefined, rating: undefined })) },
}
export const Session: Story = { args: { view: cardOf<FeedEntity>(full(), kante(), dach(), platte()) } }
/** Logged days after the climb: the line below the sentence says when it was. */
export const LoggedLater: Story = {
  args: { view: cardOf<FeedEntity>(full({ accolade: PROJECT, climbedAt: DAYS_AGO }), kante({ climbedAt: DAYS_AGO })) },
}
export const OneLoggedLater: Story = { args: { view: cardOf<FeedEntity>(kante({ climbedAt: DAYS_AGO })) } }
/** Each opens for the button to react, the last two also for the rest of their note. */
export const Notes: Story = {
  args: {
    view: cardOf<FeedEntity>(dach(), dach({ note: LONG }), dach({ note: 'As in the [topo](https://example.com).' })),
  },
}
/** A line opens the climbs after the fourth. */
export const LongSession: Story = {
  args: { view: cardOf<FeedEntity>(full(), kante(), dach(), platte(), ascent({ name: 'Bauch' }), kante()) },
}
const TWELVE = cardOf<FeedEntity>(...[0, 1, 2].flatMap(() => [full(), kante(), dach(), platte()]))
/** Opening and closing moves the entries below. */
export const VeryLongSession: Story = {
  args: { last: false },
  render: (args) => (
    <>
      <AscentEntry {...args} view={TWELVE} />
      <AscentEntry {...args} view={cardOf<FeedEntity>(kante())} />
      <AscentEntry {...args} last view={TWELVE} />
    </>
  ),
}
/** The climb of the claim was logged fifth and stands first. */
export const LateProject: Story = {
  args: {
    view: cardOf<FeedEntity>(
      kante(),
      dach(),
      platte(),
      kante(),
      full({ accolade: PROJECT }),
      ascent({ name: 'Bauch' }),
    ),
  },
}
export const Photos: Story = { args: { view: cardOf<FeedEntity>(kante({ files: FILES })) } }
/** Two climbs have photos, and so has one that is left out. */
export const SessionPhotos: Story = {
  args: {
    view: cardOf<FeedEntity>(
      full({ files: FILES }),
      kante({ files: [file('d')] }),
      dach(),
      platte(),
      kante({ files: [file('e'), file('f')] }),
    ),
  },
}
export const ProjectAlone: Story = { args: { view: cardOf<FeedEntity>(full({ accolade: PROJECT, files: FILES })) } }
/** The claim's climb was logged third and stands first, its photos in its row. */
export const Project: Story = {
  args: { view: cardOf<FeedEntity>(kante(), dach(), full({ accolade: PROJECT, files: FILES }), platte()) },
}
export const Hardest: Story = { args: { view: cardOf<FeedEntity>(kante({ accolade: { kind: 'ceiling' } })) } }
export const CommunityFavorite: Story = {
  args: { view: cardOf<FeedEntity>(kante(), { ...full(), promoted: true }) },
}
export const LongName: Story = {
  args: {
    view: cardOf<FeedEntity>(
      full({ accolade: { ...PROJECT, days: 547, sessions: 23 }, name: 'Verschneidung am linken Pfeiler' }),
    ),
  },
}
export const Unnamed: Story = { args: { view: cardOf<FeedEntity>(ascent({ name: '' })) } }
export const Deleted: Story = {
  args: { view: cardOf<FeedEntity>({ objectId: 99, objectType: 'ascent', verb: 'create' }, kante()) },
}
/** The second climb has reactions, the others show the button once they are open. What is tapped stays. */
export const Reactions: Story = {
  args: { view: cardOf<FeedEntity>(full(), { ...kante(), reactions: REACTIONS }, platte()) },
  render: (args) => <Reacting view={args.view}>{(entry) => <AscentEntry {...args} {...entry} />}</Reacting>,
}
/** The fifth climb has reactions, and so has a photo of the first one that was logged on its own. */
export const ReactionsBehind: Story = {
  args: {
    view: cardOf<FeedEntity>(
      { ...kante({ files: [file('g')] }), objectId: 900 },
      dach(),
      platte(),
      ascent({ name: 'Bauch' }),
      { ...full(), reactions: REACTIONS },
      {
        entity: { files: [file('g')], name: 'Kante direkt' },
        objectId: 'g',
        objectType: 'file',
        parent: { id: 900, type: 'ascent' },
        reactions: REACTIONS.slice(0, 1),
        verb: 'add',
      },
    ),
  },
  render: (args) => <Reacting view={args.view}>{(entry) => <AscentEntry {...args} {...entry} />}</Reacting>,
}
export const ReactionsOnOne: Story = {
  args: { view: cardOf<FeedEntity>({ ...full(), reactions: REACTIONS }) },
  render: (args) => <Reacting view={args.view}>{(entry) => <AscentEntry {...args} {...entry} />}</Reacting>,
}
/** The reader's own: a tap or a hold shows who it was. */
export const ReactionsOnOwn: Story = {
  args: {
    view: cardOf<FeedEntity>({ ...full(), actorFk: READER, reactions: REACTIONS }, { ...platte(), actorFk: READER }),
  },
}
/** Opening a climb moves the entry below. */
export const Two: Story = {
  args: { last: false },
  render: (args) => (
    <>
      <AscentEntry {...args} view={cardOf<FeedEntity>(full({ accolade: PROJECT, files: FILES }), dach())} />
      <AscentEntry {...args} last view={cardOf<FeedEntity>(kante({ files: FILES }))} />
    </>
  ),
}
