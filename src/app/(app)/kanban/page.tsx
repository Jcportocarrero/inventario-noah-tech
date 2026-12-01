import { getSession } from "@/lib/auth";
import type { ClienteSeguimiento } from "@/lib/clientes-tipos";
import PageHeader from "@/components/PageHeader";
import KanbanTablero from "./KanbanTablero";

export const dynamic = "force-dynamic";

export default async function KanbanPage() {
  const { supabase, perfil } = await getSession();
  const { data, error } = await supabase
    .from("clientes")
    .select("id, nombres, apellidos, dni, telefono, correo, direccion, etapa_seguimiento, proximo_contacto, nota_seguimiento, created_at")
    .order("created_at", { ascending: false });

  return (
    <div>
      <PageHeader
        titulo="Kanban"
        descripcion="Da seguimiento a tus clientes y organiza las próximas acciones."
      />
      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          No se pudo cargar el tablero. Verifica que ejecutaste los scripts
          supabase/05_clientes.sql y supabase/06_seguimiento_clientes.sql en Supabase.
        </div>
      )}
      {!error && data?.length === 0 && (
        <div className="mb-4 rounded-lg border border-sky-200 bg-sky-50 p-3 text-sm text-sky-800">
          Todavía no hay clientes. Regístralos desde el módulo Clientes y aparecerán aquí.
        </div>
      )}
      <KanbanTablero
        clientes={(data ?? []) as ClienteSeguimiento[]}
        puedeEditar={perfil.rol !== "consultor"}
      />
    </div>
  );
}
