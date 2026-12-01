"use client";

import { createClient } from "@/lib/supabase/client";

export async function registrarActividad(
  accion: string,
  descripcion: string,
  entidad?: string,
  entidadId?: string
): Promise<void> {
  const supabase = createClient();
  const {
    data: { user },
    error: errorUsuario,
  } = await supabase.auth.getUser();

  if (errorUsuario) throw new Error(`No se pudo identificar al usuario: ${errorUsuario.message}`);
  if (!user) throw new Error("No hay una sesión activa para registrar la actividad.");

  const { error } = await supabase.from("logs_actividad").insert({
    usuario_id: user.id,
    accion,
    descripcion,
    entidad: entidad ?? null,
    entidad_id: entidadId ?? null,
  });

  if (error) throw new Error(`No se pudo registrar la actividad: ${error.message}`);
}
