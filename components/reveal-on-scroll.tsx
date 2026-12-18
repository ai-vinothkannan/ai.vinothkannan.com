"use client"

import { useEffect } from "react"

/**
 * Marks each `data-reveal` element as visible the first time it enters the
 * screen. The fade itself lives in globals.css.
 */
export function RevealOnScroll() {
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue
          entry.target.setAttribute("data-visible", "")
          observer.unobserve(entry.target)
        }
      },
      { rootMargin: "0px 0px -40px 0px" }
    )
    document
      .querySelectorAll("[data-reveal]:not([data-visible])")
      .forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [])

  return null
}
