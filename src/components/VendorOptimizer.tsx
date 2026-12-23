import { useMemo, useState } from 'react'
import type {
  AnalyticsSettings,
  DishCost,
  OpsDataset,
  PriceSpike,
  VendorComparison,
  WhatIfResult,
} from '../types'
import { simulateWhatIf } from '../lib/analytics'
import { formatCurrencyExact, formatNumber, formatPct } from '../lib/format'

interface VendorOptimizerProps {
  dataset: OpsDataset
  settings: AnalyticsSettings
  spikes: PriceSpike[]
  comparisons: VendorComparison[]
  dishes: DishCost[]
}

export function VendorOptimizer({
  dataset,
  settings,
  spikes,
  comparisons,
  dishes,
}: VendorOptimizerProps) {
  const [menuItem, setMenuItem] = useState(dishes[0]?.menuItem ?? '')
  const selectedDish = dishes.find((dish) => dish.menuItem === menuItem) ?? dishes[0]
  const recipeIngredients = useMemo(
    () => dataset.recipes.filter((line) => line.menuItem === selectedDish?.menuItem),
    [dataset.recipes, selectedDish?.menuItem],
  )
  const [newPrice, setNewPrice] = useState(selectedDish?.menuPrice ?? 0)
  const [switchIngredient, setSwitchIngredient] = useState('')
  const [switchVendor, setSwitchVendor] = useState('')

  const vendorOptions = useMemo(() => {
    if (!switchIngredient) return []
    return comparisons.find((row) => row.ingredient === switchIngredient)?.quotes ?? []
  }, [comparisons, switchIngredient])

  const whatIf: WhatIfResult | null = selectedDish
    ? simulateWhatIf(dataset, {
        menuItem: selectedDish.menuItem,
        newPrice: Number(newPrice) || selectedDish.menuPrice,
        switchIngredient: switchIngredient || undefined,
        switchVendor: switchVendor || undefined,
      })
    : null

  return (
    <>
      <section className="card">
        <h3>Unit-price spike detection</h3>
        <p className="muted small">
          Latest unit price versus the median of earlier invoices from the current vendor. Default
          alert threshold is +{settings.spikeThresholdPct}%. Ranked by estimated monthly dollar impact.
        </p>
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table>
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Vendor</th>
                <th className="num">Baseline</th>
                <th className="num">Latest</th>
                <th className="num">Change</th>
                <th className="num">Monthly usage</th>
                <th className="num">Monthly impact</th>
              </tr>
            </thead>
            <tbody>
              {spikes.length === 0 ? (
                <tr>
                  <td colSpan={7}>No ingredients are above the current spike threshold.</td>
                </tr>
              ) : (
                spikes.map((spike) => (
                  <tr key={`${spike.ingredient}-${spike.vendor}`}>
                    <td>{spike.ingredient}</td>
                    <td>{spike.vendor}</td>
                    <td className="num">
                      {formatCurrencyExact(spike.baselineUnitCost)}/{spike.unit}
                    </td>
                    <td className="num">
                      {formatCurrencyExact(spike.latestUnitCost)}/{spike.unit}
                    </td>
                    <td className="num">{formatPct(spike.changePct)}</td>
                    <td className="num">
                      {formatNumber(spike.monthlyUsage, 1)} {spike.unit}
                    </td>
                    <td className="num">{formatCurrencyExact(spike.monthlyImpact)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h3>Cross-vendor price comparison</h3>
        <p className="muted small">
          Overlapping ingredients priced at the latest invoice from each supplier. Savings assume
          next month’s usage can move to the lowest current quote.
        </p>
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table>
            <thead>
              <tr>
                <th>Ingredient</th>
                <th>Current vendor</th>
                <th className="num">Current unit cost</th>
                <th>Lowest quote</th>
                <th className="num">Lowest unit cost</th>
                <th className="num">Monthly savings</th>
              </tr>
            </thead>
            <tbody>
              {comparisons.map((row) => (
                <tr key={row.ingredient}>
                  <td>{row.ingredient}</td>
                  <td>{row.currentVendor}</td>
                  <td className="num">
                    {formatCurrencyExact(row.currentUnitCost)}/{row.unit}
                  </td>
                  <td>{row.cheapestVendor}</td>
                  <td className="num">
                    {formatCurrencyExact(row.cheapestUnitCost)}/{row.unit}
                  </td>
                  <td className="num">{formatCurrencyExact(row.monthlySavings)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h3>Dish-level food cost and margin</h3>
        <p className="muted small">
          Plate cost rolls the latest ingredient unit prices through each recipe. Target food cost is{' '}
          {settings.targetFoodCostPct}%.
        </p>
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table>
            <thead>
              <tr>
                <th>Menu item</th>
                <th>Category</th>
                <th className="num">Price</th>
                <th className="num">Food cost</th>
                <th className="num">Food cost %</th>
                <th className="num">Contribution</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {dishes.map((dish) => (
                <tr key={dish.menuItem}>
                  <td>{dish.menuItem}</td>
                  <td>{dish.category}</td>
                  <td className="num">{formatCurrencyExact(dish.menuPrice)}</td>
                  <td className="num">{formatCurrencyExact(dish.foodCost)}</td>
                  <td className="num">{formatPct(dish.foodCostPct)}</td>
                  <td className="num">{formatCurrencyExact(dish.contributionMargin)}</td>
                  <td>
                    <span className={`tag ${dish.overTarget ? 'over' : 'ok'}`}>
                      {dish.overTarget ? 'Over target' : 'On target'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <h3>What-if simulator</h3>
        <p className="muted small">
          Change a menu price or move one recipe ingredient to another supplier. The model recomputes
          food cost % and the monthly profit impact from current sales velocity.
        </p>
        <div className="controls" style={{ marginTop: 12 }}>
          <label>
            Menu item
            <select
              value={selectedDish?.menuItem ?? ''}
              onChange={(event) => {
                const next = dishes.find((dish) => dish.menuItem === event.target.value)
                setMenuItem(event.target.value)
                setNewPrice(next?.menuPrice ?? 0)
                setSwitchIngredient('')
                setSwitchVendor('')
              }}
            >
              {dishes.map((dish) => (
                <option key={dish.menuItem}>{dish.menuItem}</option>
              ))}
            </select>
          </label>
          <label>
            New menu price
            <input
              type="number"
              min="0"
              step="0.05"
              value={newPrice}
              onChange={(event) => setNewPrice(Number(event.target.value))}
            />
          </label>
          <label>
            Switch ingredient
            <select
              value={switchIngredient}
              onChange={(event) => {
                setSwitchIngredient(event.target.value)
                setSwitchVendor('')
              }}
            >
              <option value="">Keep current suppliers</option>
              {recipeIngredients.map((line) => (
                <option key={line.ingredient}>{line.ingredient}</option>
              ))}
            </select>
          </label>
          <label>
            Alternate vendor
            <select
              value={switchVendor}
              onChange={(event) => setSwitchVendor(event.target.value)}
              disabled={!switchIngredient}
            >
              <option value="">Select vendor</option>
              {vendorOptions.map((quote) => (
                <option key={quote.vendor} value={quote.vendor}>
                  {quote.vendor} · {formatCurrencyExact(quote.unitCost)}
                </option>
              ))}
            </select>
          </label>
        </div>
        {whatIf ? (
          <div className="kpi-grid" style={{ marginTop: 16 }}>
            <article className="kpi">
              <div className="label">Food cost %</div>
              <div className="value">{formatPct(whatIf.newFoodCostPct)}</div>
              <div className="hint">Was {formatPct(whatIf.originalFoodCostPct)}</div>
            </article>
            <article className="kpi">
              <div className="label">Plate cost</div>
              <div className="value">{formatCurrencyExact(whatIf.newFoodCost)}</div>
              <div className="hint">Was {formatCurrencyExact(whatIf.originalFoodCost)}</div>
            </article>
            <article className="kpi">
              <div className="label">Contribution / item</div>
              <div className="value">{formatCurrencyExact(whatIf.newMargin)}</div>
              <div className="hint">Was {formatCurrencyExact(whatIf.originalMargin)}</div>
            </article>
            <article className="kpi">
              <div className="label">Monthly profit impact</div>
              <div className="value">{formatCurrencyExact(whatIf.monthlyProfitImpact)}</div>
              <div className="hint">{formatNumber(whatIf.monthlyUnits, 0)} units / month</div>
            </article>
          </div>
        ) : null}
      </section>
    </>
  )
}
