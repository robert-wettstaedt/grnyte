import type { ReactNode } from 'react'
import { View } from 'react-native'
import { useGroupColors } from './group'

/** The page a group stands on: on white, an iOS group could not be seen. */
export function GroupPage({ children }: { children: ReactNode }) {
  return <View style={{ backgroundColor: useGroupColors().page, flexGrow: 1, paddingVertical: 16 }}>{children}</View>
}
