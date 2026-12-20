<script lang="ts" module>
  // The result "Go back" left. Module scope: the result outlives the page on the form's singleton, so this must too.
  let left = $state.raw<unknown>()
</script>

<script lang="ts">
  import { page } from '$app/state'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import AuthSteps from '$lib/auth/methods/providers/AuthSteps.svelte'
  import TermsAgree from '$lib/auth/methods/providers/TermsAgree.svelte'
  import { authStepHref } from '$lib/auth/session'
  import BotCheck from '$lib/components/forms/bot/BotCheck.svelte'
  import AuthField from '$lib/components/forms/fields/AuthField.svelte'
  import FormError from '$lib/components/forms/fields/wrapper/FormError.svelte'
  import { m } from '$lib/paraglide/messages'
  import { motion } from '$lib/ui/context/motion.svelte'
  import { fade } from 'svelte/transition'
  import { signUp } from './signup.remote'
  import SignupCodeStep from './SignupCodeStep.svelte'

  // An invitation is keyed on the address, so signing up with a different one silently orphans it.
  // The accept screen sends `?email=` for exactly this.
  const invited = page.url.searchParams.get('email')
  if (invited != null) {
    signUp.fields.set({ email: invited })
  }

  // Leaving a step must not leave a typed password behind, and an invited address always shows.
  const onswap = () => signUp.fields.set(invited == null ? {} : { email: invited })

  const sent = $derived(signUp.result?.success && signUp.result !== left ? signUp.result : undefined)
</script>

<svelte:head>
  <title>{m.auth_createAccount()} - {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

{#if sent != null}
  <div in:fade={{ duration: motion(150) }}>
    <SignupCodeStep
      email={sent.email}
      next={page.url.searchParams.get('next')}
      resendToken={sent.resendToken}
      title={m.auth_codeTitle()}
      subtitle={m.auth_codeSentTo({ email: sent.email })}
      onback={() => {
        signUp.fields.set({ email: sent.email })
        left = sent
      }}
    />
  </div>
{:else}
  <div in:fade={{ duration: motion(150) }}>
    <h1 class="mb-1.5 text-[25px] font-bold tracking-tight">{m.auth_createAccount()}</h1>
    <p class="text-surface-600-400 mb-5.5 text-[14.5px] leading-snug">
      {m.auth_signUpSubtitle()}
    </p>
    <AuthSteps lastUsed={page.data.lastUsed} {onswap} providers={page.data.providers} screen="signup">
      <form {...signUp} class="flex flex-col gap-4">
        <FormError form={signUp} />
        <BotCheck fields={signUp.fields} />

        <AuthField
          field={signUp.fields.email}
          label={m.auth_email()}
          type="email"
          placeholder="you@example.com"
          autocomplete="username"
          autocapitalize="none"
          enterkeyhint="next"
          autofocus
        />
        <AuthField
          field={signUp.fields.password}
          label={m.auth_password()}
          type="password"
          reveal
          placeholder={m.auth_passwordPlaceholderNew()}
          hint={m.auth_passwordHint()}
          autocomplete="new-password"
          enterkeyhint="done"
        />

        <button
          type="submit"
          class="btn preset-filled-primary-500 mt-1 h-12.5 w-full font-semibold shadow-[0_10px_28px_-12px_var(--color-primary-500)] disabled:opacity-60"
          disabled={signUp.pending > 0}
        >
          {m.auth_createAccount()}
        </button>
      </form>
    </AuthSteps>

    <p class="text-surface-600-400 mt-5.5 text-center text-[13.5px]">
      {m.auth_haveAccount()}
      <!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- `authStepHref`: a fixed auth path plus a query -->
      <a href={authStepHref(page.url, '/auth/signin', false)} class="text-primary-600-400 font-bold">
        {m.auth_signIn()}
      </a>
    </p>
    <TermsAgree />
  </div>
{/if}
