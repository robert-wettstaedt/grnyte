import {
  Box,
  Column,
  FilledIconButton,
  Icon,
  ModalBottomSheet,
  Row,
  Text,
  TextButton,
  useMaterialColors,
  type ModalBottomSheetRef,
} from '@expo/ui/jetpack-compose'
import {
  clickable,
  fillMaxWidth,
  padding,
  semantics,
  size,
  testID,
  verticalScroll,
  weight,
} from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { useRef } from 'react'
import { ROUND_BUTTON } from '../../../../button/RoundButton'
import { nativeIcon } from '../../../../icons/nativeIcon'
import { m } from '../../../../paraglide/messages'
import { useTheme } from '../../../../theme/useTheme'
import { FieldRow } from '../FieldRow.android'
import type { SheetFieldProps } from './sheet'
import { useSheet } from './useSheet'

/** As `SheetField.tsx`. */
export function SheetField<Value>(props: SheetFieldProps<Value>) {
  const { children, conflicting, label, name, picker, room, value, waiting } = props
  const colors = useTheme()
  const { surfaceContainerHigh } = useMaterialColors({ seedColor: BRAND_COLORS.light.tint })
  const sheet = useRef<ModalBottomSheetRef>(null)
  const { canClear, clear, failed, note, onPick, open, setOpen, show, shown } = useSheet(props)
  const close = () => void sheet.current?.hide().then(() => setOpen(false))
  return (
    <FieldRow
      failed={failed}
      label={label}
      modifiers={[
        ...(waiting ? [] : [clickable(show)]),
        // TalkBack reads the row's texts too. Only a drawn value, as the stars, needs words of its own.
        ...(value != null && children != null ? [semantics({ contentDescription: `${label}, ${shown}` })] : []),
        testID(name),
      ]}
      name={name}
      note={note}
      room={room}
    >
      <Box modifiers={[padding(0, 0, 8, 0)]}>
        {value != null && children != null ? (
          <>{children}</>
        ) : (
          <Text
            color={value != null ? colors.text : conflicting ? colors.muted : colors.tint}
            style={{ typography: 'bodyLarge' }}
          >
            {shown}
          </Text>
        )}
      </Box>
      {open && (
        <ModalBottomSheet
          containerColor={colors.surface}
          onDismissRequest={() => setOpen(false)}
          ref={sheet}
          skipPartiallyExpanded
        >
          {/* The calendar is higher than a phone on its side. */}
          <Column
            horizontalAlignment="center"
            modifiers={[fillMaxWidth(), verticalScroll(), padding(16, 0, 16, 24)]}
            verticalArrangement={{ spacedBy: 16 }}
          >
            <Row modifiers={[fillMaxWidth()]} verticalAlignment="center">
              {/* The name and the cross as in `Sheet`, whose parts cannot stand in Compose. */}
              <Text
                color={colors.text}
                modifiers={[weight(1)]}
                style={{ fontSize: 17, fontWeight: '600', lineHeight: 22 }}
              >
                {label}
              </Text>
              {canClear && (
                <TextButton
                  modifiers={[
                    semantics({ contentDescription: `${m.form_clear()}, ${label}` }),
                    testID(`${name}-clear`),
                  ]}
                  onClick={() => {
                    clear()
                    close()
                  }}
                >
                  <Text>{m.form_clear()}</Text>
                </TextButton>
              )}
              <FilledIconButton
                colors={{ containerColor: surfaceContainerHigh, contentColor: colors.text }}
                modifiers={[size(ROUND_BUTTON, ROUND_BUTTON), testID(`${name}-close`)]}
                onClick={close}
              >
                <Icon contentDescription={m.common_close()} size={24} source={nativeIcon('close') as number} />
              </FilledIconButton>
            </Row>
            {picker(onPick)}
          </Column>
        </ModalBottomSheet>
      )}
    </FieldRow>
  )
}
