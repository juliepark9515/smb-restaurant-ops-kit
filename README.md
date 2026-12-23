# SMB Restaurant Ops Kit

Client-side food cost, vendor price-spike, and menu engineering toolkit for U.S. independent restaurants and small multi-unit franchise operators.

- Source: [https://github.com/juliepark9515/smb-restaurant-ops-kit](https://github.com/juliepark9515/smb-restaurant-ops-kit)
- Live demo: [https://juliepark9515.github.io/smb-restaurant-ops-kit/](https://juliepark9515.github.io/smb-restaurant-ops-kit/)

Independent operators already have the numbers they need — POS exports, supplier invoices, and recipes — but those files usually live in three different portals. Enterprise inventory suites are expensive, and uploading plate costs to a hosted SaaS is a hard sell when the data is the P&L. **SMB Restaurant Ops Kit** turns those CSVs into an executive dashboard in the browser. Nothing is uploaded to a server.

The repo ships with a 90-day synthetic dataset for a fictional fast-casual restaurant, **Harbor & Spice Kitchen**, plus three fictional suppliers:

- Coastal Provisions Co.
- Midwest Harvest Foods
- Harborline Wholesale

No real employer, franchise brand, or proprietary data is included.

## What you can do

- Open the app and immediately review 90 days of sample sales, invoices, and recipes.
- Upload your own Toast / Square / Clover-style CSVs, or download clean templates.
- Track blended food cost %, gross profit, spike alerts, and a monthly savings opportunity.
- Flag ingredients whose latest unit price jumped more than a configurable threshold (default **+8%**).
- Compare overlapping ingredients across suppliers and estimate monthly savings from switching.
- Roll recipe costs into dish-level food cost % and flag items over a target (default **30%**).
- Run a what-if: change a menu price or move one ingredient to another vendor.
- Read weekly and monthly revenue trends, day-of-week, daypart, and category mix.
- Plot a menu engineering matrix (Stars, Plowhorses, Puzzles, Dogs) with operator actions.
- Export a KPI and food-cost summary as CSV or a printable report.
- Follow the in-app Operator Guide for POS export steps, formulas, and a 30-day cost workflow.

All parsing and math run locally in the browser.

## Live demo

The GitHub Pages build is published at [https://juliepark9515.github.io/smb-restaurant-ops-kit/](https://juliepark9515.github.io/smb-restaurant-ops-kit/). Sample data loads on first visit; uploaded CSVs still stay in the browser.

## Quick start

```bash
npm install
npm run dev
```

Then open the local URL Vite prints (usually `http://localhost:5173`).

```bash
npm test
npm run build
npm run preview
```

Regenerate the synthetic CSVs with:

```bash
npm run generate:samples
```

## CSV schemas

Keep recipe units aligned with invoice units (`lb`, `gal`, `each`). Invoice `unit_price` is the price of one pack; recipe unit cost is `unit_price / pack_size`.

### POS sales

`date,daypart,item_name,category,units_sold,gross_sales,discounts,net_sales`

| Column | Notes |
| --- | --- |
| `date` | `YYYY-MM-DD` |
| `daypart` | `Lunch`, `Dinner`, or `Late Night` |
| `item_name` | Must match `menu_item` on the recipe file |
| `category` | Bowls, Sandwiches, Chicken, Sides, Beverages, or your own labels |
| `units_sold` | Quantity sold |
| `gross_sales` | Before discounts |
| `discounts` | Dollar discounts / comps |
| `net_sales` | Gross minus discounts |

The importer also accepts common aliases such as `Item`, `Qty`, `Gross`, and `Net`.

### Vendor invoices

`date,vendor,ingredient,unit,pack_size,unit_price,qty_purchased`

### Recipe & menu cost

`menu_item,category,menu_price,ingredient,qty_per_serving,unit`

One row per ingredient per menu item.

Sample files and one-row templates live in [`examples/`](examples/).

## Formulas

- **Unit cost** = invoice unit price ÷ pack size
- **Dish food cost** = Σ (qty per serving × current unit cost)
- **Food cost %** = dish food cost ÷ menu price × 100
- **Contribution margin $** = menu price − dish food cost
- **Blended food cost %** = theoretical food cost ÷ net sales × 100
- **Gross profit** = net sales − theoretical food cost
- **Spike %** = (latest unit cost − median prior unit cost) ÷ median prior unit cost × 100
- **Monthly usage** = period usage × (30 ÷ days in the loaded period)
- **Menu engineering**: high popularity ≥ 70% of average item units; high margin ≥ average contribution margin $

Current unit cost is the latest invoice from the vendor you most recently bought that ingredient from.

## Project layout

```
src/                 React app, CSV parsers, and analytics
examples/            Synthetic 90-day CSVs and upload templates
scripts/             Sample-data generator
```

## Privacy

Uploaded CSVs are read with the browser File API and held in memory. The production build is a static site: there is no backend, database, or analytics pixel required to run the kit.

## License

MIT. See [LICENSE](LICENSE).
