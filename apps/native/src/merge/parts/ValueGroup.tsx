import { FieldGroup } from '@expo/ui'
import type { ReactNode } from 'react'

export interface ValueGroupProps {
  /** `ListItem`s themselves, no component around them: Android gives only those their shape. */
  children: ReactNode
  /** Above the rows. */
  picture?: ReactNode
  title: string
}

/** The rows of one field, under its name. */
export const ValueGroup = ({ children, picture, title }: ValueGroupProps) => (
  <FieldGroup.Section title={title}>
    {picture}
    {children}
  </FieldGroup.Section>
)
