"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import type {
  DatosProveedor,
  RespuestaProveedores,
} from "@/lib/proveedores-tipos";

interface ContextoAdmin {
  supabase: ReturnType<typeof createClient>;
}

async function obtenerContextoAdmin(): Promise<ContextoAdmin | { error: string }> {
  const supabase = createClient();
  const {
    data: { user },
    error: errorAuth,
  } = await supabase.auth.getUser();
  if (errorAuth) return { error: "No se pudo verificar tu sesión." };
  if (!user) return { error: "Inicia sesión para administrar proveedores." };

  const { data: perfil, error } = await supabase
    .from("perfiles")
    .select("rol, activo")
    .eq("id", user.id)
    .maybeSingle();
  if (error) return { error: "No se pudieron verificar tus permisos." };
  if (!perfil?.activo || perfil.rol !== "administrador") {
    return { error: "Solo un administrador puede modificar proveedores." };
  }
  return { supabase };
}

function limpiar(valor: unknown): string {
  return String(valor ?? "").trim().replace(/\s+/g, " ");
}

function validarDatos(input: DatosProveedor): { datos?: DatosProveedor; error?: string } {
  const datos: DatosProveedor = {
    razon_social: limpiar(input?.razon_social),
    ruc: limpiar(input?.ruc),
    contacto: limpiar(input?.contacto),
    direccion: limpiar(input?.direccion),
    sitio_web: limpiar(input?.sitio_web),
  };
  if (!datos.razon_social) return { error: "Ingresa la razón social o nombre comercial." };
  if (datos.razon_social.length > 120) return { error: "El nombre no puede superar 120 caracteres." };
  if (datos.ruc && !/^\d{11}$/.test(datos.ruc)) return { error: "El RUC debe tener exactamente 11 dígitos." };
  if (datos.contacto.length > 100) return { error: "El contacto no puede superar 100 caracteres." };
  if (datos.direccion.length > 250) return { error: "La dirección no puede superar 250 caracteres." };
  if (datos.sitio_web) {
    if (datos.sitio_web.length > 255) return { error: "El sitio web no puede superar 255 caracteres." };
    try {
      const url = new URL(datos.sitio_web);
      if (url.protocol !== "https:" && url.protocol !== "http:") {
        return { error: "El sitio web debe comenzar con http:// o https://." };
      }
    } catch {
      return { error: "Ingresa una URL válida para el sitio web." };
    }
  }
  return { datos };
}

function datosParaGuardar(datos: DatosProveedor) {
  return {
    razon_social: datos.razon_social,
    ruc: datos.ruc || null,
    contacto: datos.contacto || null,
    direccion: datos.direccion || null,
    sitio_web: datos.sitio_web || null,
  };
}

function esUuid(valor: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(valor);
}

export async function crearProveedor(input: DatosProveedor): Promise<RespuestaProveedores> {
  const contexto = await obtenerContextoAdmin();
  if ("error" in contexto) return { ok: false, error: contexto.error };
  const validacion = validarDatos(input);
  if (!validacion.datos) return { ok: false, error: validacion.error ?? "Revisa los datos ingresados." };

  const { error } = await contexto.supabase.from("proveedores").insert(datosParaGuardar(validacion.datos));
  if (error) {
    if (error.code === "23505") return { ok: false, error: "Ya existe un proveedor registrado con ese RUC." };
    return { ok: false, error: `No se pudo crear el proveedor. ${error.message}` };
  }
  revalidatePath("/proveedores");
  revalidatePath("/productos/nuevo");
  return { ok: true, data: undefined };
}

export async function actualizarProveedor(
  id: string,
  input: DatosProveedor
): Promise<RespuestaProveedores> {
  const contexto = await obtenerContextoAdmin();
  if ("error" in contexto) return { ok: false, error: contexto.error };
  if (!esUuid(id)) return { ok: false, error: "El proveedor seleccionado no es válido." };
  const validacion = validarDatos(input);
  if (!validacion.datos) return { ok: false, error: validacion.error ?? "Revisa los datos ingresados." };

  const { data, error } = await contexto.supabase
    .from("proveedores")
    .update(datosParaGuardar(validacion.datos))
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    if (error.code === "23505") return { ok: false, error: "Ya existe un proveedor registrado con ese RUC." };
    return { ok: false, error: `No se pudo actualizar el proveedor. ${error.message}` };
  }
  if (!data) return { ok: false, error: "No se encontró el proveedor." };

  revalidatePath("/proveedores");
  revalidatePath("/productos/nuevo");
  return { ok: true, data: undefined };
}

export async function cambiarEstadoProveedor(id: string): Promise<RespuestaProveedores> {
  const contexto = await obtenerContextoAdmin();
  if ("error" in contexto) return { ok: false, error: contexto.error };
  if (!esUuid(id)) return { ok: false, error: "El proveedor seleccionado no es válido." };

  const { data: proveedor, error: errorLectura } = await contexto.supabase
    .from("proveedores")
    .select("activo")
    .eq("id", id)
    .maybeSingle();
  if (errorLectura) return { ok: false, error: `No se pudo consultar el proveedor. ${errorLectura.message}` };
  if (!proveedor) return { ok: false, error: "No se encontró el proveedor." };

  const { error } = await contexto.supabase
    .from("proveedores")
    .update({ activo: !proveedor.activo })
    .eq("id", id);
  if (error) return { ok: false, error: `No se pudo cambiar el estado del proveedor. ${error.message}` };

  revalidatePath("/proveedores");
  revalidatePath("/productos/nuevo");
  return { ok: true, data: undefined };
}
