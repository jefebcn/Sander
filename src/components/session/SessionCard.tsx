import Link from "next/link"
import { MapPin, Users, Euro, Beer } from "lucide-react"
import { SessionStatusBadge } from "./SessionStatusBadge"
import { PlayerSlots } from "@/components/ui/PlayerSlots"
import { cn } from "@/lib/utils"

const FORMAT_LABEL: Record<string, string> = {
  TWO_VS_TWO: "2 vs 2",
  THREE_VS_THREE: "3 vs 3",
  FOUR_VS_FOUR: "4 vs 4",
}

// Built once: creating a formatter per card is slow when there are many.
const TIME = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" })
const DAY = new Intl.DateTimeFormat("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "short" })

interface SessionCardProps {
  session: {
    id: string
    title: string
    location: string
    date: Date
    format: string
    /** PADEL games wear the padel blue and a "Padel" tag. */
    sport?: string | null
    maxPlayers: number
    courtCost: number | null
    paymentType?: string | null
    quotaAmount?: number | null
    loserPays?: string | null
    status: "OPEN" | "FULL" | "COMPLETED" | "CANCELLED"
    organizer: { name: string }
    _count: { participants: number }
    participants?: { guestName: string | null; player: { name: string; avatarUrl: string | null } | null }[]
  }
}

export function SessionCard({ session }: SessionCardProps) {
  const spotsLeft = session.maxPlayers - session._count.participants

  // Resolve what to show for payment
  const paymentType = session.paymentType ?? "FREE"
  const quotaDisplay =
    paymentType === "QUOTA" && session.quotaAmount != null
      ? `${(session.quotaAmount / 100).toFixed(2)} €`
      : paymentType === "FREE" && session.courtCost && session._count.participants > 0
        ? `${Math.ceil(session.courtCost / session.maxPlayers / 100)} €`
        : null

  const dateObj = new Date(session.date)
  const timeStr = TIME.format(dateObj)
  const dateStr = DAY.format(dateObj)
  // Still OPEN/FULL but the date has passed: it is not joinable, it is waiting
  // to be closed. The badge must not keep advertising it as open.
  const isExpired = dateObj <= new Date()
  const padel = session.sport === "PADEL"

  return (
    <Link
      href={`/sessions/${session.id}`}
      className={cn(
        "pressable flex min-h-[5rem] items-center gap-4 rounded-[var(--radius-lg)] bg-[var(--surface-2)] px-4 py-3 shadow-[var(--shadow-card)] active:bg-[var(--surface-3)]",
        padel && "sport-padel ring-1 ring-[var(--accent-line)]",
      )}
    >
      {/* Date column */}
      <div className="flex w-14 shrink-0 flex-col items-center">
        <span className="num text-2xl leading-none text-white">{timeStr}</span>
        <span className="mt-0.5 text-xs font-semibold text-[var(--muted-text)]">{dateStr}</span>
      </div>

      {/* Info */}
      <div className="min-w-0 flex-1">
        <p className="truncate text-base font-bold text-white">{session.title}</p>
        <div className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-[var(--muted-text)]">
          <span className="flex min-w-0 items-center gap-1">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
            <span className="truncate">{session.location}</span>
          </span>
          <span className="flex items-center gap-1">
            <Users className="h-3.5 w-3.5" aria-hidden="true" />
            {FORMAT_LABEL[session.format]}
          </span>
          {padel && (
            <span className="rounded-full bg-[var(--accent-soft)] px-2 py-0.5 text-xs font-extrabold uppercase tracking-wide text-[var(--accent)]">
              Padel
            </span>
          )}
        </div>
      </div>

      {/* Right side */}
      <div className="flex shrink-0 flex-col items-end gap-1.5">
        <SessionStatusBadge status={session.status} expired={isExpired} />
        {session.participants && (session.status === "OPEN" || session.status === "FULL") && !isExpired && (
          <PlayerSlots
            size="sm"
            total={session.maxPlayers}
            players={session.participants.map((p) => ({ name: p.player?.name ?? p.guestName ?? "?", avatarUrl: p.player?.avatarUrl }))}
          />
        )}
        <div className="flex items-center gap-2 text-xs">
          {/* The seat circles already show free spots; the count is the fallback. */}
          {session.status === "OPEN" && !isExpired && !session.participants && (
            <span
              className={cn(
                "rounded-full px-2 py-0.5 font-semibold",
                spotsLeft <= 1
                  ? "bg-[var(--warning)]/15 text-[var(--warning)]"
                  : "bg-[var(--surface-2)] text-[var(--muted-text)]",
              )}
            >
              {spotsLeft} {spotsLeft === 1 ? "posto" : "posti"}
            </span>
          )}
          {/* QUOTA: show amount */}
          {quotaDisplay && (
            <span className="flex items-center gap-0.5 font-bold text-white">
              <Euro className="h-3 w-3 text-[var(--accent)]" />
              {quotaDisplay}
            </span>
          )}
          {/* LOSER_PAYS: show beer icon + short text */}
          {paymentType === "LOSER_PAYS" && (
            <span className="flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold bg-[color-mix(in_srgb,var(--compete)_15%,transparent)] text-[var(--compete)]">
              <Beer className="h-3 w-3" />
              {session.loserPays ? session.loserPays : "Chi perde paga"}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
