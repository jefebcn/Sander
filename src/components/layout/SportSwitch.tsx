"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import { switchSport } from "@/actions/sport"
import { SPORTS, SPORT_EVENT, SPORT_LABEL, type Sport } from "@/lib/sport"
import { useHaptic } from "@/lib/useHaptic"
import { cn } from "@/lib/utils"

/**
 * Beach volley ↔ Padel. The choice is saved in a cookie and the page is
 * re-rendered on the server, so Partite and Scopri show only that sport.
 */
export function SportSwitch({ sport, className, compact = false }: { sport: Sport; className?: string; /** Short labels, as wide as its words (one row with other buttons). */ compact?: boolean }) {
  const router = useRouter()
  const haptic = useHaptic()
  const [pending, start] = useTransition()

  const pick = (next: Sport) => {
    if (next === sport || pending) return
    haptic("light")
    start(async () => {
      const res = await switchSport({ sport: next })
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      window.dispatchEvent(new Event(SPORT_EVENT))
      router.refresh()
    })
  }

  return (
    <div role="radiogroup" aria-label="Sport" className={cn(!compact && "px-4", className)}>
      <div className={cn("rail rounded-full bg-[var(--surface-2)] p-1 ring-1 ring-white/10", compact && "!gap-0")}>
        {SPORTS.map((s) => {
          const on = s === sport
          return (
            <button
              key={s}
              type="button"
              role="radio"
              aria-checked={on}
              disabled={pending}
              onClick={() => pick(s)}
              className={cn(
                "flex min-h-[2.75rem] flex-1 items-center justify-center whitespace-nowrap rounded-full text-sm font-extrabold transition-colors duration-200",
                compact ? "px-3.5" : "px-3",
                on ? "sel-on" : "text-white/75 active:text-white",
                pending && !on && "opacity-60",
              )}
            >
              {compact && s === "BEACH" ? "Beach" : SPORT_LABEL[s]}
            </button>
          )
        })}
      </div>
    </div>
  )
}
