import { StyleSheet, View } from 'react-native'
import { Placeholder } from '../../loading/Placeholder'
import { useLater } from '../../loading/useLater'
import { useTheme } from '../../theme/useTheme'

type Props = {
  arrived: boolean
  /** How long the photo takes to cover it, in ms. */
  fade: number
  missing: boolean
}

/** What lies under a topo's photo: it pulses until the photo has covered it, and is still without one. */
export function PhotoGround({ arrived, fade, missing }: Props) {
  const { fill } = useTheme()
  const covered = useLater(arrived, fade)
  if (covered || missing) return <View style={[StyleSheet.absoluteFill, { backgroundColor: fill }]} />
  return <Placeholder atOnce style={[StyleSheet.absoluteFill, { borderRadius: 0 }]} waiting={!arrived} />
}
