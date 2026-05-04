/**
 * Shared types for the P&L dashboard.
 *
 * The shape mirrors the structure observed in the source workbooks:
 *   - Stock Opname: per-item ending stock and value
 *   - Waste: per-item discarded stock and value
 *   - P&L Bayangan: monthly summary lines (Sales, COGS, Operasional, Tax,
 *     Incentive, Saving, Infaq/Prive, Fee Pengelola/CSR, Nett Profit, Laba
 *     Investor / Bisnis Owner)
 *
 * The pink-highlighted ("PINK") inputs in the workbook are exposed as the
 * `inputs` block so the dashboard can show them visually distinct from the
 * computed lines.
 */

export type Wilayah = "barat" | "timur";

export interface CatalogItem {
  no: number;
  name: string;
  unit: string;
  price: number;
  section: "bahan_baku" | "tambahan";
}

export interface StockOpnameLine {
  itemNo: number;
  name: string;
  unit: string;
  price: number;
  qty: number;
  value: number;
  section: "bahan_baku" | "tambahan";
}

export interface WasteLine extends StockOpnameLine {
  note?: string;
}

export interface SavingBreakdown {
  sewaToko: number;
  simpananMarketing: number;
  simpananPajakDaerah: number;
  thr: number;
  renovasi: number;
  pos: number;
  simpananOperasional: number;
  simpananLain: number;
}

/** Inputs that map to PINK cells in the source workbook. */
export interface OutletInputs {
  salesMTD: number;
  gajiMitraGerai: number;
  biayaHarian: number;
  saving: SavingBreakdown;
  bagiHasilInvestorPct: number;
  bagiHasilOwnerPct: number;
}

export interface PnLLine {
  kode: number | null;
  keterangan: string;
  total: number;
  pct: number;
  /** Visual hint: pink = direct input, computed = derived. */
  source: "pink" | "computed" | "header";
  group: PnLGroup;
}

export type PnLGroup =
  | "sales"
  | "cogs"
  | "gross_margin"
  | "ops_cost"
  | "ops_profit_before_tax"
  | "tax"
  | "ops_profit_before_incentive"
  | "incentive"
  | "ops_profit_after_tax_incentive"
  | "saving"
  | "ops_profit_after_saving"
  | "infaq_prive"
  | "profit_before_fee"
  | "fee_pengelola"
  | "nett_profit"
  | "laba_share";

export interface PnLSummary {
  /** Linear list rendered in the detail view, in P&L order. */
  lines: PnLLine[];
  /** Headline numbers used for KPI cards. */
  totals: {
    sales: number;
    cogs: number;
    grossMargin: number;
    operasionalCost: number;
    opsProfitBeforeTax: number;
    tax: number;
    incentive: number;
    saving: number;
    infaqPrive: number;
    feePengelolaCsr: number;
    nettProfit: number;
    labaInvestor: number;
    labaOwner: number;
  };
}

export interface OutletReport {
  /** Stable slug used in URLs. */
  code: string;
  /** Human-readable outlet name. */
  name: string;
  city: string;
  wilayah: Wilayah;
  period: string; // e.g. "2026-05"
  inputs: OutletInputs;
  stockOpname: StockOpnameLine[];
  waste: WasteLine[];
  pnl: PnLSummary;
  /** Aggregate stock value (sum of stockOpname.value). */
  totalStockValue: number;
  /** Aggregate waste value (sum of waste.value). */
  totalWasteValue: number;
}

export interface RegionTotals {
  wilayah: Wilayah;
  outletCount: number;
  sales: number;
  cogs: number;
  grossMargin: number;
  operasionalCost: number;
  nettProfit: number;
  totalStockValue: number;
  totalWasteValue: number;
}
