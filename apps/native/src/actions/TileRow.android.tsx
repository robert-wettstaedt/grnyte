import type { ReactElement } from 'react'
import { StyleSheet, View } from 'react-native'
import { EDGE } from './tile/look/useTileLook.android'

/** Material's buttons side by side, each as wide as what is in it. Large text takes a second line. */
export function TileRow({ children }: { children: ReactElement[] }) {
  return <View style={styles.row}>{children}</View>
}

// The tiles' own edges are the 8 between them.
const styles = StyleSheet.create({ row: { flexDirection: 'row', flexWrap: 'wrap', marginHorizontal: -EDGE } })
