import { PUBLIC_ORIGIN } from '$env/static/public'
import { baseLocale } from '$lib/paraglide/runtime'
import { asCaller, asPrivileged, defineServerMutator, refuseWithField } from '$lib/sync/write/serverMutator.server'
import {
  acceptMyInvitationRow,
  inviteRegionMemberRow,
  resendRegionInvitationRow,
  restoreRegionInvitationRow,
  revokeRegionInvitationRow,
} from '../admin/members/invitations.server'
import type { MailContext } from '../admin/members/invite.server'
import {
  leaveRegionRow,
  removeRegionMemberRow,
  restoreRegionMemberRow,
  updateRegionMemberRoleRow,
} from '../admin/members/members.server'
import { createRegionIn } from '../lifecycle/create.server'
import {
  invitationSchema,
  inviteMemberSchema,
  memberRoleSchema,
  memberSchema,
  regionCreateSchema,
  regionFkSchema,
  regionForecastSchema,
  regionMapLayersSchema,
  regionTagSchema,
  removeRegionTagSchema,
  renameRegionTagSchema,
  updateRegionSchema,
} from '../model/dto'
import {
  addRegionTagRow,
  dropRegionForecast,
  removeRegionTagRow,
  renameRegionTagRow,
  setRegionForecastRow,
  updateRegionMapLayersRow,
  updateRegionRow,
} from '../settings/edit.server'

// The configured origin, never the request's, and the sender's locale from the client.
const mail = (locale: string | undefined): MailContext => ({
  ambientLocale: locale ?? baseLocale,
  origin: PUBLIC_ORIGIN,
})

export const regionsServerMutatorDefs = {
  regions: {
    // Privileged: the invitee is not a member yet, so nothing RLS allows could add them.
    acceptInvitation: defineServerMutator(invitationSchema, async ({ args, ctx, tx }) => {
      const { data } = await asPrivileged(tx, (db) =>
        acceptMyInvitationRow(args, { ...ctx, authUserId: ctx.claims.sub, db, email: ctx.claims.email }),
      )
      return data
    }),
    addTag: defineServerMutator(regionTagSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => addRegionTagRow(args, { ...ctx, db }))
    }),
    // Privileged: a founder administers nothing yet. The cap is checked under the founder's lock.
    create: defineServerMutator(regionCreateSchema, async ({ args, ctx, tx }) => {
      const region = await asPrivileged(tx, (db) =>
        createRegionIn(db, { authUserId: ctx.user.authUserFk, name: args.name, userId: ctx.user.id }),
      )
      return { regionId: region.id }
    }),
    invite: defineServerMutator(inviteMemberSchema, async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) => inviteRegionMemberRow(args, { ...ctx, db }, mail(args.locale)))
      return data
    }),
    leave: defineServerMutator(regionFkSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => leaveRegionRow(args, { ...ctx, db }))
    }),
    removeMember: defineServerMutator(memberSchema, async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) => removeRegionMemberRow(args, { ...ctx, db }))
      return data
    }),
    removeTag: defineServerMutator(removeRegionTagSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => removeRegionTagRow(args, { ...ctx, db }))
    }),
    renameTag: defineServerMutator(renameRegionTagSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => renameRegionTagRow(args, { ...ctx, db }))
    }),
    resendInvitation: defineServerMutator(invitationSchema, async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) =>
        resendRegionInvitationRow(args, { ...ctx, db }, mail(args.locale)),
      )
      return data
    }),
    restoreInvitation: defineServerMutator(invitationSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => restoreRegionInvitationRow(args, { ...ctx, db }))
    }),
    restoreMember: defineServerMutator(memberRoleSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => restoreRegionMemberRow(args, { ...ctx, db }))
    }),
    revokeInvitation: defineServerMutator(invitationSchema, async ({ args, ctx, tx }) => {
      const { data } = await asCaller(tx, ctx, (db) => revokeRegionInvitationRow(args, { ...ctx, db }))
      return data
    }),
    setForecast: defineServerMutator(regionForecastSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => setRegionForecastRow(args, { ...ctx, db }))
      if (!args.on) await asPrivileged(tx, (db) => dropRegionForecast(db, args.regionFk))
    }),
    update: defineServerMutator(updateRegionSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => updateRegionRow(args, { ...ctx, db }, refuseWithField))
    }),
    updateMapLayers: defineServerMutator(regionMapLayersSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => updateRegionMapLayersRow(args, { ...ctx, db }, refuseWithField))
    }),
    updateMemberRole: defineServerMutator(memberRoleSchema, async ({ args, ctx, tx }) => {
      await asCaller(tx, ctx, (db) => updateRegionMemberRoleRow(args, { ...ctx, db }))
    }),
  },
}
