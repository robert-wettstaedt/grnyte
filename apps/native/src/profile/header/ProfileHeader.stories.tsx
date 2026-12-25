import type { Meta, StoryObj } from '@storybook/react-native'
import { GroupPage } from '../../ui/group.fixture'
import { ProfileHeader } from './ProfileHeader'

const meta = {
  args: { contributions: '43', hardest: '7B+', name: 'Mara', sends: '128' },
  component: ProfileHeader,
  decorators: [
    (Story) => (
      <GroupPage>
        <Story />
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof ProfileHeader>
export default meta
type Story = StoryObj<typeof meta>

/** Turn the phone for the compact height: the avatar stands beside the rest. */
export const Loaded: Story = {}
export const Loading: Story = {
  args: { contributions: undefined, hardest: undefined, name: undefined, sends: undefined },
}
export const NothingLogged: Story = { args: { contributions: '0', hardest: '—', sends: '0' } }
export const Offline: Story = { args: { contributions: '—' } }
export const OfflineBeforeTheFirstSync: Story = { args: { contributions: '—', hardest: '—', sends: '—' } }
export const LongName: Story = {
  args: { contributions: '12.3K', name: 'maximiliane.von.hohenfels.klettert', sends: '1.2K' },
}
