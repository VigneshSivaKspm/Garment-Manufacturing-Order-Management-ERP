import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type { RoleId } from '@/config/roles'

export type ThemeMode = 'light' | 'dark' | 'system'
export type TableDensity = 'compact' | 'comfortable'
export type ShiftName = 'Shift A (06:00–14:00)' | 'Shift B (14:00–22:00)' | 'Shift C (22:00–06:00)' | 'General (09:00–18:00)'

interface AppState {
  theme: ThemeMode
  sidebarCollapsed: boolean
  mobileNavOpen: boolean
  tableDensity: TableDensity
  activeFactoryId: string
  activeRoleId: RoleId
  activeShift: ShiftName
  searchOpen: boolean
  demoUserName: string
  setTheme: (theme: ThemeMode) => void
  toggleSidebar: () => void
  setSidebarCollapsed: (collapsed: boolean) => void
  setMobileNavOpen: (open: boolean) => void
  setTableDensity: (density: TableDensity) => void
  setActiveFactoryId: (id: string) => void
  setActiveRoleId: (id: RoleId) => void
  setActiveShift: (shift: ShiftName) => void
  setSearchOpen: (open: boolean) => void
}

export const useAppStore = create<AppState>()(
  persist(
    (set) => ({
      theme: 'light',
      sidebarCollapsed: false,
      mobileNavOpen: false,
      tableDensity: 'compact',
      activeFactoryId: 'ALL',
      activeRoleId: 'super_admin',
      activeShift: 'General (09:00–18:00)',
      searchOpen: false,
      demoUserName: 'Karthikeyan Sundaram',
      setTheme: (theme) => set({ theme }),
      toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
      setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
      setMobileNavOpen: (mobileNavOpen) => set({ mobileNavOpen }),
      setTableDensity: (tableDensity) => set({ tableDensity }),
      setActiveFactoryId: (activeFactoryId) => set({ activeFactoryId }),
      setActiveRoleId: (activeRoleId) => set({ activeRoleId }),
      setActiveShift: (activeShift) => set({ activeShift }),
      setSearchOpen: (searchOpen) => set({ searchOpen }),
    }),
    {
      name: 'leo-garment-erp-prefs',
      partialize: (s) => ({
        theme: s.theme,
        sidebarCollapsed: s.sidebarCollapsed,
        tableDensity: s.tableDensity,
        activeFactoryId: s.activeFactoryId,
        activeRoleId: s.activeRoleId,
        activeShift: s.activeShift,
      }),
    },
  ),
)
