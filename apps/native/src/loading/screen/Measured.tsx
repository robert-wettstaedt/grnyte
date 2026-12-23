import type { ReactNode } from 'react'
import { View } from 'react-native'

export function Measured({ children, onHeight }: { children: ReactNode; onHeight: (height: number) => void }) {
  return <View onLayout={(event) => onHeight(Math.round(event.nativeEvent.layout.height * 100) / 100)}>{children}</View>
}
