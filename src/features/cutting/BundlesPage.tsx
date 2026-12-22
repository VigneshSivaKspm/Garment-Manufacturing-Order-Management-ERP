import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { ColumnDef } from '@tanstack/react-table'
import { QrCode, Split } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import type { GarmentBundle } from '@/types/erp'
import { DataTable } from '@/components/tables/DataTable'
import { PageHeader, StatusBadge, Swatch, Button, Input, Label } from '@/components/ui/primitives'
import { Modal } from '@/components/ui/Modal'
import { PrintableLabelCard } from '@/components/documents/LabelCard'
import { reconcileBundleSplit } from '@/domain/calculations'
import { nextRef } from '@/database/services'
import { uid } from '@/lib/utils'
import { nowISO } from '@/utils/format'

export function BundlesPage() {
  const bundles = useLiveQuery(() => db.garmentBundles.toArray(), []) ?? []
  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? []
  const styles = useLiveQuery(() => db.styles.toArray(), []) ?? []
  const orderMap = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders])
  const styleMap = useMemo(() => new Map(styles.map((s) => [s.id, s])), [styles])

  const [labelBundle, setLabelBundle] = useState<GarmentBundle | null>(null)
  const [splitBundle, setSplitBundle] = useState<GarmentBundle | null>(null)
  const [splitQty, setSplitQty] = useState('0')

  const handleConfirmSplit = async () => {
    if (!splitBundle) return
    const partA = Math.floor(Number(splitQty) || 0)
    const partB = splitBundle.quantity - partA
    const check = reconcileBundleSplit(splitBundle.quantity, [partA, partB])
    if (!check.valid) {
      toast.error('Split quantities must be positive integers summing exactly to parent bundle quantity.')
      return
    }
    const childRef = await nextRef('bundles', 'BDL-2026', 4)
    await db.transaction('rw', db.garmentBundles, db.sequenceCounters, async () => {
      await db.garmentBundles.update(splitBundle.id, { quantity: partA, updatedAt: nowISO() })
      await db.garmentBundles.add({
        ...splitBundle,
        id: uid('bdl'),
        refNumber: childRef,
        quantity: partB,
        parentBundleId: splitBundle.id,
        createdAt: nowISO(),
        updatedAt: nowISO(),
      })
    })
    toast.success(`Split ${splitBundle.refNumber} into ${partA} + ${partB} pcs (${childRef}). Quantity conserved.`)
    setSplitBundle(null)
  }

  const columns: ColumnDef<GarmentBundle, unknown>[] = [
    {
      accessorKey: 'refNumber',
      header: 'Bundle #',
      cell: ({ row }) => <span className="font-mono-ref font-semibold text-[var(--color-primary)]">{row.original.refNumber}</span>,
    },
    {
      id: 'order',
      header: 'Order',
      accessorFn: (r) => orderMap.get(r.orderId)?.refNumber ?? r.orderId,
    },
    {
      id: 'style',
      header: 'Style',
      accessorFn: (r) => styleMap.get(r.styleId)?.refNumber ?? r.styleId,
    },
    {
      accessorKey: 'colour',
      header: 'Colour',
      cell: ({ row }) => <Swatch hex={row.original.colourHex} label={row.original.colour} />,
    },
    { accessorKey: 'size', header: 'Size' },
    { accessorKey: 'shadeLot', header: 'Shade Lot' },
    {
      accessorKey: 'quantity',
      header: 'Qty (pcs)',
      cell: ({ row }) => <span className="tabular-nums font-semibold">{row.original.quantity}</span>,
    },
    { accessorKey: 'location', header: 'Current Location' },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'actions',
      header: 'Card / Split',
      cell: ({ row }) => (
        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
          <Button variant="outline" size="sm" onClick={() => setLabelBundle(row.original)}>
            <QrCode className="h-3.5 w-3.5" /> Label
          </Button>
          {row.original.quantity >= 2 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                setSplitBundle(row.original)
                setSplitQty(String(Math.floor(row.original.quantity / 2)))
              }}
            >
              <Split className="h-3.5 w-3.5" />
            </Button>
          )}
        </div>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Bundle Management & Traceability"
        description="Track cut garment bundles with shade lot lineage, QR-coded printable bundle cards, and quantity-conserving bundle splits."
      />
      <DataTable
        data={bundles}
        columns={columns}
        title="Garment Bundles"
        statusFilterOptions={['Created', 'Cutting Inspection', 'Ready for Sewing', 'Issued to Line', 'In Sewing', 'Quality Hold', 'Completed']}
        statusAccessor={(r) => r.status}
      />

      <Modal
        open={Boolean(labelBundle)}
        onClose={() => setLabelBundle(null)}
        title={`Printable Bundle Card — ${labelBundle?.refNumber ?? ''}`}
        size="md"
      >
        {labelBundle && (
          <PrintableLabelCard
            title="Garment Bundle Card"
            reference={labelBundle.refNumber}
            qrValue={`LEO|BDL|${labelBundle.refNumber}|${labelBundle.colour}|${labelBundle.size}|${labelBundle.quantity}`}
            fields={[
              { label: 'Order', value: orderMap.get(labelBundle.orderId)?.refNumber ?? '—' },
              { label: 'Style', value: styleMap.get(labelBundle.styleId)?.refNumber ?? '—' },
              { label: 'Colour', value: labelBundle.colour },
              { label: 'Size', value: labelBundle.size },
              { label: 'Shade Lot', value: labelBundle.shadeLot },
              { label: 'Quantity', value: `${labelBundle.quantity} pcs` },
            ]}
          />
        )}
      </Modal>

      <Modal
        open={Boolean(splitBundle)}
        onClose={() => setSplitBundle(null)}
        title={`Split Bundle — ${splitBundle?.refNumber ?? ''}`}
        subtitle={splitBundle ? `Parent quantity: ${splitBundle.quantity} pcs. Total after split must equal ${splitBundle.quantity}.` : ''}
        size="md"
        footer={
          <>
            <Button variant="outline" onClick={() => setSplitBundle(null)}>Cancel</Button>
            <Button onClick={handleConfirmSplit}>Confirm Split</Button>
          </>
        }
      >
        {splitBundle && (
          <div className="space-y-3 text-sm">
            <div>
              <Label>Keep in {splitBundle.refNumber} (pcs)</Label>
              <Input
                type="number"
                min={1}
                max={splitBundle.quantity - 1}
                value={splitQty}
                onChange={(e) => setSplitQty(e.target.value)}
                className="mt-1.5"
              />
            </div>
            <div className="rounded-[6px] bg-[var(--color-surface-secondary)] p-3 text-xs">
              New child bundle will receive:{' '}
              <strong className="tabular-nums text-[var(--color-primary)]">
                {Math.max(0, splitBundle.quantity - (Math.floor(Number(splitQty) || 0)))} pcs
              </strong>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
