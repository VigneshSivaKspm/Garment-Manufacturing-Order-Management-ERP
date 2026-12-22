import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '@/database/db'
import { Card, PageHeader, StatusBadge, Select } from '@/components/ui/primitives'
import { formatDate, formatNumber } from '@/utils/format'

const STAGES = [
  { key: 'cut', label: 'Cutting', color: '#48617B', left: 5, width: 18 },
  { key: 'sew', label: 'Sewing', color: '#253B67', left: 23, width: 32 },
  { key: 'fin', label: 'Finishing', color: '#C16845', left: 55, width: 16 },
  { key: 'qc', label: 'Final QC', color: '#AD6814', left: 71, width: 10 },
  { key: 'pck', label: 'Packing & Dispatch', color: '#23815B', left: 81, width: 16 },
]

export function ScheduleGanttPage() {
  const [filterFactory, setFilterFactory] = useState('ALL')
  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? []
  const buyers = useLiveQuery(() => db.buyers.toArray(), []) ?? []
  const factories = useLiveQuery(() => db.factories.toArray(), []) ?? []
  const buyerMap = new Map(buyers.map((b) => [b.id, b]))

  const rows = orders
    .filter((o) => filterFactory === 'ALL' || o.factoryId === filterFactory)
    .sort((a, b) => a.shipmentDeadline.localeCompare(b.shipmentDeadline))
    .slice(0, 20)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Production Schedule (Gantt Timeline)"
        description="Order-level manufacturing timeline across cutting, sewing, finishing, final inspection, packing and shipment deadlines."
        actions={
          <Select value={filterFactory} onChange={(e) => setFilterFactory(e.target.value)} className="h-9 w-56 text-xs">
            <option value="ALL">All Factory Units</option>
            {factories.map((f) => (
              <option key={f.id} value={f.id}>
                {f.code} — {f.location}
              </option>
            ))}
          </Select>
        }
      />

      <Card className="p-4 overflow-x-auto">
        <div className="flex items-center gap-4 flex-wrap mb-4 text-xs">
          {STAGES.map((st) => (
            <div key={st.key} className="flex items-center gap-1.5">
              <span className="h-3 w-3 rounded-[3px] inline-block" style={{ backgroundColor: st.color }} />
              <span className="text-[var(--color-text-secondary)]">{st.label}</span>
            </div>
          ))}
        </div>

        <div className="min-w-[880px] space-y-2.5">
          <div className="grid grid-cols-12 text-[11px] font-semibold uppercase tracking-wider text-[var(--color-text-muted)] pb-2 border-b border-[var(--color-border)]">
            <div className="col-span-3">Order / Buyer</div>
            <div className="col-span-1 text-right pr-2">Qty</div>
            <div className="col-span-6 grid grid-cols-5 text-center">
              <span>W1</span><span>W2</span><span>W3</span><span>W4</span><span>W5</span>
            </div>
            <div className="col-span-2 text-right">Shipment</div>
          </div>

          {rows.map((o, idx) => {
            const byr = buyerMap.get(o.buyerId)
            const shift = (idx % 3) * 3
            return (
              <div key={o.id} className="grid grid-cols-12 items-center py-2 border-b border-[var(--color-border)]/70 text-xs">
                <div className="col-span-3 pr-2 min-w-0">
                  <Link to={`/orders/${o.id}`} className="font-mono-ref font-semibold text-[var(--color-primary)] hover:underline">
                    {o.refNumber}
                  </Link>
                  <div className="text-[11px] text-[var(--color-text-muted)] truncate">{byr?.name ?? '—'}</div>
                </div>
                <div className="col-span-1 text-right pr-2 tabular-nums font-medium">{formatNumber(o.totalOrderedQty)}</div>
                <div className="col-span-6 relative h-7 rounded bg-[var(--color-surface-secondary)]/70 overflow-hidden">
                  {STAGES.map((st) => (
                    <div
                      key={st.key}
                      className="absolute top-1 bottom-1 rounded-[3px] flex items-center justify-center text-[9.5px] font-semibold text-white truncate px-1"
                      style={{
                        left: `${Math.min(92, st.left + shift)}%`,
                        width: `${Math.max(6, st.width - (idx % 2))}%`,
                        backgroundColor: st.color,
                        opacity: 0.92,
                      }}
                      title={`${st.label} — ${o.refNumber}`}
                    >
                      {st.label}
                    </div>
                  ))}
                  {/* Deadline marker */}
                  <div
                    className="absolute top-0 bottom-0 w-[2px] bg-[var(--color-error)]"
                    style={{ left: `${Math.min(98, 95 + shift)}%` }}
                    title={`Deadline: ${formatDate(o.shipmentDeadline)}`}
                  />
                </div>
                <div className="col-span-2 flex flex-col items-end gap-1 pl-2">
                  <span className="tabular-nums text-[11px] font-medium">{formatDate(o.shipmentDeadline)}</span>
                  <StatusBadge status={o.status} />
                </div>
              </div>
            )
          })}
        </div>
      </Card>
    </div>
  )
}
