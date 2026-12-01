"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Globe2, Pencil, Plus, Search } from "lucide-react";
import Modal from "@/components/Modal";
import type { DatosProveedor, ProveedorRegistro } from "@/lib/proveedores-tipos";
import {
  actualizarProveedor,
  cambiarEstadoProveedor,
  crearProveedor,
} from "./actions";

const VACIO: DatosProveedor = {
  razon_social: "",
  ruc: "",
  contacto: "",
  direccion: "",
  sitio_web: "",
};

export default function ProveedoresModulo({
  proveedores,
  puedeEditar,
}: {
  proveedores: ProveedorRegistro[];
  puedeEditar: boolean;
}) {
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [crearAbierto, setCrearAbierto] = useState(false);
  const [proveedorEditando, setProveedorEditando] = useState<ProveedorRegistro | null>(null);
  const [estadoId, setEstadoId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [exito, setExito] = useState<string | null>(null);
  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase("es");
    if (!texto) return proveedores;
    return proveedores.filter((proveedor) =>
      [
        proveedor.razon_social,
        proveedor.ruc ?? "",
        proveedor.contacto ?? "",
        proveedor.direccion ?? "",
      ].some((campo) => campo.toLocaleLowerCase("es").includes(texto))
    );
  }, [busqueda, proveedores]);

  function abrirCreacion() {
    setError(null);
    setExito(null);
    setProveedorEditando(null);
    setCrearAbierto(true);
  }

  async function alternarEstado(proveedor: ProveedorRegistro) {
    setError(null);
    setExito(null);
    setEstadoId(proveedor.id);
    try {
      const resultado = await cambiarEstadoProveedor(proveedor.id);
      if (!resultado.ok) setError(resultado.error);
      else {
        setExito(`Proveedor ${proveedor.activo ? "desactivado" : "activado"}.`);
        router.refresh();
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo cambiar el estado.");
    } finally {
      setEstadoId(null);
    }
  }

  return (
    <div>
      <section className="card p-4">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative min-w-[220px] flex-1">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Buscar por nombre, RUC, contacto o dirección"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              aria-label="Buscar proveedores registrados"
            />
          </div>
          {puedeEditar && (
            <button
              type="button"
              className="btn-primary"
              onClick={abrirCreacion}
            >
              <Plus className="h-4 w-4" /> Nuevo proveedor
            </button>
          )}
        </div>
      </section>

      {(error || exito) && (
        <div
          className={`mt-4 rounded-lg border p-3 text-sm ${
            error
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
          role={error ? "alert" : "status"}
        >
          {error ?? exito}
        </div>
      )}

      <div className="card mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Proveedor</th>
              <th className="px-4 py-3 font-semibold">RUC</th>
              <th className="px-4 py-3 font-semibold">Contacto</th>
              <th className="px-4 py-3 font-semibold">Dirección</th>
              <th className="px-4 py-3 font-semibold">Estado</th>
              {puedeEditar && <th className="px-4 py-3 text-right font-semibold">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtrados.map((proveedor) => (
              <tr key={proveedor.id} className={proveedor.activo ? "hover:bg-slate-50" : "bg-slate-50/60"}>
                <td className="min-w-48 px-4 py-3">
                  <p className="font-medium text-slate-800">{proveedor.razon_social}</p>
                  {proveedor.sitio_web && (
                    <a
                      href={proveedor.sitio_web}
                      target="_blank"
                      rel="noreferrer"
                      className="mt-1 inline-flex max-w-64 items-center gap-1 truncate text-xs text-brand-700 hover:underline"
                    >
                      <Globe2 className="h-3 w-3 shrink-0" /> {proveedor.sitio_web}
                    </a>
                  )}
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-600">{proveedor.ruc?.trim() || "—"}</td>
                <td className="px-4 py-3 text-slate-600">{proveedor.contacto || "—"}</td>
                <td className="min-w-48 px-4 py-3 text-slate-600">{proveedor.direccion || "—"}</td>
                <td className="whitespace-nowrap px-4 py-3">
                  <span className={`inline-flex items-center gap-1.5 text-xs font-medium ${proveedor.activo ? "text-emerald-700" : "text-slate-500"}`}>
                    <span className={`h-1.5 w-1.5 rounded-full ${proveedor.activo ? "bg-emerald-500" : "bg-slate-400"}`} />
                    {proveedor.activo ? "Activo" : "Inactivo"}
                  </span>
                </td>
                {puedeEditar && (
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        aria-label={`Editar ${proveedor.razon_social}`}
                        onClick={() => {
                          setError(null);
                          setExito(null);
                          setCrearAbierto(false);
                          setProveedorEditando(proveedor);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className="rounded-md px-2 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-100 disabled:opacity-50"
                        disabled={estadoId === proveedor.id}
                        onClick={() => void alternarEstado(proveedor)}
                      >
                        {proveedor.activo ? "Desactivar" : "Activar"}
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {filtrados.length === 0 && (
              <tr>
                <td colSpan={puedeEditar ? 6 : 5} className="px-4 py-10 text-center text-slate-500">
                  {proveedores.length === 0
                    ? "Todavía no hay proveedores registrados."
                    : "No se encontraron proveedores con esos datos."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        {filtrados.length} de {proveedores.length} proveedores.
      </p>

      {proveedorEditando !== null && (
        <ProveedorModal
          inicial={{
            razon_social: proveedorEditando.razon_social,
            ruc: proveedorEditando.ruc ?? "",
            contacto: proveedorEditando.contacto ?? "",
            direccion: proveedorEditando.direccion ?? "",
            sitio_web: proveedorEditando.sitio_web ?? "",
          }}
          editar
          onClose={() => setProveedorEditando(null)}
          onGuardar={async (datos) => {
            const resultado = await actualizarProveedor(proveedorEditando.id, datos);
            if (resultado.ok) {
              setProveedorEditando(null);
              router.refresh();
            }
            return resultado;
          }}
        />
      )}
      {proveedorEditando === null && crearAbierto && (
        <ProveedorModal
          inicial={VACIO}
          editar={false}
          onClose={() => setCrearAbierto(false)}
          onGuardar={async (datos) => {
            const resultado = await crearProveedor(datos);
            if (resultado.ok) {
              setCrearAbierto(false);
              router.refresh();
            }
            return resultado;
          }}
        />
      )}
    </div>
  );
}

function ProveedorModal({
  inicial,
  editar,
  onClose,
  onGuardar,
}: {
  inicial: DatosProveedor;
  editar: boolean;
  onClose: () => void;
  onGuardar: (datos: DatosProveedor) => Promise<{ ok: boolean; error?: string }>;
}) {
  const [datos, setDatos] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setGuardando(true);
    try {
      const resultado = await onGuardar(datos);
      if (!resultado.ok) setError(resultado.error ?? "No se pudo guardar el proveedor.");
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo guardar el proveedor.");
    } finally {
      setGuardando(false);
    }
  }

  function campo(
    llave: keyof DatosProveedor,
    etiqueta: string,
    maxLength: number,
    tipo = "text"
  ) {
    const id = `proveedor-${llave}`;
    return (
      <div key={llave}>
        <label htmlFor={id} className="label">{etiqueta}</label>
        <input
          id={id}
          className="input"
          type={tipo}
          value={datos[llave]}
          maxLength={maxLength}
          inputMode={llave === "ruc" ? "numeric" : undefined}
          onChange={(event) =>
            setDatos((actual) => ({
              ...actual,
              [llave]: llave === "ruc"
                ? event.target.value.replace(/\D/g, "").slice(0, 11)
                : event.target.value,
            }))
          }
        />
      </div>
    );
  }

  return (
    <Modal titulo={editar ? "Editar proveedor" : "Nuevo proveedor"} onClose={onClose}>
      <form onSubmit={enviar} className="max-h-[75vh] space-y-4 overflow-y-auto" noValidate>
        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        {campo("razon_social", "Razón social o nombre comercial *", 120)}
        {campo("ruc", "RUC", 11)}
        {campo("contacto", "Teléfono o correo de contacto", 100)}
        {campo("direccion", "Dirección", 250)}
        {campo("sitio_web", "Sitio web", 255, "url")}
        <p className="text-xs text-slate-400">El RUC y los datos de contacto son opcionales. Se puede desactivar un proveedor sin afectar productos registrados.</p>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={guardando}>
            Cancelar
          </button>
          <button type="submit" className="btn-primary" disabled={guardando}>
            {guardando ? "Guardando..." : editar ? "Guardar cambios" : "Crear proveedor"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
