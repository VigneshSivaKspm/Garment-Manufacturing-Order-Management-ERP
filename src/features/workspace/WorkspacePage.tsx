import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { ArrowRight, CheckCircle2 } from 'lucide-react'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import { ROLES } from '@/config/roles'
import { Card, PageHeader, StatusBadge } from '@/components/ui/primitives'
import { formatDate, formatNumber } from '@/utils/format'

export function WorkspacePage() {
  const roleId = useAppStore((s) => s.activeRoleId)
  const role = ROLES[roleId]
  const approvals = useLiveQuery(() => db.buyerApprovals.filter((a) => a.status !== 'Approved').limit(8).toArray(), []) ?? []
  const orders = useLiveQuery(() => db.salesOrders.limit(8).toArray(), []) ?? []
  const holds = useLiveQuery(() => db.qualityInspections.filter((q) => q.decision === 'Quality Hold' || q.decision === 'Rework Required').limit(8).toArray(), []) ?? []
  const lowTrims = useLiveQuery(() => db.trims.filter((t) => t.availableStock < t.minimumStock).limit(8).toArray(), []) ?? []

  return (
    <div className="space-y-5">
      <PageHeader
        title="My Workspace"
        description={`Personalized action queues tailored for ${role.name}. Switch roles in the header to preview department workspaces.`}
        badge={<StatusBadge status={role.shortName} tone="accent" />}
      />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Pending Buyer Approvals</h2>
            <Link to="/approvals" className="text-xs text-[var(--color-primary)] hover:underline inline-flex items-center gap-1">Open <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {approvals.map((a) => (
              <div key={a.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono-ref font-semibold text-[var(--color-primary)] mr-2">{a.refNumber}</span>
                  <span>{a.category}</span>
                </div>
                <StatusBadge status={a.status} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Quality Holds &amp; Rework Queue</h2>
            <Link to="/quality/holds" className="text-xs text-[var(--color-primary)] hover:underline inline-flex items-center gap-1">Open <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {holds.map((q) => (
              <div key={q.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                <div>
                  <span className="font-mono-ref font-semibold text-[var(--color-primary)] mr-2">{q.refNumber}</span>
                  <span>{q.stage} — {q.defectiveUnits} defective</span>
                </div>
                <StatusBadge status={q.decision} />
              </div>
            ))}
          </div>
        </Card>

        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Trim Shortages to Review</h2>
            <Link to="/inventory/trims" className="text-xs text-[var(--color-primary)] hover:underline inline-flex items-center gap-1">Open <ArrowRight className="h-3 w-3" /></Link>
          </div>
          {lowTrims.length === 0 ? (
            <div className="py-6 text-center text-xs text-[var(--color-text-muted)] flex flex-col items-center gap-1">
              <CheckCircle2 className="h-5 w-5 text-[var(--color-success)]" /> All trims are above minimum stock levels.
            </div>
          ) : (
            <div className="divide-y divide-[var(--color-border)]">
              {lowTrims.map((t) => (
                <div key={t.id} className="py-2 flex items-center justify-between gap-2 text-xs">
                  <span className="truncate">{t.name}</span>
                  <span className="tabular-nums text-[var(--color-error)] font-semibold">
                    {formatNumber(t.availableStock)} / {formatNumber(t.minimumStock)} {t.stockUnit}
                  </span>
                </div>
              ))}
            </div>
          )}
        </Card>

        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Active Buyer Orders</h2>
            <Link to="/orders" className="text-xs text-[var(--color-primary)] hover:underline inline-flex items-center gap-1">Open <ArrowRight className="h-3 w-3" /></Link>
          </div>
          <div className="divide-y divide-[var(--color-border)]">
            {orders.slice(0, 6).map((o) => (
              <Link key={o.id} to={`/orders/${o.id}`} className="py-2 flex items-center justify-between gap-2 text-xs hover:text-[var(--color-primary)]">
                <div>
                  <span className="font-mono-ref font-semibold mr-2">{o.refNumber}</span>
                  <span className="text-[var(--color-text-muted)]">Due {formatDate(o.shipmentDeadline)}</span>
                </div>
                <span className="tabular-nums font-medium">{formatNumber(o.totalOrderedQty)} pcs</span>
              </Link>
            ))}
          </div>
        </Card>
      </div>
    </div>
  )
}
