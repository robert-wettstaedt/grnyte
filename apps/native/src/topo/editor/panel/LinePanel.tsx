import type { TopoEditor } from '@grnyte/shared/topo/editor/session'
import { ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native'
import { ConflictField, type ConflictFieldProps } from '../../../forms/conflict/ConflictField'
import { ChoiceField } from '../../../forms/fields/choice/ChoiceField'
import { m } from '../../../paraglide/messages'
import { FieldHost } from './FieldHost'
import { KindButtons } from './KindButtons'
import { kindButtons } from './kinds'
import { lineActions } from './lineActions'
import { PanelHead, type LineRoute } from './PanelHead'

/**
 * From the text size step above this, a kind's name and count no longer fit one of three buttons beside the photo.
 * Between the steps: Android tells its 1.3 as a little less.
 */
const STACKED = 1.25

type LineConflict = Omit<ConflictFieldProps, 'label' | 'name'>

type Props = {
  /** Someone else drew the line anew meanwhile. */
  conflict?: LineConflict
  /** The photo is there. Without it no point can be placed. */
  drawable: boolean
  editor: TopoEditor
  onEditRoute?: () => void
  route: LineRoute
}

/** The tools of the selected line. */
export function LinePanel({ conflict, drawable, editor, onEditRoute, route }: Props) {
  const { fontScale } = useWindowDimensions()
  const { currentLine, selectedPoint, selectedRouteFk } = editor
  return (
    <ScrollView alwaysBounceVertical={false} testID="topoPanel">
      <View style={styles.panel}>
        <PanelHead
          actions={lineActions(() => selectedRouteFk != null && editor.removeLine(selectedRouteFk), onEditRoute)}
          onClose={() => editor.selectRoute(undefined)}
          // The point itself: its id outlives an undo that took it.
          onDeletePoint={selectedPoint == null ? undefined : () => editor.deletePoint(selectedPoint.id)}
          route={route}
        />
        {conflict != null && (
          <FieldHost>
            <ConflictField {...conflict} label={m.topos_line()} name="line" />
          </FieldHost>
        )}
        <KindButtons buttons={kindButtons(editor, drawable)} stacked={fontScale > STACKED} />
        <FieldHost>
          <ChoiceField
            // Its two words say enough. A screen reader hears the label.
            above={<></>}
            disabled={!drawable}
            label={m.topos_finish()}
            name="topType"
            // Android tells a press on the selected one too, which would be a step of its own.
            onChange={(topType) => currentLine != null && topType !== currentLine.topType && editor.setTopType(topType)}
            options={[
              { label: m.topos_topFinish(), value: 'top' },
              { label: m.topos_topout(), value: 'topout' },
            ]}
            value={currentLine?.topType ?? 'top'}
          />
        </FieldHost>
      </View>
    </ScrollView>
  )
}

const styles = StyleSheet.create({ panel: { gap: 8, paddingBottom: 12, paddingHorizontal: 12, paddingTop: 4 } })
