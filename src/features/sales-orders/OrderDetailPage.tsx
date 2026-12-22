import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { useLiveQuery } from 'dexie-react-hooks'
import { ArrowLeft, Save, FileText, CheckCircle2, Circle } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { calculateMatrixTotals, calculateReadinessScore } from '@/domain/calculations'
import type { ColourSizeMatrix } from '@/types/erp'
import { Card, PageHeader, StatusBadge, Button, EmptyState } from '@/components/ui/primitives'
import { ColourSizeMatrixEditor } from '@/components/matrices/ColourSizeMatrixEditor'
import { formatDate, formatINR, formatNumber, nowISO } from '@/utils/format'
import { exportToPDF } from '@/utils/exports'
import { logActivity } from '@/database/services'
import { useAppStore } from '@/stores/appStore'

export function OrderDetailPage() {
  const { id } = useParams()
  const userName = useAppStore((s) => s.demoUserName)
  const order = useLiveQuery(() => (id ? db.salesOrders.get(id) : undefined), [id])
  const buyer = useLiveQuery(() => (order ? db.buyers.get(order.buyerId) : undefined), [order?.buyerId])
  const style = useLiveQuery(() => (order ? db.styles.get(order.styleId) : undefined), [order?.styleId])
  const milestones = useLiveQuery(
    () => (id ? db.timeActionMilestones.where('orderId').equals(id).toArray() : []),
    [id],
  ) ?? []
  const cartons = useLiveQuery(() => (id ? db.cartons.where('orderId').equals(id).toArray() : []), [id]) ?? []
  const invoices = useLiveQuery(() => (id ? db.invoices.where('orderId').equals(id).toArray() : []), [id]) ?? []

  const [draftMatrix, setDraftMatrix] = useState<ColourSizeMatrix>({})
  const [draftColours, setDraftColours] = useState<string[]>([])
  const [draftSizes, setDraftSizes] = useState<string[]>([])
  const [dirty, setDirty] = useState(false)

  useEffect(() => {
    if (order) {
      setDraftMatrix(structuredClone(order.matrix))
      setDraftColours([...order.colourways])
      setDraftSizes([...order.sizeRange])
      setDirty(false)
    }
  }, [order?.id, order?.revision])

  if (!order) {
    return (
      <Card className="p-8">
        <EmptyState
          title="Buyer order not found"
          description="The requested buyer purchase order could not be loaded."
          action={<Link to="/orders"><Button variant="outline">Back to Buyer Orders</Button></Link>}
        />
      </Card>
    )
  }

  const handleSaveMatrix = async () => {
    const { grandTotal } = calculateMatrixTotals(draftMatrix, draftColours, draftSizes)
    const nextValue = grandTotal * order.unitPricePaise
    await db.salesOrders.update(order.id, {
      colourways: draftColours,
      sizeRange: draftSizes,
      matrix: draftMatrix,
      totalOrderedQty: grandTotal,
      plannedQty: grandTotal,
      orderValuePaise: nextValue,
      revision: (order.revision ?? 1) + 1,
      updatedAt: nowISO(),
      updatedBy: userName,
    })
    await logActivity({
      user: userName,
      factoryId: order.factoryId,
      module: 'Orders',
      recordRef: order.refNumber,
      action: 'Updated Matrix',
      summary: `Revised colour-size matrix to ${grandTotal} pcs (rev ${(order.revision ?? 1) + 1}).`,
    })
    setDirty(false)
    toast.success(`Saved order matrix (${formatNumber(grandTotal)} pcs)`)
  }

  const handleExportOrderPDF = async () => {
    await exportToPDF({
      filename: `${order.refNumber}-confirmation.pdf`,
      title: `Order Confirmation — ${order.refNumber}`,
      subtitle: `Buyer PO: ${order.buyerPoRef}`,
      meta: [
        { label: 'Buyer', value: buyer?.name ?? '—' },
        { label: 'Style', value: style?.styleName ?? '—' },
        { label: 'Deadline', value: formatDate(order.shipmentDeadline) },
        { label: 'Total Qty', value: `${formatNumber(order.totalOrderedQty)} pcs` },
        { label: 'Value', value: formatINR(order.orderValuePaise) },
      ],
      columns: [
        { header: 'Colour', key: 'colour' },
        ...order.sizeRange.map((s) => ({ header: s, key: s })),
        { header: 'Total', key: 'total' },
      ],
      rows: order.colourways.map((c) => {
        const rowTotal = order.sizeRange.reduce((sum, s) => sum + (order.matrix[c]?.[s] ?? 0), 0)
        return {
          colour: c,
          ...Object.fromEntries(order.sizeRange.map((s) => [s, order.matrix[c]?.[s] ?? 0])),
          total: rowTotal,
        }
      }),
    })
  }

  const readinessCriteria = [
    { label: 'Buyer PO Confirmed', weight: 15, done: order.status !== 'Draft' },
    { label: 'Technical Pack Approved', weight: 15, done: Boolean(order.techPackId) },
    { label: 'Sample Approval Recorded', weight: 15, done: Boolean(order.approvedSampleId) },
    { label: 'Colour-Size Matrix Confirmed', weight: 15, done: order.totalOrderedQty > 0 },
    { label: 'Fabric & Trims Ready', weight: 20, done: !['Material Planning', 'Awaiting Approvals'].includes(order.status) },
    { label: 'Sewing Line Allocated', weight: 20, done: ['Cutting', 'Sewing', 'Finishing', 'Final Inspection', 'Packing', 'Ready for Shipment', 'Partially Shipped', 'Completed'].includes(order.status) },
  ]
  const readinessPct = calculateReadinessScore(readinessCriteria)

  return (
    <div className="space-y-5">
      <div className="no-print">
        <Link to="/orders" className="inline-flex items-center gap-1.5 text-xs text-[var(--color-text-secondary)] hover:text-[var(--color-primary)]">
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Buyer Purchase Orders
        </Link>
      </div>

      <PageHeader
        title={`${order.refNumber} — ${order.buyerPoRef}`}
        description={`${buyer?.name ?? '—'} · ${style?.styleName ?? '—'} · Shipment Deadline: ${formatDate(order.shipmentDeadline)}`}
        badge={<StatusBadge status={order.status} />}
        actions={
          <>
            <Button variant="outline" size="sm" onClick={handleExportOrderPDF}>
              <FileText className="h-3.5 w-3.5" /> Order Confirmation PDF
            </Button>
            {dirty && (
              <Button size="sm" onClick={handleSaveMatrix}>
                <Save className="h-3.5 w-3.5" /> Save Matrix Revision
              </Button>
            )}
          </>
        }
      />

      {/* Order Reconciliation Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-7 gap-3">
        {[
          ['Ordered', formatNumber(order.totalOrderedQty), 'text-[var(--color-primary)]'],
          ['Cut', formatNumber(order.cutQty), ''],
          ['Sewn', formatNumber(order.sewnQty), ''],
          ['Finished', formatNumber(order.finishedQty), ''],
          ['Packed', formatNumber(order.packedQty), ''],
          ['Dispatched', formatNumber(order.dispatchedQty), 'text-[var(--color-success)]'],
          ['Order Value', formatINR(order.orderValuePaise), 'text-[var(--color-primary)]'],
        ].map(([label, val, cls]) => (
          <Card key={label} className="p-3">
            <div className="text-[11px] text-[var(--color-text-muted)]">{label}</div>
            <div className={`text-lg font-semibold tabular-nums mt-0.5 ${cls}`}>{val}</div>
          </Card>
        ))}
      </div>

      {/* Editable Colour-Size Matrix */}
      <Card className="p-4 space-y-3">
        <div className="flex items-center justify-between flex-wrap gap-2">
          <div>
            <h2 className="text-sm font-semibold">Colour &amp; Size Order Matrix (Revision R{String(order.revision ?? 1).padStart(2, '0')})</h2>
            <p className="text-xs text-[var(--color-text-muted)]">Source of truth for order variant quantities. Non-negative whole garment pieces only.</p>
          </div>
          {dirty && (
            <span className="text-xs font-semibold text-[var(--color-accent)]">Unsaved matrix changes</span>
          )}
        </div>
        <ColourSizeMatrixEditor
          colours={draftColours}
          sizes={draftSizes}
          matrix={draftMatrix}
          onChange={(m) => {
            setDraftMatrix(m)
            setDirty(true)
          }}
          onAddColour={(c) => {
            setDraftColours((prev) => [...prev, c])
            setDraftMatrix((prev) => ({ ...prev, [c]: {} }))
            setDirty(true)
          }}
          onAddSize={(s) => {
            setDraftSizes((prev) => [...prev, s])
            setDirty(true)
          }}
        />
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Readiness */}
        <Card className="p-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold">Production Readiness</h2>
            <span className="tabular-nums text-sm font-bold text-[var(--color-primary)]">{readinessPct}%</span>
          </div>
          <div className="h-2 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
            <div className="h-full bg-[var(--color-primary)]" style={{ width: `${readinessPct}%` }} />
          </div>
          <div className="space-y-1.5 pt-1">
            {readinessCriteria.map((c) => (
              <div key={c.label} className="flex items-center justify-between text-xs">
                <span className="flex items-center gap-2">
                  {c.done ? (
                    <CheckCircle2 className="h-3.5 w-3.5 text-[var(--color-success)]" />
                  ) : (
                    <Circle className="h-3.5 w-3.5 text-[var(--color-text-muted)]" />
                  )}
                  <span className={c.done ? 'text-[var(--color-text)]' : 'text-[var(--color-text-muted)]'}>{c.label}</span>
                </span>
                <span className="text-[11px] tabular-nums text-[var(--color-text-muted)]">{c.weight}%</span>
              </div>
            ))}
          </div>
        </Card>

        {/* T&A Milestones */}
        <Card className="p-4 space-y-3">
          <h2 className="text-sm font-semibold">Time &amp; Action Milestones ({milestones.length})</h2>
          <div className="space-y-2 max-h-60 overflow-y-auto">
            {milestones.map((m) => (
              <div key={m.id} className="flex items-center justify-between text-xs py-1.5 border-b border-[var(--color-border)]">
                <div>
                  <div className="font-medium">{m.milestone}</div>
                  <div className="text-[10.5px] text-[var(--color-text-muted)]">{m.department} · Planned {formatDate(m.plannedDate)}</div>
                </div>
                <StatusBadge status={m.status} />
              </div>
            ))}
            {milestones.length === 0 && (
              <p className="text-xs text-[var(--color-text-muted)]">No T&amp;A milestones generated for this order.</p>
            )}
          </div>
        </Card>
      </div>

      {/* Linked Cartons & Invoices */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="p-4">
          <h2 className="text-sm font-semibold mb-2">Linked Cartons ({cartons.length})</h2>
          <div className="space-y-1.5 text-xs">
            {cartons.slice(0, 6).map((c) => (
              <div key={c.id} className="flex items-center justify-between py-1 border-b border-[var(--color-border)]">
                <span className="font-mono-ref font-semibold text-[var(--color-primary)]">{c.refNumber}</span>
                <span className="tabular-nums">{c.totalPieces} pcs</span>
                <StatusBadge status={c.status} />
              </div>
            ))}
            {cartons.length === 0 && <p className="text-xs text-[var(--color-text-muted)]">No cartons packed yet.</p>}
          </div>
        </Card>

        <Card className="p-4">
          <h2 className="text-sm font-semibold mb-2">Linked Commercial Invoices ({invoices.length})</h2>
          <div className="space-y-1.5 text-xs">
            {invoices.slice(0, 6).map((inv) => (
              <div key={inv.id} className="flex items-center justify-between py-1 border-b border-[var(--color-border)]">
                <span className="font-mono-ref font-semibold text-[var(--color-primary)]">{inv.refNumber}</span>
                <span className="tabular-nums font-medium">{formatINR(inv.totalPaise)}</span>
                <StatusBadge status={inv.status} />
              </div>
            ))}
            {invoices.length === 0 && <p className="text-xs text-[var(--color-text-muted)]">No invoices raised yet.</p>}
          </div>
        </Card>
      </div>
    </div>
  )
}
