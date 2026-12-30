import { Box, DropdownMenuGroup, DropdownMenuPopup, Host } from '@expo/ui/jetpack-compose'
import { fillMaxSize, padding, verticalScroll } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { StyleSheet, View } from 'react-native'
import type { BubbleProps } from './Bubble'

/** As `Bubble.tsx`, on Material's menu surface. */
export function Bubble({ children, onClose, open }: BubbleProps) {
  return (
    <View importantForAccessibility="no-hide-descendants" pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Host seedColor={BRAND_COLORS.light.tint} style={StyleSheet.absoluteFill}>
        <Box modifiers={[fillMaxSize()]}>
          <DropdownMenuPopup
            anchorPosition="above"
            expanded={open}
            // As in `MoreMenu.android.tsx`: without this room, the scrolling column cuts off the shadow.
            modifiers={[verticalScroll(), padding(0, 8, 0, 8)]}
            onDismissRequest={onClose}
            // As in `MoreMenu.android.tsx`: clipped, it comes loose near the bottom edge.
            properties={{ clippingEnabled: false }}
          >
            <DropdownMenuGroup shapes={{ count: 1, index: 0 }}>{children}</DropdownMenuGroup>
          </DropdownMenuPopup>
        </Box>
      </Host>
    </View>
  )
}
