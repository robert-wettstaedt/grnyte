import type { Meta, StoryObj } from '@storybook/react-native'
import { withMedia } from '../../media/stories.fixture'
import { ROW_TOPO } from '../../topo/drawing/stories.fixture'
import { GroupPage } from '../group.fixture'
import { CardRow } from './CardRow'

const meta = {
  args: {
    first: true,
    last: true,
    link: { key: 'block-1', kind: 'block', name: 'Moss Wall', onPress: () => undefined, topo: { view: ROW_TOPO.view } },
  },
  component: CardRow,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
    withMedia,
  ],
} satisfies Meta<typeof CardRow>
export default meta

type Story = StoryObj<typeof meta>

export const Alone: Story = {}
/** The heading above says what all of them are. */
export const Alike: Story = { args: { alike: true } }
export const Within: Story = { args: { link: { ...meta.args.link, within: 'Quarry' } } }
/** The list says something of its own below the name. */
export const Detail: Story = { args: { link: { ...meta.args.link, detail: '3 sessions' } } }
/** Its photo may still come. */
export const PhotoComing: Story = { args: { link: { ...meta.args.link, photoComing: true, topo: undefined } } }
export const Loading: Story = { args: { link: { ...meta.args.link, detail: null, name: undefined, topo: undefined } } }
