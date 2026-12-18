import { cookies } from "next/headers"
import { parseSport, SPORT_COOKIE, type Sport } from "@/lib/sport"

/** The sport in use for this request (cookie; beach when unset). */
export async function getSport(): Promise<Sport> {
  const store = await cookies()
  return parseSport(store.get(SPORT_COOKIE)?.value)
}
