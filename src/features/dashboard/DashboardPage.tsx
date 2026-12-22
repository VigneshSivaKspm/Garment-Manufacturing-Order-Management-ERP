import { useMemo, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router-dom'
import {
  ShoppingBag,
  Layers,
  CheckCircle2,
  AlertTriangle,
  Scissors,
  ShieldCheck,
  PackageCheck,
  Truck,
  ArrowRight,
  Plus,
} from 'lucide-react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts'
import { db } from '@/database/db'
import { useAppStore } from '@/stores/appStore'
import {
  Card,
  KpiCard,
  PageHeader,
  StatusBadge,
  Button,
  GarmentThumb,
  Select,
} from '@/components/ui/primitives'
import { formatDate, formatINR, formatNumber, formatPercent } from '@/utils/format'

export function DashboardPage() {
  const activeFactoryId = useAppStore((s) => s.activeFactoryId)
  const [buyerFilter, setBuyerFilter] = useState('ALL')
  const [statusFilter, setStatusFilter] = useState('ALL')

  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? []
  const buyers = useLiveQuery(() => db.buyers.toArray(), []) ?? []
  const styles = useLiveQuery(() => db.styles.toArray(), []) ?? []
  const lines = useLiveQuery(() => db.sewingLines.toArray(), []) ?? []
  const fabrics = useLiveQuery(() => db.fabrics.toArray(), []) ?? []
  const trims = useLiveQuery(() => db.trims.toArray(), []) ?? []
  const inspections = useLiveQuery(() => db.qualityInspections.toArray(), []) ?? []
  const shipments = useLiveQuery(() => db.shipments.toArray(), []) ?? []

  const buyerMap = useMemo(() => new Map(buyers.map((b) => [b.id, b])), [buyers])
  const styleMap = useMemo(() => new Map(styles.map((s) => [s.id, s])), [styles])

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (activeFactoryId !== 'ALL' && o.factoryId !== activeFactoryId) return false
      if (buyerFilter !== 'ALL' && o.buyerId !== buyerFilter) return false
      if (statusFilter !== 'ALL' && o.status !== statusFilter) return false
      return true
    })
  }, [orders, activeFactoryId, buyerFilter, statusFilter])

  const filteredLines = useMemo(
    () => lines.filter((l) => activeFactoryId === 'ALL' || l.factoryId === activeFactoryId),
    [lines, activeFactoryId],
  )

  const kpis = useMemo(() => {
    const activeOrders = filteredOrders.filter((o) => !['Completed', 'Cancelled'].includes(o.status))
    const totalOrderedQty = filteredOrders.reduce((s, o) => s + o.totalOrderedQty, 0)
    const readyCount = filteredOrders.filter((o) => o.status === 'Ready for Production' || o.status === 'Confirmed').length
    const todayIso = new Date().toISOString().slice(0, 10)
    const atRisk = activeOrders.filter((o) => {
      const diffDays = (new Date(o.shipmentDeadline).getTime() - new Date(todayIso).getTime()) / 86400000
      return diffDays <= 7 && o.packedQty < o.totalOrderedQty * 0.85
    }).length
    const sewnToday = filteredLines.reduce((s, l) => s + l.actualOutputToday, 0)
    const awaitingQc = filteredOrders.reduce((s, o) => s + Math.max(0, o.sewnQty - o.finishedQty), 0)
    const totalPacked = filteredOrders.reduce((s, o) => s + o.packedQty, 0)
    const upcomingShip = shipments.filter((s) => ['Ready', 'Planned', 'Packing in Progress'].includes(s.status)).length
    const totalOrderValuePaise = activeOrders.reduce((s, o) => s + o.orderValuePaise, 0)
    const plannedCut = filteredOrders.reduce((s, o) => s + o.plannedQty, 0)
    const actualCut = filteredOrders.reduce((s, o) => s + o.cutQty, 0)
    const totalSewn = filteredOrders.reduce((s, o) => s + o.sewnQty, 0)
    const totalFinished = filteredOrders.reduce((s, o) => s + o.finishedQty, 0)
    const totalDispatched = filteredOrders.reduce((s, o) => s + o.dispatchedQty, 0)
    const runningLines = filteredLines.filter((l) => l.status === 'Running')
    const avgEff =
      runningLines.length > 0
        ? runningLines.reduce((s, l) => s + l.efficiencyPct, 0) / runningLines.length
        : 0
    const passedQc = inspections.filter((q) => q.decision === 'Passed').length
    const acceptancePct = inspections.length > 0 ? (passedQc / inspections.length) * 100 : 0
    const lowTrims = trims.filter((t) => t.availableStock < t.minimumStock).length
    const heldFabrics = fabrics.filter((f) => f.qualityStatus === 'Quality Hold').length
    const availableFabricM = fabrics
      .filter((f) => f.qualityStatus === 'Accepted')
      .reduce((s, f) => s + f.availableLengthM, 0)
    const reservedFabricM = fabrics.reduce((s, f) => s + f.reservedLengthM, 0)

    return {
      activeCount: activeOrders.length,
      totalOrderedQty,
      readyCount,
      atRisk,
      sewnToday,
      awaitingQc,
      totalPacked,
      upcomingShip,
      totalOrderValuePaise,
      plannedCut,
      actualCut,
      totalSewn,
      totalFinished,
      totalDispatched,
      avgEff,
      acceptancePct,
      lowTrims,
      heldFabrics,
      availableFabricM,
      reservedFabricM,
    }
  }, [filteredOrders, filteredLines, inspections, trims, fabrics, shipments])

  const stageChartData = [
    { stage: 'Ordered', qty: kpis.totalOrderedQty },
    { stage: 'Cut', qty: kpis.actualCut },
    { stage: 'Sewn', qty: kpis.totalSewn },
    { stage: 'Finished', qty: kpis.totalFinished },
    { stage: 'Packed', qty: kpis.totalPacked },
    { stage: 'Dispatched', qty: kpis.totalDispatched },
  ]

  const lineChartData = filteredLines.slice(0, 10).map((l) => ({
    line: l.name.split(' (')[0],
    target: l.targetOutputPerDay,
    actual: l.actualOutputToday,
    efficiency: l.efficiencyPct,
  }))

  const upcomingOrders = useMemo(
    () =>
      [...filteredOrders]
        .filter((o) => !['Completed', 'Cancelled'].includes(o.status))
        .sort((a, b) => a.shipmentDeadline.localeCompare(b.shipmentDeadline))
        .slice(0, 8),
    [filteredOrders],
  )

  return (
    <div className="space-y-5">
      <PageHeader
        title="Apparel Production Overview"
        description="Track buyer orders, control factory production and deliver every style on schedule."
        actions={
          <>
            <Select
              value={buyerFilter}
              onChange={(e) => setBuyerFilter(e.target.value)}
              className="h-9 w-44 text-xs"
              aria-label="Filter by buyer"
            >
              <option value="ALL">All Buyers</option>
              {buyers.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </Select>
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 w-40 text-xs"
              aria-label="Filter by status"
            >
              <option value="ALL">All Order Stages</option>
              {['Confirmed', 'Material Planning', 'Awaiting Approvals', 'Ready for Production', 'Cutting', 'Sewing', 'Finishing', 'Packing', 'Ready for Shipment', 'Partially Shipped', 'Completed'].map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </Select>
            <Link to="/orders?new=1">
              <Button>
                <Plus className="h-4 w-4" />
                New Buyer Order
              </Button>
            </Link>
          </>
        }
      />

      {/* Primary Order KPIs (8) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <KpiCard
          label="Active Buyer Orders"
          value={formatNumber(kpis.activeCount)}
          sublabel={`Order Book: ${formatINR(kpis.totalOrderValuePaise)}`}
          icon={ShoppingBag}
        />
        <KpiCard
          label="Total Ordered Garment Qty"
          value={formatNumber(kpis.totalOrderedQty)}
          sublabel="Across filtered colour-size matrices"
          icon={Layers}
          tone="info"
        />
        <KpiCard
          label="Orders Ready for Production"
          value={formatNumber(kpis.readyCount)}
          sublabel="Confirmed & cleared to release"
          icon={CheckCircle2}
          tone="success"
        />
        <KpiCard
          label="Orders at Risk of Delay"
          value={formatNumber(kpis.atRisk)}
          sublabel="Deadline ≤ 7 days, < 85% packed"
          icon={AlertTriangle}
          tone={kpis.atRisk > 0 ? 'error' : 'success'}
        />
        <KpiCard
          label="Garments Produced Today"
          value={formatNumber(kpis.sewnToday)}
          sublabel={`Avg Line Eff: ${formatPercent(kpis.avgEff)}`}
          icon={Scissors}
          tone="accent"
        />
        <KpiCard
          label="Garments Awaiting Quality"
          value={formatNumber(kpis.awaitingQc)}
          sublabel={`QC Acceptance: ${formatPercent(kpis.acceptancePct)}`}
          icon={ShieldCheck}
          tone="warning"
        />
        <KpiCard
          label="Garments Packed"
          value={formatNumber(kpis.totalPacked)}
          sublabel={`Dispatched: ${formatNumber(kpis.totalDispatched)} pcs`}
          icon={PackageCheck}
          tone="success"
        />
        <KpiCard
          label="Upcoming Shipments"
          value={formatNumber(kpis.upcomingShip)}
          sublabel="Ready / planned export dispatches"
          icon={Truck}
          tone="info"
        />
      </div>

      {/* Material & Production Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-[var(--color-text-muted)]">Available Fabric Stock</div>
            <div className="text-lg font-semibold tabular-nums">{formatNumber(kpis.availableFabricM)} m</div>
          </div>
          <span className="text-[11px] text-[var(--color-text-secondary)]">Reserved: {formatNumber(kpis.reservedFabricM)} m</span>
        </Card>
        <Card className="px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-[var(--color-text-muted)]">Fabric Quality Holds</div>
            <div className="text-lg font-semibold tabular-nums text-[var(--color-error)]">{kpis.heldFabrics}</div>
          </div>
          <Link to="/inventory/fabric-rolls" className="text-xs text-[var(--color-primary)] hover:underline">
            Review
          </Link>
        </Card>
        <Card className="px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-[var(--color-text-muted)]">Trim Shortages (Low Stock)</div>
            <div className="text-lg font-semibold tabular-nums text-[var(--color-warning)]">{kpis.lowTrims}</div>
          </div>
          <Link to="/inventory/trims" className="text-xs text-[var(--color-primary)] hover:underline">
            Check MRP
          </Link>
        </Card>
        <Card className="px-4 py-3 flex items-center justify-between">
          <div>
            <div className="text-[11px] text-[var(--color-text-muted)]">Actual Cut vs Ordered</div>
            <div className="text-lg font-semibold tabular-nums">
              {formatPercent(kpis.totalOrderedQty > 0 ? (kpis.actualCut / kpis.totalOrderedQty) * 100 : 0, 0)}
            </div>
          </div>
          <span className="text-[11px] text-[var(--color-text-secondary)]">{formatNumber(kpis.actualCut)} pcs</span>
        </Card>
      </div>

      {/* Analytics Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-[15px] font-semibold">Order-to-Shipment Quantity Funnel</h2>
              <p className="text-xs text-[var(--color-text-muted)]">Reconciled garment pieces across active &amp; completed orders</p>
            </div>
            <Link to="/order-board" className="text-xs text-[var(--color-primary)] hover:underline inline-flex items-center gap-1">
              Status Board <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stageChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="stage" tick={{ fontSize: 12, fill: 'var(--color-text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    borderRadius: 7,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="qty" name="Garment Pieces" fill="#253B67" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-4">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h2 className="text-[15px] font-semibold">Sewing Line Target vs Actual Output</h2>
              <p className="text-xs text-[var(--color-text-muted)]">Live demonstration output from active sewing lines</p>
            </div>
            <Link to="/sewing/efficiency" className="text-xs text-[var(--color-primary)] hover:underline inline-flex items-center gap-1">
              Efficiency <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={lineChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="line" tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--color-text-secondary)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderColor: 'var(--color-border)',
                    borderRadius: 7,
                    fontSize: 12,
                  }}
                />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="target" name="Target Pcs" fill="#48617B" radius={[4, 4, 0, 0]} />
                <Bar dataKey="actual" name="Actual Good Pcs" fill="#C16845" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>
      </div>

      {/* Order Progress Board */}
      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold">Order Progress Board</h2>
            <p className="text-xs text-[var(--color-text-muted)]">Buyer purchase orders sorted by earliest shipment deadline</p>
          </div>
          <Link to="/orders" className="text-xs font-medium text-[var(--color-primary)] hover:underline">
            View all {orders.length} orders →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--color-surface-secondary)]/70 border-b border-[var(--color-border)] text-[11px] uppercase tracking-wider text-[var(--color-text-secondary)]">
                <th className="px-3 py-2.5">Style / Order</th>
                <th className="px-3 py-2.5">Buyer</th>
                <th className="px-3 py-2.5">Deadline</th>
                <th className="px-3 py-2.5 text-right">Ordered</th>
                <th className="px-3 py-2.5 text-right">Cut</th>
                <th className="px-3 py-2.5 text-right">Sewn</th>
                <th className="px-3 py-2.5 text-right">Finished</th>
                <th className="px-3 py-2.5 text-right">Packed</th>
                <th className="px-3 py-2.5">Progress</th>
                <th className="px-3 py-2.5">Stage</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)] text-[12.5px]">
              {upcomingOrders.map((o) => {
                const st = styleMap.get(o.styleId)
                const byr = buyerMap.get(o.buyerId)
                const pct = o.totalOrderedQty > 0 ? Math.round((o.packedQty / o.totalOrderedQty) * 100) : 0
                return (
                  <tr key={o.id} className="hover:bg-[var(--color-surface-secondary)]/35">
                    <td className="px-3 py-2.5">
                      <Link to={`/orders/${o.id}`} className="flex items-center gap-2.5 hover:text-[var(--color-primary)]">
                        <GarmentThumb hex={st?.imageColorHex} category={st?.category} />
                        <div>
                          <div className="font-mono-ref text-[11.5px] font-semibold text-[var(--color-primary)]">
                            {o.refNumber}
                          </div>
                          <div className="text-[11px] text-[var(--color-text-muted)]">{st?.styleName ?? o.styleId}</div>
                        </div>
                      </Link>
                    </td>
                    <td className="px-3 py-2.5 whitespace-nowrap">
                      <div className="font-medium">{byr?.name ?? o.buyerId}</div>
                      <div className="text-[11px] font-mono-ref text-[var(--color-text-muted)]">{o.buyerPoRef}</div>
                    </td>
                    <td className="px-3 py-2.5 tabular-nums whitespace-nowrap">{formatDate(o.shipmentDeadline)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{formatNumber(o.totalOrderedQty)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(o.cutQty)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(o.sewnQty)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(o.finishedQty)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(o.packedQty)}</td>
                    <td className="px-3 py-2.5 min-w-[110px]">
                      <div className="h-2 rounded-full bg-[var(--color-surface-secondary)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--color-primary)]"
                          style={{ width: `${Math.min(100, Math.max(4, pct))}%` }}
                        />
                      </div>
                      <div className="text-[10px] text-[var(--color-text-muted)] mt-0.5 tabular-nums">{pct}% packed</div>
                    </td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={o.status} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>

      {/* Sewing Line Performance */}
      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-semibold">Sewing Line Performance</h2>
            <p className="text-xs text-[var(--color-text-muted)]">Operators, target output, earned efficiency and active bottlenecks</p>
          </div>
          <Link to="/sewing/lines" className="text-xs font-medium text-[var(--color-primary)] hover:underline">
            Manage lines →
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[var(--color-surface-secondary)]/70 border-b border-[var(--color-border)] text-[11px] uppercase tracking-wider text-[var(--color-text-secondary)]">
                <th className="px-3 py-2.5">Line</th>
                <th className="px-3 py-2.5">Assigned Style</th>
                <th className="px-3 py-2.5 text-right">Operators</th>
                <th className="px-3 py-2.5 text-right">Target</th>
                <th className="px-3 py-2.5 text-right">Actual</th>
                <th className="px-3 py-2.5 text-right">Efficiency</th>
                <th className="px-3 py-2.5">Bottleneck</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)] text-[12.5px]">
              {filteredLines.slice(0, 8).map((l) => {
                const st = l.assignedStyleId ? styleMap.get(l.assignedStyleId) : undefined
                return (
                  <tr key={l.id} className="hover:bg-[var(--color-surface-secondary)]/35">
                    <td className="px-3 py-2.5 font-medium whitespace-nowrap">{l.name}</td>
                    <td className="px-3 py-2.5 text-xs text-[var(--color-text-secondary)]">{st?.styleName ?? '—'}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{l.availableOperators}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums">{formatNumber(l.targetOutputPerDay)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-semibold">{formatNumber(l.actualOutputToday)}</td>
                    <td className="px-3 py-2.5 text-right tabular-nums font-semibold">
                      <span
                        className={
                          l.efficiencyPct >= 70
                            ? 'text-[var(--color-success)]'
                            : l.efficiencyPct >= 55
                              ? 'text-[var(--color-warning)]'
                              : 'text-[var(--color-error)]'
                        }
                      >
                        {formatPercent(l.efficiencyPct)}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-xs text-[var(--color-text-muted)]">{l.bottleneckOp ?? 'None'}</td>
                    <td className="px-3 py-2.5">
                      <StatusBadge status={l.status} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
