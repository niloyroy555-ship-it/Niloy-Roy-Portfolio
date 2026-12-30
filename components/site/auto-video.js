'use client'

import { useEffect, useRef, useState } from 'react'

// Scroll-driven video playback.
//
// A video here only downloads once it is close to the viewport, plays while
// it is on screen, and pauses the moment it scrolls away. At most MAX_PLAYING
// videos decode at the same time (the ones most visible win), which is what
// keeps a phone's decoder and battery happy while a page is full of clips.
//
// Videos belong to a `group`. A full-screen overlay (project modal, film
// player) suspends the "page" group so nothing keeps decoding behind it.

const MAX_PLAYING = 3

const registry = new Set() // every mounted handle
const playing = new Set() // handles currently playing
const suspended = new Set() // suspended groups

function rebalance() {
  if (typeof document === 'undefined') return
  const hidden = document.visibilityState !== 'visible'
  const want = hidden
    ? []
    : [...registry]
        .filter((h) => h.visible && !suspended.has(h.group))
        .sort((a, b) => b.ratio - a.ratio)
        .slice(0, MAX_PLAYING)
  const target = new Set(want)

  for (const h of [...playing]) {
    if (!target.has(h)) {
      h.el.pause()
      playing.delete(h)
    }
  }
  for (const h of target) {
    if (playing.has(h)) continue
    playing.add(h)
    const p = h.el.play()
    // Autoplay can be refused (iOS Low Power Mode, data saver). The poster
    // simply stays on screen, nothing breaks.
    if (p && p.catch) p.catch(() => playing.delete(h))
  }
}

export function setAutoVideoGroupSuspended(group, isSuspended) {
  if (isSuspended) suspended.add(group)
  else suspended.delete(group)
  rebalance()
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', rebalance)
}

export default function AutoVideo({
  src,
  poster,
  className = '',
  style,
  group = 'page',
  preload = 'metadata',
  controls = false,
  autoPlay = true,
  defaultMuted = true,
  immediate = false,
  ...rest
}) {
  const ref = useRef(null)
  const [armed, setArmed] = useState(immediate)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    // Only force mute before play() when autoplaying silently (e.g. hero/grid
    // previews). Modal gallery videos with controls let users play audio.
    if (defaultMuted) {
      el.muted = true
      el.defaultMuted = true
    }

    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const handle = { el, group, visible: false, ratio: 0 }
    if (autoPlay) registry.add(handle)

    // 1) start downloading shortly before the clip scrolls into view
    const near = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          setArmed(true)
          near.disconnect()
        }
      },
      { rootMargin: '400px 0px' }
    )
    near.observe(el)

    // 2) play only while a good part of it is actually visible
    const view = new IntersectionObserver(
      ([entry]) => {
        if (!autoPlay) return
        const bigEnough =
          entry.intersectionRatio >= 0.4 || entry.intersectionRect.height >= window.innerHeight * 0.4
        handle.visible = !reduce && entry.isIntersecting && bigEnough
        handle.ratio = entry.intersectionRatio
        rebalance()
      },
      { threshold: [0, 0.2, 0.4, 0.6, 0.8, 1] }
    )
    view.observe(el)

    return () => {
      near.disconnect()
      view.disconnect()
      registry.delete(handle)
      playing.delete(handle)
      rebalance()
    }
  }, [group, autoPlay, defaultMuted])

  // The clip may already be on screen by the time its src is attached;
  // play() before that point is rejected, so try again once it is set.
  useEffect(() => {
    if (armed && autoPlay) rebalance()
  }, [armed, autoPlay])

  return (
    <video
      ref={ref}
      src={armed ? src : undefined}
      poster={poster}
      muted={defaultMuted}
      loop
      playsInline
      preload={armed ? preload : 'none'}
      controls={controls}
      disablePictureInPicture
      aria-hidden={controls ? undefined : true}
      className={className}
      style={{ transform: 'translateZ(0)', backfaceVisibility: 'hidden', ...style }}
      {...rest}
    />
  )
}
