import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { AlertTriangle, Activity, Clock, Users, Scissors, ShieldCheck, PackageCheck } from 'lucide-react'
import { db } from '@/database/db'
import { Card, PageHeader, StatusBadge, Button } from '@/components/ui/primitives'
import { formatNumber, formatPercent } from '@/utils/format'

export function ProductionCommandPage() {
  const lines = useLiveQuery(() => db.sewingLines.toArray(), []) ?? []
  const styles = useLiveQuery(() => db.styles.toArray(), []) ?? []
  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? []
  const notifs = useLiveQuery(() => db.notifications.filter((n) => !n.read).toArray(), []) ?? []
  const styleMap = new Map(styles.map((s) => [s.id, s]))
  const orderMap = new Map(orders.map((o) => [o.id, o]))

  return (
    <div className="space-y-5">
      <PageHeader
        title="Production Command Centre"
        description="Live-style local factory operations board derived from recorded fictional production data."
        actions={
          <>
            <Link to="/cutting/orders?new=1"><Button variant="outline" size="sm"><Scissors className="h-3.5 w-3.5" /> Record Cutting</Button></Link>
            <Link to="/sewing/hourly?new=1"><Button size="sm"><Activity className="h-3.5 w-3.5" /> Hourly Output</Button></Link>
            <Link to="/quality/inline?new=1"><Button variant="outline" size="sm"><ShieldCheck className="h-3.5 w-3.5" /> Register Defect</Button></Link>
            <Link to="/packing/cartons?new=1"><Button variant="outline" size="sm"><PackageCheck className="h-3.5 w-3.5" /> Create Carton</Button></Link>
          </>
        }
      />

      {/* Active Alerts */}
      {notifs.length > 0 && (
        <Card className="p-4 border-[var(--color-accent)]/35 bg-[var(--color-accent-bg)]/45">
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--color-accent)] mb-2">
            <AlertTriangle className="h-4 w-4" />
            Factory Operational Alerts ({notifs.length})
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
            {notifs.slice(0, 6).map((n) => (
              <Link
                key={n.id}
                to={n.linkPath}
                className="rounded-[6px] border border-[var(--color-border)] bg-[var(--color-surface)] p-2.5 hover:border-[var(--color-primary)]/40 transition-colors"
              >
                <div className="text-xs font-semibold text-[var(--color-text)]">{n.title}</div>
                <div className="text-[11px] text-[var(--color-text-secondary)] mt-0.5 line-clamp-2">{n.message}</div>
              </Link>
            ))}
          </div>
        </Card>
      )}

      {/* Sewing Line Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3.5">
        {lines.map((line) => {
          const st = line.assignedStyleId ? styleMap.get(line.assignedStyleId) : undefined
          const so = line.assignedOrderId ? orderMap.get(line.assignedOrderId) : undefined
          const pct = line.targetOutputPerDay > 0 ? Math.min(100, Math.round((line.actualOutputToday / line.targetOutputPerDay) * 100)) : 0
          return (
            <Card key={line.id} className="p-4 flex flex-col gap-3">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold text-[var(--color-text)]">{line.name}</div>
                  <div className="text-[11px] text-[var(--color-text-muted)]">Supv: {line.supervisor}</div>
                </div>
                <StatusBadge status={line.status} />
              </div>

              <div className="rounded-[6px] bg-[var(--color-surface-secondary)]/65 p-2.5 text-xs space-y-1">
                <div className="font-medium text-[var(--color-text)] truncate">{st?.styleName ?? 'Unassigned'}</div>
                <div className="flex items-center justify-between text-[11px] text-[var(--color-text-secondary)]">
                  <span className="font-mono-ref">{so?.refNumber ?? '—'}</span>
                  <span>SMV {st?.smv ?? '—'}</span>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded bg-[var(--color-bg)] py-1.5">
                  <div className="text-[10px] text-[var(--color-text-muted)] flex items-center justify-center gap-0.5"><Users className="h-2.5 w-2.5" /> Ops</div>
                  <div className="text-sm font-semibold tabular-nums">{line.availableOperators}</div>
                </div>
                <div className="rounded bg-[var(--color-bg)] py-1.5">
                  <div className="text-[10px] text-[var(--color-text-muted)]">Good / Tgt</div>
                  <div className="text-sm font-semibold tabular-nums">{formatNumber(line.actualOutputToday)}<span className="text-[10px] text-[var(--color-text-muted)]">/{formatNumber(line.targetOutputPerDay)}</span></div>
                </div>
                <div className="rounded bg-[var(--color-bg)] py-1.5">
                  <div className="text-[10px] text-[var(--color-text-muted)]">Eff.</div>
                  <div className="text-sm font-semibold tabular-nums text-[var(--color-primary)]">{formatPercent(line.efficiencyPct, 0)}</div>
                </div>
              </div>

              <div>
                <div className="h-1.5 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
                  <div
                    className={`h-full rounded-full ${pct >= 80 ? 'bg-[var(--color-success)]' : pct >= 55 ? 'bg-[var(--color-warning)]' : 'bg-[var(--color-error)]'}`}
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <div className="flex items-center justify-between text-[10.5px] text-[var(--color-text-muted)] mt-1">
                  <span className="inline-flex items-center gap-1"><Clock className="h-3 w-3" /> Downtime: {line.downtimeMinutes}m</span>
                  <span>{line.bottleneckOp ? `Bottleneck: ${line.bottleneckOp}` : 'Balanced'}</span>
                </div>
              </div>
            </Card>
          )
        })}
      </div>
    </div>
  )
}
