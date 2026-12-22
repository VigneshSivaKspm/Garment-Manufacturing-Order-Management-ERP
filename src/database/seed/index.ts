import { db } from '../db'
import { addDaysISO, nowISO } from '@/utils/format'
import {
  buildSkuCode,
  calculateBomRequirements,
  calculateCostingSummary,
  calculateInvoiceTotals,
  calculateMarginAndMarkup,
  calculateMatrixTotals,
  estimateFabricWeightKg,
} from '@/domain/calculations'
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
  ColourSizeMatrix,
} from '@/types/erp'

// Deterministic pseudo-random helper so seeded numbers are clean & repeatable
function makeRng(seed = 2026) {
  let s = seed
  return () => {
    s = (s * 1664525 + 1013904223) % 4294967296
    return s / 4294967296
  }
}

const pick = <T,>(arr: T[], r: () => number): T => arr[Math.floor(r() * arr.length)]
const randInt = (min: number, max: number, r: () => number) => min + Math.floor(r() * (max - min + 1))

const COLOUR_PALETTE = [
  { name: 'Navy', hex: '#223A5E' },
  { name: 'Black', hex: '#232830' },
  { name: 'Olive', hex: '#556B4E' },
  { name: 'Charcoal', hex: '#4B525B' },
  { name: 'Ivory', hex: '#ECE7DC' },
  { name: 'Terracotta', hex: '#B85D43' },
  { name: 'Sage', hex: '#7D9582' },
  { name: 'Slate Blue', hex: '#506C8A' },
  { name: 'Maroon', hex: '#6E2D38' },
  { name: 'Sand', hex: '#CBB89D' },
]

const SIZE_SETS = [
  ['S', 'M', 'L', 'XL', 'XXL'],
  ['XS', 'S', 'M', 'L', 'XL'],
  ['S', 'M', 'L', 'XL'],
  ['4Y', '6Y', '8Y', '10Y', '12Y'],
]

const MERCHANDISERS = ['Ananya Krishnan', 'Vikram Natarajan', 'Divya Subramanian', 'Rohan Mehta', 'Priya Selvam']
const SUPERVISORS = ['Murugan K.', 'Senthil P.', 'Kavitha R.', 'Arunachalam S.', 'Deepak V.', 'Lakshmi N.']
const INSPECTORS = ['Meenakshi R.', 'Prakash D.', 'Shanthi B.', 'Balaji T.']
const OPERATOR_NAMES = [
  'Kalaivani M.', 'Revathi S.', 'Selvi K.', 'Sangeetha R.', 'Saranya P.', 'Jothi N.',
  'Anitha V.', 'Malarvizhi T.', 'Vasanthi D.', 'Parvathi G.', 'Chitra B.', 'Suganya A.',
  'Karthik R.', 'Rajesh K.', 'Manikandan S.', 'Suresh P.', 'Vignesh N.', 'Dinesh T.',
  'Praveen M.', 'Sathish V.', 'Gopal D.', 'Nagaraj G.', 'Aravind B.', 'Harish A.',
]

export async function ensureSeeded(force = false): Promise<boolean> {
  const existingCount = await db.factories.count()
  if (existingCount > 0 && !force) return false

  if (force) {
    await db.transaction('rw', db.tables, async () => {
      for (const table of db.tables) {
        await table.clear()
      }
    })
  }

  const r = makeRng(202612)
  const now = nowISO()
  const base = { createdAt: now, updatedAt: now, createdBy: 'Karthikeyan Sundaram', updatedBy: 'Karthikeyan Sundaram' }

  // 1. Factories (5)
  const factories: Factory[] = [
    { id: 'fac-1', code: 'TIR-CUT', name: 'LEO Apparel Cutting Unit – Tiruppur', location: 'Tiruppur, TN', type: 'Cutting', capacityPerDay: 8500, managerName: 'Senthil Kumar', activeLines: 0, status: 'Active' },
    { id: 'fac-2', code: 'PAL-SEW', name: 'LEO Garment Sewing Unit – Palladam', location: 'Palladam, TN', type: 'Sewing', capacityPerDay: 6200, managerName: 'Muruganandam P.', activeLines: 8, status: 'Active' },
    { id: 'fac-3', code: 'CBE-INT', name: 'LEO Apparel Production Unit – Coimbatore', location: 'Coimbatore, TN', type: 'Integrated', capacityPerDay: 5400, managerName: 'Ramesh Babu', activeLines: 8, status: 'Active' },
    { id: 'fac-4', code: 'AVN-FIN', name: 'LEO Finishing & Packing Unit – Avinashi', location: 'Avinashi, TN', type: 'Finishing & Packing', capacityPerDay: 9000, managerName: 'Kavitha Rajan', activeLines: 0, status: 'Active' },
    { id: 'fac-5', code: 'TIR-EXP', name: 'LEO Export Warehouse – Tiruppur', location: 'Tiruppur, TN', type: 'Export Warehouse', capacityPerDay: 12000, managerName: 'Balasubramanian N.', activeLines: 0, status: 'Active' },
  ]

  // 2. Departments (15)
  const deptDefs = [
    ['MER', 'Merchandising', 'fac-3'], ['PLN', 'Production Planning', 'fac-3'], ['IE', 'Industrial Engineering', 'fac-2'],
    ['STR', 'Fabric & Trim Store', 'fac-1'], ['CUT', 'Cutting', 'fac-1'], ['SEW1', 'Sewing Floor A', 'fac-2'],
    ['SEW2', 'Sewing Floor B', 'fac-3'], ['PRT', 'Printing & Embroidery', 'fac-3'], ['WSH', 'Washing', 'fac-4'],
    ['FIN', 'Finishing', 'fac-4'], ['QA', 'Quality Assurance', 'fac-4'], ['PCK', 'Packing', 'fac-4'],
    ['DSP', 'Dispatch & Logistics', 'fac-5'], ['MNT', 'Maintenance', 'fac-2'], ['FINA', 'Accounts & Finance', 'fac-3'],
  ]
  const departments: Department[] = deptDefs.map(([code, name, factoryId], i) => ({
    id: `dept-${i + 1}`, code, name, factoryId, headName: pick(SUPERVISORS, r),
  }))

  // 3. Buyers (25)
  const buyerNames = [
    'Northcrest Apparel', 'UrbanVale Clothing', 'BlueHarbour Garments', 'Aarohan Fashion Collective',
    'Meridian Casualwear', 'TerraThread Apparel', 'NovaLane Retail', 'Kaveri Knitwear Co.',
    'Crestline Basics', 'Verbena Style House', 'HarbourPoint Apparel', 'Solstice Wear India',
    'Everloom Clothing', 'Cobalt Ridge Apparel', 'Oak & Cotton Studio', 'Westwind Garments',
    'Saffron Street Retail', 'Deccan Casuals', 'Silverline Buying House', 'Meadowbrook Kids',
    'PeakMotion Sportswear', 'QuietCraft Basics', 'CedarLane Private Label', 'Monsoon Thread Co.',
    'Bayside Apparel Exports',
  ]
  const buyerCats: Buyer['category'][] = [
    'International Buyer', 'Domestic Apparel Brand', 'Retail Chain', 'Private Label Brand',
    'Buying House', 'Garment Wholesaler', 'Online Retail Business', 'Institutional Buyer',
  ]
  const cities = [
    ['Mumbai', 'India', 'INR'], ['Bengaluru', 'India', 'INR'], ['Delhi', 'India', 'INR'],
    ['Chennai', 'India', 'INR'], ['London', 'UK', 'GBP'], ['Hamburg', 'Germany', 'EUR'],
    ['New York', 'USA', 'USD'], ['Amsterdam', 'Netherlands', 'EUR'],
  ]
  const buyers: Buyer[] = buyerNames.map((name, i) => {
    const [city, country, curr] = cities[i % cities.length]
    const slug = name.toLowerCase().replace(/[^a-z0-9]/g, '')
    return {
      ...base,
      id: `byr-${i + 1}`,
      refNumber: `BYR-${String(i + 1).padStart(4, '0')}`,
      factoryId: i % 2 === 0 ? 'fac-3' : 'fac-2',
      status: i === 23 ? 'Inactive' : 'Active',
      name,
      category: buyerCats[i % buyerCats.length],
      country,
      city,
      contactPerson: pick(['Rajesh Nair', 'Sarah Mitchell', 'Thomas Lindholm', 'Deepa Iyer', 'Aarav Sharma', 'Hannah Brooks'], r),
      phone: `+91 98XXX XX${String(10 + i).padStart(3, '0')}`,
      email: `sourcing@${slug}.example.com`,
      billingAddress: `${12 + i} Commercial Avenue, ${city}, ${country}`,
      shippingAddress: `${40 + i} Distribution Park, ${city}, ${country}`,
      currency: curr as Buyer['currency'],
      paymentTerms: pick(['Net 30', 'Net 45', '30% Advance / 70% Dispatch', 'LC 60 Days'], r),
      preferredCategories: [pick(["Men's T-Shirts", 'Polo Shirts', 'Hoodies', 'Leggings', "Children's Clothing"], r)],
      merchandiser: pick(MERCHANDISERS, r),
      packingRequirements: 'Individual polybag, size sticker, 12 pcs export carton',
      qualityNotes: 'Configurable buyer-defined inspection illustration (demo)',
    }
  })

  // 4. Suppliers (24)
  const supplierNames = [
    'Sakthi Knit Fabrics', 'Kongu Cotton Mills', 'Sri Murugan Dyeing & Processing', 'Bharat Trims & Labels',
    'Apex Zipper House', 'Tiruppur Thread Mart', 'Classic Poly & Carton Co.', 'Vellore Button Craft',
    'Southern Print Works', 'Kovai Embroidery Studio', 'Deccan Garment Washers', 'Noida Woven Labels',
    'Pinnacle Elastic & Tapes', 'Heritage Fabrics India', 'Prime Corrugated Boxes', 'Alpha Sewing Spares',
    'GreenValley Organic Knits', 'Metro Transfer Prints', 'StarLine Interlinings', 'Lotus Garment Accessories',
    'Indus Rib & Collar House', 'Surya Packaging Solutions', 'Titan Machinery Services', 'VelvetTouch Finishing Aids',
  ]
  const supplierCats = ['Fabric Supplier', 'Trim Supplier', 'Label Supplier', 'Packaging Supplier', 'Printing Vendor', 'Embroidery Vendor', 'Washing Vendor', 'Maintenance Vendor']
  const suppliers: Supplier[] = supplierNames.map((name, i) => ({
    ...base,
    id: `sup-${i + 1}`,
    refNumber: `SUP-${String(i + 1).padStart(4, '0')}`,
    factoryId: 'fac-1',
    status: 'Active',
    name,
    categories: [supplierCats[i % supplierCats.length]],
    contactPerson: pick(['Venkatesh M.', 'Raghavan S.', 'Sunita K.', 'Mahesh P.', 'Girish D.'], r),
    phone: `+91 94XXX XX${String(20 + i).padStart(3, '0')}`,
    email: `orders@${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.example.com`,
    address: `${i + 5} Industrial Estate, Tiruppur`,
    city: pick(['Tiruppur', 'Coimbatore', 'Erode', 'Karur', 'Bengaluru'], r),
    leadTimeDays: randInt(7, 24, r),
    paymentTerms: pick(['Net 30', 'Net 45', 'Net 15', 'Advance 25%'], r),
    rating: Number((3.8 + r() * 1.1).toFixed(1)),
  }))

  // 5. Styles (40)
  const styleTemplates = [
    ['Classic Crew Neck T-Shirt', "Men's T-Shirts", '100% Cotton Single Jersey', 180, 12.5, 16500, 26500],
    ['Premium Pique Polo Shirt', 'Polo Shirts', '100% Cotton Pique', 220, 18.2, 24500, 39500],
    ['Cotton Hooded Sweatshirt', 'Hoodies', '80% Cotton / 20% Poly Fleece', 320, 28.5, 42000, 68500],
    ['Everyday Stretch Leggings', 'Leggings', '95% Cotton / 5% Elastane', 210, 11.4, 15500, 25500],
    ['Relaxed Fit Drop-Shoulder Top', 'Tops', '100% Combed Cotton Jersey', 190, 14.0, 19500, 32500],
    ["Children's Graphic Tee", "Children's Clothing", '100% Cotton Biowash Jersey', 165, 10.8, 12500, 21500],
    ['Cotton Nightwear Lounge Set', 'Nightwear', '100% Cotton Interlock', 185, 22.0, 31000, 49500],
    ['Sports Training Shorts', 'Shorts', '100% Poly Micro Mesh', 160, 13.6, 17500, 29500],
    ['Institutional Uniform Shirt', 'Uniforms', '65% Poly / 35% Cotton Pique', 200, 19.4, 22500, 35500],
    ['Heavyweight Boxy Sweatshirt', 'Sweatshirts', '100% Cotton French Terry', 300, 24.8, 36500, 58500],
    ['V-Neck Essential Tee', "Women's T-Shirts", '95% Modal / 5% Spandex', 175, 11.9, 18000, 29500],
    ['Athletic Track Pant', 'Track Pants', '85% Cotton / 15% Poly Terry', 260, 21.5, 32500, 52000],
  ] as const

  const styles: GarmentStyle[] = Array.from({ length: 40 }, (_, i) => {
    const tpl = styleTemplates[i % styleTemplates.length]
    const buyer = buyers[i % buyers.length]
    const sizeRange = tpl[1] === "Children's Clothing" ? SIZE_SETS[3] : SIZE_SETS[i % 3]
    const chosenColours = [
      COLOUR_PALETTE[i % COLOUR_PALETTE.length],
      COLOUR_PALETTE[(i + 3) % COLOUR_PALETTE.length],
      COLOUR_PALETTE[(i + 6) % COLOUR_PALETTE.length],
    ]
    return {
      ...base,
      id: `sty-${i + 1}`,
      refNumber: `STY-${String(i + 1).padStart(4, '0')}`,
      factoryId: i % 2 === 0 ? 'fac-3' : 'fac-2',
      status: i < 34 ? 'Approved' : 'In Development',
      styleName: `${tpl[0]}${i >= 12 ? ` — V${Math.floor(i / 12) + 1}` : ''}`,
      buyerId: buyer.id,
      season: pick(['SS 2026', 'AW 2026', 'SS 2027', 'Core Basics'], r),
      category: tpl[1],
      fit: pick(['Regular Fit', 'Relaxed Fit', 'Slim Fit', 'Oversized Fit'], r),
      mainFabric: tpl[2],
      secondaryFabric: tpl[1] === 'Polo Shirts' ? 'Flatknit Collar Rib' : '1x1 Neck Rib',
      composition: tpl[2],
      gsm: tpl[3],
      colourways: chosenColours.map((c, ci) => ({
        id: `clr-${i + 1}-${ci + 1}`,
        name: c.name,
        buyerRef: `${buyer.refNumber.slice(-3)}-${c.name.slice(0, 2).toUpperCase()}${10 + i}`,
        hex: c.hex,
        fabricColourRef: `DY-${100 + i}-${ci + 1}`,
        trimColourRef: `TM-${100 + i}-${ci + 1}`,
        shadeRequirement: 'Consistent within cut lay',
        status: 'Active',
      })),
      sizeRange: [...sizeRange],
      imageColorHex: chosenColours[0].hex,
      constructionNotes: 'Double-needle hem, shoulder tape reinforcement, soft-hand finish.',
      packingRequirement: 'Individual polybag + size sticker + 12 pcs/carton',
      merchandiser: buyer.merchandiser,
      sampleStatus: i < 30 ? 'PP Approved' : i < 35 ? 'Fit Approved' : 'Proto Pending',
      approvedCostPaise: tpl[5] + randInt(-1000, 1500, r),
      targetPricePaise: tpl[6] + randInt(-1000, 2500, r),
      smv: tpl[4],
    }
  })

  // 6. SKUs
  const skus: SkuRecord[] = []
  for (const style of styles.slice(0, 24)) {
    for (const cw of style.colourways) {
      for (const size of style.sizeRange) {
        const skuCode = buildSkuCode(style.refNumber, cw.name, size)
        skus.push({
          id: `sku-${skus.length + 1}`,
          skuCode,
          barcode: `890${String(100000000 + skus.length)}`,
          styleId: style.id,
          colour: cw.name,
          colourHex: cw.hex,
          size,
          packingUnit: 'Polybag',
          status: 'Active',
        })
      }
    }
  }

  // 7. Enquiries (40)
  const enqStatuses = ['New', 'Specification Review', 'Sample Development', 'Costing', 'Quotation Sent', 'Negotiation', 'Approved', 'Converted', 'Lost']
  const enquiries: Enquiry[] = Array.from({ length: 40 }, (_, i) => {
    const buyer = buyers[i % buyers.length]
    const style = styles[i % styles.length]
    return {
      ...base,
      id: `enq-${i + 1}`,
      refNumber: `ENQ-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: buyer.factoryId,
      status: i < 15 ? 'Converted' : enqStatuses[i % enqStatuses.length],
      buyerId: buyer.id,
      category: style.category,
      styleDescription: `${style.styleName} with custom print/label pack`,
      targetFabric: `${style.mainFabric} ${style.gsm} GSM`,
      colourRequirements: style.colourways.map((c) => c.name).join(', '),
      sizeRange: style.sizeRange,
      estimatedQty: randInt(12, 80, r) * 100,
      targetPricePaise: style.targetPricePaise,
      currency: buyer.currency,
      requiredDeliveryDate: addDaysISO(randInt(25, 95, r)),
      sampleRequired: true,
      merchandiser: buyer.merchandiser,
      notes: 'Buyer requested sustainable packaging demonstration options.',
      convertedStyleId: i < 15 ? style.id : undefined,
    }
  })

  // 8. Technical Packs (40)
  const technicalPacks: TechnicalPack[] = styles.map((style, i) => ({
    ...base,
    id: `tpk-${i + 1}`,
    refNumber: `TPK-${String(i + 1).padStart(4, '0')}-R01`,
    factoryId: style.factoryId,
    status: i < 32 ? 'Approved' : i < 36 ? 'Buyer Review' : 'Draft',
    styleId: style.id,
    revision: 'R01',
    effectiveDate: addDaysISO(-randInt(10, 60, r)),
    preparedBy: style.merchandiser,
    reviewedBy: 'Karthikeyan Sundaram',
    changeSummary: 'Initial approved specification pack for bulk costing and sampling.',
    fabricSpecs: `${style.mainFabric}, ${style.gsm} GSM, reactive dyed, pre-shrunk.`,
    trimSpecs: 'DTM sewing thread, woven main label, satin care label, kraft hang tag.',
    printEmbroideryNotes: i % 3 === 0 ? 'Chest placement 10cm below HPS, water-based soft print.' : 'No artwork — clean finish.',
    labelNotes: 'Center-back heat transfer size & brand care label.',
    packingNotes: 'Fold flat with tissue, individual polybag, export carton 12 pcs.',
    qualityNotes: 'Tolerance ±1.0 cm chest/length, zero shade mismatch within lay.',
    measurements: [
      { point: 'Chest (Half)', methodRef: '2.5cm below armhole', unit: 'cm', tolPlus: 1, tolMinus: 1, sizes: { XS: 48, S: 50, M: 52, L: 55, XL: 58, XXL: 61, '4Y': 36, '6Y': 38, '8Y': 41, '10Y': 44, '12Y': 47 } },
      { point: 'Body Length (HPS)', methodRef: 'HPS to bottom hem', unit: 'cm', tolPlus: 1.5, tolMinus: 1, sizes: { XS: 66, S: 69, M: 71, L: 73, XL: 75, XXL: 77, '4Y': 46, '6Y': 49, '8Y': 53, '10Y': 57, '12Y': 61 } },
      { point: 'Shoulder Width', methodRef: 'Seam to seam', unit: 'cm', tolPlus: 0.8, tolMinus: 0.8, sizes: { XS: 42, S: 44, M: 46, L: 48, XL: 50, XXL: 52, '4Y': 31, '6Y': 33, '8Y': 35, '10Y': 37, '12Y': 39 } },
      { point: 'Sleeve Length', methodRef: 'Shoulder seam to cuff', unit: 'cm', tolPlus: 0.8, tolMinus: 0.8, sizes: { XS: 20, S: 21, M: 22, L: 23, XL: 24, XXL: 25, '4Y': 14, '6Y': 15, '8Y': 16, '10Y': 17, '12Y': 18 } },
    ],
  }))

  // 9. Samples (45)
  const sampleTypes: SampleRecord['sampleType'][] = ['Proto Sample', 'Fit Sample', 'Size Set Sample', 'Salesman Sample', 'Pre-Production Sample', 'Top-of-Production Sample']
  const sampleStatuses = ['Approved', 'Approved', 'In Development', 'Material Pending', 'Shared Manually', 'Revision Required', 'Requested']
  const samples: SampleRecord[] = Array.from({ length: 45 }, (_, i) => {
    const style = styles[i % styles.length]
    return {
      ...base,
      id: `smp-${i + 1}`,
      refNumber: `SMP-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: style.factoryId,
      status: sampleStatuses[i % sampleStatuses.length],
      styleId: style.id,
      techPackId: `tpk-${(i % styles.length) + 1}`,
      buyerId: style.buyerId,
      sampleType: sampleTypes[i % sampleTypes.length],
      size: style.sizeRange[1] ?? 'M',
      colour: style.colourways[0].name,
      quantity: randInt(2, 6, r),
      fabricReq: `${style.mainFabric} (${randInt(2, 5, r)}m)`,
      trimReq: 'Standard sample trim kit',
      assignedTeam: pick(['Sample Room A', 'Sample Room B', 'Pattern Unit 1'], r),
      requestedDate: addDaysISO(-randInt(5, 45, r)),
      targetDate: addDaysISO(randInt(-5, 20, r)),
      materialReadiness: i % 5 === 0 ? 'Pending Fabric' : i % 7 === 0 ? 'Pending Trims' : 'Ready',
      buyerFeedback: i % 3 === 0 ? 'Fit approved with minor neck rib tension check.' : 'Awaiting buyer review comments.',
      revisionNotes: i % 5 === 0 ? 'Adjust sleeve opening by +0.5 cm' : 'No revision requested',
    }
  })

  // 10. Buyer Approvals (50)
  const appCats: BuyerApproval['category'][] = ['Technical Pack', 'Fabric Sample', 'Colour Shade', 'Print Artwork', 'Trim', 'Fit Sample', 'Pre-Production Sample', 'Packaging']
  const appStatuses = ['Approved', 'Approved', 'Pending Review', 'Conditionally Approved', 'Revision Required', 'Not Submitted']
  const buyerApprovals: BuyerApproval[] = Array.from({ length: 50 }, (_, i) => {
    const style = styles[i % styles.length]
    const status = appStatuses[i % appStatuses.length]
    return {
      ...base,
      id: `app-${i + 1}`,
      refNumber: `APP-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: style.factoryId,
      status,
      buyerId: style.buyerId,
      styleId: style.id,
      category: appCats[i % appCats.length],
      submittedVersion: 'R01',
      submissionDate: addDaysISO(-randInt(3, 35, r)),
      targetApprovalDate: addDaysISO(randInt(-3, 14, r)),
      decisionDate: status === 'Approved' ? addDaysISO(-randInt(1, 10, r)) : undefined,
      feedback: status === 'Approved' ? 'Cleared for production planning.' : 'Pending merchandising follow-up.',
      merchandiser: style.merchandiser,
    }
  })

  // 11. BOMs (25)
  const billsOfMaterials: BillOfMaterials[] = styles.slice(0, 25).map((style, i) => ({
    ...base,
    id: `bom-${i + 1}`,
    refNumber: `BOM-${String(i + 1).padStart(4, '0')}-R01`,
    factoryId: style.factoryId,
    status: 'Approved',
    styleId: style.id,
    techPackRevision: 'R01',
    revision: 'R01',
    effectiveDate: addDaysISO(-20),
    lines: [
      { id: `bl-${i}-1`, materialName: `${style.mainFabric} ${style.gsm} GSM`, category: 'Main Fabric', applicableColour: 'ALL', applicableSize: 'ALL', consumptionPerGarment: 0.78, unit: 'm', basis: 'Net', wastePct: 4, leadTimeDays: 14, ratePaise: 14500 },
      { id: `bl-${i}-2`, materialName: '1x1 Collar/Neck Rib Fabric', category: 'Rib Fabric', applicableColour: 'ALL', applicableSize: 'ALL', consumptionPerGarment: 0.08, unit: 'kg', basis: 'Net', wastePct: 5, leadTimeDays: 14, ratePaise: 42000 },
      { id: `bl-${i}-3`, materialName: 'Spun Polyester Sewing Thread', category: 'Thread', applicableColour: 'ALL', applicableSize: 'ALL', consumptionPerGarment: 0.04, unit: 'cones', basis: 'Gross', wastePct: 0, leadTimeDays: 7, ratePaise: 8500 },
      { id: `bl-${i}-4`, materialName: 'Woven Main + Size Label Set', category: 'Neck Labels', applicableColour: 'ALL', applicableSize: 'ALL', consumptionPerGarment: 1, unit: 'sets', basis: 'Gross', wastePct: 0, leadTimeDays: 10, ratePaise: 450 },
      { id: `bl-${i}-5`, materialName: 'Individual Polybag & Hang Tag', category: 'Polybags', applicableColour: 'ALL', applicableSize: 'ALL', consumptionPerGarment: 1, unit: 'pcs', basis: 'Net', wastePct: 2, leadTimeDays: 7, ratePaise: 620 },
    ],
  }))

  // 12. Style Costings (25)
  const styleCostings: StyleCosting[] = styles.slice(0, 25).map((style, i) => {
    const plannedQty = randInt(15, 50, r) * 100
    const lines = [
      { id: `cl-${i}-1`, category: 'Main Fabric', item: style.mainFabric, consumption: 0.78, unit: 'm', ratePaise: 14500, wastePct: 4, costPerGarmentPaise: 0, costBasis: 'Per Garment' as const },
      { id: `cl-${i}-2`, category: 'Trims', item: 'Labels, Thread, Tags & Polybag', consumption: 1, unit: 'set', ratePaise: 1850, wastePct: 2, costPerGarmentPaise: 0, costBasis: 'Per Garment' as const },
      { id: `cl-${i}-3`, category: 'Cutting', item: 'Cutting Labour & Marker', consumption: 1, unit: 'pc', ratePaise: 1400, wastePct: 0, costPerGarmentPaise: 0, costBasis: 'Per Garment' as const },
      { id: `cl-${i}-4`, category: 'Sewing', item: `CMT Sewing (${style.smv} SMV)`, consumption: 1, unit: 'pc', ratePaise: Math.round(style.smv * 320), wastePct: 0, costPerGarmentPaise: 0, costBasis: 'Per Garment' as const },
      { id: `cl-${i}-5`, category: 'Finishing', item: 'Trimming, Ironing & Folding', consumption: 1, unit: 'pc', ratePaise: 1600, wastePct: 0, costPerGarmentPaise: 0, costBasis: 'Per Garment' as const },
      { id: `cl-${i}-6`, category: 'Factory Overheads', item: 'Allocated Factory Overhead', consumption: 1, unit: 'pc', ratePaise: 2400, wastePct: 0, costPerGarmentPaise: 0, costBasis: 'Per Garment' as const },
    ]
    const summary = calculateCostingSummary(lines, style.targetPricePaise, plannedQty)
    const computedLines = lines.map((l) => ({
      ...l,
      costPerGarmentPaise: l.costBasis === 'Per Garment' ? Math.round(l.consumption * (1 + l.wastePct / 100) * l.ratePaise) : 0,
    }))
    return {
      ...base,
      id: `cst-${i + 1}`,
      refNumber: `CST-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: style.factoryId,
      status: i < 20 ? 'Approved' : 'Cost Review',
      buyerId: style.buyerId,
      styleId: style.id,
      techPackRevision: 'R01',
      bomRevision: 'R01',
      plannedQty,
      currency: 'INR',
      exchangeRate: 1,
      revision: 'R01',
      tradeBasis: i % 4 === 0 ? 'CMT' : 'Domestic Supply',
      lines: computedLines,
      estimatedUnitCostPaise: summary.unitCostPaise,
      sellingPricePaise: style.targetPricePaise,
      marginPct: summary.marginPct,
      markupPct: summary.markupPct,
    }
  })

  // 13. Quotations (22)
  const quotations: Quotation[] = styleCostings.slice(0, 22).map((cst, i) => ({
    ...base,
    id: `quo-${i + 1}`,
    refNumber: `QUO-2026-${String(i + 1).padStart(4, '0')}`,
    factoryId: cst.factoryId,
    status: i < 14 ? 'Converted' : pick(['Prepared', 'Shared Manually', 'Negotiation', 'Approved'], r),
    buyerId: cst.buyerId,
    styleId: cst.styleId,
    costingId: cst.id,
    quantity: cst.plannedQty,
    unitPricePaise: cst.sellingPricePaise,
    currency: 'INR',
    exchangeRate: 1,
    discountPct: i % 5 === 0 ? 2 : 0,
    taxPct: 5,
    sampleChargePaise: 250000,
    deliverySchedule: '45 days from PP approval',
    commercialTerms: cst.tradeBasis,
    paymentTerms: '30% Advance / 70% against dispatch documents',
    validUntil: addDaysISO(randInt(10, 40, r)),
    notes: 'Demonstration quotation using approved local costing snapshot.',
  }))

  // 14. Sales Orders (30) — coherent colour-size matrices and reconciled stage quantities
  const orderStatuses = [
    'Ready for Production', 'Cutting', 'Sewing', 'Sewing', 'Finishing',
    'Final Inspection', 'Packing', 'Ready for Shipment', 'Partially Shipped', 'Completed',
    'Material Planning', 'Awaiting Approvals', 'Confirmed',
  ]
  const salesOrders: SalesOrder[] = Array.from({ length: 30 }, (_, i) => {
    const style = styles[i % 24]
    const buyer = buyers.find((b) => b.id === style.buyerId) ?? buyers[i % buyers.length]
    const colours = style.colourways.map((c) => c.name)
    const sizes = style.sizeRange
    const matrix: ColourSizeMatrix = {}
    for (const c of colours) {
      matrix[c] = {}
      for (const s of sizes) {
        matrix[c][s] = randInt(4, 24, r) * 10
      }
    }
    const { grandTotal } = calculateMatrixTotals(matrix, colours, sizes)
    const status = i < 6 ? 'Sewing' : i < 10 ? 'Cutting' : i < 14 ? 'Packing' : i < 18 ? 'Completed' : orderStatuses[i % orderStatuses.length]

    let cutQty = 0
    let sewnQty = 0
    let finishedQty = 0
    let packedQty = 0
    let dispatchedQty = 0

    if (status === 'Completed') {
      cutQty = grandTotal; sewnQty = grandTotal; finishedQty = grandTotal; packedQty = grandTotal; dispatchedQty = grandTotal
    } else if (status === 'Partially Shipped') {
      cutQty = grandTotal; sewnQty = grandTotal; finishedQty = Math.round(grandTotal * 0.9); packedQty = Math.round(grandTotal * 0.8); dispatchedQty = Math.round(grandTotal * 0.55)
    } else if (status === 'Ready for Shipment') {
      cutQty = grandTotal; sewnQty = grandTotal; finishedQty = grandTotal; packedQty = Math.round(grandTotal * 0.96)
    } else if (status === 'Packing') {
      cutQty = grandTotal; sewnQty = grandTotal; finishedQty = Math.round(grandTotal * 0.9); packedQty = Math.round(grandTotal * 0.55)
    } else if (status === 'Final Inspection' || status === 'Finishing') {
      cutQty = grandTotal; sewnQty = Math.round(grandTotal * 0.95); finishedQty = Math.round(grandTotal * 0.65)
    } else if (status === 'Sewing') {
      cutQty = grandTotal; sewnQty = Math.round(grandTotal * 0.52)
    } else if (status === 'Cutting') {
      cutQty = Math.round(grandTotal * 0.45)
    }

    const deadlineOffset = status === 'Completed' ? -randInt(5, 30, r) : i === 2 || i === 7 ? randInt(-3, 4, r) : randInt(7, 55, r)

    return {
      ...base,
      id: `so-${i + 1}`,
      refNumber: `SO-2026-${String(i + 1).padStart(4, '0')}`,
      buyerPoRef: `${buyer.name.slice(0, 3).toUpperCase()}-PO-${4100 + i}`,
      factoryId: i % 2 === 0 ? 'fac-2' : 'fac-3',
      status,
      buyerId: buyer.id,
      styleId: style.id,
      techPackId: `tpk-${(i % 24) + 1}`,
      approvedSampleId: `smp-${(i % 45) + 1}`,
      orderDate: addDaysISO(-randInt(15, 75, r)),
      shipmentDeadline: addDaysISO(deadlineOffset),
      colourways: colours,
      sizeRange: sizes,
      matrix,
      totalOrderedQty: grandTotal,
      plannedQty: grandTotal,
      cutQty,
      sewnQty,
      finishedQty,
      packedQty,
      dispatchedQty,
      unitPricePaise: style.targetPricePaise,
      currency: 'INR',
      orderValuePaise: grandTotal * style.targetPricePaise,
      tolerancePct: 3,
      packingInstructions: 'Solid colour-size ratio 12 pcs export carton.',
      qualityRequirements: 'Inline + End-Line + Final configurable inspection.',
      merchandiser: buyer.merchandiser,
      notes: 'Demonstration buyer purchase order.',
      revision: 1,
    }
  })

  // 15. T&A Milestones (120)
  const milestoneDefs = [
    ['Buyer Order Confirmation', 'Merchandising', -35],
    ['Fabric Order & Receipt', 'Fabric & Trim Store', -25],
    ['PP Sample Approval', 'Merchandising', -18],
    ['Cutting Completion', 'Cutting', -10],
    ['Sewing Completion', 'Sewing Floor A', -4],
    ['Final Inspection', 'Quality Assurance', -2],
    ['Packing & Shipment', 'Dispatch & Logistics', 0],
  ] as const
  const timeActionMilestones: TimeActionMilestone[] = []
  salesOrders.slice(0, 18).forEach((so, oi) => {
    milestoneDefs.forEach(([name, dept, offset], mi) => {
      const done = so.status === 'Completed' || (mi < 2) || (so.status === 'Sewing' && mi < 3) || (so.status === 'Packing' && mi < 5)
      const isDelayed = !done && offset < -5
      timeActionMilestones.push({
        ...base,
        id: `ta-${timeActionMilestones.length + 1}`,
        refNumber: `TA-${String(timeActionMilestones.length + 1).padStart(4, '0')}`,
        factoryId: so.factoryId,
        status: done ? 'Completed' : isDelayed ? 'Delayed' : mi === 3 ? 'In Progress' : 'Pending',
        orderId: so.id,
        milestone: name,
        department: dept,
        assignedTo: so.merchandiser,
        plannedDate: addDaysISO(offset, new Date(so.shipmentDeadline)),
        actualDate: done ? addDaysISO(offset + randInt(-2, 1, r), new Date(so.shipmentDeadline)) : undefined,
        priority: oi < 4 ? 'Critical' : mi >= 5 ? 'High' : 'Medium',
        notes: isDelayed ? 'Follow-up alert triggered.' : '',
      })
    })
  })

  // 16. Operation Bulletins (15)
  const opNames = [
    ['Panel Preparation & Pairing', 'Cutting Equipment', 'Basic', 1.1],
    ['Shoulder Joining', 'Overlock', 'Intermediate', 1.6],
    ['Neck Rib Attachment', 'Overlock', 'Advanced', 2.4],
    ['Neck Tape Binding', 'Single Needle Lockstitch', 'Intermediate', 1.8],
    ['Sleeve Attachment', 'Overlock', 'Advanced', 2.2],
    ['Side Seam Closing', 'Overlock', 'Intermediate', 2.0],
    ['Bottom & Sleeve Hemming', 'Flatlock', 'Intermediate', 1.9],
    ['Label Attachment', 'Single Needle Lockstitch', 'Basic', 1.0],
    ['Thread Trimming & Check', 'Finishing Equipment', 'Basic', 1.2],
  ] as const
  const operationBulletins: OperationBulletin[] = styles.slice(0, 15).map((style, i) => {
    const ops = opNames.map(([name, machineCategory, skill, smv], oi) => ({
      sequence: (oi + 1) * 10,
      name,
      machineCategory,
      skill,
      smv: Number((smv * (style.smv / 15.2)).toFixed(2)),
      department: oi === 8 ? 'Finishing' : 'Sewing',
      qualityCheckpoint: oi === 2 || oi === 5 ? 'Check stitch density & seam stretch' : undefined,
    }))
    return {
      ...base,
      id: `ob-${i + 1}`,
      refNumber: `OB-${String(i + 1).padStart(4, '0')}-R01`,
      factoryId: style.factoryId,
      status: 'Approved',
      styleId: style.id,
      techPackRevision: 'R01',
      revision: 'R01',
      totalSmv: Number(ops.reduce((s, o) => s + o.smv, 0).toFixed(2)),
      operations: ops,
    }
  })

  // 17. Production Orders (30)
  const productionOrders: ProductionOrder[] = salesOrders.map((so, i) => ({
    ...base,
    id: `prd-${i + 1}`,
    refNumber: `PRD-2026-${String(i + 1).padStart(4, '0')}`,
    factoryId: so.factoryId,
    status:
      so.status === 'Completed' ? 'Completed'
        : so.status === 'Partially Shipped' || so.status === 'Ready for Shipment' ? 'Packing'
          : so.status === 'Awaiting Approvals' ? 'Awaiting Approval'
            : so.status === 'Material Planning' ? 'Material Planning'
              : so.status === 'Confirmed' ? 'Ready'
                : so.status,
    orderId: so.id,
    buyerId: so.buyerId,
    styleId: so.styleId,
    bomId: `bom-${(i % billsOfMaterials.length) + 1}`,
    techPackRevision: 'R01',
    matrix: so.matrix,
    plannedCutQty: Math.round(so.totalOrderedQty * 1.03),
    targetGoodQty: so.totalOrderedQty,
    actualCutQty: so.cutQty,
    sewnGoodQty: so.sewnQty,
    reworkQty: Math.round(so.sewnQty * 0.03),
    rejectedQty: Math.round(so.sewnQty * 0.01),
    finishedQty: so.finishedQty,
    plannedStart: addDaysISO(-randInt(5, 35, r)),
    shipmentDeadline: so.shipmentDeadline,
    priority: i < 4 ? 'Urgent' : i < 12 ? 'High' : 'Normal',
    productionManager: pick(SUPERVISORS, r),
    readinessScore: so.status === 'Awaiting Approvals' ? 62 : so.status === 'Material Planning' ? 74 : 100,
  }))

  // 18. Fabrics (24) & Fabric Rolls (96) & Shade Lots (18)
  const fabrics: FabricItem[] = Array.from({ length: 24 }, (_, i) => {
    const col = COLOUR_PALETTE[i % COLOUR_PALETTE.length]
    const totalLengthM = randInt(1800, 5200, r)
    const gsm = [165, 180, 190, 210, 220, 260, 300, 320][i % 8]
    const widthCm = [150, 160, 165, 180][i % 4]
    const reserved = Math.round(totalLengthM * (0.2 + r() * 0.35))
    return {
      ...base,
      id: `fab-${i + 1}`,
      refNumber: `FAB-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-1',
      status: 'Active',
      name: `${['Single Jersey', 'Combed Pique', 'Cotton Fleece', 'Cotton Elastane', 'French Terry', 'Interlock'][i % 6]} ${gsm} GSM`,
      fabricType: ['Single Jersey', 'Pique', 'Fleece', 'Jersey Elastane', 'French Terry', 'Interlock'][i % 6],
      composition: i % 3 === 0 ? '100% Combed Cotton' : i % 3 === 1 ? '80% Cotton / 20% Polyester' : '95% Cotton / 5% Elastane',
      gsm,
      widthCm,
      colour: col.name,
      colourHex: col.hex,
      supplierId: suppliers[i % 10].id,
      totalLengthM,
      totalWeightKg: estimateFabricWeightKg(totalLengthM, widthCm, gsm),
      reservedLengthM: reserved,
      availableLengthM: totalLengthM - reserved,
      ratePerMtrPaise: 12500 + (gsm - 160) * 45,
      warehouse: i % 2 === 0 ? 'Tiruppur Fabric Store A' : 'Tiruppur Fabric Store B',
      qualityStatus: i === 5 || i === 14 ? 'Quality Hold' : i === 9 ? 'Inspection Pending' : 'Accepted',
    }
  })

  const fabricRolls: FabricRoll[] = Array.from({ length: 96 }, (_, i) => {
    const fab = fabrics[i % fabrics.length]
    const lengthM = randInt(80, 165, r)
    const isHold = i % 17 === 0
    return {
      ...base,
      id: `rol-${i + 1}`,
      refNumber: `ROL-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-1',
      status: isHold ? 'Quality Hold' : i % 5 === 0 ? 'Reserved' : 'Available',
      fabricId: fab.id,
      supplierId: fab.supplierId,
      colour: fab.colour,
      colourHex: fab.colourHex,
      shadeLot: `SHD-${String((i % 12) + 1).padStart(3, '0')}`,
      gsm: fab.gsm,
      widthCm: fab.widthCm,
      measuredLengthM: lengthM,
      measuredWeightKg: Number((estimateFabricWeightKg(lengthM, fab.widthCm, fab.gsm) * (0.97 + r() * 0.06)).toFixed(2)),
      warehouse: fab.warehouse,
      qualityStatus: isHold ? 'Quality Hold' : i % 13 === 0 ? 'Inspection Pending' : 'Accepted',
      relaxationStatus: i % 4 === 0 ? 'Pending' : i % 3 === 0 ? 'In Relaxation' : 'Cleared',
      reservedOrderId: i % 5 === 0 ? salesOrders[i % salesOrders.length].id : undefined,
      consumedLengthM: i % 6 === 0 ? randInt(20, 60, r) : 0,
    }
  })

  const shadeLots: ShadeLot[] = Array.from({ length: 18 }, (_, i) => {
    const style = styles[i % styles.length]
    const cw = style.colourways[i % style.colourways.length]
    return {
      ...base,
      id: `shd-${i + 1}`,
      refNumber: `SHD-${String(i + 1).padStart(3, '0')}`,
      factoryId: 'fac-1',
      status: i < 14 ? 'Approved' : 'Pending',
      buyerId: style.buyerId,
      styleId: style.id,
      colour: cw.name,
      colourHex: cw.hex,
      swatchRef: `SW-${2026}-${100 + i}`,
      rollCount: randInt(4, 12, r),
      decision: i < 12 ? 'Approved' : i < 15 ? 'Conditionally Approved' : 'Pending',
      notes: 'Visual reference only — not a laboratory measurement.',
    }
  })

  // 19. Trims (40)
  const trimCats = ['Sewing Thread', 'Buttons', 'Zippers', 'Elastic', 'Size Labels', 'Main Labels', 'Care Labels', 'Hang Tags', 'Packing Bags', 'Cartons']
  const trims: TrimItem[] = Array.from({ length: 40 }, (_, i) => {
    const cat = trimCats[i % trimCats.length]
    const col = COLOUR_PALETTE[i % COLOUR_PALETTE.length]
    const avail = randInt(300, 12000, r)
    const min = randInt(500, 2000, r)
    return {
      ...base,
      id: `trm-${i + 1}`,
      refNumber: `TRM-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-1',
      status: avail < min ? 'Low Stock' : 'Active',
      name: `${cat} — ${col.name} (${i + 1})`,
      category: cat,
      colour: col.name,
      size: cat === 'Cartons' ? '60x40x30 cm' : cat === 'Buttons' ? '18L' : 'Standard',
      buyerArtworkRef: cat.includes('Label') || cat === 'Hang Tags' ? `ART-${100 + i}` : undefined,
      supplierId: suppliers[(i + 3) % suppliers.length].id,
      batch: `TB-${2026}-${i + 1}`,
      purchaseUnit: cat === 'Sewing Thread' ? 'Box' : cat === 'Cartons' ? 'Bundle' : 'Pack',
      stockUnit: cat === 'Sewing Thread' ? 'Cones' : 'Pcs',
      conversionFactor: cat === 'Sewing Thread' ? 12 : 100,
      availableStock: avail,
      reservedStock: Math.round(avail * 0.25),
      minimumStock: min,
      ratePaise: cat === 'Cartons' ? 8500 : cat === 'Sewing Thread' ? 7800 : randInt(120, 1200, r),
      warehouse: 'Central Trim Store',
    }
  })

  // 20. Material Movements (60)
  const movementTypes: MaterialMovement['movementType'][] = ['Opening Stock', 'Purchase Receipt', 'Reservation', 'Cutting Issue', 'Actual Consumption', 'Material Return']
  const materialMovements: MaterialMovement[] = Array.from({ length: 60 }, (_, i) => {
    const isFab = i % 2 === 0
    const fab = fabrics[i % fabrics.length]
    const trm = trims[i % trims.length]
    return {
      ...base,
      id: `mov-${i + 1}`,
      refNumber: `MOV-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-1',
      status: 'Posted',
      movementType: movementTypes[i % movementTypes.length],
      materialType: isFab ? 'Fabric' : 'Trim',
      materialId: isFab ? fab.id : trm.id,
      materialName: isFab ? fab.name : trm.name,
      orderId: salesOrders[i % salesOrders.length].id,
      lotRef: isFab ? `SHD-${String((i % 12) + 1).padStart(3, '0')}` : trm.batch,
      quantity: isFab ? randInt(120, 650, r) : randInt(50, 800, r),
      unit: isFab ? 'm' : trm.stockUnit,
      warehouse: isFab ? fab.warehouse : trm.warehouse,
      performedBy: 'Storekeeper Team',
      notes: 'Linked to production workflow.',
    }
  })

  // 21. Markers (20), Cutting Orders (24), Cutting Lays (36), Bundles (120)
  const markers: MarkerRecord[] = styles.slice(0, 20).map((style, i) => {
    const markerAreaSqm = Number((6.5 + r() * 3.5).toFixed(2))
    const patternAreaSqm = Number((markerAreaSqm * (0.8 + r() * 0.09)).toFixed(2))
    return {
      ...base,
      id: `mrk-${i + 1}`,
      refNumber: `MRK-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-1',
      status: 'Approved',
      styleId: style.id,
      sizeRatio: '1:2:2:1:1',
      fabricWidthCm: 165,
      markerLengthM: Number((markerAreaSqm / 1.65).toFixed(2)),
      piecesPerMarker: 7,
      estConsumptionPerGarmentM: Number(((markerAreaSqm / 1.65) / 7).toFixed(2)),
      markerAreaSqm,
      patternAreaSqm,
      efficiencyPct: Number(((patternAreaSqm / markerAreaSqm) * 100).toFixed(1)),
      notes: 'Conceptual planning reference — not automated CAD nesting.',
    }
  })

  const cuttingOrders: CuttingOrder[] = productionOrders.slice(0, 24).map((prd, i) => {
    const so = salesOrders[i]
    const style = styles.find((s) => s.id === so.styleId)!
    return {
      ...base,
      id: `cut-${i + 1}`,
      refNumber: `CUT-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-1',
      status: so.cutQty >= so.totalOrderedQty ? 'Completed' : so.cutQty > 0 ? 'In Cutting' : 'Scheduled',
      productionOrderId: prd.id,
      orderId: so.id,
      styleId: style.id,
      colour: style.colourways[0].name,
      sizeRange: so.sizeRange,
      targetQty: so.totalOrderedQty,
      shadeLot: `SHD-${String((i % 12) + 1).padStart(3, '0')}`,
      markerId: markers[i % markers.length].id,
      allocatedRollIds: [fabricRolls[i % fabricRolls.length].id, fabricRolls[(i + 1) % fabricRolls.length].id],
      plannedLays: randInt(4, 10, r),
      actualCutQty: so.cutQty,
      cuttingTable: `Table ${(i % 6) + 1}`,
      supervisor: pick(SUPERVISORS, r),
      scheduledDate: addDaysISO(-randInt(2, 20, r)),
    }
  })

  const cuttingLays: CuttingLay[] = Array.from({ length: 36 }, (_, i) => {
    const co = cuttingOrders[i % cuttingOrders.length]
    const plyQty = randInt(40, 120, r)
    const cutBySize: Record<string, number> = {}
    let total = 0
    co.sizeRange.forEach((s, si) => {
      const q = Math.round(plyQty * (si === 1 || si === 2 ? 1.5 : 1))
      cutBySize[s] = q
      total += q
    })
    return {
      ...base,
      id: `lay-${i + 1}`,
      refNumber: `LAY-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-1',
      status: 'Completed',
      cuttingOrderId: co.id,
      colour: co.colour,
      shadeLot: co.shadeLot,
      rollRefs: [fabricRolls[i % fabricRolls.length].refNumber],
      markerRef: markers[i % markers.length].refNumber,
      plyQty,
      sizeRatio: '1:1.5:1.5:1:1',
      fabricConsumedM: Number((total * 0.78).toFixed(1)),
      cutBySize,
      totalCutSets: total,
      damagedPanels: randInt(0, 6, r),
      unusedReturnM: Number((r() * 14).toFixed(1)),
      wasteM: Number((total * 0.03).toFixed(1)),
      supervisor: co.supervisor,
      layDate: addDaysISO(-randInt(1, 18, r)),
    }
  })

  // 22. Sewing Lines (16)
  const sewingLines: SewingLine[] = Array.from({ length: 16 }, (_, i) => {
    const so = salesOrders[i % 16]
    const style = styles.find((s) => s.id === so.styleId)!
    const operators = randInt(24, 34, r)
    const target = Math.round((operators * 480 * 0.68) / style.smv)
    const actual = Math.round(target * (0.72 + r() * 0.34))
    const eff = Number(((actual * style.smv) / (operators * 480) * 100).toFixed(1))
    return {
      ...base,
      id: `lin-${i + 1}`,
      refNumber: `LIN-${String(i + 1).padStart(4, '0')}`,
      factoryId: i < 8 ? 'fac-2' : 'fac-3',
      status: i === 13 ? 'Maintenance' : i === 7 ? 'Setup' : 'Running',
      name: `Line ${String(i + 1).padStart(2, '0')} (${i < 8 ? 'Palladam' : 'Coimbatore'})`,
      department: i < 8 ? 'Sewing Floor A' : 'Sewing Floor B',
      machineCount: operators + 6,
      availableOperators: operators,
      supervisor: pick(SUPERVISORS, r),
      eligibleCategories: [style.category],
      capacityMinutesPerDay: operators * 480,
      assignedOrderId: so.id,
      assignedStyleId: style.id,
      targetOutputPerDay: target,
      actualOutputToday: i === 13 ? 0 : actual,
      efficiencyPct: i === 13 ? 0 : Math.min(98, eff),
      bottleneckOp: eff < 62 ? 'Neck Rib Attachment' : undefined,
      downtimeMinutes: i === 13 ? 240 : randInt(0, 35, r),
    }
  })

  // 23. Garment Bundles (120)
  const bundleStatuses = ['Ready for Sewing', 'Issued to Line', 'In Sewing', 'Completed', 'Cutting Inspection', 'Quality Hold']
  const garmentBundles: GarmentBundle[] = Array.from({ length: 120 }, (_, i) => {
    const lay = cuttingLays[i % cuttingLays.length]
    const co = cuttingOrders.find((c) => c.id === lay.cuttingOrderId)!
    const size = co.sizeRange[i % co.sizeRange.length]
    const colObj = COLOUR_PALETTE.find((c) => c.name === co.colour) ?? COLOUR_PALETTE[0]
    const status = bundleStatuses[i % bundleStatuses.length]
    return {
      ...base,
      id: `bdl-${i + 1}`,
      refNumber: `BDL-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: status === 'Cutting Inspection' ? 'fac-1' : 'fac-2',
      status,
      productionOrderId: co.productionOrderId,
      orderId: co.orderId,
      styleId: co.styleId,
      cuttingLayId: lay.id,
      colour: co.colour,
      colourHex: colObj.hex,
      size,
      shadeLot: co.shadeLot,
      designation: 'Complete Cut Set',
      quantity: randInt(25, 60, r),
      currentOperation: status === 'Completed' ? 'End-Line Passed' : status === 'In Sewing' ? 'Sleeve Attachment' : 'Bundle Ready',
      location: status === 'Cutting Inspection' ? 'Cutting Table 2' : sewingLines[i % sewingLines.length].name,
      assignedLineId: sewingLines[i % sewingLines.length].id,
    }
  })

  // 24. Hourly Production (120)
  const hourSlots = ['09:00–10:00', '10:00–11:00', '11:00–12:00', '12:00–13:00', '14:00–15:00', '15:00–16:00', '16:00–17:00', '17:00–18:00']
  const hourlyProduction: HourlyProduction[] = Array.from({ length: 120 }, (_, i) => {
    const line = sewingLines[i % 12]
    const so = salesOrders.find((o) => o.id === line.assignedOrderId) ?? salesOrders[0]
    const style = styles.find((s) => s.id === so.styleId)!
    const target = Math.max(25, Math.round(line.targetOutputPerDay / 8))
    const good = Math.round(target * (0.78 + r() * 0.28))
    const rework = randInt(0, 5, r)
    const rejected = randInt(0, 2, r)
    return {
      ...base,
      id: `hrp-${i + 1}`,
      refNumber: `HRP-${String(i + 1).padStart(4, '0')}`,
      factoryId: line.factoryId,
      status: 'Posted',
      lineId: line.id,
      productionOrderId: productionOrders.find((p) => p.orderId === so.id)?.id ?? 'prd-1',
      orderId: so.id,
      styleId: style.id,
      colour: so.colourways[0],
      size: so.sizeRange[i % so.sizeRange.length],
      bundleRef: garmentBundles[i % garmentBundles.length].refNumber,
      productionDate: addDaysISO(-Math.floor(i / 24)),
      shift: 'General (09:00–18:00)',
      hourSlot: hourSlots[i % hourSlots.length],
      activeOperators: line.availableOperators,
      targetQty: target,
      grossQty: good + rework + rejected,
      goodQty: good,
      reworkQty: rework,
      rejectedQty: rejected,
      downtimeMinutes: i % 10 === 0 ? 12 : 0,
      supervisor: line.supervisor,
      smv: style.smv,
    }
  })

  // 25. Job Work Orders (20)
  const jwTypes: JobWorkOrder['type'][] = ['Printing', 'Embroidery', 'Garment Washing', 'Decorative Application']
  const jobWorkOrders: JobWorkOrder[] = Array.from({ length: 20 }, (_, i) => {
    const so = salesOrders[i % salesOrders.length]
    const issued = randInt(300, 900, r)
    const acc = i < 12 ? Math.round(issued * 0.94) : Math.round(issued * 0.4)
    const rej = i < 12 ? randInt(0, 8, r) : 0
    return {
      ...base,
      id: `jw-${i + 1}`,
      refNumber: `JW-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-3',
      status: i < 12 ? 'Completed' : 'In Progress',
      type: jwTypes[i % jwTypes.length],
      productionOrderId: productionOrders[i % productionOrders.length].id,
      orderId: so.id,
      styleId: so.styleId,
      colour: so.colourways[0],
      vendorId: suppliers[8 + (i % 3)].id,
      artworkRef: `ART-${200 + i}`,
      issuedQty: issued,
      returnedAcceptedQty: acc,
      returnedRejectedQty: rej,
      returnedPendingQty: Math.max(0, issued - acc - rej),
      ratePerPiecePaise: randInt(1200, 4800, r),
      dispatchDate: addDaysISO(-randInt(6, 22, r)),
      expectedReturnDate: addDaysISO(randInt(-2, 10, r)),
      notes: 'Outsourced job work demonstration record.',
    }
  })

  // 26. Finishing Records (36)
  const finStages: FinishingRecord['stage'][] = ['Thread Trimming', 'Visual Review', 'Finishing', 'Ironing', 'Folding', 'Tagging']
  const finishingRecords: FinishingRecord[] = Array.from({ length: 36 }, (_, i) => {
    const so = salesOrders[i % 18]
    const inp = randInt(120, 400, r)
    const rework = randInt(0, 12, r)
    const rejected = randInt(0, 4, r)
    return {
      ...base,
      id: `fin-${i + 1}`,
      refNumber: `FIN-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-4',
      status: 'Completed',
      productionOrderId: productionOrders[i % 18].id,
      orderId: so.id,
      styleId: so.styleId,
      colour: so.colourways[0],
      size: so.sizeRange[i % so.sizeRange.length],
      stage: finStages[i % finStages.length],
      team: `Finishing Team ${(i % 4) + 1}`,
      inputQty: inp,
      goodQty: inp - rework - rejected,
      reworkQty: rework,
      rejectedQty: rejected,
      completionDate: addDaysISO(-randInt(0, 15, r)),
      notes: 'Stage output reconciled.',
    }
  })

  // 27. Quality Inspections (60)
  const qcStages: QualityInspection['stage'][] = ['Incoming Fabric', 'Incoming Trim', 'Cutting', 'Inline', 'End-Line', 'Final']
  const defectNames = ['Open Seam', 'Skipped Stitch', 'Uneven Seam', 'Stain', 'Measurement Variation', 'Incorrect Label']
  const qualityInspections: QualityInspection[] = Array.from({ length: 60 }, (_, i) => {
    const so = salesOrders[i % salesOrders.length]
    const inspected = randInt(40, 125, r)
    const defective = i % 7 === 0 ? randInt(5, 11, r) : randInt(0, 3, r)
    const totalDefects = defective + (defective > 0 ? randInt(0, 3, r) : 0)
    const decision: QualityInspection['decision'] =
      defective >= 7 ? 'Quality Hold' : defective >= 5 ? 'Rework Required' : defective >= 3 ? 'Conditional Acceptance' : 'Passed'
    return {
      ...base,
      id: `qc-${i + 1}`,
      refNumber: `QC-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-4',
      status: decision,
      stage: qcStages[i % qcStages.length],
      orderId: so.id,
      productionOrderId: productionOrders[i % productionOrders.length].id,
      styleId: so.styleId,
      lineId: sewingLines[i % sewingLines.length].id,
      colour: so.colourways[0],
      size: so.sizeRange[0],
      lotQty: so.totalOrderedQty,
      inspectedUnits: inspected,
      defectiveUnits: defective,
      totalDefects,
      defectCategories: defective > 0 ? [{ name: pick(defectNames, r), count: totalDefects }] : [],
      decision,
      inspector: pick(INSPECTORS, r),
      inspectionDate: addDaysISO(-randInt(0, 20, r)),
      correctiveAction: decision === 'Passed' ? 'No action needed' : 'Line supervisor notified for seam check.',
    }
  })

  // 28. Measurement Inspections (30)
  const measurementInspections: MeasurementInspection[] = Array.from({ length: 30 }, (_, i) => {
    const so = salesOrders[i % 15]
    const target = i % 2 === 0 ? 52 : 71
    const variance = Number(((r() - 0.5) * 2.2).toFixed(1))
    const actual = Number((target + variance).toFixed(1))
    const tol = 1.0
    return {
      ...base,
      id: `min-${i + 1}`,
      refNumber: `MIN-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-4',
      status: Math.abs(variance) <= tol ? 'Passed' : 'Failed',
      orderId: so.id,
      styleId: so.styleId,
      size: 'M',
      techPackRevision: 'R01',
      point: i % 2 === 0 ? 'Chest (Half)' : 'Body Length (HPS)',
      targetValue: target,
      actualValue: actual,
      tolerance: tol,
      unit: 'cm',
      passed: Math.abs(variance) <= tol,
      inspector: pick(INSPECTORS, r),
      inspectionDate: addDaysISO(-randInt(0, 14, r)),
    }
  })

  // 29. Rework Records (24)
  const reworkRecords: ReworkRecord[] = Array.from({ length: 24 }, (_, i) => {
    const so = salesOrders[i % 20]
    const affected = randInt(8, 36, r)
    const recovered = i < 16 ? Math.round(affected * 0.8) : 0
    return {
      ...base,
      id: `rwk-${i + 1}`,
      refNumber: `RWK-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-4',
      status: i < 14 ? 'Closed' : 'Open',
      productionOrderId: productionOrders[i % 20].id,
      orderId: so.id,
      styleId: so.styleId,
      colour: so.colourways[0],
      size: so.sizeRange[0],
      bundleRef: garmentBundles[i % garmentBundles.length].refNumber,
      affectedQty: affected,
      recoveredQty: recovered,
      rejectedQty: i < 14 ? affected - recovered : 0,
      reason: pick(defectNames, r),
      disposition: i % 6 === 0 ? 'Quality Hold' : i % 8 === 0 ? 'Reject' : 'Rework',
      department: 'Sewing Floor A',
      targetDate: addDaysISO(randInt(-2, 7, r)),
      costImpactPaise: affected * 1800,
    }
  })

  // 30. Buyer Complaints (8)
  const buyerComplaints: BuyerComplaint[] = Array.from({ length: 8 }, (_, i) => {
    const so = salesOrders[i]
    return {
      ...base,
      id: `cmp-${i + 1}`,
      refNumber: `CMP-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: so.factoryId,
      status: i < 5 ? 'Resolved' : 'Under Investigation',
      buyerId: so.buyerId,
      orderId: so.id,
      styleId: so.styleId,
      issue: pick(['Carton barcode label peel', 'Minor shade variation on sleeve rib', 'Size sticker mismatch on 2 pcs'], r),
      affectedQty: randInt(4, 24, r),
      manager: so.merchandiser,
      investigationNotes: 'Root cause reviewed with packing & QA team.',
      correctiveAction: 'Added dual-check barcode step prior to carton seal.',
      reportedDate: addDaysISO(-randInt(4, 30, r)),
    }
  })

  // 31. Finished Goods (60)
  const finishedGoods: FinishedGoodsRecord[] = []
  for (const so of salesOrders.slice(0, 15)) {
    const style = styles.find((s) => s.id === so.styleId)!
    for (const cw of style.colourways.slice(0, 2)) {
      for (const sz of so.sizeRange.slice(0, 2)) {
        const acc = Math.max(40, Math.round((so.finishedQty || so.totalOrderedQty * 0.4) / 4))
        const packed = Math.min(acc, Math.round(acc * 0.65))
        const shipped = so.status === 'Completed' ? packed : Math.round(packed * 0.4)
        finishedGoods.push({
          ...base,
          id: `fg-${finishedGoods.length + 1}`,
          refNumber: `FG-${String(finishedGoods.length + 1).padStart(4, '0')}`,
          factoryId: 'fac-5',
          status: 'Active',
          skuCode: buildSkuCode(style.refNumber, cw.name, sz),
          styleId: style.id,
          buyerId: so.buyerId,
          orderId: so.id,
          colour: cw.name,
          colourHex: cw.hex,
          size: sz,
          acceptedQty: acc,
          availableQty: Math.max(0, acc - packed),
          reservedQty: Math.round((acc - packed) * 0.3),
          packedQty: packed,
          shippedQty: shipped,
          storageLocation: `Rack ${String.fromCharCode(65 + (finishedGoods.length % 6))}-${(finishedGoods.length % 12) + 1}`,
          qualityStatus: 'Accepted',
        })
      }
    }
  }

  // 32. Cartons (60)
  const cartons: CartonRecord[] = Array.from({ length: 60 }, (_, i) => {
    const so = salesOrders[i % 18]
    const style = styles.find((s) => s.id === so.styleId)!
    const items = [
      { skuCode: buildSkuCode(style.refNumber, so.colourways[0], so.sizeRange[0] ?? 'S'), colour: so.colourways[0], size: so.sizeRange[0] ?? 'S', qty: 3 },
      { skuCode: buildSkuCode(style.refNumber, so.colourways[0], so.sizeRange[1] ?? 'M'), colour: so.colourways[0], size: so.sizeRange[1] ?? 'M', qty: 3 },
      { skuCode: buildSkuCode(style.refNumber, so.colourways[0], so.sizeRange[2] ?? 'L'), colour: so.colourways[0], size: so.sizeRange[2] ?? 'L', qty: 3 },
      { skuCode: buildSkuCode(style.refNumber, so.colourways[0], so.sizeRange[3] ?? 'XL'), colour: so.colourways[0], size: so.sizeRange[3] ?? 'XL', qty: 3 },
    ]
    return {
      ...base,
      id: `ctn-${i + 1}`,
      refNumber: `CTN-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-4',
      status: i < 36 ? 'Dispatched' : i < 48 ? 'Approved' : 'Packed',
      buyerId: so.buyerId,
      orderId: so.id,
      styleId: so.styleId,
      packingType: 'Ratio Packing',
      items,
      totalPieces: 12,
      netWeightKg: Number((3.4 + r() * 1.2).toFixed(2)),
      grossWeightKg: Number((4.1 + r() * 1.3).toFixed(2)),
      dimensionsCm: '60×40×30',
      packingDate: addDaysISO(-randInt(1, 20, r)),
      packedBy: 'Packing Team A',
      shipmentId: i < 36 ? `shp-${(i % 12) + 1}` : undefined,
    }
  })

  // 33. Shipments (18)
  const shipments: ShipmentRecord[] = Array.from({ length: 18 }, (_, i) => {
    const so = salesOrders[i]
    const buyer = buyers.find((b) => b.id === so.buyerId)!
    const shpCartons = cartons.filter((c) => c.shipmentId === `shp-${i + 1}`)
    const pcs = shpCartons.reduce((s, c) => s + c.totalPieces, 0) || randInt(240, 960, r)
    return {
      ...base,
      id: `shp-${i + 1}`,
      refNumber: `SHP-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-5',
      status: i < 10 ? 'Delivered — Manually Recorded' : i < 14 ? 'Dispatch Recorded' : 'Ready',
      buyerId: buyer.id,
      orderIds: [so.id],
      destination: `${buyer.city}, ${buyer.country}`,
      plannedDate: addDaysISO(i < 10 ? -randInt(4, 25, r) : randInt(2, 21, r)),
      cartonIds: shpCartons.map((c) => c.id),
      totalPieces: pcs,
      netWeightKg: Number((pcs * 0.28).toFixed(1)),
      grossWeightKg: Number((pcs * 0.34).toFixed(1)),
      transportMode: buyer.country === 'India' ? 'Road' : 'Sea Freight',
      transporter: pick(['BlueLine Logistics (Demo)', 'Deccan Freight Carriers (Demo)', 'Oceanic Shipping Co. (Demo)'], r),
      freightEstimatePaise: randInt(1200000, 4800000, r),
      coordinator: 'Balasubramanian N.',
      docRefs: `PL-2026-${String(i + 1).padStart(4, '0')}`,
      notes: 'Portfolio demonstration shipment — no live freight booking.',
    }
  })

  // 34. Sales Returns (6)
  const salesReturns: SalesReturn[] = Array.from({ length: 6 }, (_, i) => {
    const shp = shipments[i]
    const so = salesOrders[i]
    return {
      ...base,
      id: `sr-${i + 1}`,
      refNumber: `SR-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-5',
      status: i < 4 ? 'Completed' : 'Pending Inspection',
      buyerId: shp.buyerId,
      shipmentId: shp.id,
      orderId: so.id,
      styleId: so.styleId,
      colour: so.colourways[0],
      size: so.sizeRange[0],
      returnedQty: randInt(4, 18, r),
      reason: pick(['Transit carton dampness', 'Wrong size assortment in 1 carton', 'Minor label stitching issue'], r),
      disposition: i < 4 ? 'Restock' : 'Pending Inspection',
      adjustmentPaise: randInt(150000, 650000, r),
      returnDate: addDaysISO(-randInt(2, 20, r)),
    }
  })

  // 35. Purchase Orders (28) & GRNs (22)
  const purchaseOrders: PurchaseOrder[] = Array.from({ length: 28 }, (_, i) => {
    const isFab = i % 2 === 0
    const fab = fabrics[i % fabrics.length]
    const trm = trims[i % trims.length]
    const qty = isFab ? randInt(400, 1400, r) : randInt(500, 4000, r)
    const rate = isFab ? fab.ratePerMtrPaise : trm.ratePaise
    const subtotal = qty * rate
    const tax = Math.round(subtotal * 0.05)
    const status = i < 16 ? 'Received' : i < 22 ? 'Partially Received' : 'Approved'
    return {
      ...base,
      id: `po-${i + 1}`,
      refNumber: `PO-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-1',
      status,
      supplierId: isFab ? fab.supplierId : trm.supplierId,
      orderId: salesOrders[i % salesOrders.length].id,
      materialName: isFab ? fab.name : trm.name,
      materialType: isFab ? 'Fabric' : 'Trim',
      colourOrSpec: isFab ? fab.colour : trm.size,
      quantity: qty,
      receivedQty: status === 'Received' ? qty : status === 'Partially Received' ? Math.round(qty * 0.6) : 0,
      unit: isFab ? 'm' : trm.stockUnit,
      ratePaise: rate,
      discountPct: 0,
      taxPct: 5,
      totalPaise: subtotal + tax,
      deliveryDate: addDaysISO(status === 'Received' ? -randInt(2, 18, r) : randInt(4, 20, r)),
      warehouse: isFab ? fab.warehouse : trm.warehouse,
    }
  })

  const goodsReceipts: GoodsReceipt[] = purchaseOrders.slice(0, 22).map((po, i) => {
    const rej = randInt(0, Math.round(po.receivedQty * 0.02), r)
    return {
      ...base,
      id: `grn-${i + 1}`,
      refNumber: `GRN-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-1',
      status: rej > 0 ? 'Accepted with Variance' : 'Accepted',
      purchaseOrderId: po.id,
      supplierId: po.supplierId,
      materialName: po.materialName,
      lotRef: `LOT-${2026}-${100 + i}`,
      orderedQty: po.quantity,
      receivedQty: po.receivedQty,
      acceptedQty: Math.max(0, po.receivedQty - rej),
      rejectedQty: rej,
      unit: po.unit,
      warehouse: po.warehouse,
      receivedBy: 'Storekeeper Team',
      receiptDate: addDaysISO(-randInt(1, 20, r)),
    }
  })

  // 36. Employees (48), Attendance (72), Piece Rates (36)
  const desigs = [
    ['Sewing Operator', 'Sewing Floor A', 'Piece-Rate', 1650000],
    ['Cutting Operator', 'Cutting', 'Permanent', 2100000],
    ['Quality Inspector', 'Quality Assurance', 'Permanent', 2450000],
    ['Finishing Operator', 'Finishing', 'Contract', 1450000],
    ['Sewing Line Supervisor', 'Sewing Floor B', 'Permanent', 3400000],
    ['Merchandiser', 'Merchandising', 'Permanent', 4800000],
  ] as const
  const employees: Employee[] = Array.from({ length: 48 }, (_, i) => {
    const d = desigs[i < 24 ? 0 : i < 30 ? 1 : i < 36 ? 2 : i < 42 ? 3 : i < 45 ? 4 : 5]
    return {
      ...base,
      id: `emp-${i + 1}`,
      refNumber: `EMP-${String(i + 1).padStart(4, '0')}`,
      factoryId: i % 2 === 0 ? 'fac-2' : 'fac-3',
      status: 'Active',
      name: `${OPERATOR_NAMES[i % OPERATOR_NAMES.length]}${i >= 24 ? ` (${Math.floor(i / 24) + 1})` : ''}`,
      department: d[1],
      designation: d[0],
      employmentType: d[2],
      phone: `+91 97XXX XX${String(100 + i)}`,
      joiningDate: addDaysISO(-randInt(180, 1400, r)),
      supervisor: pick(SUPERVISORS, r),
      skills: d[0] === 'Sewing Operator' ? ['Overlock', 'Single Needle', 'Flatlock'].slice(0, randInt(1, 3, r)) : [d[0]],
      eligibleMachines: d[0] === 'Sewing Operator' ? ['Overlock', 'Single Needle Lockstitch'] : [],
      monthlySalaryPaise: d[3],
      pieceRateEligible: d[2] === 'Piece-Rate',
    }
  })

  const attendance: AttendanceRecord[] = Array.from({ length: 72 }, (_, i) => {
    const emp = employees[i % employees.length]
    const absent = i % 15 === 0
    return {
      ...base,
      id: `att-${i + 1}`,
      refNumber: `ATT-${String(i + 1).padStart(4, '0')}`,
      factoryId: emp.factoryId,
      status: absent ? 'Absent' : i % 12 === 0 ? 'Late' : 'Present',
      employeeId: emp.id,
      date: addDaysISO(-Math.floor(i / 24)),
      shift: 'General (09:00–18:00)',
      checkIn: absent ? '—' : i % 12 === 0 ? '09:18' : '08:56',
      checkOut: absent ? '—' : '18:04',
      breakMinutes: 60,
      workingHours: absent ? 0 : 8,
      remarks: absent ? 'Planned personal leave (demo)' : '',
    }
  })

  const pieceRateRecords: PieceRateRecord[] = Array.from({ length: 36 }, (_, i) => {
    const emp = employees[i % 24]
    const qty = randInt(40, 140, r)
    const rate = randInt(450, 1200, r)
    return {
      ...base,
      id: `pr-${i + 1}`,
      refNumber: `PR-${String(i + 1).padStart(4, '0')}`,
      factoryId: emp.factoryId,
      status: i < 24 ? 'Approved' : 'Pending Approval',
      employeeId: emp.id,
      productionOrderId: productionOrders[i % productionOrders.length].id,
      operation: pick(['Shoulder Joining', 'Neck Rib Attachment', 'Sleeve Attachment', 'Side Seam Closing', 'Hemming'], r),
      quantity: qty,
      unitRatePaise: rate,
      amountPaise: qty * rate,
      date: addDaysISO(-randInt(0, 10, r)),
    }
  })

  // 37. Machines (48) & Maintenance (20)
  const machCats: MachineAsset['category'][] = [
    'Single Needle Lockstitch', 'Overlock', 'Flatlock', 'Coverstitch',
    'Buttonhole', 'Button Attachment', 'Cutting Equipment', 'Pressing Equipment',
  ]
  const machines: MachineAsset[] = Array.from({ length: 48 }, (_, i) => ({
    ...base,
    id: `mch-${i + 1}`,
    refNumber: `MCH-${String(i + 1).padStart(4, '0')}`,
    factoryId: i < 24 ? 'fac-2' : 'fac-3',
    status: i === 13 || i === 31 ? 'Under Maintenance' : 'Operational',
    category: machCats[i % machCats.length],
    lineId: sewingLines[i % sewingLines.length].id,
    manufacturer: pick(['Juki (Demo)', 'Brother (Demo)', 'Pegasus (Demo)', 'Siruba (Demo)', 'Eastman (Demo)'], r),
    assetRef: `AST-LEO-${2000 + i}`,
    lastMaintenance: addDaysISO(-randInt(15, 75, r)),
    nextMaintenance: addDaysISO(randInt(-3, 30, r)),
    downtimeHoursMonth: i === 13 ? 14 : Number((r() * 4).toFixed(1)),
  }))

  const maintenanceRecords: MaintenanceRecord[] = Array.from({ length: 20 }, (_, i) => ({
    ...base,
    id: `mnt-${i + 1}`,
    refNumber: `MNT-${String(i + 1).padStart(4, '0')}`,
    factoryId: machines[i].factoryId,
    status: i < 14 ? 'Completed' : 'Scheduled',
    machineId: machines[i].id,
    type: i % 3 === 0 ? 'Breakdown' : 'Preventive',
    issue: i % 3 === 0 ? 'Thread trimmer tension misalignment' : 'Routine lubrication & belt check',
    technician: pick(['Senthil M.', 'Kannan R.', 'Vijay P.'], r),
    scheduledDate: addDaysISO(i < 14 ? -randInt(2, 20, r) : randInt(2, 14, r)),
    costPaise: randInt(120000, 950000, r),
    notes: 'Local maintenance record — no equipment integration.',
  }))

  // 38. Invoices (24), Customer Payments (20), Supplier Bills (20), Expenses (40)
  const invoices: Invoice[] = Array.from({ length: 24 }, (_, i) => {
    const so = salesOrders[i % salesOrders.length]
    const qty = Math.max(100, so.dispatchedQty || Math.round(so.totalOrderedQty * 0.5))
    const totals = calculateInvoiceTotals({
      quantity: qty,
      unitPricePaise: so.unitPricePaise,
      freightPaise: 250000,
      packingPaise: 120000,
      taxPct: 5,
    })
    const status = i < 12 ? 'Paid' : i < 17 ? 'Partially Paid' : i < 20 ? 'Overdue' : 'Issued'
    const paidPaise = status === 'Paid' ? totals.totalPaise : status === 'Partially Paid' ? Math.round(totals.totalPaise * 0.5) : 0
    return {
      ...base,
      id: `inv-${i + 1}`,
      refNumber: `INV-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-5',
      status,
      buyerId: so.buyerId,
      orderId: so.id,
      shipmentId: shipments[i % shipments.length].id,
      styleId: so.styleId,
      quantity: qty,
      unitPricePaise: so.unitPricePaise,
      currency: 'INR',
      exchangeRate: 1,
      subtotalPaise: totals.subtotalPaise,
      discountPaise: 0,
      freightPaise: 250000,
      packingPaise: 120000,
      taxPct: 5,
      taxPaise: totals.taxPaise,
      totalPaise: totals.totalPaise,
      paidPaise,
      invoiceDate: addDaysISO(-randInt(4, 50, r)),
      dueDate: addDaysISO(status === 'Overdue' ? -randInt(3, 18, r) : randInt(5, 35, r)),
    }
  })

  const customerPayments: CustomerPayment[] = invoices.filter((inv) => inv.paidPaise > 0).map((inv, i) => ({
    ...base,
    id: `pay-${i + 1}`,
    refNumber: `REC-2026-${String(i + 1).padStart(4, '0')}`,
    factoryId: 'fac-3',
    status: 'Recorded',
    buyerId: inv.buyerId,
    invoiceId: inv.id,
    orderId: inv.orderId,
    amountPaise: inv.paidPaise,
    currency: 'INR',
    method: i % 3 === 0 ? 'LC Reference (Demo)' : 'Bank Transfer (Demo)',
    paymentRef: `DEMO-UTR-${900100 + i}`,
    paymentDate: addDaysISO(-randInt(1, 25, r)),
    notes: 'Demonstration receipt — no real bank transaction.',
  }))

  const supplierBills: SupplierBill[] = purchaseOrders.slice(0, 20).map((po, i) => {
    const status = i < 11 ? 'Paid' : i < 15 ? 'Partially Paid' : 'Pending'
    return {
      ...base,
      id: `sb-${i + 1}`,
      refNumber: `BILL-2026-${String(i + 1).padStart(4, '0')}`,
      factoryId: 'fac-1',
      status,
      supplierId: po.supplierId,
      purchaseOrderId: po.id,
      materialName: po.materialName,
      quantity: po.quantity,
      totalPaise: po.totalPaise,
      paidPaise: status === 'Paid' ? po.totalPaise : status === 'Partially Paid' ? Math.round(po.totalPaise * 0.45) : 0,
      billDate: addDaysISO(-randInt(5, 40, r)),
      dueDate: addDaysISO(randInt(-5, 25, r)),
    }
  })

  const expCats: ExpenseRecord['category'][] = [
    'Factory Rent', 'Electricity', 'Cutting Labour', 'Sewing Labour', 'Finishing Labour',
    'Machine Maintenance', 'Job Work', 'Quality Control', 'Packing', 'Freight', 'General Overheads',
  ]
  const expenses: ExpenseRecord[] = Array.from({ length: 40 }, (_, i) => ({
    ...base,
    id: `exp-${i + 1}`,
    refNumber: `EXP-2026-${String(i + 1).padStart(4, '0')}`,
    factoryId: factories[i % factories.length].id,
    status: 'Approved',
    department: departments[i % departments.length].name,
    orderId: i % 2 === 0 ? salesOrders[i % salesOrders.length].id : undefined,
    category: expCats[i % expCats.length],
    description: `${expCats[i % expCats.length]} — monthly allocation (demo)`,
    amountPaise: randInt(1500000, 12500000, r),
    expenseDate: addDaysISO(-randInt(1, 35, r)),
    payee: pick(['TANGEDCO (Demo)', 'Industrial Estate Lessor (Demo)', 'Local Labour Pool (Demo)', 'Logistics Vendor (Demo)'], r),
    paymentStatus: i < 28 ? 'Paid' : 'Pending',
  }))

  // 39. Notifications (24)
  const notifications: NotificationItem[] = [
    { id: 'ntf-1', category: 'Shipment Reminder', title: 'Shipment deadline approaching', message: `${salesOrders[2].refNumber} (${salesOrders[2].buyerPoRef}) is due shortly.`, priority: 'Critical', read: false, linkPath: '/orders', createdAt: now },
    { id: 'ntf-2', category: 'Fabric Shortage', title: 'Fabric rolls on Quality Hold', message: '2 fabric batches are held pending shade/width clearance.', priority: 'High', read: false, linkPath: '/inventory/fabric-rolls', createdAt: now },
    { id: 'ntf-3', category: 'Quality Hold', title: 'End-line inspection hold', message: 'QC-2026-0008 flagged open seam defects requiring rework.', priority: 'High', read: false, linkPath: '/quality/holds', createdAt: now },
    { id: 'ntf-4', category: 'Pending Buyer Approval', title: 'PP sample approvals pending', message: 'Buyer approvals required before releasing 2 orders to cutting.', priority: 'Medium', read: false, linkPath: '/approvals', createdAt: now },
    { id: 'ntf-5', category: 'Machine Maintenance', title: 'Line 14 under maintenance', message: 'Preventive servicing scheduled on flatlock cluster.', priority: 'Medium', read: false, linkPath: '/workforce/maintenance', createdAt: now },
    { id: 'ntf-6', category: 'Outstanding Buyer Invoice', title: 'Overdue commercial invoices', message: '3 demonstration buyer invoices are past due date.', priority: 'High', read: true, linkPath: '/finance/invoices', createdAt: now },
    { id: 'ntf-7', category: 'Line Efficiency Alert', title: 'Bottleneck detected', message: 'Neck Rib Attachment operation running below target rate.', priority: 'Medium', read: false, linkPath: '/sewing/efficiency', createdAt: now },
    { id: 'ntf-8', category: 'Pending Piece-Rate Approval', title: 'Piece-rate entries awaiting sign-off', message: '12 operator piece-rate entries pending supervisor approval.', priority: 'Low', read: true, linkPath: '/workforce/piece-rates', createdAt: now },
  ]

  // 40. Activity Logs (15)
  const activityLogs: ActivityLog[] = [
    { id: 'act-1', timestamp: now, user: 'Karthikeyan Sundaram', factoryId: 'fac-2', module: 'Orders', recordRef: 'SO-2026-0001', action: 'Seeded', summary: 'Initialized interconnected buyer purchase order matrix.' },
    { id: 'act-2', timestamp: now, user: 'Ananya Krishnan', factoryId: 'fac-3', module: 'Styles', recordRef: 'STY-0001', action: 'Approved', summary: 'Technical pack R01 approved for production costing.' },
    { id: 'act-3', timestamp: now, user: 'Murugan K.', factoryId: 'fac-1', module: 'Cutting', recordRef: 'CUT-2026-0001', action: 'Completed', summary: 'Lay sheet reconciled and garment bundles generated.' },
    { id: 'act-4', timestamp: now, user: 'Meenakshi R.', factoryId: 'fac-4', module: 'Quality', recordRef: 'QC-2026-0001', action: 'Inspected', summary: 'Configurable end-line quality inspection recorded.' },
    { id: 'act-5', timestamp: now, user: 'Balasubramanian N.', factoryId: 'fac-5', module: 'Shipments', recordRef: 'SHP-2026-0001', action: 'Dispatched', summary: 'Export cartons allocated and recorded as dispatched.' },
  ]

  // 41. Documents (12)
  const documents: DocumentRecord[] = styles.slice(0, 12).map((s, i) => ({
    ...base,
    id: `doc-${i + 1}`,
    refNumber: `DOC-2026-${String(i + 1).padStart(4, '0')}`,
    factoryId: s.factoryId,
    status: 'Active',
    title: `${s.refNumber} — ${i % 2 === 0 ? 'Technical Pack R01' : 'Approved Cost Sheet'}`,
    category: i % 2 === 0 ? 'Technical Packs' : 'Cost Sheets',
    relatedRef: s.refNumber,
    version: 'R01',
    mimeType: 'application/pdf',
    sizeBytes: randInt(120, 840, r) * 1024,
    description: 'Demonstration local document metadata entry.',
    uploadDate: addDaysISO(-randInt(2, 30, r)),
  }))

  // Quick sanity check so TypeScript keeps helpers used
  void calculateBomRequirements
  void calculateMarginAndMarkup

  // Persist everything inside a single transaction
  await db.transaction('rw', db.tables, async () => {
    await db.factories.bulkPut(factories)
    await db.departments.bulkPut(departments)
    await db.buyers.bulkPut(buyers)
    await db.suppliers.bulkPut(suppliers)
    await db.styles.bulkPut(styles)
    await db.skus.bulkPut(skus)
    await db.enquiries.bulkPut(enquiries)
    await db.technicalPacks.bulkPut(technicalPacks)
    await db.samples.bulkPut(samples)
    await db.buyerApprovals.bulkPut(buyerApprovals)
    await db.billsOfMaterials.bulkPut(billsOfMaterials)
    await db.styleCostings.bulkPut(styleCostings)
    await db.quotations.bulkPut(quotations)
    await db.salesOrders.bulkPut(salesOrders)
    await db.timeActionMilestones.bulkPut(timeActionMilestones)
    await db.operationBulletins.bulkPut(operationBulletins)
    await db.productionOrders.bulkPut(productionOrders)
    await db.fabrics.bulkPut(fabrics)
    await db.fabricRolls.bulkPut(fabricRolls)
    await db.shadeLots.bulkPut(shadeLots)
    await db.trims.bulkPut(trims)
    await db.materialMovements.bulkPut(materialMovements)
    await db.markers.bulkPut(markers)
    await db.cuttingOrders.bulkPut(cuttingOrders)
    await db.cuttingLays.bulkPut(cuttingLays)
    await db.sewingLines.bulkPut(sewingLines)
    await db.garmentBundles.bulkPut(garmentBundles)
    await db.hourlyProduction.bulkPut(hourlyProduction)
    await db.jobWorkOrders.bulkPut(jobWorkOrders)
    await db.finishingRecords.bulkPut(finishingRecords)
    await db.qualityInspections.bulkPut(qualityInspections)
    await db.measurementInspections.bulkPut(measurementInspections)
    await db.reworkRecords.bulkPut(reworkRecords)
    await db.buyerComplaints.bulkPut(buyerComplaints)
    await db.finishedGoods.bulkPut(finishedGoods)
    await db.cartons.bulkPut(cartons)
    await db.shipments.bulkPut(shipments)
    await db.salesReturns.bulkPut(salesReturns)
    await db.purchaseOrders.bulkPut(purchaseOrders)
    await db.goodsReceipts.bulkPut(goodsReceipts)
    await db.employees.bulkPut(employees)
    await db.attendance.bulkPut(attendance)
    await db.pieceRateRecords.bulkPut(pieceRateRecords)
    await db.machines.bulkPut(machines)
    await db.maintenanceRecords.bulkPut(maintenanceRecords)
    await db.invoices.bulkPut(invoices)
    await db.customerPayments.bulkPut(customerPayments)
    await db.supplierBills.bulkPut(supplierBills)
    await db.expenses.bulkPut(expenses)
    await db.notifications.bulkPut(notifications)
    await db.activityLogs.bulkPut(activityLogs)
    await db.documents.bulkPut(documents)
    await db.sequenceCounters.bulkPut([
      { key: 'buyers', prefix: 'BYR', next: buyers.length + 1, pad: 4 },
      { key: 'enquiries', prefix: 'ENQ-2026', next: enquiries.length + 1, pad: 4 },
      { key: 'styles', prefix: 'STY', next: styles.length + 1, pad: 4 },
      { key: 'technicalPacks', prefix: 'TPK', next: technicalPacks.length + 1, pad: 4 },
      { key: 'samples', prefix: 'SMP-2026', next: samples.length + 1, pad: 4 },
      { key: 'approvals', prefix: 'APP-2026', next: buyerApprovals.length + 1, pad: 4 },
      { key: 'costings', prefix: 'CST-2026', next: styleCostings.length + 1, pad: 4 },
      { key: 'quotations', prefix: 'QUO-2026', next: quotations.length + 1, pad: 4 },
      { key: 'salesOrders', prefix: 'SO-2026', next: salesOrders.length + 1, pad: 4 },
      { key: 'productionOrders', prefix: 'PRD-2026', next: productionOrders.length + 1, pad: 4 },
      { key: 'cuttingOrders', prefix: 'CUT-2026', next: cuttingOrders.length + 1, pad: 4 },
      { key: 'bundles', prefix: 'BDL-2026', next: garmentBundles.length + 1, pad: 4 },
      { key: 'qc', prefix: 'QC-2026', next: qualityInspections.length + 1, pad: 4 },
      { key: 'cartons', prefix: 'CTN-2026', next: cartons.length + 1, pad: 4 },
      { key: 'shipments', prefix: 'SHP-2026', next: shipments.length + 1, pad: 4 },
      { key: 'invoices', prefix: 'INV-2026', next: invoices.length + 1, pad: 4 },
      { key: 'purchaseOrders', prefix: 'PO-2026', next: purchaseOrders.length + 1, pad: 4 },
    ])
  })

  return true
}
