import type { Meta, StoryObj } from '@storybook/react-native'
import { GroupPage } from '../../ui/group.fixture'
import type { Crumb } from '../item'
import { PathLine } from './PathLine'

const REGION: Crumb = { id: null, kind: 'region', label: 'Nordwald' }
const DEEP: Crumb[] = [
  REGION,
  { id: 1, kind: 'area', label: 'Upper valley' },
  { id: 2, kind: 'area', label: 'Behind the old quarry' },
  { id: 3, kind: 'sector', label: 'Moss Wall' },
  { id: 3, kind: 'block', label: 'Slab 3' },
]

const meta = {
  args: { onJump: () => undefined, path: [REGION, DEEP[1]!] },
  component: PathLine,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof PathLine>
export default meta

type Story = StoryObj<typeof meta>

export const Short: Story = {}
/** Only the region: nothing leads up. */
export const First: Story = { args: { path: [REGION] } }
/** Longer than the window: its end shows, and the start is reached by scrolling. */
export const Deep: Story = { args: { path: DEEP } }
