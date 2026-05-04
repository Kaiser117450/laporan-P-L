# Laporan P&L Dashboard

A reporting dashboard for tracking performance across 100+ outlets, built from the source workbooks in this repository:

- `P&L MANUAL GUNUNG PASIR_MAY.xlsx`
- `PNL_BAYANGAN_DUA_BIAYA_cekbyAkmal.xlsx`

Built with [Astro 6](https://astro.build), [Tailwind CSS v4](https://tailwindcss.com), and TypeScript. Deployed to [Vercel](https://vercel.com) as a static site.

## What it shows

- **Overview** — total sales, nett profit, stock value, waste across all outlets, plus performance-per-wilayah (Barat / Timur), bagi hasil (investor / bisnis owner), top/bottom outlets by sales/profit/waste.
- **Outlets** — searchable list of every outlet with KPIs, filterable by **wilayah** (Barat / Timur) and **kota**, with a click-through to per-outlet detail.
- **Outlet detail** — the full P&L Bayangan with the same line-by-line layout as the source workbook, with inputs (the **pink** cells in the workbook) visually distinguished from computed lines, plus the full Stock Opname and Waste tables for the outlet.
- **Profit** — high-level profit overview, ranking by city, gross margin, operasional cost, bagi hasil.
- **Stock & Waste** — total stock value, total waste, top 10 waste outlets, and the items that contribute most to total waste value.

## Data model

The catalog of inventory items and their unit prices is extracted directly from `P&L MANUAL GUNUNG PASIR_MAY.xlsx` (the "Stock Opname April" sheet). The first outlet in the dashboard ("Gunung Pasir") is anchored to that real workbook. The remaining outlets are generated deterministically from the same catalog with a realistic spread of sales / costs across two wilayah (Barat / Timur) and 30+ kota.

The P&L computation in `src/lib/pnl.ts` mirrors the formulas in `SIMULASI P&L BAYANGAN MAY`:

| Line | Formula |
| --- | --- |
| Royalty | 0.99% × sales |
| Tax | 0.5% × sales |
| Insentif Crew / SPV / AM | 1.7% / 0.3% / 0.25% × sales |
| Infaq | 0.3% × sales |
| Fee Pengelola Wilayah | 5% × profit-before-fee |
| CSR Owner | 1% × profit-before-fee |
| Sales, Gaji Mitra, Biaya Harian, Saving (8 kategori), Bagi Hasil % | direct input (pink cells) |

To re-extract the catalog from the workbooks (after replacing them with newer versions), run:

```bash
pnpm extract-data
```

This regenerates `src/data/catalog.json` and `src/data/reference_pnl.json` from the Excel files using `openpyxl`. Requires `python3` and `pip install openpyxl`.

## Run locally

Requirements: Node 20+ and pnpm 9+ (or npm).

```bash
# install dependencies
pnpm install

# start the dev server (http://localhost:4321)
pnpm dev

# typecheck (astro check)
pnpm typecheck

# lint (eslint)
pnpm lint

# build static site to dist/ (and Vercel output to .vercel/output/)
pnpm build

# preview the production build locally
pnpm preview
```

## Deploy to Vercel

The project ships with `@astrojs/vercel` configured. Push the repo to Vercel and the build will be picked up automatically. No environment variables are required — the data is bundled at build time.

If you prefer to deploy from the CLI:

```bash
pnpm dlx vercel --prod
```

## Project layout

```
.
├── astro.config.mjs        # Astro + Tailwind + Vercel adapter
├── eslint.config.js        # Flat config, eslint-plugin-astro + ts
├── scripts/
│   └── extract_excel.py    # Pulls catalog/ref P&L from the .xlsx files
├── src/
│   ├── components/         # KpiCard, OutletTable, PnLTable, RegionFilter
│   ├── data/               # catalog.json, reference_pnl.json (generated)
│   ├── layouts/Layout.astro
│   ├── lib/
│   │   ├── aggregate.ts    # totals, top/bottom outlets, group by wilayah
│   │   ├── pnl.ts          # P&L line/percent computation + IDR formatter
│   │   ├── seed.ts         # outlet roster + deterministic seed generator
│   │   └── types.ts        # shared types
│   ├── pages/
│   │   ├── index.astro     # /  (overview)
│   │   ├── outlets/
│   │   │   ├── index.astro # /outlets
│   │   │   └── [code].astro# /outlets/<code>
│   │   ├── profit.astro    # /profit
│   │   ├── waste.astro     # /waste
│   │   └── 404.astro
│   └── styles/global.css
└── public/favicon.svg
```

## Notes

- The dashboard is fully **static** and prerendered at build time. URLs (`?wilayah=barat&city=Bandung`) are the source of truth for the filter state, so deep-linking & sharing work out of the box.
- The pink `input` badges in the P&L table mirror the **pink-highlighted** cells in the source workbook — those are the values an outlet manually fills in each month.
- COGS is approximated as `0.54 × sales + total waste` (the reference workbook lands at ≈0.59 of sales for the delivery view including waste). When you import full delivery data, replace the `cogsBase` calculation in `src/lib/pnl.ts`.
