import { useEffect, useState } from 'react'
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring } from 'framer-motion'
import { Navbar } from './Navbar'
import { Footer } from './Footer'
import { ScrollProgressBar } from '../ui/PageTransition'

export function MainLayout({ children }) {
  const prefersReducedMotion = useReducedMotion()
  const [hasFinePointer, setHasFinePointer] = useState(false)

  const rawX = useMotionValue(-999)
  const rawY = useMotionValue(-999)
  const cursorOpacity = useMotionValue(0)

  const cursorX = useSpring(rawX, { stiffness: 280, damping: 28, mass: 0.35 })
  const cursorY = useSpring(rawY, { stiffness: 280, damping: 28, mass: 0.35 })
  const smoothOpacity = useSpring(cursorOpacity, { stiffness: 220, damping: 26 })

  const dotMask = useMotionTemplate`radial-gradient(240px circle at ${cursorX}px ${cursorY}px, black 0%, transparent 100%)`
  const glowWash = useMotionTemplate`radial-gradient(380px circle at ${cursorX}px ${cursorY}px, rgba(56, 189, 248, 0.08), transparent 74%)`

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return undefined
    const media = window.matchMedia('(hover: hover) and (pointer: fine)')
    const syncPointerCapability = () => setHasFinePointer(Boolean(media.matches))
    syncPointerCapability()
    media.addEventListener?.('change', syncPointerCapability)
    return () => media.removeEventListener?.('change', syncPointerCapability)
  }, [])

  const showSpotlight = hasFinePointer && !prefersReducedMotion

  useEffect(() => {
    if (!showSpotlight || typeof window === 'undefined') return undefined

    const handlePointerMove = (event) => {
      if (event.pointerType === 'touch') return
      rawX.set(event.clientX)
      rawY.set(event.clientY)
      cursorOpacity.set(1)
    }

    const handlePointerLeave = () => {
      cursorOpacity.set(0)
    }

    window.addEventListener('pointermove', handlePointerMove, { passive: true })
    document.addEventListener('pointerleave', handlePointerLeave)
    return () => {
      window.removeEventListener('pointermove', handlePointerMove)
      document.removeEventListener('pointerleave', handlePointerLeave)
    }
  }, [showSpotlight, rawX, rawY, cursorOpacity])

  return (
    <div className="relative flex min-h-screen flex-col bg-[var(--pb-canvas)] text-[var(--pb-ink)] transition-colors duration-500">
      <div
        aria-hidden="true"
        className="bg-dotted-canvas pointer-events-none fixed inset-0 z-0 transform-gpu"
      />
      {showSpotlight && (
        <>
          <motion.div
            aria-hidden="true"
            style={{
              opacity: smoothOpacity,
              maskImage: dotMask,
              WebkitMaskImage: dotMask,
            }}
            className="bg-dotted-canvas-highlight pointer-events-none fixed inset-0 z-0 transform-gpu"
          />
          <motion.div
            aria-hidden="true"
            style={{
              opacity: smoothOpacity,
              background: glowWash,
            }}
            className="pointer-events-none fixed inset-0 z-0 transform-gpu"
          />
        </>
      )}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-full focus:bg-[var(--pb-brand)] focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to main content
      </a>
      <ScrollProgressBar />
      <Navbar />
      <main id="main-content" className="relative z-10 flex-1">
        {children}
      </main>
      <Footer />
    </div>
  )
}
