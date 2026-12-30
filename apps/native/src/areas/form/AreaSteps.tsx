import { canEditArea } from '@grnyte/shared/entities/guidebook/area/permissions'
import { EditSteps } from '../../forms/edit/EditSteps'
import { areaQuery, readEditedArea } from './device/editedArea'
import { saveArea } from './device/saveArea'

export function AreaSteps() {
  return <EditSteps canEdit={canEditArea} name="areas.update" query={areaQuery} read={readEditedArea} save={saveArea} />
}
