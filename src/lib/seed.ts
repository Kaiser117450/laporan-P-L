/**
 * Seed data: builds the canonical list of OutletReports the dashboard renders.
 *
 * The catalog (item list and unit prices) comes from the real workbook
 * `P&L MANUAL GUNUNG PASIR_MAY.xlsx`. One outlet ("Gunung Pasir") is anchored
 * to that real source; the remainder of the 100+ outlets are generated
 * deterministically with realistic spreads across two wilayah (Barat / Timur).
 *
 * Determinism is critical because Astro evaluates this module at build time;
 * if the random sequence is non-deterministic, every build would produce
 * different numbers and break diffs.
 */

import catalogData from "../data/catalog.json";
import type {
  CatalogItem,
  OutletReport,
  StockOpnameLine,
  Wilayah,
  WasteLine,
} from "./types";
import { computePnL } from "./pnl";

export const CATALOG = catalogData as CatalogItem[];

interface OutletSpec {
  code: string;
  name: string;
  city: string;
  wilayah: Wilayah;
  /** Multiplier applied to the baseline sales (~210M). 1.0 = average. */
  scale: number;
  /** Cost-of-living adjustment for biaya harian / gaji. 1.0 = baseline. */
  costFactor: number;
}

/**
 * Outlet roster. The first outlet anchors the real workbook (Gunung Pasir).
 * The rest are spread across 30 cities in 2 wilayah, with multiple outlets
 * per city, totaling 102 outlets.
 */
const ROSTER: OutletSpec[] = buildRoster();

function buildRoster(): OutletSpec[] {
  const baratCities: { city: string; outlets: number; scale: number; cost: number }[] = [
    { city: "Jakarta Pusat", outlets: 5, scale: 1.35, cost: 1.25 },
    { city: "Jakarta Selatan", outlets: 5, scale: 1.4, cost: 1.3 },
    { city: "Jakarta Barat", outlets: 4, scale: 1.2, cost: 1.2 },
    { city: "Jakarta Timur", outlets: 4, scale: 1.1, cost: 1.15 },
    { city: "Jakarta Utara", outlets: 3, scale: 1.05, cost: 1.15 },
    { city: "Tangerang", outlets: 5, scale: 1.1, cost: 1.1 },
    { city: "Bekasi", outlets: 5, scale: 1.05, cost: 1.05 },
    { city: "Bogor", outlets: 4, scale: 1.0, cost: 1.0 },
    { city: "Depok", outlets: 4, scale: 1.05, cost: 1.05 },
    { city: "Bandung", outlets: 5, scale: 1.1, cost: 1.0 },
    { city: "Cimahi", outlets: 2, scale: 0.95, cost: 0.95 },
    { city: "Cirebon", outlets: 2, scale: 0.9, cost: 0.9 },
    { city: "Sukabumi", outlets: 2, scale: 0.85, cost: 0.9 },
    { city: "Medan", outlets: 4, scale: 1.0, cost: 0.95 },
    { city: "Palembang", outlets: 3, scale: 0.95, cost: 0.95 },
    { city: "Pekanbaru", outlets: 3, scale: 1.0, cost: 1.0 },
    { city: "Padang", outlets: 2, scale: 0.9, cost: 0.9 },
    { city: "Lampung", outlets: 3, scale: 0.9, cost: 0.9 },
  ];

  const timurCities: { city: string; outlets: number; scale: number; cost: number }[] = [
    { city: "Surabaya", outlets: 5, scale: 1.2, cost: 1.05 },
    { city: "Sidoarjo", outlets: 3, scale: 1.0, cost: 0.95 },
    { city: "Malang", outlets: 4, scale: 1.0, cost: 0.95 },
    { city: "Kediri", outlets: 2, scale: 0.85, cost: 0.85 },
    { city: "Madiun", outlets: 2, scale: 0.85, cost: 0.85 },
    { city: "Denpasar", outlets: 3, scale: 1.15, cost: 1.1 },
    { city: "Mataram", outlets: 2, scale: 0.95, cost: 0.95 },
    { city: "Banjarmasin", outlets: 2, scale: 0.9, cost: 0.95 },
    { city: "Balikpapan", outlets: 3, scale: 1.05, cost: 1.05 },
    { city: "Samarinda", outlets: 2, scale: 1.0, cost: 1.0 },
    { city: "Pontianak", outlets: 2, scale: 0.9, cost: 0.95 },
    { city: "Makassar", outlets: 4, scale: 1.05, cost: 1.0 },
    { city: "Manado", outlets: 2, scale: 0.95, cost: 0.95 },
    { city: "Palu", outlets: 1, scale: 0.85, cost: 0.9 },
    { city: "Kupang", outlets: 1, scale: 0.85, cost: 0.95 },
  ];

  const out: OutletSpec[] = [];

  // Anchor: real outlet
  out.push({
    code: "gunung-pasir",
    name: "Gunung Pasir",
    city: "Bandung",
    wilayah: "barat",
    scale: 1.0,
    costFactor: 1.0,
  });

  let counter = 1;
  for (const c of baratCities) {
    for (let i = 1; i <= c.outlets; i++) {
      const code = slug(`${c.city}-${i}`);
      out.push({
        code,
        name: `${c.city} ${romanize(i)}`,
        city: c.city,
        wilayah: "barat",
        scale: c.scale * jitter(counter, 0.18),
        costFactor: c.cost * jitter(counter + 7, 0.1),
      });
      counter++;
    }
  }
  for (const c of timurCities) {
    for (let i = 1; i <= c.outlets; i++) {
      const code = slug(`${c.city}-${i}`);
      out.push({
        code,
        name: `${c.city} ${romanize(i)}`,
        city: c.city,
        wilayah: "timur",
        scale: c.scale * jitter(counter, 0.18),
        costFactor: c.cost * jitter(counter + 11, 0.1),
      });
      counter++;
    }
  }

  return out;
}

function slug(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function romanize(n: number): string {
  const map: [number, string][] = [
    [10, "X"],
    [9, "IX"],
    [5, "V"],
    [4, "IV"],
    [1, "I"],
  ];
  let result = "";
  for (const [v, r] of map) {
    while (n >= v) {
      result += r;
      n -= v;
    }
  }
  return result;
}

/** Deterministic [-spread, +spread] jitter from an integer seed. */
function jitter(seed: number, spread: number): number {
  // Mulberry32-ish hash: deterministic, reasonably uniform.
  let t = seed * 1779033703;
  t = (t ^ (t >>> 16)) * 2246822507;
  t = (t ^ (t >>> 13)) * 3266489909;
  const r = ((t ^ (t >>> 16)) >>> 0) / 0xffffffff;
  return 1 + (r - 0.5) * 2 * spread;
}

/** Stable pseudo-random number in [0,1) seeded from a string. */
function hashRand(seedStr: string, salt: number): number {
  let h = 2166136261 ^ salt;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 100000) / 100000;
}

const BASE_SALES = 210_000_000; // baseline monthly sales (≈ workbook ref 229M)

function buildStockOpname(spec: OutletSpec): StockOpnameLine[] {
  const lines: StockOpnameLine[] = [];
  CATALOG.forEach((item, idx) => {
    const r = hashRand(spec.code, idx);
    // ~70% chance of holding stock for bahan_baku, ~30% for tambahan
    const present = r > (item.section === "bahan_baku" ? 0.3 : 0.7);
    if (!present) return;
    // Quantity scales with outlet size. Ranges chosen to keep total stock value
    // realistic (single-digit million IDR per item, total ~30-60jt).
    const qtyBase = item.section === "bahan_baku" ? 25 : 5;
    const qty = Math.max(0, Math.round(qtyBase * spec.scale * (0.5 + r * 1.5)));
    if (qty === 0) return;
    lines.push({
      itemNo: item.no,
      name: item.name,
      unit: item.unit,
      price: item.price,
      qty,
      value: qty * item.price,
      section: item.section,
    });
  });
  return lines;
}

function buildWaste(spec: OutletSpec, stock: StockOpnameLine[]): WasteLine[] {
  const out: WasteLine[] = [];
  stock.forEach((line, idx) => {
    const r = hashRand(spec.code + "-w", idx);
    if (r > 0.86) {
      // ~14% of stocked items have some waste
      const qty = Math.max(1, Math.round(line.qty * (0.02 + r * 0.06)));
      out.push({
        itemNo: line.itemNo,
        name: line.name,
        unit: line.unit,
        price: line.price,
        qty,
        value: qty * line.price,
        section: line.section,
        note: r > 0.95 ? "Expired" : "Rusak",
      });
    }
  });
  return out;
}

function buildOutlet(spec: OutletSpec): OutletReport {
  const stockOpname = buildStockOpname(spec);
  const waste = buildWaste(spec, stockOpname);

  const sales = Math.round(BASE_SALES * spec.scale);
  const gajiMitra = Math.round(8_000_000 * spec.costFactor);
  const biayaHarian = Math.round(6_100_000 * spec.costFactor);

  const inputs = {
    salesMTD: sales,
    gajiMitraGerai: gajiMitra,
    biayaHarian,
    saving: {
      sewaToko: Math.round(7_500_000 * spec.costFactor),
      simpananMarketing: Math.round(2_000_000 * spec.costFactor),
      simpananPajakDaerah: Math.round(600_000 * spec.costFactor),
      thr: Math.round(1_600_000 * spec.costFactor),
      renovasi: Math.round(1_000_000 * spec.costFactor),
      pos: Math.round(100_000 * spec.costFactor),
      simpananOperasional: Math.round(500_000 * spec.costFactor),
      simpananLain: Math.round(200_000 * spec.costFactor),
    },
    bagiHasilInvestorPct: 0.45,
    bagiHasilOwnerPct: 0.55,
  };

  const pnl = computePnL({ inputs, stockOpname, waste });

  return {
    code: spec.code,
    name: spec.name,
    city: spec.city,
    wilayah: spec.wilayah,
    period: "2026-05",
    inputs,
    stockOpname,
    waste,
    pnl,
    totalStockValue: stockOpname.reduce((acc, l) => acc + l.value, 0),
    totalWasteValue: waste.reduce((acc, l) => acc + l.value, 0),
  };
}

let _cached: OutletReport[] | null = null;

export function getAllOutlets(): OutletReport[] {
  if (_cached) return _cached;
  _cached = ROSTER.map(buildOutlet);
  return _cached;
}

export function getOutlet(code: string): OutletReport | undefined {
  return getAllOutlets().find((o) => o.code === code);
}

export function getCities(wilayah?: Wilayah): string[] {
  const all = getAllOutlets();
  const filtered = wilayah ? all.filter((o) => o.wilayah === wilayah) : all;
  return Array.from(new Set(filtered.map((o) => o.city))).sort((a, b) => a.localeCompare(b));
}
