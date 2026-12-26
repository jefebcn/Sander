"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { ChevronRight, Loader2 } from "lucide-react"
import { toast } from "sonner"
import { switchSport } from "@/actions/sport"
import { SPORT_EVENT } from "@/lib/sport"

/**
 * «Novità: padel» on the home, for whoever is still on beach volley: one tap
 * turns the switch to Padel and opens the padel games. Light blue, never lime.
 */
export function PadelHomeCard() {
  const router = useRouter()
  const [pending, start] = useTransition()

  const open = () =>
    start(async () => {
      const res = await switchSport({ sport: "PADEL" })
      if (!res.ok) {
        toast.error(res.error)
        return
      }
      window.dispatchEvent(new Event(SPORT_EVENT))
      router.push("/sessions")
    })

  return (
    <button
      type="button"
      onClick={open}
      disabled={pending}
      aria-label="Novità: padel. Apri le partite di padel"
      className="sport-padel pressable flex min-h-[7.5rem] w-full items-center gap-3 overflow-hidden rounded-[var(--radius-lg)] p-4 text-left shadow-[var(--shadow-card)] ring-1 ring-[var(--accent-line)]"
      style={{
        background:
          "linear-gradient(90deg, rgb(0 0 0 / 0.88) 35%, rgb(0 0 0 / 0.35) 100%), url(/bg/padel-pair.webp) right 32% / cover",
      }}
    >
      <span className="min-w-0 flex-1">
        <span className="eyebrow block text-[var(--accent)]">Novità · Padel</span>
        <span className="font-hand mt-1 block text-[1.75rem] leading-[1.05] text-white">Ora si gioca anche a padel</span>
      </span>
      <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[var(--accent)] text-black">
        {pending ? <Loader2 className="h-6 w-6 animate-spin" aria-hidden="true" /> : <ChevronRight className="h-6 w-6" aria-hidden="true" />}
      </span>
    </button>
  )
}
