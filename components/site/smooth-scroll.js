'use client'

import { useEffect } from 'react'
import Lenis from 'lenis'

export default function SmoothScroll({ children }) {
  useEffect(() => {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    // Phones/tablets: leave scrolling to the browser. Native momentum scroll
    // runs off the main thread; Lenis' touch sync re-implements it in JS and
    // is the main reason a page feels laggy under a finger.
    const touch = window.matchMedia('(hover: none) and (pointer: coarse)').matches

    if (reduce || touch) return

    const lenis = new Lenis({
      lerp: 0.09,
      smoothWheel: true,
      wheelMultiplier: 1,
    })
    window.__lenis = lenis

    let rafId
    let running = true
    const raf = (time) => {
      if (running) lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }
    rafId = requestAnimationFrame(raf)

    const onVisibilityChange = () => {
      running = document.visibilityState === 'visible'
      if (running) lenis.start()
      else lenis.stop()
    }
    document.addEventListener('visibilitychange', onVisibilityChange)

    return () => {
      cancelAnimationFrame(rafId)
      document.removeEventListener('visibilitychange', onVisibilityChange)
      lenis.destroy()
      window.__lenis = null
    }
  }, [])

  return children
}

export function scrollToId(id) {
  const el = typeof id === 'string' && id.startsWith('#') ? document.querySelector(id) : id
  if (!el) return
  const offset = -84 // account for the fixed nav height
  if (window.__lenis) {
    window.__lenis.scrollTo(el, { offset, duration: 1.2 })
  } else {
    const top = el.getBoundingClientRect().top + window.scrollY + offset
    window.scrollTo({ top, behavior: 'smooth' })
  }
}
