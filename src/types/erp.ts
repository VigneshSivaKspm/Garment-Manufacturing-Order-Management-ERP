export interface BaseEntity {
  id: string
  refNumber: string
  factoryId: string
  status: string
  createdAt: string
  updatedAt: string
  createdBy: string
  updatedBy: string
  archivedAt?: string
}

export interface Factory {
  id: string
  code: string
  name: string
  location: string
  type: 'Cutting' | 'Sewing' | 'Integrated' | 'Finishing & Packing' | 'Export Warehouse'
  capacityPerDay: number
  managerName: string
  activeLines: number
  status: 'Active' | 'Inactive'
}

export interface Department {
  id: string
  code: string
  name: string
  factoryId: string
  headName: string
}

export interface Buyer extends BaseEntity {
  name: string
  category:
    | 'Domestic Apparel Brand'
    | 'International Buyer'
    | 'Retail Chain'
    | 'Garment Wholesaler'
    | 'Private Label Brand'
    | 'Buying House'
    | 'Institutional Buyer'
    | 'Online Retail Business'
  country: string
  city: string
  contactPerson: string
  phone: string
  email: string
  billingAddress: string
  shippingAddress: string
  currency: 'INR' | 'USD' | 'EUR' | 'GBP'
  paymentTerms: string
  preferredCategories: string[]
  merchandiser: string
  packingRequirements: string
  qualityNotes: string
}

export interface Enquiry extends BaseEntity {
  buyerId: string
  category: string
  styleDescription: string
  targetFabric: string
  colourRequirements: string
  sizeRange: string[]
  estimatedQty: number
  targetPricePaise: number
  currency: string
  requiredDeliveryDate: string
  sampleRequired: boolean
  merchandiser: string
  notes: string
  convertedStyleId?: string
  convertedOrderId?: string
}

export interface ColourwayItem {
  id: string
  name: string
  buyerRef: string
  hex: string
  fabricColourRef: string
  trimColourRef: string
  shadeRequirement: string
  status: 'Active' | 'Pending Shade' | 'Archived'
}

export interface GarmentStyle extends BaseEntity {
  styleName: string
  buyerId: string
  season: string
  category: string
  fit: string
  mainFabric: string
  secondaryFabric?: string
  composition: string
  gsm: number
  colourways: ColourwayItem[]
  sizeRange: string[]
  imageColorHex: string
  constructionNotes: string
  packingRequirement: string
  merchandiser: string
  sampleStatus: string
  approvedCostPaise: number
  targetPricePaise: number
  smv: number
}

export interface MeasurementRow {
  point: string
  methodRef: string
  unit: 'cm' | 'inch'
  tolPlus: number
  tolMinus: number
  sizes: Record<string, number>
}

export interface TechnicalPack extends BaseEntity {
  styleId: string
  revision: string
  effectiveDate: string
  preparedBy: string
  reviewedBy: string
  changeSummary: string
  fabricSpecs: string
  trimSpecs: string
  printEmbroideryNotes: string
  labelNotes: string
  packingNotes: string
  qualityNotes: string
  measurements: MeasurementRow[]
}

export interface SkuRecord {
  id: string
  skuCode: string
  barcode: string
  styleId: string
  colour: string
  colourHex: string
  size: string
  packingUnit: 'Piece' | 'Polybag' | 'Inner Pack'
  status: 'Active' | 'Inactive'
}

export interface SampleRecord extends BaseEntity {
  styleId: string
  techPackId: string
  buyerId: string
  sampleType:
    | 'Proto Sample'
    | 'Fit Sample'
    | 'Size Set Sample'
    | 'Salesman Sample'
    | 'Photo Sample'
    | 'Pre-Production Sample'
    | 'Top-of-Production Sample'
  size: string
  colour: string
  quantity: number
  fabricReq: string
  trimReq: string
  assignedTeam: string
  requestedDate: string
  targetDate: string
  materialReadiness: 'Ready' | 'Pending Fabric' | 'Pending Trims'
  buyerFeedback: string
  revisionNotes: string
}

export interface BuyerApproval extends BaseEntity {
  buyerId: string
  styleId: string
  orderId?: string
  category:
    | 'Technical Pack'
    | 'Fabric Sample'
    | 'Colour Shade'
    | 'Print Artwork'
    | 'Embroidery Artwork'
    | 'Trim'
    | 'Fit Sample'
    | 'Size Set Sample'
    | 'Pre-Production Sample'
    | 'Packaging'
    | 'Shipment Sample'
  submittedVersion: string
  submissionDate: string
  targetApprovalDate: string
  decisionDate?: string
  feedback: string
  merchandiser: string
}

export interface CostingLine {
  id: string
  category: string
  item: string
  consumption: number
  unit: string
  ratePaise: number
  wastePct: number
  costPerGarmentPaise: number
  costBasis: 'Per Garment' | 'Fixed Lot'
  notes?: string
}

export interface StyleCosting extends BaseEntity {
  buyerId: string
  styleId: string
  techPackRevision: string
  bomRevision: string
  plannedQty: number
  currency: 'INR' | 'USD' | 'EUR' | 'GBP'
  exchangeRate: number
  revision: string
  tradeBasis: 'Domestic Supply' | 'CMT' | 'FOB (Illustrative)' | 'Buyer-Specified'
  lines: CostingLine[]
  estimatedUnitCostPaise: number
  sellingPricePaise: number
  marginPct: number
  markupPct: number
}

export interface Quotation extends BaseEntity {
  buyerId: string
  styleId: string
  costingId: string
  quantity: number
  unitPricePaise: number
  currency: 'INR' | 'USD' | 'EUR' | 'GBP'
  exchangeRate: number
  discountPct: number
  taxPct: number
  sampleChargePaise: number
  deliverySchedule: string
  commercialTerms: string
  paymentTerms: string
  validUntil: string
  notes: string
}

export type ColourSizeMatrix = Record<string, Record<string, number>>

export interface SalesOrder extends BaseEntity {
  buyerPoRef: string
  buyerId: string
  styleId: string
  techPackId: string
  approvedSampleId?: string
  orderDate: string
  shipmentDeadline: string
  colourways: string[]
  sizeRange: string[]
  matrix: ColourSizeMatrix
  totalOrderedQty: number
  plannedQty: number
  cutQty: number
  sewnQty: number
  finishedQty: number
  packedQty: number
  dispatchedQty: number
  unitPricePaise: number
  currency: 'INR' | 'USD' | 'EUR' | 'GBP'
  orderValuePaise: number
  tolerancePct: number
  packingInstructions: string
  qualityRequirements: string
  merchandiser: string
  notes: string
  revision: number
}

export interface TimeActionMilestone extends BaseEntity {
  orderId: string
  milestone: string
  department: string
  assignedTo: string
  plannedDate: string
  actualDate?: string
  dependency?: string
  priority: 'Low' | 'Medium' | 'High' | 'Critical'
  notes: string
}

export interface BomLine {
  id: string
  materialName: string
  category: string
  applicableColour: string // 'ALL' or colour name
  applicableSize: string // 'ALL' or size
  consumptionPerGarment: number
  unit: 'm' | 'kg' | 'pcs' | 'cones' | 'sets'
  basis: 'Net' | 'Gross'
  wastePct: number
  leadTimeDays: number
  ratePaise: number
  altItem?: string
}

export interface BillOfMaterials extends BaseEntity {
  styleId: string
  techPackRevision: string
  revision: string
  effectiveDate: string
  lines: BomLine[]
}

export interface OperationItem {
  sequence: number
  name: string
  machineCategory: string
  skill: 'Basic' | 'Intermediate' | 'Advanced' | 'Specialist'
  smv: number
  department: string
  qualityCheckpoint?: string
}

export interface OperationBulletin extends BaseEntity {
  styleId: string
  techPackRevision: string
  revision: string
  totalSmv: number
  operations: OperationItem[]
}

export interface ProductionOrder extends BaseEntity {
  orderId: string
  buyerId: string
  styleId: string
  bomId: string
  techPackRevision: string
  matrix: ColourSizeMatrix
  plannedCutQty: number
  targetGoodQty: number
  actualCutQty: number
  sewnGoodQty: number
  reworkQty: number
  rejectedQty: number
  finishedQty: number
  plannedStart: string
  shipmentDeadline: string
  priority: 'Normal' | 'High' | 'Urgent'
  productionManager: string
  readinessScore: number
  exceptionReason?: string
}

export interface FabricItem extends BaseEntity {
  name: string
  fabricType: string
  composition: string
  gsm: number
  widthCm: number
  colour: string
  colourHex: string
  supplierId: string
  totalLengthM: number
  totalWeightKg: number
  reservedLengthM: number
  availableLengthM: number
  ratePerMtrPaise: number
  warehouse: string
  qualityStatus: 'Accepted' | 'Inspection Pending' | 'Quality Hold'
}

export interface FabricRoll extends BaseEntity {
  fabricId: string
  supplierId: string
  colour: string
  colourHex: string
  shadeLot: string
  gsm: number
  widthCm: number
  measuredLengthM: number
  measuredWeightKg: number
  warehouse: string
  qualityStatus: 'Accepted' | 'Inspection Pending' | 'Quality Hold' | 'Rejected'
  relaxationStatus: 'Not Required' | 'Pending' | 'In Relaxation' | 'Cleared'
  reservedOrderId?: string
  consumedLengthM: number
}

export interface ShadeLot extends BaseEntity {
  buyerId: string
  styleId: string
  colour: string
  colourHex: string
  swatchRef: string
  rollCount: number
  decision: 'Approved' | 'Conditionally Approved' | 'Pending' | 'Rejected'
  notes: string
}

export interface TrimItem extends BaseEntity {
  name: string
  category: string
  colour: string
  size: string
  buyerArtworkRef?: string
  supplierId: string
  batch: string
  purchaseUnit: string
  stockUnit: string
  conversionFactor: number
  availableStock: number
  reservedStock: number
  minimumStock: number
  ratePaise: number
  warehouse: string
}

export interface MaterialMovement extends BaseEntity {
  movementType:
    | 'Opening Stock'
    | 'Purchase Receipt'
    | 'Reservation'
    | 'Cutting Issue'
    | 'Actual Consumption'
    | 'Material Return'
    | 'Warehouse Transfer'
    | 'Adjustment'
  materialType: 'Fabric' | 'Trim'
  materialId: string
  materialName: string
  orderId?: string
  lotRef?: string
  quantity: number
  unit: string
  warehouse: string
  performedBy: string
  notes: string
}

export interface MarkerRecord extends BaseEntity {
  styleId: string
  sizeRatio: string
  fabricWidthCm: number
  markerLengthM: number
  piecesPerMarker: number
  estConsumptionPerGarmentM: number
  markerAreaSqm: number
  patternAreaSqm: number
  efficiencyPct: number
  notes: string
}

export interface CuttingOrder extends BaseEntity {
  productionOrderId: string
  orderId: string
  styleId: string
  colour: string
  sizeRange: string[]
  targetQty: number
  shadeLot: string
  markerId: string
  allocatedRollIds: string[]
  plannedLays: number
  actualCutQty: number
  cuttingTable: string
  supervisor: string
  scheduledDate: string
}

export interface CuttingLay extends BaseEntity {
  cuttingOrderId: string
  colour: string
  shadeLot: string
  rollRefs: string[]
  markerRef: string
  plyQty: number
  sizeRatio: string
  fabricConsumedM: number
  cutBySize: Record<string, number>
  totalCutSets: number
  damagedPanels: number
  unusedReturnM: number
  wasteM: number
  supervisor: string
  layDate: string
}

export interface GarmentBundle extends BaseEntity {
  productionOrderId: string
  orderId: string
  styleId: string
  cuttingLayId: string
  colour: string
  colourHex: string
  size: string
  shadeLot: string
  designation: 'Complete Cut Set' | 'Front Panel' | 'Back Panel' | 'Sleeve Panel'
  quantity: number
  currentOperation: string
  location: string
  assignedLineId?: string
  parentBundleId?: string
}

export interface SewingLine extends BaseEntity {
  name: string
  department: string
  machineCount: number
  availableOperators: number
  supervisor: string
  eligibleCategories: string[]
  capacityMinutesPerDay: number
  assignedOrderId?: string
  assignedStyleId?: string
  targetOutputPerDay: number
  actualOutputToday: number
  efficiencyPct: number
  bottleneckOp?: string
  downtimeMinutes: number
}

export interface HourlyProduction extends BaseEntity {
  lineId: string
  productionOrderId: string
  orderId: string
  styleId: string
  colour: string
  size: string
  bundleRef?: string
  productionDate: string
  shift: string
  hourSlot: string
  activeOperators: number
  targetQty: number
  grossQty: number
  goodQty: number
  reworkQty: number
  rejectedQty: number
  downtimeMinutes: number
  supervisor: string
  smv: number
}

export interface JobWorkOrder extends BaseEntity {
  type: 'Printing' | 'Embroidery' | 'Garment Washing' | 'Decorative Application'
  productionOrderId: string
  orderId: string
  styleId: string
  colour: string
  vendorId: string
  artworkRef?: string
  issuedQty: number
  returnedAcceptedQty: number
  returnedRejectedQty: number
  returnedPendingQty: number
  ratePerPiecePaise: number
  dispatchDate: string
  expectedReturnDate: string
  notes: string
}

export interface FinishingRecord extends BaseEntity {
  productionOrderId: string
  orderId: string
  styleId: string
  colour: string
  size: string
  stage: 'Thread Trimming' | 'Visual Review' | 'Finishing' | 'Ironing' | 'Folding' | 'Tagging'
  team: string
  inputQty: number
  goodQty: number
  reworkQty: number
  rejectedQty: number
  completionDate: string
  notes: string
}

export interface QualityInspection extends BaseEntity {
  stage:
    | 'Incoming Fabric'
    | 'Incoming Trim'
    | 'Cutting'
    | 'Inline'
    | 'End-Line'
    | 'Final'
  orderId?: string
  productionOrderId?: string
  styleId?: string
  lineId?: string
  colour?: string
  size?: string
  lotQty: number
  inspectedUnits: number
  defectiveUnits: number
  totalDefects: number
  defectCategories: { name: string; count: number }[]
  decision: 'Passed' | 'Conditional Acceptance' | 'Quality Hold' | 'Rework Required' | 'Rejected'
  inspector: string
  inspectionDate: string
  correctiveAction: string
}

export interface MeasurementInspection extends BaseEntity {
  orderId: string
  styleId: string
  size: string
  techPackRevision: string
  point: string
  targetValue: number
  actualValue: number
  tolerance: number
  unit: 'cm' | 'inch'
  passed: boolean
  inspector: string
  inspectionDate: string
}

export interface ReworkRecord extends BaseEntity {
  productionOrderId: string
  orderId: string
  styleId: string
  colour: string
  size: string
  bundleRef?: string
  affectedQty: number
  recoveredQty: number
  rejectedQty: number
  reason: string
  disposition: 'Rework' | 'Conditional Acceptance' | 'Downgrade' | 'Reject' | 'Quality Hold' | 'Return to Supplier'
  department: string
  targetDate: string
  costImpactPaise: number
}

export interface BuyerComplaint extends BaseEntity {
  buyerId: string
  orderId: string
  styleId: string
  issue: string
  affectedQty: number
  manager: string
  investigationNotes: string
  correctiveAction: string
  reportedDate: string
}

export interface FinishedGoodsRecord extends BaseEntity {
  skuCode: string
  styleId: string
  buyerId: string
  orderId: string
  colour: string
  colourHex: string
  size: string
  acceptedQty: number
  availableQty: number
  reservedQty: number
  packedQty: number
  shippedQty: number
  storageLocation: string
  qualityStatus: 'Accepted' | 'Quality Hold'
}

export interface CartonItem {
  skuCode: string
  colour: string
  size: string
  qty: number
}

export interface CartonRecord extends BaseEntity {
  buyerId: string
  orderId: string
  styleId: string
  packingType: 'Solid Colour & Size' | 'Mixed Size Assortment' | 'Mixed Colour Assortment' | 'Ratio Packing'
  items: CartonItem[]
  totalPieces: number
  netWeightKg: number
  grossWeightKg: number
  dimensionsCm: string
  packingDate: string
  packedBy: string
  shipmentId?: string
}

export interface ShipmentRecord extends BaseEntity {
  buyerId: string
  orderIds: string[]
  destination: string
  plannedDate: string
  cartonIds: string[]
  totalPieces: number
  netWeightKg: number
  grossWeightKg: number
  transportMode: 'Road' | 'Sea Freight' | 'Air Freight' | 'Courier'
  transporter: string
  freightEstimatePaise: number
  coordinator: string
  docRefs: string
  notes: string
}

export interface SalesReturn extends BaseEntity {
  buyerId: string
  shipmentId: string
  orderId: string
  styleId: string
  colour: string
  size: string
  returnedQty: number
  reason: string
  disposition: 'Restock' | 'Rework' | 'Downgrade' | 'Scrap' | 'Pending Inspection'
  adjustmentPaise: number
  returnDate: string
}

export interface Supplier extends BaseEntity {
  name: string
  categories: string[]
  contactPerson: string
  phone: string
  email: string
  address: string
  city: string
  leadTimeDays: number
  paymentTerms: string
  rating: number
}

export interface PurchaseOrder extends BaseEntity {
  supplierId: string
  orderId?: string
  materialName: string
  materialType: 'Fabric' | 'Trim' | 'Packaging' | 'Service'
  colourOrSpec: string
  quantity: number
  receivedQty: number
  unit: string
  ratePaise: number
  discountPct: number
  taxPct: number
  totalPaise: number
  deliveryDate: string
  warehouse: string
}

export interface GoodsReceipt extends BaseEntity {
  purchaseOrderId: string
  supplierId: string
  materialName: string
  lotRef: string
  orderedQty: number
  receivedQty: number
  acceptedQty: number
  rejectedQty: number
  unit: string
  warehouse: string
  receivedBy: string
  receiptDate: string
}

export interface Employee extends BaseEntity {
  name: string
  department: string
  designation: string
  employmentType: 'Permanent' | 'Contract' | 'Piece-Rate'
  phone: string
  joiningDate: string
  supervisor: string
  skills: string[]
  eligibleMachines: string[]
  monthlySalaryPaise: number
  pieceRateEligible: boolean
}

export interface AttendanceRecord extends BaseEntity {
  employeeId: string
  date: string
  shift: string
  checkIn: string
  checkOut: string
  breakMinutes: number
  workingHours: number
  remarks: string
}

export interface PieceRateRecord extends BaseEntity {
  employeeId: string
  productionOrderId: string
  operation: string
  quantity: number
  unitRatePaise: number
  amountPaise: number
  date: string
}

export interface MachineAsset extends BaseEntity {
  category:
    | 'Single Needle Lockstitch'
    | 'Overlock'
    | 'Flatlock'
    | 'Coverstitch'
    | 'Buttonhole'
    | 'Button Attachment'
    | 'Cutting Equipment'
    | 'Pressing Equipment'
    | 'Finishing Equipment'
    | 'Inspection Equipment'
  lineId?: string
  manufacturer: string
  assetRef: string
  lastMaintenance: string
  nextMaintenance: string
  downtimeHoursMonth: number
}

export interface MaintenanceRecord extends BaseEntity {
  machineId: string
  type: 'Preventive' | 'Breakdown' | 'Calibration'
  issue: string
  technician: string
  scheduledDate: string
  costPaise: number
  notes: string
}

export interface Invoice extends BaseEntity {
  buyerId: string
  orderId: string
  shipmentId?: string
  styleId: string
  quantity: number
  unitPricePaise: number
  currency: 'INR' | 'USD' | 'EUR' | 'GBP'
  exchangeRate: number
  subtotalPaise: number
  discountPaise: number
  freightPaise: number
  packingPaise: number
  taxPct: number
  taxPaise: number
  totalPaise: number
  paidPaise: number
  invoiceDate: string
  dueDate: string
}

export interface CustomerPayment extends BaseEntity {
  buyerId: string
  invoiceId: string
  orderId: string
  amountPaise: number
  currency: string
  method: 'Bank Transfer (Demo)' | 'Cheque (Demo)' | 'LC Reference (Demo)' | 'UPI (Demo)'
  paymentRef: string
  paymentDate: string
  notes: string
}

export interface SupplierBill extends BaseEntity {
  supplierId: string
  purchaseOrderId?: string
  materialName: string
  quantity: number
  totalPaise: number
  paidPaise: number
  billDate: string
  dueDate: string
}

export interface ExpenseRecord extends BaseEntity {
  department: string
  orderId?: string
  category:
    | 'Factory Rent'
    | 'Electricity'
    | 'Cutting Labour'
    | 'Sewing Labour'
    | 'Finishing Labour'
    | 'Machine Maintenance'
    | 'Job Work'
    | 'Quality Control'
    | 'Packing'
    | 'Freight'
    | 'Administrative Expenses'
    | 'General Overheads'
  description: string
  amountPaise: number
  expenseDate: string
  payee: string
  paymentStatus: 'Paid' | 'Pending'
}

export interface NotificationItem {
  id: string
  category: string
  title: string
  message: string
  priority: 'Low' | 'Medium' | 'High' | 'Critical'
  read: boolean
  linkPath: string
  createdAt: string
}

export interface ActivityLog {
  id: string
  timestamp: string
  user: string
  factoryId: string
  module: string
  recordRef: string
  action: string
  summary: string
}

export interface DocumentRecord extends BaseEntity {
  title: string
  category: string
  relatedRef?: string
  version: string
  mimeType: string
  sizeBytes: number
  description: string
  uploadDate: string
  dataUrl?: string
}

export interface SequenceCounter {
  key: string
  prefix: string
  next: number
  pad: number
}
