"use client"

import { useEffect, useState } from "react"

/** False until the page has settled: for work that must not compete with opening it (e.g. prefetching other tabs). */
export function useWhenIdle(delayMs = 1200): boolean {
  const [idle, setIdle] = useState(false)
  useEffect(() => {
    const t = window.setTimeout(() => setIdle(true), delayMs)
    return () => window.clearTimeout(t)
  }, [delayMs])
  return idle
}
