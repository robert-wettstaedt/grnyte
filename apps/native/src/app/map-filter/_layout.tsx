import { DraftProvider } from '../../map/explore/filter/draft'
import { SheetStack } from '../../map/sheet/SheetStack'

export default function MapFilterLayout() {
  return (
    <DraftProvider>
      <SheetStack />
    </DraftProvider>
  )
}
