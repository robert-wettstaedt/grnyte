import { defineMutator } from '@rocicorp/zero'
import { forecastRefreshSchema } from '../model/dto'

const waitForServer = async () => {}

export const forecastMutatorDefs = {
  forecast: {
    refresh: defineMutator(forecastRefreshSchema, waitForServer),
  },
}
