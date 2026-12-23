import { useMemo, useState } from 'react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from 'recharts'
import type { MenuEngineeringItem, MenuQuadrant, NamedValue, TrendPoint } from '../types'
import { formatCurrency, formatCurrencyExact, formatNumber, formatPct } from '../lib/format'

const QUADRANT_COLORS: Record<MenuQuadrant, string> = {
  Stars: '#0f5c6b',
  Plowhorses: '#9a6b12',
  Puzzles: '#3d5a99',
  Dogs: '#8a4b3a',
}

interface PosAnalyzerProps {
  weekly: TrendPoint[]
  monthly: TrendPoint[]
  weekday: NamedValue[]
  daypart: NamedValue[]
  categoryMix: NamedValue[]
  items: MenuEngineeringItem[]
  popularityThreshold: number
  marginThreshold: number
  onExportCsv: () => void
  onPrint: () => void
}

export function PosAnalyzer({
  weekly,
  monthly,
  weekday,
  daypart,
  categoryMix,
  items,
  popularityThreshold,
  marginThreshold,
  onExportCsv,
  onPrint,
}: PosAnalyzerProps) {
  const [grain, setGrain] = useState<'week' | 'month'>('week')
  const [quadrant, setQuadrant] = useState<'All' | MenuQuadrant>('All')
  const trend = grain === 'week' ? weekly : monthly
  const filtered = useMemo(
    () => (quadrant === 'All' ? items : items.filter((item) => item.quadrant === quadrant)),
    [items, quadrant],
  )

  return (
    <>
      <section className="card">
        <div className="toolbar" style={{ justifyContent: 'space-between' }}>
          <div>
            <h3>Revenue trend</h3>
            <p className="muted small">Net sales rolled up by week or calendar month.</p>
          </div>
          <div className="actions">
            <button className={`btn ${grain === 'week' ? 'primary' : ''}`} onClick={() => setGrain('week')}>
              Weekly
            </button>
            <button className={`btn ${grain === 'month' ? 'primary' : ''}`} onClick={() => setGrain('month')}>
              Monthly
            </button>
            <button className="btn" onClick={onExportCsv}>
              Export KPI CSV
            </button>
            <button className="btn spice" onClick={onPrint}>
              Printable summary
            </button>
          </div>
        </div>
        <div className="chart-wrap">
          <ResponsiveContainer>
            <LineChart data={trend}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd3" />
              <XAxis dataKey="label" tick={{ fontSize: 12 }} />
              <YAxis tickFormatter={(value) => `$${Math.round(Number(value) / 1000)}k`} />
              <Tooltip formatter={(value) => formatCurrency(Number(value))} />
              <Line type="monotone" dataKey="revenue" stroke="#c45c26" strokeWidth={3} dot={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="grid-3">
        <ChartCard title="Day of week" data={weekday} />
        <ChartCard title="Daypart" data={daypart} />
        <ChartCard title="Category mix" data={categoryMix} />
      </section>

      <section className="card">
        <h3>Menu engineering matrix</h3>
        <p className="muted small">
          Popularity uses units sold. High popularity starts at 70% of average item volume (
          {formatNumber(popularityThreshold, 0)} units). High margin starts at the average contribution
          margin ({formatCurrencyExact(marginThreshold)}).
        </p>
        <div className="legend" style={{ margin: '10px 0' }}>
          {Object.keys(QUADRANT_COLORS).map((name) => (
            <span key={name}>
              <span className={`tag ${name}`}>{name}</span>
            </span>
          ))}
        </div>
        <div className="chart-wrap" style={{ height: 340 }}>
          <ResponsiveContainer>
            <ScatterChart>
              <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd3" />
              <XAxis
                type="number"
                dataKey="unitsSold"
                name="Units sold"
                tick={{ fontSize: 12 }}
              />
              <YAxis
                type="number"
                dataKey="contributionMargin"
                name="Contribution margin"
                tickFormatter={(value) => `$${Number(value).toFixed(0)}`}
              />
              <ZAxis range={[80, 80]} />
              <Tooltip
                cursor={{ strokeDasharray: '3 3' }}
                formatter={(value, name) =>
                  name === 'contributionMargin'
                    ? formatCurrencyExact(Number(value))
                    : formatNumber(Number(value))
                }
                labelFormatter={(_, payload) => payload?.[0]?.payload?.menuItem ?? ''}
              />
              <Scatter data={items}>
                {items.map((item) => (
                  <Cell key={item.menuItem} fill={QUADRANT_COLORS[item.quadrant]} />
                ))}
              </Scatter>
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </section>

      <section className="card">
        <div className="toolbar" style={{ justifyContent: 'space-between' }}>
          <div>
            <h3>Operator actions by quadrant</h3>
            <p className="muted small">Filter the table, then use the plain-English recommendation.</p>
          </div>
          <select value={quadrant} onChange={(event) => setQuadrant(event.target.value as 'All' | MenuQuadrant)}>
            <option>All</option>
            <option>Stars</option>
            <option>Plowhorses</option>
            <option>Puzzles</option>
            <option>Dogs</option>
          </select>
        </div>
        <div className="table-wrap" style={{ marginTop: 12 }}>
          <table>
            <thead>
              <tr>
                <th>Item</th>
                <th>Quadrant</th>
                <th className="num">Units</th>
                <th className="num">Mix</th>
                <th className="num">Price</th>
                <th className="num">Margin</th>
                <th>Recommendation</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((item) => (
                <tr key={item.menuItem}>
                  <td>{item.menuItem}</td>
                  <td>
                    <span className={`tag ${item.quadrant}`}>{item.quadrant}</span>
                  </td>
                  <td className="num">{formatNumber(item.unitsSold)}</td>
                  <td className="num">{formatPct(item.mixPct)}</td>
                  <td className="num">{formatCurrencyExact(item.menuPrice)}</td>
                  <td className="num">{formatCurrencyExact(item.contributionMargin)}</td>
                  <td style={{ whiteSpace: 'normal', minWidth: 280 }}>{item.recommendation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </>
  )
}

function ChartCard({ title, data }: { title: string; data: NamedValue[] }) {
  return (
    <article className="card">
      <h3>{title}</h3>
      <div className="chart-wrap">
        <ResponsiveContainer>
          <BarChart data={data}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e6dfd3" />
            <XAxis dataKey="name" tick={{ fontSize: 12 }} />
            <YAxis tickFormatter={(value) => `$${Math.round(Number(value) / 1000)}k`} />
            <Tooltip formatter={(value) => formatCurrency(Number(value))} />
            <Bar dataKey="value" fill="#0f5c6b" radius={[8, 8, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </article>
  )
}
