"use client"

/// <reference types="react/canary" />
import { useSyncExternalStore, ViewTransition } from "react"
import { usePathname } from "next/navigation"
import { SPORT_EVENT, sportFromCookieString, type Sport } from "@/lib/sport"

/**
 * A beach photo at the top of every page that fades into the night below it.
 * Each area has its own shot (generated for SANDER: invented people, barefoot,
 * no brands), so the photo also tells you where you are.
 *
 * It scrolls away with the page (absolute, not fixed) so text further down
 * never sits on the photo. An open chat and admin have no photo.
 */
const PHOTOS: { photo: string; paths: string[] }[] = [
  { photo: "set", paths: ["/sessions", "/tournaments", "/segna", "/trova"] },
  { photo: "rally", paths: ["/players", "/settimana", "/stagione", "/bagni"] },
  { photo: "feet", paths: ["/profile"] },
  // Scopri: a high five at the net, the partner you find here.
  { photo: "pair", paths: ["/scopri"] },
]
const NO_PHOTO = ["/messaggi", "/admin"]
// Padel (the Beach/Padel switch on Partite and Scopri): a padel court instead of the sand.
const PADEL_PHOTOS: { photo: string; paths: string[] }[] = [
  { photo: "padel-set", paths: ["/sessions"] },
  { photo: "padel-pair", paths: ["/scopri"] },
]

/** The sport from the cookie, re-read when the switch fires; the server render is always beach. */
function subscribe(cb: () => void) {
  window.addEventListener(SPORT_EVENT, cb)
  return () => window.removeEventListener(SPORT_EVENT, cb)
}
function useSport(): Sport {
  return useSyncExternalStore(subscribe, () => sportFromCookieString(document.cookie), () => "BEACH")
}

function photoFor(pathname: string, sport: Sport) {
  const list = sport === "PADEL" ? [...PADEL_PHOTOS, ...PHOTOS] : PHOTOS
  const area = list.find(({ paths }) => paths.some((p) => pathname === p || pathname.startsWith(`${p}/`)))
  return area?.photo ?? "group"
}

export function PagePhoto() {
  const pathname = usePathname()
  const sport = useSport()
  if (NO_PHOTO.some((p) => pathname === p || pathname.startsWith(`${p}/`))) return null
  const photo = photoFor(pathname, sport)
  return (
    <ViewTransition key={photo} enter="photo" exit="photo" default="none">
    <div aria-hidden="true" className="page-photo pointer-events-none absolute inset-x-0 top-0 z-0 mx-auto md:max-w-[560px]">
      {/* eslint-disable-next-line @next/next/no-img-element -- decorative, already sized and compressed */}
      <img src={`/bg/${photo}.webp`} alt="" decoding="async" fetchPriority="high" className="page-photo__img" />
    </div>
    </ViewTransition>
  )
}
