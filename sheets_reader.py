import gspread
from google.oauth2.service_account import Credentials
from dataclasses import dataclass, field
from typing import Optional
import os

SCOPES = ["https://www.googleapis.com/auth/spreadsheets.readonly"]
CREDENTIALS_FILE = os.getenv("GOOGLE_CREDENTIALS_FILE", "credentials.json")
SPREADSHEET_ID = os.getenv("SPREADSHEET_ID", "")
SHEET_NAME = os.getenv("SHEET_NAME", "Preliquidaciones")

# Column indices (0-based) — adjust to match your sheet layout
COL_MAP = {
    "planta": 0,
    "promotor": 1,
    "monto_liquido": 2,
    "correo_promotor": 3,
    "estado": 4,
}


@dataclass
class Preliquidacion:
    planta: str
    promotor: str
    monto_liquido: float
    correo_promotor: str
    estado: Optional[str] = field(default=None)
    row_index: int = field(default=0)  # 1-based sheet row, needed for future writes


def _build_client() -> gspread.Client:
    creds = Credentials.from_service_account_file(CREDENTIALS_FILE, scopes=SCOPES)
    return gspread.authorize(creds)


def fetch_preliquidaciones() -> list[Preliquidacion]:
    client = _build_client()
    ws = client.open_by_key(SPREADSHEET_ID).worksheet(SHEET_NAME)
    rows = ws.get_all_values()

    if not rows:
        return []

    header_offset = 1  # skip header row
    results = []

    for i, row in enumerate(rows[header_offset:], start=header_offset + 1):
        try:
            monto_raw = row[COL_MAP["monto_liquido"]].replace(",", "").replace("$", "").strip()
            results.append(
                Preliquidacion(
                    planta=row[COL_MAP["planta"]].strip(),
                    promotor=row[COL_MAP["promotor"]].strip(),
                    monto_liquido=float(monto_raw),
                    correo_promotor=row[COL_MAP["correo_promotor"]].strip(),
                    estado=row[COL_MAP["estado"]].strip() or None,
                    row_index=i,
                )
            )
        except (IndexError, ValueError):
            continue  # skip malformed rows silently

    return results


if __name__ == "__main__":
    records = fetch_preliquidaciones()
    for r in records:
        print(r)
