import { useId, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import { ChevronDown } from 'lucide-react'
import { PLACEMENTS_CONTENT } from '../../data/placements'
import { SectionHeading } from '../ui/SectionHeading'
import { Reveal } from '../ui/Reveal'
import { cn } from '../../utils/cn'

export function FaqSection() {
  const baseId = useId()
  const [openFaq, setOpenFaq] = useState(0)

  return (
    <section id="faq" className="px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <Reveal>
          <SectionHeading
            eyebrow="FAQ"
            title="Common Questions From Students"
            description="Clear, honest answers about tracks, projects, and career preparation."
            align="center"
          />
        </Reveal>

        <div className="mt-10 space-y-3">
          {PLACEMENTS_CONTENT.faqs.map((faq, index) => {
            const isOpen = openFaq === index
            const panelId = `${baseId}-faq-${index}`
            return (
              <div
                key={faq.question}
                style={{ boxShadow: 'var(--pb-card-shadow)' }}
                className={cn(
                  'overflow-hidden rounded-2xl border bg-[var(--pb-card)] transition-colors',
                  isOpen ? 'border-[var(--pb-brand-border)]' : 'border-[var(--pb-border)]'
                )}
              >
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={panelId}
                  onClick={() => setOpenFaq(isOpen ? -1 : index)}
                  className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left transition-colors hover:bg-[var(--pb-card-subtle)] cursor-pointer"
                >
                  <span className="font-display text-sm font-bold text-[var(--pb-ink)] sm:text-base">
                    {faq.question}
                  </span>
                  <ChevronDown
                    className={cn(
                      'h-5 w-5 shrink-0 text-[var(--pb-muted)] transition-transform duration-200',
                      isOpen && 'rotate-180 text-[var(--pb-brand-text)]'
                    )}
                    aria-hidden="true"
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <div id={panelId} className="border-t border-[var(--pb-border)] px-6 py-4 text-sm leading-relaxed text-[var(--pb-muted)]">
                        {faq.answer}
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
