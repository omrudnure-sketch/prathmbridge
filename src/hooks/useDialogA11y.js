import { useEffect, useRef } from 'react'

let activeScrollLocks = 0
let previousBodyOverflow = ''

function getFocusableElements(container) {
  if (!container) return []
  return Array.from(
    container.querySelectorAll(
      'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
    )
  ).filter((el) => !el.hasAttribute('disabled') && el.getAttribute('aria-hidden') !== 'true')
}

/**
 * Provides Escape closing, initial focus placement, focus trapping, focus restoration,
 * and nested-safe body scroll locking for modal dialogs and mobile drawers.
 */
export function useDialogA11y({ isOpen, containerRef, onClose, lockScroll = true }) {
  const previousFocusRef = useRef(null)
  const onCloseRef = useRef(onClose)

  useEffect(() => {
    onCloseRef.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!isOpen || typeof document === 'undefined') return undefined

    previousFocusRef.current = document.activeElement
    const container = containerRef.current

    if (lockScroll) {
      if (activeScrollLocks === 0) {
        previousBodyOverflow = document.body.style.overflow
        document.body.style.overflow = 'hidden'
      }
      activeScrollLocks += 1
    }

    const focusFrame = requestAnimationFrame(() => {
      const target = containerRef.current || container
      if (!target) return
      const focusables = getFocusableElements(target)
      if (focusables.length > 0) {
        focusables[0].focus({ preventScroll: true })
      } else {
        target.focus({ preventScroll: true })
      }
    })

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopImmediatePropagation()
        onCloseRef.current?.()
        return
      }

      if (event.key !== 'Tab') return
      const target = containerRef.current
      if (!target) return

      const focusables = getFocusableElements(target)
      if (focusables.length === 0) {
        event.preventDefault()
        target.focus()
        return
      }

      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      const active = document.activeElement

      if (event.shiftKey) {
        if (active === first || !target.contains(active)) {
          event.preventDefault()
          last.focus()
        }
      } else if (active === last || !target.contains(active)) {
        event.preventDefault()
        first.focus()
      }
    }

    window.addEventListener('keydown', handleKeyDown, true)

    return () => {
      cancelAnimationFrame(focusFrame)
      window.removeEventListener('keydown', handleKeyDown, true)

      if (lockScroll) {
        activeScrollLocks = Math.max(0, activeScrollLocks - 1)
        if (activeScrollLocks === 0) {
          document.body.style.overflow = previousBodyOverflow
        }
      }

      const prev = previousFocusRef.current
      if (prev && typeof prev.focus === 'function' && document.contains(prev)) {
        prev.focus({ preventScroll: true })
      }
    }
  }, [isOpen, containerRef, lockScroll])
}
