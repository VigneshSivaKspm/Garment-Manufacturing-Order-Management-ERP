import React, { useState, useEffect } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import {
  LayoutDashboard,
  Shirt,
  CalendarRange,
  Layers,
  Scissors,
  Activity,
  Sparkles,
  ShieldCheck,
  PackageCheck,
  ShoppingCart,
  Users,
  IndianRupee,
  BarChart3,
  Settings,
  ChevronDown,
  ChevronRight,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Bell,
  Plus,
  Sun,
  Moon,
  Monitor,
  Menu,
  X,
  Factory as FactoryIcon,
  Clock,
  Shield,
} from 'lucide-react'
import { BRAND } from '@/config/brand'
import { NAV_GROUPS, QUICK_CREATE_ITEMS, findNavMeta } from '@/config/navigation'
import { ROLES, ROLE_IDS, canAccessSection, type RoleId } from '@/config/roles'
import { useAppStore, type ShiftName } from '@/stores/appStore'
import { db } from '@/database/db'
import { formatDate } from '@/utils/format'
import { DemoNoticeBanner } from '@/components/ui/primitives'
import { GlobalSearchModal } from './GlobalSearchModal'
import { cn } from '@/lib/utils'

const ICON_MAP: Record<string, React.ComponentType<{ className?: string }>> = {
  LayoutDashboard,
  Shirt,
  CalendarRange,
  Layers,
  Scissors,
  Activity,
  Sparkles,
  ShieldCheck,
  PackageCheck,
  ShoppingCart,
  Users,
  IndianRupee,
  BarChart3,
  Settings,
}

export function AppShell({ children }: { children: React.ReactNode }) {
  const location = useLocation()
  const navigate = useNavigate()
  const {
    theme,
    setTheme,
    sidebarCollapsed,
    toggleSidebar,
    mobileNavOpen,
    setMobileNavOpen,
    activeFactoryId,
    setActiveFactoryId,
    activeRoleId,
    setActiveRoleId,
    activeShift,
    setActiveShift,
    setSearchOpen,
    demoUserName,
  } = useAppStore()

  const factories = useLiveQuery(() => db.factories.toArray(), []) ?? []
  const unreadNotifs = useLiveQuery(() => db.notifications.filter((n) => !n.read).count(), []) ?? 0
  const recentNotifs = useLiveQuery(() => db.notifications.reverse().limit(6).toArray(), []) ?? []

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({
    overview: true,
    buyers: true,
    planning: false,
    fabric: false,
    cutting: false,
    sewing: false,
    finishing: false,
    quality: false,
    packing: false,
    procurement: false,
    workforce: false,
    finance: false,
    reports: false,
    admin: false,
  })
  const [quickCreateOpen, setQuickCreateOpen] = useState(false)
  const [notifOpen, setNotifOpen] = useState(false)
  const [roleOpen, setRoleOpen] = useState(false)

  const { group: activeGroup, item: activeItem } = findNavMeta(location.pathname)

  // Auto-expand active group
  useEffect(() => {
    if (activeGroup?.id) {
      setExpandedGroups((prev) => (prev[activeGroup.id] ? prev : { ...prev, [activeGroup.id]: true }))
    }
  }, [activeGroup?.id])

  // Apply theme class
  useEffect(() => {
    const root = document.documentElement
    const applyDark =
      theme === 'dark' || (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches)
    root.classList.toggle('dark', applyDark)
  }, [theme])

  const activeRole = ROLES[activeRoleId]
  const activeFactory = factories.find((f) => f.id === activeFactoryId)

  const toggleGroup = (id: string) => {
    setExpandedGroups((prev) => ({ ...prev, [id]: !prev[id] }))
  }

  const sidebarContent = (isMobile = false) => {
    const collapsed = !isMobile && sidebarCollapsed
    return (
      <div className="flex h-full flex-col bg-[var(--color-sidebar-bg)] text-[var(--color-sidebar-text)]">
        {/* Brand */}
        <div
          className={cn(
            'flex items-center border-b border-[var(--color-sidebar-border)] shrink-0',
            collapsed ? 'h-16 justify-center px-2' : 'h-16 gap-2.5 px-4 justify-between',
          )}
        >
          <Link
            to="/dashboard"
            onClick={() => isMobile && setMobileNavOpen(false)}
            className="flex items-center gap-2.5 min-w-0"
          >
            <img
              src={BRAND.logoLocal}
              onError={(e) => {
                ;(e.currentTarget as HTMLImageElement).src = BRAND.logoRemote
              }}
              alt="Legendary One Logo"
              className={cn('object-contain shrink-0 rounded', collapsed ? 'h-9 w-9' : 'h-9 w-9')}
            />
            {!collapsed && (
              <div className="min-w-0 leading-tight">
                <div className="text-[14px] font-bold text-white tracking-tight truncate">
                  {BRAND.shortName}
                </div>
                <div className="text-[10px] text-[var(--color-sidebar-muted)] truncate">
                  Order-to-Shipment Studio
                </div>
              </div>
            )}
          </Link>
          {isMobile && (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="p-1.5 rounded hover:bg-white/10 text-white cursor-pointer"
              aria-label="Close navigation"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        {/* Factory Selector */}
        {!collapsed && (
          <div className="px-3 py-2.5 border-b border-[var(--color-sidebar-border)]">
            <label className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-sidebar-muted)] mb-1">
              <FactoryIcon className="h-3 w-3" />
              Active Factory Unit
            </label>
            <select
              value={activeFactoryId}
              onChange={(e) => setActiveFactoryId(e.target.value)}
              className="w-full rounded-[6px] bg-white/10 border border-white/15 px-2.5 py-1.5 text-[11.5px] text-white outline-none focus:border-[var(--color-accent)]"
            >
              <option value="ALL" className="text-[#232B36]">
                All 5 Factory Units
              </option>
              {factories.map((f) => (
                <option key={f.id} value={f.id} className="text-[#232B36]">
                  {f.code} — {f.location}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Nav Groups */}
        <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-0.5" aria-label="Primary Navigation">
          {NAV_GROUPS.filter((g) => canAccessSection(activeRoleId, g.id)).map((group) => {
            const Icon = ICON_MAP[group.icon] ?? LayoutDashboard
            const isExpanded = expandedGroups[group.id]
            const isGroupActive = activeGroup?.id === group.id

            if (collapsed) {
              return (
                <button
                  key={group.id}
                  type="button"
                  title={group.label}
                  onClick={() => navigate(group.items[0].path)}
                  className={cn(
                    'w-full flex items-center justify-center h-10 rounded-[7px] transition-colors cursor-pointer',
                    isGroupActive
                      ? 'bg-[var(--color-sidebar-active-bg)] text-[var(--color-sidebar-active-text)]'
                      : 'text-[var(--color-sidebar-text)] hover:bg-white/10',
                  )}
                >
                  <Icon className="h-4.5 w-4.5" />
                </button>
              )
            }

            return (
              <div key={group.id}>
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className={cn(
                    'w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-[7px] text-[12.5px] font-medium transition-colors cursor-pointer',
                    isGroupActive
                      ? 'text-white bg-white/[0.06]'
                      : 'text-[var(--color-sidebar-text)] hover:bg-white/[0.06] hover:text-white',
                  )}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="h-4 w-4 shrink-0 opacity-85" />
                    <span className="truncate">{group.label}</span>
                  </span>
                  {isExpanded ? (
                    <ChevronDown className="h-3.5 w-3.5 opacity-60 shrink-0" />
                  ) : (
                    <ChevronRight className="h-3.5 w-3.5 opacity-60 shrink-0" />
                  )}
                </button>
                {isExpanded && (
                  <div className="mt-0.5 ml-3 pl-3 border-l border-white/10 space-y-0.5">
                    {group.items.map((item) => {
                      const active =
                        location.pathname === item.path ||
                        (item.path !== '/dashboard' && location.pathname.startsWith(item.path + '/'))
                      return (
                        <Link
                          key={item.path}
                          to={item.path}
                          onClick={() => isMobile && setMobileNavOpen(false)}
                          className={cn(
                            'block px-2.5 py-1.5 rounded-[6px] text-[12px] transition-colors truncate',
                            active
                              ? 'bg-[var(--color-sidebar-active-bg)] text-[var(--color-sidebar-active-text)] font-semibold'
                              : 'text-[var(--color-sidebar-muted)] hover:text-white hover:bg-white/[0.05]',
                          )}
                        >
                          {item.label}
                        </Link>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        {/* Footer Attribution */}
        <div className="border-t border-[var(--color-sidebar-border)] p-3 shrink-0">
          {!collapsed ? (
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-[var(--color-sidebar-muted)]">
                <Link to="/settings" className="hover:text-white flex items-center gap-1.5">
                  <Settings className="h-3.5 w-3.5" />
                  Settings
                </Link>
                <button
                  type="button"
                  onClick={toggleSidebar}
                  className="hover:text-white cursor-pointer"
                  title="Collapse sidebar"
                >
                  <PanelLeftClose className="h-4 w-4" />
                </button>
              </div>
              <div className="text-[11px] text-[var(--color-sidebar-muted)] pt-1 border-t border-white/10">
                Powered by{' '}
                <a
                  href={BRAND.website}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--color-accent)] font-semibold hover:underline"
                >
                  {BRAND.company}
                </a>
              </div>
            </div>
          ) : (
            <button
              type="button"
              onClick={toggleSidebar}
              className="w-full flex items-center justify-center py-1 text-[var(--color-sidebar-muted)] hover:text-white cursor-pointer"
              title="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex bg-[var(--color-bg)] text-[var(--color-text)] overflow-x-clip">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          'hidden lg:block shrink-0 sticky top-0 h-screen transition-all duration-200 z-30 no-print',
          sidebarCollapsed ? 'w-[72px]' : 'w-[272px]',
        )}
      >
        {sidebarContent(false)}
      </aside>

      {/* Mobile Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div className="w-[272px] h-full shadow-2xl">{sidebarContent(true)}</div>
          <div className="flex-1 bg-black/50" onClick={() => setMobileNavOpen(false)} />
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header */}
        <header className="sticky top-0 z-20 h-16 bg-[var(--color-surface)] border-b border-[var(--color-border)] px-3 sm:px-6 flex items-center justify-between gap-3 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="lg:hidden h-9 w-9 rounded-[7px] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text)] cursor-pointer shrink-0"
              aria-label="Open menu"
            >
              <Menu className="h-4.5 w-4.5" />
            </button>
            <img
              src={BRAND.logoLocal}
              alt={BRAND.company}
              className="h-7 w-7 object-contain lg:hidden shrink-0"
            />
            <div className="min-w-0 hidden sm:block">
              <div className="flex items-center gap-1.5 text-[11px] text-[var(--color-text-muted)] truncate">
                <span>{activeGroup?.label ?? 'ERP'}</span>
                {activeItem && (
                  <>
                    <span>/</span>
                    <span className="text-[var(--color-text)] font-medium truncate">{activeItem.label}</span>
                  </>
                )}
              </div>
              <div className="flex items-center gap-2 text-[10.5px] text-[var(--color-text-muted)]">
                <span className="inline-flex items-center gap-1">
                  <FactoryIcon className="h-3 w-3" />
                  {activeFactory ? activeFactory.code : 'All Units'}
                </span>
                <span>•</span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {activeShift.split(' ')[0]} {activeShift.split(' ')[1]}
                </span>
                <span className="hidden xl:inline">•</span>
                <span className="hidden xl:inline tabular-nums">{formatDate(new Date())}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Global Search */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="h-9 px-2.5 sm:px-3 rounded-[7px] border border-[var(--color-border)] bg-[var(--color-bg)]/60 hover:bg-[var(--color-surface-secondary)] flex items-center gap-2 text-xs text-[var(--color-text-muted)] cursor-pointer"
              aria-label="Global search"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden md:inline">Search ERP…</span>
              <kbd className="hidden lg:inline px-1.5 py-0.5 text-[10px] rounded border border-[var(--color-border)] bg-[var(--color-surface)]">
                Ctrl+K
              </kbd>
            </button>

            {/* Quick Create */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setQuickCreateOpen((v) => !v)
                  setNotifOpen(false)
                  setRoleOpen(false)
                }}
                className="h-9 px-2.5 sm:px-3 rounded-[7px] bg-[var(--color-primary)] text-[var(--color-primary-foreground)] hover:bg-[var(--color-primary-hover)] flex items-center gap-1.5 text-xs font-medium cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span className="hidden md:inline">Quick Create</span>
              </button>
              {quickCreateOpen && (
                <div className="absolute right-0 mt-1.5 w-60 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl p-1.5 z-40">
                  <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                    Shortcuts
                  </div>
                  <div className="max-h-72 overflow-y-auto">
                    {QUICK_CREATE_ITEMS.map((item) => (
                      <button
                        key={item.path}
                        type="button"
                        onClick={() => {
                          navigate(item.path)
                          setQuickCreateOpen(false)
                        }}
                        className="w-full text-left px-2.5 py-1.5 rounded-[5px] text-xs hover:bg-[var(--color-surface-secondary)] flex items-center justify-between cursor-pointer"
                      >
                        <span className="text-[var(--color-text)]">{item.label}</span>
                        <span className="text-[10px] text-[var(--color-text-muted)]">{item.group}</span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Cycle */}
            <button
              type="button"
              onClick={() => setTheme(theme === 'light' ? 'dark' : theme === 'dark' ? 'system' : 'light')}
              className="h-9 w-9 rounded-[7px] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer"
              title={`Theme: ${theme}`}
              aria-label="Toggle theme"
            >
              {theme === 'dark' ? <Moon className="h-4 w-4" /> : theme === 'system' ? <Monitor className="h-4 w-4" /> : <Sun className="h-4 w-4" />}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((v) => !v)
                  setQuickCreateOpen(false)
                  setRoleOpen(false)
                }}
                className="relative h-9 w-9 rounded-[7px] border border-[var(--color-border)] flex items-center justify-center text-[var(--color-text-secondary)] hover:bg-[var(--color-surface-secondary)] cursor-pointer"
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadNotifs > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-[var(--color-accent)] text-white text-[10px] font-bold flex items-center justify-center">
                    {unreadNotifs}
                  </span>
                )}
              </button>
              {notifOpen && (
                <div className="absolute right-0 mt-1.5 w-80 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl overflow-hidden z-40">
                  <div className="px-3.5 py-2.5 border-b border-[var(--color-border)] flex items-center justify-between">
                    <span className="text-xs font-semibold">Alerts &amp; Notifications</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await db.notifications.toCollection().modify({ read: true })
                      }}
                      className="text-[11px] text-[var(--color-primary)] hover:underline cursor-pointer"
                    >
                      Mark all read
                    </button>
                  </div>
                  <div className="max-h-72 overflow-y-auto divide-y divide-[var(--color-border)]">
                    {recentNotifs.map((n) => (
                      <button
                        key={n.id}
                        type="button"
                        onClick={async () => {
                          await db.notifications.update(n.id, { read: true })
                          setNotifOpen(false)
                          navigate(n.linkPath)
                        }}
                        className={cn(
                          'w-full text-left px-3.5 py-2.5 hover:bg-[var(--color-surface-secondary)] cursor-pointer',
                          !n.read && 'bg-[var(--color-accent-bg)]/45',
                        )}
                      >
                        <div className="text-xs font-semibold text-[var(--color-text)]">{n.title}</div>
                        <div className="text-[11px] text-[var(--color-text-secondary)] mt-0.5 line-clamp-2">{n.message}</div>
                      </button>
                    ))}
                  </div>
                  <div className="p-2 border-t border-[var(--color-border)] text-center">
                    <Link
                      to="/notifications"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs font-medium text-[var(--color-primary)] hover:underline"
                    >
                      View all notifications
                    </Link>
                  </div>
                </div>
              )}
            </div>

            {/* Role & Profile Switcher */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setRoleOpen((v) => !v)
                  setQuickCreateOpen(false)
                  setNotifOpen(false)
                }}
                className="h-9 px-2.5 rounded-[7px] border border-[var(--color-border)] hover:bg-[var(--color-surface-secondary)] flex items-center gap-2 cursor-pointer"
              >
                <div className="h-6 w-6 rounded-full bg-[var(--color-primary)] text-[var(--color-primary-foreground)] text-[10px] font-bold flex items-center justify-center shrink-0">
                  KS
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <div className="text-[11.5px] font-semibold text-[var(--color-text)]">{activeRole.shortName}</div>
                  <div className="text-[10px] text-[var(--color-text-muted)]">Demo Role</div>
                </div>
                <ChevronDown className="h-3.5 w-3.5 text-[var(--color-text-muted)] hidden md:block" />
              </button>
              {roleOpen && (
                <div className="absolute right-0 mt-1.5 w-72 rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface)] shadow-xl p-2 z-40">
                  <div className="px-2 py-1.5 border-b border-[var(--color-border)] mb-1.5">
                    <div className="text-xs font-semibold text-[var(--color-text)]">{demoUserName}</div>
                    <div className="text-[10.5px] text-[var(--color-text-muted)] flex items-center gap-1 mt-0.5">
                      <Shield className="h-3 w-3" />
                      Simulated frontend role switcher
                    </div>
                  </div>
                  <div className="px-2 pb-1.5 mb-1.5 border-b border-[var(--color-border)]">
                    <label className="text-[10px] font-semibold uppercase text-[var(--color-text-muted)]">Shift</label>
                    <select
                      value={activeShift}
                      onChange={(e) => setActiveShift(e.target.value as ShiftName)}
                      className="mt-1 w-full h-7 rounded border border-[var(--color-border)] bg-[var(--color-bg)] text-[11px] px-2"
                    >
                      <option value="General (09:00–18:00)">General (09:00–18:00)</option>
                      <option value="Shift A (06:00–14:00)">Shift A (06:00–14:00)</option>
                      <option value="Shift B (14:00–22:00)">Shift B (14:00–22:00)</option>
                      <option value="Shift C (22:00–06:00)">Shift C (22:00–06:00)</option>
                    </select>
                  </div>
                  <div className="max-h-60 overflow-y-auto space-y-0.5">
                    {ROLE_IDS.map((id: RoleId) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => {
                          setActiveRoleId(id)
                          setRoleOpen(false)
                        }}
                        className={cn(
                          'w-full text-left px-2.5 py-1.5 rounded-[5px] text-xs cursor-pointer',
                          id === activeRoleId
                            ? 'bg-[var(--color-primary)]/12 text-[var(--color-primary)] font-semibold'
                            : 'hover:bg-[var(--color-surface-secondary)] text-[var(--color-text)]',
                        )}
                      >
                        {ROLES[id].name}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="flex-1 p-3 sm:p-5 lg:p-6 max-w-[1680px] w-full mx-auto space-y-4">
          <DemoNoticeBanner />
          {children}
        </main>
      </div>

      <GlobalSearchModal />
    </div>
  )
}
