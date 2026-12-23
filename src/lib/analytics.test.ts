import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import { parseDataset, parseInvoiceCsv, parsePosCsv, parseRecipeCsv } from './csv'
import {
  compareVendors,
  detectPriceSpikes,
  dishCosts,
  kpiSummary,
  menuEngineering,
  simulateWhatIf,
} from './analytics'
import { DEFAULT_SETTINGS } from '../types'

const root = join(dirname(fileURLToPath(import.meta.url)), '../..')

function loadSample() {
  return parseDataset({
    pos: readFileSync(join(root, 'examples/pos-sales.csv'), 'utf8'),
    invoices: readFileSync(join(root, 'examples/vendor-invoices.csv'), 'utf8'),
    recipes: readFileSync(join(root, 'examples/recipe-menu-cost.csv'), 'utf8'),
  })
}

describe('CSV parsers', () => {
  it('parses the synthetic POS, invoice, and recipe files', () => {
    const { dataset, issues } = loadSample()
    expect(issues).toEqual([])
    expect(dataset.pos.length).toBeGreaterThan(1000)
    expect(dataset.invoices.length).toBeGreaterThan(100)
    expect(dataset.recipes.length).toBeGreaterThan(50)
    expect(new Set(dataset.pos.map((row) => row.itemName)).size).toBe(20)
  })

  it('accepts Toast/Square-style header aliases', () => {
    const pos = parsePosCsv(
      'Business Date,Day Part,Item,Sales Category,Qty,Gross,Discount,Net\n2026-12-01,lunch,Harbor Chicken Bowl,Bowls,10,$145.00,$5.00,$140.00\n',
    )
    expect(pos.issues).toEqual([])
    expect(pos.rows[0]).toMatchObject({
      date: '2026-12-01',
      daypart: 'Lunch',
      itemName: 'Harbor Chicken Bowl',
      unitsSold: 10,
      netSales: 140,
    })
  })

  it('rejects incomplete invoice rows', () => {
    const result = parseInvoiceCsv('date,vendor,ingredient\n2026-12-01,Midwest Harvest Foods,Chicken Breast\n')
    expect(result.rows).toHaveLength(0)
    expect(result.issues.length).toBe(1)
  })

  it('parses recipe templates', () => {
    const result = parseRecipeCsv(
      'menu_item,category,menu_price,ingredient,qty_per_serving,unit\nHarbor Chicken Bowl,Bowls,14.50,Chicken Breast,0.375,lb\n',
    )
    expect(result.rows[0]?.qtyPerServing).toBe(0.375)
  })
})

describe('food cost analytics', () => {
  const { dataset } = loadSample()

  it('flags configured price spikes and ranks them by monthly impact', () => {
    const spikes = detectPriceSpikes(dataset, DEFAULT_SETTINGS)
    const names = spikes.map((spike) => spike.ingredient)
    expect(names).toEqual(expect.arrayContaining(['Avocado', 'Chicken Breast', 'Olive Oil']))
    expect(spikes[0].monthlyImpact).toBeGreaterThanOrEqual(spikes[spikes.length - 1].monthlyImpact)
    expect(spikes.every((spike) => spike.changePct >= 8)).toBe(true)
  })

  it('finds cross-vendor savings on overlapping ingredients', () => {
    const comparisons = compareVendors(dataset)
    expect(comparisons.length).toBeGreaterThan(3)
    expect(comparisons.some((row) => row.monthlySavings > 0)).toBe(true)
    const avocado = comparisons.find((row) => row.ingredient === 'Avocado')
    expect(avocado?.quotes.length).toBeGreaterThan(1)
  })

  it('rolls recipe costs into dish food-cost percentages', () => {
    const dishes = dishCosts(dataset, DEFAULT_SETTINGS)
    expect(dishes).toHaveLength(20)
    const bowl = dishes.find((dish) => dish.menuItem === 'Harbor Chicken Bowl')
    expect(bowl).toBeTruthy()
    expect(bowl!.foodCost).toBeGreaterThan(1)
    expect(bowl!.foodCostPct).toBeGreaterThan(10)
    expect(bowl!.foodCostPct).toBeLessThan(40)
    expect(dishes.some((dish) => dish.overTarget)).toBe(true)
  })

  it('classifies menu items into all four engineering quadrants', () => {
    const { items } = menuEngineering(dataset, DEFAULT_SETTINGS)
    const quadrants = new Set(items.map((item) => item.quadrant))
    expect(quadrants.has('Stars')).toBe(true)
    expect(quadrants.has('Plowhorses')).toBe(true)
    expect(quadrants.has('Puzzles')).toBe(true)
    expect(quadrants.has('Dogs')).toBe(true)
  })

  it('computes executive KPIs from the 90-day sample', () => {
    const kpis = kpiSummary(dataset, DEFAULT_SETTINGS)
    expect(kpis.periodDays).toBe(90)
    expect(kpis.totalRevenue).toBeGreaterThan(100000)
    expect(kpis.blendedFoodCostPct).toBeGreaterThan(15)
    expect(kpis.blendedFoodCostPct).toBeLessThan(40)
    expect(kpis.grossProfit).toBeGreaterThan(0)
    expect(kpis.activeSpikeAlerts).toBeGreaterThan(0)
    expect(kpis.estimatedMonthlySavings).toBeGreaterThan(0)
  })

  it('recomputes food cost and profit in the what-if simulator', () => {
    const baseline = simulateWhatIf(dataset, {
      menuItem: 'Garden Grain Bowl',
      newPrice: 13.5,
    })
    const raised = simulateWhatIf(dataset, {
      menuItem: 'Garden Grain Bowl',
      newPrice: 14.5,
      switchIngredient: 'Avocado',
      switchVendor: 'Harborline Wholesale',
    })
    expect(baseline).toBeTruthy()
    expect(raised).toBeTruthy()
    expect(raised!.newFoodCostPct).toBeLessThan(baseline!.originalFoodCostPct)
    expect(raised!.monthlyProfitImpact).toBeGreaterThan(0)
  })
})
