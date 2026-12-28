import { Icon } from '@expo/ui'
import { nativeIcon } from '../../../icons/nativeIcon'
import { useTheme } from '../../../theme/useTheme'

/** As `AddMark.tsx`, in the size of Material's icons in a row. */
export function AddMark() {
  const { tint } = useTheme()
  return <Icon color={tint} name={nativeIcon('plus')} size={24} />
}
