import { useIsFocused } from 'expo-router'
import type { ReactNode } from 'react'
import { PillHost } from '../PillHost'
import { AppOffers } from './AppOffers'

/** A screen of a navigator with its pill, which speaks only while the screen is in front. */
export function FocusedScreen({ children }: { children: ReactNode }) {
  const focused = useIsFocused()
  return (
    <PillHost focused={focused}>
      {children}
      <AppOffers focused={focused} />
    </PillHost>
  )
}
