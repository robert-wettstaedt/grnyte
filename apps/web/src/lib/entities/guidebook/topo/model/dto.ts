import * as z from '$lib/components/forms/validation/zod'
import { fileIdSchema } from '$lib/entities/guidebook/file/model/dto'
import type { TopType } from '@grnyte/shared/entities/guidebook/topo/schema'
import type { TopoPoint } from '@grnyte/shared/topo/path'

export interface TopoLine {
  gradeFk: number | undefined
  /** `topo_routes` row id. */
  id: number
  name: string
  /** The stored path text as synced, which a save's `was` carries back. */
  path: string
  points: TopoPoint[]
  routeId: number
  topType: TopType
}

export interface TopoView {
  /** Who uploaded the photo. */
  createdBy?: number
  /** `topos` row id. */
  id: number
  /** Stored EXIF-oriented pixel height; see {@link TopoView.imageWidth}. */
  imageHeight?: number
  /** `files.path` for the topo image, fed to the `Image` component. */
  imagePath: string
  /** Stored EXIF-oriented pixel width of the topo image: lets the viewer size its
   *  box and overlay before the photo loads. Missing for files not yet backfilled. */
  imageWidth?: number
  lines: TopoLine[]
  /** The device changed its lines and the server's copy has not replaced them yet (PowerSync build). */
  pending?: boolean
}

export const createTopoSchema = z.object({ blockId: z.number(), fileId: fileIdSchema })

export const replaceTopoImageSchema = z.object({ fileId: fileIdSchema, topoId: z.number() })
