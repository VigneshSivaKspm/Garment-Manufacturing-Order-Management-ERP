import { useState } from 'react'
import { Download, Upload, RotateCcw, Sun, Moon, Monitor } from 'lucide-react'
import { toast } from 'sonner'
import { useAppStore } from '@/stores/appStore'
import { exportDatabaseBackup, restoreDatabaseBackup } from '@/database/services'
import { ensureSeeded } from '@/database/seed'
import { BRAND } from '@/config/brand'
import { Card, PageHeader, Button, Input, Label } from '@/components/ui/primitives'

export function SettingsPage() {
  const { theme, setTheme, tableDensity, setTableDensity, sidebarCollapsed, setSidebarCollapsed } = useAppStore()
  const [resetConfirm, setResetConfirm] = useState('')
  const [busy, setBusy] = useState(false)

  const handleBackup = async () => {
    setBusy(true)
    try {
      const json = await exportDatabaseBackup()
      const blob = new Blob([json], { type: 'application/json' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `leo-garment-erp-backup-${new Date().toISOString().slice(0, 10)}.json`
      a.click()
      URL.revokeObjectURL(url)
      toast.success('Exported versioned JSON backup.')
    } finally {
      setBusy(false)
    }
  }

  const handleRestore = async (file: File) => {
    setBusy(true)
    try {
      const text = await file.text()
      const res = await restoreDatabaseBackup(text)
      toast.success(`Restored ${res.totalRecords} records across ${res.restoredTables} tables.`)
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to restore backup.')
    } finally {
      setBusy(false)
    }
  }

  const handleReset = async () => {
    if (resetConfirm !== 'RESET') {
      toast.error('Type RESET exactly to confirm resetting demo data.')
      return
    }
    setBusy(true)
    try {
      await ensureSeeded(true)
      setResetConfirm('')
      toast.success('Local demonstration database reset to fresh seed state.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="System Settings & Data Management"
        description="Configure appearance, table density, local IndexedDB backup, restore, and demonstration data reset."
      />

      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold">Appearance &amp; Workspace Preferences</h2>
        <div className="flex flex-wrap gap-2">
          {([
            ['light', 'Light Mode', Sun],
            ['dark', 'Dark Mode', Moon],
            ['system', 'System Theme', Monitor],
          ] as const).map(([val, label, Icon]) => (
            <Button
              key={val}
              variant={theme === val ? 'default' : 'outline'}
              size="sm"
              onClick={() => setTheme(val)}
            >
              <Icon className="h-3.5 w-3.5" /> {label}
            </Button>
          ))}
        </div>
        <div className="flex flex-wrap gap-4 pt-2 border-t border-[var(--color-border)] text-xs">
          <div className="space-y-1.5">
            <Label>Table Density</Label>
            <div className="flex gap-2">
              <Button variant={tableDensity === 'compact' ? 'default' : 'outline'} size="sm" onClick={() => setTableDensity('compact')}>Compact</Button>
              <Button variant={tableDensity === 'comfortable' ? 'default' : 'outline'} size="sm" onClick={() => setTableDensity('comfortable')}>Comfortable</Button>
            </div>
          </div>
          <div className="space-y-1.5">
            <Label>Sidebar Default</Label>
            <div className="flex gap-2">
              <Button variant={!sidebarCollapsed ? 'default' : 'outline'} size="sm" onClick={() => setSidebarCollapsed(false)}>Expanded</Button>
              <Button variant={sidebarCollapsed ? 'default' : 'outline'} size="sm" onClick={() => setSidebarCollapsed(true)}>Collapsed</Button>
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-3">
        <h2 className="text-sm font-semibold">Product &amp; Attribution Identity</h2>
        <div className="flex items-center gap-3">
          <img src={BRAND.logoLocal} alt={BRAND.company} className="h-12 w-12 object-contain" />
          <div className="text-xs space-y-0.5">
            <div className="font-semibold text-sm">{BRAND.fullName}</div>
            <div className="text-[var(--color-text-secondary)]">{BRAND.tagline}</div>
            <div className="text-[var(--color-text-muted)]">
              Default Currency: {BRAND.currency} ({BRAND.currencySymbol}) · Time Zone: {BRAND.timezone} · Date Format: DD/MM/YYYY
            </div>
          </div>
        </div>
      </Card>

      <Card className="p-5 space-y-4">
        <h2 className="text-sm font-semibold">Local Database Backup &amp; Restore</h2>
        <p className="text-xs text-[var(--color-text-secondary)]">
          All ERP records are stored locally in this browser via IndexedDB (Dexie.js). Clearing browser data removes local changes unless backed up.
        </p>
        <div className="flex flex-wrap gap-2">
          <Button onClick={handleBackup} disabled={busy}>
            <Download className="h-3.5 w-3.5" /> Export JSON Backup
          </Button>
          <label className="inline-flex">
            <input
              type="file"
              accept="application/json"
              className="sr-only"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) void handleRestore(f)
              }}
            />
            <span className="inline-flex items-center gap-2 h-9 px-3.5 rounded-[7px] border border-[var(--color-border)] bg-[var(--color-surface)] hover:bg-[var(--color-surface-secondary)] text-sm font-medium cursor-pointer">
              <Upload className="h-3.5 w-3.5" /> Restore JSON Backup
            </span>
          </label>
        </div>
      </Card>

      <Card className="p-5 space-y-3 border-[var(--color-error)]/35">
        <h2 className="text-sm font-semibold text-[var(--color-error)]">Reset Demonstration Data</h2>
        <p className="text-xs text-[var(--color-text-secondary)]">
          Type <strong>RESET</strong> below to wipe local modifications and re-seed fresh fictional garment manufacturing records.
        </p>
        <div className="flex items-center gap-2 max-w-sm">
          <Input
            value={resetConfirm}
            onChange={(e) => setResetConfirm(e.target.value)}
            placeholder="Type RESET"
            className="h-9 text-xs"
          />
          <Button variant="danger" size="sm" onClick={handleReset} disabled={busy || resetConfirm !== 'RESET'}>
            <RotateCcw className="h-3.5 w-3.5" /> Reset
          </Button>
        </div>
      </Card>
    </div>
  )
}
