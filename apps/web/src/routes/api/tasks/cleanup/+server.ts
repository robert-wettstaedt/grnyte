import { APP_AUTH_FLOW_GRACE_MS, sweepAppAuthFlows } from '$lib/auth/app/identity/carrier.server'
import { AUTH_LOG_MAX_AGE_MS, CODE_ATTEMPT_MAX_AGE_MS, sweepAuthLogs } from '$lib/auth/session/gotrue/retention.server'
import { sweepSpentChallenges } from '$lib/components/forms/bot/proofOfWork.server'
import { alertOnStuckSyncQueue } from '$lib/entities/feed/notification/alerts/errorAlert.server'
import {
  NOTIFICATION_READ_MAX_AGE_MS,
  NOTIFICATION_UNREAD_MAX_AGE_MS,
  sweepNotifications,
} from '$lib/entities/feed/notification/inbox/retention.server'
import { COMMENT_UNDO_MS, eraseDeletedComments } from '$lib/entities/feed/reaction/write/retention.server'
import { sweepForecast } from '$lib/entities/guidebook/attributes/forecast/write/retention.server'
import { reportBunnyOrphans } from '$lib/entities/guidebook/file/cleanup/cleanup.server'
import {
  BUNNY_MAX_AGE_MS,
  STAGING_MAX_AGE_MS,
  sweepBunny,
  sweepStaging,
} from '$lib/entities/guidebook/file/cleanup/sweep.server'
import { reconcileReadiness } from '$lib/entities/guidebook/file/model/readiness.server'
import {
  sweepUnconfirmedAccounts,
  UNCONFIRMED_MAX_AGE_MS,
} from '$lib/entities/membership/user/account/unconfirmed.server'
import { FEEDBACK_MAX_AGE_MS, sweepFeedback } from '$lib/entities/moderation/feedback/write/retention.server'
import { DECISION_MAX_AGE_MS, sweepDecisions } from '$lib/entities/moderation/moderation/removal/retention.server'
import { closeGoneReports } from '$lib/entities/moderation/report/write/retention.server'
import { ERROR_LOG_MAX_AGE_MS, sweepErrorLogs } from '$lib/infra/logging/retention.server'
import { getVideoProvider } from '$lib/infra/media/videos/provider.server'
import { isCronAuthorized } from '$lib/infra/remote/access/cron.server'
import { APPLIED_WRITE_MAX_AGE_MS, sweepAppliedWrites } from '$lib/sync/write/syncMutate.server'
import { json } from '@sveltejs/kit'
import type { RequestHandler } from './$types'

export const POST: RequestHandler = async ({ request, url }) => {
  if (!isCronAuthorized(request)) {
    return new Response('Unauthorized', { status: 401 })
  }
  const now = Date.now()
  // reportBunnyOrphans stays last and unbound: it resolves to nothing, so anything destructured
  // after it silently takes its `void`.
  const [
    staging,
    bunny,
    notificationRows,
    feedbackRows,
    errorRows,
    challengeRows,
    accountRows,
    decisionRows,
    commentRows,
    reportRows,
    readinessRows,
    authLogRows,
    handoffRows,
    writeRows,
    forecastRows,
    syncQueueStuck,
  ] = await Promise.all([
    sweepStaging(new Date(now - STAGING_MAX_AGE_MS)),
    sweepBunny(new Date(now - BUNNY_MAX_AGE_MS)),
    sweepNotifications(new Date(now - NOTIFICATION_READ_MAX_AGE_MS), new Date(now - NOTIFICATION_UNREAD_MAX_AGE_MS)),
    sweepFeedback(new Date(now - FEEDBACK_MAX_AGE_MS)),
    sweepErrorLogs(new Date(now - ERROR_LOG_MAX_AGE_MS)),
    sweepSpentChallenges(new Date(now)),
    sweepUnconfirmedAccounts(new Date(now - UNCONFIRMED_MAX_AGE_MS)),
    sweepDecisions(new Date(now - DECISION_MAX_AGE_MS)),
    eraseDeletedComments(new Date(now - COMMENT_UNDO_MS)),
    closeGoneReports(),
    reconcileReadiness(getVideoProvider()),
    sweepAuthLogs(new Date(now - AUTH_LOG_MAX_AGE_MS), new Date(now - CODE_ATTEMPT_MAX_AGE_MS)),
    sweepAppAuthFlows(new Date(now - APP_AUTH_FLOW_GRACE_MS)),
    sweepAppliedWrites(new Date(now - APPLIED_WRITE_MAX_AGE_MS)),
    sweepForecast(now),
    alertOnStuckSyncQueue(url.origin),
    // Alongside the deletes, not ahead of them: it walks the whole Bunny library, and its own
    // failure must never cost a retention delete this job promises.
    reportBunnyOrphans(new Date(now - BUNNY_MAX_AGE_MS)),
  ])
  console.log(
    `[cleanup] removed ${staging} staging objects, ${bunny} orphaned videos, ${notificationRows} notifications, ${feedbackRows} feedback, ${errorRows} error logs, ${challengeRows} spent challenges, ${accountRows} unconfirmed accounts, ${decisionRows} moderation decisions, erased ${commentRows} deleted comments, closed ${reportRows} reports on content that is gone, corrected ${readinessRows} video readiness, removed ${authLogRows} auth log rows, ${handoffRows} app sign-in flows, ${writeRows} recorded writes, ${forecastRows} forecast rows`,
  )
  return json({
    accounts: accountRows,
    appliedWrites: writeRows,
    authLogs: authLogRows,
    bunny,
    challenges: challengeRows,
    comments: commentRows,
    decisions: decisionRows,
    errorLogs: errorRows,
    feedback: feedbackRows,
    forecast: forecastRows,
    handoffs: handoffRows,
    notifications: notificationRows,
    readiness: readinessRows,
    reports: reportRows,
    staging,
    syncQueueStuck,
  })
}
