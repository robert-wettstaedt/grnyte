import { StyleSheet } from 'react-native'
import { ScreenStack, ScreenStackItem } from 'react-native-screens'
import { PlacePage } from './body/PlacePage'
import type { Visit } from './history/history'

export interface PlaceStackProps {
  background: string | undefined
  onBack: (id?: number) => void
  visits: readonly Visit[]
}

/** The places opened, as the system's own stack, which iOS swipes back through. Android has its own file. */
export function PlaceStack({ background, onBack, visits }: PlaceStackProps) {
  return (
    <ScreenStack style={{ flex: 1 }}>
      {visits.map((visit, index) => (
        <ScreenStackItem
          activityState={2}
          aria-hidden={index < visits.length - 1}
          contentStyle={{ backgroundColor: background }}
          fullScreenSwipeEnabled
          gestureEnabled={index > 0}
          headerConfig={{ hidden: true }}
          key={visit.id}
          onDismissed={() => onBack(visit.id)}
          screenId={String(visit.id)}
          style={StyleSheet.absoluteFill}
        >
          <PlacePage current={index === visits.length - 1} visit={visit} />
        </ScreenStackItem>
      ))}
    </ScreenStack>
  )
}
