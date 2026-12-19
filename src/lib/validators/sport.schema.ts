import { z } from "zod"

export const SportSchema = z.enum(["BEACH", "PADEL"])

export const SwitchSportSchema = z.object({ sport: SportSchema })
