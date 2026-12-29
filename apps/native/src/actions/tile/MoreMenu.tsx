import { Button, Host, Menu, Section } from '@expo/ui/swift-ui'
import { accessibilityLabel, buttonStyle } from '@expo/ui/swift-ui/modifiers'
import type { SFSymbol } from 'expo-symbols'
import { nativeIcon } from '../../icons/nativeIcon'
import { m } from '../../paraglide/messages'
import type { ActionScreen } from '../rules/entries'
import { menuGroups, menuItem, type MenuAction } from '../rules/menu'
import { useTileColors } from './look/colors'
import { tileShape } from './look/shape'
import { TileFace } from './TileFace'

type Props = { entries: MenuAction[]; onSelect: (entry: MenuAction) => void; screen: ActionScreen }

/** The row's last tile: a pull-down menu with sharing and what the person's role allows. Android has its own file. */
export function MoreMenu({ entries, onSelect, screen }: Props) {
  const { fill, ink } = useTileColors().plain
  return (
    <Host ignoreSafeArea="all" matchContents={{ vertical: true }}>
      <Menu
        label={<TileFace icon="more" ink={ink} label={m.common_more()} modifiers={tileShape(fill)} />}
        modifiers={[buttonStyle('plain'), accessibilityLabel(m.common_more())]}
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
