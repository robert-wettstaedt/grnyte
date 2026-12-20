import { command, query } from '$app/server'
import { feedbackReplySchema } from '../moderation/feedback/model/dto'
import * as body from '../moderation/feedback/model/inbox.server'

export const listFeedback = query(body.listFeedback)

export const replyToFeedback = command(feedbackReplySchema, body.replyToFeedback)
