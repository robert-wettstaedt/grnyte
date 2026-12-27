import {
  Box,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuPopup,
  Host,
  Icon,
  Spacer,
  Text,
} from '@expo/ui/jetpack-compose'
import { height, padding, verticalScroll } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { Fragment, useState } from 'react'
import { nativeIcon } from '../../icons/nativeIcon'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import type { ActionScreen, MenuEntry } from '../rules/entries'
import { menuGroups, menuItem } from '../rules/menu'
import { useTileLook } from './look'
import { TileButton } from './TileButton'

// Material's space between two groups.
const GAP = [height(2)]

// A scrolling column cuts off what is drawn past its top and bottom, the groups' shadow too.
const SCROLLING = [verticalScroll(), padding(0, 8, 0, 8)]

type Props = { entries: MenuEntry[]; onSelect: (entry: MenuEntry) => void; screen: ActionScreen }

/** The row's last tile: a dropdown menu with what the person's role allows, or nothing. */
export function MoreMenu({ entries, onSelect, screen }: Props) {
  const [open, setOpen] = useState(false)
  const { error } = useTheme()
  const show = () => setOpen(true)
  const { host, look } = useTileLook({})
  if (entries.length === 0) {
    // Or it opens by itself when the entries come back.
    if (open) setOpen(false)
    return null
  }
  const groups = menuGroups(entries)
  return (
    <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint} style={host}>
      <Box>
        <TileButton {...look} icon="more" label={m.common_more()} onPress={show} />
        <DropdownMenuPopup
          expanded={open}
          modifiers={SCROLLING}
          onDismissRequest={() => setOpen(false)}
          // As Expo UI's own menu: clipped, a popup near the bottom edge comes loose from its button.
          properties={{ clippingEnabled: false }}
        >
          {groups.map((group, index) => (
            <Fragment key={group[0]}>
              {index > 0 && <Spacer modifiers={GAP} />}
              <DropdownMenuGroup shapes={{ count: groups.length, index }}>
                {group.map((entry) => {
                  const { destructive, icon, label } = menuItem(entry, screen)
                  const color = destructive && error
                  return (
                    // No `shape`: with one, TalkBack says "not selected" before every entry.
                    <DropdownMenuItem
                      elementColors={color ? { leadingIconColor: color, textColor: color } : undefined}
                      key={entry}
                      onClick={() => {
                        setOpen(false)
                        onSelect(entry)
                      }}
                    >
                      <DropdownMenuItem.Text>
                        <Text>{label}</Text>
                      </DropdownMenuItem.Text>
                      <DropdownMenuItem.LeadingIcon>
                        <Icon size={20} source={nativeIcon(icon) as number} />
                      </DropdownMenuItem.LeadingIcon>
                    </DropdownMenuItem>
                  )
                })}
              </DropdownMenuGroup>
            </Fragment>
          ))}
        </DropdownMenuPopup>
      </Box>
    </Host>
  )
}
