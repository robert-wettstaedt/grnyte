import en from '@grnyte/shared/messages/en'
import { useStatus } from '@powersync/react'
import { use } from 'react'
import { fill } from '../../../auth/message'
import { essentialsSynced } from '../../../sync/essentials'
import type { PillOffer } from '../pill'
import { UploadContext } from '../upload/UploadProgress'
import { usePillOffer } from '../usePillOffer'

/** A shorter upload would only flash. */
const LONG_UPLOAD = 3
const SYNCING: PillOffer = { kind: 'syncing' }

/** What the app itself has to say, on the screen in front only. */
export function AppOffers({ focused }: { focused: boolean }) {
  const status = useStatus()
  const upload = use(UploadContext)
  const arriving = focused && !essentialsSynced(status) && (status.connected || status.connecting)
  const uploading = focused && status.connected && upload.total >= LONG_UPLOAD

  usePillOffer(arriving ? SYNCING : undefined)
  usePillOffer(uploading ? { kind: 'status', label: fill(en.queued_uploading, upload) } : undefined)
  return null
}
