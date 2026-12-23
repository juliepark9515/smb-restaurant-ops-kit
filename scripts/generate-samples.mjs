#!/usr/bin/env node
/**
 * Generates 90-day synthetic CSVs for Harbor & Spice Kitchen.
 * All names, prices, and volumes are fictional.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a += 0x6d2b79f5
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const rand = mulberry32(20261223)

function pickNoise(spread) {
  return 1 + (rand() * 2 - 1) * spread
}

function round2(n) {
  return Math.round(n * 100) / 100
}

function round4(n) {
  return Math.round(n * 10000) / 10000
}

function isoDate(d) {
  return d.toISOString().slice(0, 10)
}

function addDays(iso, days) {
  const d = new Date(`${iso}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return isoDate(d)
}

function csvEscape(value) {
  const s = String(value)
  if (/[",\n]/.test(s)) return `"${s.replaceAll('"', '""')}"`
  return s
}

function toCsv(headers, rows) {
  const lines = [headers.join(',')]
  for (const row of rows) {
    lines.push(headers.map((h) => csvEscape(row[h])).join(','))
  }
  return `${lines.join('\n')}\n`
}

const START = '2026-09-25'
const DAYS = 90
const END = addDays(START, DAYS - 1)

const VENDORS = {
  coastal: 'Coastal Provisions Co.',
  midwest: 'Midwest Harvest Foods',
  harborline: 'Harborline Wholesale',
}

/** unitCost is dollars per recipe unit. packPrice = unitCost * packSize. */
const INGREDIENTS = [
  { name: 'Chicken Breast', unit: 'lb', packSize: 40, unitCost: 2.95, vendors: ['midwest', 'harborline'], spike: 1.136 },
  { name: 'Chicken Thigh', unit: 'lb', packSize: 40, unitCost: 2.08, vendors: ['midwest', 'harborline'] },
  { name: 'Turkey Breast', unit: 'lb', packSize: 20, unitCost: 4.35, vendors: ['midwest'] },
  { name: 'Chickpeas', unit: 'lb', packSize: 25, unitCost: 1.08, vendors: ['midwest', 'harborline'] },
  { name: 'Jasmine Rice', unit: 'lb', packSize: 50, unitCost: 0.7, vendors: ['midwest', 'harborline'] },
  { name: 'Quinoa', unit: 'lb', packSize: 25, unitCost: 2.35, vendors: ['midwest'] },
  { name: 'Brioche Bun', unit: 'each', packSize: 48, unitCost: 0.46, vendors: ['harborline', 'midwest'] },
  { name: 'Flour Tortilla', unit: 'each', packSize: 120, unitCost: 0.21, vendors: ['harborline'] },
  { name: 'Russet Potato', unit: 'lb', packSize: 50, unitCost: 0.46, vendors: ['coastal', 'harborline'] },
  { name: 'Sweet Potato', unit: 'lb', packSize: 40, unitCost: 0.82, vendors: ['coastal'] },
  { name: 'Romaine', unit: 'lb', packSize: 24, unitCost: 1.45, vendors: ['coastal', 'harborline'], spike: 1.186 },
  { name: 'Kale', unit: 'lb', packSize: 12, unitCost: 2.05, vendors: ['coastal'] },
  { name: 'Tomato', unit: 'lb', packSize: 25, unitCost: 1.52, vendors: ['coastal', 'harborline'] },
  { name: 'Cucumber', unit: 'lb', packSize: 20, unitCost: 1.18, vendors: ['coastal'] },
  { name: 'Red Onion', unit: 'lb', packSize: 25, unitCost: 0.76, vendors: ['coastal', 'harborline'] },
  { name: 'Avocado', unit: 'each', packSize: 48, unitCost: 1.12, vendors: ['coastal', 'harborline'], spike: 1.321 },
  { name: 'Cilantro', unit: 'lb', packSize: 6, unitCost: 4.4, vendors: ['coastal'] },
  { name: 'Jalapeño', unit: 'lb', packSize: 10, unitCost: 1.75, vendors: ['coastal'] },
  { name: 'Lemon', unit: 'each', packSize: 95, unitCost: 0.34, vendors: ['coastal', 'harborline'] },
  { name: 'Cheddar', unit: 'lb', packSize: 20, unitCost: 3.55, vendors: ['midwest', 'harborline'] },
  { name: 'Mayonnaise', unit: 'gal', packSize: 4, unitCost: 17.6, vendors: ['harborline', 'midwest'] },
  { name: 'Hot Sauce', unit: 'gal', packSize: 4, unitCost: 21.5, vendors: ['harborline'] },
  { name: 'Teriyaki Sauce', unit: 'gal', packSize: 4, unitCost: 16.2, vendors: ['harborline'] },
  { name: 'Ranch Dressing', unit: 'gal', packSize: 4, unitCost: 13.8, vendors: ['harborline'] },
  { name: 'Hot Honey', unit: 'gal', packSize: 1, unitCost: 27.5, vendors: ['harborline'] },
  { name: 'Olive Oil', unit: 'gal', packSize: 6, unitCost: 19.8, vendors: ['harborline', 'midwest'], spike: 1.237 },
  { name: 'Fryer Oil', unit: 'gal', packSize: 35, unitCost: 15.6, vendors: ['harborline'] },
  { name: 'Seasoning Blend', unit: 'lb', packSize: 10, unitCost: 6.1, vendors: ['midwest'] },
  { name: 'Chicken Breading', unit: 'lb', packSize: 25, unitCost: 1.82, vendors: ['midwest', 'harborline'] },
  { name: 'Macaroni', unit: 'lb', packSize: 20, unitCost: 1.12, vendors: ['midwest'] },
  { name: 'Cheese Sauce', unit: 'gal', packSize: 4, unitCost: 12.2, vendors: ['harborline'] },
  { name: 'Coleslaw Mix', unit: 'lb', packSize: 20, unitCost: 1.32, vendors: ['coastal', 'harborline'] },
  { name: 'Lemonade Concentrate', unit: 'gal', packSize: 4, unitCost: 17.6, vendors: ['harborline'] },
  { name: 'Black Tea', unit: 'lb', packSize: 5, unitCost: 8.4, vendors: ['harborline'] },
  { name: 'Sparkling Water', unit: 'each', packSize: 24, unitCost: 0.41, vendors: ['harborline'] },
  { name: 'Coffee Beans', unit: 'lb', packSize: 5, unitCost: 12.2, vendors: ['harborline', 'midwest'], spike: 1.131 },
  { name: 'Compostable Bowl', unit: 'each', packSize: 300, unitCost: 0.18, vendors: ['harborline'] },
  { name: 'Bowl Lid', unit: 'each', packSize: 300, unitCost: 0.08, vendors: ['harborline'] },
  { name: 'Sandwich Wrap', unit: 'each', packSize: 1000, unitCost: 0.06, vendors: ['harborline'] },
  { name: 'Fry Boat', unit: 'each', packSize: 500, unitCost: 0.09, vendors: ['harborline'] },
  { name: 'Cold Cup', unit: 'each', packSize: 600, unitCost: 0.11, vendors: ['harborline'] },
  { name: 'Cup Lid', unit: 'each', packSize: 600, unitCost: 0.04, vendors: ['harborline'] },
  { name: 'Side Cup', unit: 'each', packSize: 500, unitCost: 0.05, vendors: ['harborline'] },
]

const MENU = [
  {
    name: 'Harbor Chicken Bowl',
    category: 'Bowls',
    price: 14.5,
    dailyUnits: 52,
    recipe: [
      ['Chicken Breast', 0.375],
      ['Jasmine Rice', 0.3],
      ['Romaine', 0.12],
      ['Tomato', 0.08],
      ['Cucumber', 0.06],
      ['Avocado', 0.25],
      ['Cilantro', 0.01],
      ['Olive Oil', 0.004],
      ['Seasoning Blend', 0.01],
      ['Compostable Bowl', 1],
      ['Bowl Lid', 1],
    ],
  },
  {
    name: 'Spice Fire Bowl',
    category: 'Bowls',
    price: 15.0,
    dailyUnits: 17,
    recipe: [
      ['Chicken Thigh', 0.375],
      ['Jasmine Rice', 0.3],
      ['Kale', 0.1],
      ['Jalapeño', 0.03],
      ['Red Onion', 0.05],
      ['Hot Sauce', 0.003],
      ['Hot Honey', 0.002],
      ['Olive Oil', 0.003],
      ['Compostable Bowl', 1],
      ['Bowl Lid', 1],
    ],
  },
  {
    name: 'Garden Grain Bowl',
    category: 'Bowls',
    price: 13.5,
    dailyUnits: 21,
    recipe: [
      ['Chickpeas', 0.25],
      ['Quinoa', 0.22],
      ['Kale', 0.12],
      ['Tomato', 0.08],
      ['Cucumber', 0.08],
      ['Avocado', 0.5],
      ['Lemon', 0.25],
      ['Olive Oil', 0.005],
      ['Compostable Bowl', 1],
      ['Bowl Lid', 1],
    ],
  },
  {
    name: 'Teriyaki Crunch Bowl',
    category: 'Bowls',
    price: 14.75,
    dailyUnits: 15,
    recipe: [
      ['Chicken Thigh', 0.35],
      ['Jasmine Rice', 0.32],
      ['Coleslaw Mix', 0.15],
      ['Teriyaki Sauce', 0.006],
      ['Seasoning Blend', 0.008],
      ['Compostable Bowl', 1],
      ['Bowl Lid', 1],
    ],
  },
  {
    name: 'Crispy Chicken Sandwich',
    category: 'Sandwiches',
    price: 12.5,
    dailyUnits: 38,
    recipe: [
      ['Chicken Breast', 0.4],
      ['Brioche Bun', 1],
      ['Romaine', 0.05],
      ['Tomato', 0.06],
      ['Mayonnaise', 0.004],
      ['Chicken Breading', 0.06],
      ['Fryer Oil', 0.008],
      ['Sandwich Wrap', 1],
    ],
  },
  {
    name: 'Nashville Heat Sandwich',
    category: 'Sandwiches',
    price: 13.25,
    dailyUnits: 19,
    recipe: [
      ['Chicken Breast', 0.4],
      ['Brioche Bun', 1],
      ['Hot Sauce', 0.005],
      ['Coleslaw Mix', 0.08],
      ['Chicken Breading', 0.06],
      ['Fryer Oil', 0.008],
      ['Sandwich Wrap', 1],
    ],
  },
  {
    name: 'Herb Turkey Club',
    category: 'Sandwiches',
    price: 12.75,
    dailyUnits: 14,
    recipe: [
      ['Turkey Breast', 0.3],
      ['Brioche Bun', 1],
      ['Romaine', 0.06],
      ['Tomato', 0.06],
      ['Cheddar', 0.06],
      ['Mayonnaise', 0.003],
      ['Sandwich Wrap', 1],
    ],
  },
  {
    name: 'Spicy Veggie Melt',
    category: 'Sandwiches',
    price: 8.75,
    dailyUnits: 7,
    recipe: [
      ['Chickpeas', 0.22],
      ['Avocado', 1],
      ['Cheddar', 0.12],
      ['Brioche Bun', 1],
      ['Tomato', 0.08],
      ['Red Onion', 0.04],
      ['Jalapeño', 0.02],
      ['Mayonnaise', 0.004],
      ['Sandwich Wrap', 1],
    ],
  },
  {
    name: 'Classic Chicken Tenders',
    category: 'Chicken',
    price: 9.5,
    dailyUnits: 44,
    recipe: [
      ['Chicken Breast', 0.55],
      ['Chicken Breading', 0.08],
      ['Fryer Oil', 0.012],
      ['Ranch Dressing', 0.004],
      ['Fry Boat', 1],
    ],
  },
  {
    name: 'Hot Honey Tenders',
    category: 'Chicken',
    price: 12.25,
    dailyUnits: 23,
    recipe: [
      ['Chicken Breast', 0.55],
      ['Chicken Breading', 0.08],
      ['Fryer Oil', 0.012],
      ['Hot Honey', 0.004],
      ['Ranch Dressing', 0.003],
      ['Fry Boat', 1],
    ],
  },
  {
    name: 'Grilled Chicken Plate',
    category: 'Chicken',
    price: 13.75,
    dailyUnits: 13,
    recipe: [
      ['Chicken Breast', 0.45],
      ['Jasmine Rice', 0.28],
      ['Romaine', 0.1],
      ['Tomato', 0.07],
      ['Olive Oil', 0.004],
      ['Seasoning Blend', 0.01],
      ['Compostable Bowl', 1],
      ['Bowl Lid', 1],
    ],
  },
  {
    name: 'Seasoned Fries',
    category: 'Sides',
    price: 3.75,
    dailyUnits: 78,
    recipe: [
      ['Russet Potato', 0.55],
      ['Fryer Oil', 0.015],
      ['Seasoning Blend', 0.015],
      ['Fry Boat', 1],
    ],
  },
  {
    name: 'Sweet Potato Wedges',
    category: 'Sides',
    price: 5.0,
    dailyUnits: 27,
    recipe: [
      ['Sweet Potato', 0.5],
      ['Fryer Oil', 0.012],
      ['Seasoning Blend', 0.012],
      ['Fry Boat', 1],
    ],
  },
  {
    name: 'House Slaw',
    category: 'Sides',
    price: 3.75,
    dailyUnits: 16,
    recipe: [
      ['Coleslaw Mix', 0.28],
      ['Mayonnaise', 0.003],
      ['Lemon', 0.1],
      ['Side Cup', 1],
    ],
  },
  {
    name: 'Mac & Cheese',
    category: 'Sides',
    price: 5.25,
    dailyUnits: 25,
    recipe: [
      ['Macaroni', 0.25],
      ['Cheese Sauce', 0.012],
      ['Cheddar', 0.04],
      ['Side Cup', 1],
    ],
  },
  {
    name: 'Side Salad',
    category: 'Sides',
    price: 4.25,
    dailyUnits: 15,
    recipe: [
      ['Romaine', 0.2],
      ['Tomato', 0.06],
      ['Cucumber', 0.06],
      ['Ranch Dressing', 0.003],
      ['Side Cup', 1],
    ],
  },
  {
    name: 'Fresh Lemonade',
    category: 'Beverages',
    price: 3.5,
    dailyUnits: 46,
    recipe: [
      ['Lemonade Concentrate', 0.008],
      ['Lemon', 0.2],
      ['Cold Cup', 1],
      ['Cup Lid', 1],
    ],
  },
  {
    name: 'Iced Tea',
    category: 'Beverages',
    price: 2.95,
    dailyUnits: 58,
    recipe: [
      ['Black Tea', 0.012],
      ['Lemon', 0.1],
      ['Cold Cup', 1],
      ['Cup Lid', 1],
    ],
  },
  {
    name: 'Sparkling Citrus',
    category: 'Beverages',
    price: 3.75,
    dailyUnits: 18,
    recipe: [
      ['Sparkling Water', 1],
      ['Lemon', 0.15],
      ['Cold Cup', 1],
      ['Cup Lid', 1],
    ],
  },
  {
    name: 'Cold Brew',
    category: 'Beverages',
    price: 4.25,
    dailyUnits: 24,
    recipe: [
      ['Coffee Beans', 0.045],
      ['Cold Cup', 1],
      ['Cup Lid', 1],
    ],
  },
]

const DOW = [0.92, 0.78, 0.85, 0.95, 1.05, 1.22, 1.28]
const DAYPARTS = [
  { name: 'Lunch', share: 0.48 },
  { name: 'Dinner', share: 0.4 },
  { name: 'Late Night', share: 0.12 },
]

function vendorPriceFactor(vendorKey, ingredient) {
  if (vendorKey === 'harborline' && ingredient.vendors.includes('coastal')) return 0.94
  if (vendorKey === 'harborline' && ingredient.name === 'Chicken Breast') return 0.97
  if (vendorKey === 'midwest' && ingredient.name === 'Olive Oil') return 1.06
  if (vendorKey === 'midwest' && ingredient.name === 'Coffee Beans') return 1.04
  if (vendorKey === 'coastal') return 1
  return 1
}

function generatePos() {
  const rows = []
  for (let i = 0; i < DAYS; i += 1) {
    const date = addDays(START, i)
    const dow = new Date(`${date}T00:00:00Z`).getUTCDay()
    const weekendBoost = DOW[dow]
    const promo = i % 17 === 0
    for (const item of MENU) {
      for (const part of DAYPARTS) {
        let share = part.share
        if (item.category === 'Beverages' && part.name === 'Lunch') share = 0.52
        if (item.category === 'Chicken' && part.name === 'Late Night') share = 0.18
        if (item.category === 'Sides' && part.name === 'Late Night') share = 0.16
        const units = Math.max(
          0,
          Math.round(item.dailyUnits * share * weekendBoost * pickNoise(0.12)),
        )
        if (units === 0) continue
        const gross = round2(units * item.price)
        const discountRate = promo ? 0.08 : rand() < 0.18 ? 0.03 : 0
        const discounts = round2(gross * discountRate)
        rows.push({
          date,
          daypart: part.name,
          item_name: item.name,
          category: item.category,
          units_sold: units,
          gross_sales: gross.toFixed(2),
          discounts: discounts.toFixed(2),
          net_sales: round2(gross - discounts).toFixed(2),
        })
      }
    }
  }
  return rows
}

function generateInvoices() {
  const rows = []
  const invoiceDates = []
  for (let i = 0; i < DAYS; i += 7) invoiceDates.push(addDays(START, i))
  if (invoiceDates[invoiceDates.length - 1] !== END) invoiceDates.push(END)

  for (const date of invoiceDates) {
    const dayIndex = Math.round(
      (new Date(`${date}T00:00:00Z`) - new Date(`${START}T00:00:00Z`)) / 86400000,
    )
    const lateWindow = dayIndex >= DAYS - 18
    for (const ingredient of INGREDIENTS) {
      for (const vendorKey of ingredient.vendors) {
        const vendor = VENDORS[vendorKey]
        const drift = 1 + Math.sin(dayIndex / 14) * 0.012
        const noise = pickNoise(0.015)
        const spike = lateWindow && ingredient.spike ? ingredient.spike : 1
        const unitCost = ingredient.unitCost * vendorPriceFactor(vendorKey, ingredient) * drift * noise * spike
        const packPrice = round2(unitCost * ingredient.packSize)
        const weeklyNeed = 6 + rand() * 10
        const qty = Math.max(1, Math.round(weeklyNeed / ingredient.vendors.length + rand() * 2))
        rows.push({
          date,
          vendor,
          ingredient: ingredient.name,
          unit: ingredient.unit,
          pack_size: ingredient.packSize,
          unit_price: packPrice.toFixed(2),
          qty_purchased: qty,
        })
      }
    }
  }
  return rows
}

function generateRecipes() {
  const rows = []
  for (const item of MENU) {
    for (const [ingredient, qty] of item.recipe) {
      const meta = INGREDIENTS.find((ing) => ing.name === ingredient)
      rows.push({
        menu_item: item.name,
        category: item.category,
        menu_price: item.price.toFixed(2),
        ingredient,
        qty_per_serving: round4(qty),
        unit: meta.unit,
      })
    }
  }
  return rows
}

function write(path, contents) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, contents)
}

const posHeaders = [
  'date',
  'daypart',
  'item_name',
  'category',
  'units_sold',
  'gross_sales',
  'discounts',
  'net_sales',
]
const invoiceHeaders = [
  'date',
  'vendor',
  'ingredient',
  'unit',
  'pack_size',
  'unit_price',
  'qty_purchased',
]
const recipeHeaders = [
  'menu_item',
  'category',
  'menu_price',
  'ingredient',
  'qty_per_serving',
  'unit',
]

const pos = generatePos()
const invoices = generateInvoices()
const recipes = generateRecipes()

const examplesDir = join(root, 'examples')
const templatesDir = join(examplesDir, 'templates')

write(join(examplesDir, 'pos-sales.csv'), toCsv(posHeaders, pos))
write(join(examplesDir, 'vendor-invoices.csv'), toCsv(invoiceHeaders, invoices))
write(join(examplesDir, 'recipe-menu-cost.csv'), toCsv(recipeHeaders, recipes))

write(
  join(templatesDir, 'pos-sales-template.csv'),
  toCsv(posHeaders, [
    {
      date: '2026-12-01',
      daypart: 'Lunch',
      item_name: 'Harbor Chicken Bowl',
      category: 'Bowls',
      units_sold: 42,
      gross_sales: '609.00',
      discounts: '12.00',
      net_sales: '597.00',
    },
  ]),
)
write(
  join(templatesDir, 'vendor-invoices-template.csv'),
  toCsv(invoiceHeaders, [
    {
      date: '2026-12-01',
      vendor: 'Midwest Harvest Foods',
      ingredient: 'Chicken Breast',
      unit: 'lb',
      pack_size: 40,
      unit_price: '118.00',
      qty_purchased: 6,
    },
  ]),
)
write(
  join(templatesDir, 'recipe-menu-cost-template.csv'),
  toCsv(recipeHeaders, [
    {
      menu_item: 'Harbor Chicken Bowl',
      category: 'Bowls',
      menu_price: '14.50',
      ingredient: 'Chicken Breast',
      qty_per_serving: '0.375',
      unit: 'lb',
    },
  ]),
)

write(
  join(examplesDir, 'README.md'),
  `# Synthetic sample data — Harbor & Spice Kitchen

These files are 100% fictional. They describe a made-up U.S. fast-casual restaurant and three made-up foodservice suppliers:

- Coastal Provisions Co.
- Midwest Harvest Foods
- Harborline Wholesale

Date range: ${START} through ${END} (${DAYS} days).

| File | Rows | Purpose |
| --- | ---: | --- |
| \`pos-sales.csv\` | ${pos.length} | Toast / Square / Clover-style POS sales |
| \`vendor-invoices.csv\` | ${invoices.length} | Supplier invoice lines |
| \`recipe-menu-cost.csv\` | ${recipes.length} | Menu prices and recipe quantities |
| \`templates/*\` | 1 example row each | Blank-slate upload templates |

Download the same files from the app, or copy these into your own exports after replacing the sample rows.
`,
)

console.log(
  JSON.stringify(
    {
      start: START,
      end: END,
      posRows: pos.length,
      invoiceRows: invoices.length,
      recipeRows: recipes.length,
      menuItems: MENU.length,
      ingredients: INGREDIENTS.length,
    },
    null,
    2,
  ),
)
