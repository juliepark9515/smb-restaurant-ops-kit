import Papa from 'papaparse'
import type {
  Daypart,
  OpsDataset,
  ParseIssue,
  ParseResult,
  PosSale,
  RecipeLine,
  VendorInvoice,
} from '../types'

const DAYPARTS: Daypart[] = ['Lunch', 'Dinner', 'Late Night']

function normalizeHeader(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[%$]/g, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
}

function asRecord(row: Record<string, unknown>): Record<string, string> {
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(row)) {
    out[normalizeHeader(key)] = value == null ? '' : String(value).trim()
  }
  return out
}

function pick(row: Record<string, string>, aliases: string[]): string {
  for (const alias of aliases) {
    const value = row[alias]
    if (value) return value
  }
  return ''
}

function parseNumber(value: string): number | null {
  if (!value) return null
  const cleaned = value.replace(/[$,]/g, '').replace(/%/g, '')
  const n = Number(cleaned)
  return Number.isFinite(n) ? n : null
}

function parseDate(value: string): string | null {
  if (!value) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value
  const parsed = new Date(value)
  if (Number.isNaN(parsed.getTime())) return null
  return parsed.toISOString().slice(0, 10)
}

function parseDaypart(value: string): Daypart | null {
  const normalized = value.trim().toLowerCase().replace(/[_-]+/g, ' ')
  if (normalized === 'lunch' || normalized === 'midday') return 'Lunch'
  if (normalized === 'dinner' || normalized === 'evening') return 'Dinner'
  if (normalized === 'late night' || normalized === 'latenight' || normalized === 'late') {
    return 'Late Night'
  }
  return DAYPARTS.includes(value as Daypart) ? (value as Daypart) : null
}

function parseCsv(text: string): Record<string, string>[] {
  const parsed = Papa.parse<Record<string, unknown>>(text, {
    header: true,
    skipEmptyLines: 'greedy',
    transformHeader: (header) => header.trim(),
  })
  return (parsed.data ?? []).map(asRecord)
}

export function parsePosCsv(text: string, file = 'POS sales'): ParseResult<PosSale> {
  const issues: ParseIssue[] = []
  const rows: PosSale[] = []
  parseCsv(text).forEach((raw, index) => {
    const row = index + 2
    const date = parseDate(pick(raw, ['date', 'business_date', 'order_date', 'sold_on']))
    const daypart = parseDaypart(pick(raw, ['daypart', 'day_part', 'meal_period', 'service']))
    const itemName = pick(raw, ['item_name', 'item', 'menu_item', 'name'])
    const category = pick(raw, ['category', 'menu_category', 'sales_category']) || 'Uncategorized'
    const unitsSold = parseNumber(pick(raw, ['units_sold', 'qty', 'quantity', 'count', 'item_qty']))
    const grossSales = parseNumber(pick(raw, ['gross_sales', 'gross', 'sales']))
    const discounts = parseNumber(pick(raw, ['discounts', 'discount', 'comps'])) ?? 0
    const netSales =
      parseNumber(pick(raw, ['net_sales', 'net'])) ??
      (grossSales != null ? grossSales - discounts : null)

    if (!date || !daypart || !itemName || unitsSold == null || grossSales == null || netSales == null) {
      issues.push({
        file,
        row,
        message: 'Missing or invalid date, daypart, item, units, or sales fields.',
      })
      return
    }

    rows.push({
      date,
      daypart,
      itemName,
      category,
      unitsSold,
      grossSales,
      discounts,
      netSales,
    })
  })
  return { rows, issues }
}

export function parseInvoiceCsv(text: string, file = 'Vendor invoices'): ParseResult<VendorInvoice> {
  const issues: ParseIssue[] = []
  const rows: VendorInvoice[] = []
  parseCsv(text).forEach((raw, index) => {
    const row = index + 2
    const date = parseDate(pick(raw, ['date', 'invoice_date', 'received_date']))
    const vendor = pick(raw, ['vendor', 'supplier', 'vendor_name'])
    const ingredient = pick(raw, ['ingredient', 'item', 'product', 'sku'])
    const unit = pick(raw, ['unit', 'uom', 'unit_of_measure'])
    const packSize = parseNumber(pick(raw, ['pack_size', 'pack', 'case_size']))
    const unitPrice = parseNumber(pick(raw, ['unit_price', 'pack_price', 'price', 'case_price']))
    const qtyPurchased = parseNumber(pick(raw, ['qty_purchased', 'qty', 'quantity', 'cases']))

    if (
      !date ||
      !vendor ||
      !ingredient ||
      !unit ||
      packSize == null ||
      packSize <= 0 ||
      unitPrice == null ||
      qtyPurchased == null
    ) {
      issues.push({
        file,
        row,
        message: 'Missing or invalid invoice date, vendor, ingredient, pack, price, or quantity.',
      })
      return
    }

    rows.push({
      date,
      vendor,
      ingredient,
      unit,
      packSize,
      unitPrice,
      qtyPurchased,
    })
  })
  return { rows, issues }
}

export function parseRecipeCsv(text: string, file = 'Recipe & menu cost'): ParseResult<RecipeLine> {
  const issues: ParseIssue[] = []
  const rows: RecipeLine[] = []
  parseCsv(text).forEach((raw, index) => {
    const row = index + 2
    const menuItem = pick(raw, ['menu_item', 'item_name', 'item', 'dish'])
    const category = pick(raw, ['category', 'menu_category']) || 'Uncategorized'
    const menuPrice = parseNumber(pick(raw, ['menu_price', 'price', 'selling_price']))
    const ingredient = pick(raw, ['ingredient', 'component'])
    const qtyPerServing = parseNumber(pick(raw, ['qty_per_serving', 'qty', 'quantity', 'recipe_qty']))
    const unit = pick(raw, ['unit', 'uom'])

    if (!menuItem || menuPrice == null || !ingredient || qtyPerServing == null || !unit) {
      issues.push({
        file,
        row,
        message: 'Missing or invalid menu item, price, ingredient, quantity, or unit.',
      })
      return
    }

    rows.push({
      menuItem,
      category,
      menuPrice,
      ingredient,
      qtyPerServing,
      unit,
    })
  })
  return { rows, issues }
}

export function parseDataset(files: {
  pos: string
  invoices: string
  recipes: string
}): { dataset: OpsDataset; issues: ParseIssue[] } {
  const pos = parsePosCsv(files.pos)
  const invoices = parseInvoiceCsv(files.invoices)
  const recipes = parseRecipeCsv(files.recipes)
  return {
    dataset: {
      pos: pos.rows,
      invoices: invoices.rows,
      recipes: recipes.rows,
    },
    issues: [...pos.issues, ...invoices.issues, ...recipes.issues],
  }
}

export function toCsv(headers: string[], rows: Array<Record<string, string | number>>): string {
  const escape = (value: string | number) => {
    const s = String(value)
    return /[",\n]/.test(s) ? `"${s.replaceAll('"', '""')}"` : s
  }
  return [headers.join(','), ...rows.map((row) => headers.map((h) => escape(row[h] ?? '')).join(','))].join(
    '\n',
  )
}
