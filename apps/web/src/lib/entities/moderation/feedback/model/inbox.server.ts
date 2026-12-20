import { getRequestEvent } from '$app/server'
import { PUBLIC_ORIGIN } from '$env/static/public'
import { requireLiveSession } from '$lib/auth/session/session.server'
import { formError } from '$lib/components/forms/validation/schemas'
import type * as z from '$lib/components/forms/validation/zod'
import { deletedUserName } from '$lib/entities/ref/displayName'
import { pinnedTx } from '$lib/infra/db/connection/pinned.server'
import { feedback, users, userSettings } from '$lib/infra/db/schema/schema'
import { sendEmailOutcome } from '$lib/infra/email/delivery/send.server'
import { feedbackReplyEmailContent } from '$lib/infra/email/messages/feedback'
import { requireAppAdmin } from '$lib/infra/remote/access/require.server'
import { contactLocale } from '$lib/ui/i18n/message'
import { error as httpError } from '@sveltejs/kit'
import { and, desc, eq } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { authUsers } from 'drizzle-orm/supabase'
import { createHash } from 'node:crypto'
import type { FeedbackItem, feedbackReplySchema } from './dto'

// `auth.users` and `public.users` are both named "users": joining them unaliased fails only at
// runtime (42P09), invisible to the typechecker. Same alias as `notify.server.ts`/`signup.server.ts`.
const authUser = alias(authUsers, 'auth_user')

/**
 * Every submission, newest first, for app admins. Ungrouped and unpaged unlike the error log:
 * collapsing two rows would hide a person waiting for an answer.
 */
export async function listFeedback(): Promise<FeedbackItem[]> {
  const { locals } = getRequestEvent()

  requireAppAdmin(locals.userPermissions)
  await requireLiveSession()

  const rows = await pinnedTx((tx) =>
    tx
      .select({
        authorName: users.username,
        body: feedback.body,
        createdAt: feedback.createdAt,
        id: feedback.id,
        kind: feedback.kind,
        locale: feedback.locale,
        pathname: feedback.pathname,
        repliedAt: feedback.repliedAt,
        reply: feedback.reply,
        status: feedback.status,
        userAgent: feedback.userAgent,
      })
      .from(feedback)
      // LEFT: a report outlives its author for the retention period, credited to nobody.
      .leftJoin(users, eq(users.id, feedback.createdBy))
      // `'closed' < 'open'` lexicographically, so DESC puts unanswered rows on top, then newest.
      .orderBy(desc(feedback.status), desc(feedback.createdAt))
      // ponytail: newest 200, no paging. The sort above is what makes that safe: only closed rows
      // fall off the cap. Add paging the day 200 open reports is a real week.
      .limit(200),
  )

  return rows.map((row) => ({
    ...row,
    authorName: row.authorName ?? deletedUserName(),
    createdAt: row.createdAt.getTime(),
    locale: row.locale ?? '',
    pathname: row.pathname ?? '',
    repliedAt: row.repliedAt?.getTime(),
    reply: row.reply ?? '',
    userAgent: row.userAgent ?? '',
  }))
}

/**
 * Answer a submission: mail the reply to its author and close the row.
 *
 * The mail is the delivery, not a nudge towards an in-app inbox: over 90% of accounts have no push
 * subscription.
 */
export async function replyToFeedback({ id, reply }: z.output<typeof feedbackReplySchema>) {
  const { locals } = getRequestEvent()
  // The link in the mail: the server's own origin, never the request's.
  const origin = new URL(PUBLIC_ORIGIN).origin

  requireAppAdmin(locals.userPermissions)
  await requireLiveSession()

  const stampedAt = new Date()

  // Privileged handle: neither `auth.users` nor `user_settings` is readable by `authenticated`,
  // and the recipient is not the caller.
  const row = await pinnedTx(async (tx) => {
    const [found] = await tx
      .select({
        body: feedback.body,
        email: authUser.email,
        locale: userSettings.contactLocale,
      })
      .from(feedback)
      // LEFT: a deleted author leaves a report that still closes, with nobody to mail.
      .leftJoin(users, eq(users.id, feedback.createdBy))
      .leftJoin(authUser, eq(authUser.id, users.authUserFk))
      // LEFT: an author with no settings row is still answered, in the default language.
      .leftJoin(userSettings, eq(userSettings.userFk, users.id))
      .where(eq(feedback.id, id))
      .limit(1)

    if (found == null) {
      httpError(404, formError('feedback_notFound'))
    }

    // The UPDATE is the gate, not a check before it: a separate read-then-check leaves a window
    // where two admins both pass and the second overwrites the first.
    // Closed before the send so two admins cannot both mail; reopened below if the send fails.
    const [updated] = await tx
      .update(feedback)
      .set({ repliedAt: stampedAt, reply, status: 'closed' })
      .where(and(eq(feedback.id, id), eq(feedback.status, 'open')))
      .returning({ id: feedback.id })

    if (updated == null) {
      httpError(409, formError('feedback_alreadyAnswered'))
    }

    return found
  })

  // No address to answer: the row is still closed and the text stored, but do not let the inbox
  // report a delivery that was never attempted.
  if (row.email == null) {
    return { delivered: false, noRecipient: true }
  }

  const locale = contactLocale(row.locale)

  const outcome = await sendEmailOutcome({
    ...feedbackReplyEmailContent({ locale, original: row.body, reply, url: origin }),
    // Per reply text: a retry of the same answer after a send that did go out stays one mail, and
    // an edited one is a new mail (Resend refuses a reused key with a different body).
    idempotencyKey: `feedback-reply-${id}-${createHash('sha256').update(reply).digest('hex').slice(0, 16)}`,
    locale,
    origin,
    template: 'feedback-reply',
    to: row.email,
  })

  // Reopened only when a resend could succeed, matched on the stamp to spare a concurrent answer.
  if (outcome === 'retry') {
    await pinnedTx((tx) =>
      tx
        .update(feedback)
        .set({ repliedAt: null, status: 'open' })
        .where(and(eq(feedback.id, id), eq(feedback.repliedAt, stampedAt))),
    )
  }

  // Apple no longer forwards to the author's address: done, as for a deleted author, not a failed send.
  if (outcome === 'suppressed') return { delivered: false, undeliverable: true }
  return { delivered: outcome === 'sent' }
}
