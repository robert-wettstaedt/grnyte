import { useTimeAgo } from '../../../i18n/ago'
import type { MediaFile } from '../../files'
import { BarTitle } from './BarTitle'

/** Who uploaded the file, and when. */
export function ViewerTitle({ file: { createdAt, uploader }, shown }: { file: MediaFile; shown: boolean }) {
  const date = useTimeAgo(createdAt)
  return <BarTitle detail={uploader == null ? undefined : date} shown={shown} title={uploader ?? date} />
}
