import { Button, Host, Menu, Section } from '@expo/ui/swift-ui'
import { accessibilityLabel, buttonStyle } from '@expo/ui/swift-ui/modifiers'
import en from '@grnyte/shared/messages/en'
import type { SFSymbol } from 'expo-symbols'
import { nativeIcon } from '../../icons/nativeIcon'
import type { ActionScreen, MenuEntry } from '../rules/entries'
import { menuGroups, menuItem } from '../rules/menu'
import { useTileLook } from './look'
import { tileShape } from './shape'
import { TileFace } from './TileFace'

type Props = { entries: MenuEntry[]; onSelect: (entry: MenuEntry) => void; screen: ActionScreen }

/** The row's last tile: a pull-down menu with what the person's role allows, or nothing. Android has its own file. */
export function MoreMenu({ entries, onSelect, screen }: Props) {
  const { host, look } = useTileLook({})
  if (entries.length === 0) return null
  return (
    <Host ignoreSafeArea="all" matchContents={{ vertical: true }} style={host}>
      <Menu
        label={<TileFace icon="more" ink={look.ink} label={en.common_more} modifiers={tileShape(look)} />}
        modifiers={[buttonStyle('plain'), accessibilityLabel(en.common_more)]}
      >
        {menuGroups(entries).map((group) => (
          <Section key={group[0]}>
            {group.map((entry) => {
              const { destructive, icon, label } = menuItem(entry, screen)
              return (
                <Button
                  key={entry}
                  label={label}
                  onPress={() => onSelect(entry)}
                  role={destructive && 'destructive'}
                  systemImage={nativeIcon(icon) as SFSymbol}
                />
              )
            })}
          </Section>
        ))}
      </Menu>
    </Host>
  )
}
