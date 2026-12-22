"use client"

/// <reference types="react/canary" />
import { useEffect, useLayoutEffect, useRef, useState, ViewTransition } from "react"
import { usePathname } from "next/navigation"
import { markInAppNavigation } from "@/lib/navHistory"
import { directionFor, type NavDirection } from "@/lib/navDirection"

/**
 * The page change, native-app style: the page you leave and the one you open
 * move together, so there is never an empty frame in between. Going deeper
 * slides in from the right, going back from the left, switching area
 * cross-fades. It tells you where you went without a word.
 *
 * The engine is the browser's own View Transitions, driven by React's
 * <ViewTransition>: snapshots animated by the GPU, no animation library to
 * download. The motion itself is in globals.css ("Page transitions").
 *
 * React skips view transitions on the browser's back/forward (it must restore
 * the scroll at once) and old phones don't have them: there the new page uses
 * the plain CSS entrance (.page-forward/.page-back/.page-tab) instead.
 */
export function PageWrapper({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const [view, setView] = useState<{ path: string; dir: NavDirection; css: boolean }>({ path: pathname, dir: "tab", css: true })
  const [poppedTo, setPoppedTo] = useState<string | null>(null)
  const seenPath = useRef(pathname)

  // Browser back/forward and the iOS edge swipe. Registered on capture so it
  // runs before the router's own listener.
  useEffect(() => {
    const onPop = () => setPoppedTo(location.pathname)
    window.addEventListener("popstate", onPop, true)
    return () => window.removeEventListener("popstate", onPop, true)
  }, [])

  // Lets back buttons know there is an in-app page behind this one.
  useEffect(() => {
    if (pathname !== seenPath.current) markInAppNavigation()
    seenPath.current = pathname
  }, [pathname])

  // New path: pick the entrance during render (React re-renders before paint),
  // so it is already there on the first frame of the new page.
  let current = view
  if (view.path !== pathname) {
    const popped = poppedTo === pathname
    const native = typeof document !== "undefined" && "startViewTransition" in document
    current = { path: pathname, dir: directionFor(view.path, pathname), css: popped || !native }
    setView(current)
    if (poppedTo !== null) setPoppedTo(null)
  }

  // Runs inside the view transition's update, before its first frame: the CSS
  // reads the direction from here for both the old page and the new one.
  useLayoutEffect(() => {
    document.documentElement.dataset.nav = current.dir
  }, [pathname, current.dir])

  return (
    <ViewTransition key={pathname} enter="page" exit="page" default="none">
      <div className={current.css ? `page-${current.dir}` : undefined}>{children}</div>
    </ViewTransition>
  )
}
