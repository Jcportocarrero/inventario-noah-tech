import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ROL_HOME } from "@/lib/constants";
import { formatDateTime } from "@/lib/format";
import PageHeader from "@/components/PageHeader";

export const dynamic = "force-dynamic";

const ETIQUETAS: Record<string, string> = {
  "sesion.iniciada": "Inicio de sesión",
  "sesion.cerrada": "Cierre de sesión",
  "pagina.visitada": "Visita",
  "productos.busqueda": "Búsqueda",
  "cuenta.clave_cambiada": "Cambio de contraseña",
  "usuario.clave_restablecida": "Restablecimiento de contraseña",
  "usuario.creado": "Usuario creado",
  "usuario.actualizado": "Usuario actualizado",
  "producto.creado": "Producto creado",
  "producto.actualizado": "Producto actualizado",
  "cliente.creado": "Cliente creado",
  "cliente.actualizado": "Cliente actualizado",
  "cliente.eliminado": "Cliente eliminado",
  "cliente.seguimiento_actualizado": "Etapa de seguimiento actualizada",
  "proveedor.creado": "Proveedor creado",
  "proveedor.actualizado": "Proveedor actualizado",
};

export default async function LogsPage() {
  const { supabase, perfil } = await getSession();
  if (perfil.rol !== "administrador") redirect(ROL_HOME[perfil.rol]);

  const { data: logs, error } = await supabase
    .from("logs_actividad")
    .select("id, usuario_id, accion, descripcion, entidad, created_at")
    .order("created_at", { ascending: false })
    .limit(200);
  const usuarioIds = [...new Set((logs ?? []).map((log) => log.usuario_id))];
  const { data: perfiles, error: errorPerfiles } = usuarioIds.length
    ? await supabase.from("perfiles").select("id, nombre_completo, correo").in("id", usuarioIds)
    : { data: [], error: null };
  const usuarios = new Map((perfiles ?? []).map((usuario) => [usuario.id, usuario]));

  return (
    <div>
      <PageHeader
        titulo="Registro de actividad"
        descripcion="Historial de acciones realizadas por los usuarios, con fecha y hora de Lima."
      />
      {(error || errorPerfiles) && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          No se pudo cargar el registro de actividad. Verifica que ejecutaste el script
          supabase/04_auditoria.sql en Supabase.
        </div>
      )}
      <div className="card overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Fecha y hora</th>
              <th className="px-4 py-3 font-semibold">Usuario</th>
              <th className="px-4 py-3 font-semibold">Acción</th>
              <th className="px-4 py-3 font-semibold">Detalle</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {(logs ?? []).map((log) => {
              const usuario = usuarios.get(log.usuario_id);
              return (
                <tr key={log.id} className="align-top hover:bg-slate-50">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-600">
                    {formatDateTime(log.created_at)}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-slate-800">{usuario?.nombre_completo ?? "Usuario"}</p>
                    <p className="text-xs text-slate-500">{usuario?.correo ?? "—"}</p>
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 font-medium text-slate-700">
                    {ETIQUETAS[log.accion] ?? log.accion}
                  </td>
                  <td className="min-w-60 px-4 py-3 text-slate-600">{log.descripcion}</td>
                </tr>
              );
            })}
            {!error && (logs ?? []).length === 0 && (
              <tr>
                <td colSpan={4} className="px-4 py-10 text-center text-slate-500">
                  Todavía no hay actividad registrada.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {(logs ?? []).length === 200 && (
        <p className="mt-3 text-xs text-slate-500">Se muestran las 200 actividades más recientes.</p>
      )}
    </div>
  );
}
