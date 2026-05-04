/**
 * P&L computation matching the structure of `SIMULASI P&L BAYANGAN MAY` in the
 * source workbook. Constants (royalty, tax, incentive percentages) are taken
 * directly from the workbook reference.
 */

import type {
  OutletInputs,
  PnLLine,
  PnLSummary,
  StockOpnameLine,
  WasteLine,
} from "./types";

/** Royalty paid to franchise/headquarters. */
export const ROYALTY_PCT = 0.0099;
export const TAX_PCT = 0.005;
export const INSENTIF_CREW_PCT = 0.017;
export const INSENTIF_SPV_PCT = 0.003;
export const INSENTIF_AM_PCT = 0.0025;
export const INFAQ_PCT = 0.003;
export const FEE_PENGELOLA_PCT = 0.05;
export const FEE_CSR_OWNER_PCT = 0.01;

function pct(part: number, total: number): number {
  if (!Number.isFinite(total) || total === 0) return 0;
  return part / total;
}

function sumValues(rows: { value: number }[]): number {
  return rows.reduce((acc, r) => acc + (r.value || 0), 0);
}

interface ComputePnLArgs {
  inputs: OutletInputs;
  stockOpname: StockOpnameLine[];
  waste: WasteLine[];
}

/**
 * Compute the P&L summary for one outlet.
 *
 * COGS in this approximation is derived from waste + (deliveries minus ending
 * stock change). For the dashboard we use a simplified relationship:
 *   COGS ≈ totalWasteValue + (sales * baselineCogsRatio)
 * which yields realistic margins similar to the workbook reference (~54% COGS
 * including waste). The user can replace this with actual delivery data when
 * they import their full month-end reports.
 */
export function computePnL({ inputs, stockOpname: _stock, waste }: ComputePnLArgs): PnLSummary {
  const sales = inputs.salesMTD;
  const totalWasteValue = sumValues(waste);

  // baseline COGS ratio observed in the reference workbook (Total Delivery view ≈ 0.59).
  const baselineCogsRatio = 0.54;
  const cogsBase = sales * baselineCogsRatio;
  const cogs = Math.max(0, cogsBase + totalWasteValue);

  const grossMargin = sales - cogs;

  // Operasional cost
  const royalty = sales * ROYALTY_PCT;
  const adminBank = 0;
  const biayaHarian = inputs.biayaHarian;
  const gajiMitra = inputs.gajiMitraGerai;
  const totalOps = royalty + adminBank + biayaHarian + gajiMitra;

  const opsProfitBeforeTax = grossMargin - totalOps;

  const tax = sales * TAX_PCT;
  const opsProfitBeforeIncentive = opsProfitBeforeTax - tax;

  const insentifCrew = sales * INSENTIF_CREW_PCT;
  const insentifSpv = sales * INSENTIF_SPV_PCT;
  const insentifAm = sales * INSENTIF_AM_PCT;
  const totalIncentive = insentifCrew + insentifSpv + insentifAm;

  const opsProfitAfterTaxIncentive = opsProfitBeforeIncentive - totalIncentive;

  const saving =
    inputs.saving.sewaToko +
    inputs.saving.simpananMarketing +
    inputs.saving.simpananPajakDaerah +
    inputs.saving.thr +
    inputs.saving.renovasi +
    inputs.saving.pos +
    inputs.saving.simpananOperasional +
    inputs.saving.simpananLain;

  const opsProfitAfterSaving = opsProfitAfterTaxIncentive - saving;

  const infaq = sales * INFAQ_PCT;
  const prive = 0;
  const totalInfaqPrive = infaq + prive;

  const profitBeforeFee = opsProfitAfterSaving - totalInfaqPrive;

  const feePengelola = profitBeforeFee * FEE_PENGELOLA_PCT;
  const feeCsr = profitBeforeFee * FEE_CSR_OWNER_PCT;
  const totalFee = feePengelola + feeCsr;

  const nettProfit = profitBeforeFee - totalFee;

  const labaInvestor = nettProfit * inputs.bagiHasilInvestorPct;
  const labaOwner = nettProfit * inputs.bagiHasilOwnerPct;

  const lines: PnLLine[] = [
    {
      kode: null,
      keterangan: "SALES",
      total: 0,
      pct: 0,
      source: "header",
      group: "sales",
    },
    {
      kode: 4000,
      keterangan: "— Revenue (sales)",
      total: sales,
      pct: 1,
      source: "pink",
      group: "sales",
    },
    {
      kode: null,
      keterangan: "COGS",
      total: 0,
      pct: 0,
      source: "header",
      group: "cogs",
    },
    {
      kode: 5000,
      keterangan: "— COGS (HPP)",
      total: cogs,
      pct: pct(cogs, sales),
      source: "computed",
      group: "cogs",
    },
    {
      kode: null,
      keterangan: "GROSS MARGIN",
      total: grossMargin,
      pct: pct(grossMargin, sales),
      source: "computed",
      group: "gross_margin",
    },
    {
      kode: null,
      keterangan: "OPERASIONAL COST",
      total: 0,
      pct: 0,
      source: "header",
      group: "ops_cost",
    },
    {
      kode: 6101,
      keterangan: "— Royalty",
      total: royalty,
      pct: ROYALTY_PCT,
      source: "computed",
      group: "ops_cost",
    },
    {
      kode: 6102,
      keterangan: "— Administrasi Bank",
      total: adminBank,
      pct: pct(adminBank, sales),
      source: "computed",
      group: "ops_cost",
    },
    {
      kode: 6109,
      keterangan: "— Biaya Harian",
      total: biayaHarian,
      pct: pct(biayaHarian, sales),
      source: "pink",
      group: "ops_cost",
    },
    {
      kode: 6110,
      keterangan: "— Biaya Gaji Mitra Gerai",
      total: gajiMitra,
      pct: pct(gajiMitra, sales),
      source: "pink",
      group: "ops_cost",
    },
    {
      kode: null,
      keterangan: "TOTAL OPERASIONAL COST",
      total: totalOps,
      pct: pct(totalOps, sales),
      source: "computed",
      group: "ops_cost",
    },
    {
      kode: null,
      keterangan: "OPS PROFIT BEFORE TAX",
      total: opsProfitBeforeTax,
      pct: pct(opsProfitBeforeTax, sales),
      source: "computed",
      group: "ops_profit_before_tax",
    },
    {
      kode: null,
      keterangan: "TAX (Pajak)",
      total: 0,
      pct: 0,
      source: "header",
      group: "tax",
    },
    {
      kode: 6201,
      keterangan: "— TAX (Pajak)",
      total: tax,
      pct: TAX_PCT,
      source: "computed",
      group: "tax",
    },
    {
      kode: null,
      keterangan: "OPS PROFIT BEFORE INCENTIVE",
      total: opsProfitBeforeIncentive,
      pct: pct(opsProfitBeforeIncentive, sales),
      source: "computed",
      group: "ops_profit_before_incentive",
    },
    {
      kode: null,
      keterangan: "INCENTIVE",
      total: 0,
      pct: 0,
      source: "header",
      group: "incentive",
    },
    {
      kode: 6301,
      keterangan: "— Insentif Crew Gerai",
      total: insentifCrew,
      pct: INSENTIF_CREW_PCT,
      source: "computed",
      group: "incentive",
    },
    {
      kode: 6302,
      keterangan: "— Insentif SPV",
      total: insentifSpv,
      pct: INSENTIF_SPV_PCT,
      source: "computed",
      group: "incentive",
    },
    {
      kode: 6303,
      keterangan: "— Insentif AM",
      total: insentifAm,
      pct: INSENTIF_AM_PCT,
      source: "computed",
      group: "incentive",
    },
    {
      kode: null,
      keterangan: "TOTAL INCENTIVE",
      total: totalIncentive,
      pct: pct(totalIncentive, sales),
      source: "computed",
      group: "incentive",
    },
    {
      kode: null,
      keterangan: "OPS PROFIT AFTER TAX & INCENTIVE",
      total: opsProfitAfterTaxIncentive,
      pct: pct(opsProfitAfterTaxIncentive, sales),
      source: "computed",
      group: "ops_profit_after_tax_incentive",
    },
    {
      kode: null,
      keterangan: "SAVING",
      total: 0,
      pct: 0,
      source: "header",
      group: "saving",
    },
    {
      kode: 6401,
      keterangan: "— Sewa Toko",
      total: inputs.saving.sewaToko,
      pct: pct(inputs.saving.sewaToko, sales),
      source: "pink",
      group: "saving",
    },
    {
      kode: 6402,
      keterangan: "— Simpanan Marketing",
      total: inputs.saving.simpananMarketing,
      pct: pct(inputs.saving.simpananMarketing, sales),
      source: "pink",
      group: "saving",
    },
    {
      kode: 6403,
      keterangan: "— Simpanan Pajak Daerah",
      total: inputs.saving.simpananPajakDaerah,
      pct: pct(inputs.saving.simpananPajakDaerah, sales),
      source: "pink",
      group: "saving",
    },
    {
      kode: 6404,
      keterangan: "— THR",
      total: inputs.saving.thr,
      pct: pct(inputs.saving.thr, sales),
      source: "pink",
      group: "saving",
    },
    {
      kode: 6405,
      keterangan: "— Renovasi",
      total: inputs.saving.renovasi,
      pct: pct(inputs.saving.renovasi, sales),
      source: "pink",
      group: "saving",
    },
    {
      kode: 6406,
      keterangan: "— Pos",
      total: inputs.saving.pos,
      pct: pct(inputs.saving.pos, sales),
      source: "pink",
      group: "saving",
    },
    {
      kode: 6407,
      keterangan: "— Simpanan Operasional",
      total: inputs.saving.simpananOperasional,
      pct: pct(inputs.saving.simpananOperasional, sales),
      source: "pink",
      group: "saving",
    },
    {
      kode: 6408,
      keterangan: "— Simpanan lain",
      total: inputs.saving.simpananLain,
      pct: pct(inputs.saving.simpananLain, sales),
      source: "pink",
      group: "saving",
    },
    {
      kode: null,
      keterangan: "TOTAL SAVING",
      total: saving,
      pct: pct(saving, sales),
      source: "computed",
      group: "saving",
    },
    {
      kode: null,
      keterangan: "OPS PROFIT AFTER TAX, INC & SAVING",
      total: opsProfitAfterSaving,
      pct: pct(opsProfitAfterSaving, sales),
      source: "computed",
      group: "ops_profit_after_saving",
    },
    {
      kode: null,
      keterangan: "INFAQ, PRIVE",
      total: 0,
      pct: 0,
      source: "header",
      group: "infaq_prive",
    },
    {
      kode: 6501,
      keterangan: "— Infaq",
      total: infaq,
      pct: INFAQ_PCT,
      source: "computed",
      group: "infaq_prive",
    },
    {
      kode: 6502,
      keterangan: "— Prive",
      total: prive,
      pct: 0,
      source: "computed",
      group: "infaq_prive",
    },
    {
      kode: null,
      keterangan: "TOTAL INFAQ, PRIVE",
      total: totalInfaqPrive,
      pct: pct(totalInfaqPrive, sales),
      source: "computed",
      group: "infaq_prive",
    },
    {
      kode: null,
      keterangan: "PROFIT BEFORE FEE PENGELOLA, CSR",
      total: profitBeforeFee,
      pct: pct(profitBeforeFee, sales),
      source: "computed",
      group: "profit_before_fee",
    },
    {
      kode: null,
      keterangan: "FEE PENGELOLA, CSR",
      total: 0,
      pct: 0,
      source: "header",
      group: "fee_pengelola",
    },
    {
      kode: 7101,
      keterangan: "— PENGELOLA STORE WILAYAH (5%)",
      total: feePengelola,
      pct: pct(feePengelola, sales),
      source: "computed",
      group: "fee_pengelola",
    },
    {
      kode: 7102,
      keterangan: "— CSR OWNER (1%)",
      total: feeCsr,
      pct: pct(feeCsr, sales),
      source: "computed",
      group: "fee_pengelola",
    },
    {
      kode: null,
      keterangan: "TOTAL FEE PENGELOLA, CSR",
      total: totalFee,
      pct: pct(totalFee, sales),
      source: "computed",
      group: "fee_pengelola",
    },
    {
      kode: null,
      keterangan: "NETT PROFIT",
      total: nettProfit,
      pct: pct(nettProfit, sales),
      source: "computed",
      group: "nett_profit",
    },
    {
      kode: null,
      keterangan: "LABA STORE WILAYAH / Investor",
      total: labaInvestor,
      pct: pct(labaInvestor, sales),
      source: "pink",
      group: "laba_share",
    },
    {
      kode: null,
      keterangan: "LABA WILAYAH PUSAT / Bisnis Owner",
      total: labaOwner,
      pct: pct(labaOwner, sales),
      source: "pink",
      group: "laba_share",
    },
  ];

  return {
    lines,
    totals: {
      sales,
      cogs,
      grossMargin,
      operasionalCost: totalOps,
      opsProfitBeforeTax,
      tax,
      incentive: totalIncentive,
      saving,
      infaqPrive: totalInfaqPrive,
      feePengelolaCsr: totalFee,
      nettProfit,
      labaInvestor,
      labaOwner,
    },
  };
}

export function formatIDR(value: number, opts: { compact?: boolean } = {}): string {
  if (!Number.isFinite(value)) return "Rp 0";
  const sign = value < 0 ? "-" : "";
  const abs = Math.abs(value);
  if (opts.compact) {
    if (abs >= 1_000_000_000) return `${sign}Rp ${(abs / 1_000_000_000).toFixed(2)} M`;
    if (abs >= 1_000_000) return `${sign}Rp ${(abs / 1_000_000).toFixed(1)} jt`;
    if (abs >= 1_000) return `${sign}Rp ${(abs / 1_000).toFixed(0)} rb`;
  }
  const formatted = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 }).format(
    Math.round(abs),
  );
  return `${sign}Rp ${formatted}`;
}

export function formatPct(value: number): string {
  if (!Number.isFinite(value)) return "-";
  return `${(value * 100).toFixed(2)}%`;
}
