'use client'

import { useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X } from 'lucide-react'
import RevealMedia from './reveal-media'
import { setAutoVideoGroupSuspended } from './auto-video'
import { useCoarsePointer } from '@/hooks/use-coarse-pointer'

const ease = [0.22, 1, 0.36, 1]

function GalleryItem({ src, i }) {
  const isVideo = src.endsWith('.mp4')
  const poster = isVideo ? src.replace('/motion/', '/motion/posters/').replace('.mp4', '.jpg') : undefined
  // Plain translucent tile instead of `glass-chip`: dozens of backdrop-filter
  // layers in one scrolling list is very expensive on a phone GPU.
  if (isVideo) {
    return (
      <div className="mx-auto aspect-[9/16] w-full max-w-[320px] overflow-hidden rounded-3xl bg-black ring-1 ring-inset ring-white/10">
        <RevealMedia
          type="video"
          src={src}
          poster={poster}
          delay={(i % 2) * 0.08}
          className="h-full w-full object-contain"
          videoProps={{ controls: true, group: 'modal', autoPlay: false, defaultMuted: false }}
        />
      </div>
    )
  }
  return (
    <div className="overflow-hidden rounded-3xl bg-white/[0.04] ring-1 ring-inset ring-white/10">
      <RevealMedia
        type="image"
        src={src}
        delay={(i % 2) * 0.08}
        className="h-full w-full object-cover transition-transform duration-700 hover:scale-105"
      />
    </div>
  )
}

// Case studies can hold 60-130 images. Mounting them all at once makes the
// modal slow to open and heavy to scroll, so they are added in batches as the
// visitor nears the end of what is already on screen.
const GALLERY_BATCH = 12

function Gallery({ items }) {
  const [count, setCount] = useState(GALLERY_BATCH)
  const sentinel = useRef(null)

  useEffect(() => {
    const el = sentinel.current
    if (!el || count >= items.length) return
    const io = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) setCount((c) => Math.min(items.length, c + GALLERY_BATCH)) },
      { rootMargin: '800px 0px' }
    )
    io.observe(el)
    return () => io.disconnect()
  }, [count, items.length])

  const isVideoGallery = items.length > 0 && items.every((s) => s.endsWith('.mp4'))

  return (
    <>
      <div className={isVideoGallery ? 'grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3' : 'grid grid-cols-1 gap-4 sm:grid-cols-2'}>
        {items.slice(0, count).map((src, i) => (
          <GalleryItem key={src + i} src={src} i={i} />
        ))}
      </div>
      {count < items.length && <div ref={sentinel} aria-hidden className="h-px w-full" />}
    </>
  )
}

function Meta({ label, items }) {
  if (!items || items.length === 0) return null
  return (
    <div>
      <p className="mb-3 text-xs uppercase tracking-[0.25em] text-fg/40">{label}</p>
      <div className="flex flex-wrap gap-2">
        {items.map((s) => (
          <span key={s} className="rounded-full glass-chip px-3 py-1.5 text-sm font-light text-fg/80">{s}</span>
        ))}
      </div>
    </div>
  )
}

export default function ProjectModal({ project, onClose }) {
  const coarse = useCoarsePointer()
  const pushedRef = useRef(false)

  useEffect(() => {
    if (!project) return

    document.body.style.overflow = 'hidden'
    if (window.__lenis) window.__lenis.stop()
    // Nothing behind the overlay should keep decoding video.
    setAutoVideoGroupSuspended('page', true)

    // Push a history entry the moment a case study opens, so Android's
    // hardware/gesture back button closes this modal and returns to the
    // Selected Work grid — instead of navigating away from the page
    // entirely, which is what happened with no history entry to "undo".
    window.history.pushState({ projectModal: project.id }, '')
    pushedRef.current = true

    const onPopState = () => {
      pushedRef.current = false
      onClose()
    }
    const onKey = (e) => { if (e.key === 'Escape') onClose() }

    window.addEventListener('popstate', onPopState)
    window.addEventListener('keydown', onKey)

    return () => {
      document.body.style.overflow = ''
      if (window.__lenis) window.__lenis.start()
      setAutoVideoGroupSuspended('page', false)
      window.removeEventListener('popstate', onPopState)
      window.removeEventListener('keydown', onKey)
      // Closed via the X button / backdrop tap / Escape rather than the
      // back button — undo the history entry we pushed so it doesn't
      // leave a dead entry the visitor has to click back through later.
      if (pushedRef.current) {
        pushedRef.current = false
        window.history.back()
      }
    }
  }, [project, onClose])

  const heroIsVideo = project && project.type === 'video'
  const heroStyle = { objectPosition: project?.modalCoverPosition || project?.coverPosition || 'center' }
  const extraHeroVideos = heroIsVideo
    ? (project?.gallery || []).filter((s) => s.endsWith('.mp4') && s !== project.cover).slice(0, 2)
    : []
  const leftHeroVideo = extraHeroVideos[0]
  const rightHeroVideo = extraHeroVideos[1]

  return (
    <AnimatePresence mode="wait">
      {project && (
        <motion.div
          className="fixed inset-0 z-[90] overflow-y-auto"
          data-lenis-prevent
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.35 }}
        >
          {/* Backdrop */}
          <motion.div
            className={`absolute inset-0 ${coarse ? 'bg-base/95' : 'bg-base/75'}`}
            style={coarse ? undefined : { backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)' }}
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35 }}
          />
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            transition={{ duration: 0.4, ease }}
            className="relative mx-auto my-6 w-[94%] max-w-5xl overflow-hidden rounded-[2rem] glass-panel lg:my-12 lg:rounded-[2.5rem]"
            style={{ willChange: 'transform, opacity' }}
          >
            <button
              onClick={onClose}
              data-cursor="link"
              className="absolute right-4 top-4 z-10 grid h-11 w-11 place-items-center rounded-full glass-chip text-white transition-colors hover:bg-white/10"
              aria-label="Close"
            >
              <X size={20} />
            </button>

            {/* Hero media */}
            <div className={`relative w-full overflow-hidden ${heroIsVideo ? 'flex aspect-[16/9] max-h-[75vh] items-center justify-center bg-black' : 'aspect-[16/9]'}`}>
              {heroIsVideo ? (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={project.cover.replace('/motion/', '/motion/posters/').replace('.mp4', '.jpg')}
                    alt=""
                    aria-hidden
                    className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-30 blur-2xl"
                  />
                  <div className="relative z-[1] flex h-full w-full items-center justify-center gap-2 px-1 sm:gap-3">
                    {leftHeroVideo && (
                      <div className="hidden h-full aspect-[9/16] shrink-0 overflow-hidden opacity-85 transition-opacity hover:opacity-100 sm:block">
                        <RevealMedia
                          type="video"
                          src={leftHeroVideo}
                          poster={leftHeroVideo.replace('/motion/', '/motion/posters/').replace('.mp4', '.jpg')}
                          className="h-full w-full object-cover"
                          videoProps={{ group: 'modal', controls: false }}
                        />
                      </div>
                    )}
                    <div className="relative h-full aspect-[9/16] max-w-full shrink-0 overflow-hidden shadow-[0_0_40px_rgba(0,0,0,0.65)]">
                      <RevealMedia
                        type="video"
                        src={project.cover}
                        poster={project.cover.replace('/motion/', '/motion/posters/').replace('.mp4', '.jpg')}
                        className="h-full w-full object-contain"
                        videoProps={{ group: 'modal', controls: coarse }}
                      />
                    </div>
                    {rightHeroVideo && (
                      <div className="hidden h-full aspect-[9/16] shrink-0 overflow-hidden opacity-85 transition-opacity hover:opacity-100 sm:block">
                        <RevealMedia
                          type="video"
                          src={rightHeroVideo}
                          poster={rightHeroVideo.replace('/motion/', '/motion/posters/').replace('.mp4', '.jpg')}
                          className="h-full w-full object-cover"
                          videoProps={{ group: 'modal', controls: false }}
                        />
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <RevealMedia type="image" src={project.cover} alt={project.title} className="h-full w-full object-cover" style={heroStyle} />
              )}

              <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-32 bg-gradient-to-t from-black/75 via-black/30 to-transparent" />
              <div className="pointer-events-none absolute bottom-6 left-6 right-6 z-[3]" style={{ textShadow: '0 2px 16px rgba(0,0,0,0.55), 0 1px 4px rgba(0,0,0,0.5)' }}>
                <span className="mb-3 inline-block rounded-full glass-chip px-3 py-1 text-[11px] tracking-wide text-white/85">{project.category} · {project.year}</span>
                <h2 className="text-3xl font-semibold leading-tight tracking-tight text-white md:text-4xl lg:text-5xl">{project.title}</h2>
              </div>
            </div>

            <div className="space-y-12 p-6 md:p-8 lg:p-10">
              <div className="grid gap-8 md:grid-cols-[1.4fr_1fr] md:gap-8 lg:gap-10">
                <div>
                  <p className="mb-3 text-xs uppercase tracking-[0.25em] text-brand">Overview</p>
                  <p className="text-lg font-light leading-relaxed text-fg/75">{project.overview}</p>
                </div>
                <div className="space-y-6">
                  <Meta label="My Role" items={[project.role]} />
                  <Meta label="Software" items={project.software} />
                  <Meta label="AI Tools" items={project.aiTools} />
                </div>
              </div>

              {/* Process */}
              <div>
                <p className="mb-6 text-xs uppercase tracking-[0.25em] text-fg/40">Process</p>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {project.process.map((step, i) => (
                    <div key={i} className="rounded-3xl glass-chip p-5">
                      <span className="text-2xl font-semibold text-gradient">{String(i + 1).padStart(2, '0')}</span>
                      <h4 className="mt-3 font-medium text-fg">{step.t}</h4>
                      <p className="mt-1.5 text-sm font-light leading-relaxed text-fg/55">{step.d}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* Gallery */}
              <div>
                <p className="mb-6 text-xs uppercase tracking-[0.25em] text-fg/40">Gallery</p>
                <Gallery key={project.id} items={project.gallery} />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
