import { useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { X } from 'lucide-react'
import { useDialogA11y } from '../../hooks/useDialogA11y'
import { EventDetailContent } from '../events/EventDetailContent'
import { Button } from '../ui/Button'

export function EventPreviewModal({ open, event, onClose }) {
  const prefersReducedMotion = useReducedMotion()
  const modalRef = useRef(null)
  const [isLightboxOpen, setIsLightboxOpen] = useState(false)

  useDialogA11y({
    isOpen: open && Boolean(event) && !isLightboxOpen,
    containerRef: modalRef,
    onClose,
  })

  return (
    <AnimatePresence>
      {open && event && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Preview ${event.title || 'Event'}`}
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={onClose}
            className="fixed inset-0 bg-[#111318]/55 backdrop-blur-xs"
          />

          <motion.div
            ref={modalRef}
            tabIndex={-1}
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.98, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.98, y: 8 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
            }
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 flex max-h-[92vh] w-full max-w-6xl flex-col overflow-hidden rounded-[28px] border border-[var(--pb-border)] bg-[var(--pb-canvas)] shadow-2xl"
          >
            <div className="flex items-center justify-between gap-4 border-b border-[var(--pb-border)] bg-[var(--pb-card)] px-5 py-4 sm:px-7">
              <div className="min-w-0">
                <p className="truncate font-display text-sm font-semibold text-[var(--pb-ink)]">
                  Event Preview: {event.title || 'Untitled Event'}
                </p>
                <p className="truncate text-xs text-[var(--pb-muted)]">
                  Public route preview (/events/{event.slug || 'slug'})
                </p>
              </div>
              <Button
                type="button"
                onClick={onClose}
                aria-label="Close event preview"
                variant="secondary"
                size="sm"
                className="shrink-0 rounded-full"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Close</span>
              </Button>
            </div>

            <div className="overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
              <EventDetailContent
                event={event}
                isAdminPreview={true}
                onLightboxOpenChange={setIsLightboxOpen}
              />
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
