import { FormButton } from '../../forms/actions/FormButton'
import type { ActionButtonProps } from './ActionButton'

/** Material's button brings its own `Host`. */
export const ActionButton = ({ capped: _, ...props }: ActionButtonProps) => <FormButton {...props} />
