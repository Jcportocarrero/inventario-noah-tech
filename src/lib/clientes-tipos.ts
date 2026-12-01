export const ETAPAS_SEGUIMIENTO = [
  "nuevo",
  "contactado",
  "en_seguimiento",
  "ganado",
  "no_interesado",
] as const;

export type EtapaSeguimiento = (typeof ETAPAS_SEGUIMIENTO)[number];

export interface Cliente {
  id: string;
  nombres: string;
  apellidos: string;
  dni: string;
  telefono: string | null;
  correo: string | null;
  direccion: string | null;
  created_at: string;
}

export interface ClienteSeguimiento extends Cliente {
  etapa_seguimiento: EtapaSeguimiento;
  proximo_contacto: string | null;
  nota_seguimiento: string | null;
}

export interface DatosCliente {
  nombres: string;
  apellidos: string;
  dni: string;
  telefono: string;
  correo: string;
  direccion: string;
}

export interface DatosSeguimiento {
  etapa_seguimiento: EtapaSeguimiento;
  proximo_contacto: string;
  nota_seguimiento: string;
}

export type ResultadoCliente =
  | { ok: true }
  | { ok: false; error: string };
