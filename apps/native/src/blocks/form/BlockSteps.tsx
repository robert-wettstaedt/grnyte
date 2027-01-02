import { canEditBlock } from '@grnyte/shared/entities/guidebook/block/permissions'
import { Stack } from 'expo-router'
import { EditSteps } from '../../forms/edit/EditSteps'
import { MAP_PAGE } from '../../map/picker/page'
import { useMapSheet } from '../../map/sheet/useMapSheet'
import { blockQuery, readEditedBlock, valuesOf } from './device/editedBlock'
import { saveBlock } from './device/saveBlock'

export function BlockSteps() {
  const { lists } = useMapSheet()
  return (
    <EditSteps
      canEdit={canEditBlock}
      name="blocks.update"
      query={blockQuery}
      read={readEditedBlock}
      save={saveBlock}
      valuesOf={valuesOf}
    >
      <Stack.Screen name="location" options={{ ...MAP_PAGE, presentation: 'fullScreenModal' }} />
      <Stack.Screen name="layers" options={{ ...lists, headerShown: false }} />
      <Stack.Screen name="credits" options={{ ...lists, headerShown: false }} />
    </EditSteps>
  )
}
