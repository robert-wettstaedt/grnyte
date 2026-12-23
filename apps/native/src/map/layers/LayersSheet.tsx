import en from '@grnyte/shared/messages/en'
import { Platform, Pressable, Switch, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import type { LayerEntry } from './entries'
import { SheetPage } from './SheetPage'

const ICON = { markers: 'map-pin', osm: 'map', region: 'layers' } as const
const android = Platform.OS === 'android'

interface Props {
  entries: LayerEntry[]
  hidden: ReadonlySet<string>
  onClose: () => void
  onToggle: (key: string) => void
}

/** Every layer of the map with its switch, those that draw where the map is apart from the others. */
export function LayersSheet({ entries, hidden, onClose, onToggle }: Props) {
  const theme = useTheme()
  const sections = [
    { entries: entries.filter(({ inView }) => inView), title: en.map_layersInView },
    { entries: entries.filter(({ inView }) => !inView), title: en.map_layersOutOfView },
  ].filter((section) => section.entries.length > 0)

  return (
    <SheetPage onClose={onClose} title={en.map_layers}>
      {sections.map((section) => (
        <View key={section.title}>
          {sections.length > 1 && (
            <ThemedText
              accessibilityRole="header"
              maxFontSizeMultiplier={2}
              style={{ color: theme.muted, fontSize: 13, fontWeight: '600', paddingTop: 8 }}
            >
              {section.title}
            </ThemedText>
          )}
          {section.entries.map((entry) => {
            const shown = !hidden.has(entry.key)
            return (
              // The whole row switches; the switch itself only shows the state.
              <Pressable
                accessibilityLabel={entry.label}
                accessibilityRole="switch"
                accessibilityState={{ checked: shown }}
                key={entry.key}
                onPress={() => onToggle(entry.key)}
                style={{ alignItems: 'center', flexDirection: 'row', gap: 12, minHeight: 56, paddingVertical: 8 }}
                testID={`layer-${entry.kind}`}
              >
                <Icon color={theme.text} name={ICON[entry.kind]} />
                {/* Capped, or a name breaks inside a word. */}
                <ThemedText maxFontSizeMultiplier={2} style={{ flex: 1, fontSize: 17 }}>
                  {entry.label}
                </ThemedText>
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  style={{ pointerEvents: 'none' }}
                >
                  {/* Android: disabled, or the Tab key stops here a second time. Its thumb would be the system's teal. */}
                  <Switch
                    disabled={android}
                    thumbColor={android ? (shown ? theme.onTint : theme.background) : undefined}
                    trackColor={{ false: android ? theme.border : undefined, true: theme.tint }}
                    value={shown}
                  />
                </View>
              </Pressable>
            )
          })}
        </View>
      ))}
    </SheetPage>
  )
}
