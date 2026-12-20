// fallow-ignore-file code-duplication -- one-release shim at the old path, so tabs loaded before the move
// keep their ids; split-monorepo 5.4 deletes it
import { command, query } from '$app/server'
import { feedbackReplySchema } from '../moderation/feedback/model/dto'
import * as body from '../moderation/feedback/model/inbox.server'

export const listFeedback = query(body.listFeedback)

export const replyToFeedback = command(feedbackReplySchema, body.replyToFeedback)
