import { useMemo, useState } from 'react'
import { Overview } from './components/Overview'
import { OperatorGuide } from './components/OperatorGuide'
import { PosAnalyzer } from './components/PosAnalyzer'
import { VendorOptimizer } from './components/VendorOptimizer'
import { loadSampleDataset, SAMPLE_CSV, SAMPLE_RESTAURANT, TEMPLATE_CSV, TEMPLATE_FILES } from './data/sampleDataset'
import {
  breakdownBy,
  compareVendors,
  detectPriceSpikes,
  dishCosts,
  kpiSummary,
  menuEngineering,
  revenueTrend,
} from './lib/analytics'
import { parseDataset } from './lib/csv'
import { downloadText } from './lib/format'
import { kpiReportCsv, printableSummaryHtml } from './lib/report'
import type { AnalyticsSettings, DataSource, OpsDataset, ParseIssue } from './types'
import { DEFAULT_SETTINGS } from './types'

type Tab = 'overview' | 'vendors' | 'pos' | 'guide'

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'overview', label: 'Executive Overview' },
  { id: 'vendors', label: 'Vendor & Food Cost' },
  { id: 'pos', label: 'POS & Menu Engineering' },
  { id: 'guide', label: 'Operator Guide' },
]

const sampleLoad = loadSampleDataset()

export default function App() {
  const [tab, setTab] = useState<Tab>('overview')
  const [source, setSource] = useState<DataSource>('sample')
  const [customDataset, setCustomDataset] = useState<OpsDataset | null>(null)
  const [issues, setIssues] = useState<ParseIssue[]>(sampleLoad.issues)
  const [settings, setSettings] = useState<AnalyticsSettings>(DEFAULT_SETTINGS)
  const [pending, setPending] = useState<{ pos?: string; invoices?: string; recipes?: string }>({})

  const dataset = source === 'custom' && customDataset ? customDataset : sampleLoad.dataset

  const analytics = useMemo(() => {
    return {
      kpis: kpiSummary(dataset, settings),
      spikes: detectPriceSpikes(dataset, settings),
      comparisons: compareVendors(dataset),
      dishes: dishCosts(dataset, settings),
      engineering: menuEngineering(dataset, settings),
      weekly: revenueTrend(dataset, 'week'),
      monthly: revenueTrend(dataset, 'month'),
      weekday: breakdownBy(dataset, 'weekday'),
      daypart: breakdownBy(dataset, 'daypart'),
      categoryMix: breakdownBy(dataset, 'category'),
    }
  }, [dataset, settings])

  async function readFile(file: File): Promise<string> {
    return file.text()
  }

  async function onUpload(kind: 'pos' | 'invoices' | 'recipes', file: File | undefined) {
    if (!file) return
    const text = await readFile(file)
    const next = { ...pending, [kind]: text }
    setPending(next)
    if (next.pos && next.invoices && next.recipes) {
      const parsed = parseDataset({
        pos: next.pos,
        invoices: next.invoices,
        recipes: next.recipes,
      })
      setIssues(parsed.issues)
      if (parsed.dataset.pos.length && parsed.dataset.invoices.length && parsed.dataset.recipes.length) {
        setCustomDataset(parsed.dataset)
        setSource('custom')
      }
    } else {
      setIssues([
        {
          file: 'Upload',
          row: 0,
          message: 'Upload all three CSVs to switch off the sample dataset.',
        },
      ])
    }
  }

  function useSample() {
    setSource('sample')
    setCustomDataset(null)
    setPending({})
    setIssues(sampleLoad.issues)
  }

  function downloadTemplates() {
    for (const file of TEMPLATE_FILES) {
      downloadText(file.filename, TEMPLATE_CSV[file.key])
    }
  }

  function downloadSamples() {
    downloadText('harbor-spice-pos-sales.csv', SAMPLE_CSV.pos)
    downloadText('harbor-spice-vendor-invoices.csv', SAMPLE_CSV.invoices)
    downloadText('harbor-spice-recipe-menu-cost.csv', SAMPLE_CSV.recipes)
  }

  function exportReport() {
    downloadText('harbor-spice-kpi-food-cost-summary.csv', kpiReportCsv(dataset, settings))
  }

  function printReport() {
    const popup = window.open('', '_blank', 'noopener,noreferrer,width=960,height=720')
    if (!popup) {
      window.print()
      return
    }
    popup.document.write(printableSummaryHtml(dataset, settings))
    popup.document.close()
    popup.focus()
    popup.print()
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" />
            <div>
              <strong>SMB Restaurant Ops Kit</strong>
              <span>
                {SAMPLE_RESTAURANT.name} · {SAMPLE_RESTAURANT.concept}
              </span>
            </div>
          </div>
          <div className="privacy-pill">CSV files stay on this device</div>
        </div>
        <nav className="nav">
          {TABS.map((item) => (
            <button
              key={item.id}
              className={tab === item.id ? 'active' : ''}
              onClick={() => setTab(item.id)}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="page">
        <section className="banner no-print">
          <div>
            <h2>Food cost, vendor spikes, and menu engineering — without a server</h2>
            <p className="muted">
              Built for U.S. independent restaurants and small franchise groups. The app opens on a
              rich 90-day synthetic sample for {SAMPLE_RESTAURANT.name}. Upload your own Toast,
              Square, or Clover-style CSVs whenever you are ready.
            </p>
          </div>
          <div className="banner-row">
            <button className={`btn ${source === 'sample' ? 'primary' : ''}`} onClick={useSample}>
              Use 90-day sample
            </button>
            <label className="file-btn">
              Upload POS CSV
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => void onUpload('pos', event.target.files?.[0])}
              />
            </label>
            <label className="file-btn">
              Upload invoices CSV
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => void onUpload('invoices', event.target.files?.[0])}
              />
            </label>
            <label className="file-btn">
              Upload recipes CSV
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(event) => void onUpload('recipes', event.target.files?.[0])}
              />
            </label>
            <button className="btn" onClick={downloadTemplates}>
              Download CSV templates
            </button>
            <button className="btn" onClick={downloadSamples}>
              Download sample CSVs
            </button>
          </div>
          <div className="controls">
            <label>
              Spike threshold %
              <input
                type="number"
                min="1"
                max="50"
                step="0.5"
                value={settings.spikeThresholdPct}
                onChange={(event) =>
                  setSettings((prev) => ({ ...prev, spikeThresholdPct: Number(event.target.value) }))
                }
              />
            </label>
            <label>
              Target food cost %
              <input
                type="number"
                min="10"
                max="60"
                step="0.5"
                value={settings.targetFoodCostPct}
                onChange={(event) =>
                  setSettings((prev) => ({ ...prev, targetFoodCostPct: Number(event.target.value) }))
                }
              />
            </label>
            <label>
              Data source
              <input readOnly value={source === 'sample' ? 'Built-in 90-day sample' : 'Custom CSV upload'} />
            </label>
            <label>
              Loaded rows
              <input
                readOnly
                value={`${dataset.pos.length} POS · ${dataset.invoices.length} invoices · ${dataset.recipes.length} recipe lines`}
              />
            </label>
          </div>
          {issues.length > 0 ? (
            <div className="issue">
              {issues[0].message}
              {issues.length > 1 ? ` (+${issues.length - 1} more)` : ''}
            </div>
          ) : null}
        </section>

        {tab === 'overview' ? (
          <Overview
            kpis={analytics.kpis}
            spikes={analytics.spikes}
            dishes={analytics.dishes}
            categoryMix={analytics.categoryMix}
          />
        ) : null}
        {tab === 'vendors' ? (
          <VendorOptimizer
            dataset={dataset}
            settings={settings}
            spikes={analytics.spikes}
            comparisons={analytics.comparisons}
            dishes={analytics.dishes}
          />
        ) : null}
        {tab === 'pos' ? (
          <PosAnalyzer
            weekly={analytics.weekly}
            monthly={analytics.monthly}
            weekday={analytics.weekday}
            daypart={analytics.daypart}
            categoryMix={analytics.categoryMix}
            items={analytics.engineering.items}
            popularityThreshold={analytics.engineering.popularityThreshold}
            marginThreshold={analytics.engineering.marginThreshold}
            onExportCsv={exportReport}
            onPrint={printReport}
          />
        ) : null}
        {tab === 'guide' ? <OperatorGuide /> : null}

        <p className="footer-note">
          Open-source MIT toolkit. Sample restaurant, suppliers, prices, and sales are fictional.
          Calculations run locally after CSV parse.
        </p>
      </main>
    </div>
  )
}
