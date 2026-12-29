import type { Meta, StoryObj } from '@storybook/react-native'
import { useState, type ComponentProps } from 'react'
import { View } from 'react-native'
import { GroupPage } from '../ui/group.fixture'
import { OnGlass } from '../ui/kind/rowGround'
import { ActionRow } from './ActionRow'
import type { MenuEntry } from './rules/entries'

const press = () => {}
const LOCATED = { onDirections: press, onShare: press, onShowOnMap: press }
const SAVE = { onToggle: press, saved: false }
const menu = { entries: ['edit-topos', 'edit', 'delete', 'report'] as MenuEntry[], onSelect: press }

type RowProps = Exclude<ComponentProps<typeof ActionRow>, { screen: 'parking' }>
type SavableProps = Omit<RowProps, 'menu'> & { menu?: RowProps['menu']; save: NonNullable<RowProps['save']> }

/** Save flips as on a screen, so the pressed state can be driven. */
function SavableRow({ save, ...props }: SavableProps) {
  const [saved, setSaved] = useState(save.saved)
  const count = save.count === undefined ? undefined : save.count - Number(save.saved) + Number(saved)
  return <ActionRow menu={menu} {...props} save={{ ...save, count, onToggle: () => setSaved(!saved), saved }} />
}

const meta: Meta = {
  decorators: [
    (Story) => (
      <GroupPage>
        <View style={{ margin: 16 }}>
          <Story />
        </View>
      </GroupPage>
    ),
  ],
}
export default meta

export const Block: StoryObj = { render: () => <SavableRow {...LOCATED} save={SAVE} screen="block" /> }
/** Nobody but the person saved it, so the count leaves with it. */
export const FirstSaved: StoryObj = {
  render: () => <SavableRow {...LOCATED} save={{ ...SAVE, count: 1, saved: true }} screen="route" />,
}
export const Saved: StoryObj = {
  render: () => <SavableRow {...LOCATED} save={{ ...SAVE, count: 12, saved: true }} screen="route" />,
}
export const ManySavers: StoryObj = {
  render: () => <SavableRow {...LOCATED} save={{ ...SAVE, count: 120 }} screen="route" />,
}
/** The favorites have not arrived yet. */
export const Loading: StoryObj = {
  render: () => <ActionRow {...LOCATED} menu={menu} save={null} screen="block" />,
}
export const NoLocation: StoryObj = {
  render: () => <SavableRow onShare={press} save={{ ...SAVE, count: 0 }} screen="route" />,
}
export const Area: StoryObj = { render: () => <SavableRow {...LOCATED} save={SAVE} screen="area" /> }
/** The role allows nothing else, so sharing needs no menu. */
export const OnlyShare: StoryObj = {
  render: () => <SavableRow {...LOCATED} menu={{ entries: [], onSelect: press }} save={SAVE} screen="block" />,
}
export const Parking: StoryObj = { render: () => <ActionRow {...LOCATED} screen="parking" /> }
/** As on a screen 320 wide. */
export const Narrow: StoryObj = {
  render: () => (
    <View style={{ width: 288 }}>
      <SavableRow {...LOCATED} save={{ ...SAVE, count: 12 }} screen="route" />
    </View>
  ),
}
/** The ground of the rows in a half-high sheet. */
export const Glass: StoryObj = {
  render: () => (
    <OnGlass value>
      <SavableRow {...LOCATED} save={{ ...SAVE, count: 3, saved: true }} screen="block" />
    </OnGlass>
  ),
}
