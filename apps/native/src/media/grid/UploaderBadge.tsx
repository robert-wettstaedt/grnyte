import { StyleSheet, Text, View } from 'react-native'
import { initials } from '../../shell/tabs'
import { useTheme } from '../../theme/useTheme'

/** The initials of the climber whose ascent a tile shows. */
export function UploaderBadge({ name }: { name: string }) {
  const colors = useTheme()
  return (
    <View style={[styles.badge, { backgroundColor: colors.tint }]}>
      <Text allowFontScaling={false} style={{ color: colors.onTint, fontSize: 10, fontWeight: '700' }}>
        {initials(name)}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  badge: {
    alignItems: 'center',
    borderColor: '#00000066',
    borderRadius: 12,
    borderWidth: 1.5,
    bottom: 6,
    height: 24,
    justifyContent: 'center',
    left: 6,
    position: 'absolute',
    width: 24,
  },
})
