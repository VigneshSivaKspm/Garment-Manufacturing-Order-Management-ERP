import { describe, it, expect } from 'vitest'
import {
  calculateMatrixTotals,
  buildSkuCode,
  estimateFabricWeightKg,
  calculateMarkerEfficiencyPct,
  calculateEarnedMinutes,
  calculateLineEfficiencyPct,
  calculatePlannedLineOutput,
  calculateDefectiveUnitPct,
  calculateDHU,
  checkMeasurementTolerance,
  calculateMarginAndMarkup,
  calculateBomRequirements,
  calculateInvoiceTotals,
  reconcileBundleSplit,
  calculateReadinessScore,
} from '@/domain/calculations'

describe('Garment ERP Domain Calculations', () => {
  it('computes colour-size matrix row, column and grand totals correctly', () => {
    const matrix = {
      Navy: { S: 100, M: 180, L: 220, XL: 150, XXL: 50 },
      Black: { S: 120, M: 200, L: 250, XL: 180, XXL: 50 },
      Olive: { S: 80, M: 150, L: 170, XL: 80, XXL: 20 },
    }
    const res = calculateMatrixTotals(matrix, ['Navy', 'Black', 'Olive'], ['S', 'M', 'L', 'XL', 'XXL'])
    expect(res.rowTotals.Navy).toBe(700)
    expect(res.rowTotals.Black).toBe(800)
    expect(res.rowTotals.Olive).toBe(500)
    expect(res.colTotals.M).toBe(530)
    expect(res.grandTotal).toBe(2000)
  })

  it('builds clean unique SKU codes', () => {
    expect(buildSkuCode('STY-0001', 'Navy', 'XL')).toBe('STY-0001-NAV-XL')
    expect(buildSkuCode('STY-0002', 'Slate Blue', 'm')).toBe('STY-0002-SLA-M')
  })

  it('estimates theoretical fabric weight in kg', () => {
    expect(estimateFabricWeightKg(100, 160, 200)).toBe(32)
  })

  it('calculates marker efficiency percentage', () => {
    expect(calculateMarkerEfficiencyPct(8.5, 10)).toBe(85)
  })

  it('calculates earned minutes, line efficiency, and planned output', () => {
    expect(calculateEarnedMinutes(200, 12.5)).toBe(2500)
    expect(calculateLineEfficiencyPct(200, 12.5, 4000)).toBe(62.5)
    expect(calculatePlannedLineOutput(25, 480, 70, 14)).toBe(600)
  })

  it('distinguishes defective unit % from DHU', () => {
    expect(calculateDefectiveUnitPct(5, 100)).toBe(5)
    expect(calculateDHU(9, 100)).toBe(9)
  })

  it('validates garment measurement tolerance', () => {
    expect(checkMeasurementTolerance(52, 52.8, 1, 1)).toEqual({ passed: true, variance: 0.8 })
    expect(checkMeasurementTolerance(52, 53.5, 1, 1)).toEqual({ passed: false, variance: 1.5 })
  })

  it('distinguishes margin percentage from markup percentage', () => {
    const res = calculateMarginAndMarkup(40000, 30000)
    expect(res.marginPct).toBe(25)
    expect(res.markupPct).toBe(33.3)
  })

  it('calculates BOM requirements without double-applying waste on Gross lines', () => {
    const reqs = calculateBomRequirements(
      [
        {
          id: '1', materialName: 'Main Fabric', category: 'Main Fabric',
          applicableColour: 'ALL', applicableSize: 'ALL', consumptionPerGarment: 1,
          unit: 'm', basis: 'Net', wastePct: 5, leadTimeDays: 10, ratePaise: 10000,
        },
        {
          id: '2', materialName: 'Neck Label', category: 'Labels',
          applicableColour: 'ALL', applicableSize: 'ALL', consumptionPerGarment: 1,
          unit: 'pcs', basis: 'Gross', wastePct: 5, leadTimeDays: 7, ratePaise: 500,
        },
      ],
      { Navy: { M: 100 } },
      ['Navy'],
      ['M'],
    )
    expect(reqs[0].requiredQty).toBe(105)
    expect(reqs[1].requiredQty).toBe(100)
  })

  it('calculates invoice totals in integer paise', () => {
    const totals = calculateInvoiceTotals({
      quantity: 100,
      unitPricePaise: 25000,
      discountPaise: 100000,
      freightPaise: 50000,
      packingPaise: 25000,
      taxPct: 5,
    })
    expect(totals.subtotalPaise).toBe(2500000)
    expect(totals.taxablePaise).toBe(2475000)
    expect(totals.taxPaise).toBe(123750)
    expect(totals.totalPaise).toBe(2598750)
  })

  it('enforces bundle split quantity conservation', () => {
    expect(reconcileBundleSplit(50, [20, 30]).valid).toBe(true)
    expect(reconcileBundleSplit(50, [20, 29]).valid).toBe(false)
    expect(reconcileBundleSplit(50, [0, 50]).valid).toBe(false)
  })

  it('computes weighted production readiness score', () => {
    expect(
      calculateReadinessScore([
        { label: 'PO', weight: 40, done: true },
        { label: 'Fabric', weight: 60, done: false },
      ]),
    ).toBe(40)
  })
})
