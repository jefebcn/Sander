"use client"

import { useTransition } from "react"
import { useRouter } from "next/navigation"
import { RotateCcw } from "lucide-react"
import { toast } from "sonner"
import { createRematch } from "@/actions/sessions"

/** Same people, sides swapped, first free day at the same time: one tap, then edit it if needed. */
export function RematchButton({ sessionId }: { sessionId: string }) {
  const router = useRouter()
  const [isPending, startTransition] = useTransition()

  function handleRematch() {
    startTransition(async () => {
      try {
        const newId = await createRematch(sessionId)
        router.push(`/sessions/${newId}`)
      } catch {
        toast.error("Non sono riuscito a creare la rivincita, riprova")
      }
    })
  }

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleRematch}
        disabled={isPending}
        className="flex min-h-[3.5rem] w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] text-base font-black text-black transition-opacity disabled:opacity-60"
      >
        <RotateCcw className="h-5 w-5" aria-hidden="true" />
        {isPending ? "Creo la rivincita…" : "Rivincita"}
      </button>
      <p className="px-2 text-center text-sm text-[var(--muted-text)]">
        Stesse persone, alla stessa ora, il primo giorno utile. Avvisiamo tutti, poi puoi cambiare giorno e ora.
      </p>
    </div>
  )
}
