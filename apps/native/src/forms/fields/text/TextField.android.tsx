import {
  AnimatedVisibility,
  EnterTransition,
  ExitTransition,
  Host,
  Icon,
  IconButton,
  TextField as MaterialField,
  Text,
  useNativeState,
  type TextFieldRef,
} from '@expo/ui/jetpack-compose'
import { fillMaxWidth, semantics, testID, tween } from '@expo/ui/jetpack-compose/modifiers'
import { BRAND_COLORS } from '@grnyte/shared/theme/colors'
import { useEffect, useState } from 'react'
import { useWindowDimensions, View } from 'react-native'
import Animated from 'react-native-reanimated'
import { nativeIcon } from '../../../icons/nativeIcon'
import { m } from '../../../paraglide/messages'
import { useBefore } from '../../../ui/motion/useBefore'
import { useRow } from '../check/rows.android'
import { IN, OUT } from '../fade/durations'
import { isClearable, isSecret, promptOf, type TextFieldProps } from './field'
import { useFieldLook } from './fieldLook.android'
import { FieldNote } from './FieldNote.android'
import { KINDS } from './kinds.android'
import { useField } from './typing/useField'
import { useReveal } from './useReveal'

// `@expo/ui` text takes no size from the field around it, so each one names Material's.
/** Material's filled field, with the label and its note inside. */
export function TextField(props: TextFieldProps) {
  const { kind = 'text', label, name, value = '', waiting } = props
  const placeholder = promptOf(props)
  const row = useRow(name)
  const text = useNativeState(value)
  const { clear, duration, failed, hidden, note, onChangeText, onFocusChange, ref, submit } = useField<TextFieldRef>(
    props,
    text,
  )
  const { box, colors, faint } = useFieldLook(failed)
  const { fontScale } = useWindowDimensions()
  const before = useBefore(value)
  // Without a text the label stands large in its place, and moves as the text comes or goes.
  const bare = before === '' || value === ''
  /** What the native field holds: the last version's text until that is out of sight. */
  const held = hidden ? before : value
  const [focused, setFocused] = useState(false)
  const secret = isSecret(kind)
  const [shown, setShown] = useReveal()
  const { autofill, keyboard, style } = KINDS[kind]
  const { autoFocus } = props
  const clearable = isClearable(props)
  const crossed = focused && value !== ''
  useEffect(() => {
    if (!autoFocus) return
    // Compose takes a focus only once the field is on screen.
    const focusing = setTimeout(() => void ref.current?.focus().catch(() => undefined), 300)
    return () => clearTimeout(focusing)
  }, [autoFocus, ref])
  return (
    // Android enlarges a large text less than `fontScale` says, so the cover below can reach past the field.
    <View ref={row} style={[box, props.version != null && { overflow: 'hidden' }]}>
      <Host matchContents={{ vertical: true }} seedColor={BRAND_COLORS.light.tint} style={{ width: '100%' }}>
        <MaterialField
          colors={colors}
          enabled={!waiting}
          isError={failed}
          keyboardActions={{ onGo: submit, onNext: submit }}
          keyboardOptions={{
            ...keyboard,
            imeAction: props.next != null ? 'next' : props.onSubmit != null ? 'go' : 'default',
          }}
          modifiers={[fillMaxWidth(), testID(name), semantics({ contentType: autofill })]}
          onFocusChanged={(now) => {
            setFocused(now)
            onFocusChange(now)
          }}
          onValueChange={onChangeText}
          ref={ref}
          singleLine
          textStyle={style ?? { fontSize: 16 }}
          value={text}
          visualTransformation={secret && !shown ? 'password' : 'none'}
        >
          <MaterialField.Label>
            <Text style={{ typography: focused || held !== '' ? 'bodySmall' : 'bodyLarge' }}>{label}</Text>
          </MaterialField.Label>
          {/* An optional one stays: a conflict gives it its words later, and a slot that comes later never shows. */}
          {(props.optional || props.placeholder != null) && (
            <MaterialField.Placeholder>
              {/* Large example digits in the usual tone read as a code that is already there. */}
              <Text
                color={style == null ? undefined : faint}
                modifiers={[fillMaxWidth()]}
                style={style ?? { typography: 'bodyLarge' }}
              >
                {placeholder}
              </Text>
            </MaterialField.Placeholder>
          )}
          {/* The right edge holds one thing: the eye stays, so does the cross while the field is typed in, and colour and text mark a failure. */}
          {secret ? (
            <MaterialField.TrailingIcon>
              <IconButton modifiers={[testID(`${name}-show`)]} onClick={() => setShown(!shown)}>
                <Icon
                  contentDescription={shown ? m.auth_passwordHideLabel() : m.auth_passwordShowLabel()}
                  source={nativeIcon(shown ? 'eye-off' : 'eye') as number}
                />
              </IconButton>
            </MaterialField.TrailingIcon>
          ) : clearable ? (
            // The slot stays: one that comes later never shows.
            <MaterialField.TrailingIcon>
              {failed && !crossed ? (
                <Icon source={nativeIcon('circle-alert') as number} />
              ) : (
                <AnimatedVisibility
                  enterTransition={EnterTransition.fadeIn({ animationSpec: tween({ durationMillis: IN }) })}
                  exitTransition={ExitTransition.fadeOut({ animationSpec: tween({ durationMillis: OUT }) })}
                  visible={crossed}
                >
                  <IconButton modifiers={[testID(`${name}-clear`)]} onClick={clear}>
                    <Icon contentDescription={`${m.form_clear()}, ${label}`} source={nativeIcon('close') as number} />
                  </IconButton>
                </AnimatedVisibility>
              )}
            </MaterialField.TrailingIcon>
          ) : (
            // Beside centred text it would push the text aside.
            failed &&
            style == null && (
              <MaterialField.TrailingIcon>
                <Icon source={nativeIcon('circle-alert') as number} />
              </MaterialField.TrailingIcon>
            )
          )}
          <FieldNote note={note} />
        </MaterialField>
      </Host>
      {/* The fill fades over the text and away again. Compose could only fade the label with it. */}
      {props.version != null && (
        <Animated.View
          pointerEvents="none"
          style={{
            backgroundColor: box.backgroundColor,
            left: 16,
            opacity: hidden ? 1 : 0,
            position: 'absolute',
            right: failed || clearable ? 48 : 16,
            // The text's line, below Material's inset and the small label.
            ...(bare ? { height: 8 + 40 * fontScale, top: 8 } : { height: 24 * fontScale, top: 8 + 16 * fontScale }),
            transitionDuration: duration,
            transitionProperty: 'opacity',
          }}
        />
      )}
    </View>
  )
}
