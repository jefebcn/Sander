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
      className="sport-padel pressable relative flex min-h-[18rem] w-full flex-col justify-end overflow-hidden rounded-[var(--radius-lg)] p-5 text-left shadow-[var(--shadow-card)] ring-1 ring-[var(--accent-line)]"
      style={{
        background:
          "linear-gradient(180deg, rgb(0 0 0 / 0.1) 0%, rgb(0 0 0 / 0.72) 36%, rgb(0 0 0 / 0.92) 100%), url(/bg/padel-pair.webp) center 30% / cover",
      }}
    >
      <p className="eyebrow self-start rounded-full bg-black/75 px-3 py-1.5 text-[var(--accent)]">Novità · Padel</p>
      <p className="font-hand mt-2 text-[2.1rem] leading-tight text-white">Ora si gioca anche a padel</p>
      <p className="mt-1 text-base text-white/85">Partite 2v2 al circolo e il compagno per il doppio, al tuo livello.</p>
      <span className="mt-4 flex min-h-[3.5rem] items-center gap-1 self-start rounded-full bg-[var(--accent)] px-6 text-base font-extrabold text-black">
        {pending ? <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" /> : null}
        Prova il padel <ChevronRight className="h-5 w-5" aria-hidden="true" />
      </span>
    </button>
  )
}
