import Link from "next/link"
import { ChevronRight, UserPlus } from "lucide-react"
import { INVITEE_SC, INVITER_SC } from "@/lib/referral"
import { nextInviteMilestone } from "@/lib/inviteMilestones"

/** Bring-a-friend, in one row; the progress towards the badges is on the invite page. */
export function InviteCard({ invited }: { invited: number }) {
  const next = nextInviteMilestone(invited)
  return (
    <Link
      href="/profile?tab=invita"
      className="pressable tone-social flex min-h-[4.5rem] items-center gap-4 rounded-[var(--radius-lg)] bg-[var(--surface-2)] p-4 ring-1 ring-[var(--crest-hair)]"
    >
      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--tone-soft)] text-[var(--tone)]">
        <UserPlus className="h-6 w-6" aria-hidden="true" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-base font-extrabold text-white">Porta un amico</span>
        <span className="block text-sm leading-snug text-[var(--muted-text)]">
          +{INVITER_SC} crediti a te, +{INVITEE_SC} a chi inviti
          {invited > 0 && next ? ` · ${next.at - invited} al badge "${next.title}"` : ""}
        </span>
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-[var(--tone)]" aria-hidden="true" />
    </Link>
  )
}
