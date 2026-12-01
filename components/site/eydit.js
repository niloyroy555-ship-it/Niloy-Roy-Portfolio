'use client'

import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import useEmblaCarousel from 'embla-carousel-react'
import { ChevronLeft, ChevronRight, Play, X } from 'lucide-react'
import { films, instagramReels, verticalEdits } from '@/lib/eydit-films'
import { useCoarsePointer } from '@/hooks/use-coarse-pointer'
import { Reveal, TextReveal } from './reveal'
import AutoVideo, { setAutoVideoGroupSuspended } from './auto-video'

const mediaPath = '/works/eydit/'

function FilmCard({ film, onPlay, large = false, className = '' }) {
  return (
    <button
      type="button"
      onClick={() => onPlay(film)}
      aria-label={`Play ${film.title}, ${film.duration}`}
      aria-haspopup="dialog"
      data-cursor="open"
      data-cursor-label="Play"
      className={`group relative isolate block w-full overflow-hidden rounded-2xl bg-black text-left text-white ring-1 ring-inset ring-white/10 focus-visible:outline-brand sm:rounded-3xl ${className}`}
    >
      {/* Short muted preview that plays while the card is on screen; the
          poster frame is what shows until it loads. */}
      <AutoVideo src={mediaPath + 'previews/' + film.id + '.mp4'} poster={mediaPath + film.id + '.webp'} preload="auto"
        className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 ease-out motion-safe:group-hover:scale-105" />
      <span className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/10 to-transparent" />
      <span className="absolute right-3 top-3 rounded-full bg-black/60 px-2.5 py-1 font-mono text-xs tabular-nums">{film.duration}</span>
      <span className={`absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 ${large ? 'p-5 sm:p-8' : 'p-3 sm:p-4'}`}>
        <span className="min-w-0">
          <span className="block text-xs font-medium text-white/85 sm:text-sm">{film.kind}</span>
          <span className={`mt-1 block font-semibold leading-tight tracking-tight ${large ? 'text-3xl md:text-5xl' : 'text-lg lg:text-2xl'}`}>{film.title}</span>
        </span>
        <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full border border-white/50 bg-black/35 transition-colors group-hover:bg-white group-hover:text-black ${large ? 'h-11 w-11' : 'h-8 w-8'}`}>
          <Play size={large ? 18 : 13} fill="currentColor" />
        </span>
      </span>
    </button>
  )
}

function ReelShelf({ title, items, onPlay }) {
  const coarse = useCoarsePointer()
  const [viewport, api] = useEmblaCarousel({ align: 'start', slidesToScroll: 'auto', duration: coarse ? 0 : 25 })
  const [edges, setEdges] = useState({ prev: false, next: true })
  useEffect(() => {
    if (!api) return
    const sync = () => setEdges({ prev: api.canScrollPrev(), next: api.canScrollNext() })
    sync()
    api.on('select', sync).on('reInit', sync)
    return () => { api.off('select', sync).off('reInit', sync) }
  }, [api])

  return (
    <Reveal className="mt-9 md:mt-12">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h3 className="text-xl font-semibold tracking-tight text-fg md:text-2xl">{title}</h3>
        <div className="flex gap-2">
          <button type="button" aria-label={`Previous reels in ${title}`} disabled={!edges.prev} onClick={() => api?.scrollPrev()}
            className="grid h-11 w-11 place-items-center rounded-full glass-chip text-fg disabled:opacity-30"><ChevronLeft size={18} /></button>
          <button type="button" aria-label={`Next reels in ${title}`} disabled={!edges.next} onClick={() => api?.scrollNext()}
            className="grid h-11 w-11 place-items-center rounded-full glass-chip text-fg disabled:opacity-30"><ChevronRight size={18} /></button>
        </div>
      </div>
      <div ref={viewport} className="overflow-hidden rounded-2xl" role="region" aria-label={title}>
        <div className="-ml-3 flex touch-pan-y sm:-ml-4">
          {items.map((film) => (
            <div key={film.id} className="min-w-0 flex-[0_0_60%] pl-3 sm:flex-[0_0_32%] sm:pl-4 lg:flex-[0_0_21%]">
              <FilmCard film={film} onPlay={onPlay} className="aspect-[3/4]" />
            </div>
          ))}
        </div>
      </div>
    </Reveal>
  )
}

export default function Eydit({ onPlayerChange }) {
  const [selected, setSelected] = useState(null)
  const dialog = useRef(null)
  const trigger = useRef(null)

  const play = (film) => {
    trigger.current = document.activeElement
    // Mount the controls before showModal moves keyboard focus into the player.
    flushSync(() => {
      setSelected(film)
      onPlayerChange(true)
    })
    dialog.current.showModal()
    window.__lenis?.stop()
    setAutoVideoGroupSuspended('page', true)
    window.history.pushState({ eyditFilm: film.id }, '')
  }

  const closed = () => {
    setSelected(null)
    onPlayerChange(false)
    window.__lenis?.start()
    setAutoVideoGroupSuspended('page', false)
    trigger.current?.focus({ preventScroll: true })
    if (window.history.state?.eyditFilm) window.history.back()
  }

  useEffect(() => {
    const back = () => { if (dialog.current?.open) dialog.current.close() }
    window.addEventListener('popstate', back)
    return () => window.removeEventListener('popstate', back)
  }, [])

  return (
    <section id="eydit" aria-labelledby="eydit-title" className="relative mx-auto max-w-7xl scroll-mt-24 px-5 py-24 md:px-8 lg:py-32">
      <div className="mb-8 flex flex-col gap-4 md:mb-10 md:flex-row md:items-end md:justify-between">
        <div>
          <Reveal className="mb-4 text-sm font-medium text-brand">Founding Video Editor · 2026</Reveal>
          <h2 id="eydit-title" className="text-4xl font-semibold leading-tight tracking-tight text-fg lg:text-6xl">
            <TextReveal text="Edited at" />{' '}<TextReveal text="Eydit." wordClass="text-gradient" delay={0.12} />
          </h2>
        </div>
        <Reveal delay={0.1} className="max-w-xs text-base font-light leading-relaxed text-fg/70 md:text-right">
          Concept films, creator stories and hands-on AI walkthroughs.
        </Reveal>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-[2fr_1fr] md:grid-rows-2 md:gap-4">
        {films.map((film, index) => (
          <Reveal key={film.id} delay={index * 0.06} className={index === 0 ? 'col-span-2 md:col-span-1 md:row-span-2' : ''}>
            <FilmCard film={film} onPlay={play} large={index === 0}
              className={index === 0 ? 'aspect-[16/10] h-full' : 'aspect-square md:aspect-auto md:h-full'} />
          </Reveal>
        ))}
      </div>

      <ReelShelf title="Vertical edits" items={verticalEdits} onPlay={play} />
      <ReelShelf title="Eydit on Instagram" items={instagramReels} onPlay={play} />

      <dialog ref={dialog} onClose={closed} aria-labelledby="eydit-player-title" data-lenis-prevent
        onClick={(event) => { if (event.target === dialog.current) dialog.current.close() }}
        className="eydit-player m-auto w-[94vw] max-w-4xl overflow-visible rounded-3xl bg-transparent p-0 text-fg">
        {selected && (
          <div className="overflow-hidden rounded-3xl border border-white/15 bg-base shadow-2xl">
            <div className="flex items-center justify-between gap-4 px-5 py-3">
              <div>
                <p className="text-sm text-fg/65">{selected.kind} · Eydit</p>
                <h3 id="eydit-player-title" className="text-xl font-semibold">{selected.title}</h3>
              </div>
              <button type="button" aria-label="Close film" onClick={() => dialog.current.close()} className="grid h-11 w-11 place-items-center rounded-full glass-chip"><X size={20} /></button>
            </div>
            <video key={selected.id} src={mediaPath + selected.id + '.mp4'} poster={mediaPath + selected.id + '.webp'}
              aria-label={selected.title} autoPlay controls playsInline preload="metadata"
              className="block max-h-[72dvh] w-full bg-black object-contain" />
          </div>
        )}
      </dialog>
    </section>
  )
}
