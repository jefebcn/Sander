import Link from "next/link"
import { Crown, Flame, Star, Waves, type LucideIcon } from "lucide-react"
import type { CityPreview, CityRank } from "@/lib/home"
import type { WeeklyStreak } from "@/lib/weeklyStreak"
import { CrestHeading } from "./Crest"
import { StatsInfoSheet } from "./StatsInfoSheet"

export interface DivisionStatus {
  name: string
  next: string | null
  pointsToNext: number | null
  /** 0–100 through the current division. */
  progress: number
}

export interface LevelStatus {
  level: number
  title: string
  /** 0–100 through the current level. */
  pct: number
  matchesToNext: number
}

/**
 * "Perché dovrei tornarci?": the four things that move when you play, in one
 * block of four tiles. One number and one next step each, nothing to read.
 */
export function YourRace({
  city,
  division,
  streak,
  level,
}: {
  city: { rank: CityRank | null; preview: CityPreview | null }
  division: DivisionStatus
  streak: WeeklyStreak
  level: LevelStatus
}) {
  return (
    <section className="tone-compete flex flex-col gap-3" aria-labelledby="race-title">
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <CrestHeading id="race-title" eyebrow="Si muove quando giochi" title="La tua corsa" />
        </div>
        <StatsInfoSheet />
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Tile href="/bagni" icon={Crown} {...cityTile(city.rank, city.preview)} />
        <Tile
          href="/stagione"
          icon={Waves}
          label="Divisione"
          value={division.name}
          next={division.next && division.pointsToNext !== null ? `${division.pointsToNext} punti a ${division.next}` : "Sei in cima"}
          pct={division.progress}
        />
        <Tile
          href="/sessions"
          icon={Flame}
          label="Serie"
          value={streak.weeks === 0 ? "Da iniziare" : `${streak.weeks} ${streak.weeks === 1 ? "settimana" : "settimane"}`}
          next={streak.weeks === 0 ? "Una partita a settimana" : streak.playedThisWeek ? "Questa settimana ci sei" : "Gioca entro domenica"}
        />
        <Tile
          href="/level-info"
          icon={Star}
          label={level.title}
          value={`Livello ${level.level}`}
          next={`${level.matchesToNext} ${level.matchesToNext === 1 ? "partita" : "partite"} al ${level.level + 1}`}
          pct={level.pct}
        />
      </div>
    </section>
  )
}

function cityTile(rank: CityRank | null, preview: CityPreview | null): { label: string; value: string; next: string } {
  if (rank) {
    return {
      label: rank.city,
      value: `${rank.rank}° su ${rank.total}`,
      next:
        rank.rank === 1
          ? "Sei il Re: difendi il trono"
          : rank.rank <= 3
            ? "Sei sul podio"
            : `${rank.winsToPodium} ${rank.winsToPodium === 1 ? "vittoria" : "vittorie"} al podio`,
    }
  }
  if (preview) {
    return {
      label: preview.city,
      value: preview.king ? "C'è un Re" : "Trono libero",
      next: preview.king ? `È ${preview.king}` : "Gioca e prendilo",
    }
  }
  return { label: "Il tuo comune", value: "Re dei Bagni", next: "Vinci e conquistalo" }
}

function Tile({
  href,
  icon: Icon,
  label,
  value,
  next,
  pct,
}: {
  href: string
  icon: LucideIcon
  label: string
  value: string
  next: string
  /** Shows a progress bar. */
  pct?: number
}) {
  return (
    <Link
      href={href}
      className="pressable relative flex min-h-[7rem] min-w-0 flex-col overflow-hidden rounded-[var(--radius-md)] bg-[var(--surface-2)] p-3.5 ring-1 ring-[var(--crest-hair)] active:bg-[var(--surface-3)]"
    >
      <span className="flex items-center gap-1.5 text-sm font-bold text-[var(--muted-text)]">
        <Icon className="h-4 w-4 shrink-0 text-[var(--tone)]" aria-hidden="true" />
        <span className="truncate">{label}</span>
      </span>
      <span className="mt-1 truncate text-lg font-extrabold text-white">{value}</span>
      <span className="mt-auto line-clamp-2 text-sm leading-snug text-white/80">{next}</span>
      {pct !== undefined && (
        <span className="absolute inset-x-0 bottom-0 h-1 bg-[var(--surface-4)]" aria-hidden="true">
          <span className="xp-bar-fill block h-full bg-[var(--tone)]" style={{ width: `${Math.max(4, pct)}%` }} />
        </span>
      )}
    </Link>
  )
}
