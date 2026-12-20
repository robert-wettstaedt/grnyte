import { removableKind, type RemovableKind } from '$lib/entities/moderation/moderation/model/dto'

export const match = (param: string): param is RemovableKind => (removableKind as string[]).includes(param)
