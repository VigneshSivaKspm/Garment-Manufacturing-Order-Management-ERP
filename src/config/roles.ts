export const ROLE_IDS = [
  'super_admin',
  'factory_owner',
  'merchandising_manager',
  'production_planner',
  'cutting_supervisor',
  'sewing_supervisor',
  'ie_executive',
  'quality_inspector',
  'storekeeper',
  'packing_supervisor',
  'dispatch_coordinator',
  'accountant',
] as const

export type RoleId = (typeof ROLE_IDS)[number]

export interface RoleDefinition {
  id: RoleId
  name: string
  shortName: string
  description: string
  allowedSections: string[]
  canEdit: string[]
  canApprove: string[]
}

export const ROLES: Record<RoleId, RoleDefinition> = {
  super_admin: {
    id: 'super_admin',
    name: 'Super Administrator',
    shortName: 'Super Admin',
    description: 'Complete access across all factories, roles, settings, and backup/restore.',
    allowedSections: ['*'],
    canEdit: ['*'],
    canApprove: ['*'],
  },
  factory_owner: {
    id: 'factory_owner',
    name: 'Factory Owner',
    shortName: 'Owner',
    description: 'Factory performance, revenue, costs, profitability, orders, and financial reports.',
    allowedSections: ['overview', 'buyers', 'planning', 'fabric', 'cutting', 'sewing', 'finishing', 'quality', 'packing', 'procurement', 'workforce', 'finance', 'reports', 'admin'],
    canEdit: ['finance', 'buyers', 'planning'],
    canApprove: ['*'],
  },
  merchandising_manager: {
    id: 'merchandising_manager',
    name: 'Merchandising Manager',
    shortName: 'Merchandiser',
    description: 'Buyers, styles, samples, tech packs, costing, buyer orders, and T&A calendars.',
    allowedSections: ['overview', 'buyers', 'planning', 'fabric', 'quality', 'packing', 'reports', 'admin'],
    canEdit: ['buyers', 'planning'],
    canApprove: ['buyers', 'samples', 'costing'],
  },
  production_planner: {
    id: 'production_planner',
    name: 'Production Planner',
    shortName: 'Planner',
    description: 'Production orders, MRP, capacity, line scheduling, and shipment commitments.',
    allowedSections: ['overview', 'buyers', 'planning', 'fabric', 'cutting', 'sewing', 'finishing', 'packing', 'reports', 'admin'],
    canEdit: ['planning', 'cutting', 'sewing'],
    canApprove: ['planning'],
  },
  cutting_supervisor: {
    id: 'cutting_supervisor',
    name: 'Cutting Supervisor',
    shortName: 'Cutting Supv.',
    description: 'Cutting orders, fabric allocation, markers, lays, bundles, and cutting output.',
    allowedSections: ['overview', 'fabric', 'cutting', 'sewing', 'quality', 'reports', 'admin'],
    canEdit: ['cutting', 'fabric'],
    canApprove: ['cutting'],
  },
  sewing_supervisor: {
    id: 'sewing_supervisor',
    name: 'Sewing Supervisor',
    shortName: 'Sewing Supv.',
    description: 'Line loading, operator assignments, hourly production, WIP, and line efficiency.',
    allowedSections: ['overview', 'cutting', 'sewing', 'finishing', 'quality', 'workforce', 'reports', 'admin'],
    canEdit: ['sewing', 'finishing'],
    canApprove: ['sewing'],
  },
  ie_executive: {
    id: 'ie_executive',
    name: 'Industrial Engineering Executive',
    shortName: 'IE Exec.',
    description: 'Operation bulletins, SMVs, line balancing, capacity estimates, and analysis.',
    allowedSections: ['overview', 'planning', 'sewing', 'workforce', 'reports', 'admin'],
    canEdit: ['planning', 'sewing'],
    canApprove: ['planning'],
  },
  quality_inspector: {
    id: 'quality_inspector',
    name: 'Quality Inspector',
    shortName: 'QA Inspector',
    description: 'Inspection, defect recording, quality hold, rework, and final approval.',
    allowedSections: ['overview', 'fabric', 'cutting', 'sewing', 'finishing', 'quality', 'packing', 'reports', 'admin'],
    canEdit: ['quality'],
    canApprove: ['quality'],
  },
  storekeeper: {
    id: 'storekeeper',
    name: 'Storekeeper',
    shortName: 'Storekeeper',
    description: 'Fabric, trims, material issue, material returns, and stock movements.',
    allowedSections: ['overview', 'fabric', 'procurement', 'cutting', 'packing', 'reports', 'admin'],
    canEdit: ['fabric', 'procurement'],
    canApprove: ['fabric'],
  },
  packing_supervisor: {
    id: 'packing_supervisor',
    name: 'Packing Supervisor',
    shortName: 'Packing Supv.',
    description: 'Finished garments, assortment, cartons, and packing verification.',
    allowedSections: ['overview', 'finishing', 'quality', 'packing', 'reports', 'admin'],
    canEdit: ['packing', 'finishing'],
    canApprove: ['packing'],
  },
  dispatch_coordinator: {
    id: 'dispatch_coordinator',
    name: 'Dispatch Coordinator',
    shortName: 'Dispatch',
    description: 'Shipment planning, packing documentation, dispatch, and delivery records.',
    allowedSections: ['overview', 'packing', 'finance', 'reports', 'admin'],
    canEdit: ['packing'],
    canApprove: ['packing'],
  },
  accountant: {
    id: 'accountant',
    name: 'Accountant',
    shortName: 'Accountant',
    description: 'Invoices, payments, expenses, costing, and financial reports.',
    allowedSections: ['overview', 'buyers', 'procurement', 'workforce', 'finance', 'reports', 'admin'],
    canEdit: ['finance', 'procurement'],
    canApprove: ['finance'],
  },
}

export function canAccessSection(roleId: RoleId, sectionId: string): boolean {
  const role = ROLES[roleId]
  if (!role) return true
  if (role.allowedSections.includes('*')) return true
  return role.allowedSections.includes(sectionId)
}

export function canEditSection(roleId: RoleId, sectionId: string): boolean {
  const role = ROLES[roleId]
  if (!role) return false
  if (role.canEdit.includes('*')) return true
  return role.canEdit.includes(sectionId)
}

export function canApproveSection(roleId: RoleId, sectionId: string): boolean {
  const role = ROLES[roleId]
  if (!role) return false
  if (role.canApprove.includes('*')) return true
  return role.canApprove.includes(sectionId)
}
