import { FieldGroup } from '../../forms/fields/group/FieldGroup'
import { TextField } from '../../forms/fields/text/TextField'
import { FormScreen } from '../../forms/FormScreen'
import { useSteps } from './useSteps'

export function SecondStep() {
  const { finish, path, setPath } = useSteps()
  return (
    <FormScreen action={{ label: 'Save', onPress: () => finish(), saves: true }} title="Path">
      <FieldGroup>
        <TextField
          label="Path"
          name="path"
          onChangeText={setPath}
          optional
          placeholder="How to get there"
          value={path}
        />
      </FieldGroup>
    </FormScreen>
  )
}
