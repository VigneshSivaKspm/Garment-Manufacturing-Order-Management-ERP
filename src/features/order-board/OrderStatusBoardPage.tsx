import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import { db } from '@/database/db'
import { Card, PageHeader, GarmentThumb } from '@/components/ui/primitives'
import { formatDate, formatNumber } from '@/utils/format'

const COLUMNS = [
  { key: 'Pre-Production', statuses: ['Confirmed', 'Material Planning', 'Awaiting Approvals', 'Ready for Production'] },
  { key: 'Cutting', statuses: ['Cutting'] },
  { key: 'Sewing', statuses: ['Sewing'] },
  { key: 'Finishing & QC', statuses: ['Finishing', 'Final Inspection'] },
  { key: 'Packing & Ready', statuses: ['Packing', 'Ready for Shipment'] },
  { key: 'Shipped', statuses: ['Partially Shipped', 'Completed'] },
]

export function OrderStatusBoardPage() {
  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? []
  const buyers = useLiveQuery(() => db.buyers.toArray(), []) ?? []
  const styles = useLiveQuery(() => db.styles.toArray(), []) ?? []
  const buyerMap = new Map(buyers.map((b) => [b.id, b]))
  const styleMap = new Map(styles.map((s) => [s.id, s]))

  return (
    <div className="space-y-4">
      <PageHeader
        title="Order Status Board"
        description="Visual order-to-shipment pipeline across every garment manufacturing stage."
      />
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3">
        {COLUMNS.map((col) => {
          const items = orders.filter((o) => col.statuses.includes(o.status))
          const totalPcs = items.reduce((s, o) => s + o.totalOrderedQty, 0)
          return (
            <div key={col.key} className="rounded-[8px] border border-[var(--color-border)] bg-[var(--color-surface-secondary)]/55 flex flex-col max-h-[75vh]">
              <div className="p-3 border-b border-[var(--color-border)] flex items-center justify-between">
                <div>
                  <div className="text-xs font-semibold text-[var(--color-text)]">{col.key}</div>
                  <div className="text-[10.5px] text-[var(--color-text-muted)] tabular-nums">{formatNumber(totalPcs)} pcs</div>
                </div>
                <span className="h-5 min-w-[20px] px-1.5 rounded-full bg-[var(--color-primary)]/12 text-[var(--color-primary)] text-[10.5px] font-bold flex items-center justify-center">
                  {items.length}
                </span>
              </div>
              <div className="p-2 space-y-2 overflow-y-auto flex-1">
                {items.map((o) => {
                  const st = styleMap.get(o.styleId)
                  const byr = buyerMap.get(o.buyerId)
                  return (
                    <Link key={o.id} to={`/orders/${o.id}`} className="block">
                      <Card className="p-2.5 hover:border-[var(--color-primary)]/45 transition-colors space-y-2">
                        <div className="flex items-start gap-2">
                          <GarmentThumb hex={st?.imageColorHex} category={st?.category} />
                          <div className="min-w-0">
                            <div className="font-mono-ref text-[11px] font-semibold text-[var(--color-primary)]">{o.refNumber}</div>
                            <div className="text-[11px] font-medium truncate">{byr?.name ?? '—'}</div>
                          </div>
                        </div>
                        <div className="text-[11px] text-[var(--color-text-secondary)] truncate">{st?.styleName ?? o.styleId}</div>
                        <div className="flex items-center justify-between text-[10.5px] text-[var(--color-text-muted)] tabular-nums pt-1 border-t border-[var(--color-border)]">
                          <span className="font-semibold text-[var(--color-text)]">{formatNumber(o.totalOrderedQty)} pcs</span>
                          <span>Due {formatDate(o.shipmentDeadline)}</span>
                        </div>
                      </Card>
                    </Link>
                  )
                })}
              </div>
            </div>
          )
        })}
      </div>
    </div>
  )
}
