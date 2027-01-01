import { BottomSheet, Button, HStack, ScrollView, Spacer, Text, VStack } from '@expo/ui/swift-ui'
import {
  accessibilityAddTraits,
  accessibilityHint,
  accessibilityIdentifier,
  accessibilityLabel,
  accessibilityValue,
  background,
  buttonBorderShape,
  buttonStyle,
  contentShape,
  controlSize,
  disabled,
  dynamicTypeSize,
  font,
  foregroundStyle,
  frame,
  id,
  labelStyle,
  opacity,
  padding,
  shapes,
} from '@expo/ui/swift-ui/modifiers'
import { Fragment } from 'react'
import { PlatformColor } from 'react-native'
import { nativeIcon } from '../../../../icons/nativeIcon'
import { m } from '../../../../paraglide/messages'
import { useWindowSize } from '../../../../shell/useWindowSize'
import { useTheme } from '../../../../theme/useTheme'
import { FieldRow } from '../FieldRow'
import { useRowKey } from '../useRowKey'
import type { SheetFieldProps } from './sheet'
import { useSheet } from './useSheet'

/** A row that shows a value and opens the sheet it is set and cleared in. */
export function SheetField<Value>(props: SheetFieldProps<Value>) {
  const { children, conflicting, label, name, picker, room, value, waiting } = props
  const colors = useTheme()
  const { canClear, clear, failed, note, onPick, open, openings, setOpen, show, shown } = useSheet(props)
  const row = useRowKey(failed)
  const empty = value == null
  // On its side an iPhone shows every sheet over the whole screen, and the calendar is higher than that.
  const low = useWindowSize().height === 'compact'
  const control = <Fragment key={openings}>{picker(onPick)}</Fragment>
  const content = (
    <FieldRow failed={failed} label={label} name={name} note={note} plain={waiting} room={room}>
      {empty && !waiting && (
        <Text modifiers={[foregroundStyle(conflicting ? colors.muted : colors.tint)]}>{shown}</Text>
      )}
      {!empty && children}
      {!empty && children == null && (
        // As the system draws the date of its compact picker.
        <Text
          modifiers={[
            padding({ horizontal: 12, vertical: 6 }),
            background(PlatformColor('tertiarySystemFill'), shapes.capsule()),
          ]}
        >
          {shown}
        </Text>
      )}
    </FieldRow>
  )
  // Not a disabled button, whose texts the system pales. There is nothing to open.
  if (waiting) return content
  return (
    <BottomSheet
      anchor={
        <Button
          key={row}
          modifiers={[
            // Else the button's tint colors the row's words.
            foregroundStyle(colors.text),
            accessibilityIdentifier(name),
            accessibilityLabel(label),
            accessibilityValue(shown),
            accessibilityHint(note ?? ''),
            id(name),
          ]}
          onPress={show}
        >
          {content}
        </Button>
      }
      fitToContents
      isPresented={open}
      onIsPresentedChange={setOpen}
    >
      <VStack
        modifiers={[
          padding({ bottom: low ? 0 : 16, horizontal: 20, top: 16 }),
          ...(low ? [frame({ alignment: 'top', maxHeight: Infinity })] : []),
        ]}
        spacing={12}
      >
        {/* As the system's bars, it stops growing: "Clear", the name and the cross share one line. */}
        <HStack modifiers={[dynamicTypeSize({ max: 'xxLarge' })]} spacing={8}>
          {/* The room stays, or the title would jump with the first value. */}
          <Button
            modifiers={[
              buttonStyle('borderless'),
              opacity(canClear ? 1 : 0),
              disabled(!canClear),
              accessibilityLabel(`${m.form_clear()}, ${label}`),
              accessibilityIdentifier(`${name}-clear`),
            ]}
            onPress={() => {
              clear()
              setOpen(false)
            }}
          >
            {/* The word alone is lower than a finger. */}
            <Text modifiers={[frame({ minHeight: 44, minWidth: 44 }), contentShape(shapes.rectangle())]}>
              {m.form_clear()}
            </Text>
          </Button>
          <Spacer minLength={0} />
          <Text modifiers={[font({ textStyle: 'headline' }), accessibilityAddTraits(['isHeader'])]}>{label}</Text>
          <Spacer minLength={0} />
          <Button
            label={m.common_close()}
            modifiers={[
              buttonStyle('glass'),
              buttonBorderShape('circle'),
              controlSize('large'),
              labelStyle('iconOnly'),
              foregroundStyle(colors.text),
              accessibilityIdentifier(`${name}-close`),
            ]}
            onPress={() => setOpen(false)}
            systemImage={nativeIcon('close') as 'xmark'}
          />
        </HStack>
        {low ? <ScrollView>{control}</ScrollView> : control}
      </VStack>
    </BottomSheet>
  )
}
