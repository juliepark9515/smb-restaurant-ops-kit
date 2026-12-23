export type Daypart = 'Lunch' | 'Dinner' | 'Late Night'

export type MenuQuadrant = 'Stars' | 'Plowhorses' | 'Puzzles' | 'Dogs'

export type DataSource = 'sample' | 'custom'

export interface PosSale {
  date: string
  daypart: Daypart
  itemName: string
  category: string
  unitsSold: number
  grossSales: number
  discounts: number
  netSales: number
}

export interface VendorInvoice {
  date: string
  vendor: string
  ingredient: string
  unit: string
  packSize: number
  unitPrice: number
  qtyPurchased: number
}

export interface RecipeLine {
  menuItem: string
  category: string
  menuPrice: number
  ingredient: string
  qtyPerServing: number
  unit: string
}

export interface OpsDataset {
  pos: PosSale[]
  invoices: VendorInvoice[]
  recipes: RecipeLine[]
}

export interface ParseIssue {
  file: string
  row: number
  message: string
}

export interface ParseResult<T> {
  rows: T[]
  issues: ParseIssue[]
}

export interface KpiSummary {
  totalRevenue: number
  totalGrossSales: number
  totalDiscounts: number
  blendedFoodCostPct: number
  theoreticalFoodCost: number
  grossProfit: number
  contributionMarginPct: number
  activeSpikeAlerts: number
  estimatedMonthlySavings: number
  periodDays: number
  startDate: string
  endDate: string
}

export interface PriceSpike {
  ingredient: string
  unit: string
  vendor: string
  baselineUnitCost: number
  latestUnitCost: number
  changePct: number
  monthlyUsage: number
  monthlyImpact: number
  latestDate: string
}

export interface VendorQuote {
  vendor: string
  unitCost: number
  latestDate: string
}

export interface VendorComparison {
  ingredient: string
  unit: string
  currentVendor: string
  currentUnitCost: number
  cheapestVendor: string
  cheapestUnitCost: number
  quotes: VendorQuote[]
  monthlyUsage: number
  monthlySavings: number
}

export interface DishCost {
  menuItem: string
  category: string
  menuPrice: number
  foodCost: number
  foodCostPct: number
  contributionMargin: number
  contributionMarginPct: number
  overTarget: boolean
  missingIngredients: string[]
  unitsSold: number
  monthlyUnits: number
}

export interface TrendPoint {
  label: string
  revenue: number
  units: number
}

export interface NamedValue {
  name: string
  value: number
}

export interface MenuEngineeringItem {
  menuItem: string
  category: string
  unitsSold: number
  mixPct: number
  menuPrice: number
  foodCost: number
  contributionMargin: number
  popularity: 'High' | 'Low'
  margin: 'High' | 'Low'
  quadrant: MenuQuadrant
  recommendation: string
}

export interface WhatIfResult {
  menuItem: string
  originalPrice: number
  newPrice: number
  originalFoodCost: number
  newFoodCost: number
  originalFoodCostPct: number
  newFoodCostPct: number
  originalMargin: number
  newMargin: number
  monthlyUnits: number
  monthlyProfitImpact: number
}

export interface AnalyticsSettings {
  spikeThresholdPct: number
  targetFoodCostPct: number
}

export const DEFAULT_SETTINGS: AnalyticsSettings = {
  spikeThresholdPct: 8,
  targetFoodCostPct: 30,
}

export const QUADRANT_RECOMMENDATIONS: Record<MenuQuadrant, string> = {
  Stars:
    'Protect quality and portion consistency. Feature these items on the menu board and in catering packs; they already sell well and pay the bills.',
  Plowhorses:
    'These items are popular but thin on margin. Test a modest price increase, trim a high-cost garnish, or pair them with a high-margin side or drink.',
  Puzzles:
    'Guests who order these items leave a strong margin, but not enough guests order them. Move them up the menu, train suggestive selling, or bundle them.',
  Dogs:
    'Low popularity and low margin. Rework the recipe, raise the price, or retire the item at the next menu print unless it serves a dietary need.',
}
