import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { AnimatePresence, motion } from 'framer-motion'
import { ArrowRight, Menu, X } from 'lucide-react'
import { SITE_CONTENT } from '../../data/siteContent'
import { useDialogA11y } from '../../hooks/useDialogA11y'
import { cn } from '../../utils/cn'
import { BrandLogo } from './BrandLogo'
import { Button } from '../ui/Button'

export function Navbar() {
  const { pathname } = useLocation()
  const [scrolled, setScrolled] = useState(false)
  const [openForPath, setOpenForPath] = useState(null)
  const [hoveredPath, setHoveredPath] = useState(null)

  const navRef = useRef(null)
  const navGlowRef = useRef(null)
  const drawerRef = useRef(null)

  const mobileOpen = openForPath === pathname

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  useDialogA11y({
    isOpen: mobileOpen,
    containerRef: drawerRef,
    onClose: () => setOpenForPath(null),
  })

  const isRouteActive = (itemPath) => {
    const cleanCurrent = pathname === '/' ? '/' : pathname.replace(/\/+$/, '') || '/'
    const cleanItem = itemPath === '/' ? '/' : itemPath.replace(/\/+$/, '') || '/'
    if (cleanItem === '/') return cleanCurrent === '/'
    return cleanCurrent === cleanItem || cleanCurrent.startsWith(`${cleanItem}/`)
  }

  const activeNavItem = SITE_CONTENT.navigation.find((item) => isRouteActive(item.path))
  const pillTargetPath = hoveredPath || activeNavItem?.path || null

  const handleNavMouseMove = (event) => {
    const navEl = navRef.current
    const glowEl = navGlowRef.current
    if (!navEl || !glowEl) return
    const rect = navEl.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    glowEl.style.background = `radial-gradient(110px circle at ${x}px ${y}px, rgba(59, 130, 246, 0.16), transparent 72%)`
    glowEl.style.opacity = '1'
  }

  const handleNavMouseLeave = () => {
    setHoveredPath(null)
    if (navGlowRef.current) {
      navGlowRef.current.style.opacity = '0'
    }
  }

  const closeMobileMenu = () => setOpenForPath(null)

  return (
    <header
      style={{ backgroundColor: scrolled ? 'var(--pb-nav-glass)' : 'transparent' }}
      className={cn(
        'sticky top-0 z-40 w-full transition-all duration-300',
        scrolled ? 'backdrop-blur-md border-b border-[var(--pb-border)]' : 'border-b border-transparent'
      )}
    >
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        {/* Left Logo */}
        <Link
          to="/"
          className="shrink-0 rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--pb-brand-text)]"
          aria-label="PrathmBridge Home"
        >
          <BrandLogo />
        </Link>

        {/* Center Floating Pill Nav (lg+ avoids 768px-960px pill overflow cleanly) */}
        <nav
          ref={navRef}
          aria-label="Main navigation"
          onMouseMove={handleNavMouseMove}
          onMouseLeave={handleNavMouseLeave}
          className="glass-pill-track relative hidden items-center gap-0.5 overflow-hidden rounded-full px-1.5 py-1.5 lg:flex xl:gap-1 xl:px-2"
        >
          <span
            ref={navGlowRef}
            aria-hidden="true"
            style={{ opacity: 0 }}
            className="pointer-events-none absolute inset-0 transition-opacity duration-200"
          />

          {SITE_CONTENT.navigation.map((item) => {
            const active = isRouteActive(item.path)
            const hasGlassPill = pillTargetPath === item.path
            const isHighlighted = active || hoveredPath === item.path

            return (
              <Link
                key={item.path}
                to={item.path}
                aria-current={active ? 'page' : undefined}
                onMouseEnter={() => setHoveredPath(item.path)}
                onFocus={() => setHoveredPath(item.path)}
                onBlur={() => setHoveredPath(null)}
                className={cn(
                  'group relative z-10 inline-flex items-center whitespace-nowrap rounded-full py-1.5 font-medium transition-colors duration-200 lg:px-3 lg:text-[13px] xl:px-4 xl:text-sm',
                  isHighlighted
                    ? 'text-[var(--pb-ink)]'
                    : 'text-[var(--pb-muted)] hover:text-[var(--pb-ink)]'
                )}
              >
                {hasGlassPill && (
                  <motion.span
                    layoutId="nav-glass-pill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32, mass: 0.78 }}
                    className="glass-pill-capsule absolute inset-0 -z-10 rounded-full"
                  />
                )}
                <span className="transition-transform duration-200 group-hover:-translate-y-[1px]">
                  {item.label}
                </span>
              </Link>
            )
          })}
        </nav>

        {/* Right Pill CTA */}
        <div className="hidden shrink-0 items-center lg:flex">
          <Button
            to="/apply/"
            size="md"
            variant="primary"
            className="group rounded-full px-6"
          >
            Apply Now
            <ArrowRight
              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5"
              aria-hidden="true"
            />
          </Button>
        </div>

        {/* Mobile & Tablet Controls (< 1024px) */}
        <div className="flex items-center lg:hidden">
          <button
            type="button"
            onClick={() => setOpenForPath((prev) => (prev === pathname ? null : pathname))}
            aria-expanded={mobileOpen}
            aria-controls="mobile-navigation-drawer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-[var(--pb-border)] bg-[var(--pb-card)] text-[var(--pb-ink)] transition-colors hover:bg-[var(--pb-surface)] cursor-pointer"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Mobile & Tablet Drawer */}
      <AnimatePresence initial={false}>
        {mobileOpen && (
          <motion.div
            ref={drawerRef}
            id="mobile-navigation-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation menu"
            tabIndex={-1}
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="max-h-[calc(100dvh-5rem)] overflow-y-auto border-t border-[var(--pb-border)] bg-[var(--pb-canvas)] lg:hidden"
          >
            <div className="flex items-center justify-between border-b border-[var(--pb-border)] px-4 py-2.5">
              <span className="font-display text-xs font-semibold uppercase tracking-[0.12em] text-[var(--pb-muted)]">
                Menu
              </span>
              <button
                type="button"
                onClick={closeMobileMenu}
                aria-label="Close navigation menu"
                className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1.5 rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card)] px-3 text-xs font-medium text-[var(--pb-ink)] transition-colors hover:bg-[var(--pb-surface)] cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
                <span>Close</span>
              </button>
            </div>
            <nav aria-label="Mobile navigation" className="flex flex-col gap-1 px-4 py-4">
              {SITE_CONTENT.navigation.map((item, idx) => {
                const active = isRouteActive(item.path)
                return (
                  <motion.div
                    key={item.path}
                    initial={{ opacity: 0, x: -8 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ duration: 0.18, delay: idx * 0.03 }}
                  >
                    <Link
                      to={item.path}
                      onClick={closeMobileMenu}
                      aria-current={active ? 'page' : undefined}
                      className={cn(
                        'block rounded-2xl px-4 py-3 text-sm font-medium transition-colors',
                        active
                          ? 'bg-[var(--pb-brand-tint)] text-[var(--pb-brand-text)]'
                          : 'text-[var(--pb-muted)] hover:bg-[var(--pb-surface)] hover:text-[var(--pb-ink)]'
                      )}
                    >
                      {item.label}
                    </Link>
                  </motion.div>
                )
              })}
              <div className="mt-3 border-t border-[var(--pb-border)] pt-3">
                <Button
                  to="/apply/"
                  onClick={closeMobileMenu}
                  size="md"
                  variant="primary"
                  className="w-full rounded-full"
                >
                  Apply Now
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
