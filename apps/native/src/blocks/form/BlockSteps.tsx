import { canEditBlock } from '@grnyte/shared/entities/guidebook/block/permissions'
import { EditSteps } from '../../forms/edit/EditSteps'
import { blockQuery, readEditedBlock } from './device/editedBlock'
import { saveBlock } from './device/saveBlock'

export function BlockSteps() {
  return <EditSteps canEdit={canEditBlock} query={blockQuery} read={readEditedBlock} save={saveBlock} />
}
