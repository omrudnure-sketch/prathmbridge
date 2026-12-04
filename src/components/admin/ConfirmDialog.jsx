import { useRef } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { AlertCircle, AlertTriangle, Loader2, X } from 'lucide-react'
import { useDialogA11y } from '../../hooks/useDialogA11y'
import { Button } from '../ui/Button'

export function ConfirmDialog({
  open,
  title,
  description,
  errorMessage = '',
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
  isProcessing = false,
  onConfirm,
  onCancel,
}) {
  const prefersReducedMotion = useReducedMotion()
  const dialogPanelRef = useRef(null)

  useDialogA11y({
    isOpen: open,
    containerRef: dialogPanelRef,
    onClose: () => {
      if (!isProcessing) onCancel?.()
    },
  })

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-dialog-title"
          aria-describedby="confirm-dialog-description"
        >
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={() => !isProcessing && onCancel?.()}
            className="fixed inset-0 bg-[#111318]/45 backdrop-blur-xs"
          />

          <motion.div
            ref={dialogPanelRef}
            tabIndex={-1}
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, scale: 0.96, y: 8 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.18, ease: [0.22, 1, 0.36, 1] }
            }
            style={{ boxShadow: 'var(--pb-card-shadow)' }}
            className="relative z-10 max-h-[90vh] w-full max-w-md overflow-y-auto rounded-[24px] border border-[var(--pb-border)] bg-[var(--pb-card)] p-6 shadow-xl"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex min-w-0 items-start gap-3.5">
                <span
                  className={
                    variant === 'danger'
                      ? 'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-rose-200 bg-rose-50 text-rose-600'
                      : 'inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--pb-brand-border)] bg-[var(--pb-brand-tint)] text-[var(--pb-brand-text)]'
                  }
                >
                  <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <h2
                    id="confirm-dialog-title"
                    className="break-words font-display text-lg font-semibold tracking-[-0.02em] text-[var(--pb-ink)]"
                  >
                    {title}
                  </h2>
                  <p
                    id="confirm-dialog-description"
                    className="mt-1.5 break-words text-sm leading-relaxed text-[var(--pb-muted)]"
                  >
                    {description}
                  </p>
                </div>
              </div>

              <button
                type="button"
                disabled={isProcessing}
                onClick={onCancel}
                aria-label="Close dialog"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[var(--pb-muted-soft)] hover:bg-[var(--pb-card-subtle)] hover:text-[var(--pb-ink)] disabled:opacity-50 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" aria-hidden="true" />
                <span className="min-w-0 break-words">{errorMessage}</span>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--pb-border)] pt-4">
              <Button
                type="button"
                disabled={isProcessing}
                onClick={onCancel}
                variant="secondary"
                size="sm"
                className="rounded-full"
              >
                {cancelLabel}
              </Button>
              <button
                type="button"
                disabled={isProcessing}
                onClick={onConfirm}
                className={
                  variant === 'danger'
                    ? 'inline-flex items-center gap-2 rounded-full bg-[#DC2626] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#B91C1C] disabled:opacity-60 cursor-pointer'
                    : 'inline-flex items-center gap-2 rounded-full bg-[var(--pb-brand)] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[var(--pb-brand-hover)] disabled:opacity-60 cursor-pointer'
                }
              >
                {isProcessing && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                <span>{confirmLabel}</span>
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  )
}
