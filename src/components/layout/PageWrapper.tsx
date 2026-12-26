"use client"

import { useEffect, useRef } from "react"
import { usePathname } from "next/navigation"
import { markInAppNavigation } from "@/lib/navHistory"

/**
 * Remounts the page on navigation with a very short fade (.page-in).
 *
 * Kept this small on purpose. View Transitions looked nicer but cost 100–300ms
 * of every tap on a slow phone (measured), because the browser has to snapshot
 * both pages first: opening at once feels smoother than any animation.
 */
export function PageWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const seenPath = useRef(pathname)

  // Lets back buttons know there is an in-app page behind this one.
  useEffect(() => {
    if (pathname !== seenPath.current) markInAppNavigation()
    seenPath.current = pathname
  }, [pathname])

  return (
    <div key={pathname} className="page-in">
      {children}
    </div>
  )
}
