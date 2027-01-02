import { Text } from '@expo/ui'

interface Props {
  children: string
}

/** A value's text in its row, in the body size. Never the bare string: SwiftUI's row stops the app on one from a component. */
export const ValueText = ({ children }: Props) => <Text>{children}</Text>
