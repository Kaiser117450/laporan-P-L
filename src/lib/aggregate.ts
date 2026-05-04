/**
 * Aggregation utilities for the dashboard.
 *
 * Aggregates over outlets by wilayah / city, and produces high-level KPIs.
 */

import type { OutletReport, RegionTotals, Wilayah } from "./types";

export function aggregateByWilayah(outlets: OutletReport[]): RegionTotals[] {
  const byWilayah = new Map<Wilayah, RegionTotals>();
  for (const w of ["barat", "timur"] as Wilayah[]) {
    byWilayah.set(w, {
      wilayah: w,
      outletCount: 0,
      sales: 0,
      cogs: 0,
      grossMargin: 0,
      operasionalCost: 0,
      nettProfit: 0,
      totalStockValue: 0,
      totalWasteValue: 0,
    });
  }
  for (const o of outlets) {
    const acc = byWilayah.get(o.wilayah);
    if (!acc) continue;
    acc.outletCount += 1;
    acc.sales += o.pnl.totals.sales;
    acc.cogs += o.pnl.totals.cogs;
    acc.grossMargin += o.pnl.totals.grossMargin;
    acc.operasionalCost += o.pnl.totals.operasionalCost;
    acc.nettProfit += o.pnl.totals.nettProfit;
    acc.totalStockValue += o.totalStockValue;
    acc.totalWasteValue += o.totalWasteValue;
  }
  return Array.from(byWilayah.values()).filter((r) => r.outletCount > 0);
}

export function totals(outlets: OutletReport[]) {
  return outlets.reduce(
    (acc, o) => {
      acc.sales += o.pnl.totals.sales;
      acc.cogs += o.pnl.totals.cogs;
      acc.grossMargin += o.pnl.totals.grossMargin;
      acc.operasionalCost += o.pnl.totals.operasionalCost;
      acc.nettProfit += o.pnl.totals.nettProfit;
      acc.totalStockValue += o.totalStockValue;
      acc.totalWasteValue += o.totalWasteValue;
      acc.labaInvestor += o.pnl.totals.labaInvestor;
      acc.labaOwner += o.pnl.totals.labaOwner;
      return acc;
    },
    {
      sales: 0,
      cogs: 0,
      grossMargin: 0,
      operasionalCost: 0,
      nettProfit: 0,
      totalStockValue: 0,
      totalWasteValue: 0,
      labaInvestor: 0,
      labaOwner: 0,
    },
  );
}

export interface OutletRanking {
  outlet: OutletReport;
  metric: number;
}

export function topOutlets(
  outlets: OutletReport[],
  by: "sales" | "nettProfit" | "totalWasteValue",
  n: number,
): OutletRanking[] {
  const list = outlets.map((o) => ({
    outlet: o,
    metric:
      by === "totalWasteValue" ? o.totalWasteValue : (o.pnl.totals[by] as number),
  }));
  list.sort((a, b) => b.metric - a.metric);
  return list.slice(0, n);
}

export function bottomOutlets(
  outlets: OutletReport[],
  by: "sales" | "nettProfit",
  n: number,
): OutletRanking[] {
  const list = outlets.map((o) => ({
    outlet: o,
    metric: o.pnl.totals[by],
  }));
  list.sort((a, b) => a.metric - b.metric);
  return list.slice(0, n);
}

/** Compute outlets/cities/regions filtered by an optional wilayah and city. */
export function filterOutlets(
  outlets: OutletReport[],
  wilayah?: Wilayah,
  city?: string,
): OutletReport[] {
  return outlets.filter((o) => {
    if (wilayah && o.wilayah !== wilayah) return false;
    if (city && o.city !== city) return false;
    return true;
  });
}
