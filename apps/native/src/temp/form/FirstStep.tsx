import { useRouter } from 'expo-router'
import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { TextField } from '../../forms/fields/text/TextField'
import { FormScreen } from '../../forms/FormScreen'
import { useSteps } from './useSteps'

export function FirstStep() {
  const { cancel, name, setName } = useSteps()
  const router = useRouter()
  return (
    <FormScreen
      action={{ incomplete: name.trim() === '', label: 'Next', onPress: () => router.navigate('/steps/path') }}
      onCancel={cancel}
      title="Place"
    >
      <FieldGroup>
        <TextField label="Name" name="name" onChangeText={setName} placeholder="Its name" value={name} />
      </FieldGroup>
    </FormScreen>
  )
}
