import type { AnalyticsSettings, OpsDataset } from '../types'
import { buildReportRows } from './analytics'
import { toCsv } from './csv'
import { formatCurrencyExact, formatPct } from './format'

export function kpiReportCsv(dataset: OpsDataset, settings: AnalyticsSettings): string {
  const { kpis, dishes, spikes, engineering } = buildReportRows(dataset, settings)
  const sections: string[] = []

  sections.push('Harbor & Spice Kitchen — KPI & Food Cost Summary')
  sections.push(`Period,${kpis.startDate} to ${kpis.endDate}`)
  sections.push(`Total Revenue,${kpis.totalRevenue.toFixed(2)}`)
  sections.push(`Blended Food Cost %,${kpis.blendedFoodCostPct.toFixed(2)}`)
  sections.push(`Gross Profit,${kpis.grossProfit.toFixed(2)}`)
  sections.push(`Contribution Margin %,${kpis.contributionMarginPct.toFixed(2)}`)
  sections.push(`Active Price Spike Alerts,${kpis.activeSpikeAlerts}`)
  sections.push(`Estimated Monthly Savings Opportunity,${kpis.estimatedMonthlySavings.toFixed(2)}`)
  sections.push('')
  sections.push('Dish Food Cost')
  sections.push(
    toCsv(
      ['menu_item', 'category', 'menu_price', 'food_cost', 'food_cost_pct', 'contribution_margin', 'over_target'],
      dishes.map((dish) => ({
        menu_item: dish.menuItem,
        category: dish.category,
        menu_price: dish.menuPrice.toFixed(2),
        food_cost: dish.foodCost.toFixed(2),
        food_cost_pct: dish.foodCostPct.toFixed(2),
        contribution_margin: dish.contributionMargin.toFixed(2),
        over_target: dish.overTarget ? 'yes' : 'no',
      })),
    ),
  )
  sections.push('')
  sections.push('Price Spikes')
  sections.push(
    toCsv(
      ['ingredient', 'vendor', 'baseline_unit_cost', 'latest_unit_cost', 'change_pct', 'monthly_impact'],
      spikes.map((spike) => ({
        ingredient: spike.ingredient,
        vendor: spike.vendor,
        baseline_unit_cost: spike.baselineUnitCost.toFixed(4),
        latest_unit_cost: spike.latestUnitCost.toFixed(4),
        change_pct: spike.changePct.toFixed(2),
        monthly_impact: spike.monthlyImpact.toFixed(2),
      })),
    ),
  )
  sections.push('')
  sections.push('Menu Engineering')
  sections.push(
    toCsv(
      ['menu_item', 'quadrant', 'units_sold', 'mix_pct', 'contribution_margin'],
      engineering.items.map((item) => ({
        menu_item: item.menuItem,
        quadrant: item.quadrant,
        units_sold: item.unitsSold,
        mix_pct: item.mixPct.toFixed(2),
        contribution_margin: item.contributionMargin.toFixed(2),
      })),
    ),
  )

  return `${sections.join('\n')}\n`
}

export function printableSummaryHtml(dataset: OpsDataset, settings: AnalyticsSettings): string {
  const { kpis, dishes, spikes, engineering } = buildReportRows(dataset, settings)
  const dishRows = dishes
    .map(
      (dish) =>
        `<tr><td>${dish.menuItem}</td><td>${formatCurrencyExact(dish.menuPrice)}</td><td>${formatCurrencyExact(dish.foodCost)}</td><td>${formatPct(dish.foodCostPct)}</td><td>${dish.overTarget ? 'Over target' : 'On target'}</td></tr>`,
    )
    .join('')
  const spikeRows = spikes
    .map(
      (spike) =>
        `<tr><td>${spike.ingredient}</td><td>${spike.vendor}</td><td>${formatPct(spike.changePct)}</td><td>${formatCurrencyExact(spike.monthlyImpact)}</td></tr>`,
    )
    .join('')
  const menuRows = engineering.items
    .map(
      (item) =>
        `<tr><td>${item.menuItem}</td><td>${item.quadrant}</td><td>${item.unitsSold}</td><td>${formatCurrencyExact(item.contributionMargin)}</td></tr>`,
    )
    .join('')

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Harbor & Spice Kitchen — KPI & Food Cost Summary</title>
  <style>
    body { font-family: Georgia, serif; color: #1c2430; margin: 32px; }
    h1, h2 { font-family: "Trebuchet MS", sans-serif; }
    table { border-collapse: collapse; width: 100%; margin-bottom: 24px; }
    th, td { border-bottom: 1px solid #d7d1c7; text-align: left; padding: 6px 8px; font-size: 13px; }
    .kpis { display: grid; grid-template-columns: repeat(3, 1fr); gap: 12px; margin: 16px 0 28px; }
    .card { border: 1px solid #d7d1c7; padding: 12px; }
    .muted { color: #5c6773; }
  </style>
</head>
<body>
  <h1>Harbor & Spice Kitchen</h1>
  <p class="muted">KPI & Food Cost Summary · ${kpis.startDate} to ${kpis.endDate} · Generated locally in the browser</p>
  <div class="kpis">
    <div class="card"><div class="muted">Total Revenue</div><strong>${formatCurrencyExact(kpis.totalRevenue)}</strong></div>
    <div class="card"><div class="muted">Blended Food Cost</div><strong>${formatPct(kpis.blendedFoodCostPct)}</strong></div>
    <div class="card"><div class="muted">Gross Profit</div><strong>${formatCurrencyExact(kpis.grossProfit)}</strong></div>
    <div class="card"><div class="muted">Price Spike Alerts</div><strong>${kpis.activeSpikeAlerts}</strong></div>
    <div class="card"><div class="muted">Monthly Savings Opportunity</div><strong>${formatCurrencyExact(kpis.estimatedMonthlySavings)}</strong></div>
    <div class="card"><div class="muted">Target Food Cost</div><strong>${formatPct(settings.targetFoodCostPct, 0)}</strong></div>
  </div>
  <h2>Dish-level food cost</h2>
  <table><thead><tr><th>Item</th><th>Price</th><th>Food cost</th><th>Food cost %</th><th>Status</th></tr></thead><tbody>${dishRows}</tbody></table>
  <h2>Price spikes</h2>
  <table><thead><tr><th>Ingredient</th><th>Vendor</th><th>Change</th><th>Monthly impact</th></tr></thead><tbody>${spikeRows || '<tr><td colspan="4">No spikes above threshold.</td></tr>'}</tbody></table>
  <h2>Menu engineering</h2>
  <table><thead><tr><th>Item</th><th>Quadrant</th><th>Units</th><th>Contribution margin</th></tr></thead><tbody>${menuRows}</tbody></table>
</body>
</html>`
}
