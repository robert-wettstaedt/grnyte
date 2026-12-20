import { command, query } from '$app/server'
import { feedbackReplySchema } from '../model/dto'
import * as body from '../model/inbox.server'

export const listFeedback = query(body.listFeedback)

export const replyToFeedback = command(feedbackReplySchema, body.replyToFeedback)
