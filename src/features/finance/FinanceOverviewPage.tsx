import { useMemo } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { IndianRupee, TrendingUp, Wallet, Package, AlertTriangle } from 'lucide-react'
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from 'recharts'
import { db } from '@/database/db'
import { Card, KpiCard, PageHeader, StatusBadge } from '@/components/ui/primitives'
import { formatINR, formatPercent } from '@/utils/format'

export function FinanceOverviewPage({ mode = 'overview' }: { mode?: 'overview' | 'costing' | 'profitability' }) {
  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? []
  const buyers = useLiveQuery(() => db.buyers.toArray(), []) ?? []
  const styles = useLiveQuery(() => db.styles.toArray(), []) ?? []
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? []
  const bills = useLiveQuery(() => db.supplierBills.toArray(), []) ?? []
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? []
  const fabrics = useLiveQuery(() => db.fabrics.toArray(), []) ?? []
  const trims = useLiveQuery(() => db.trims.toArray(), []) ?? []

  const buyerMap = useMemo(() => new Map(buyers.map((b) => [b.id, b])), [buyers])
  const styleMap = useMemo(() => new Map(styles.map((s) => [s.id, s])), [styles])

  const summary = useMemo(() => {
    const confirmedOrderVal = orders.reduce((s, o) => s + o.orderValuePaise, 0)
    const invoicedVal = invoices.reduce((s, i) => s + i.totalPaise, 0)
    const collectedVal = invoices.reduce((s, i) => s + i.paidPaise, 0)
    const receivables = Math.max(0, invoicedVal - collectedVal)
    const payables = bills.reduce((s, b) => s + Math.max(0, b.totalPaise - b.paidPaise), 0)
    const expenseVal = expenses.reduce((s, e) => s + e.amountPaise, 0)
    const fabricStockVal = fabrics.reduce((s, f) => s + Math.round(f.totalLengthM * f.ratePerMtrPaise), 0)
    const trimStockVal = trims.reduce((s, t) => s + Math.round(t.availableStock * t.ratePaise), 0)
    return { confirmedOrderVal, invoicedVal, collectedVal, receivables, payables, expenseVal, fabricStockVal, trimStockVal }
  }, [orders, invoices, bills, expenses, fabrics, trims])

  const profitabilityRows = useMemo(() => {
    return orders.slice(0, 18).map((o) => {
      const st = styleMap.get(o.styleId)
      const byr = buyerMap.get(o.buyerId)
      const estUnitCost = st?.approvedCostPaise ?? Math.round(o.unitPricePaise * 0.64)
      const actualUnitCost = Math.round(estUnitCost * 1.03)
      const shippedRev = o.dispatchedQty * o.unitPricePaise
      const recognizedCogs = o.dispatchedQty * actualUnitCost
      const grossContrib = shippedRev - recognizedCogs
      const marginPct = shippedRev > 0 ? (grossContrib / shippedRev) * 100 : 0
      return {
        id: o.id,
        ref: o.refNumber,
        buyer: byr?.name ?? '—',
        style: st?.styleName ?? '—',
        ordered: o.totalOrderedQty,
        dispatched: o.dispatchedQty,
        orderValue: o.orderValuePaise,
        estUnitCost,
        actualUnitCost,
        shippedRev,
        recognizedCogs,
        grossContrib,
        marginPct,
        status: o.status,
      }
    })
  }, [orders, buyerMap, styleMap])

  const chartData = profitabilityRows.slice(0, 8).map((r) => ({
    order: r.ref.slice(-4),
    Revenue: Math.round(r.orderValue / 100),
    EstCost: Math.round((r.ordered * r.estUnitCost) / 100),
  }))

  const title =
    mode === 'costing'
      ? 'Actual Style Costing (Estimated vs Actual)'
      : mode === 'profitability'
        ? 'Order Profitability Analysis'
        : 'Financial Overview'

  return (
    <div className="space-y-5">
      <PageHeader
        title={title}
        description="Demonstration management accounting distinguishing order value, invoiced revenue, collections, inventory valuation and recognized COGS."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <KpiCard label="Confirmed Order Value" value={formatINR(summary.confirmedOrderVal)} icon={TrendingUp} />
        <KpiCard label="Invoiced Revenue" value={formatINR(summary.invoicedVal)} icon={IndianRupee} tone="info" />
        <KpiCard label="Recorded Collections" value={formatINR(summary.collectedVal)} icon={Wallet} tone="success" />
        <KpiCard label="Outstanding Receivables" value={formatINR(summary.receivables)} icon={AlertTriangle} tone="warning" />
        <KpiCard label="Fabric & Trim Stock Value" value={formatINR(summary.fabricStockVal + summary.trimStockVal)} icon={Package} />
      </div>

      <Card className="p-4">
        <h2 className="text-sm font-semibold mb-3">Order Value vs Estimated Manufacturing Cost (INR)</h2>
        <div className="h-[260px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
              <XAxis dataKey="order" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="Revenue" fill="#253B67" radius={[4, 4, 0, 0]} />
              <Bar dataKey="EstCost" fill="#C16845" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <Card className="overflow-hidden">
        <div className="px-4 py-3 border-b border-[var(--color-border)] flex items-center justify-between">
          <h2 className="text-sm font-semibold">Order-Level Costing &amp; Gross Contribution</h2>
          <span className="text-[11px] text-[var(--color-text-muted)]">Supplier Payables: {formatINR(summary.payables)} · Expenses: {formatINR(summary.expenseVal)}</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[var(--color-surface-secondary)] text-[var(--color-text-secondary)] border-b border-[var(--color-border)]">
                <th className="px-3 py-2.5">Order</th>
                <th className="px-3 py-2.5">Buyer</th>
                <th className="px-3 py-2.5 text-right">Ordered</th>
                <th className="px-3 py-2.5 text-right">Shipped</th>
                <th className="px-3 py-2.5 text-right">Est. Unit Cost</th>
                <th className="px-3 py-2.5 text-right">Actual Unit Cost</th>
                <th className="px-3 py-2.5 text-right">Shipped Rev.</th>
                <th className="px-3 py-2.5 text-right">Gross Contrib.</th>
                <th className="px-3 py-2.5 text-right">Margin</th>
                <th className="px-3 py-2.5">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--color-border)]">
              {profitabilityRows.map((r) => (
                <tr key={r.id} className="hover:bg-[var(--color-surface-secondary)]/30">
                  <td className="px-3 py-2 font-mono-ref font-semibold text-[var(--color-primary)]">{r.ref}</td>
                  <td className="px-3 py-2">{r.buyer}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{r.ordered}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{r.dispatched}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatINR(r.estUnitCost)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatINR(r.actualUnitCost)}</td>
                  <td className="px-3 py-2 text-right tabular-nums">{formatINR(r.shippedRev)}</td>
                  <td className="px-3 py-2 text-right tabular-nums font-semibold">{formatINR(r.grossContrib)}</td>
                  <td className="px-3 py-2 text-right tabular-nums font-semibold text-[var(--color-success)]">
                    {formatPercent(r.marginPct)}
                  </td>
                  <td className="px-3 py-2"><StatusBadge status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  )
}
