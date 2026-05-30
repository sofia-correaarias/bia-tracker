import { Liquidacion, tarifaIndexada } from "@/lib/liquidacion";
import { fmtCOP, fmtNum, fmtPeriodLong } from "@/lib/format";

export const printLiquidacion = (liq: Liquidacion, realKwh: number) => {
  const ti = tarifaIndexada(liq);
  const totalReal = ti * realKwh;
  const totalContractual = ti * liq.cantidad_kwh;
  const w = window.open("", "_blank", "width=900,height=1100");
  if (!w) return;
  w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Liquidación ${liq.grupo} ${liq.fecha}</title>
  <style>
    body{font-family:'Segoe UI',Inter,system-ui,sans-serif;color:#1a2332;padding:48px;max-width:780px;margin:auto;}
    h1{font-size:22px;margin:0 0 4px;color:#0d1b2a;}
    .sub{color:#5b6b7d;font-size:13px;margin-bottom:32px;}
    .brand{display:flex;align-items:center;gap:12px;border-bottom:3px solid #00C48C;padding-bottom:16px;margin-bottom:24px;}
    .logo{width:44px;height:44px;background:#0d1b2a;color:white;border-radius:8px;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:18px;}
    table{width:100%;border-collapse:collapse;margin:16px 0 24px;font-size:13px;}
    th,td{border:1px solid #d8dfe7;padding:8px 10px;text-align:left;}
    th{background:#f4f6f9;font-weight:600;}
    .grid{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin:16px 0;}
    .box{border:1px solid #d8dfe7;border-radius:6px;padding:12px;}
    .box .l{font-size:11px;text-transform:uppercase;color:#5b6b7d;letter-spacing:0.5px;}
    .box .v{font-size:15px;font-weight:600;margin-top:4px;}
    .total{background:#e0faf3;border:2px solid #00C48C;border-radius:8px;padding:18px;margin-top:24px;display:flex;justify-content:space-between;align-items:center;}
    .total .label{font-size:13px;color:#0d1b2a;font-weight:600;}
    .total .amount{font-size:24px;font-weight:700;color:#00805c;}
    .sig{margin-top:80px;display:grid;grid-template-columns:1fr 1fr;gap:60px;}
    .sig div{border-top:1px solid #1a2332;padding-top:8px;text-align:center;font-size:12px;}
    h2{font-size:14px;text-transform:uppercase;letter-spacing:1px;color:#5b6b7d;margin:24px 0 8px;}
    @media print{body{padding:24px;}}
  </style></head><body>
    <div class="brand">
      <div class="logo">B</div>
      <div>
        <h1>BIAG — Liquidación de Energía</h1>
        <div class="sub">Comercializador de energía · Colombia</div>
      </div>
    </div>

    <h2>Datos generales</h2>
    <table>
      <tr><th style="width:35%">Planta / Grupo</th><td>${liq.grupo}</td></tr>
      <tr><th>Promotor</th><td>${liq.promotor}</td></tr>
      <tr><th>Concepto</th><td>${liq.concepto} · ${liq.tipo}</td></tr>
      <tr><th>Período de facturación</th><td><b>${fmtPeriodLong(liq.fecha)}</b></td></tr>
      <tr><th>Mes base IPP</th><td>${fmtPeriodLong(liq.mes_base)}</td></tr>
    </table>

    <h2>Indexación</h2>
    <div class="grid">
      <div class="box"><div class="l">IPP Base</div><div class="v">${fmtNum(liq.ipp_base, 2)}</div></div>
      <div class="box"><div class="l">IPP Facturación</div><div class="v">${fmtNum(liq.ipp_facturacion, 4)}</div></div>
      <div class="box"><div class="l">Tarifa base</div><div class="v">$${fmtNum(liq.tarifa_base, 2)} /kWh</div></div>
      <div class="box"><div class="l">Tarifa indexada</div><div class="v">$${fmtNum(ti, 4)} /kWh</div></div>
    </div>
    <div class="sub" style="margin:0;">Fórmula: Tarifa indexada = Tarifa base × (IPP Facturación / IPP Base)</div>

    <h2>Generación y facturación</h2>
    <table>
      <tr><th>Concepto</th><th style="text-align:right">kWh</th><th style="text-align:right">Total COP</th></tr>
      <tr><td>Cantidad contractual</td><td style="text-align:right">${fmtNum(liq.cantidad_kwh, 2)}</td><td style="text-align:right">${fmtCOP(totalContractual)}</td></tr>
      <tr><td><b>Generación real medida</b></td><td style="text-align:right"><b>${fmtNum(realKwh, 2)}</b></td><td style="text-align:right"><b>${fmtCOP(totalReal)}</b></td></tr>
    </table>

    <div class="total">
      <div class="label">Total a cobrar — ${fmtPeriodLong(liq.fecha)}</div>
      <div class="amount">${fmtCOP(totalReal)}</div>
    </div>

    <div class="sig">
      <div>Por BIAG<br/><span style="color:#5b6b7d">Representante legal</span></div>
      <div>Por ${liq.promotor}<br/><span style="color:#5b6b7d">Representante legal</span></div>
    </div>

    <script>setTimeout(()=>window.print(),300);</script>
  </body></html>`);
  w.document.close();
};
