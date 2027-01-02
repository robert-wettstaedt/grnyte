import {
  Box,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuPopup,
  Host,
  Icon,
  IconButton,
  Text,
} from '@expo/ui/jetpack-compose'
import { padding, semantics, size } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { useState } from 'react'
import { nativeIcon } from '../../../icons/nativeIcon'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'
import type { LineAction } from './lineActions'

// As `MoreMenu` has it: room for the shadow.
const AROUND = [padding(0, 8, 0, 8)]

/** What else can be done with the line, in Material's menu. */
export function LineMenu({ actions }: { actions: LineAction[] }) {
  const [open, setOpen] = useState(false)
  const { error, text } = useTheme()
  return (
    <Host seedColor={BRAND_COLORS.light.tint} style={{ height: 48, width: 48 }}>
      <Box>
        <IconButton
          modifiers={[size(48, 48), semantics({ contentDescription: m.common_more() })]}
          onClick={() => setOpen(true)}
        >
          <Icon size={24} source={nativeIcon('more') as number} tint={text} />
        </IconButton>
        <DropdownMenuPopup
          expanded={open}
          modifiers={AROUND}
          onDismissRequest={() => setOpen(false)}
          properties={{ clippingEnabled: false }}
        >
          <DropdownMenuGroup shapes={{ count: 1, index: 0 }}>
            {actions.map(({ destructive, icon, label, onPress }) => (
              // No `shape`: with one, TalkBack says "not selected" before every entry.
              <DropdownMenuItem
                elementColors={destructive && { leadingIconColor: error, textColor: error }}
                key={label}
                onClick={() => {
                  setOpen(false)
                  onPress()
                }}
              >
                <DropdownMenuItem.Text>
                  <Text>{label}</Text>
                </DropdownMenuItem.Text>
                <DropdownMenuItem.LeadingIcon>
                  <Icon size={20} source={nativeIcon(icon) as number} />
                </DropdownMenuItem.LeadingIcon>
              </DropdownMenuItem>
            ))}
          </DropdownMenuGroup>
        </DropdownMenuPopup>
      </Box>
    </Host>
  )
}
