import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { SectionCount } from '../route/section/SectionCount'
import { SectionHeading } from '../route/section/SectionHeading'
import { GroupPage } from '../ui/group.fixture'
import { SelectToggle } from './SelectToggle'

const meta = {
  args: { label: 'Select', onPress: () => undefined, testID: 'select' },
  component: SelectToggle,
  decorators: [
    (Story) => (
      <GroupPage>
        <SectionHeading title="Blocks">
          <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
            <SectionCount>12 blocks</SectionCount>
            <Story />
          </View>
        </SectionHeading>
      </GroupPage>
    ),
  ],
} satisfies Meta<typeof SelectToggle>
export default meta

type Story = StoryObj<typeof meta>

export const Select: Story = {}
export const Done: Story = { args: { label: 'Done' } }
export const SelectAll: Story = { args: { label: 'Select all' } }
