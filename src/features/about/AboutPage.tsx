import { ExternalLink, ShieldAlert, Database } from 'lucide-react'
import { BRAND } from '@/config/brand'
import { Card, PageHeader } from '@/components/ui/primitives'

export function AboutPage() {
  return (
    <div className="space-y-5 max-w-3xl">
      <PageHeader
        title="Help & About Software"
        description={BRAND.tagline}
      />

      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-4">
          <img src={BRAND.logoLocal} alt={BRAND.company} className="h-16 w-16 object-contain shrink-0" />
          <div>
            <h2 className="text-xl font-bold text-[var(--color-primary)]">{BRAND.fullName}</h2>
            <p className="text-xs text-[var(--color-text-secondary)] mt-0.5">{BRAND.tagline}</p>
            <p className="text-xs text-[var(--color-text-muted)] mt-1">
              Powered by{' '}
              <a
                href={BRAND.website}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[var(--color-accent)] font-semibold hover:underline inline-flex items-center gap-1"
              >
                {BRAND.company} <ExternalLink className="h-3 w-3" />
              </a>{' '}
              — {BRAND.companyTagline}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[var(--color-border)] text-xs">
          <div className="rounded-[7px] bg-[var(--color-surface-secondary)]/65 p-3 space-y-1">
            <div className="font-semibold flex items-center gap-1.5"><Database className="h-3.5 w-3.5 text-[var(--color-primary)]" /> Architecture</div>
            <p className="text-[var(--color-text-secondary)]">
              Strict frontend-only React 19, Vite, TypeScript, Tailwind CSS, TanStack Table, Recharts, jsPDF, ExcelJS, and Dexie.js IndexedDB persistence.
            </p>
          </div>
          <div className="rounded-[7px] bg-[var(--color-accent-bg)] p-3 space-y-1">
            <div className="font-semibold flex items-center gap-1.5 text-[var(--color-accent)]"><ShieldAlert className="h-3.5 w-3.5" /> Safety &amp; Demo Notice</div>
            <p className="text-[var(--color-text-secondary)]">
              All buyers, styles, orders, machine statuses, quality checks, shipments and financial entries are fictional demonstrations stored locally in your browser.
            </p>
          </div>
        </div>
      </Card>
    </div>
  )
}
