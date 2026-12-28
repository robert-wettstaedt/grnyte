import { Stack } from 'expo-router'
import { View } from 'react-native'
import { useWindowSize } from '../../../shell/useWindowSize'
import { HeaderGrade, type HeaderGradeProps } from './HeaderGrade'
import { HeaderTitle } from './HeaderTitle'

/** The widest grade, with the gap before it. */
const GRADE = 84

type Props = { facts: HeaderGradeProps | undefined; name: string }

/** The system's header with the route's name, and its grade and rating at the end. Android has its own file. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; checked on an iPad and by its parts' stories
export function RouteHeader({ facts, name }: Props) {
  const { height, width } = useWindowSize()
  // From about 650 points an iPad's tabs are in this row and the title goes below them, but not the header's end.
  const together = width !== 'compact' && height !== 'compact'
  const title = () => (
    <View style={{ alignItems: 'center', flexDirection: 'row', gap: 12 }}>
      <HeaderTitle name={name} room={together ? GRADE : 0} />
      {together && facts && <HeaderGrade {...facts} />}
    </View>
  )
  return (
    <>
      <Stack.Screen options={{ headerTitle: name === '' ? '' : title, title: name }} />
      {facts && !together && (
        <Stack.Toolbar placement="right">
          {/* Not a button, so without the glass of one. */}
          <Stack.Toolbar.View hidesSharedBackground>
            <HeaderGrade {...facts} />
          </Stack.Toolbar.View>
        </Stack.Toolbar>
      )}
    </>
  )
}
