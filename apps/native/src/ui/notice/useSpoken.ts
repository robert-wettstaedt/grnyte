import { useSaid } from '../a11y/useSaid'
import type { ContentNoticeProps } from './props'

/** Has the screen reader read a notice once after it appears and once after each change, while `announce`. Android's live
 *  region would stay silent here: TalkBack reads one only when it changes, not when it appears. */
export function useSpoken({ announce = false, description, title }: Omit<ContentNoticeProps, 'icon'>) {
  const words = typeof announce === 'string' ? announce : title == null ? description : `${title}. ${description}`
  useSaid(announce === false ? '' : words)
}
