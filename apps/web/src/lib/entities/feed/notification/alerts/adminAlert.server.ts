/**
 * Alerts for the people who run the app: push every admin, mail whoever it did not reach.
 * `deliver` returns false for no device and for a refusal alike, so the fallback is one branch.
 */
import { sendEmail, type SendEmailInput } from '$lib/infra/email/delivery/send.server'
import { stringifyError } from '$lib/infra/logging/capture/stringify'
import { logServerFailure } from '$lib/infra/logging/failure.server'
import type { Locale } from '$lib/paraglide/runtime'
import { contactLocale, type MessageOptions } from '$lib/ui/i18n/message'
import { channelFor } from '@grnyte/shared/push/channel'
import type { PushPayload } from '@grnyte/shared/push/payload'
import { deliver, recipientsFor } from '../push/deliver.server'
import { appAdminRecipients, type AdminRecipient } from './adminRecipients.server'

export interface AdminAlertInput {
  /** The mail for an admin the push did not reach. `to` and `template` are the helper's: it names
   *  the failure log after {@link AdminAlertInput.label}, so a caller's own value never survives. */
  email: (recipient: AdminAlertRecipient) => Omit<SendEmailInput, 'template' | 'to'>
  /** Tags the swallowed failure in the log, e.g. `signup`. */
  label: string
  push: (recipient: AdminAlertRecipient) => PushPayload
}

/** One recipient, with the language to write to them in. */
export interface AdminAlertRecipient {
  admin: AdminRecipient
  /** Paraglide's second argument, ready to hand to a message. */
  at: MessageOptions
  locale: Locale
}

/** Never throws: whatever caused the alert is already done, so it must not fail on an unreachable host. */
export async function alertAppAdmins({ email, label, push }: AdminAlertInput): Promise<void> {
  try {
    const admins = await appAdminRecipients()

    if (admins.length === 0) {
      return
    }

    const recipients = await recipientsFor(admins.map((admin) => admin.userFk))

    await Promise.all(
      admins.map(async (admin) => {
        const locale = contactLocale(admin.locale)
        const recipient = { admin, at: { locale }, locale }

        const pushed = await deliver(recipients, admin.userFk, { ...push(recipient), channel: channelFor('admin') })

        if (pushed || admin.email == null) {
          return
        }

        await sendEmail({ ...email(recipient), template: `admin-alert-${label}`, to: admin.email })
      }),
    )
  } catch (exception) {
    console.error(`[${label}] admin alert failed`, exception)
    await logServerFailure('adminAlert', `${label} failed: ${stringifyError(exception)}`)
  }
}
