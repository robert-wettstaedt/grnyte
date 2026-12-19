import { Box, Button, Host, HorizontalFloatingToolbar, Icon, IconButton, Text as CText } from '@expo/ui/jetpack-compose';
import { fillMaxHeight, height, padding } from '@expo/ui/jetpack-compose/modifiers';
import { View } from 'react-native';

const up = require('../../assets/icons/chevron_up.xml');
const down = require('../../assets/icons/chevron_down.xml');
const add = require('../../assets/icons/add.xml');

/**
 * Probe: Material's floating toolbar from Expo UI at a compact 48 dp (the default is 64 dp), with the
 * screen's primary action as a filled button beside it.
 */
export function ExpoPill({ label, primary }: { label: string; primary?: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <Host matchContents>
        <HorizontalFloatingToolbar modifiers={[height(48)]}>
          <IconButton onClick={() => {}}>
            <Icon source={up} size={24} contentDescription="Previous" />
          </IconButton>
          <Box contentAlignment="center" modifiers={[fillMaxHeight(), padding(4, 0, 4, 0)]}>
            <CText style={{ fontSize: 14, fontWeight: "500" }}>{label}</CText>
          </Box>
          <IconButton onClick={() => {}}>
            <Icon source={down} size={24} contentDescription="Next" />
          </IconButton>
        </HorizontalFloatingToolbar>
      </Host>
      {primary && (
        <Host matchContents>
          <Button onClick={() => {}} modifiers={[height(48)]}>
            <Icon source={add} size={18} />
            <CText style={{ fontWeight: "500" }}>{primary}</CText>
          </Button>
        </Host>
      )}
    </View>
  );
}
