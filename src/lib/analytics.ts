import type {
  AnalyticsSettings,
  DishCost,
  KpiSummary,
  MenuEngineeringItem,
  MenuQuadrant,
  NamedValue,
  OpsDataset,
  PriceSpike,
  RecipeLine,
  TrendPoint,
  VendorComparison,
  VendorInvoice,
  VendorQuote,
  WhatIfResult,
} from '../types'
import { QUADRANT_RECOMMENDATIONS } from '../types'

const MS_PER_DAY = 86_400_000

export function unitCost(invoice: VendorInvoice): number {
  return invoice.unitPrice / invoice.packSize
}

function median(values: number[]): number {
  if (values.length === 0) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const mid = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid]
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort()
}

function daysInclusive(start: string, end: string): number {
  const a = Date.parse(`${start}T00:00:00Z`)
  const b = Date.parse(`${end}T00:00:00Z`)
  if (!Number.isFinite(a) || !Number.isFinite(b) || b < a) return 1
  return Math.round((b - a) / MS_PER_DAY) + 1
}

function monthKey(iso: string): string {
  return iso.slice(0, 7)
}

function weekStart(iso: string): string {
  const date = new Date(`${iso}T00:00:00Z`)
  const day = date.getUTCDay()
  const diff = day === 0 ? -6 : 1 - day
  date.setUTCDate(date.getUTCDate() + diff)
  return date.toISOString().slice(0, 10)
}

function weekdayName(iso: string): string {
  return new Intl.DateTimeFormat('en-US', { weekday: 'short', timeZone: 'UTC' }).format(
    new Date(`${iso}T00:00:00Z`),
  )
}

export function periodBounds(dataset: OpsDataset): { startDate: string; endDate: string; periodDays: number } {
  const dates = uniqueSorted([
    ...dataset.pos.map((row) => row.date),
    ...dataset.invoices.map((row) => row.date),
  ])
  const startDate = dates[0] ?? ''
  const endDate = dates[dates.length - 1] ?? ''
  return { startDate, endDate, periodDays: startDate && endDate ? daysInclusive(startDate, endDate) : 1 }
}

export function monthlyFactor(periodDays: number): number {
  return 30 / Math.max(periodDays, 1)
}

interface IngredientMarket {
  ingredient: string
  unit: string
  currentVendor: string
  currentUnitCost: number
  latestDate: string
  quotes: VendorQuote[]
}

function latestByVendor(invoices: VendorInvoice[]): Map<string, VendorInvoice> {
  const map = new Map<string, VendorInvoice>()
  for (const invoice of invoices) {
    const key = `${invoice.ingredient}||${invoice.vendor}`
    const prev = map.get(key)
    if (!prev || invoice.date > prev.date || (invoice.date === prev.date && invoice.unitPrice < prev.unitPrice)) {
      map.set(key, invoice)
    }
  }
  return map
}

export function buildIngredientMarkets(invoices: VendorInvoice[]): Map<string, IngredientMarket> {
  const latest = latestByVendor(invoices)
  const byIngredient = new Map<string, VendorInvoice[]>()
  for (const invoice of latest.values()) {
    const list = byIngredient.get(invoice.ingredient) ?? []
    list.push(invoice)
    byIngredient.set(invoice.ingredient, list)
  }

  const lastPurchase = new Map<string, VendorInvoice>()
  for (const invoice of invoices) {
    const prev = lastPurchase.get(invoice.ingredient)
    if (!prev || invoice.date > prev.date) lastPurchase.set(invoice.ingredient, invoice)
  }

  const markets = new Map<string, IngredientMarket>()
  for (const [ingredient, quotes] of byIngredient) {
    const current = lastPurchase.get(ingredient) ?? quotes[0]
    const currentQuote = quotes.find((q) => q.vendor === current.vendor) ?? current
    markets.set(ingredient, {
      ingredient,
      unit: currentQuote.unit,
      currentVendor: currentQuote.vendor,
      currentUnitCost: unitCost(currentQuote),
      latestDate: currentQuote.date,
      quotes: quotes
        .map((q) => ({ vendor: q.vendor, unitCost: unitCost(q), latestDate: q.date }))
        .sort((a, b) => a.unitCost - b.unitCost),
    })
  }
  return markets
}

export function recipeUsage(
  recipes: RecipeLine[],
  pos: OpsDataset['pos'],
): Map<string, number> {
  const unitsByItem = new Map<string, number>()
  for (const sale of pos) {
    unitsByItem.set(sale.itemName, (unitsByItem.get(sale.itemName) ?? 0) + sale.unitsSold)
  }
  const usage = new Map<string, number>()
  for (const line of recipes) {
    const sold = unitsByItem.get(line.menuItem) ?? 0
    usage.set(line.ingredient, (usage.get(line.ingredient) ?? 0) + sold * line.qtyPerServing)
  }
  return usage
}

function invoiceUsage(invoices: VendorInvoice[]): Map<string, number> {
  const usage = new Map<string, number>()
  for (const invoice of invoices) {
    usage.set(
      invoice.ingredient,
      (usage.get(invoice.ingredient) ?? 0) + invoice.qtyPurchased * invoice.packSize,
    )
  }
  return usage
}

export function monthlyIngredientUsage(dataset: OpsDataset): Map<string, number> {
  const { periodDays } = periodBounds(dataset)
  const factor = monthlyFactor(periodDays)
  const recipe = recipeUsage(dataset.recipes, dataset.pos)
  const purchased = invoiceUsage(dataset.invoices)
  const monthly = new Map<string, number>()
  const keys = new Set([...recipe.keys(), ...purchased.keys()])
  for (const key of keys) {
    const recipeQty = recipe.get(key)
    const source = recipeQty && recipeQty > 0 ? recipeQty : (purchased.get(key) ?? 0)
    monthly.set(key, source * factor)
  }
  return monthly
}

export function detectPriceSpikes(
  dataset: OpsDataset,
  settings: AnalyticsSettings,
): PriceSpike[] {
  const markets = buildIngredientMarkets(dataset.invoices)
  const monthly = monthlyIngredientUsage(dataset)
  const spikes: PriceSpike[] = []

  for (const market of markets.values()) {
    const history = dataset.invoices
      .filter((row) => row.ingredient === market.ingredient && row.vendor === market.currentVendor)
      .sort((a, b) => a.date.localeCompare(b.date))
    if (history.length < 2) continue
    const latestDate = history[history.length - 1].date
    const latestCosts = history.filter((row) => row.date === latestDate).map(unitCost)
    const priorCosts = history.filter((row) => row.date < latestDate).map(unitCost)
    if (priorCosts.length === 0) continue
    const latestUnitCost = median(latestCosts)
    const baselineUnitCost = median(priorCosts)
    if (baselineUnitCost <= 0) continue
    const changePct = ((latestUnitCost - baselineUnitCost) / baselineUnitCost) * 100
    if (changePct < settings.spikeThresholdPct) continue
    const monthlyUsage = monthly.get(market.ingredient) ?? 0
    spikes.push({
      ingredient: market.ingredient,
      unit: market.unit,
      vendor: market.currentVendor,
      baselineUnitCost,
      latestUnitCost,
      changePct,
      monthlyUsage,
      monthlyImpact: (latestUnitCost - baselineUnitCost) * monthlyUsage,
      latestDate,
    })
  }

  return spikes.sort((a, b) => b.monthlyImpact - a.monthlyImpact)
}

export function compareVendors(dataset: OpsDataset): VendorComparison[] {
  const markets = buildIngredientMarkets(dataset.invoices)
  const monthly = monthlyIngredientUsage(dataset)
  const comparisons: VendorComparison[] = []

  for (const market of markets.values()) {
    if (market.quotes.length < 2) continue
    const cheapest = market.quotes[0]
    const monthlyUsage = monthly.get(market.ingredient) ?? 0
    const monthlySavings = Math.max(0, (market.currentUnitCost - cheapest.unitCost) * monthlyUsage)
    comparisons.push({
      ingredient: market.ingredient,
      unit: market.unit,
      currentVendor: market.currentVendor,
      currentUnitCost: market.currentUnitCost,
      cheapestVendor: cheapest.vendor,
      cheapestUnitCost: cheapest.unitCost,
      quotes: market.quotes,
      monthlyUsage,
      monthlySavings,
    })
  }

  return comparisons.sort((a, b) => b.monthlySavings - a.monthlySavings)
}

function recipesByItem(recipes: RecipeLine[]): Map<string, RecipeLine[]> {
  const map = new Map<string, RecipeLine[]>()
  for (const line of recipes) {
    const list = map.get(line.menuItem) ?? []
    list.push(line)
    map.set(line.menuItem, list)
  }
  return map
}

function unitsByItem(pos: OpsDataset['pos']): Map<string, number> {
  const map = new Map<string, number>()
  for (const sale of pos) {
    map.set(sale.itemName, (map.get(sale.itemName) ?? 0) + sale.unitsSold)
  }
  return map
}

export function costDish(
  lines: RecipeLine[],
  markets: Map<string, IngredientMarket>,
  overrides?: { ingredient?: string; vendor?: string; unitCost?: number },
): { foodCost: number; missingIngredients: string[] } {
  let foodCost = 0
  const missingIngredients: string[] = []
  for (const line of lines) {
    if (overrides?.ingredient === line.ingredient && overrides.unitCost != null) {
      foodCost += line.qtyPerServing * overrides.unitCost
      continue
    }
    const market = markets.get(line.ingredient)
    if (!market) {
      missingIngredients.push(line.ingredient)
      continue
    }
    let cost = market.currentUnitCost
    if (overrides?.ingredient === line.ingredient && overrides.vendor) {
      const quote = market.quotes.find((q) => q.vendor === overrides.vendor)
      if (quote) cost = quote.unitCost
    }
    foodCost += line.qtyPerServing * cost
  }
  return { foodCost, missingIngredients }
}

export function dishCosts(dataset: OpsDataset, settings: AnalyticsSettings): DishCost[] {
  const markets = buildIngredientMarkets(dataset.invoices)
  const grouped = recipesByItem(dataset.recipes)
  const sold = unitsByItem(dataset.pos)
  const { periodDays } = periodBounds(dataset)
  const factor = monthlyFactor(periodDays)
  const dishes: DishCost[] = []

  for (const [menuItem, lines] of grouped) {
    const { foodCost, missingIngredients } = costDish(lines, markets)
    const menuPrice = lines[0]?.menuPrice ?? 0
    const category = lines[0]?.category ?? 'Uncategorized'
    const foodCostPct = menuPrice > 0 ? (foodCost / menuPrice) * 100 : 0
    const contributionMargin = menuPrice - foodCost
    const unitsSold = sold.get(menuItem) ?? 0
    dishes.push({
      menuItem,
      category,
      menuPrice,
      foodCost,
      foodCostPct,
      contributionMargin,
      contributionMarginPct: menuPrice > 0 ? (contributionMargin / menuPrice) * 100 : 0,
      overTarget: foodCostPct > settings.targetFoodCostPct,
      missingIngredients,
      unitsSold,
      monthlyUnits: unitsSold * factor,
    })
  }

  return dishes.sort((a, b) => b.foodCostPct - a.foodCostPct)
}

export function simulateWhatIf(
  dataset: OpsDataset,
  input: {
    menuItem: string
    newPrice: number
    switchIngredient?: string
    switchVendor?: string
  },
): WhatIfResult | null {
  const lines = dataset.recipes.filter((line) => line.menuItem === input.menuItem)
  if (lines.length === 0) return null
  const markets = buildIngredientMarkets(dataset.invoices)
  const original = costDish(lines, markets)
  const switched = costDish(lines, markets, {
    ingredient: input.switchIngredient,
    vendor: input.switchVendor,
  })
  const originalPrice = lines[0].menuPrice
  const newPrice = input.newPrice
  const sold = unitsByItem(dataset.pos).get(input.menuItem) ?? 0
  const monthlyUnits = sold * monthlyFactor(periodBounds(dataset).periodDays)
  const originalMargin = originalPrice - original.foodCost
  const newMargin = newPrice - switched.foodCost
  return {
    menuItem: input.menuItem,
    originalPrice,
    newPrice,
    originalFoodCost: original.foodCost,
    newFoodCost: switched.foodCost,
    originalFoodCostPct: originalPrice > 0 ? (original.foodCost / originalPrice) * 100 : 0,
    newFoodCostPct: newPrice > 0 ? (switched.foodCost / newPrice) * 100 : 0,
    originalMargin,
    newMargin,
    monthlyUnits,
    monthlyProfitImpact: (newMargin - originalMargin) * monthlyUnits,
  }
}

export function revenueTrend(dataset: OpsDataset, grain: 'week' | 'month'): TrendPoint[] {
  const buckets = new Map<string, TrendPoint>()
  for (const sale of dataset.pos) {
    const label = grain === 'week' ? weekStart(sale.date) : monthKey(sale.date)
    const point = buckets.get(label) ?? { label, revenue: 0, units: 0 }
    point.revenue += sale.netSales
    point.units += sale.unitsSold
    buckets.set(label, point)
  }
  return [...buckets.values()].sort((a, b) => a.label.localeCompare(b.label))
}

export function breakdownBy(
  dataset: OpsDataset,
  key: 'daypart' | 'category' | 'weekday',
): NamedValue[] {
  const buckets = new Map<string, number>()
  for (const sale of dataset.pos) {
    const name =
      key === 'daypart' ? sale.daypart : key === 'category' ? sale.category : weekdayName(sale.date)
    buckets.set(name, (buckets.get(name) ?? 0) + sale.netSales)
  }
  const order =
    key === 'daypart'
      ? ['Lunch', 'Dinner', 'Late Night']
      : key === 'weekday'
        ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
        : [...buckets.keys()].sort()
  return order
    .filter((name) => buckets.has(name))
    .map((name) => ({ name, value: buckets.get(name) ?? 0 }))
}

export function menuEngineering(
  dataset: OpsDataset,
  settings: AnalyticsSettings,
): {
  items: MenuEngineeringItem[]
  popularityThreshold: number
  marginThreshold: number
} {
  const dishes = dishCosts(dataset, settings)
  const totalUnits = dishes.reduce((sum, dish) => sum + dish.unitsSold, 0)
  const n = Math.max(dishes.length, 1)
  const popularityThreshold = (totalUnits / n) * 0.7
  const marginThreshold =
    dishes.reduce((sum, dish) => sum + dish.contributionMargin, 0) / n

  const items = dishes.map((dish) => {
    const popularity: 'High' | 'Low' = dish.unitsSold >= popularityThreshold ? 'High' : 'Low'
    const margin: 'High' | 'Low' = dish.contributionMargin >= marginThreshold ? 'High' : 'Low'
    let quadrant: MenuQuadrant = 'Dogs'
    if (popularity === 'High' && margin === 'High') quadrant = 'Stars'
    else if (popularity === 'High' && margin === 'Low') quadrant = 'Plowhorses'
    else if (popularity === 'Low' && margin === 'High') quadrant = 'Puzzles'
    return {
      menuItem: dish.menuItem,
      category: dish.category,
      unitsSold: dish.unitsSold,
      mixPct: totalUnits > 0 ? (dish.unitsSold / totalUnits) * 100 : 0,
      menuPrice: dish.menuPrice,
      foodCost: dish.foodCost,
      contributionMargin: dish.contributionMargin,
      popularity,
      margin,
      quadrant,
      recommendation: QUADRANT_RECOMMENDATIONS[quadrant],
    }
  })

  return {
    items: items.sort((a, b) => b.unitsSold - a.unitsSold),
    popularityThreshold,
    marginThreshold,
  }
}

export function kpiSummary(dataset: OpsDataset, settings: AnalyticsSettings): KpiSummary {
  const { startDate, endDate, periodDays } = periodBounds(dataset)
  const totalRevenue = dataset.pos.reduce((sum, row) => sum + row.netSales, 0)
  const totalGrossSales = dataset.pos.reduce((sum, row) => sum + row.grossSales, 0)
  const totalDiscounts = dataset.pos.reduce((sum, row) => sum + row.discounts, 0)
  const dishes = dishCosts(dataset, settings)
  const costByItem = new Map(dishes.map((dish) => [dish.menuItem, dish.foodCost]))
  let theoreticalFoodCost = 0
  for (const sale of dataset.pos) {
    theoreticalFoodCost += (costByItem.get(sale.itemName) ?? 0) * sale.unitsSold
  }
  const blendedFoodCostPct = totalRevenue > 0 ? (theoreticalFoodCost / totalRevenue) * 100 : 0
  const grossProfit = totalRevenue - theoreticalFoodCost
  const spikes = detectPriceSpikes(dataset, settings)
  const comparisons = compareVendors(dataset)
  const switchSavings = comparisons.reduce((sum, row) => sum + row.monthlySavings, 0)
  const spikeImpact = spikes.reduce((sum, row) => sum + Math.max(0, row.monthlyImpact), 0)
  const overTarget = dishes.filter((dish) => dish.overTarget)
  const priceOpportunity = overTarget.reduce((sum, dish) => {
    const targetCostPct = settings.targetFoodCostPct / 100
    const targetPrice = targetCostPct > 0 ? dish.foodCost / targetCostPct : dish.menuPrice
    const lift = Math.max(0, targetPrice - dish.menuPrice)
    return sum + lift * dish.monthlyUnits
  }, 0)

  return {
    totalRevenue,
    totalGrossSales,
    totalDiscounts,
    blendedFoodCostPct,
    theoreticalFoodCost,
    grossProfit,
    contributionMarginPct: totalRevenue > 0 ? (grossProfit / totalRevenue) * 100 : 0,
    activeSpikeAlerts: spikes.length,
    estimatedMonthlySavings: switchSavings + spikeImpact + priceOpportunity,
    periodDays,
    startDate,
    endDate,
  }
}

export function buildReportRows(dataset: OpsDataset, settings: AnalyticsSettings) {
  const kpis = kpiSummary(dataset, settings)
  const dishes = dishCosts(dataset, settings)
  const spikes = detectPriceSpikes(dataset, settings)
  const engineering = menuEngineering(dataset, settings)
  return { kpis, dishes, spikes, engineering }
}
