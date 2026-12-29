import { StyleSheet } from 'react-native'
import { ScreenStack, ScreenStackItem } from 'react-native-screens'
import { PlacePage } from './body/PlacePage'
import type { Visit } from './history'

export interface PlaceStackProps {
  background: string | undefined
  onBack: (id?: number) => void
  visits: readonly Visit[]
}

/** The places opened, as the system's own stack, which iOS swipes back through. Android has its own file. */
export function PlaceStack({ background, onBack, visits }: PlaceStackProps) {
  return (
    <ScreenStack style={{ flex: 1 }}>
      {visits.map(({ id, key }, index) => (
        <ScreenStackItem
          activityState={2}
          aria-hidden={index < visits.length - 1}
          contentStyle={{ backgroundColor: background }}
          fullScreenSwipeEnabled
          gestureEnabled={index > 0}
          headerConfig={{ hidden: true }}
          key={id}
          onDismissed={() => onBack(id)}
          screenId={String(id)}
          style={StyleSheet.absoluteFill}
        >
          <PlacePage current={index === visits.length - 1} id={id} place={key} />
        </ScreenStackItem>
      ))}
    </ScreenStack>
  )
}
