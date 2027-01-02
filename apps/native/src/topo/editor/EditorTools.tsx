import type { ComponentProps } from 'react'
import { StyleSheet, View } from 'react-native'
import { ActionButton } from '../../auth/ui/ActionButton'
import { Placeholder } from '../../loading/Placeholder'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { LinePanel } from './panel/LinePanel'

export type EditorToolsProps = Omit<PanelProps, 'route'> & {
  onRoutes: () => void
  /** The one of the selected line. */
  route: PanelProps['route'] | undefined
}

export type Tools = 'loading' | 'panel' | 'readOnly' | 'routes'

type PanelProps = ComponentProps<typeof LinePanel>

/** What stands beside or below the photo: the line's tools, or the way to the routes. */
export function EditorTools({ onRoutes, route, tools, ...panel }: EditorToolsProps & { tools: Tools }) {
  if (tools === 'panel' && route != null) return <LinePanel {...panel} route={route} />
  return (
    <View style={styles.alone}>
      {tools === 'loading' ? (
        <Placeholder atOnce style={styles.placeholder} />
      ) : tools === 'readOnly' ? (
        <ThemedText style={styles.words}>{m.topos_legacyReadOnly()}</ThemedText>
      ) : (
        <ActionButton label={m.topos_routes()} onPress={onRoutes} testID="topoRoutes" />
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  alone: { padding: 12 },
  placeholder: { borderRadius: 25, height: 50 },
  words: { fontSize: 15, lineHeight: 20, textAlign: 'center' },
})
