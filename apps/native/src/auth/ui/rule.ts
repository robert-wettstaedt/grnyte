import type { Refusal } from '../api'

type Schema = { safeParse: (value: string) => { error?: { issues: { message: string }[] } } }

/** A shared schema as a field's rule: its first issue, in a refusal's shape. */
export const rule =
  (schema: Schema, field: string) =>
  (value: string): Refusal | undefined => {
    const issue = schema.safeParse(value).error?.issues[0]
    if (issue == null) return undefined
    // The shared schemas word every issue with `formError`.
    const { message: code, params } = JSON.parse(issue.message) as { message: string; params?: Refusal['params'] }
    return { code, field, params }
  }
