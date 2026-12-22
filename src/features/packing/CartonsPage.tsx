import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import type { ColumnDef } from '@tanstack/react-table'
import { QrCode } from 'lucide-react'
import { db } from '@/database/db'
import type { CartonRecord } from '@/types/erp'
import { DataTable } from '@/components/tables/DataTable'
import { PageHeader, StatusBadge, Button } from '@/components/ui/primitives'
import { Modal } from '@/components/ui/Modal'
import { PrintableLabelCard } from '@/components/documents/LabelCard'
import { formatDate } from '@/utils/format'

export function CartonsPage() {
  const cartons = useLiveQuery(() => db.cartons.toArray(), []) ?? []
  const buyers = useLiveQuery(() => db.buyers.toArray(), []) ?? []
  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? []
  const styles = useLiveQuery(() => db.styles.toArray(), []) ?? []
  const buyerMap = useMemo(() => new Map(buyers.map((b) => [b.id, b])), [buyers])
  const orderMap = useMemo(() => new Map(orders.map((o) => [o.id, o])), [orders])
  const styleMap = useMemo(() => new Map(styles.map((s) => [s.id, s])), [styles])

  const [labelCarton, setLabelCarton] = useState<CartonRecord | null>(null)

  const columns: ColumnDef<CartonRecord, unknown>[] = [
    {
      accessorKey: 'refNumber',
      header: 'Carton #',
      cell: ({ row }) => <span className="font-mono-ref font-semibold text-[var(--color-primary)]">{row.original.refNumber}</span>,
    },
    { id: 'buyer', header: 'Buyer', accessorFn: (r) => buyerMap.get(r.buyerId)?.name ?? '—' },
    { id: 'order', header: 'Order', accessorFn: (r) => orderMap.get(r.orderId)?.refNumber ?? '—' },
    { accessorKey: 'packingType', header: 'Packing Type' },
    {
      accessorKey: 'totalPieces',
      header: 'Pieces',
      cell: ({ row }) => <span className="tabular-nums font-semibold">{row.original.totalPieces}</span>,
    },
    {
      accessorKey: 'grossWeightKg',
      header: 'Gross (kg)',
      cell: ({ row }) => <span className="tabular-nums">{row.original.grossWeightKg}</span>,
    },
    { accessorKey: 'dimensionsCm', header: 'Dims (cm)' },
    {
      accessorKey: 'packingDate',
      header: 'Packed',
      cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.packingDate)}</span>,
    },
    {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={row.original.status} />,
    },
    {
      id: 'label',
      header: 'Label',
      cell: ({ row }) => (
        <Button variant="outline" size="sm" onClick={(e) => { e.stopPropagation(); setLabelCarton(row.original) }}>
          <QrCode className="h-3.5 w-3.5" /> Label
        </Button>
      ),
    },
  ]

  return (
    <div className="space-y-4">
      <PageHeader
        title="Carton Management"
        description="Unique carton-level packing records with size assortment verification and QR-coded export carton labels."
      />
      <DataTable
        data={cartons}
        columns={columns}
        title="Export Cartons"
        statusFilterOptions={['Draft', 'Packed', 'Approved', 'Allocated to Shipment', 'Dispatched']}
        statusAccessor={(r) => r.status}
      />
      <Modal
        open={Boolean(labelCarton)}
        onClose={() => setLabelCarton(null)}
        title={`Carton Label — ${labelCarton?.refNumber ?? ''}`}
        size="md"
      >
        {labelCarton && (
          <div className="space-y-4">
            <PrintableLabelCard
              title="Export Carton Label"
              reference={labelCarton.refNumber}
              qrValue={`LEO|CTN|${labelCarton.refNumber}|PCS:${labelCarton.totalPieces}|GW:${labelCarton.grossWeightKg}`}
              fields={[
                { label: 'Buyer', value: buyerMap.get(labelCarton.buyerId)?.name ?? '—' },
                { label: 'Order', value: orderMap.get(labelCarton.orderId)?.refNumber ?? '—' },
                { label: 'Style', value: styleMap.get(labelCarton.styleId)?.refNumber ?? '—' },
                { label: 'Total Pcs', value: `${labelCarton.totalPieces} pcs` },
                { label: 'Net / Gross', value: `${labelCarton.netWeightKg} / ${labelCarton.grossWeightKg} kg` },
                { label: 'Dimensions', value: `${labelCarton.dimensionsCm} cm` },
              ]}
            />
            <div className="rounded-[7px] border border-[var(--color-border)] p-3">
              <div className="text-xs font-semibold mb-1.5">SKU Assortment Inside Carton</div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                {labelCarton.items.map((it) => (
                  <div key={it.skuCode} className="rounded bg-[var(--color-surface-secondary)] px-2 py-1 text-center">
                    <div className="font-semibold">{it.colour} / {it.size}</div>
                    <div className="tabular-nums text-[var(--color-primary)]">{it.qty} pcs</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
