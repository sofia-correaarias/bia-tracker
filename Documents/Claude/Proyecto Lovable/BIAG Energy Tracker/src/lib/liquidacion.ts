export type Estado = "Proyectado" | "Pendiente" | "Liquidado";

export interface Liquidacion {
  id: string;
  grupo: string;
  promotor: string;
  concepto: string;
  fecha: string;
  mes_base: string;
  ipp_base: number;
  ipp_facturacion: number;
  tipo: string;
  cantidad_kwh: number;
  tarifa_base: number;
  generacion_real_kwh: number | null;
  estado: Estado;
}

export const tarifaIndexada = (l: Pick<Liquidacion, "tarifa_base" | "ipp_facturacion" | "ipp_base">) =>
  l.tarifa_base * (l.ipp_facturacion / l.ipp_base);

export const totalACobrar = (l: Liquidacion) =>
  tarifaIndexada(l) * l.cantidad_kwh;

export const totalReal = (l: Liquidacion) =>
  l.generacion_real_kwh != null ? tarifaIndexada(l) * l.generacion_real_kwh : null;
