import type { ColourSizeMatrix, CostingLine, BomLine } from '@/types/erp'

/**
 * Sum row totals, column totals, and grand total for a Colour-Size matrix.
 */
export function calculateMatrixTotals(
  matrix: ColourSizeMatrix,
  colours: string[],
  sizes: string[],
): {
  rowTotals: Record<string, number>
  colTotals: Record<string, number>
  grandTotal: number
} {
  const rowTotals: Record<string, number> = {}
  const colTotals: Record<string, number> = {}
  let grandTotal = 0

  for (const s of sizes) colTotals[s] = 0

  for (const c of colours) {
    let rowSum = 0
    for (const s of sizes) {
      const raw = matrix[c]?.[s] ?? 0
      const qty = Math.max(0, Math.floor(Number.isFinite(raw) ? raw : 0))
      rowSum += qty
      colTotals[s] = (colTotals[s] ?? 0) + qty
    }
    rowTotals[c] = rowSum
    grandTotal += rowSum
  }

  return { rowTotals, colTotals, grandTotal }
}

/**
 * Generate a unique SKU code from style ref, colour name and size.
 */
export function buildSkuCode(styleRef: string, colour: string, size: string): string {
  const c = colour.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase() || 'CLR'
  const s = size.replace(/[^a-zA-Z0-9]/g, '').toUpperCase() || 'STD'
  return `${styleRef}-${c}-${s}`
}

/**
 * Theoretical fabric weight in kg = Length (m) × Width (m) × GSM ÷ 1000
 * Explicitly an estimate — never replaces measured roll weight.
 */
export function estimateFabricWeightKg(lengthM: number, widthCm: number, gsm: number): number {
  if (lengthM <= 0 || widthCm <= 0 || gsm <= 0) return 0
  const widthM = widthCm / 100
  return Number(((lengthM * widthM * gsm) / 1000).toFixed(2))
}

/**
 * Illustrative marker efficiency % = (Pattern area ÷ Marker area) × 100
 */
export function calculateMarkerEfficiencyPct(patternAreaSqm: number, markerAreaSqm: number): number {
  if (markerAreaSqm <= 0 || patternAreaSqm <= 0) return 0
  return Number(Math.min(100, (patternAreaSqm / markerAreaSqm) * 100).toFixed(1))
}

/**
 * Earned standard minutes = Accepted completed garment qty × Approved SMV
 */
export function calculateEarnedMinutes(acceptedGoodQty: number, smv: number): number {
  if (acceptedGoodQty <= 0 || smv <= 0) return 0
  return Number((acceptedGoodQty * smv).toFixed(2))
}

/**
 * Line efficiency % = Earned standard minutes ÷ Available operator minutes × 100
 */
export function calculateLineEfficiencyPct(
  acceptedGoodQty: number,
  smv: number,
  availableOperatorMinutes: number,
): number {
  if (availableOperatorMinutes <= 0 || acceptedGoodQty <= 0 || smv <= 0) return 0
  const earned = acceptedGoodQty * smv
  return Number(((earned / availableOperatorMinutes) * 100).toFixed(1))
}

/**
 * Planned line output = Available planned operator minutes × Efficiency fraction ÷ Style SMV
 */
export function calculatePlannedLineOutput(
  operators: number,
  workingMinutes: number,
  efficiencyPct: number,
  smv: number,
): number {
  if (operators <= 0 || workingMinutes <= 0 || efficiencyPct <= 0 || smv <= 0) return 0
  return Math.floor((operators * workingMinutes * (efficiencyPct / 100)) / smv)
}

/**
 * Defective Unit Percentage = Defective units ÷ Inspected units × 100
 */
export function calculateDefectiveUnitPct(defectiveUnits: number, inspectedUnits: number): number {
  if (inspectedUnits <= 0 || defectiveUnits < 0) return 0
  return Number(((defectiveUnits / inspectedUnits) * 100).toFixed(2))
}

/**
 * Defects Per Hundred Units (DHU) = Total recorded defects ÷ Inspected units × 100
 */
export function calculateDHU(totalDefects: number, inspectedUnits: number): number {
  if (inspectedUnits <= 0 || totalDefects < 0) return 0
  return Number(((totalDefects / inspectedUnits) * 100).toFixed(2))
}

/**
 * Measurement tolerance pass/fail check
 */
export function checkMeasurementTolerance(
  target: number,
  actual: number,
  tolPlus: number,
  tolMinus: number,
): { passed: boolean; variance: number } {
  const variance = Number((actual - target).toFixed(2))
  const passed = actual <= target + tolPlus && actual >= target - tolMinus
  return { passed, variance }
}

/**
 * Style costing line total per garment in integer paise.
 */
export function calculateCostingLinePerGarment(line: {
  consumption: number
  ratePaise: number
  wastePct: number
  costBasis: 'Per Garment' | 'Fixed Lot'
}, plannedQty: number): number {
  if (line.costBasis === 'Fixed Lot') {
    return plannedQty > 0 ? Math.round(line.ratePaise / plannedQty) : 0
  }
  const grossConsumption = line.consumption * (1 + Math.max(0, line.wastePct) / 100)
  return Math.round(grossConsumption * line.ratePaise)
}

/**
 * Margin % vs Markup % clearly distinguished.
 * Margin % = (Price - Cost) / Price × 100
 * Markup % = (Price - Cost) / Cost × 100
 */
export function calculateMarginAndMarkup(
  sellingPricePaise: number,
  costPaise: number,
): { marginPct: number; markupPct: number } {
  const diff = sellingPricePaise - costPaise
  const marginPct = sellingPricePaise > 0 ? Number(((diff / sellingPricePaise) * 100).toFixed(1)) : 0
  const markupPct = costPaise > 0 ? Number(((diff / costPaise) * 100).toFixed(1)) : 0
  return { marginPct, markupPct }
}

/**
 * Calculate total style costing summary.
 */
export function calculateCostingSummary(
  lines: CostingLine[],
  sellingPricePaise: number,
  plannedQty: number,
): { unitCostPaise: number; orderCostPaise: number; marginPct: number; markupPct: number } {
  const unitCostPaise = lines.reduce(
    (sum, line) => sum + calculateCostingLinePerGarment(line, plannedQty),
    0,
  )
  const orderCostPaise = unitCostPaise * Math.max(0, plannedQty)
  const { marginPct, markupPct } = calculateMarginAndMarkup(sellingPricePaise, unitCostPaise)
  return { unitCostPaise, orderCostPaise, marginPct, markupPct }
}

/**
 * Calculate BOM requirement for a specific colour-size order matrix.
 * Respects colour-specific and size-specific lines without double-applying wastage on Gross lines.
 */
export function calculateBomRequirements(
  bomLines: BomLine[],
  matrix: ColourSizeMatrix,
  colours: string[],
  sizes: string[],
): Array<{
  lineId: string
  materialName: string
  category: string
  colour: string
  unit: string
  requiredQty: number
  estimatedCostPaise: number
}> {
  const results: Array<{
    lineId: string
    materialName: string
    category: string
    colour: string
    unit: string
    requiredQty: number
    estimatedCostPaise: number
  }> = []

  for (const line of bomLines) {
    const applicableColours = line.applicableColour === 'ALL' ? colours : [line.applicableColour]
    const applicableSizes = line.applicableSize === 'ALL' ? sizes : [line.applicableSize]

    let qtySum = 0
    for (const c of applicableColours) {
      for (const s of applicableSizes) {
        qtySum += Math.max(0, Math.floor(matrix[c]?.[s] ?? 0))
      }
    }

    const factor = line.basis === 'Gross' ? 1 : 1 + Math.max(0, line.wastePct) / 100
    const requiredQty = Number((qtySum * line.consumptionPerGarment * factor).toFixed(2))
    const estimatedCostPaise = Math.round(requiredQty * line.ratePaise)

    results.push({
      lineId: line.id,
      materialName: line.materialName,
      category: line.category,
      colour: line.applicableColour,
      unit: line.unit,
      requiredQty,
      estimatedCostPaise,
    })
  }

  return results
}

/**
 * Calculate invoice totals in integer paise.
 */
export function calculateInvoiceTotals(params: {
  quantity: number
  unitPricePaise: number
  discountPaise?: number
  freightPaise?: number
  packingPaise?: number
  taxPct: number
}): {
  subtotalPaise: number
  taxablePaise: number
  taxPaise: number
  totalPaise: number
} {
  const subtotalPaise = Math.round(Math.max(0, params.quantity) * Math.max(0, params.unitPricePaise))
  const discountPaise = Math.min(subtotalPaise, Math.max(0, params.discountPaise ?? 0))
  const freightPaise = Math.max(0, params.freightPaise ?? 0)
  const packingPaise = Math.max(0, params.packingPaise ?? 0)
  const taxablePaise = subtotalPaise - discountPaise + freightPaise + packingPaise
  const taxPaise = Math.round((taxablePaise * Math.max(0, params.taxPct)) / 100)
  const totalPaise = taxablePaise + taxPaise
  return { subtotalPaise, taxablePaise, taxPaise, totalPaise }
}

/**
 * Reconcile cutting output so good + damaged = total cut sets (no double counting).
 */
export function reconcileBundleSplit(parentQty: number, childQuantities: number[]): {
  valid: boolean
  difference: number
} {
  const sum = childQuantities.reduce((a, b) => a + Math.max(0, Math.floor(b)), 0)
  return { valid: sum === parentQty && childQuantities.every((q) => q > 0), difference: parentQty - sum }
}

/**
 * Order readiness score using weighted criteria.
 */
export function calculateReadinessScore(criteria: Array<{ label: string; weight: number; done: boolean }>): number {
  const totalWeight = criteria.reduce((s, c) => s + c.weight, 0)
  if (totalWeight <= 0) return 0
  const achieved = criteria.filter((c) => c.done).reduce((s, c) => s + c.weight, 0)
  return Math.round((achieved / totalWeight) * 100)
}
