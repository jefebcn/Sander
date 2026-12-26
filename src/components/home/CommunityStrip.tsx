import Image from "next/image"
import Link from "next/link"
import { MessageCircle, Camera, Music2, Handshake, Activity } from "lucide-react"
import { CrestHeading } from "./Crest"
import { CommunityVideos } from "./CommunityVideos"
import { PARTNER_MAILTO, SOCIAL } from "@/lib/contact"
import { cn } from "@/lib/utils"

const PILL =
  "pressable flex min-h-[3.5rem] items-center gap-2 rounded-full bg-[var(--surface-2)] px-4 text-base font-bold text-white ring-1 ring-[var(--crest-hair)]"

const PARTNERS = [
  // The logo file is a square with wide margins: crop into it so the mark fills the tile.
  { name: "Pepitos Eyewear", what: "Occhiali da sole", href: "https://www.pepitoseyewear.com/", logo: "/sponsors/pepitos-logo.png", fit: "scale-[1.4] object-cover", white: false },
  // A wide logo on white: shown whole on a white tile.
  { name: "Fisioganzerli", what: "Fisioterapia", href: "https://fisioterapiaganzerli.com/", logo: "/sponsors/fisioganzerli.png", fit: "object-contain p-1", white: true },
]

/** WhatsApp group, socials, partners and videos — one calm block instead of four loud ones. */
export function CommunityStrip() {
  const socials = [
    { href: SOCIAL.whatsapp, icon: MessageCircle, label: "WhatsApp", sub: "Gruppo partite" },
    { href: SOCIAL.instagram, icon: Camera, label: "Instagram", sub: "@sanderbeachvolley" },
    { href: SOCIAL.tiktok, icon: Music2, label: "TikTok", sub: "@sanderbeachvolley" },
  ]
  return (
    <section className="tone-social flex flex-col gap-3" aria-labelledby="community-title">
      <CrestHeading id="community-title" eyebrow="Fuori dal campo" title="Community" />
      <div className="rail -mx-4 !gap-2 px-4 [--rail-pad:1rem]">
        {/* What happened on SANDER: the one page of the community that is ours. */}
        <Link href="/feed" className={PILL}>
          <Activity className="h-5 w-5 shrink-0 text-[var(--tone)]" aria-hidden="true" />
          Feed
        </Link>
        {socials.map((s) => (
          <a
            key={s.label}
            href={s.href}
            target="_blank"
            rel="noopener noreferrer"
            className={PILL}
          >
            <s.icon className="h-5 w-5 shrink-0 text-[var(--tone)]" aria-hidden="true" />
            {s.label}
            <span className="sr-only">{s.sub}</span>
          </a>
        ))}
      </div>

      {/* Partner slot: the current sponsors side by side, plus a way in for the next one. */}
      <p className="text-sm font-bold text-[var(--muted-text)]">I nostri partner</p>
      <div className="-mt-1 grid grid-cols-2 gap-2">
        {PARTNERS.map((p) => (
          <a
            key={p.name}
            href={p.href}
            target="_blank"
            rel="noopener noreferrer"
            className="pressable flex min-h-[5rem] min-w-0 items-center gap-3 rounded-[var(--radius-md)] bg-[var(--surface-2)] p-3 ring-1 ring-[var(--crest-hair)]"
          >
            <span className={cn("relative h-12 w-12 shrink-0 overflow-hidden rounded-[var(--radius-sm)]", p.white && "bg-white")}>
              <Image src={p.logo} alt="" fill sizes="48px" className={p.fit} />
            </span>
            <span className="min-w-0">
              <span className="block break-words text-sm font-extrabold leading-tight text-white">{p.name}</span>
              <span className="mt-0.5 block text-xs leading-snug text-white/75">{p.what}</span>
            </span>
          </a>
        ))}
      </div>
      <a
        href={PARTNER_MAILTO}
        className="flex min-h-[3.5rem] items-center justify-center gap-2 px-4 text-sm font-bold text-[var(--tone)]"
      >
        <Handshake className="h-5 w-5 shrink-0" aria-hidden="true" />
        Hai un bagno o un brand? Diventa partner
      </a>

      <CommunityVideos />
    </section>
  )
}
