import { getSession } from "@/lib/auth";
import type { Cliente } from "@/lib/clientes-tipos";
import PageHeader from "@/components/PageHeader";
import ClientesTabla from "./ClientesTabla";

export const dynamic = "force-dynamic";

export default async function ClientesPage() {
  const { supabase, perfil } = await getSession();
  const { data, error } = await supabase
    .from("clientes")
    .select("id, nombres, apellidos, dni, telefono, correo, direccion, created_at")
    .order("apellidos", { ascending: true })
    .order("nombres", { ascending: true });

  return (
    <div>
      <PageHeader
        titulo="Clientes"
        descripcion="Consulta y administra los datos de contacto de tus clientes."
      />
      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          No se pudo cargar la lista de clientes. Verifica que ejecutaste
          supabase/05_clientes.sql en Supabase.
        </div>
      )}
      <ClientesTabla
        clientes={(data ?? []) as Cliente[]}
        puedeEditar={perfil.rol !== "consultor"}
      />
    </div>
  );
}
