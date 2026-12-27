import { Stack } from 'expo-router'
import { HeaderGrade, type HeaderGradeProps } from './HeaderGrade'
import { HeaderTitle } from './HeaderTitle'

type Props = { facts: HeaderGradeProps | undefined; name: string }

/** As `RouteHeader.tsx`. */
export const RouteHeader = ({ facts, name }: Props) => (
  <Stack.Screen
    options={{
      headerRight: facts && (() => <HeaderGrade {...facts} />),
      headerTitle: name === '' ? '' : () => <HeaderTitle name={name} />,
      title: name,
    }}
  />
)
