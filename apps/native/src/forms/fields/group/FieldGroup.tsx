import { Section } from '@expo/ui/swift-ui'
import type { ReactNode } from 'react'

/** Up to three related fields in a card of their own. */
export const FieldGroup = ({ children }: { children: ReactNode; moves?: boolean }) => <Section>{children}</Section>
