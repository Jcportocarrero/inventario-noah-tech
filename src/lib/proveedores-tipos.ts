export interface ProveedorRegistro {
  id: string;
  razon_social: string;
  ruc: string | null;
  contacto: string | null;
  direccion: string | null;
  sitio_web: string | null;
  activo: boolean;
}

export interface DatosProveedor {
  razon_social: string;
  ruc: string;
  contacto: string;
  direccion: string;
  sitio_web: string;
}

export type RespuestaProveedores<T = undefined> =
  | { ok: true; data: T }
  | { ok: false; error: string };
