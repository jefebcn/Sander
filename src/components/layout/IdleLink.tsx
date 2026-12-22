"use client"

import Link from "next/link"
import { useWhenIdle } from "@/lib/useWhenIdle"

/** A link whose page loads in the background once this one has settled, never while it is opening. */
export function IdleLink(props: Omit<React.ComponentProps<typeof Link>, "prefetch">) {
  return <Link {...props} prefetch={useWhenIdle()} />
}
