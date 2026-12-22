import { useEffect, useState, Component, type ReactNode } from 'react'
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { Toaster } from 'sonner'
import { ensureSeeded } from '@/database/seed'
import { BRAND } from '@/config/brand'
import { AppShell } from '@/components/layout/AppShell'
import { DashboardPage } from '@/features/dashboard/DashboardPage'
import { ProductionCommandPage } from '@/features/production-floor/ProductionCommandPage'
import { OrderStatusBoardPage } from '@/features/order-board/OrderStatusBoardPage'
import { WorkspacePage } from '@/features/workspace/WorkspacePage'
import { StyleDetailPage } from '@/features/styles/StyleDetailPage'
import { OrderDetailPage } from '@/features/sales-orders/OrderDetailPage'
import { MrpPage } from '@/features/production/MrpPage'
import { ScheduleGanttPage } from '@/features/production/ScheduleGanttPage'
import { BundlesPage } from '@/features/cutting/BundlesPage'
import { CartonsPage } from '@/features/packing/CartonsPage'
import { FinanceOverviewPage } from '@/features/finance/FinanceOverviewPage'
import { ReportsCenterPage } from '@/features/reports/ReportsCenterPage'
import { SettingsPage } from '@/features/settings/SettingsPage'
import { AboutPage } from '@/features/about/AboutPage'
import { BuyersPage, StylesPage, SalesOrdersPage, GenericTablePage } from '@/features/modules/ModulePages'

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
  state = { hasError: false, message: '' }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message }
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center p-6 bg-[var(--color-bg)]">
          <div className="max-w-md w-full rounded-[10px] border border-[var(--color-border)] bg-[var(--color-surface)] p-6 text-center space-y-3">
            <img src={BRAND.logoLocal} alt={BRAND.company} className="h-12 w-12 object-contain mx-auto" />
            <h1 className="text-lg font-semibold">Application Error</h1>
            <p className="text-xs text-[var(--color-text-secondary)]">{this.state.message}</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 rounded-[7px] bg-[var(--color-primary)] text-white text-xs font-medium cursor-pointer"
            >
              Reload Application
            </button>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}

export function App() {
  const [ready, setReady] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    ensureSeeded()
      .then(() => setReady(true))
      .catch((err) => setError(err instanceof Error ? err.message : 'Failed to initialize local database.'))
  }, [])

  if (error) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-[#F5F5F2] text-[#232B36]">
        <div className="max-w-md text-center space-y-3 bg-white border border-[#DFE3E7] rounded-lg p-6">
          <img src={BRAND.logoLocal} alt={BRAND.company} className="h-12 w-12 object-contain mx-auto" />
          <h1 className="text-base font-semibold">Database Initialization Error</h1>
          <p className="text-xs text-[#566170]">{error}</p>
        </div>
      </div>
    )
  }

  if (!ready) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F5F5F2] text-[#232B36] p-6">
        <img src={BRAND.logoLocal} alt={BRAND.company} className="h-16 w-16 object-contain mb-4 animate-pulse" />
        <div className="text-lg font-bold text-[#253B67]">{BRAND.shortName}</div>
        <div className="text-xs text-[#566170] mt-1">{BRAND.tagline}</div>
        <div className="mt-5 text-xs text-[#697582]">Preparing local garment manufacturing workspace…</div>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <BrowserRouter>
        <AppShell>
          <Routes>
            <Route path="/" element={<Navigate to="/dashboard" replace />} />

            {/* Overview */}
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/production-floor" element={<ProductionCommandPage />} />
            <Route path="/order-board" element={<OrderStatusBoardPage />} />
            <Route path="/workspace" element={<WorkspacePage />} />

            {/* Buyers & Merchandising */}
            <Route path="/buyers" element={<BuyersPage />} />
            <Route path="/enquiries" element={<GenericTablePage title="Buyer Enquiries" description="Track apparel buyer enquiries, target fabrics, quantities and conversions." table="enquiries" />} />
            <Route path="/styles" element={<StylesPage />} />
            <Route path="/styles/:id" element={<StyleDetailPage />} />
            <Route path="/technical-packs" element={<GenericTablePage title="Technical Packs" description="Versioned garment specification packs with fabric, trim and measurement references." table="technicalPacks" />} />
            <Route path="/measurements" element={<GenericTablePage title="Measurement Charts" description="Configurable buyer-specific garment measurement charts and tolerances." table="technicalPacks" />} />
            <Route path="/samples" element={<GenericTablePage title="Sample Management" description="Proto, fit, size set, salesman and pre-production sample tracking." table="samples" />} />
            <Route path="/approvals" element={<GenericTablePage title="Buyer Approvals" description="Centralized tracker for tech packs, colour shades, trims and sample approvals." table="buyerApprovals" />} />
            <Route path="/style-costing" element={<GenericTablePage title="Style Costing" description="Detailed garment costing distinguishing margin percentage from markup percentage." table="styleCostings" />} />
            <Route path="/quotations" element={<GenericTablePage title="Buyer Quotations" description="Garment quotations preserving approved costing snapshots." table="quotations" />} />
            <Route path="/orders" element={<SalesOrdersPage />} />
            <Route path="/orders/:id" element={<OrderDetailPage />} />
            <Route path="/time-action" element={<GenericTablePage title="Time & Action Calendar" description="Backward-scheduled merchandising milestones from shipment deadlines." table="timeActionMilestones" />} />

            {/* Production Planning */}
            <Route path="/production/orders" element={<GenericTablePage title="Production Orders" description="Order-linked garment production orders with stage reconciliation." table="productionOrders" />} />
            <Route path="/production/readiness" element={<GenericTablePage title="Production Readiness Control" description="Track weighted readiness criteria before releasing orders to cutting." table="productionOrders" />} />
            <Route path="/production/bom" element={<GenericTablePage title="Bill of Materials (BOM)" description="Approved apparel BOM versions supporting colour/size-specific consumption." table="billsOfMaterials" />} />
            <Route path="/production/operation-bulletins" element={<GenericTablePage title="Operation Bulletins & SMV" description="Versioned garment sewing operation sequences and Standard Minute Values." table="operationBulletins" />} />
            <Route path="/production/mrp" element={<MrpPage />} />
            <Route path="/production/capacity" element={<GenericTablePage title="Capacity Planning" description="Sewing line operator minutes, efficiency assumptions and planned output." table="sewingLines" />} />
            <Route path="/production/schedule" element={<ScheduleGanttPage />} />
            <Route path="/production/line-allocation" element={<GenericTablePage title="Sewing Line Allocation" description="Active sewing line assignments, operators and daily targets." table="sewingLines" />} />

            {/* Fabric & Trims */}
            <Route path="/inventory/fabrics" element={<GenericTablePage title="Fabric Inventory" description="Measured length, net weight, reserved and available fabric stock." table="fabrics" />} />
            <Route path="/inventory/fabric-rolls" element={<GenericTablePage title="Fabric Rolls" description="Individual roll tracking with shade lots, relaxation status and quality holds." table="fabricRolls" />} />
            <Route path="/inventory/shade-lots" element={<GenericTablePage title="Shade Lots" description="Consistent shade lot approvals and roll grouping (visual references only)." table="shadeLots" />} />
            <Route path="/inventory/trims" element={<GenericTablePage title="Trims & Accessories Inventory" description="Thread, buttons, zippers, labels, hang tags, polybags and cartons." table="trims" />} />
            <Route path="/inventory/reservations" element={<GenericTablePage title="Material Reservations" description="Order-linked fabric and trim reservations." table="materialMovements" />} />
            <Route path="/inventory/issues" element={<GenericTablePage title="Material Issue" description="Production-linked cutting and sewing material issues." table="materialMovements" />} />
            <Route path="/inventory/returns" element={<GenericTablePage title="Material Return" description="Unused fabric and trim returns retaining original lot traceability." table="materialMovements" />} />
            <Route path="/inventory/transfers" element={<GenericTablePage title="Stock Transfers" description="Warehouse-to-warehouse material and garment movements." table="materialMovements" />} />
            <Route path="/inventory/stock-count" element={<GenericTablePage title="Physical Stock Count" description="Local stock count and movement ledger." table="materialMovements" />} />

            {/* Cutting Department */}
            <Route path="/cutting/fabric-inspection" element={<GenericTablePage title="Fabric Inspection (Pre-Cutting)" description="Roll-level incoming width, GSM and defect inspection records." table="qualityInspections" stageFilter="fabric" />} />
            <Route path="/cutting/relaxation" element={<GenericTablePage title="Fabric Relaxation Records" description="Track relaxation status prior to clearing rolls for cutting." table="fabricRolls" />} />
            <Route path="/cutting/markers" element={<GenericTablePage title="Marker Planning" description="Conceptual marker references, size ratios and illustrative efficiency." table="markers" />} />
            <Route path="/cutting/orders" element={<GenericTablePage title="Cutting Orders" description="Production-linked cutting orders with shade lots and roll allocations." table="cuttingOrders" />} />
            <Route path="/cutting/lays" element={<GenericTablePage title="Cutting Lay Records" description="Ply quantity, consumed fabric, cut sets and damaged panel reconciliation." table="cuttingLays" />} />
            <Route path="/cutting/panels" element={<BundlesPage />} />
            <Route path="/cutting/bundles" element={<BundlesPage />} />
            <Route path="/cutting/production" element={<GenericTablePage title="Cutting Production" description="Summary of cutting lays and actual output." table="cuttingLays" />} />

            {/* Sewing Department */}
            <Route path="/sewing/lines" element={<GenericTablePage title="Sewing Lines" description="Line master with operators, machines, supervisors and calculated efficiency." table="sewingLines" />} />
            <Route path="/sewing/line-loading" element={<GenericTablePage title="Line Loading" description="Production orders loaded across active sewing lines." table="sewingLines" />} />
            <Route path="/sewing/operations" element={<GenericTablePage title="Operation Allocation" description="Operation bulletins and sewing line balancing references." table="operationBulletins" />} />
            <Route path="/sewing/feeding" element={<BundlesPage />} />
            <Route path="/sewing/hourly" element={<GenericTablePage title="Hourly Production" description="Hourly good, rework and rejected garment output entries." table="hourlyProduction" />} />
            <Route path="/sewing/shift" element={<GenericTablePage title="Shift Production" description="Shift-level sewing production records." table="hourlyProduction" />} />
            <Route path="/sewing/efficiency" element={<GenericTablePage title="Line Efficiency Analytics" description="Earned standard minutes divided by available operator minutes." table="sewingLines" />} />
            <Route path="/sewing/wip" element={<BundlesPage />} />
            <Route path="/sewing/bundle-tracking" element={<BundlesPage />} />

            {/* Processing & Finishing */}
            <Route path="/processing/printing" element={<GenericTablePage title="Printing Job Work" description="Outsourced printing dispatch, returns and reconciliation." table="jobWorkOrders" stageFilter="printing" />} />
            <Route path="/processing/embroidery" element={<GenericTablePage title="Embroidery Job Work" description="Outsourced embroidery job work orders." table="jobWorkOrders" stageFilter="embroidery" />} />
            <Route path="/processing/washing" element={<GenericTablePage title="Washing Job Work" description="Garment washing vendor tracking (no chemical formulations)." table="jobWorkOrders" stageFilter="washing" />} />
            <Route path="/processing/outsourced" element={<GenericTablePage title="Outsourced Operations" description="All special-process job work orders and vendor balances." table="jobWorkOrders" />} />
            <Route path="/finishing/trimming" element={<GenericTablePage title="Thread Trimming" description="Finishing thread trimming output records." table="finishingRecords" stageFilter="trimming" />} />
            <Route path="/finishing/operations" element={<GenericTablePage title="Finishing Operations" description="Reconciled finishing stage outputs across orders." table="finishingRecords" />} />
            <Route path="/finishing/ironing" element={<GenericTablePage title="Ironing & Pressing Records" description="Recorded ironing/pressing outputs." table="finishingRecords" stageFilter="ironing" />} />
            <Route path="/finishing/folding" element={<GenericTablePage title="Folding Records" description="Garment folding outputs." table="finishingRecords" stageFilter="folding" />} />
            <Route path="/finishing/tagging" element={<GenericTablePage title="Tagging & Labelling Records" description="Hang tag and labelling outputs." table="finishingRecords" stageFilter="tagging" />} />

            {/* Quality Control */}
            <Route path="/quality/incoming-fabric" element={<GenericTablePage title="Incoming Fabric Inspection" description="Incoming fabric quality checks." table="qualityInspections" stageFilter="fabric" />} />
            <Route path="/quality/incoming-trim" element={<GenericTablePage title="Incoming Trim Inspection" description="Incoming trims and label checks." table="qualityInspections" stageFilter="trim" />} />
            <Route path="/quality/cutting" element={<GenericTablePage title="Cutting Inspection" description="Cut panel and lay inspection records." table="qualityInspections" stageFilter="cutting" />} />
            <Route path="/quality/inline" element={<GenericTablePage title="Inline Inspection" description="Inline sewing quality checks with Defective % and DHU." table="qualityInspections" stageFilter="inline" />} />
            <Route path="/quality/endline" element={<GenericTablePage title="End-Line Inspection" description="End-line garment inspections." table="qualityInspections" stageFilter="end-line" />} />
            <Route path="/quality/final" element={<GenericTablePage title="Final Inspection" description="Final buyer-defined demonstration inspection records." table="qualityInspections" stageFilter="final" />} />
            <Route path="/quality/inspections" element={<GenericTablePage title="Quality Inspections" description="All quality inspections across receiving, cutting, sewing and final stages." table="qualityInspections" />} />
            <Route path="/quality/measurements" element={<GenericTablePage title="Measurement Inspection" description="Tolerance pass/fail comparison against technical pack specifications." table="measurementInspections" />} />
            <Route path="/quality/holds" element={<GenericTablePage title="Quality Holds" description="Lots placed on hold pending disposition." table="qualityInspections" stageFilter="hold" />} />
            <Route path="/quality/rework" element={<GenericTablePage title="Rework & Rejection" description="Controlled rework recovery and rejection tracking." table="reworkRecords" />} />
            <Route path="/quality/complaints" element={<GenericTablePage title="Buyer Complaints" description="Buyer complaint investigation and corrective action records." table="buyerComplaints" />} />

            {/* Packing & Shipment */}
            <Route path="/packing/finished-goods" element={<GenericTablePage title="Finished Garments Inventory" description="SKU-level accepted finished goods inventory." table="finishedGoods" />} />
            <Route path="/packing/allocation" element={<GenericTablePage title="Order Allocation" description="Buyer-specific finished stock allocation." table="finishedGoods" />} />
            <Route path="/packing/assortment" element={<CartonsPage />} />
            <Route path="/packing/orders" element={<CartonsPage />} />
            <Route path="/packing/cartons" element={<CartonsPage />} />
            <Route path="/shipments" element={<GenericTablePage title="Shipment Planning" description="Export and domestic shipment planning (demonstration only)." table="shipments" />} />
            <Route path="/shipments/dispatch" element={<GenericTablePage title="Dispatch Records" description="Dispatched cartons and transport documentation references." table="shipments" />} />
            <Route path="/shipments/returns" element={<GenericTablePage title="Sales Returns" description="Buyer return inspection and disposition tracking." table="salesReturns" />} />

            {/* Procurement */}
            <Route path="/procurement/suppliers" element={<GenericTablePage title="Suppliers Directory" description="Fabric, trim, label, packaging and job work vendors." table="suppliers" />} />
            <Route path="/procurement/requisitions" element={<MrpPage />} />
            <Route path="/procurement/quotations" element={<GenericTablePage title="Supplier Quotations" description="Vendor rate comparison references." table="purchaseOrders" />} />
            <Route path="/procurement/orders" element={<GenericTablePage title="Purchase Orders" description="Material purchase orders with partial receipt tracking." table="purchaseOrders" />} />
            <Route path="/procurement/grn" element={<GenericTablePage title="Goods Receipt Notes (GRN)" description="Received, accepted and rejected lot quantities." table="goodsReceipts" />} />
            <Route path="/procurement/returns" element={<GenericTablePage title="Supplier Returns" description="Material return tracking." table="goodsReceipts" />} />

            {/* Workforce & Machinery */}
            <Route path="/workforce/employees" element={<GenericTablePage title="Employees Directory" description="Fictional garment factory workforce roster." table="employees" />} />
            <Route path="/workforce/skills" element={<GenericTablePage title="Operator Skills Matrix" description="Internal fictional skill categories and machine familiarity." table="employees" />} />
            <Route path="/workforce/shifts" element={<GenericTablePage title="Shift Scheduling" description="Workforce shift assignments." table="attendance" />} />
            <Route path="/workforce/attendance" element={<GenericTablePage title="Attendance Records" description="Daily attendance, check-in/out and working hours." table="attendance" />} />
            <Route path="/workforce/productivity" element={<GenericTablePage title="Operator Productivity" description="Attributed operator output and piece-rate activity." table="pieceRateRecords" />} />
            <Route path="/workforce/piece-rates" element={<GenericTablePage title="Piece-Rate Compensation" description="Operation-based piece-rate entries and approval status." table="pieceRateRecords" />} />
            <Route path="/workforce/payments" element={<GenericTablePage title="Staff Payments" description="Local demonstration compensation records." table="pieceRateRecords" />} />
            <Route path="/workforce/machines" element={<GenericTablePage title="Machine Assets" description="Sewing, cutting, pressing and finishing equipment register." table="machines" />} />
            <Route path="/workforce/downtime" element={<GenericTablePage title="Machine Downtime" description="Recorded equipment downtime hours." table="machines" />} />
            <Route path="/workforce/maintenance" element={<GenericTablePage title="Equipment Maintenance" description="Preventive and breakdown maintenance records." table="maintenanceRecords" />} />

            {/* Billing & Finance */}
            <Route path="/finance/invoices" element={<GenericTablePage title="Commercial Invoices" description="Demonstration commercial invoices (not statutory filings)." table="invoices" />} />
            <Route path="/finance/customer-payments" element={<GenericTablePage title="Customer Payments" description="Recorded buyer receipts and advances (demo)." table="customerPayments" />} />
            <Route path="/finance/supplier-bills" element={<GenericTablePage title="Supplier Bills" description="Accounts payable supplier bills." table="supplierBills" />} />
            <Route path="/finance/supplier-payments" element={<GenericTablePage title="Supplier Payments" description="Recorded supplier settlements." table="supplierBills" />} />
            <Route path="/finance/expenses" element={<GenericTablePage title="Manufacturing Expenses" description="Direct and indirect factory overhead expenses." table="expenses" />} />
            <Route path="/finance/costing" element={<FinanceOverviewPage mode="costing" />} />
            <Route path="/finance/profitability" element={<FinanceOverviewPage mode="profitability" />} />
            <Route path="/finance/overview" element={<FinanceOverviewPage mode="overview" />} />

            {/* Reports */}
            <Route path="/reports" element={<ReportsCenterPage />} />
            <Route path="/reports/:category" element={<ReportsCenterPage />} />

            {/* Administration */}
            <Route path="/notifications" element={<GenericTablePage title="Notifications & Alerts" description="Persistent in-app alerts derived from operational conditions." table="notifications" />} />
            <Route path="/documents" element={<GenericTablePage title="Document Management" description="Centralized local document metadata repository." table="documents" />} />
            <Route path="/activity" element={<GenericTablePage title="Activity History" description="Local demonstration audit trail of key ERP actions." table="activityLogs" />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/about" element={<AboutPage />} />

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AppShell>
        <Toaster position="top-right" richColors closeButton />
      </BrowserRouter>
    </ErrorBoundary>
  )
}

export default App
