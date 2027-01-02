import type { Meta, StoryObj } from '@storybook/react-native'
import { GroupPage } from '../../ui/group.fixture'
import { SeeAllRow } from './SeeAllRow'

const meta = {
  args: { label: 'See all 7 ascents', onPress: () => undefined, testID: 'all' },
  component: SeeAllRow,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof SeeAllRow>
export default meta

type Story = StoryObj<typeof meta>

export const Row: Story = {}
export const Alone: Story = { args: { alone: true, label: 'Show all 200' } }
/** The words wrap, the arrow stays at the end. */
export const Long: Story = { args: { label: 'Alle 1.284 Begehungen dieser Route anzeigen' } }
