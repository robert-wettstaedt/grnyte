import type { ChangeTopoLine, TopoImage } from '@grnyte/shared/entities/feed/event/change/change'
import { StyleSheet, View } from 'react-native'
import { UNSPOKEN } from '../../../ascents/row/opening/ToggleRow'
import { ShownContext } from '../../../loading/screen/LoadingScreen'
import { TopoPicture } from '../../../topo/picture/TopoPicture'

const quiet = () => undefined

/** The photo of a changed topo, with the lines an edit left behind and dashed the ones it moved or erased. The row says it. */
export function ChangedTopo({ lines, photo }: { lines: ChangeTopoLine[]; photo: TopoImage }) {
  return (
    <View {...UNSPOKEN} style={styles.box}>
      {/* Nobody has to hear that it loads. */}
      <ShownContext value={quiet}>
        <TopoPicture key={photo.path} lines={lines} topo={photo} />
      </ShownContext>
    </View>
  )
}

const styles = StyleSheet.create({
  box: { marginTop: 4, width: '100%' },
})
