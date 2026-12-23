import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import type { DishCost, KpiSummary, NamedValue, PriceSpike } from '../types'
import { formatCurrency, formatCurrencyExact, formatDate, formatPct } from '../lib/format'

interface OverviewProps {
  kpis: KpiSummary
  spikes: PriceSpike[]
  dishes: DishCost[]
  categoryMix: NamedValue[]
}

export function Overview({ kpis, spikes, dishes, categoryMix }: OverviewProps) {
  const overTarget = dishes.filter((dish) => dish.overTarget).slice(0, 6)

  return (
    <>
      <section className="kpi-grid">
        <article className="kpi">
          <div className="label">Total revenue</div>
          <div className="value">{formatCurrency(kpis.totalRevenue)}</div>
          <div className="hint">
            Net sales · {formatDate(kpis.startDate)} – {formatDate(kpis.endDate)}
          </div>
        </article>
        <article className="kpi">
          <div className="label">Blended food cost</div>
          <div className="value">{formatPct(kpis.blendedFoodCostPct)}</div>
          <div className="hint">Theoretical plate cost ÷ net sales</div>
        </article>
        <article className="kpi">
          <div className="label">Gross profit</div>
          <div className="value">{formatCurrency(kpis.grossProfit)}</div>
          <div className="hint">Contribution margin {formatPct(kpis.contributionMarginPct)}</div>
        </article>
        <article className="kpi alert">
          <div className="label">Price spike alerts</div>
          <div className="value">{kpis.activeSpikeAlerts}</div>
          <div className="hint">Ingredients above the spike threshold</div>
        </article>
        <article className="kpi">
          <div className="label">Monthly savings opportunity</div>
          <div className="value">{formatCurrency(kpis.estimatedMonthlySavings)}</div>
          <div className="hint">Vendor switches, spikes, and price gaps</div>
        </article>
      </section>

      <section className="grid-2">
        <article className="card">
          <h3>Category mix</h3>
          <p className="muted small">Net sales by menu category for the loaded period.</p>
          <div className="chart-wrap">
            <ResponsiveContainer>
              <BarChart data={categoryMix}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd3" />
                <XAxis dataKey="name" tick={{ fontSize: 12 }} />
                <YAxis tickFormatter={(value) => `$${Math.round(Number(value) / 1000)}k`} />
                <Tooltip formatter={(value) => formatCurrency(Number(value))} />
                <Bar dataKey="value" fill="#0f5c6b" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </article>
        <article className="card">
          <h3>Watch list</h3>
          <p className="muted small">Highest-impact spikes and dishes over the food-cost target.</p>
          <div className="table-wrap" style={{ marginTop: 12 }}>
            <table>
              <thead>
                <tr>
                  <th>Alert</th>
                  <th className="num">Impact</th>
                </tr>
              </thead>
              <tbody>
                {spikes.slice(0, 4).map((spike) => (
                  <tr key={spike.ingredient}>
                    <td>
                      {spike.ingredient} · {formatPct(spike.changePct)} vs baseline
                    </td>
                    <td className="num">{formatCurrencyExact(spike.monthlyImpact)}/mo</td>
                  </tr>
                ))}
                {overTarget.map((dish) => (
                  <tr key={dish.menuItem}>
                    <td>
                      {dish.menuItem} · {formatPct(dish.foodCostPct)} food cost
                    </td>
                    <td className="num">{formatCurrencyExact(dish.contributionMargin)} CM</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      </section>
    </>
  )
}
