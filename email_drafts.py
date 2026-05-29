import os
import smtplib
from datetime import datetime
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText

import pandas as pd

# Config
SPREADSHEET_ID = "1NO2NWsj43zHKMU6WfZZKkCNjzk2PeJA22ZkVpA71EHs"
GMAIL_USER = os.getenv("GMAIL_USER", "laurasofia.correa@bia.app")
GMAIL_APP_PASSWORD = os.getenv("GMAIL_APP_PASSWORD", "")

COLS_DATA = [
    "Grupo",
    "Código Planta",
    "Contraparte",
    "Cantidad (kWh/mes)",
    "Tarifa indexada ($/KWh)",
    "Total a cobrar",
]

NUMERIC_COLS = ["Cantidad (kWh/mes)", "Tarifa indexada ($/KWh)", "Total a cobrar"]


def _to_float(val) -> float:
    if isinstance(val, (int, float)):
        return float(val)
    return float(str(val).replace("$", "").replace(",", "").strip())


def _read_sheet(nombre: str) -> pd.DataFrame:
    url = (
        f"https://docs.google.com/spreadsheets/d/{SPREADSHEET_ID}"
        f"/gviz/tq?tqx=out:csv&sheet={nombre}"
    )
    df = pd.read_csv(url, encoding="utf-8")
    df.columns = df.columns.str.strip()
    df = df.loc[:, ~df.columns.str.startswith("Unnamed")]
    df = df.map(lambda x: x.replace("\n", " ").strip() if isinstance(x, str) else x)
    return df


def fetch_mes_actual() -> pd.DataFrame:
    mes = datetime.now().strftime("%m-%Y")
    df = _read_sheet(mes)[COLS_DATA].dropna(subset=["Código Planta"])
    for col in NUMERIC_COLS:
        df[col] = df[col].apply(_to_float)
    correos = _read_sheet("Correos")[["Código Planta", "Correo"]].dropna(subset=["Código Planta"])
    df = df.merge(correos, on="Código Planta", how="left")
    sin_correo = df["Correo"].isna().sum()
    if sin_correo:
        print(f"  AVISO: {sin_correo} fila(s) sin correo asociado - se omitiran.")
    return df.dropna(subset=["Correo"])


def _render_html(rows: pd.DataFrame, mes: str, grupo: str) -> str:
    filas = ""
    for _, r in rows.iterrows():
        filas += f"""
        <tr>
          <td>{r['Código Planta']}</td>
          <td>{r['Contraparte']}</td>
          <td style="text-align:right">{r['Cantidad (kWh/mes)']:,.0f}</td>
          <td style="text-align:right">{r['Tarifa indexada ($/KWh)']:,.4f}</td>
          <td style="text-align:right"><strong>{r['Total a cobrar']:,.2f}</strong></td>
        </tr>"""

    return f"""
    <html><body style="font-family:Arial,sans-serif;color:#333">
      <p>Estimado {grupo},</p>
      <p>Adjunto encontrará la <strong>preliquidación correspondiente a {mes}</strong>
         para su revisión y aprobación.</p>
      <table border="1" cellpadding="6" cellspacing="0"
             style="border-collapse:collapse;width:100%;font-size:13px">
        <thead style="background:#1a73e8;color:#fff">
          <tr>
            <th>Planta</th><th>Contraparte</th>
            <th>Cantidad</th><th>Precio</th><th>Total a cobrar</th>
          </tr>
        </thead>
        <tbody>{filas}</tbody>
      </table>
      <br>
      <p style="color:#888;font-size:11px">Este es un mensaje automático — BIA App</p>
    </body></html>"""


def _smtp_session():
    server = smtplib.SMTP("smtp.gmail.com", 587)
    server.ehlo()
    server.starttls()
    server.login(GMAIL_USER, GMAIL_APP_PASSWORD)
    return server


def enviar_correos():
    mes = datetime.now().strftime("%m-%Y")
    df = fetch_mes_actual()

    enviados = []
    with _smtp_session() as server:
        for correo, grupo in df.groupby("Correo"):
            nombre_grupo = grupo["Grupo"].iloc[0]
            msg = MIMEMultipart("alternative")
            msg["From"] = GMAIL_USER
            msg["To"] = correo
            msg["Subject"] = f"Preliquidación {mes} — Revisión y aprobación"
            msg.attach(MIMEText(_render_html(grupo, mes, nombre_grupo), "html"))
            server.sendmail(GMAIL_USER, [correo], msg.as_string())
            enviados.append(correo)
            print(f"  Enviado -> {correo}")

    print(f"\n{len(enviados)} correo(s) enviados.")
    return enviados


def preview_correos():
    import webbrowser, tempfile, pathlib
    mes = datetime.now().strftime("%m-%Y")
    df = fetch_mes_actual()
    for correo, grupo in df.groupby("Correo"):
        nombre = correo.replace("@", "_").replace(".", "_")
        path = pathlib.Path(tempfile.gettempdir()) / f"preview_{nombre}.html"
        nombre_grupo = grupo["Grupo"].iloc[0]
        html = _render_html(grupo, mes, nombre_grupo)
        path.write_text(html, encoding="utf-8")
        print(f"  Abriendo preview -> {correo} ({nombre_grupo})")
        webbrowser.open(path.as_uri())


if __name__ == "__main__":
    import sys
    if "--preview" in sys.argv:
        preview_correos()
    else:
        enviar_correos()
