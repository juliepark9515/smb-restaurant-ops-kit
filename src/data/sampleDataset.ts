import posCsv from '../../examples/pos-sales.csv?raw'
import invoiceCsv from '../../examples/vendor-invoices.csv?raw'
import recipeCsv from '../../examples/recipe-menu-cost.csv?raw'
import posTemplate from '../../examples/templates/pos-sales-template.csv?raw'
import invoiceTemplate from '../../examples/templates/vendor-invoices-template.csv?raw'
import recipeTemplate from '../../examples/templates/recipe-menu-cost-template.csv?raw'
import { parseDataset } from '../lib/csv'
import type { OpsDataset, ParseIssue } from '../types'

export const SAMPLE_RESTAURANT = {
  name: 'Harbor & Spice Kitchen',
  concept: 'U.S. fast-casual',
  city: 'fictional coastal market',
}

export const SAMPLE_CSV = {
  pos: posCsv,
  invoices: invoiceCsv,
  recipes: recipeCsv,
}

export const TEMPLATE_CSV = {
  pos: posTemplate,
  invoices: invoiceTemplate,
  recipes: recipeTemplate,
}

export const TEMPLATE_FILES = [
  { key: 'pos' as const, filename: 'pos-sales-template.csv', label: 'POS Sales CSV' },
  { key: 'invoices' as const, filename: 'vendor-invoices-template.csv', label: 'Vendor Invoices CSV' },
  { key: 'recipes' as const, filename: 'recipe-menu-cost-template.csv', label: 'Recipe & Menu Cost CSV' },
]

export function loadSampleDataset(): { dataset: OpsDataset; issues: ParseIssue[] } {
  return parseDataset(SAMPLE_CSV)
}
