import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import {
  BookOpen,
  CalendarDays,
  ExternalLink,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  MessageSquare,
  Settings,
  ShieldCheck,
  X,
} from 'lucide-react'
import { BrandLogo } from '../layout/BrandLogo'
import { useAdminAuth } from '../../hooks/useAdminAuth'
import { useDialogA11y } from '../../hooks/useDialogA11y'
import { cn } from '../../utils/cn'

const ADMIN_NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'courses', label: 'Course Management', icon: BookOpen },
  { id: 'events', label: 'Manage Events', icon: CalendarDays },
  { id: 'placements', label: 'Placement Management', icon: GraduationCap },
  { id: 'enquiries', label: 'Student Enquiries', icon: MessageSquare },
  { id: 'settings', label: 'Account Settings', icon: Settings },
]

export function AdminLayout({
  activeTab,
  onSelectTab,
  onLogout,
  children,
}) {
  const { user } = useAdminAuth()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const mobileDrawerRef = useRef(null)
  const prefersReducedMotion = useReducedMotion()
  const signedInEmail = user?.email || ''

  useDialogA11y({
    isOpen: mobileMenuOpen,
    containerRef: mobileDrawerRef,
    onClose: () => setMobileMenuOpen(false),
  })

  const activeNav = ADMIN_NAV_ITEMS.find((item) => item.id === activeTab) || ADMIN_NAV_ITEMS[0]

  const renderSidebarContent = (isMobile = false) => (
    <div className="flex h-full flex-col justify-between overflow-y-auto bg-[var(--pb-card)]">
      <div>
        {/* Brand Header */}
        <div className="flex h-20 items-center justify-between border-b border-[var(--pb-border)] px-5">
          <Link
            to="/admin/dashboard"
            className="rounded-xl focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--pb-brand-text)]"
          >
            <BrandLogo />
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileMenuOpen(false)}
              aria-label="Close admin navigation"
              className="rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] p-2 text-[var(--pb-muted)] transition-colors hover:text-[var(--pb-ink)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Portal Subheader */}
        <div className="border-b border-[var(--pb-border)] px-5 py-3">
          <div className="flex items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-display font-semibold uppercase tracking-[0.12em] text-[var(--pb-muted-soft)]">
              <ShieldCheck
                className="h-3.5 w-3.5 text-[var(--pb-brand-text)]"
                strokeWidth={1.75}
                aria-hidden="true"
              />
              Admin Portal
            </span>
          </div>
        </div>

        {/* Navigation Links with Shared Website Glass Pill Active State */}
        <nav aria-label="Admin navigation" className="mt-4 space-y-1 px-3">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon
            const isActive = activeTab === item.id
            return (
              <button
                key={item.id}
                type="button"
                aria-current={isActive ? 'page' : undefined}
                onClick={() => {
                  onSelectTab(item.id)
                  if (isMobile) setMobileMenuOpen(false)
                }}
                className={cn(
                  'relative z-10 flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-sm transition-colors duration-200 cursor-pointer',
                  isActive
                    ? 'font-semibold text-[var(--pb-ink)]'
                    : 'font-medium text-[var(--pb-muted)] hover:bg-[var(--pb-card-subtle)] hover:text-[var(--pb-ink)]'
                )}
              >
                {isActive && (
                  <motion.span
                    layoutId={isMobile ? 'admin-nav-pill-mobile' : 'admin-nav-pill-desktop'}
                    transition={
                      prefersReducedMotion
                        ? { duration: 0 }
                        : { type: 'spring', stiffness: 420, damping: 34, mass: 0.8 }
                    }
                    className="glass-pill-capsule absolute inset-0 -z-10 rounded-xl"
                  />
                )}
                <Icon
                  className={cn(
                    'h-[18px] w-[18px] shrink-0 transition-colors',
                    isActive ? 'text-[var(--pb-brand-text)]' : 'text-[var(--pb-muted-soft)]'
                  )}
                  strokeWidth={1.75}
                  aria-hidden="true"
                />
                <span className="truncate">{item.label}</span>
              </button>
            )
          })}
        </nav>
      </div>

      {/* Footer Actions */}
      <div className="space-y-2 border-t border-[var(--pb-border)] p-4">
        {signedInEmail && (
          <div className="rounded-xl border border-[var(--pb-border)] bg-[var(--pb-card-subtle)] px-3.5 py-2.5">
            <p className="text-[10px] font-semibold uppercase tracking-[0.12em] text-[var(--pb-muted-soft)]">
              Logged in as
            </p>
            <p
              title={signedInEmail}
              className="mt-0.5 flex items-center gap-1.5 truncate text-xs font-medium text-[var(--pb-ink)]"
            >
              <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
              <span className="truncate">{signedInEmail}</span>
            </p>
          </div>
        )}

        <Link
          to="/"
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-between rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] px-3.5 py-2.5 text-xs font-medium text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] hover:bg-[var(--pb-brand-tint)]"
        >
          <span>View Public Website</span>
          <ExternalLink className="h-3.5 w-3.5 text-[var(--pb-muted-soft)]" aria-hidden="true" />
        </Link>

        <button
          type="button"
          onClick={onLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-sm font-medium text-[#DC2626] transition-colors hover:bg-rose-50 cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  )

  return (
    <div className="admin-light-theme flex min-h-screen bg-[var(--pb-canvas)] text-[var(--pb-ink)]">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden w-64 shrink-0 border-r border-[var(--pb-border)] bg-[var(--pb-card)] lg:fixed lg:inset-y-0 lg:left-0 lg:block">
        {renderSidebarContent(false)}
      </aside>

      {/* Mobile Navigation Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <div
            className="fixed inset-0 z-50 lg:hidden"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile admin menu"
          >
            <motion.div
              initial={prefersReducedMotion ? false : { opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0 }}
              transition={{ duration: 0.18 }}
              onClick={() => setMobileMenuOpen(false)}
              className="fixed inset-0 bg-[#111318]/45 backdrop-blur-xs"
            />
            <motion.aside
              ref={mobileDrawerRef}
              tabIndex={-1}
              initial={prefersReducedMotion ? false : { x: -280 }}
              animate={{ x: 0 }}
              exit={prefersReducedMotion ? undefined : { x: -280 }}
              transition={
                prefersReducedMotion
                  ? { duration: 0 }
                  : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
              }
              className="relative z-10 h-full w-72 max-w-[85vw] border-r border-[var(--pb-border)] bg-[var(--pb-card)] shadow-2xl"
            >
              {renderSidebarContent(true)}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content Area */}
      <div className="bg-hero-wash flex min-w-0 flex-1 flex-col lg:pl-64">
        <header
          style={{ backgroundColor: 'var(--pb-nav-glass)' }}
          className="sticky top-0 z-30 flex h-20 items-center justify-between border-b border-[var(--pb-border)] px-4 backdrop-blur-md sm:px-6 lg:px-8"
        >
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open admin navigation"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--pb-border-strong)] bg-[var(--pb-card)] text-[var(--pb-ink)] transition-colors hover:border-[var(--pb-brand-text)] lg:hidden cursor-pointer"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="min-w-0">
              <p className="hidden font-display text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--pb-muted-soft)] sm:block">
                PrathmBridge Workspace
              </p>
              <h1 className="truncate font-display text-lg font-semibold tracking-[-0.025em] text-[var(--pb-ink)] sm:text-xl">
                {activeNav.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {signedInEmail && (
              <div
                title={`Signed in as ${signedInEmail}`}
                className="hidden max-w-[260px] items-center gap-2 rounded-full border border-[var(--pb-border-strong)] bg-[var(--pb-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--pb-ink)] sm:inline-flex"
              >
                <Mail className="h-3.5 w-3.5 shrink-0 text-[var(--pb-brand-text)]" aria-hidden="true" />
                <span className="truncate">{signedInEmail}</span>
              </div>
            )}

            <button
              type="button"
              onClick={onLogout}
              aria-label="Logout"
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--pb-border-strong)] bg-[var(--pb-card)] px-3 py-1.5 text-xs font-medium text-[var(--pb-muted)] transition-colors hover:border-rose-300 hover:bg-rose-50 hover:text-[#DC2626] lg:hidden cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Logout</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <motion.div
            key={activeTab}
            initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={
              prefersReducedMotion
                ? { duration: 0 }
                : { duration: 0.2, ease: [0.22, 1, 0.36, 1] }
            }
          >
            {children}
          </motion.div>
        </main>
      </div>
    </div>
  )
}
