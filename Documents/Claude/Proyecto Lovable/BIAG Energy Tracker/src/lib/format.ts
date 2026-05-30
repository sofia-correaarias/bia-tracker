export const fmtCOP = (n: number) =>
  "$" + Math.round(n).toLocaleString("es-CO");

export const fmtNum = (n: number, decimals = 2) =>
  n.toLocaleString("es-CO", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });

export const fmtKwh = (n: number) =>
  n.toLocaleString("es-CO", { maximumFractionDigits: 2 }) + " kWh";

const meses = [
  "Ene", "Feb", "Mar", "Abr", "May", "Jun",
  "Jul", "Ago", "Sep", "Oct", "Nov", "Dic",
];
const mesesLong = [
  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",
  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre",
];

export const fmtPeriod = (iso: string) => {
  const d = new Date(iso);
  return `${meses[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
export const fmtPeriodLong = (iso: string) => {
  const d = new Date(iso);
  return `${mesesLong[d.getUTCMonth()]} de ${d.getUTCFullYear()}`;
};
