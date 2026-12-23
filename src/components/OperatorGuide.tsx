export function OperatorGuide() {
  return (
    <div className="playbook">
      <section className="card">
        <h3>How to use this kit</h3>
        <p className="muted">
          SMB Restaurant Ops Kit runs entirely in the browser. Load the built-in 90-day Harbor & Spice
          Kitchen sample, or upload your own CSVs. Files are parsed on this device and are never sent
          to a server.
        </p>
        <ol>
          <li>Export POS item sales, vendor invoices, and recipes using the schemas below.</li>
          <li>Download the CSV templates from the Overview banner if you want a clean starting file.</li>
          <li>Upload all three files. The dashboard, spike alerts, and menu matrix refresh immediately.</li>
          <li>Adjust the spike threshold and target food cost % to match your concept.</li>
          <li>Export the KPI and food-cost summary for a manager meeting or franchise check-in.</li>
        </ol>
      </section>

      <section className="card">
        <h3>Exporting CSVs from Toast, Square, and Clover</h3>
        <p>
          Every POS names columns differently. The importer accepts the kit headers and common aliases
          such as <code>Item</code>, <code>Qty</code>, <code>Gross</code>, and <code>Net</code>.
        </p>
        <ul>
          <li>
            <strong>Toast:</strong> Reports → Sales → Item sales or Menu breakdown. Set the date range,
            include item name, sales category, quantity, gross sales, discounts, and net sales, then
            export CSV. If Toast does not split Lunch / Dinner / Late Night, add a daypart column
            yourself or export by service period and concatenate the files.
          </li>
          <li>
            <strong>Square:</strong> Reports → Item Sales. Export CSV for the same date range. Map
            Item, Category, Items Sold, Gross Sales, Discounts, and Net Sales. Add <code>date</code> and{' '}
            <code>daypart</code> if the export is a period total rather than a daily file.
          </li>
          <li>
            <strong>Clover:</strong> Reporting → Sales Report or Items Report → Export. Keep one row
            per item per daypart. Rename columns to the POS schema if needed.
          </li>
        </ul>
        <p className="muted small" style={{ marginTop: 10 }}>
          Vendor invoices usually come from the supplier portal or a bookkeeping export. Recipes can
          start as a spreadsheet: one row per ingredient per menu item.
        </p>
      </section>

      <section className="card">
        <h3>CSV schemas</h3>
        <p>
          <strong>POS sales:</strong> date, daypart, item_name, category, units_sold, gross_sales,
          discounts, net_sales
        </p>
        <p>
          <strong>Vendor invoices:</strong> date, vendor, ingredient, unit, pack_size, unit_price,
          qty_purchased
        </p>
        <p>
          <strong>Recipe & menu cost:</strong> menu_item, category, menu_price, ingredient,
          qty_per_serving, unit
        </p>
        <p className="muted small" style={{ marginTop: 8 }}>
          Invoice <code>unit_price</code> is the price of one pack. Recipe cost per unit equals
          unit_price ÷ pack_size. Keep recipe units aligned with invoice units (lb, gal, each).
        </p>
      </section>

      <section className="card">
        <h3>Formulas used in the app</h3>
        <code className="formula">Unit cost = invoice unit price ÷ pack size</code>
        <code className="formula">Dish food cost = Σ (qty per serving × current unit cost)</code>
        <code className="formula">Food cost % = dish food cost ÷ menu price × 100</code>
        <code className="formula">Contribution margin $ = menu price − dish food cost</code>
        <code className="formula">Blended food cost % = theoretical food cost ÷ net sales × 100</code>
        <code className="formula">Gross profit = net sales − theoretical food cost</code>
        <code className="formula">
          Spike % = (latest unit cost − median prior unit cost) ÷ median prior unit cost × 100
        </code>
        <code className="formula">
          Monthly usage = period usage × (30 ÷ days in the loaded period)
        </code>
        <code className="formula">
          Spike monthly impact = (latest unit cost − baseline unit cost) × monthly usage
        </code>
        <code className="formula">
          Vendor switch savings = (current unit cost − cheapest unit cost) × monthly usage
        </code>
        <p style={{ marginTop: 12 }}>
          Menu engineering uses the classic popularity vs. contribution-margin split. An item is high
          popularity when units sold are at least 70% of the average item’s units. An item is high
          margin when its contribution margin dollars are at least the unweighted average contribution
          margin. That produces Stars, Plowhorses, Puzzles, and Dogs.
        </p>
      </section>

      <section className="card">
        <h3>30-day restaurant cost-reduction workflow</h3>
        <ol>
          <li>
            <strong>Days 1–3:</strong> Load 90 days of POS, invoices, and recipes. Confirm blended food
            cost and the dishes over the 30% target.
          </li>
          <li>
            <strong>Days 4–7:</strong> Work the spike list from the top. Call the current vendor on the
            three largest monthly impacts, and check the cross-vendor table before the next order.
          </li>
          <li>
            <strong>Days 8–14:</strong> Reprice or re-plate Plowhorses. Use the what-if simulator to
            test a $0.25–$0.75 increase or a cheaper avocado, oil, or protein quote.
          </li>
          <li>
            <strong>Days 15–21:</strong> Promote Puzzles with menu placement and server prompts. Pair
            high-margin bowls with plowhorse sides instead of discounting the bowl.
          </li>
          <li>
            <strong>Days 22–30:</strong> Decide the fate of Dogs, lock a primary vendor guide, and
            export the KPI summary. Repeat the same CSV pull every Monday.
          </li>
        </ol>
      </section>
    </div>
  )
}
