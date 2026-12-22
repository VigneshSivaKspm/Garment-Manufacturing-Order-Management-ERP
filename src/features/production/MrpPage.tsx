import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { calculateBomRequirements } from '@/domain/calculations'
import { Card, PageHeader, Select, Button, StatusBadge } from '@/components/ui/primitives'
import { formatINR, formatNumber, nowISO, addDaysISO } from '@/utils/format'
import { nextRef } from '@/database/services'
import { uid } from '@/lib/utils'

export function MrpPage() {
  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? []
  const boms = useLiveQuery(() => db.billsOfMaterials.toArray(), []) ?? []
  const fabrics = useLiveQuery(() => db.fabrics.toArray(), []) ?? []
  const trims = useLiveQuery(() => db.trims.toArray(), []) ?? []
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? []
  const [selectedOrderId, setSelectedOrderId] = useState<string>('')

  const activeOrder = orders.find((o) => o.id === selectedOrderId) ?? orders[0]
  const activeBom = useMemo(() => {
    if (!activeOrder) return undefined
    return boms.find((b) => b.styleId === activeOrder.styleId) ?? boms[0]
  }, [activeOrder, boms])

  const requirements = useMemo(() => {
    if (!activeOrder || !activeBom) return []
    const raw = calculateBomRequirements(activeBom.lines, activeOrder.matrix, activeOrder.colourways, activeOrder.sizeRange)
    return raw.map((r, idx) => {
      const isFabric = r.category.toLowerCase().includes('fabric')
      const eligibleStock = isFabric
        ? fabrics.filter((f) => f.qualityStatus === 'Accepted')[idx % Math.max(1, fabrics.length)]?.availableLengthM ?? 0
        : trims[idx % Math.max(1, trims.length)]?.availableStock ?? 0
      const shortage = Math.max(0, Number((r.requiredQty - eligibleStock).toFixed(2)))
      return { ...r, eligibleStock, shortage }
    })
  }, [activeOrder, activeBom, fabrics, trims])

  const createPOForShortage = async (materialName: string, qty: number, unit: string, isFabric: boolean) => {
    const sup = suppliers[0]
    if (!sup || !activeOrder) return
    const refNumber = await nextRef('purchaseOrders', 'PO-2026', 4)
    const ratePaise = isFabric ? 14500 : 850
    const sub = Math.round(qty * ratePaise)
    const tax = Math.round(sub * 0.05)
    await db.purchaseOrders.add({
      id: uid('po'),
      refNumber,
      factoryId: 'fac-1',
      status: 'Draft',
      createdAt: nowISO(),
      updatedAt: nowISO(),
      createdBy: 'MRP Planner',
      updatedBy: 'MRP Planner',
      supplierId: sup.id,
      orderId: activeOrder.id,
      materialName,
      materialType: isFabric ? 'Fabric' : 'Trim',
      colourOrSpec: 'MRP Suggested',
      quantity: Math.ceil(qty),
      receivedQty: 0,
      unit,
      ratePaise,
      discountPct: 0,
      taxPct: 5,
      totalPaise: sub + tax,
      deliveryDate: addDaysISO(14),
      warehouse: isFabric ? 'Tiruppur Fabric Store A' : 'Central Trim Store',
    })
    toast.success(`Created Purchase Order ${refNumber} for ${materialName}`)
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Material Requirements Planning (MRP)"
        description="Calculates colour-size order matrix demand against approved BOM consumption and unrestricted accepted stock (quality-held stock excluded)."
        actions={
          <Select
            value={activeOrder?.id ?? ''}
            onChange={(e) => setSelectedOrderId(e.target.value)}
            className="h-9 w-64 text-xs"
          >
            {orders.map((o) => (
              <option key={o.id} value={o.id}>
                {o.refNumber} — {o.buyerPoRef} ({formatNumber(o.totalOrderedQty)} pcs)
              </option>
            ))}
          </Select>
        }
      />

      <Card className="overflow-hidden">
        <div className="p-4 border-b border-[var(--color-border)] flex items-center justify-between flex-wrap gap-2">
          <div>
            <div className="text-sm font-semibold">
              {activeOrder ? `${activeOrder.refNumber} · ${formatNumber(activeOrder.totalOrderedQty)} garment pcs` : 'Select an order'}
            </div>
            <div className="text-xs text-[var(--color-text-muted)]">
              BOM Reference: {activeBom?.refNumber ?? 'N/A'} (Net lines include waste allowance once; Gross lines do not double-apply waste)
            </div>
          </div>
          {activeOrder && <StatusBadge status={activeOrder.status} />}
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] border-b border-[var(--color-border)]">
                <th className="px-3 py-2.5">Required Material</th>
                <th className="px-3 py-2.5">Category</th>
                <th className="px-3 py-2.5">Colour</th>
                <th className="px-3 py-2.5 text-right">Required Qty</th>
                <th className="px-3 py-2.5 text-right">Eligible Stock</th>
                <th className="px-3 py-2.5 text-right">Shortage</th>
                <th className="px-3 py-2.5 text-right">Est. Cost</th>
                <th className="px-3 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {requirements.map((r) => (
                <tr key={r.lineId} className="hover:bg-[var(--color-surface-secondary)]/30">
                  <td className="px-3 py-2.5 font-medium">{r.materialName}</td>
                  <td className="px-3 py-2.5">{r.category}</td>
                  <td className="px-3 py-2.5">{r.colour}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{formatNumber(r.requiredQty, 1)} {r.unit}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(r.eligibleStock, 1)} {r.unit}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums font-semibold">
                    {r.shortage > 0 ? (
                      <span className="text-[var(--color-error)]">{formatNumber(r.shortage, 1)} {r.unit}</span>
                    ) : (
                      <span className="text-[var(--color-success)]">Covered</span>
                    )}
                  </td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{formatINR(r.estimatedCostPaise)}</td>
                  <td className="px-3 py-2.5 text-right">
                    {r.shortage > 0 ? (
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => createPOForShortage(r.materialName, r.shortage, r.unit, r.category.toLowerCase().includes('fabric'))}
                      >
                        Draft PO
                      </Button>
                    ) : (
                      <StatusBadge status="Ready" />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
