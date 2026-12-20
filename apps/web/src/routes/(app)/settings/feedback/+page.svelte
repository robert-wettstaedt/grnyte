<script lang="ts">
  import { resolve } from '$app/paths'
  import { PUBLIC_APPLICATION_NAME } from '$env/static/public'
  import Form from '$lib/components/forms/core/Form.svelte'
  import { createFormStore } from '$lib/components/forms/core/store.svelte'
  import FieldWrapper from '$lib/components/forms/fields/wrapper/FieldWrapper.svelte'
  import { feedbackKind, feedbackSchema } from '$lib/entities/moderation/feedback/model/dto'
  import { FEEDBACK_KIND_KEYS } from '$lib/entities/moderation/feedback/model/mapper'
  import { submitFeedback } from '$lib/entities/moderation/feedback/write/writes'
  import { m } from '$lib/paraglide/messages'
  import { getLocale } from '$lib/paraglide/runtime'
  import { toaster } from '$lib/ui/context/toast/toast'
  import { resolveMessage } from '$lib/ui/i18n/message'
  import { lastAppRoute } from '$lib/ui/navigation/navigation.svelte'

  // A store per visit. `pathname` is the last non-settings screen, since this form is reached
  // through settings. No `kind`: the inbox triages by it and only the writer can answer it.
  const store = createFormStore(feedbackSchema)
  const initial = {
    body: '',
    locale: getLocale(),
    pathname: lastAppRoute(),
  }

  const onSubmitted = () => {
    toaster.create({ title: m.feedback_sent(), type: 'success' })
  }
</script>

<svelte:head>
  <title>{m.feedback_title()} – {PUBLIC_APPLICATION_NAME}</title>
</svelte:head>

<Form
  {initial}
  {store}
  submit={submitFeedback}
  cancelTo={resolve('/settings')}
  {onSubmitted}
  submitLabel={m.feedback_send()}
  title={m.feedback_title()}
>
  <FieldWrapper class="space-y-2" field={store.fields.kind} id="feedback-kind" label={m.feedback_kind()} required>
    {#snippet children(props)}
      <!-- `value` after the spread: an unset field hands the select `undefined`, so it renders empty
           instead of the prompt. -->
      <select
        class="select min-h-12 w-full"
        {...store.fields.kind.as('select')}
        {...props}
        value={store.fields.kind.value() ?? ''}
      >
        <!-- Not `disabled`: nothing is preselected, so it would render empty. A blank submit is
             refused by `z.enum`. -->
        <option value="">{m.feedback_kindSelect()}</option>
        {#each feedbackKind as kind (kind)}
          <option value={kind}>{resolveMessage(FEEDBACK_KIND_KEYS[kind])}</option>
        {/each}
      </select>
    {/snippet}
  </FieldWrapper>

  <FieldWrapper
    class="space-y-2"
    field={store.fields.body}
    hint={m.feedback_bodyHint()}
    id="feedback-body"
    label={m.feedback_body()}
    required
  >
    {#snippet children(props)}
      <textarea
        {...store.fields.body.as('text')}
        {...props}
        class="textarea"
        placeholder={m.feedback_bodyPlaceholder()}
        rows="8"
      ></textarea>
    {/snippet}
  </FieldWrapper>

  <!-- A step below the field hint: at the same size the two muted asides read as one block. -->
  <p class="text-surface-600-400 text-xs">
    {m.feedback_contextNote()}
  </p>

  <!-- Art. 16 DSA: the illegal-content route must be as easy to find as this form and its label must
       name illegal content. /legal/report carries the published address and procedure, a mailto does not. -->
  <p class="border-surface-200-800 border-t pt-4 text-sm">
    <a class="anchor" href={resolve('/legal/report')}>{m.feedback_reportIllegal()}</a>
  </p>
</Form>
