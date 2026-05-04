"""Extract the canonical item catalog and reference P&L from the Excel files.

Outputs:
  - scripts/_extracted/catalog.json   : canonical list of inventory items
  - scripts/_extracted/reference_pnl.json : reference (real) P&L numbers from
    PNL_BAYANGAN_DUA_BIAYA_cekbyAkmal.xlsx -> 'SIMULASI P&L BAYANGAN MAY'
"""
import json
import os
import openpyxl

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(ROOT, "scripts", "_extracted")
os.makedirs(OUT_DIR, exist_ok=True)

PNL_FILE = os.path.join(ROOT, "PNL_BAYANGAN_DUA_BIAYA_cekbyAkmal.xlsx")
GP_FILE = os.path.join(ROOT, "P&L MANUAL GUNUNG PASIR_MAY.xlsx")


def extract_catalog():
    """Items live across two blocks in 'Stock Opname' (main BAHAN BAKU section
    and a TAMBAHAN section after a header gap). We collect both."""
    wb = openpyxl.load_workbook(GP_FILE, data_only=True)
    ws = wb["Stock Opname April"]
    items = []
    section = "bahan_baku"
    for row in ws.iter_rows(min_row=1, values_only=True):
        no, name, satuan, harga, _stock, _value = row[:6]
        if isinstance(name, str) and "NAMA ITEM TAMBAHAN" in name.upper():
            section = "tambahan"
            continue
        if isinstance(no, int) and isinstance(name, str) and isinstance(harga, (int, float)):
            items.append(
                {
                    "no": no,
                    "name": name.strip(),
                    "unit": (satuan or "").strip() if isinstance(satuan, str) else "",
                    "price": float(harga),
                    "section": section,
                }
            )
    return items


def extract_reference_pnl():
    """Read the SIMULASI P&L BAYANGAN MAY summary lines (cols A-F, rows 22-66)."""
    wb = openpyxl.load_workbook(PNL_FILE, data_only=True)
    ws = wb["SIMULASI P&L BAYANGAN MAY"]
    rows = []
    for r in range(22, 67):
        kode = ws.cell(row=r, column=1).value
        ket = ws.cell(row=r, column=2).value
        total_delivery = ws.cell(row=r, column=3).value
        pct_delivery = ws.cell(row=r, column=4).value
        total_usage = ws.cell(row=r, column=5).value
        pct_usage = ws.cell(row=r, column=6).value

        def num(v):
            if isinstance(v, (int, float)):
                return float(v)
            return None

        rows.append(
            {
                "row": r,
                "kode": kode,
                "keterangan": ket,
                "totalDelivery": num(total_delivery),
                "pctDelivery": num(pct_delivery),
                "totalUsage": num(total_usage),
                "pctUsage": num(pct_usage),
            }
        )
    return rows


def main():
    catalog = extract_catalog()
    refs = extract_reference_pnl()
    with open(os.path.join(OUT_DIR, "catalog.json"), "w", encoding="utf-8") as f:
        json.dump(catalog, f, indent=2, ensure_ascii=False)
    with open(os.path.join(OUT_DIR, "reference_pnl.json"), "w", encoding="utf-8") as f:
        json.dump(refs, f, indent=2, ensure_ascii=False)
    print(f"items: {len(catalog)}, ref rows: {len(refs)}")


if __name__ == "__main__":
    main()
