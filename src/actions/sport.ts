"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { SPORT_COOKIE } from "@/lib/sport"
import { SwitchSportSchema } from "@/lib/validators/sport.schema"

type Result = { ok: true } | { ok: false; error: string }

/** Beach volley or padel: which sport Partite and Scopri show. */
export async function switchSport(input: unknown): Promise<Result> {
  const parsed = SwitchSportSchema.safeParse(input)
  if (!parsed.success) return { ok: false, error: "Sport non valido" }
  const store = await cookies()
  store.set(SPORT_COOKIE, parsed.data.sport, {
    path: "/",
    sameSite: "lax",
    maxAge: 60 * 60 * 24 * 365,
    secure: process.env.NODE_ENV === "production",
  })
  revalidatePath("/sessions")
  revalidatePath("/scopri")
  return { ok: true }
}
