import { Button, ConfirmationDialog, Host, Rectangle, Text } from '@expo/ui/swift-ui'
import { opacity } from '@expo/ui/swift-ui/modifiers'
import { useEffect, useState } from 'react'
import { useWindowDimensions } from 'react-native'
import { ToastOverlay } from '../toast/overlay'
import { confirmButtons } from './buttons'
import type { OpenRequest } from './request'

type Rect = { height: number; width: number; x: number; y: number }

/** SwiftUI opens nothing from a view it has not laid out yet. */
const LAID_OUT_MS = 50

/**
 * iOS's dialog for a choice, opened from an invisible view over the control that asked, or at the bottom edge when that
 * cannot be measured. In the overlay: from the root view it would close an open modal.
 */
// shortcut: a control inside a sheet is measured from the sheet's top, so its dialog opens too high; correct it when a sheet asks.
export function ChoiceDialog({ open }: { open: OpenRequest }) {
  const { height, width } = useWindowDimensions()
  const [rect, setRect] = useState<Rect>()
  const [presented, setPresented] = useState(false)
  const { message, second, title } = open.request
  const anchor = second?.anchor

  useEffect(() => {
    anchor?.current?.measureInWindow((x, y, w, h) => {
      if (w > 0 && h > 0) setRect({ height: h, width: w, x, y })
    })
    const timer = setTimeout(() => setPresented(true), LAID_OUT_MS)
    return () => clearTimeout(timer)
  }, [anchor])

  const at = rect ?? { height: 1, width: 1, x: width / 2, y: height - 1 }
  return (
    <ToastOverlay>
      <Host style={{ height: at.height, left: at.x, position: 'absolute', top: at.y, width: at.width }}>
        <ConfirmationDialog
          isPresented={presented}
          onIsPresentedChange={(now) => {
            if (!now) open.closed()
          }}
          title={title}
          titleVisibility="visible"
        >
          <ConfirmationDialog.Trigger>
            <Rectangle modifiers={[opacity(0)]} />
          </ConfirmationDialog.Trigger>
          <ConfirmationDialog.Actions>
            {confirmButtons(open.request, open.answer)
              .reverse()
              .map(({ onPress, style, text }) => (
                <Button key={text} label={text} onPress={onPress} role={style} />
              ))}
          </ConfirmationDialog.Actions>
          {message == null ? null : (
            <ConfirmationDialog.Message>
              <Text>{message}</Text>
            </ConfirmationDialog.Message>
          )}
        </ConfirmationDialog>
      </Host>
    </ToastOverlay>
  )
}
