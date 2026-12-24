import { FormButton } from '../../forms/actions/FormButton'
import type { ActionButtonProps } from './ActionButton'

/** Material's button brings its own `Host`. */
export const ActionButton = (props: ActionButtonProps) => <FormButton {...props} />
