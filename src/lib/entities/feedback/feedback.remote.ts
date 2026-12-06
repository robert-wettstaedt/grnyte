import { command, query } from '$app/server'
import { feedbackReplySchema } from './dto'
import * as body from './inbox.server'

export const listFeedback = query(body.listFeedback)

export const replyToFeedback = command(feedbackReplySchema, body.replyToFeedback)
