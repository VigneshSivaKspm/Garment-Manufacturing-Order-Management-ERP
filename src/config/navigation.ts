export interface NavItem {
  label: string
  path: string
  badge?: string
  icon?: string
}

export interface NavGroup {
  id: string
  label: string
  icon: string
  items: NavItem[]
}

export const NAV_GROUPS: NavGroup[] = [
  {
    id: 'overview',
    label: 'Overview',
    icon: 'LayoutDashboard',
    items: [
      { label: 'Business Dashboard', path: '/dashboard' },
      { label: 'Production Command Centre', path: '/production-floor' },
      { label: 'Order Status Board', path: '/order-board' },
      { label: 'My Workspace', path: '/workspace' },
    ],
  },
  {
    id: 'buyers',
    label: 'Buyers & Merchandising',
    icon: 'Shirt',
    items: [
      { label: 'Buyers', path: '/buyers' },
      { label: 'Enquiries', path: '/enquiries' },
      { label: 'Style Catalogue', path: '/styles' },
      { label: 'Technical Packs', path: '/technical-packs' },
      { label: 'Measurement Charts', path: '/measurements' },
      { label: 'Sample Management', path: '/samples' },
      { label: 'Buyer Approvals', path: '/approvals' },
      { label: 'Style Costing', path: '/style-costing' },
      { label: 'Quotations', path: '/quotations' },
      { label: 'Buyer Purchase Orders', path: '/orders' },
      { label: 'Time & Action Calendar', path: '/time-action' },
    ],
  },
  {
    id: 'planning',
    label: 'Production Planning',
    icon: 'CalendarRange',
    items: [
      { label: 'Production Orders', path: '/production/orders' },
      { label: 'Production Readiness', path: '/production/readiness' },
      { label: 'Bill of Materials', path: '/production/bom' },
      { label: 'Operation Bulletins', path: '/production/operation-bulletins' },
      { label: 'Material Requirements', path: '/production/mrp' },
      { label: 'Capacity Planning', path: '/production/capacity' },
      { label: 'Production Schedule', path: '/production/schedule' },
      { label: 'Sewing Line Allocation', path: '/production/line-allocation' },
    ],
  },
  {
    id: 'fabric',
    label: 'Fabric & Trims',
    icon: 'Layers',
    items: [
      { label: 'Fabric Inventory', path: '/inventory/fabrics' },
      { label: 'Fabric Rolls', path: '/inventory/fabric-rolls' },
      { label: 'Shade Lots', path: '/inventory/shade-lots' },
      { label: 'Trims Inventory', path: '/inventory/trims' },
      { label: 'Material Reservations', path: '/inventory/reservations' },
      { label: 'Material Issue', path: '/inventory/issues' },
      { label: 'Material Return', path: '/inventory/returns' },
      { label: 'Stock Transfers', path: '/inventory/transfers' },
      { label: 'Physical Stock Count', path: '/inventory/stock-count' },
    ],
  },
  {
    id: 'cutting',
    label: 'Cutting Department',
    icon: 'Scissors',
    items: [
      { label: 'Fabric Inspection', path: '/cutting/fabric-inspection' },
      { label: 'Fabric Relaxation', path: '/cutting/relaxation' },
      { label: 'Marker Planning', path: '/cutting/markers' },
      { label: 'Cutting Orders', path: '/cutting/orders' },
      { label: 'Cutting Lay Records', path: '/cutting/lays' },
      { label: 'Cut Panel Inventory', path: '/cutting/panels' },
      { label: 'Bundle Management', path: '/cutting/bundles' },
      { label: 'Cutting Production', path: '/cutting/production' },
    ],
  },
  {
    id: 'sewing',
    label: 'Sewing Department',
    icon: 'Activity',
    items: [
      { label: 'Sewing Lines', path: '/sewing/lines' },
      { label: 'Line Loading', path: '/sewing/line-loading' },
      { label: 'Operation Allocation', path: '/sewing/operations' },
      { label: 'Line Feeding', path: '/sewing/feeding' },
      { label: 'Hourly Production', path: '/sewing/hourly' },
      { label: 'Shift Production', path: '/sewing/shift' },
      { label: 'Line Efficiency', path: '/sewing/efficiency' },
      { label: 'Sewing WIP', path: '/sewing/wip' },
      { label: 'Bundle Tracking', path: '/sewing/bundle-tracking' },
    ],
  },
  {
    id: 'finishing',
    label: 'Processing & Finishing',
    icon: 'Sparkles',
    items: [
      { label: 'Printing Job Work', path: '/processing/printing' },
      { label: 'Embroidery Job Work', path: '/processing/embroidery' },
      { label: 'Washing Job Work', path: '/processing/washing' },
      { label: 'Outsourced Operations', path: '/processing/outsourced' },
      { label: 'Thread Trimming', path: '/finishing/trimming' },
      { label: 'Finishing', path: '/finishing/operations' },
      { label: 'Ironing', path: '/finishing/ironing' },
      { label: 'Folding', path: '/finishing/folding' },
      { label: 'Tagging', path: '/finishing/tagging' },
    ],
  },
  {
    id: 'quality',
    label: 'Quality Control',
    icon: 'ShieldCheck',
    items: [
      { label: 'Incoming Fabric Inspection', path: '/quality/incoming-fabric' },
      { label: 'Incoming Trim Inspection', path: '/quality/incoming-trim' },
      { label: 'Cutting Inspection', path: '/quality/cutting' },
      { label: 'Inline Inspection', path: '/quality/inline' },
      { label: 'End-Line Inspection', path: '/quality/endline' },
      { label: 'Final Inspection', path: '/quality/final' },
      { label: 'Measurement Inspection', path: '/quality/measurements' },
      { label: 'Quality Holds', path: '/quality/holds' },
      { label: 'Rework & Rejection', path: '/quality/rework' },
      { label: 'Buyer Complaints', path: '/quality/complaints' },
    ],
  },
  {
    id: 'packing',
    label: 'Packing & Shipment',
    icon: 'PackageCheck',
    items: [
      { label: 'Finished Garments', path: '/packing/finished-goods' },
      { label: 'Order Allocation', path: '/packing/allocation' },
      { label: 'Size & Colour Assortment', path: '/packing/assortment' },
      { label: 'Packing Orders', path: '/packing/orders' },
      { label: 'Carton Management', path: '/packing/cartons' },
      { label: 'Shipment Planning', path: '/shipments' },
      { label: 'Dispatch', path: '/shipments/dispatch' },
      { label: 'Sales Returns', path: '/shipments/returns' },
    ],
  },
  {
    id: 'procurement',
    label: 'Procurement',
    icon: 'ShoppingCart',
    items: [
      { label: 'Suppliers', path: '/procurement/suppliers' },
      { label: 'Purchase Requisitions', path: '/procurement/requisitions' },
      { label: 'Supplier Quotations', path: '/procurement/quotations' },
      { label: 'Purchase Orders', path: '/procurement/orders' },
      { label: 'Goods Receipt Notes', path: '/procurement/grn' },
      { label: 'Supplier Returns', path: '/procurement/returns' },
    ],
  },
  {
    id: 'workforce',
    label: 'Workforce & Machinery',
    icon: 'Users',
    items: [
      { label: 'Employees', path: '/workforce/employees' },
      { label: 'Operator Skills', path: '/workforce/skills' },
      { label: 'Shift Scheduling', path: '/workforce/shifts' },
      { label: 'Attendance', path: '/workforce/attendance' },
      { label: 'Operator Productivity', path: '/workforce/productivity' },
      { label: 'Piece-Rate Compensation', path: '/workforce/piece-rates' },
      { label: 'Staff Payments', path: '/workforce/payments' },
      { label: 'Machines', path: '/workforce/machines' },
      { label: 'Machine Downtime', path: '/workforce/downtime' },
      { label: 'Maintenance', path: '/workforce/maintenance' },
    ],
  },
  {
    id: 'finance',
    label: 'Billing & Finance',
    icon: 'IndianRupee',
    items: [
      { label: 'Commercial Invoices', path: '/finance/invoices' },
      { label: 'Customer Payments', path: '/finance/customer-payments' },
      { label: 'Supplier Bills', path: '/finance/supplier-bills' },
      { label: 'Supplier Payments', path: '/finance/supplier-payments' },
      { label: 'Manufacturing Expenses', path: '/finance/expenses' },
      { label: 'Actual Style Costing', path: '/finance/costing' },
      { label: 'Order Profitability', path: '/finance/profitability' },
      { label: 'Financial Overview', path: '/finance/overview' },
    ],
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: 'BarChart3',
    items: [
      { label: 'All Reports Centre', path: '/reports' },
      { label: 'Merchandising Reports', path: '/reports/merchandising' },
      { label: 'Production Reports', path: '/reports/production' },
      { label: 'Inventory Reports', path: '/reports/inventory' },
      { label: 'Quality Reports', path: '/reports/quality' },
      { label: 'Packing Reports', path: '/reports/packing' },
      { label: 'Workforce Reports', path: '/reports/workforce' },
      { label: 'Financial Reports', path: '/reports/financial' },
    ],
  },
  {
    id: 'admin',
    label: 'Administration',
    icon: 'Settings',
    items: [
      { label: 'Notifications', path: '/notifications' },
      { label: 'Documents', path: '/documents' },
      { label: 'Activity History', path: '/activity' },
      { label: 'Settings', path: '/settings' },
      { label: 'Help & About', path: '/about' },
    ],
  },
]

export const QUICK_CREATE_ITEMS = [
  { label: 'New Buyer Enquiry', path: '/enquiries?new=1', group: 'Merchandising' },
  { label: 'Create Style', path: '/styles?new=1', group: 'Merchandising' },
  { label: 'Create Sample Request', path: '/samples?new=1', group: 'Merchandising' },
  { label: 'Create Buyer Order', path: '/orders?new=1', group: 'Merchandising' },
  { label: 'Create Production Order', path: '/production/orders?new=1', group: 'Production' },
  { label: 'Create Purchase Order', path: '/procurement/orders?new=1', group: 'Procurement' },
  { label: 'Create Cutting Order', path: '/cutting/orders?new=1', group: 'Cutting' },
  { label: 'Record Sewing Output', path: '/sewing/hourly?new=1', group: 'Sewing' },
  { label: 'Record Quality Inspection', path: '/quality/inline?new=1', group: 'Quality' },
  { label: 'Create Carton', path: '/packing/cartons?new=1', group: 'Packing' },
  { label: 'Create Shipment', path: '/shipments?new=1', group: 'Packing' },
  { label: 'Generate Invoice', path: '/finance/invoices?new=1', group: 'Finance' },
]

export function findNavMeta(pathname: string): { group?: NavGroup; item?: NavItem } {
  for (const group of NAV_GROUPS) {
    const exact = group.items.find((i) => i.path === pathname)
    if (exact) return { group, item: exact }
  }
  for (const group of NAV_GROUPS) {
    const prefix = group.items.find((i) => i.path !== '/' && pathname.startsWith(i.path + '/'))
    if (prefix) return { group, item: prefix }
  }
  return {}
}
