"use client"

import { useState, useTransition, useEffect } from "react"
import { useRouter } from "next/navigation"
import { MapPin, ChevronRight, Banknote, Beer, Gift, Shuffle, Coins, ChevronDown } from "lucide-react"
import { createSession } from "@/actions/sessions"
import { POPULAR_BAGNI, bagnoLabel } from "@/lib/bagni"
import { parseCity } from "@/lib/cities"
import { cn } from "@/lib/utils"
import { MAX_QUOTA_CENTS, MAX_SC } from "@/lib/sessionLimits"
import { CityPicker } from "@/components/ui/CityPicker"
import { SPORT_TEXT, type Sport } from "@/lib/sport"

const FORMATS = [
  { value: "TWO_VS_TWO",     label: "2 vs 2", sub: "4 gioc." },
  { value: "THREE_VS_THREE", label: "3 vs 3", sub: "6 gioc." },
  { value: "FOUR_VS_FOUR",   label: "4 vs 4", sub: "8 gioc." },
] as const

type Format = (typeof FORMATS)[number]["value"]
type PaymentType = "FREE" | "QUOTA" | "LOSER_PAYS" | "SC"

const PAYMENT_OPTIONS: { value: PaymentType; label: string; icon: React.ElementType }[] = [
  { value: "FREE",       label: "Gratis",   icon: Gift },
  { value: "QUOTA",      label: "A quota",  icon: Banknote },
  { value: "LOSER_PAYS", label: "Chi perde",icon: Beer },
  { value: "SC",         label: "SC",       icon: Coins },
]

interface Presets {
  format: string
  location: string
  city: string | null
  paymentType: string
  quotaAmount: number | null
  loserPays: string | null
  matchMode: boolean
}

/**
 * Default start time for the date picker: the next full hour, in LOCAL time.
 *
 * Two bugs used to live here. `toISOString()` converts to UTC, so a
 * `datetime-local` input was prefilled with the wrong hour for anyone not on
 * UTC. And defaulting to "now" meant a single tap produced a match that was
 * already in the past the moment it was saved.
 */
function defaultStartIso() {
  const d = new Date()
  d.setMinutes(0, 0, 0)
  d.setHours(d.getHours() + 1)
  const pad = (n: number) => String(n).padStart(2, "0")
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function formatDateLabel(iso: string) {
  const d = new Date(iso)
  // "Today" in Riviera time, whatever zone the phone is set to.
  const romeDay = (x: Date) => x.toLocaleDateString("en-CA", { timeZone: "Europe/Rome" })
  const isToday = romeDay(d) === romeDay(new Date())
  const time = d.toLocaleTimeString("it-IT", { timeZone: "Europe/Rome", hour: "2-digit", minute: "2-digit" })
  if (isToday) return `Oggi, ${time}`
  return `${d.toLocaleDateString("it-IT", { timeZone: "Europe/Rome", day: "2-digit", month: "short" })}, ${time}`
}

const LOCATIONS_KEY = "sander_locations"

function saveLocation(location: string) {
  if (!location.trim()) return
  try {
    const stored = localStorage.getItem(LOCATIONS_KEY)
    const existing: string[] = stored ? (JSON.parse(stored) as string[]) : []
    const deduped = [location, ...existing.filter((l) => l !== location)].slice(0, 5)
    localStorage.setItem(LOCATIONS_KEY, JSON.stringify(deduped))
  } catch {
    // ignore
  }
}

function presetsToQuotaDisplay(presets: Presets): string {
  if (presets.quotaAmount == null) return ""
  if (presets.paymentType === "QUOTA") {
    // DB stores cents for QUOTA → convert to euros string
    return (presets.quotaAmount / 100).toFixed(2)
  }
  if (presets.paymentType === "SC") {
    // DB stores raw integer for SC
    return String(presets.quotaAmount)
  }
  return ""
}

export function CreateSessionForm({
  presets,
  defaultCity,
  sport = "BEACH",
}: {
  presets?: Presets
  defaultCity?: string
  sport?: Sport
}) {
  const padel = sport === "PADEL"
  const router = useRouter()
  const [isPending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  // Padel is always a doubles: the format grid is hidden and stays 2v2.
  const [format, setFormat] = useState<Format>(
    padel ? "TWO_VS_TWO" : ((presets?.format as Format | undefined) ?? "TWO_VS_TWO"),
  )
  const [location, setLocation] = useState(presets?.location ?? "")
  // The player's home comune is the best first guess; typing a location
  // in another town still switches it automatically until they pick one.
  const [city, setCity] = useState(presets?.city ?? defaultCity ?? "")
  // Once the organiser picks a comune by hand, stop overwriting their choice
  // with whatever the location text happens to say.
  const [cityTouched, setCityTouched] = useState(Boolean(presets?.city))
  const [date, setDate] = useState(defaultStartIso)
  const [paymentType, setPaymentType] = useState<PaymentType>(
    (presets?.paymentType as PaymentType | undefined) ?? "FREE",
  )
  // Computed after mount: the server renders in UTC, so a value from render
  // would differ on the device and break hydration.
  const [minDate, setMinDate] = useState("")
  useEffect(() => setMinDate(minDateTime()), [])
  const [quotaAmount, setQuotaAmount] = useState(
    presets ? presetsToQuotaDisplay(presets) : "",
  )
  const [loserPays, setLoserPays] = useState(presets?.loserPays ?? "")
  const [matchMode, setMatchMode] = useState(presets?.matchMode ?? false)
  const [notes, setNotes] = useState("")
  const [showAdvanced, setShowAdvanced] = useState(false)

  const [recentLocations, setRecentLocations] = useState<string[]>([])

  useEffect(() => {
    try {
      const stored = localStorage.getItem(LOCATIONS_KEY)
      if (stored) {
        setRecentLocations(JSON.parse(stored) as string[])
      }
    } catch {
      // ignore
    }
  }, [])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError(null)
    startTransition(async () => {
      try {
        const session = await createSession({
          location,
          city: city || undefined,
          date: new Date(date),
          format,
          sport,
          notes: notes || undefined,
          paymentType,
          quotaAmount:
            paymentType === "QUOTA" && quotaAmount
              ? Math.round(parseFloat(quotaAmount) * 100)
              : paymentType === "SC" && quotaAmount
              ? parseInt(quotaAmount, 10)
              : undefined,
          loserPays: paymentType === "LOSER_PAYS" && loserPays ? loserPays : undefined,
          matchMode: format === "TWO_VS_TWO" ? matchMode : false,
        })
        saveLocation(location)
        router.push(`/sessions/${session.id}`)
      } catch (err) {
        setError(err instanceof Error ? err.message : "Errore durante la creazione")
      }
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3 px-4 pb-8">
      {/* Format — first and largest (beach only: padel is always 2 vs 2) */}
      {padel ? (
        <div className="flex min-h-[4rem] items-center justify-between rounded-2xl border-2 border-[var(--accent)] bg-[var(--accent)]/10 px-4">
          <span className="text-lg font-black text-[var(--accent)]">Padel · 2 vs 2</span>
          <span className="text-sm text-[var(--muted-text)]">4 giocatori</span>
        </div>
      ) : (
      <div className="grid grid-cols-3 gap-2">
        {FORMATS.map(({ value, label, sub }) => (
          <button
            key={value}
            type="button"
            onClick={() => setFormat(value)}
            className={cn(
              "flex min-h-[5rem] flex-col items-center justify-center gap-1 rounded-2xl border-2 p-3 transition-colors",
              format === value
                ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted-text)]",
            )}
          >
            <span className="text-lg font-black">{label}</span>
            <span className="text-xs font-normal">{sub}</span>
          </button>
        ))}
      </div>
      )}

      {/* Location — required */}
      <div className="relative">
        <MapPin className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--muted-text)]" aria-hidden="true" />
        <input
          type="text"
          value={location}
          onChange={(e) => {
            const value = e.target.value
            setLocation(value)
            // Typing "Bagno 26, Riccione" shouldn't also require picking the
            // comune below by hand.
            if (!cityTouched) {
              const detected = parseCity(value)
              if (detected) setCity(detected)
            }
          }}
          placeholder={SPORT_TEXT[sport].venuePlaceholder}
            aria-label="Luogo della partita"
          className="w-full rounded-xl bg-[var(--surface-2)] py-3 pl-9 pr-4 text-base text-[var(--foreground)] placeholder:text-[var(--muted-text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
        />
      </div>

      {/* Popular bagni quick-pick — keeps locations clean & consistent (beach only) */}
      {!padel && <div className="flex flex-wrap gap-1.5">
        {POPULAR_BAGNI.map((n) => {
          const label = bagnoLabel(n)
          return (
            <button
              key={n}
              type="button"
              onClick={() => setLocation(label)}
              className={cn(
                "min-h-[2.75rem] rounded-full border px-4 text-sm font-bold transition-colors",
                location === label
                  ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted-text)]",
              )}
            >
              🏖️ {n}
            </button>
          )
        })}
      </div>}

      {/* Recent location pills */}
      {recentLocations.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {recentLocations.map((loc) => (
            <button
              key={loc}
              type="button"
              onClick={() => setLocation(loc)}
              className={cn(
                "min-h-[2.75rem] rounded-full border px-4 text-sm font-semibold transition-colors",
                location === loc
                  ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                  : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted-text)]",
              )}
            >
              📍 {loc}
            </button>
          ))}
        </div>
      )}

      {/* Comune — this is what the town leaderboards count. Reading it out of
          the location text only worked when people happened to type the town. */}
      <div>
        <p className="mb-1.5 text-xs font-bold uppercase tracking-wider text-[var(--muted-text)]">
          Comune{" "}
          <span className="font-normal normal-case">
            {city ? "· conta per le classifiche di città" : "· serve per il Derby della Riviera"}
          </span>
        </p>
        <CityPicker
          value={city}
          onChange={(c) => {
            setCityTouched(true)
            setCity(c)
          }}
        />
      </div>

      {/* Date — styled tap-target over a hidden native input */}
      <div className="relative">
        <div className="flex items-center gap-3 rounded-xl bg-[var(--surface-2)] px-4 py-3 pointer-events-none">
          <span className="text-base" aria-hidden="true">📅</span>
          <span className="flex-1 text-base font-semibold text-white">{formatDateLabel(date)}</span>
          <span className="text-xs font-semibold text-[var(--accent)]">Cambia</span>
        </div>
        <input
          type="datetime-local"
          aria-label="Data e ora della partita"
          value={date}
          min={minDate || undefined}
          onChange={(e) => setDate(e.target.value)}
          className="absolute inset-0 opacity-0 cursor-pointer w-full"
          style={{ colorScheme: "dark" }}
        />
      </div>

      {/* Payment — 4 compact pills */}
      <div className="grid grid-cols-4 gap-1.5">
        {PAYMENT_OPTIONS.map(({ value, label, icon: Icon }) => (
          <button
            key={value}
            type="button"
            onClick={() => setPaymentType(value)}
            className={cn(
              "flex flex-col items-center gap-1.5 rounded-xl border-2 py-3 px-1 text-xs font-bold transition-colors",
              paymentType === value
                ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--muted-text)]",
            )}
          >
            <Icon className="h-4 w-4" aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>

      {/* Conditional payment detail */}
      {paymentType === "QUOTA" && (
        <div className="flex items-center gap-3 rounded-xl bg-[var(--surface-2)] px-4 py-3">
          <Banknote className="h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <input
            type="number"
            min="0"
            max={MAX_QUOTA_CENTS / 100}
            step="0.50"
            value={quotaAmount}
            onChange={(e) => setQuotaAmount(e.target.value)}
            placeholder="Quota a persona (€)"
            aria-label="Quota a persona in euro"
            autoFocus
            className="flex-1 bg-transparent text-base font-semibold text-white focus:outline-none placeholder:text-[var(--muted-text)] placeholder:font-normal"
          />
          <span className="text-xl font-black text-[var(--accent)]">€</span>
        </div>
      )}
      {paymentType === "LOSER_PAYS" && (
        <div className="flex items-center gap-3 rounded-xl bg-[var(--surface-2)] px-4 py-3">
          <Beer className="h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <input
            type="text"
            maxLength={60}
            value={loserPays}
            onChange={(e) => setLoserPays(e.target.value)}
            placeholder="Cosa paga chi perde? (es. 1 birra)"
            aria-label="Cosa paga chi perde"
            autoFocus
            className="flex-1 bg-transparent text-base font-semibold text-white focus:outline-none placeholder:text-[var(--muted-text)] placeholder:font-normal"
          />
        </div>
      )}
      {paymentType === "SC" && (
        <div className="flex items-center gap-3 rounded-xl bg-[var(--surface-2)] px-4 py-3">
          <Coins className="h-5 w-5 shrink-0 text-[var(--accent)]" aria-hidden="true" />
          <input
            type="number"
            min="1"
            max={MAX_SC}
            step="1"
            value={quotaAmount}
            onChange={(e) => setQuotaAmount(e.target.value)}
            placeholder="Costo a persona (SC)"
            aria-label="Costo a persona in SanderCredits"
            autoFocus
            className="flex-1 bg-transparent text-base font-semibold text-white focus:outline-none placeholder:text-[var(--muted-text)] placeholder:font-normal"
          />
          <span className="text-xl font-black text-[var(--accent)]">SC</span>
        </div>
      )}

      {/* Advanced — collapsible */}
      <button
        type="button"
        onClick={() => setShowAdvanced((v) => !v)}
        className="flex items-center gap-1.5 text-sm text-[var(--muted-text)] pt-1"
      >
        <ChevronDown
          className={cn("h-4 w-4 transition-transform", showAdvanced && "rotate-180")}
          aria-hidden="true"
        />
        Opzioni avanzate
      </button>

      {showAdvanced && (
        <div className="space-y-3">
          {format === "TWO_VS_TWO" && (
            <button
              type="button"
              onClick={() => setMatchMode((v) => !v)}
              className={cn(
                "flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3.5 text-left transition-colors",
                matchMode
                  ? "border-[var(--accent)] bg-[var(--accent)]/10"
                  : "border-[var(--border)] bg-[var(--surface-2)]",
              )}
            >
              <Shuffle className={cn("h-5 w-5 shrink-0", matchMode ? "text-[var(--accent)]" : "text-[var(--muted-text)]")} aria-hidden="true" />
              <div className="flex-1">
                <p className={cn("text-sm font-bold", matchMode ? "text-[var(--accent)]" : "text-white")}>
                  Modalità multi-partita
                </p>
                <p className="text-xs text-[var(--muted-text)]">
                  {padel ? "Americano: le coppie ruotano tra i turni" : "Le coppie ruotano tra i gironi"}
                </p>
              </div>
              <div className={cn("h-6 w-10 rounded-full transition-colors", matchMode ? "bg-[var(--accent)]" : "bg-[var(--border)]")}>
                <div className={cn("mt-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform", matchMode ? "translate-x-4.5 ml-0.5" : "ml-0.5")} />
              </div>
            </button>
          )}
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Note (opzionale)"
            aria-label="Note"
            rows={2}
            maxLength={200}
            className="w-full resize-none rounded-xl bg-[var(--surface-2)] px-4 py-3 text-base text-[var(--foreground)] placeholder:text-[var(--muted-text)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
        </div>
      )}

      {error && (
        <p role="alert" className="rounded-xl bg-[var(--danger)]/15 px-4 py-3 text-sm font-medium text-[var(--danger)]">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={isPending || !location.trim()}
        className="flex min-h-[3.5rem] w-full items-center justify-center gap-2 rounded-full bg-[var(--accent)] font-bold text-black transition-all active:scale-[0.98] disabled:opacity-60"
      >
        {isPending ? (
          <span className="h-4 w-4 animate-spin rounded-full border-2 border-black border-t-transparent" />
        ) : (
          <>Crea Partita <ChevronRight className="h-5 w-5" aria-hidden="true" /></>
        )}
      </button>
      {!location.trim() && (
        /* Without this the form submitted happily with no venue, producing
           unfindable matches nobody could show up to. */
        <p className="text-center text-sm text-[var(--muted-text)]">
          Indica il luogo per creare la partita
        </p>
      )}
    </form>
  )
}

/** Earliest selectable start, as a datetime-local value in the device's time. */
function minDateTime(): string {
  const d = new Date(Date.now() - new Date().getTimezoneOffset() * 60_000)
  return d.toISOString().slice(0, 16)
}
