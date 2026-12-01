"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import {
  ETAPAS_SEGUIMIENTO,
  type DatosCliente,
  type DatosSeguimiento,
  type EtapaSeguimiento,
  type ResultadoCliente,
} from "@/lib/clientes-tipos";

interface Contexto {
  supabase: ReturnType<typeof createClient>;
}

type ResultadoContexto = Contexto | { error: string };

async function obtenerContexto(escritura: boolean): Promise<ResultadoContexto> {
  const supabase = createClient();
  const {
    data: { user },
    error: errorAuth,
  } = await supabase.auth.getUser();
  if (errorAuth) return { error: "No se pudo verificar la sesión." };
  if (!user) return { error: "Inicia sesión para administrar clientes." };

  const { data: perfil, error } = await supabase
    .from("perfiles")
    .select("rol, activo")
    .eq("id", user.id)
    .maybeSingle();
  if (error) return { error: "No se pudieron verificar tus permisos." };
  if (!perfil?.activo) return { error: "Tu usuario no tiene acceso activo al sistema." };
  if (escritura && perfil.rol === "consultor") {
    return { error: "Tu rol solo permite consultar los clientes." };
  }

  return { supabase };
}

function limpiar(valor: unknown): string {
  return String(valor ?? "").trim().replace(/\s+/g, " ");
}

function validarDatos(input: DatosCliente): { datos?: DatosCliente; error?: string } {
  const datos: DatosCliente = {
    nombres: limpiar(input?.nombres),
    apellidos: limpiar(input?.apellidos),
    dni: limpiar(input?.dni),
    telefono: limpiar(input?.telefono),
    correo: limpiar(input?.correo).toLowerCase(),
    direccion: limpiar(input?.direccion),
  };

  if (!datos.nombres) return { error: "Ingresa los nombres del cliente." };
  if (datos.nombres.length > 100) return { error: "Los nombres no pueden superar 100 caracteres." };
  if (!datos.apellidos) return { error: "Ingresa los apellidos del cliente." };
  if (datos.apellidos.length > 100) return { error: "Los apellidos no pueden superar 100 caracteres." };
  if (!/^\d{8}$/.test(datos.dni)) return { error: "El DNI debe tener exactamente 8 dígitos." };
  if (datos.telefono) {
    const digitos = datos.telefono.replace(/\D/g, "");
    if (!/^[+]?[\d\s()-]+$/.test(datos.telefono) || digitos.length < 7 || digitos.length > 15) {
      return { error: "Ingresa un teléfono válido (de 7 a 15 dígitos)." };
    }
    if (datos.telefono.length > 20) return { error: "El teléfono no puede superar 20 caracteres." };
  }
  if (datos.correo && (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(datos.correo) || datos.correo.length > 120)) {
    return { error: "Ingresa un correo válido de máximo 120 caracteres." };
  }
  if (datos.direccion.length > 250) return { error: "La dirección no puede superar 250 caracteres." };
  return { datos };
}

function validarSeguimiento(input: DatosSeguimiento): { datos?: DatosSeguimiento; error?: string } {
  const datos: DatosSeguimiento = {
    etapa_seguimiento: input?.etapa_seguimiento,
    proximo_contacto: limpiar(input?.proximo_contacto),
    nota_seguimiento: String(input?.nota_seguimiento ?? "").trim(),
  };
  if (!ETAPAS_SEGUIMIENTO.includes(datos.etapa_seguimiento)) {
    return { error: "Selecciona una etapa de seguimiento válida." };
  }
  if (
    datos.proximo_contacto &&
    (!/^\d{4}-\d{2}-\d{2}$/.test(datos.proximo_contacto) ||
      Number.isNaN(Date.parse(`${datos.proximo_contacto}T00:00:00Z`)) ||
      new Date(`${datos.proximo_contacto}T00:00:00Z`).toISOString().slice(0, 10) !== datos.proximo_contacto)
  ) {
    return { error: "La fecha del próximo contacto no es válida." };
  }
  if (datos.nota_seguimiento.length > 1000) {
    return { error: "La nota de seguimiento no puede superar 1000 caracteres." };
  }
  return { datos };
}

function datosParaGuardar(datos: DatosCliente) {
  return {
    ...datos,
    telefono: datos.telefono || null,
    correo: datos.correo || null,
    direccion: datos.direccion || null,
  };
}

function errorDuplicado(message: string): string {
  return message.toLowerCase().includes("dni")
    ? "Ya existe un cliente registrado con ese DNI."
    : "No se pudo guardar el cliente.";
}

export async function crearCliente(input: DatosCliente): Promise<ResultadoCliente> {
  const contexto = await obtenerContexto(true);
  if ("error" in contexto) return { ok: false, error: contexto.error };

  const validacion = validarDatos(input);
  if (!validacion.datos) return { ok: false, error: validacion.error ?? "Revisa los datos ingresados." };

  const { error } = await contexto.supabase.from("clientes").insert(datosParaGuardar(validacion.datos));
  if (error) {
    return {
      ok: false,
      error: error.code === "23505" ? errorDuplicado(error.message) : `No se pudo crear el cliente. ${error.message}`,
    };
  }

  revalidatePath("/clientes");
  return { ok: true };
}

export async function actualizarCliente(
  id: string,
  input: DatosCliente
): Promise<ResultadoCliente> {
  const contexto = await obtenerContexto(true);
  if ("error" in contexto) return { ok: false, error: contexto.error };
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return { ok: false, error: "El cliente seleccionado no es válido." };
  }

  const validacion = validarDatos(input);
  if (!validacion.datos) return { ok: false, error: validacion.error ?? "Revisa los datos ingresados." };

  const { data, error } = await contexto.supabase
    .from("clientes")
    .update(datosParaGuardar(validacion.datos))
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) {
    return {
      ok: false,
      error: error.code === "23505" ? errorDuplicado(error.message) : `No se pudo actualizar el cliente. ${error.message}`,
    };
  }
  if (!data) return { ok: false, error: "No se encontró el cliente para actualizar." };

  revalidatePath("/clientes");
  return { ok: true };
}

export async function actualizarEtapaCliente(
  id: string,
  etapa: EtapaSeguimiento
): Promise<ResultadoCliente> {
  const contexto = await obtenerContexto(true);
  if ("error" in contexto) return { ok: false, error: contexto.error };
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return { ok: false, error: "El cliente seleccionado no es válido." };
  }
  if (!ETAPAS_SEGUIMIENTO.includes(etapa)) {
    return { ok: false, error: "Selecciona una etapa de seguimiento válida." };
  }

  const { data, error } = await contexto.supabase
    .from("clientes")
    .update({ etapa_seguimiento: etapa })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return { ok: false, error: `No se pudo mover el cliente. ${error.message}` };
  if (!data) return { ok: false, error: "No se encontró el cliente para actualizar." };

  revalidatePath("/clientes");
  revalidatePath("/kanban");
  return { ok: true };
}

export async function actualizarSeguimientoCliente(
  id: string,
  input: DatosSeguimiento
): Promise<ResultadoCliente> {
  const contexto = await obtenerContexto(true);
  if ("error" in contexto) return { ok: false, error: contexto.error };
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return { ok: false, error: "El cliente seleccionado no es válido." };
  }
  const validacion = validarSeguimiento(input);
  if (!validacion.datos) return { ok: false, error: validacion.error ?? "Revisa los datos ingresados." };

  const { data, error } = await contexto.supabase
    .from("clientes")
    .update({
      ...validacion.datos,
      proximo_contacto: validacion.datos.proximo_contacto || null,
      nota_seguimiento: validacion.datos.nota_seguimiento || null,
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return { ok: false, error: `No se pudo guardar el seguimiento. ${error.message}` };
  if (!data) return { ok: false, error: "No se encontró el cliente para actualizar." };

  revalidatePath("/kanban");
  return { ok: true };
}

export async function eliminarCliente(id: string): Promise<ResultadoCliente> {
  const contexto = await obtenerContexto(true);
  if ("error" in contexto) return { ok: false, error: contexto.error };
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return { ok: false, error: "El cliente seleccionado no es válido." };
  }

  const { data, error } = await contexto.supabase
    .from("clientes")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();
  if (error) return { ok: false, error: `No se pudo eliminar el cliente. ${error.message}` };
  if (!data) return { ok: false, error: "No se encontró el cliente para eliminar." };

  revalidatePath("/clientes");
  return { ok: true };
}
