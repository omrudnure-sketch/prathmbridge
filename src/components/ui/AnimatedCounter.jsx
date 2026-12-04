import { useEffect, useRef, useState } from 'react'
import { useInView, useReducedMotion } from 'framer-motion'

/**
 * Renders animated numbers ONLY when verified numeric values are provided.
 */
export function AnimatedCounter({ value, suffix = '', prefix = '' }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, amount: 0.35 })
  const prefersReducedMotion = useReducedMotion()
  const numericValue = typeof value === 'number' ? value : 0
  const [display, setDisplay] = useState(numericValue)
  const hasAnimatedRef = useRef(false)

  useEffect(() => {
    if (!inView || prefersReducedMotion || typeof value !== 'number' || hasAnimatedRef.current) {
      return undefined
    }
    hasAnimatedRef.current = true

    const duration = 800
    const startTime = performance.now()
    let frameId

    const tick = (now) => {
      const elapsed = Math.min((now - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - elapsed, 3)
      setDisplay(Math.round(numericValue * eased))
      if (elapsed < 1) {
        frameId = requestAnimationFrame(tick)
      }
    }

    frameId = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frameId)
  }, [inView, numericValue, value, prefersReducedMotion])

  const shownValue = prefersReducedMotion ? numericValue : display

  return (
    <span ref={ref} aria-label={`${prefix}${numericValue}${suffix}`} className="tabular-nums">
      {prefix}
      {shownValue}
      {suffix}
    </span>
  )
}
