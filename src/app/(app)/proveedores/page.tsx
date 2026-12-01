import { getSession } from "@/lib/auth";
import type { ProveedorRegistro } from "@/lib/proveedores-tipos";
import PageHeader from "@/components/PageHeader";
import ProveedoresModulo from "./ProveedoresModulo";

export const dynamic = "force-dynamic";

export default async function ProveedoresPage() {
  const { supabase, perfil } = await getSession();
  const { data, error } = await supabase
    .from("proveedores")
    .select("id, razon_social, ruc, contacto, direccion, sitio_web, activo")
    .order("razon_social");

  return (
    <div>
      <PageHeader
        titulo="Proveedores"
        descripcion="Administra manualmente los proveedores registrados en el inventario."
      />
      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          No se pudo cargar el módulo de proveedores. Verifica que ejecutaste
          supabase/08_modulo_proveedores.sql en Supabase.
        </div>
      )}
      <ProveedoresModulo
        proveedores={(data ?? []) as ProveedorRegistro[]}
        puedeEditar={perfil.rol === "administrador"}
      />
    </div>
  );
}
