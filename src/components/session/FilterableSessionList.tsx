"use client"

import { useState, type ReactNode } from "react"
import Link from "next/link"
import { Calendar, Plus } from "lucide-react"
import { SessionCard } from "@/components/session/SessionCard"
import { ProgressiveList } from "@/components/ui/ProgressiveList"
import { cn } from "@/lib/utils"
import { Gabbo } from "@/components/ui/Gabbo"
import type { Sport } from "@/lib/sport"

const FORMAT_LABEL: Record<string, string> = {
  TWO_VS_TWO: "2v2",
  THREE_VS_THREE: "3v3",
  FOUR_VS_FOUR: "4v4",
}

type Session = Parameters<typeof SessionCard>[0]["session"]

/** A match played recently, shown when nothing is open: the app isn't empty, it's between games. */
export interface RecentPlayed {
  id: string
  title: string
  place: string
  date: string
  players: number
}

interface FilterableSessionListProps {
  sessions: Session[]
  isLoggedIn?: boolean
  recentPlayed?: RecentPlayed[]
  /** Shown under the cold-start CTA (server-rendered, e.g. upcoming FIPAV tournaments). */
  emptyExtra?: ReactNode
  /** Padel is always 2v2: no format filter, padel wording. */
  sport?: Sport
}

const playedDay = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", weekday: "short", day: "numeric", month: "short" })

export function FilterableSessionList({ sessions, isLoggedIn = false, recentPlayed = [], emptyExtra, sport = "BEACH" }: FilterableSessionListProps) {
  const padel = sport === "PADEL"
  const [format, setFormat] = useState("")

  const filterFn = (s: Session) => !format || s.format === format
  const now = new Date()

  const upcoming = sessions.filter(
    (s) => (s.status === "OPEN" || s.status === "FULL") && new Date(s.date) > now && filterFn(s),
  )
  const open = sessions.filter(
    (s) => (s.status === "OPEN" || s.status === "FULL") && new Date(s.date) <= now && filterFn(s),
  )
  const completed = sessions.filter((s) => s.status === "COMPLETED" && filterFn(s))

  const anyVisible = upcoming.length > 0 || open.length > 0 || completed.length > 0

  return (
    <>
      {/* Format filter pills (beach only: padel is always 2v2) */}
      {!padel && <div
        className="flex gap-2 px-4 pb-3 overflow-x-auto"
        style={{ scrollbarWidth: "none" }}
      >
        {["", "TWO_VS_TWO", "THREE_VS_THREE", "FOUR_VS_FOUR"].map((f) => (
          <button
            key={f}
            onClick={() => setFormat(f)}
            className={cn(
              "min-h-[2.75rem] rounded-full px-4 text-sm font-bold shrink-0 transition-colors",
              format === f ? "sel-on" : "sel-off",
            )}
          >
            {f === "" ? "Tutti" : FORMAT_LABEL[f]}
          </button>
        ))}
      </div>}

      {/* Session list */}
      <div className="space-y-5 px-4 flex-1">
        {upcoming.length > 0 && (
          <section aria-label="Partite in programma">
            <div className="mb-2 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-[var(--accent)]" />
              <p className="text-xs font-bold uppercase tracking-wider text-[var(--accent)]">
                In programma
              </p>
            </div>
            <div className="space-y-2">
              <ProgressiveList id={`upcoming:${sport}`} items={upcoming} step={15}>
                {(s) => <SessionCard key={s.id} session={s} />}
              </ProgressiveList>
            </div>
          </section>
        )}

        {open.length > 0 && (
          <section aria-label="Partite da chiudere">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--muted-text)]">
              Da chiudere
            </p>
            <div className="space-y-2">
              <ProgressiveList id={`open:${sport}`} items={open} step={15}>
                {(s) => <SessionCard key={s.id} session={s} />}
              </ProgressiveList>
            </div>
          </section>
        )}

        {completed.length > 0 && (
          <section aria-label="Partite concluse">
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[var(--muted-text)]">
              Recenti
            </p>
            <div className="space-y-2">
              <ProgressiveList id={`completed:${sport}`} items={completed} step={15}>
                {(s) => <SessionCard key={s.id} session={s} />}
              </ProgressiveList>
            </div>
          </section>
        )}

        {!anyVisible && (
          <div className="flex flex-col items-center gap-3 px-6 pt-16 text-center">
            <Gabbo pose={padel ? "padel" : "attesa"} size={120} />
            {format ? (
              /* Filter returned nothing — not a cold-start, keep it simple */
              <p className="text-[var(--muted-text)]">Nessuna partita per questo formato</p>
            ) : (
              /* Cold-start: guide the newcomer instead of dead-ending */
              <>
                <div>
                  <p className="font-bold text-white">
                    {padel ? "Nessuna partita di padel aperta adesso" : "Nessuna partita aperta adesso"}
                  </p>
                  <p className="mt-1 text-sm text-[var(--muted-text)]">
                    {padel
                      ? "Il padel su SANDER è appena partito: crea tu la prima, scegli giorno e circolo e i posti liberi li vedono tutti."
                      : "Crea tu la prossima: scegli giorno e campo, i posti liberi li vedono tutti."}
                  </p>
                </div>
                <Link
                  href={isLoggedIn ? "/sessions/new" : "/auth/signin?callbackUrl=%2Fsessions%2Fnew&mode=register"}
                  className="mt-1 flex min-h-[3.25rem] items-center justify-center gap-2 rounded-2xl px-6 font-black text-black"
                  style={{ background: "var(--accent)" }}
                >
                  <Plus className="h-5 w-5" />
                  {isLoggedIn ? "Crea una partita" : "Accedi e crea una partita"}
                </Link>
                {emptyExtra && <div className="mt-8 w-full">{emptyExtra}</div>}
                {recentPlayed.length > 0 && (
                  <section className="mt-8 w-full text-left" aria-labelledby="recent-played">
                    <p id="recent-played" className="mb-2 text-sm font-bold uppercase tracking-wider text-[var(--muted-text)]">
                      Ultime partite giocate
                    </p>
                    <ul className="flex flex-col gap-2">
                      {recentPlayed.map((r) => (
                        <li key={r.id}>
                          <Link
                            href={`/sessions/${r.id}`}
                            className="flex min-h-[3.5rem] items-center gap-3 rounded-2xl bg-[var(--surface-2)] px-4 py-3"
                          >
                            <Calendar className="h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
                            <span className="min-w-0 flex-1">
                              <span className="block truncate text-base font-bold text-white">{r.title}</span>
                              <span className="block truncate text-sm text-[var(--muted-text)]">
                                {playedDay.format(new Date(r.date))} · {r.place} · {r.players} giocatori
                              </span>
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </section>
                )}
              </>
            )}
          </div>
        )}
      </div>
    </>
  )
}
