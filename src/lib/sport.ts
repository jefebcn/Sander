/* ────────────────────────────────────────────────────────────────────────── */
/*  Two sports, one app: beach volley and padel run side by side. The sport   */
/*  in use is a plain cookie (a preference, like profileMode): Partite and    */
/*  Scopri show only that sport's games, players and proposals. Ratings and   */
/*  leaderboards stay beach-only.                                             */
/* ────────────────────────────────────────────────────────────────────────── */

export type Sport = "BEACH" | "PADEL"

export const SPORTS: Sport[] = ["BEACH", "PADEL"]

export const SPORT_COOKIE = "sander_sport"

/** Fired on window after a switch, so client components re-read the cookie. */
export const SPORT_EVENT = "sander:sport"

export function parseSport(raw: string | null | undefined): Sport {
  return raw === "PADEL" ? "PADEL" : "BEACH"
}

/** Reads the sport from a document.cookie string (client side). */
export function sportFromCookieString(cookie: string): Sport {
  const hit = cookie
    .split(";")
    .map((c) => c.trim())
    .find((c) => c.startsWith(`${SPORT_COOKIE}=`))
  return parseSport(hit ? decodeURIComponent(hit.slice(SPORT_COOKIE.length + 1)) : null)
}

export const SPORT_LABEL: Record<Sport, string> = {
  BEACH: "Beach volley",
  PADEL: "Padel",
}

export const SPORT_SHORT: Record<Sport, string> = {
  BEACH: "Beach",
  PADEL: "Padel",
}

/** Per-sport words, so the same screens read right for either sport. */
export const SPORT_TEXT: Record<
  Sport,
  { venue: string; venuePlaceholder: string; pairLine: string; gameLabel: string; emoji: string }
> = {
  BEACH: {
    venue: "Bagno o campo",
    venuePlaceholder: "Bagno o campo (es. Bagno 26)",
    pairLine: "Beach volley si gioca in due: qui trovi il compagno per il 2v2, o gli avversari.",
    gameLabel: "2v2",
    emoji: "🏐",
  },
  PADEL: {
    venue: "Circolo o campo",
    venuePlaceholder: "Circolo o campo (es. Padel Club, campo 3)",
    pairLine: "Il padel si gioca in coppia: qui trovi il compagno per il doppio, o gli avversari.",
    gameLabel: "Padel 2v2",
    emoji: "🎾",
  },
}

/** Padel levels, self-declared on the Scopri profile. */
export const PADEL_LEVELS = [
  { key: "PRINCIPIANTE", label: "Principiante" },
  { key: "INTERMEDIO", label: "Intermedio" },
  { key: "AVANZATO", label: "Avanzato" },
  { key: "AGONISTA", label: "Agonista" },
] as const

export type PadelLevel = (typeof PADEL_LEVELS)[number]["key"]

export const PADEL_LEVEL_KEYS = PADEL_LEVELS.map((l) => l.key) as [PadelLevel, ...PadelLevel[]]

export function padelLevelLabel(key: string | null | undefined): string | null {
  return PADEL_LEVELS.find((l) => l.key === key)?.label ?? null
}

/** Two padel levels are a fit when at most one step apart (unknown fits all). */
export function padelLevelsFit(a: string | null | undefined, b: string | null | undefined): boolean {
  const ia = PADEL_LEVEL_KEYS.indexOf(a as PadelLevel)
  const ib = PADEL_LEVEL_KEYS.indexOf(b as PadelLevel)
  if (ia < 0 || ib < 0) return true
  return Math.abs(ia - ib) <= 1
}
