import type { ReactNode } from 'react'
import { FocusedScreen } from './FocusedScreen'

/** A navigator's `screenLayout`: gives each of its screens a pill. */
export const pillScreen = ({ children }: { children: ReactNode }) => <FocusedScreen>{children}</FocusedScreen>
