import { Stack } from 'expo-router'
import { HeaderGrade, type HeaderGradeProps } from './HeaderGrade'
import { HeaderTitle } from './HeaderTitle'

type Props = { facts: HeaderGradeProps | undefined; name: string }

/** The system's header with the route's name, and its grade and rating at the end. Android has its own file. */
export const RouteHeader = ({ facts, name }: Props) => (
  <>
    <Stack.Screen options={{ headerTitle: name === '' ? '' : () => <HeaderTitle name={name} />, title: name }} />
    {facts && (
      <Stack.Toolbar placement="right">
        {/* Not a button, so without the glass of one. */}
        <Stack.Toolbar.View hidesSharedBackground>
          <HeaderGrade {...facts} />
        </Stack.Toolbar.View>
      </Stack.Toolbar>
    )}
  </>
)
