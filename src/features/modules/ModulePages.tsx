import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import type { ColumnDef } from '@tanstack/react-table'
import { Plus } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { nextRef, logActivity } from '@/database/services'
import { DataTable } from '@/components/tables/DataTable'
import {
  PageHeader,
  StatusBadge,
  Button,
  Swatch,
  GarmentThumb,
  Input,
  Label,
  Select,
  Card,
} from '@/components/ui/primitives'
import { Modal } from '@/components/ui/Modal'
import { formatDate, formatINR, formatNumber, formatPercent, nowISO, addDaysISO } from '@/utils/format'
import { uid } from '@/lib/utils'
import { useAppStore } from '@/stores/appStore'
import { calculateDefectiveUnitPct, calculateDHU } from '@/domain/calculations'

function useMaps() {
  const buyers = useLiveQuery(() => db.buyers.toArray(), []) ?? []
  const styles = useLiveQuery(() => db.styles.toArray(), []) ?? []
  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? []
  const suppliers = useLiveQuery(() => db.suppliers.toArray(), []) ?? []
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? []
  const lines = useLiveQuery(() => db.sewingLines.toArray(), []) ?? []
  return {
    buyers,
    styles,
    orders,
    suppliers,
    employees,
    lines,
    buyerMap: new Map(buyers.map((b) => [b.id, b])),
    styleMap: new Map(styles.map((s) => [s.id, s])),
    orderMap: new Map(orders.map((o) => [o.id, o])),
    supplierMap: new Map(suppliers.map((s) => [s.id, s])),
    empMap: new Map(employees.map((e) => [e.id, e])),
    lineMap: new Map(lines.map((l) => [l.id, l])),
  }
}

export function BuyersPage() {
  const data = useLiveQuery(() => db.buyers.toArray(), []) ?? []
  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? []
  const user = useAppStore((s) => s.demoUserName)
  const [open, setOpen] = useState(false)
  const [name, setName] = useState('')
  const [category, setCategory] = useState<'International Buyer' | 'Domestic Apparel Brand' | 'Retail Chain'>('Domestic Apparel Brand')
  const [city, setCity] = useState('Bengaluru')
  const [contactPerson, setContactPerson] = useState('')

  const handleAdd = async () => {
    if (!name.trim()) { toast.error('Buyer name is required.'); return }
    const refNumber = await nextRef('buyers', 'BYR', 4)
    await db.buyers.add({
      id: uid('byr'), refNumber, factoryId: 'fac-3', status: 'Active',
      createdAt: nowISO(), updatedAt: nowISO(), createdBy: user, updatedBy: user,
      name: name.trim(), category, country: 'India', city, contactPerson: contactPerson || 'Sourcing Desk',
      phone: '+91 98XXX XX999', email: `buying@${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.example.com`,
      billingAddress: `${city}, India`, shippingAddress: `${city}, India`, currency: 'INR',
      paymentTerms: 'Net 30', preferredCategories: ["Men's T-Shirts"], merchandiser: 'Ananya Krishnan',
      packingRequirements: 'Individual polybag, 12 pcs/carton', qualityNotes: 'Configurable demo inspection',
    })
    await logActivity({ user, factoryId: 'fac-3', module: 'Buyers', recordRef: refNumber, action: 'Created', summary: `Added buyer ${name.trim()}` })
    toast.success(`Created buyer ${refNumber}`)
    setOpen(false); setName(''); setContactPerson('')
  }

  const columns: ColumnDef<(typeof data)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Buyer ID', cell: ({ row }) => <span className="font-mono-ref font-semibold text-[var(--color-primary)]">{row.original.refNumber}</span> },
    { accessorKey: 'name', header: 'Buyer Name', cell: ({ row }) => <span className="font-medium">{row.original.name}</span> },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'city', header: 'City / Country', cell: ({ row }) => `${row.original.city}, ${row.original.country}` },
    { accessorKey: 'contactPerson', header: 'Contact' },
    { id: 'orders', header: 'Orders', cell: ({ row }) => <span className="tabular-nums font-semibold">{orders.filter((o) => o.buyerId === row.original.id).length}</span> },
    { accessorKey: 'merchandiser', header: 'Merchandiser' },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ]

  return (
    <div className="space-y-4">
      <PageHeader title="Buyers CRM" description="Fictional apparel brands, retail chains, buying houses and domestic buyers." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Add Buyer</Button>} />
      <DataTable data={data} columns={columns} title="Buyers" statusFilterOptions={['Active', 'Inactive']} statusAccessor={(r) => r.status} />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Fictional Buyer" size="md" footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleAdd}>Save Buyer</Button></>}>
        <div className="space-y-3">
          <div><Label>Buyer Name *</Label><Input className="mt-1" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Horizon Knitwear Ltd." /></div>
          <div><Label>Category</Label><Select className="mt-1" value={category} onChange={(e) => setCategory(e.target.value as typeof category)}><option>Domestic Apparel Brand</option><option>International Buyer</option><option>Retail Chain</option></Select></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>City</Label><Input className="mt-1" value={city} onChange={(e) => setCity(e.target.value)} /></div>
            <div><Label>Contact Person</Label><Input className="mt-1" value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} /></div>
          </div>
        </div>
      </Modal>
    </div>
  )
}

export function StylesPage() {
  const navigate = useNavigate()
  const data = useLiveQuery(() => db.styles.toArray(), []) ?? []
  const { buyerMap, buyers } = useMaps()
  const user = useAppStore((s) => s.demoUserName)
  const [open, setOpen] = useState(false)
  const [styleName, setStyleName] = useState('')
  const [category, setCategory] = useState("Men's T-Shirts")
  const [buyerId, setBuyerId] = useState('')
  const [gsm, setGsm] = useState('180')

  const handleCreate = async () => {
    if (!styleName.trim()) { toast.error('Style name is required.'); return }
    const refNumber = await nextRef('styles', 'STY', 4)
    const id = uid('sty')
    await db.styles.add({
      id, refNumber, factoryId: 'fac-3', status: 'In Development',
      createdAt: nowISO(), updatedAt: nowISO(), createdBy: user, updatedBy: user,
      styleName: styleName.trim(), buyerId: buyerId || buyers[0]?.id || 'byr-1',
      season: 'SS 2027', category, fit: 'Regular Fit', mainFabric: '100% Cotton Single Jersey',
      composition: '100% Cotton', gsm: Number(gsm) || 180,
      colourways: [{ id: uid('clr'), name: 'Navy', buyerRef: 'NV-01', hex: '#223A5E', fabricColourRef: 'DY-NEW', trimColourRef: 'TM-NEW', shadeRequirement: 'Consistent', status: 'Active' }],
      sizeRange: ['S', 'M', 'L', 'XL'], imageColorHex: '#223A5E',
      constructionNotes: 'Double-needle hem.', packingRequirement: 'Individual polybag + 12 pcs carton',
      merchandiser: 'Ananya Krishnan', sampleStatus: 'Proto Pending',
      approvedCostPaise: 17500, targetPricePaise: 28500, smv: 13.0,
    })
    toast.success(`Created style ${refNumber}`)
    setOpen(false); setStyleName('')
  }

  const columns: ColumnDef<(typeof data)[number], unknown>[] = [
    {
      accessorKey: 'refNumber', header: 'Style',
      cell: ({ row }) => (
        <div className="flex items-center gap-2.5">
          <GarmentThumb hex={row.original.imageColorHex} category={row.original.category} />
          <div>
            <div className="font-mono-ref font-semibold text-[var(--color-primary)]">{row.original.refNumber}</div>
            <div className="text-xs font-medium">{row.original.styleName}</div>
          </div>
        </div>
      ),
    },
    { id: 'buyer', header: 'Buyer', accessorFn: (r) => buyerMap.get(r.buyerId)?.name ?? '—' },
    { accessorKey: 'category', header: 'Category' },
    { accessorKey: 'season', header: 'Season' },
    { accessorKey: 'gsm', header: 'GSM', cell: ({ row }) => <span className="tabular-nums">{row.original.gsm}</span> },
    { accessorKey: 'smv', header: 'SMV', cell: ({ row }) => <span className="tabular-nums">{row.original.smv} min</span> },
    { id: 'colours', header: 'Colourways', cell: ({ row }) => <div className="flex gap-1">{row.original.colourways.map((c) => <Swatch key={c.id} hex={c.hex} />)}</div> },
    { accessorKey: 'targetPricePaise', header: 'Target Price', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.targetPricePaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ]

  return (
    <div className="space-y-4">
      <PageHeader title="Style Catalogue" description="Garment style master with fabrics, GSM, SMV, colourway swatches and size ranges. Click any style to view full technical pack." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> Create Style</Button>} />
      <DataTable data={data} columns={columns} title="Garment Styles" onRowClick={(row) => navigate(`/styles/${row.id}`)} statusFilterOptions={['Approved', 'In Development']} statusAccessor={(r) => r.status} />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Garment Style" size="md" footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Save Style</Button></>}>
        <div className="space-y-3">
          <div><Label>Style Name *</Label><Input className="mt-1" value={styleName} onChange={(e) => setStyleName(e.target.value)} placeholder="e.g. Organic Cotton Crew Tee" /></div>
          <div className="grid grid-cols-2 gap-3">
            <div><Label>Category</Label><Select className="mt-1" value={category} onChange={(e) => setCategory(e.target.value)}><option>Men's T-Shirts</option><option>Polo Shirts</option><option>Hoodies</option><option>Leggings</option><option>Children's Clothing</option></Select></div>
            <div><Label>GSM</Label><Input className="mt-1" type="number" value={gsm} onChange={(e) => setGsm(e.target.value)} /></div>
          </div>
          <div><Label>Buyer</Label><Select className="mt-1" value={buyerId} onChange={(e) => setBuyerId(e.target.value)}>{buyers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select></div>
        </div>
      </Modal>
    </div>
  )
}

export function SalesOrdersPage() {
  const navigate = useNavigate()
  const data = useLiveQuery(() => db.salesOrders.toArray(), []) ?? []
  const { buyerMap, styleMap, buyers, styles } = useMaps()
  const user = useAppStore((s) => s.demoUserName)
  const [open, setOpen] = useState(false)
  const [buyerPoRef, setBuyerPoRef] = useState('')
  const [buyerId, setBuyerId] = useState('')
  const [styleId, setStyleId] = useState('')
  const [deadline, setDeadline] = useState(addDaysISO(35))

  const handleCreate = async () => {
    if (!buyerPoRef.trim()) { toast.error('Buyer PO reference is required.'); return }
    const st = styles.find((s) => s.id === (styleId || styles[0]?.id))
    const byr = buyers.find((b) => b.id === (buyerId || buyers[0]?.id))
    if (!st || !byr) return
    const refNumber = await nextRef('salesOrders', 'SO-2026', 4)
    const id = uid('so')
    const matrix: Record<string, Record<string, number>> = {}
    for (const c of st.colourways) {
      matrix[c.name] = {}
      for (const s of st.sizeRange) matrix[c.name][s] = 100
    }
    const total = st.colourways.length * st.sizeRange.length * 100
    await db.salesOrders.add({
      id, refNumber, buyerPoRef: buyerPoRef.trim(), factoryId: st.factoryId, status: 'Confirmed',
      createdAt: nowISO(), updatedAt: nowISO(), createdBy: user, updatedBy: user,
      buyerId: byr.id, styleId: st.id, techPackId: 'tpk-1', orderDate: nowISO().slice(0, 10),
      shipmentDeadline: deadline, colourways: st.colourways.map((c) => c.name), sizeRange: st.sizeRange,
      matrix, totalOrderedQty: total, plannedQty: total, cutQty: 0, sewnQty: 0, finishedQty: 0, packedQty: 0, dispatchedQty: 0,
      unitPricePaise: st.targetPricePaise, currency: 'INR', orderValuePaise: total * st.targetPricePaise,
      tolerancePct: 3, packingInstructions: 'Standard export carton', qualityRequirements: 'Inline + Final',
      merchandiser: byr.merchandiser, notes: '', revision: 1,
    })
    toast.success(`Created Buyer Order ${refNumber}`)
    setOpen(false); navigate(`/orders/${id}`)
  }

  const columns: ColumnDef<(typeof data)[number], unknown>[] = [
    { accessorKey: 'refNumber', header: 'Order #', cell: ({ row }) => <span className="font-mono-ref font-semibold text-[var(--color-primary)]">{row.original.refNumber}</span> },
    { accessorKey: 'buyerPoRef', header: 'Buyer PO', cell: ({ row }) => <span className="font-mono-ref text-xs">{row.original.buyerPoRef}</span> },
    { id: 'buyer', header: 'Buyer', accessorFn: (r) => buyerMap.get(r.buyerId)?.name ?? '—' },
    { id: 'style', header: 'Style', accessorFn: (r) => styleMap.get(r.styleId)?.styleName ?? '—' },
    { accessorKey: 'totalOrderedQty', header: 'Ordered', cell: ({ row }) => <span className="tabular-nums font-semibold">{formatNumber(row.original.totalOrderedQty)}</span> },
    { accessorKey: 'cutQty', header: 'Cut', cell: ({ row }) => <span className="tabular-nums">{formatNumber(row.original.cutQty)}</span> },
    { accessorKey: 'sewnQty', header: 'Sewn', cell: ({ row }) => <span className="tabular-nums">{formatNumber(row.original.sewnQty)}</span> },
    { accessorKey: 'packedQty', header: 'Packed', cell: ({ row }) => <span className="tabular-nums">{formatNumber(row.original.packedQty)}</span> },
    { accessorKey: 'shipmentDeadline', header: 'Deadline', cell: ({ row }) => <span className="tabular-nums">{formatDate(row.original.shipmentDeadline)}</span> },
    { accessorKey: 'orderValuePaise', header: 'Value', cell: ({ row }) => <span className="tabular-nums font-medium">{formatINR(row.original.orderValuePaise)}</span> },
    { accessorKey: 'status', header: 'Status', cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ]

  return (
    <div className="space-y-4">
      <PageHeader title="Buyer Purchase Orders" description="Click any order to edit the Colour-Size Matrix, review production readiness, T&A milestones and linked cartons/invoices." actions={<Button onClick={() => setOpen(true)}><Plus className="h-4 w-4" /> New Buyer Order</Button>} />
      <DataTable data={data} columns={columns} title="Buyer Purchase Orders" onRowClick={(r) => navigate(`/orders/${r.id}`)} statusFilterOptions={['Confirmed', 'Material Planning', 'Awaiting Approvals', 'Ready for Production', 'Cutting', 'Sewing', 'Finishing', 'Packing', 'Ready for Shipment', 'Partially Shipped', 'Completed']} statusAccessor={(r) => r.status} />
      <Modal open={open} onClose={() => setOpen(false)} title="Create Buyer Purchase Order" size="md" footer={<><Button variant="outline" onClick={() => setOpen(false)}>Cancel</Button><Button onClick={handleCreate}>Create &amp; Open Matrix</Button></>}>
        <div className="space-y-3">
          <div><Label>Buyer PO Reference *</Label><Input className="mt-1" value={buyerPoRef} onChange={(e) => setBuyerPoRef(e.target.value)} placeholder="e.g. NCR-PO-9021" /></div>
          <div><Label>Buyer</Label><Select className="mt-1" value={buyerId} onChange={(e) => setBuyerId(e.target.value)}>{buyers.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</Select></div>
          <div><Label>Style</Label><Select className="mt-1" value={styleId} onChange={(e) => setStyleId(e.target.value)}>{styles.map((s) => <option key={s.id} value={s.id}>{s.refNumber} — {s.styleName}</option>)}</Select></div>
          <div><Label>Shipment Deadline</Label><Input className="mt-1" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} /></div>
        </div>
      </Modal>
    </div>
  )
}

export function GenericTablePage({
  title,
  description,
  table,
  stageFilter,
}: {
  title: string
  description: string
  table:
    | 'enquiries' | 'technicalPacks' | 'samples' | 'buyerApprovals' | 'styleCostings'
    | 'quotations' | 'timeActionMilestones' | 'productionOrders' | 'billsOfMaterials'
    | 'operationBulletins' | 'fabrics' | 'fabricRolls' | 'shadeLots' | 'trims'
    | 'materialMovements' | 'markers' | 'cuttingOrders' | 'cuttingLays' | 'sewingLines'
    | 'hourlyProduction' | 'jobWorkOrders' | 'finishingRecords' | 'qualityInspections'
    | 'measurementInspections' | 'reworkRecords' | 'buyerComplaints' | 'finishedGoods'
    | 'shipments' | 'salesReturns' | 'suppliers' | 'purchaseOrders' | 'goodsReceipts'
    | 'employees' | 'attendance' | 'pieceRateRecords' | 'machines' | 'maintenanceRecords'
    | 'invoices' | 'customerPayments' | 'supplierBills' | 'expenses' | 'notifications'
    | 'activityLogs' | 'documents'
  stageFilter?: string
}) {
  const { buyerMap, styleMap, orderMap, supplierMap, empMap, lineMap } = useMaps()

  const rawRows = useLiveQuery(async () => {
    switch (table) {
      case 'enquiries': return db.enquiries.toArray()
      case 'technicalPacks': return db.technicalPacks.toArray()
      case 'samples': return db.samples.toArray()
      case 'buyerApprovals': return db.buyerApprovals.toArray()
      case 'styleCostings': return db.styleCostings.toArray()
      case 'quotations': return db.quotations.toArray()
      case 'timeActionMilestones': return db.timeActionMilestones.toArray()
      case 'productionOrders': return db.productionOrders.toArray()
      case 'billsOfMaterials': return db.billsOfMaterials.toArray()
      case 'operationBulletins': return db.operationBulletins.toArray()
      case 'fabrics': return db.fabrics.toArray()
      case 'fabricRolls': return db.fabricRolls.toArray()
      case 'shadeLots': return db.shadeLots.toArray()
      case 'trims': return db.trims.toArray()
      case 'materialMovements': return db.materialMovements.toArray()
      case 'markers': return db.markers.toArray()
      case 'cuttingOrders': return db.cuttingOrders.toArray()
      case 'cuttingLays': return db.cuttingLays.toArray()
      case 'sewingLines': return db.sewingLines.toArray()
      case 'hourlyProduction': return db.hourlyProduction.toArray()
      case 'jobWorkOrders': return db.jobWorkOrders.toArray()
      case 'finishingRecords': return db.finishingRecords.toArray()
      case 'qualityInspections': return db.qualityInspections.toArray()
      case 'measurementInspections': return db.measurementInspections.toArray()
      case 'reworkRecords': return db.reworkRecords.toArray()
      case 'buyerComplaints': return db.buyerComplaints.toArray()
      case 'finishedGoods': return db.finishedGoods.toArray()
      case 'shipments': return db.shipments.toArray()
      case 'salesReturns': return db.salesReturns.toArray()
      case 'suppliers': return db.suppliers.toArray()
      case 'purchaseOrders': return db.purchaseOrders.toArray()
      case 'goodsReceipts': return db.goodsReceipts.toArray()
      case 'employees': return db.employees.toArray()
      case 'attendance': return db.attendance.toArray()
      case 'pieceRateRecords': return db.pieceRateRecords.toArray()
      case 'machines': return db.machines.toArray()
      case 'maintenanceRecords': return db.maintenanceRecords.toArray()
      case 'invoices': return db.invoices.toArray()
      case 'customerPayments': return db.customerPayments.toArray()
      case 'supplierBills': return db.supplierBills.toArray()
      case 'expenses': return db.expenses.toArray()
      case 'notifications': return db.notifications.toArray()
      case 'activityLogs': return db.activityLogs.toArray()
      case 'documents': return db.documents.toArray()
    }
  }, [table]) ?? []

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const rows: any[] = stageFilter
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ? (rawRows as any[]).filter((r) => String(r.stage ?? r.type ?? r.decision ?? '').toLowerCase().includes(stageFilter.toLowerCase()))
    : (rawRows as unknown[])

  const buildColumns = (): ColumnDef<Record<string, unknown>, unknown>[] => {
    const refCol: ColumnDef<Record<string, unknown>, unknown> = {
      accessorKey: 'refNumber',
      header: 'Reference',
      cell: ({ row }) => <span className="font-mono-ref font-semibold text-[var(--color-primary)]">{String(row.original.refNumber ?? row.original.id ?? '—')}</span>,
    }
    const statusCol: ColumnDef<Record<string, unknown>, unknown> = {
      accessorKey: 'status',
      header: 'Status',
      cell: ({ row }) => <StatusBadge status={String(row.original.status ?? row.original.decision ?? 'Active')} />,
    }

    switch (table) {
      case 'enquiries':
        return [refCol, { id: 'buyer', header: 'Buyer', accessorFn: (r) => buyerMap.get(String(r.buyerId))?.name ?? '—' }, { accessorKey: 'category', header: 'Category' }, { accessorKey: 'estimatedQty', header: 'Est. Qty', cell: ({ row }) => formatNumber(Number(row.original.estimatedQty)) }, { accessorKey: 'targetPricePaise', header: 'Target Price', cell: ({ row }) => formatINR(Number(row.original.targetPricePaise)) }, { accessorKey: 'requiredDeliveryDate', header: 'Req. Date', cell: ({ row }) => formatDate(String(row.original.requiredDeliveryDate)) }, statusCol]
      case 'technicalPacks':
        return [refCol, { id: 'style', header: 'Style', accessorFn: (r) => styleMap.get(String(r.styleId))?.styleName ?? '—' }, { accessorKey: 'revision', header: 'Rev' }, { accessorKey: 'preparedBy', header: 'Prepared By' }, { accessorKey: 'effectiveDate', header: 'Effective', cell: ({ row }) => formatDate(String(row.original.effectiveDate)) }, statusCol]
      case 'samples':
        return [refCol, { id: 'style', header: 'Style', accessorFn: (r) => styleMap.get(String(r.styleId))?.refNumber ?? '—' }, { accessorKey: 'sampleType', header: 'Type' }, { accessorKey: 'colour', header: 'Colour' }, { accessorKey: 'size', header: 'Size' }, { accessorKey: 'materialReadiness', header: 'Material' }, { accessorKey: 'targetDate', header: 'Target', cell: ({ row }) => formatDate(String(row.original.targetDate)) }, statusCol]
      case 'buyerApprovals':
        return [refCol, { id: 'buyer', header: 'Buyer', accessorFn: (r) => buyerMap.get(String(r.buyerId))?.name ?? '—' }, { id: 'style', header: 'Style', accessorFn: (r) => styleMap.get(String(r.styleId))?.refNumber ?? '—' }, { accessorKey: 'category', header: 'Approval Category' }, { accessorKey: 'targetApprovalDate', header: 'Target Date', cell: ({ row }) => formatDate(String(row.original.targetApprovalDate)) }, { accessorKey: 'merchandiser', header: 'Merchandiser' }, statusCol]
      case 'styleCostings':
        return [refCol, { id: 'style', header: 'Style', accessorFn: (r) => styleMap.get(String(r.styleId))?.styleName ?? '—' }, { accessorKey: 'tradeBasis', header: 'Basis' }, { accessorKey: 'plannedQty', header: 'Plan Qty' }, { accessorKey: 'estimatedUnitCostPaise', header: 'Est. Cost', cell: ({ row }) => formatINR(Number(row.original.estimatedUnitCostPaise)) }, { accessorKey: 'sellingPricePaise', header: 'Selling Price', cell: ({ row }) => formatINR(Number(row.original.sellingPricePaise)) }, { accessorKey: 'marginPct', header: 'Margin %', cell: ({ row }) => <span className="text-[var(--color-success)] font-semibold">{formatPercent(Number(row.original.marginPct))}</span> }, { accessorKey: 'markupPct', header: 'Markup %', cell: ({ row }) => formatPercent(Number(row.original.markupPct)) }, statusCol]
      case 'quotations':
        return [refCol, { id: 'buyer', header: 'Buyer', accessorFn: (r) => buyerMap.get(String(r.buyerId))?.name ?? '—' }, { accessorKey: 'quantity', header: 'Qty' }, { accessorKey: 'unitPricePaise', header: 'Unit Price', cell: ({ row }) => formatINR(Number(row.original.unitPricePaise)) }, { accessorKey: 'commercialTerms', header: 'Terms' }, { accessorKey: 'validUntil', header: 'Valid Until', cell: ({ row }) => formatDate(String(row.original.validUntil)) }, statusCol]
      case 'timeActionMilestones':
        return [refCol, { id: 'order', header: 'Order', accessorFn: (r) => orderMap.get(String(r.orderId))?.refNumber ?? '—' }, { accessorKey: 'milestone', header: 'Milestone' }, { accessorKey: 'department', header: 'Department' }, { accessorKey: 'plannedDate', header: 'Planned', cell: ({ row }) => formatDate(String(row.original.plannedDate)) }, { accessorKey: 'priority', header: 'Priority' }, statusCol]
      case 'productionOrders':
        return [refCol, { id: 'order', header: 'Buyer Order', accessorFn: (r) => orderMap.get(String(r.orderId))?.refNumber ?? '—' }, { id: 'style', header: 'Style', accessorFn: (r) => styleMap.get(String(r.styleId))?.styleName ?? '—' }, { accessorKey: 'plannedCutQty', header: 'Plan Cut' }, { accessorKey: 'actualCutQty', header: 'Actual Cut' }, { accessorKey: 'sewnGoodQty', header: 'Sewn Good' }, { accessorKey: 'readinessScore', header: 'Readiness', cell: ({ row }) => `${String(row.original.readinessScore)}%` }, statusCol]
      case 'billsOfMaterials':
        return [refCol, { id: 'style', header: 'Style', accessorFn: (r) => styleMap.get(String(r.styleId))?.styleName ?? '—' }, { accessorKey: 'revision', header: 'Rev' }, { id: 'lines', header: 'Items', accessorFn: (r) => Array.isArray(r.lines) ? r.lines.length : 0 }, { accessorKey: 'effectiveDate', header: 'Effective', cell: ({ row }) => formatDate(String(row.original.effectiveDate)) }, statusCol]
      case 'operationBulletins':
        return [refCol, { id: 'style', header: 'Style', accessorFn: (r) => styleMap.get(String(r.styleId))?.styleName ?? '—' }, { accessorKey: 'revision', header: 'Rev' }, { accessorKey: 'totalSmv', header: 'Total SMV (min)' }, { id: 'ops', header: 'Operations', accessorFn: (r) => Array.isArray(r.operations) ? r.operations.length : 0 }, statusCol]
      case 'fabrics':
        return [refCol, { accessorKey: 'name', header: 'Fabric Spec' }, { accessorKey: 'colour', header: 'Colour', cell: ({ row }) => <Swatch hex={String(row.original.colourHex)} label={String(row.original.colour)} /> }, { accessorKey: 'gsm', header: 'GSM' }, { accessorKey: 'totalLengthM', header: 'Total (m)' }, { accessorKey: 'reservedLengthM', header: 'Reserved (m)' }, { accessorKey: 'availableLengthM', header: 'Available (m)' }, { accessorKey: 'qualityStatus', header: 'QC', cell: ({ row }) => <StatusBadge status={String(row.original.qualityStatus)} /> }]
      case 'fabricRolls':
        return [refCol, { accessorKey: 'shadeLot', header: 'Shade Lot' }, { accessorKey: 'colour', header: 'Colour', cell: ({ row }) => <Swatch hex={String(row.original.colourHex)} label={String(row.original.colour)} /> }, { accessorKey: 'measuredLengthM', header: 'Length (m)' }, { accessorKey: 'measuredWeightKg', header: 'Net Wt (kg)' }, { accessorKey: 'relaxationStatus', header: 'Relaxation' }, { accessorKey: 'qualityStatus', header: 'QC Status', cell: ({ row }) => <StatusBadge status={String(row.original.qualityStatus)} /> }]
      case 'shadeLots':
        return [refCol, { id: 'style', header: 'Style', accessorFn: (r) => styleMap.get(String(r.styleId))?.refNumber ?? '—' }, { accessorKey: 'colour', header: 'Colour', cell: ({ row }) => <Swatch hex={String(row.original.colourHex)} label={String(row.original.colour)} /> }, { accessorKey: 'swatchRef', header: 'Swatch Ref' }, { accessorKey: 'rollCount', header: 'Rolls' }, { accessorKey: 'decision', header: 'Decision', cell: ({ row }) => <StatusBadge status={String(row.original.decision)} /> }]
      case 'trims':
        return [refCol, { accessorKey: 'name', header: 'Trim Item' }, { accessorKey: 'category', header: 'Category' }, { accessorKey: 'colour', header: 'Colour' }, { accessorKey: 'availableStock', header: 'Available' }, { accessorKey: 'reservedStock', header: 'Reserved' }, { accessorKey: 'minimumStock', header: 'Min Stock' }, statusCol]
      case 'materialMovements':
        return [refCol, { accessorKey: 'movementType', header: 'Movement' }, { accessorKey: 'materialType', header: 'Type' }, { accessorKey: 'materialName', header: 'Material' }, { accessorKey: 'quantity', header: 'Qty' }, { accessorKey: 'unit', header: 'Unit' }, { accessorKey: 'warehouse', header: 'Warehouse' }, statusCol]
      case 'markers':
        return [refCol, { id: 'style', header: 'Style', accessorFn: (r) => styleMap.get(String(r.styleId))?.refNumber ?? '—' }, { accessorKey: 'sizeRatio', header: 'Ratio' }, { accessorKey: 'fabricWidthCm', header: 'Width (cm)' }, { accessorKey: 'estConsumptionPerGarmentM', header: 'Est m/pc' }, { accessorKey: 'efficiencyPct', header: 'Eff %', cell: ({ row }) => formatPercent(Number(row.original.efficiencyPct)) }, statusCol]
      case 'cuttingOrders':
        return [refCol, { id: 'order', header: 'Order', accessorFn: (r) => orderMap.get(String(r.orderId))?.refNumber ?? '—' }, { accessorKey: 'colour', header: 'Colour' }, { accessorKey: 'shadeLot', header: 'Shade' }, { accessorKey: 'targetQty', header: 'Target' }, { accessorKey: 'actualCutQty', header: 'Cut Qty' }, { accessorKey: 'cuttingTable', header: 'Table' }, statusCol]
      case 'cuttingLays':
        return [refCol, { accessorKey: 'colour', header: 'Colour' }, { accessorKey: 'plyQty', header: 'Plies' }, { accessorKey: 'totalCutSets', header: 'Cut Sets' }, { accessorKey: 'fabricConsumedM', header: 'Consumed (m)' }, { accessorKey: 'damagedPanels', header: 'Damaged' }, { accessorKey: 'layDate', header: 'Date', cell: ({ row }) => formatDate(String(row.original.layDate)) }]
      case 'sewingLines':
        return [refCol, { accessorKey: 'name', header: 'Sewing Line' }, { accessorKey: 'supervisor', header: 'Supervisor' }, { accessorKey: 'availableOperators', header: 'Operators' }, { accessorKey: 'targetOutputPerDay', header: 'Target/Day' }, { accessorKey: 'actualOutputToday', header: 'Actual Today' }, { accessorKey: 'efficiencyPct', header: 'Eff %', cell: ({ row }) => formatPercent(Number(row.original.efficiencyPct)) }, statusCol]
      case 'hourlyProduction':
        return [refCol, { id: 'line', header: 'Line', accessorFn: (r) => lineMap.get(String(r.lineId))?.name ?? '—' }, { accessorKey: 'productionDate', header: 'Date', cell: ({ row }) => formatDate(String(row.original.productionDate)) }, { accessorKey: 'hourSlot', header: 'Interval' }, { accessorKey: 'targetQty', header: 'Target' }, { accessorKey: 'goodQty', header: 'Good' }, { accessorKey: 'reworkQty', header: 'Rework' }, { accessorKey: 'rejectedQty', header: 'Rejected' }]
      case 'jobWorkOrders':
        return [refCol, { accessorKey: 'type', header: 'Process' }, { id: 'vendor', header: 'Vendor', accessorFn: (r) => supplierMap.get(String(r.vendorId))?.name ?? '—' }, { accessorKey: 'issuedQty', header: 'Issued' }, { accessorKey: 'returnedAcceptedQty', header: 'Returned OK' }, { accessorKey: 'returnedPendingQty', header: 'Pending' }, { accessorKey: 'expectedReturnDate', header: 'Due', cell: ({ row }) => formatDate(String(row.original.expectedReturnDate)) }, statusCol]
      case 'finishingRecords':
        return [refCol, { accessorKey: 'stage', header: 'Stage' }, { accessorKey: 'team', header: 'Team' }, { accessorKey: 'inputQty', header: 'Input' }, { accessorKey: 'goodQty', header: 'Good' }, { accessorKey: 'reworkQty', header: 'Rework' }, { accessorKey: 'rejectedQty', header: 'Rejected' }, { accessorKey: 'completionDate', header: 'Date', cell: ({ row }) => formatDate(String(row.original.completionDate)) }]
      case 'qualityInspections':
        return [
          refCol, { accessorKey: 'stage', header: 'Stage' }, { accessorKey: 'inspectedUnits', header: 'Inspected' },
          { accessorKey: 'defectiveUnits', header: 'Defective Units' },
          { id: 'defPct', header: 'Defective %', cell: ({ row }) => formatPercent(calculateDefectiveUnitPct(Number(row.original.defectiveUnits), Number(row.original.inspectedUnits))) },
          { id: 'dhu', header: 'DHU', cell: ({ row }) => calculateDHU(Number(row.original.totalDefects), Number(row.original.inspectedUnits)).toFixed(1) },
          { accessorKey: 'inspector', header: 'Inspector' },
          { accessorKey: 'decision', header: 'Decision', cell: ({ row }) => <StatusBadge status={String(row.original.decision)} /> },
        ]
      case 'measurementInspections':
        return [refCol, { accessorKey: 'point', header: 'Point' }, { accessorKey: 'size', header: 'Size' }, { accessorKey: 'targetValue', header: 'Target' }, { accessorKey: 'actualValue', header: 'Actual' }, { accessorKey: 'tolerance', header: 'Tol ±' }, { accessorKey: 'passed', header: 'Result', cell: ({ row }) => <StatusBadge status={row.original.passed ? 'Passed' : 'Failed'} /> }]
      case 'reworkRecords':
        return [refCol, { accessorKey: 'reason', header: 'Defect Reason' }, { accessorKey: 'affectedQty', header: 'Affected' }, { accessorKey: 'recoveredQty', header: 'Recovered' }, { accessorKey: 'rejectedQty', header: 'Rejected' }, { accessorKey: 'disposition', header: 'Disposition' }, statusCol]
      case 'buyerComplaints':
        return [refCol, { id: 'buyer', header: 'Buyer', accessorFn: (r) => buyerMap.get(String(r.buyerId))?.name ?? '—' }, { accessorKey: 'issue', header: 'Reported Issue' }, { accessorKey: 'affectedQty', header: 'Qty' }, { accessorKey: 'reportedDate', header: 'Date', cell: ({ row }) => formatDate(String(row.original.reportedDate)) }, statusCol]
      case 'finishedGoods':
        return [refCol, { accessorKey: 'skuCode', header: 'SKU' }, { accessorKey: 'colour', header: 'Colour', cell: ({ row }) => <Swatch hex={String(row.original.colourHex)} label={String(row.original.colour)} /> }, { accessorKey: 'size', header: 'Size' }, { accessorKey: 'acceptedQty', header: 'Accepted' }, { accessorKey: 'availableQty', header: 'Available' }, { accessorKey: 'packedQty', header: 'Packed' }, { accessorKey: 'shippedQty', header: 'Shipped' }]
      case 'shipments':
        return [refCol, { id: 'buyer', header: 'Buyer', accessorFn: (r) => buyerMap.get(String(r.buyerId))?.name ?? '—' }, { accessorKey: 'destination', header: 'Destination' }, { accessorKey: 'totalPieces', header: 'Pieces' }, { accessorKey: 'transportMode', header: 'Mode' }, { accessorKey: 'plannedDate', header: 'Date', cell: ({ row }) => formatDate(String(row.original.plannedDate)) }, { accessorKey: 'freightEstimatePaise', header: 'Freight Est.', cell: ({ row }) => formatINR(Number(row.original.freightEstimatePaise)) }, statusCol]
      case 'salesReturns':
        return [refCol, { id: 'buyer', header: 'Buyer', accessorFn: (r) => buyerMap.get(String(r.buyerId))?.name ?? '—' }, { accessorKey: 'returnedQty', header: 'Qty' }, { accessorKey: 'reason', header: 'Reason' }, { accessorKey: 'disposition', header: 'Disposition' }, statusCol]
      case 'suppliers':
        return [refCol, { accessorKey: 'name', header: 'Supplier Name' }, { accessorKey: 'city', header: 'City' }, { accessorKey: 'leadTimeDays', header: 'Lead Time (d)' }, { accessorKey: 'paymentTerms', header: 'Terms' }, { accessorKey: 'rating', header: 'Rating' }, statusCol]
      case 'purchaseOrders':
        return [refCol, { id: 'sup', header: 'Supplier', accessorFn: (r) => supplierMap.get(String(r.supplierId))?.name ?? '—' }, { accessorKey: 'materialName', header: 'Material' }, { accessorKey: 'quantity', header: 'Qty' }, { accessorKey: 'receivedQty', header: 'Received' }, { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => formatINR(Number(row.original.totalPaise)) }, statusCol]
      case 'goodsReceipts':
        return [refCol, { accessorKey: 'materialName', header: 'Material' }, { accessorKey: 'lotRef', header: 'Lot' }, { accessorKey: 'receivedQty', header: 'Received' }, { accessorKey: 'acceptedQty', header: 'Accepted' }, { accessorKey: 'rejectedQty', header: 'Rejected' }, { accessorKey: 'receiptDate', header: 'Date', cell: ({ row }) => formatDate(String(row.original.receiptDate)) }, statusCol]
      case 'employees':
        return [refCol, { accessorKey: 'name', header: 'Employee Name' }, { accessorKey: 'department', header: 'Department' }, { accessorKey: 'designation', header: 'Designation' }, { accessorKey: 'employmentType', header: 'Type' }, { accessorKey: 'supervisor', header: 'Supervisor' }, statusCol]
      case 'attendance':
        return [refCol, { id: 'emp', header: 'Employee', accessorFn: (r) => empMap.get(String(r.employeeId))?.name ?? '—' }, { accessorKey: 'date', header: 'Date', cell: ({ row }) => formatDate(String(row.original.date)) }, { accessorKey: 'checkIn', header: 'In' }, { accessorKey: 'checkOut', header: 'Out' }, { accessorKey: 'workingHours', header: 'Hours' }, statusCol]
      case 'pieceRateRecords':
        return [refCol, { id: 'emp', header: 'Operator', accessorFn: (r) => empMap.get(String(r.employeeId))?.name ?? '—' }, { accessorKey: 'operation', header: 'Operation' }, { accessorKey: 'quantity', header: 'Output' }, { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => formatINR(Number(row.original.amountPaise)) }, statusCol]
      case 'machines':
        return [refCol, { accessorKey: 'category', header: 'Machine Category' }, { accessorKey: 'assetRef', header: 'Asset #' }, { accessorKey: 'manufacturer', header: 'Maker' }, { accessorKey: 'downtimeHoursMonth', header: 'Downtime (h)' }, { accessorKey: 'nextMaintenance', header: 'Next Maint.', cell: ({ row }) => formatDate(String(row.original.nextMaintenance)) }, statusCol]
      case 'maintenanceRecords':
        return [refCol, { accessorKey: 'type', header: 'Type' }, { accessorKey: 'issue', header: 'Issue' }, { accessorKey: 'technician', header: 'Technician' }, { accessorKey: 'costPaise', header: 'Cost', cell: ({ row }) => formatINR(Number(row.original.costPaise)) }, statusCol]
      case 'invoices':
        return [refCol, { id: 'buyer', header: 'Buyer', accessorFn: (r) => buyerMap.get(String(r.buyerId))?.name ?? '—' }, { accessorKey: 'quantity', header: 'Qty' }, { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => formatINR(Number(row.original.totalPaise)) }, { accessorKey: 'paidPaise', header: 'Paid', cell: ({ row }) => formatINR(Number(row.original.paidPaise)) }, { accessorKey: 'dueDate', header: 'Due', cell: ({ row }) => formatDate(String(row.original.dueDate)) }, statusCol]
      case 'customerPayments':
        return [refCol, { id: 'buyer', header: 'Buyer', accessorFn: (r) => buyerMap.get(String(r.buyerId))?.name ?? '—' }, { accessorKey: 'method', header: 'Method' }, { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => formatINR(Number(row.original.amountPaise)) }, { accessorKey: 'paymentDate', header: 'Date', cell: ({ row }) => formatDate(String(row.original.paymentDate)) }, statusCol]
      case 'supplierBills':
        return [refCol, { id: 'sup', header: 'Supplier', accessorFn: (r) => supplierMap.get(String(r.supplierId))?.name ?? '—' }, { accessorKey: 'materialName', header: 'Material' }, { accessorKey: 'totalPaise', header: 'Total', cell: ({ row }) => formatINR(Number(row.original.totalPaise)) }, { accessorKey: 'paidPaise', header: 'Paid', cell: ({ row }) => formatINR(Number(row.original.paidPaise)) }, statusCol]
      case 'expenses':
        return [refCol, { accessorKey: 'category', header: 'Category' }, { accessorKey: 'department', header: 'Department' }, { accessorKey: 'description', header: 'Description' }, { accessorKey: 'amountPaise', header: 'Amount', cell: ({ row }) => formatINR(Number(row.original.amountPaise)) }, { accessorKey: 'expenseDate', header: 'Date', cell: ({ row }) => formatDate(String(row.original.expenseDate)) }, { accessorKey: 'paymentStatus', header: 'Payment', cell: ({ row }) => <StatusBadge status={String(row.original.paymentStatus)} /> }]
      case 'notifications':
        return [{ accessorKey: 'category', header: 'Category' }, { accessorKey: 'title', header: 'Title' }, { accessorKey: 'message', header: 'Message' }, { accessorKey: 'priority', header: 'Priority', cell: ({ row }) => <StatusBadge status={String(row.original.priority)} /> }]
      case 'activityLogs':
        return [{ accessorKey: 'timestamp', header: 'Time', cell: ({ row }) => formatDate(String(row.original.timestamp)) }, { accessorKey: 'user', header: 'Demo User' }, { accessorKey: 'module', header: 'Module' }, { accessorKey: 'recordRef', header: 'Record' }, { accessorKey: 'action', header: 'Action' }, { accessorKey: 'summary', header: 'Summary' }]
      default:
        return [refCol, { accessorKey: 'title', header: 'Document Title' }, { accessorKey: 'category', header: 'Category' }, { accessorKey: 'relatedRef', header: 'Related Ref' }, { accessorKey: 'version', header: 'Version' }, { accessorKey: 'uploadDate', header: 'Date', cell: ({ row }) => formatDate(String(row.original.uploadDate)) }, statusCol]
    }
  }

  return (
    <div className="space-y-4">
      <PageHeader title={title} description={description} />
      <DataTable
        data={rows}
        columns={buildColumns()}
        title={title}
      />
      {table === 'qualityInspections' && (
        <Card className="p-3 text-xs text-[var(--color-text-muted)]">
          Note: Defective Unit % = Defective Units ÷ Inspected Units × 100. DHU = Total Defects ÷ Inspected Units × 100. AQL-style criteria shown here are configurable demonstration rules, not verified standard certification.
        </Card>
      )}
    </div>
  )
}
