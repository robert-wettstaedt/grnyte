import { Text } from '@expo/ui/jetpack-compose'

interface Props {
  children: string
}

/** As `ValueText.tsx`. Expo UI's row draws a plain text as small as the line below it. */
export const ValueText = ({ children }: Props) => <Text style={{ typography: 'bodyLarge' }}>{children}</Text>
