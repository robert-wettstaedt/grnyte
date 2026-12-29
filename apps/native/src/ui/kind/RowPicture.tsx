import type { IconName } from '@grnyte/shared/theme/icons'
import { StyleSheet, View } from 'react-native'
import Animated, { LayoutAnimationConfig } from 'react-native-reanimated'
import { Icon } from '../../icons/Icon'
import { Placeholder } from '../../loading/Placeholder'
import { TINT_WASH } from '../../theme/roles'
import { useTheme } from '../../theme/useTheme'
import type { RowTopo } from '../../topo/data/topoQuery'
import { TopoThumbnail } from '../../topo/picture/thumbnail/TopoThumbnail'
import { SWAP } from '../motion/useLayoutMotion'

interface Props {
  icon: IconName
  /** Nobody knows yet whether a photo comes: an icon would turn into it a moment later. */
  loading: boolean
  size: number
  topo: RowTopo | undefined
}

/** What a row starts with: the topo's photo, else the icon of its kind on a tile. */
export function RowPicture({ icon, loading, size, topo }: Props) {
  const { tint } = useTheme()
  // The corners are the photo's.
  const box = { borderRadius: size / 4, height: size, width: size }
  const tile = (
    <View style={[styles.tile, box]}>
      <View style={[StyleSheet.absoluteFill, { backgroundColor: tint, opacity: TINT_WASH }]} />
      <Icon color={tint} name={icon} size={20} />
    </View>
  )
  const photo = topo ? (
    <TopoThumbnail key={topo.view.path} line={topo.line} missing={tile} size={size} topo={topo.view} />
  ) : (
    loading && <Placeholder style={box} />
  )
  return (
    // Only a change of what stands here fades, not a row that comes or goes.
    <LayoutAnimationConfig skipEntering skipExiting>
      <Animated.View {...SWAP} key={photo ? 'photo' : 'icon'} style={StyleSheet.absoluteFill}>
        {photo || tile}
      </Animated.View>
    </LayoutAnimationConfig>
  )
}

const styles = StyleSheet.create({
  tile: { alignItems: 'center', justifyContent: 'center', overflow: 'hidden' },
})
