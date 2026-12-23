import type { Meta, StoryObj } from '@storybook/react-native'
import { useState, type ComponentProps } from 'react'
import { View } from 'react-native'
import { ActionRow } from './ActionRow'
import { MoreMenu } from './tile/MoreMenu'

const press = () => {}
const LOCATED = { onDirections: press, onShare: press, onShowOnMap: press }
const SAVE = { count: 0, onToggle: press, saved: false }

type RowProps = Exclude<ComponentProps<typeof ActionRow>, { screen: 'parking' }>
type SavableProps = RowProps & { save: NonNullable<RowProps['save']> }

/** Save flips as on a screen, so the pressed state can be driven. */
function SavableRow({ save, ...props }: SavableProps) {
  const [saved, setSaved] = useState(save.saved)
  const count = save.count - Number(save.saved) + Number(saved)
  return <ActionRow {...props} save={{ ...save, count, onToggle: () => setSaved(!saved), saved }} />
}

const meta: Meta = {
  decorators: [
    (Story) => (
      <View style={{ margin: 16 }}>
        <Story />
      </View>
    ),
  ],
}
export default meta

export const Block: StoryObj = { render: () => <SavableRow {...LOCATED} save={SAVE} screen="block" /> }
export const Saved: StoryObj = {
  render: () => <SavableRow {...LOCATED} save={{ ...SAVE, count: 12, saved: true }} screen="block" />,
}
/** The favorites have not arrived yet. */
export const Loading: StoryObj = { render: () => <ActionRow {...LOCATED} save={null} screen="block" /> }
export const NoLocation: StoryObj = { render: () => <SavableRow onShare={press} save={SAVE} screen="block" /> }
export const Area: StoryObj = { render: () => <SavableRow {...LOCATED} save={SAVE} screen="area" /> }
/** Five tiles, the most a row holds. */
export const WithMenu: StoryObj = {
  render: () => (
    <SavableRow {...LOCATED} save={{ ...SAVE, count: 3 }} screen="block">
      <MoreMenu entries={['edit-topos', 'edit', 'delete', 'report']} onSelect={press} screen="block" />
    </SavableRow>
  ),
}
export const Parking: StoryObj = { render: () => <ActionRow {...LOCATED} screen="parking" /> }
