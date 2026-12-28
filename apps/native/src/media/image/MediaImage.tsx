import { useState, type ReactNode } from 'react'
import { useMedia } from '../access'
import { ImageRequest, type RequestProps } from './ImageRequest'

type Props = RequestProps & {
  /** Shown in place of an image that did not load. */
  missing?: ReactNode
  /** Not for a try whose session or connection is gone by then: the next one is on its way. */
  onFailed?: () => void
}

/** One image of the account's. After a failure it is tried again when the session or the connection is a new one. */
export function MediaImage({ missing, onFailed, onLoaded, ...image }: Props) {
  const { attempt } = useMedia()
  const [failed, setFailed] = useState<string>()
  const [failures, setFailures] = useState(0)
  const tried = `${attempt} ${image.source.uri}`

  if (failed === tried) return missing
  return (
    <ImageRequest
      {...image}
      key={failures}
      onFailed={(startedAs) => {
        setFailures((count) => count + 1)
        // Kept, it would count again once that session and connection are back.
        if (startedAs !== tried) return
        setFailed(startedAs)
        onFailed?.()
      }}
      onLoaded={(aspect) => {
        // The same session and connection can come back: what it failed at then has loaded since.
        setFailed(undefined)
        onLoaded?.(aspect)
      }}
      tried={tried}
    />
  )
}
