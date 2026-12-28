import { NativeTabs } from 'expo-router/native-tabs'
import { View } from 'react-native'
import { useContent } from '../accessory/held'
import { PrimaryAction } from './PrimaryAction'
import { Steps } from './Steps'

/** The sibling bar on the tab bar, which draws its glass. Beside the shrunken tab bar it leaves out the position. */
export function TabAccessory() {
  const content = useContent()
  const placement = NativeTabs.BottomAccessory.usePlacement()
  if (content == null) return null
  return (
    <View style={{ alignItems: 'center', flex: 1, flexDirection: 'row', paddingHorizontal: 6 }}>
      <Steps compact={placement === 'inline'} nav={content.nav} onStep={content.onStep} />
      {/* Plain: a photo behind the system's clear glass leaves the violet too little contrast. */}
      {content.action != null && <PrimaryAction {...content.action} plain />}
    </View>
  )
}
