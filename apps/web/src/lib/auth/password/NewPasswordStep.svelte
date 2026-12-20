<script lang="ts">
  import { setNewPassword } from '$lib/auth/password/password.remote'
  import LoadingIndicator from '$lib/components/feedback/states/LoadingIndicator.svelte'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import AuthField from '$lib/components/forms/fields/AuthField.svelte'
  import FormError from '$lib/components/forms/fields/wrapper/FormError.svelte'
  import { submitCommand } from '$lib/components/forms/submit/command'
  import { formError, passwordSchema } from '$lib/components/forms/validation/schemas'
  import * as z from '$lib/components/forms/validation/zod'
  import { m } from '$lib/paraglide/messages'

  // The new password after a code proved the inbox: a reset, or a contested sign-up.
  const { ondone, submitLabel }: { ondone: () => Promise<void> | void; submitLabel: string } = $props()

  const store = createFormStore(z.object({ password: passwordSchema }))
  let pending = $state(false)

  async function onsubmit(event: SubmitEvent) {
    event.preventDefault()
    if (pending) return
    pending = true
    try {
      const outcome = await store.submit((values) => submitCommand(() => setNewPassword(values)))
      // Like `regions/new`: no `Form` here to put the offline state over the fields.
      if (outcome.kind === 'offline') store.setIssue(null, formError('error_offline_title'))
      else if (outcome.kind === 'done') await ondone()
    } finally {
      pending = false
    }
  }
</script>

<form class="flex flex-col gap-4" oninput={store.capture} {onsubmit} novalidate>
  <FormError form={store} />
  <AuthField
    field={store.fields.password}
    label={m.auth_newPassword()}
    type="password"
    reveal
    hint={m.auth_passwordHint()}
    autocomplete="new-password"
    enterkeyhint="go"
    autofocus
  />
  <button
    type="submit"
    class="btn preset-filled-primary-500 h-12.5 w-full font-semibold shadow-[0_10px_28px_-12px_var(--color-primary-500)]"
    disabled={pending}
  >
    {#if pending}
      <LoadingIndicator size="18px" />
    {/if}
    {submitLabel}
  </button>
</form>
