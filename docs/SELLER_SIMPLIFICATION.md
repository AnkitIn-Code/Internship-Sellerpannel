# Simplified seller workspace

This revision replaces the Phase 5 navigation and dashboard scope. Earlier
reports and measurements remain historical evidence.

## Five simple pages

Overview, Products, Orders, Inventory and Settings. There is no Customers module.

Overview is one page: revenue, orders, current products and low-stock totals,
two graphs, recent orders and inventory links. Tabs, customer statistics,
percentage comparisons and detailed analytics tables are removed.

The sidebar and white content share a rounded application frame inset 8px from
the viewport. Their top edges align. The main workspace scrolls independently.
Product CRUD, search/filter/sort, stock adjustment, order status updates and
local settings remain functional. Old /customers and /analytics URLs redirect
to the single Overview.

## Dataset and INR

Source: Daqing Chen (2015), Online Retail, UCI Machine Learning Repository,
[DOI 10.24432/C5BW33](https://doi.org/10.24432/C5BW33),
[dataset page](https://archive.ics.uci.edu/dataset/352/online+retail),
[CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).

The default app contains **75 products and 57 real invoices**. This is a small,
selected historical sample, not a live Indian business or the full source history.
Invoice IDs, dates and quantities are retained. Product descriptions are converted
to title case. Source date/time values are interpreted as UTC for deterministic
calendar grouping. The latest eligible invoice is **6 December 2011**.

Source prices are GBP. The app explicitly applies a fixed teaching scale
**£1 → ₹100**, not a current or historical exchange rate. Selected source unit
prices £0.50–£5 become ₹50–₹500; complete invoice totals do not exceed ₹2,500.
The actual imported item range is ₹65–₹495; the largest selected invoice is ₹1,959. Charts calculate totals from those adapted values. All currency formatting uses
en-IN / INR. Order item prices use integer paise; current catalog prices use rupees.

Categories, available stock, publication state, buyer aliases and fulfilment
statuses are demo fields, because the source does not supply them. No source
customer IDs are distributed. Pending/Shipped examples are assigned to the
latest invoices for practicing status changes. Other sample invoices start
Delivered. Revenue counts Delivered orders and uses invoice creation dates.
Status updates affect local reporting, not stock.

The in-app **About this dataset** link opens the source/attribution page at
/public/data-source.html (served as /data-source.html).

## Reproduce the data preparation

Download the official archive using the link in
[src/mocks/data/retail-source.json](../src/mocks/data/retail-source.json), then run:

    python3 scripts/import-retail-sample.py /path/to/online+retail.zip

The script uses only Python's standard library to read the workbook ZIP/XML.
It records the archive checksum and sampling rules. It selects the first eligible
complete invoice per available trading date from 13 June through 9 December 2011:
1–5 lines, 1–3 units per line, source unit price £0.50–£5.00, adapted total ≤₹2,500.
Invoices with invalid or ineligible lines are excluded in full.

The generated product/order JSON files are committed application assets; no
external dataset fetch is required at runtime. Products and order snapshots share
product IDs. Product edits/deletion do not rewrite the order history.

Explicit datasetSize configurations still enable deterministic synthetic catalogs
for engineering workloads. The imported sample is the default application data.

## Verification

Lint and build passed. **31 unit/integration tests** and **14 E2E tests** passed.
The removed customer-statistics test reflects removal of that feature; product,
stock, status-transition, validation and settings coverage remains.

Browser checks cover all five pages at 1440, 1280, 1024, 768 and 390px, connected
sidebar/header geometry, scrolling, mobile navigation, INR values, default sample
counts, the single dashboard and customer-route redirects. Product workflow E2E
tests explicitly use the 1,000-product engineering fixture; the workspace suite
uses the imported sample. Desktop/mobile screenshots were visually inspected.

Current screenshots and E2E results are in
[benchmarks/results/seller-simplified](../benchmarks/results/seller-simplified/).
Prior benchmark evidence is unchanged and is not presented as current performance.

## Limitations

This is a beginner practice application. Imported records are real, but INR
prices and stock/status fields are clearly labeled adaptations. Changes remain
in memory until reload; settings persist locally. There is no authentication,
payment processing, live selling, or backend database. Browser verification uses
Chromium on Linux.
