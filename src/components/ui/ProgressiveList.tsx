"use client"

import { useEffect, useRef, useState } from "react"

/** How far each list was opened, so going back finds the same rows (and scroll) again. */
const opened = new Map<string, number>()

/**
 * A long list that puts on the page only what you are about to see: the first
 * rows, then more as you get near the end. Hundreds of rows at once made
 * opening the page and typing in its search slow on phones.
 */
export function ProgressiveList<T>({
  id,
  items,
  step = 30,
  children,
}: {
  /** Unique per list; change it (e.g. with the search text) to start again from the top. */
  id: string
  items: T[]
  step?: number
  children: (item: T, index: number) => React.ReactNode
}) {
  return <Rows key={id} id={id} items={items} step={step} render={children} />
}

function Rows<T>({ id, items, step, render }: { id: string; items: T[]; step: number; render: (item: T, index: number) => React.ReactNode }) {
  const [count, setCount] = useState(() => opened.get(id) ?? step)
  const end = useRef<HTMLDivElement>(null)
  const more = count < items.length

  useEffect(() => {
    opened.set(id, count)
    const el = end.current
    if (!more || !el) return
    const io = new IntersectionObserver((es) => es.some((e) => e.isIntersecting) && setCount((c) => c + step), { rootMargin: "1000px 0px" })
    io.observe(el)
    return () => io.disconnect()
  }, [id, count, more, step])

  return (
    <>
      {items.slice(0, count).map(render)}
      {more && <div ref={end} aria-hidden="true" className="h-px" />}
    </>
  )
}
