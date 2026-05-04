---
name: testing-pnl-dashboard
description: Test the Astro P&L dashboard end-to-end. Use when verifying outlet filtering (wilayah/kota), aggregate KPIs, or per-outlet P&L Bayangan rendering against the workbook anchors.
---

# Testing the Laporan P&L Dashboard

This app is an Astro 6 + Tailwind v4 static-mostly dashboard. Routes split into:

- **Prerendered (static)**: `/` (Overview), `/profit`, `/waste`, `/outlets/[code]` (per-outlet detail).
- **SSR (filter-aware)**: `/outlets` — reads `?wilayah=` and `?city=` directly from `Astro.url.searchParams`. URL is the source of truth for filters; clicking the wilayah pills navigates to a new URL, and the Kota `<select>` triggers `window.location.href` on change.

## Devin Secrets Needed

None. The dashboard runs entirely against bundled workbook-derived seed data.

## How to run locally

```bash
cd /home/ubuntu/repos/laporan-P-L
pnpm install         # only if node_modules missing
pnpm dev             # http://localhost:4321
```

If the data extraction step ever needs re-running: `pnpm extract-data` (uses Python `openpyxl` against `P&L MANUAL GUNUNG PASIR_MAY.xlsx` and `PNL_BAYANGAN_DUA_BIAYA_cekbyAkmal.xlsx`).

Before recording, maximize Chrome:

```bash
sudo apt-get install -y wmctrl 2>/dev/null
wmctrl -r :ACTIVE: -b add,maximized_vert,maximized_horz
```

## Reference numbers (do not change without updating tests)

These come from `src/lib/seed.ts` (roster) and `src/lib/pnl.ts` (formula):

- Total outlets: **104** = 1 Gunung Pasir anchor + 66 generated Barat + 37 generated Timur.
- Per wilayah: Barat **66**, Timur **38**.
- Surabaya (Timur) has **5** outlets (Surabaya I–V).
- Gunung Pasir lives in Bandung / Wilayah Barat — use it to verify the Barat→Timur switch removes it from the table.
- Period label is hardcoded `2026-05` (see `src/lib/seed.ts`); the overview subtitle is `"<count> outlet · Periode 2026-05"`.

### Gunung Pasir workbook anchors (real data)

For `/outlets/gunung-pasir`:

| Line | Constant | Expected |
|------|----------|----------|
| Sales | input | **Rp 210.000.000** |
| Royalty (6101) | 0.99% × sales | **Rp 2.079.000** |
| Tax (6201) | 0.50% × sales | **Rp 1.050.000** |
| Insentif Crew (6301) | 1.70% | Rp 3.570.000 |
| Insentif SPV (6302) | 0.30% | Rp 630.000 |
| Insentif AM (6303) | 0.25% | Rp 525.000 |
| Infaq (6501) | 0.30% | Rp 630.000 |
| Fee Pengelola (7101) | 5% of profit-before-fee | Rp 2.978.182 |
| Fee CSR Owner (7102) | 1% of profit-before-fee | Rp 595.636 |
| Nett Profit | derived | Rp 55.989.816 (26.66%) |

COGS uses `baselineCogsRatio = 0.54` for generated outlets; Gunung Pasir's COGS comes from the real workbook so its COGS/Sales ratio (~54.45%) is slightly different from the baseline.

## Primary test flow (one continuous recording)

Use `annotate_recording` with `type="test_start"` for each test and `type="assertion"` after each verified state.

1. **Overview aggregate** — navigate to `/`. Verify subtitle = `"104 outlet · Periode 2026-05"`. Verify "Performance per Wilayah" table shows Barat = 66 / Timur = 38. Verify the four KPI cards are non-zero IDR.
2. **Wilayah filter** — click `Outlets` → click `Barat` → URL `?wilayah=barat`, subtitle `"66 outlet · Wilayah barat"`, Gunung Pasir present. Click `Timur` → `?wilayah=timur`, `"38 outlet · Wilayah timur"`, Gunung Pasir absent.
3. **City filter** — on `?wilayah=timur`, choose `Surabaya` from the Kota select. URL becomes `/outlets?wilayah=timur&city=Surabaya`, subtitle `"5 outlet · Wilayah timur · Surabaya"`, every row has Kota=Surabaya, "Reset filter" link visible.
4. **Outlet detail** — open `/outlets/gunung-pasir`. Verify title "Gunung Pasir", subtitle includes "Bandung · Wilayah barat", Sales Rp 210.000.000, Royalty 0.99% / Rp 2.079.000, Tax 0.50% / Rp 1.050.000, at least one P&L line has the pink "input" badge, and both Stock Opname (Bahan Baku & Tambahan) plus Waste sections render with line items.

## Gotchas

- The Kota `<select>` is plain `window.location.href` — interact with native click + option click via the computer tool, **don't** call `select.value = ...` from the devtools console. The `<a>` wilayah pills are real anchors, so a single left_click works.
- `/outlets` is SSR (`prerender: false`). If you ever see stale data after a code change, hard-reload — the dev server picks up filter changes immediately but the build cache for the prerendered detail pages may not.
- The data is **seeded deterministically** from outlet codes. If counts drift (e.g. 103 vs 104), check `buildRoster()` in `src/lib/seed.ts` rather than the formula in `pnl.ts`.
- Pink-cell convention is rendered by `src/components/PnLTable.astro` — rows with `pink: true` get a pink background + an `input` badge. Missing pink badges usually mean a regression in `PnLTable.astro` or in the `lines` array built in `src/lib/pnl.ts`.
- Vercel preview URLs are not configured for this repo; verification has to happen locally.

## Reporting

Always write `test-report.md` with inline screenshots of:
- Overview (104 outlet badge + per-wilayah table).
- Outlets filtered by Timur (so Gunung Pasir absence is visible) or Barat.
- Outlets filtered by `?wilayah=timur&city=Surabaya` (5 rows).
- Gunung Pasir P&L showing pink input badges + Royalty/Tax constants.
- Stock Opname + Waste sections.

Attach the screen recording produced by `recording_stop` so the user can replay the assertions.
