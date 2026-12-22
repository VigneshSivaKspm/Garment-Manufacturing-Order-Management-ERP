import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { useParams } from 'react-router-dom'
import { FileSpreadsheet, FileText, Download, Printer } from 'lucide-react'
import { toast } from 'sonner'
import { db } from '@/database/db'
import { Card, PageHeader, Button, Select } from '@/components/ui/primitives'
import { exportToCSV, exportToExcel, exportToPDF } from '@/utils/exports'
import { formatDate, formatINR } from '@/utils/format'

const REPORT_CATALOG = [
  { id: 'order-register', category: 'merchandising', title: 'Buyer Order Register', desc: 'All confirmed & active buyer POs with quantities and shipment deadlines.' },
  { id: 'style-dev', category: 'merchandising', title: 'Style Development Report', desc: 'Style master catalogue with buyer, season, GSM, SMV and sample status.' },
  { id: 'sample-status', category: 'merchandising', title: 'Sample Status Report', desc: 'Proto, fit, size set and PP sample readiness and buyer feedback.' },
  { id: 'pending-approvals', category: 'merchandising', title: 'Pending Buyer Approvals', desc: 'Approvals awaiting buyer sign-off impacting production readiness.' },
  { id: 'production-status', category: 'production', title: 'Production Order Status', desc: 'Planned cut, actual cut, sewn, rework, rejected and finished totals.' },
  { id: 'line-efficiency', category: 'production', title: 'Sewing Line Efficiency', desc: 'Operators, target output, actual good output and efficiency %.' },
  { id: 'bundle-trace', category: 'production', title: 'Bundle Traceability Report', desc: 'Bundle location, shade lot, colour, size and quantity conservation.' },
  { id: 'fabric-inventory', category: 'inventory', title: 'Fabric Inventory Valuation', desc: 'Fabric lengths, weights, reservations, available stock and quality status.' },
  { id: 'fabric-rolls', category: 'inventory', title: 'Fabric Roll Availability', desc: 'Individual roll lengths, measured weights, shade lots and holds.' },
  { id: 'trims-stock', category: 'inventory', title: 'Trims Inventory & Shortages', desc: 'Available vs reserved vs minimum stock levels across trim categories.' },
  { id: 'qc-summary', category: 'quality', title: 'Quality Inspection Summary', desc: 'Incoming, cutting, inline, end-line and final inspections with defect rates.' },
  { id: 'rework-report', category: 'quality', title: 'Rework & Rejection Report', desc: 'Affected, recovered and rejected quantities with disposition tracking.' },
  { id: 'carton-register', category: 'packing', title: 'Carton Register', desc: 'Carton-level packing types, piece totals, weights and dispatch status.' },
  { id: 'shipment-status', category: 'packing', title: 'Shipment & Dispatch Report', desc: 'Buyer shipments, destinations, freight estimates and delivery status.' },
  { id: 'employee-dir', category: 'workforce', title: 'Employee & Skill Directory', desc: 'Workforce roster, departments, designations and compensation types.' },
  { id: 'piece-rate', category: 'workforce', title: 'Piece-Rate Compensation Report', desc: 'Operator attributed output, approved unit rates and payable amounts.' },
  { id: 'invoice-register', category: 'financial', title: 'Commercial Invoice Register', desc: 'Issued invoices, collections, outstanding receivables and due dates.' },
  { id: 'expense-register', category: 'financial', title: 'Manufacturing Expense Register', desc: 'Factory overheads, labour, power, maintenance and freight expenses.' },
]

export function ReportsCenterPage() {
  const { category } = useParams()
  const [catFilter, setCatFilter] = useState(category ?? 'ALL')

  const orders = useLiveQuery(() => db.salesOrders.toArray(), []) ?? []
  const styles = useLiveQuery(() => db.styles.toArray(), []) ?? []
  const samples = useLiveQuery(() => db.samples.toArray(), []) ?? []
  const approvals = useLiveQuery(() => db.buyerApprovals.toArray(), []) ?? []
  const prodOrders = useLiveQuery(() => db.productionOrders.toArray(), []) ?? []
  const lines = useLiveQuery(() => db.sewingLines.toArray(), []) ?? []
  const bundles = useLiveQuery(() => db.garmentBundles.toArray(), []) ?? []
  const fabrics = useLiveQuery(() => db.fabrics.toArray(), []) ?? []
  const rolls = useLiveQuery(() => db.fabricRolls.toArray(), []) ?? []
  const trims = useLiveQuery(() => db.trims.toArray(), []) ?? []
  const qcs = useLiveQuery(() => db.qualityInspections.toArray(), []) ?? []
  const reworks = useLiveQuery(() => db.reworkRecords.toArray(), []) ?? []
  const cartons = useLiveQuery(() => db.cartons.toArray(), []) ?? []
  const shipments = useLiveQuery(() => db.shipments.toArray(), []) ?? []
  const employees = useLiveQuery(() => db.employees.toArray(), []) ?? []
  const pieceRates = useLiveQuery(() => db.pieceRateRecords.toArray(), []) ?? []
  const invoices = useLiveQuery(() => db.invoices.toArray(), []) ?? []
  const expenses = useLiveQuery(() => db.expenses.toArray(), []) ?? []

  const getReportPayload = (id: string) => {
    switch (id) {
      case 'order-register':
        return {
          title: 'Buyer Order Register',
          cols: [{ header: 'Order #', key: 'ref' }, { header: 'Buyer PO', key: 'po' }, { header: 'Ordered', key: 'qty' }, { header: 'Cut', key: 'cut' }, { header: 'Packed', key: 'packed' }, { header: 'Value', key: 'val' }, { header: 'Deadline', key: 'due' }, { header: 'Status', key: 'status' }],
          rows: orders.map((o) => ({ ref: o.refNumber, po: o.buyerPoRef, qty: o.totalOrderedQty, cut: o.cutQty, packed: o.packedQty, val: formatINR(o.orderValuePaise), due: formatDate(o.shipmentDeadline), status: o.status })),
        }
      case 'style-dev':
        return {
          title: 'Style Development Report',
          cols: [{ header: 'Style #', key: 'ref' }, { header: 'Name', key: 'name' }, { header: 'Category', key: 'cat' }, { header: 'GSM', key: 'gsm' }, { header: 'SMV', key: 'smv' }, { header: 'Target Price', key: 'price' }, { header: 'Status', key: 'status' }],
          rows: styles.map((s) => ({ ref: s.refNumber, name: s.styleName, cat: s.category, gsm: s.gsm, smv: s.smv, price: formatINR(s.targetPricePaise), status: s.status })),
        }
      case 'sample-status':
        return {
          title: 'Sample Status Report',
          cols: [{ header: 'Sample #', key: 'ref' }, { header: 'Type', key: 'type' }, { header: 'Colour', key: 'colour' }, { header: 'Size', key: 'size' }, { header: 'Readiness', key: 'ready' }, { header: 'Status', key: 'status' }],
          rows: samples.map((s) => ({ ref: s.refNumber, type: s.sampleType, colour: s.colour, size: s.size, ready: s.materialReadiness, status: s.status })),
        }
      case 'pending-approvals':
        return {
          title: 'Pending Buyer Approvals',
          cols: [{ header: 'Approval #', key: 'ref' }, { header: 'Category', key: 'cat' }, { header: 'Target Date', key: 'due' }, { header: 'Merchandiser', key: 'merc' }, { header: 'Status', key: 'status' }],
          rows: approvals.map((a) => ({ ref: a.refNumber, cat: a.category, due: formatDate(a.targetApprovalDate), merc: a.merchandiser, status: a.status })),
        }
      case 'production-status':
        return {
          title: 'Production Order Status',
          cols: [{ header: 'PRD #', key: 'ref' }, { header: 'Planned Cut', key: 'pcut' }, { header: 'Actual Cut', key: 'acut' }, { header: 'Sewn Good', key: 'sewn' }, { header: 'Finished', key: 'fin' }, { header: 'Status', key: 'status' }],
          rows: prodOrders.map((p) => ({ ref: p.refNumber, pcut: p.plannedCutQty, acut: p.actualCutQty, sewn: p.sewnGoodQty, fin: p.finishedQty, status: p.status })),
        }
      case 'line-efficiency':
        return {
          title: 'Sewing Line Efficiency',
          cols: [{ header: 'Line', key: 'name' }, { header: 'Ops', key: 'ops' }, { header: 'Target', key: 'tgt' }, { header: 'Actual', key: 'act' }, { header: 'Efficiency %', key: 'eff' }, { header: 'Status', key: 'status' }],
          rows: lines.map((l) => ({ name: l.name, ops: l.availableOperators, tgt: l.targetOutputPerDay, act: l.actualOutputToday, eff: `${l.efficiencyPct}%`, status: l.status })),
        }
      case 'bundle-trace':
        return {
          title: 'Bundle Traceability Report',
          cols: [{ header: 'Bundle #', key: 'ref' }, { header: 'Colour', key: 'colour' }, { header: 'Size', key: 'size' }, { header: 'Shade Lot', key: 'shade' }, { header: 'Qty', key: 'qty' }, { header: 'Location', key: 'loc' }, { header: 'Status', key: 'status' }],
          rows: bundles.map((b) => ({ ref: b.refNumber, colour: b.colour, size: b.size, shade: b.shadeLot, qty: b.quantity, loc: b.location, status: b.status })),
        }
      case 'fabric-inventory':
        return {
          title: 'Fabric Inventory Valuation',
          cols: [{ header: 'Code', key: 'ref' }, { header: 'Fabric', key: 'name' }, { header: 'Colour', key: 'colour' }, { header: 'Total (m)', key: 'total' }, { header: 'Reserved (m)', key: 'res' }, { header: 'Available (m)', key: 'avail' }, { header: 'QC', key: 'qc' }],
          rows: fabrics.map((f) => ({ ref: f.refNumber, name: f.name, colour: f.colour, total: f.totalLengthM, res: f.reservedLengthM, avail: f.availableLengthM, qc: f.qualityStatus })),
        }
      case 'fabric-rolls':
        return {
          title: 'Fabric Roll Availability',
          cols: [{ header: 'Roll #', key: 'ref' }, { header: 'Shade Lot', key: 'shade' }, { header: 'Colour', key: 'colour' }, { header: 'Length (m)', key: 'len' }, { header: 'Weight (kg)', key: 'wt' }, { header: 'QC', key: 'qc' }],
          rows: rolls.map((r) => ({ ref: r.refNumber, shade: r.shadeLot, colour: r.colour, len: r.measuredLengthM, wt: r.measuredWeightKg, qc: r.qualityStatus })),
        }
      case 'trims-stock':
        return {
          title: 'Trims Inventory & Shortages',
          cols: [{ header: 'Code', key: 'ref' }, { header: 'Trim', key: 'name' }, { header: 'Category', key: 'cat' }, { header: 'Available', key: 'avail' }, { header: 'Min Stock', key: 'min' }, { header: 'Status', key: 'status' }],
          rows: trims.map((t) => ({ ref: t.refNumber, name: t.name, cat: t.category, avail: t.availableStock, min: t.minimumStock, status: t.status })),
        }
      case 'qc-summary':
        return {
          title: 'Quality Inspection Summary',
          cols: [{ header: 'QC #', key: 'ref' }, { header: 'Stage', key: 'stage' }, { header: 'Inspected', key: 'ins' }, { header: 'Defective', key: 'def' }, { header: 'Total Defects', key: 'td' }, { header: 'Decision', key: 'dec' }],
          rows: qcs.map((q) => ({ ref: q.refNumber, stage: q.stage, ins: q.inspectedUnits, def: q.defectiveUnits, td: q.totalDefects, dec: q.decision })),
        }
      case 'rework-report':
        return {
          title: 'Rework & Rejection Report',
          cols: [{ header: 'RWK #', key: 'ref' }, { header: 'Affected', key: 'aff' }, { header: 'Recovered', key: 'rec' }, { header: 'Rejected', key: 'rej' }, { header: 'Disposition', key: 'disp' }, { header: 'Status', key: 'status' }],
          rows: reworks.map((r) => ({ ref: r.refNumber, aff: r.affectedQty, rec: r.recoveredQty, rej: r.rejectedQty, disp: r.disposition, status: r.status })),
        }
      case 'carton-register':
        return {
          title: 'Carton Register',
          cols: [{ header: 'Carton #', key: 'ref' }, { header: 'Packing Type', key: 'type' }, { header: 'Pieces', key: 'pcs' }, { header: 'Gross (kg)', key: 'gw' }, { header: 'Status', key: 'status' }],
          rows: cartons.map((c) => ({ ref: c.refNumber, type: c.packingType, pcs: c.totalPieces, gw: c.grossWeightKg, status: c.status })),
        }
      case 'shipment-status':
        return {
          title: 'Shipment & Dispatch Report',
          cols: [{ header: 'Shipment #', key: 'ref' }, { header: 'Destination', key: 'dest' }, { header: 'Pieces', key: 'pcs' }, { header: 'Mode', key: 'mode' }, { header: 'Planned', key: 'date' }, { header: 'Status', key: 'status' }],
          rows: shipments.map((s) => ({ ref: s.refNumber, dest: s.destination, pcs: s.totalPieces, mode: s.transportMode, date: formatDate(s.plannedDate), status: s.status })),
        }
      case 'employee-dir':
        return {
          title: 'Employee & Skill Directory',
          cols: [{ header: 'EMP #', key: 'ref' }, { header: 'Name', key: 'name' }, { header: 'Department', key: 'dept' }, { header: 'Designation', key: 'desig' }, { header: 'Type', key: 'type' }],
          rows: employees.map((e) => ({ ref: e.refNumber, name: e.name, dept: e.department, desig: e.designation, type: e.employmentType })),
        }
      case 'piece-rate':
        return {
          title: 'Piece-Rate Compensation Report',
          cols: [{ header: 'PR #', key: 'ref' }, { header: 'Operation', key: 'op' }, { header: 'Qty', key: 'qty' }, { header: 'Amount', key: 'amt' }, { header: 'Status', key: 'status' }],
          rows: pieceRates.map((p) => ({ ref: p.refNumber, op: p.operation, qty: p.quantity, amt: formatINR(p.amountPaise), status: p.status })),
        }
      case 'invoice-register':
        return {
          title: 'Commercial Invoice Register',
          cols: [{ header: 'Invoice #', key: 'ref' }, { header: 'Qty', key: 'qty' }, { header: 'Total', key: 'total' }, { header: 'Paid', key: 'paid' }, { header: 'Due Date', key: 'due' }, { header: 'Status', key: 'status' }],
          rows: invoices.map((i) => ({ ref: i.refNumber, qty: i.quantity, total: formatINR(i.totalPaise), paid: formatINR(i.paidPaise), due: formatDate(i.dueDate), status: i.status })),
        }
      default:
        return {
          title: 'Manufacturing Expense Register',
          cols: [{ header: 'EXP #', key: 'ref' }, { header: 'Category', key: 'cat' }, { header: 'Department', key: 'dept' }, { header: 'Amount', key: 'amt' }, { header: 'Date', key: 'date' }, { header: 'Payment', key: 'pay' }],
          rows: expenses.map((e) => ({ ref: e.refNumber, cat: e.category, dept: e.department, amt: formatINR(e.amountPaise), date: formatDate(e.expenseDate), pay: e.paymentStatus })),
        }
    }
  }

  const visibleReports = REPORT_CATALOG.filter((r) => catFilter === 'ALL' || r.category === catFilter)

  return (
    <div className="space-y-5">
      <PageHeader
        title="Apparel Manufacturing Reports Centre"
        description="Export live demonstration reports derived directly from stored IndexedDB records in PDF, Excel, or CSV formats."
        actions={
          <>
            <Select value={catFilter} onChange={(e) => setCatFilter(e.target.value)} className="h-9 w-48 text-xs">
              <option value="ALL">All Categories</option>
              <option value="merchandising">Merchandising</option>
              <option value="production">Production</option>
              <option value="inventory">Inventory</option>
              <option value="quality">Quality</option>
              <option value="packing">Packing &amp; Shipment</option>
              <option value="workforce">Workforce</option>
              <option value="financial">Financial</option>
            </Select>
            <Button variant="outline" size="sm" onClick={() => window.print()}>
              <Printer className="h-3.5 w-3.5" /> Print
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
        {visibleReports.map((rep) => (
          <Card key={rep.id} className="p-4 flex flex-col justify-between gap-3">
            <div>
              <div className="text-[10.5px] uppercase tracking-wider font-semibold text-[var(--color-accent)]">{rep.category}</div>
              <h3 className="text-sm font-semibold text-[var(--color-text)] mt-0.5">{rep.title}</h3>
              <p className="text-xs text-[var(--color-text-muted)] mt-1">{rep.desc}</p>
            </div>
            <div className="flex items-center gap-1.5 pt-2 border-t border-[var(--color-border)]">
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const p = getReportPayload(rep.id)
                  await exportToPDF({ filename: `${rep.id}.pdf`, title: p.title, columns: p.cols, rows: p.rows.slice(0, 120) })
                  toast.success(`Generated ${rep.title} PDF`)
                }}
              >
                <FileText className="h-3.5 w-3.5" /> PDF
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={async () => {
                  const p = getReportPayload(rep.id)
                  await exportToExcel(`${rep.id}.xlsx`, p.title, p.cols, p.rows)
                  toast.success(`Exported ${rep.title} Excel`)
                }}
              >
                <FileSpreadsheet className="h-3.5 w-3.5" /> Excel
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  const p = getReportPayload(rep.id)
                  exportToCSV(`${rep.id}.csv`, p.cols, p.rows)
                  toast.success(`Exported ${rep.title} CSV`)
                }}
              >
                <Download className="h-3.5 w-3.5" /> CSV
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  )
}
