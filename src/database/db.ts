import Dexie, { type Table } from 'dexie'
import type {
  Factory,
  Department,
  Buyer,
  Enquiry,
  GarmentStyle,
  TechnicalPack,
  SkuRecord,
  SampleRecord,
  BuyerApproval,
  StyleCosting,
  Quotation,
  SalesOrder,
  TimeActionMilestone,
  BillOfMaterials,
  OperationBulletin,
  ProductionOrder,
  FabricItem,
  FabricRoll,
  ShadeLot,
  TrimItem,
  MaterialMovement,
  MarkerRecord,
  CuttingOrder,
  CuttingLay,
  GarmentBundle,
  SewingLine,
  HourlyProduction,
  JobWorkOrder,
  FinishingRecord,
  QualityInspection,
  MeasurementInspection,
  ReworkRecord,
  BuyerComplaint,
  FinishedGoodsRecord,
  CartonRecord,
  ShipmentRecord,
  SalesReturn,
  Supplier,
  PurchaseOrder,
  GoodsReceipt,
  Employee,
  AttendanceRecord,
  PieceRateRecord,
  MachineAsset,
  MaintenanceRecord,
  Invoice,
  CustomerPayment,
  SupplierBill,
  ExpenseRecord,
  NotificationItem,
  ActivityLog,
  DocumentRecord,
  SequenceCounter,
} from '@/types/erp'

export interface SettingRecord {
  key: string
  value: unknown
  updatedAt: string
}

export class LeoGarmentDB extends Dexie {
  factories!: Table<Factory, string>
  departments!: Table<Department, string>
  buyers!: Table<Buyer, string>
  enquiries!: Table<Enquiry, string>
  styles!: Table<GarmentStyle, string>
  technicalPacks!: Table<TechnicalPack, string>
  skus!: Table<SkuRecord, string>
  samples!: Table<SampleRecord, string>
  buyerApprovals!: Table<BuyerApproval, string>
  styleCostings!: Table<StyleCosting, string>
  quotations!: Table<Quotation, string>
  salesOrders!: Table<SalesOrder, string>
  timeActionMilestones!: Table<TimeActionMilestone, string>
  billsOfMaterials!: Table<BillOfMaterials, string>
  operationBulletins!: Table<OperationBulletin, string>
  productionOrders!: Table<ProductionOrder, string>
  fabrics!: Table<FabricItem, string>
  fabricRolls!: Table<FabricRoll, string>
  shadeLots!: Table<ShadeLot, string>
  trims!: Table<TrimItem, string>
  materialMovements!: Table<MaterialMovement, string>
  markers!: Table<MarkerRecord, string>
  cuttingOrders!: Table<CuttingOrder, string>
  cuttingLays!: Table<CuttingLay, string>
  garmentBundles!: Table<GarmentBundle, string>
  sewingLines!: Table<SewingLine, string>
  hourlyProduction!: Table<HourlyProduction, string>
  jobWorkOrders!: Table<JobWorkOrder, string>
  finishingRecords!: Table<FinishingRecord, string>
  qualityInspections!: Table<QualityInspection, string>
  measurementInspections!: Table<MeasurementInspection, string>
  reworkRecords!: Table<ReworkRecord, string>
  buyerComplaints!: Table<BuyerComplaint, string>
  finishedGoods!: Table<FinishedGoodsRecord, string>
  cartons!: Table<CartonRecord, string>
  shipments!: Table<ShipmentRecord, string>
  salesReturns!: Table<SalesReturn, string>
  suppliers!: Table<Supplier, string>
  purchaseOrders!: Table<PurchaseOrder, string>
  goodsReceipts!: Table<GoodsReceipt, string>
  employees!: Table<Employee, string>
  attendance!: Table<AttendanceRecord, string>
  pieceRateRecords!: Table<PieceRateRecord, string>
  machines!: Table<MachineAsset, string>
  maintenanceRecords!: Table<MaintenanceRecord, string>
  invoices!: Table<Invoice, string>
  customerPayments!: Table<CustomerPayment, string>
  supplierBills!: Table<SupplierBill, string>
  expenses!: Table<ExpenseRecord, string>
  notifications!: Table<NotificationItem, string>
  activityLogs!: Table<ActivityLog, string>
  documents!: Table<DocumentRecord, string>
  sequenceCounters!: Table<SequenceCounter, string>
  settings!: Table<SettingRecord, string>

  constructor() {
    super('LeoGarmentERP_DB_v1')

    this.version(1).stores({
      factories: 'id, code, type, status',
      departments: 'id, code, factoryId',
      buyers: 'id, refNumber, name, category, status, factoryId',
      enquiries: 'id, refNumber, buyerId, status, factoryId',
      styles: 'id, refNumber, buyerId, category, season, status, factoryId',
      technicalPacks: 'id, refNumber, styleId, status, factoryId',
      skus: 'id, skuCode, barcode, styleId, colour, size, status',
      samples: 'id, refNumber, styleId, buyerId, sampleType, status, factoryId',
      buyerApprovals: 'id, refNumber, buyerId, styleId, orderId, category, status',
      styleCostings: 'id, refNumber, buyerId, styleId, status',
      quotations: 'id, refNumber, buyerId, styleId, status',
      salesOrders: 'id, refNumber, buyerPoRef, buyerId, styleId, status, shipmentDeadline, factoryId',
      timeActionMilestones: 'id, refNumber, orderId, department, status, plannedDate',
      billsOfMaterials: 'id, refNumber, styleId, status',
      operationBulletins: 'id, refNumber, styleId, status',
      productionOrders: 'id, refNumber, orderId, buyerId, styleId, status, factoryId, shipmentDeadline',
      fabrics: 'id, refNumber, name, fabricType, colour, qualityStatus, factoryId',
      fabricRolls: 'id, refNumber, fabricId, shadeLot, colour, qualityStatus, relaxationStatus, reservedOrderId, factoryId',
      shadeLots: 'id, refNumber, buyerId, styleId, colour, decision',
      trims: 'id, refNumber, category, name, colour, factoryId',
      materialMovements: 'id, refNumber, movementType, materialType, materialId, orderId, factoryId',
      markers: 'id, refNumber, styleId, status',
      cuttingOrders: 'id, refNumber, productionOrderId, orderId, styleId, status, factoryId',
      cuttingLays: 'id, refNumber, cuttingOrderId, shadeLot, layDate',
      garmentBundles: 'id, refNumber, productionOrderId, orderId, styleId, cuttingLayId, colour, size, shadeLot, assignedLineId, status, factoryId',
      sewingLines: 'id, refNumber, factoryId, status, assignedOrderId',
      hourlyProduction: 'id, refNumber, lineId, productionOrderId, orderId, productionDate, factoryId',
      jobWorkOrders: 'id, refNumber, type, productionOrderId, orderId, vendorId, status',
      finishingRecords: 'id, refNumber, productionOrderId, orderId, stage, status, factoryId',
      qualityInspections: 'id, refNumber, stage, orderId, productionOrderId, styleId, decision, inspectionDate, factoryId',
      measurementInspections: 'id, refNumber, orderId, styleId, size, passed',
      reworkRecords: 'id, refNumber, productionOrderId, orderId, disposition, status, factoryId',
      buyerComplaints: 'id, refNumber, buyerId, orderId, status',
      finishedGoods: 'id, refNumber, skuCode, styleId, buyerId, orderId, colour, size, qualityStatus, factoryId',
      cartons: 'id, refNumber, buyerId, orderId, styleId, shipmentId, status, factoryId',
      shipments: 'id, refNumber, buyerId, status, plannedDate, factoryId',
      salesReturns: 'id, refNumber, buyerId, shipmentId, orderId, status',
      suppliers: 'id, refNumber, name, status',
      purchaseOrders: 'id, refNumber, supplierId, orderId, materialType, status, factoryId',
      goodsReceipts: 'id, refNumber, purchaseOrderId, supplierId, receiptDate, factoryId',
      employees: 'id, refNumber, name, department, designation, status, factoryId',
      attendance: 'id, refNumber, employeeId, date, status, factoryId',
      pieceRateRecords: 'id, refNumber, employeeId, productionOrderId, status, date',
      machines: 'id, refNumber, category, lineId, status, factoryId',
      maintenanceRecords: 'id, refNumber, machineId, type, status, factoryId',
      invoices: 'id, refNumber, buyerId, orderId, shipmentId, status, invoiceDate, factoryId',
      customerPayments: 'id, refNumber, buyerId, invoiceId, orderId, paymentDate',
      supplierBills: 'id, refNumber, supplierId, purchaseOrderId, status, billDate',
      expenses: 'id, refNumber, category, orderId, department, expenseDate, factoryId',
      notifications: 'id, category, priority, read, createdAt',
      activityLogs: 'id, timestamp, module, recordRef, factoryId',
      documents: 'id, refNumber, category, relatedRef, factoryId',
      sequenceCounters: 'key',
      settings: 'key',
    })
  }
}

export const db = new LeoGarmentDB()
