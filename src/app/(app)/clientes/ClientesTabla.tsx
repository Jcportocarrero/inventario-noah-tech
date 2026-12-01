"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Plus, Search, Trash2 } from "lucide-react";
import Modal from "@/components/Modal";
import type { Cliente, DatosCliente } from "@/lib/clientes-tipos";
import { actualizarCliente, crearCliente, eliminarCliente } from "./actions";

const VACIO: DatosCliente = {
  nombres: "",
  apellidos: "",
  dni: "",
  telefono: "",
  correo: "",
  direccion: "",
};

export default function ClientesTabla({
  clientes,
  puedeEditar,
}: {
  clientes: Cliente[];
  puedeEditar: boolean;
}) {
  const [busqueda, setBusqueda] = useState("");
  const [clienteEditando, setClienteEditando] = useState<Cliente | null>(null);
  const [crearAbierto, setCrearAbierto] = useState(false);
  const [mensaje, setMensaje] = useState<string | null>(null);
  const [eliminandoId, setEliminandoId] = useState<string | null>(null);
  const router = useRouter();
  const filtrados = useMemo(() => {
    const query = busqueda.trim().toLocaleLowerCase("es");
    if (!query) return clientes;
    return clientes.filter((cliente) =>
      [
        cliente.nombres,
        cliente.apellidos,
        cliente.dni,
        cliente.telefono ?? "",
        cliente.correo ?? "",
      ].some((campo) => campo.toLocaleLowerCase("es").includes(query))
    );
  }, [busqueda, clientes]);

  async function borrar(cliente: Cliente) {
    if (!window.confirm(`¿Eliminar al cliente ${cliente.nombres} ${cliente.apellidos}?`)) return;
    setMensaje(null);
    setEliminandoId(cliente.id);
    try {
      const resultado = await eliminarCliente(cliente.id);
      if (!resultado.ok) {
        setMensaje(resultado.error);
        return;
      }
      setMensaje("Cliente eliminado correctamente.");
      router.refresh();
    } catch (error) {
      setMensaje(error instanceof Error ? error.message : "No se pudo eliminar el cliente.");
    } finally {
      setEliminandoId(null);
    }
  }

  return (
    <div>
      <div className="card flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Buscar por nombre, DNI, teléfono o correo"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            aria-label="Buscar clientes"
          />
        </div>
        {puedeEditar && (
          <button
            type="button"
            className="btn-primary"
            onClick={() => {
              setMensaje(null);
              setCrearAbierto(true);
            }}
          >
            <Plus className="h-4 w-4" /> Nuevo cliente
          </button>
        )}
      </div>

      {mensaje && (
        <div role="status" className="mt-4 rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-700">
          {mensaje}
        </div>
      )}

      <div className="card mt-4 overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              <th className="px-4 py-3 font-semibold">Nombres y apellidos</th>
              <th className="px-4 py-3 font-semibold">DNI</th>
              <th className="px-4 py-3 font-semibold">Teléfono</th>
              <th className="px-4 py-3 font-semibold">Correo</th>
              <th className="px-4 py-3 font-semibold">Dirección</th>
              {puedeEditar && <th className="px-4 py-3 text-right font-semibold">Acciones</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtrados.map((cliente) => (
              <tr key={cliente.id} className="hover:bg-slate-50">
                <td className="px-4 py-3 font-medium text-slate-800">
                  {cliente.nombres} {cliente.apellidos}
                </td>
                <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-600">{cliente.dni}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{cliente.telefono || "—"}</td>
                <td className="px-4 py-3 text-slate-600">{cliente.correo || "—"}</td>
                <td className="min-w-40 px-4 py-3 text-slate-600">{cliente.direccion || "—"}</td>
                {puedeEditar && (
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        className="rounded-md p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                        aria-label={`Editar a ${cliente.nombres} ${cliente.apellidos}`}
                        onClick={() => {
                          setMensaje(null);
                          setClienteEditando(cliente);
                        }}
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        className="rounded-md p-2 text-slate-500 hover:bg-red-50 hover:text-red-700 disabled:opacity-50"
                        aria-label={`Eliminar a ${cliente.nombres} ${cliente.apellidos}`}
                        disabled={eliminandoId === cliente.id}
                        onClick={() => void borrar(cliente)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}
            {filtrados.length === 0 && (
              <tr>
                <td colSpan={puedeEditar ? 6 : 5} className="px-4 py-10 text-center text-slate-500">
                  {clientes.length === 0
                    ? "Todavía no hay clientes registrados."
                    : "No se encontraron clientes con esos datos."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-slate-500">
        {filtrados.length} de {clientes.length} cliente{clientes.length === 1 ? "" : "s"}.
      </p>

      {(crearAbierto || clienteEditando) && (
        <ClienteModal
          inicial={clienteEditando ? {
            nombres: clienteEditando.nombres,
            apellidos: clienteEditando.apellidos,
            dni: clienteEditando.dni,
            telefono: clienteEditando.telefono ?? "",
            correo: clienteEditando.correo ?? "",
            direccion: clienteEditando.direccion ?? "",
          } : VACIO}
          editar={Boolean(clienteEditando)}
          onClose={() => {
            setCrearAbierto(false);
            setClienteEditando(null);
          }}
          onGuardar={async (datos) => {
            const resultado = clienteEditando
              ? await actualizarCliente(clienteEditando.id, datos)
              : await crearCliente(datos);
            if (resultado.ok) {
              setCrearAbierto(false);
              setClienteEditando(null);
              router.refresh();
            }
            return resultado;
          }}
        />
      )}
    </div>
  );
}

function ClienteModal({
  inicial,
  editar,
  onClose,
  onGuardar,
}: {
  inicial: DatosCliente;
  editar: boolean;
  onClose: () => void;
  onGuardar: (datos: DatosCliente) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const [datos, setDatos] = useState(inicial);
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  function cambiar(campo: keyof DatosCliente, valor: string) {
    setDatos((actual) => ({ ...actual, [campo]: valor }));
  }

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setGuardando(true);
    try {
      const resultado = await onGuardar(datos);
      if (!resultado.ok) setError(resultado.error);
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo guardar el cliente.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal titulo={editar ? "Editar cliente" : "Nuevo cliente"} onClose={onClose}>
      <form onSubmit={enviar} className="max-h-[75vh] space-y-4 overflow-y-auto" noValidate>
        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="cliente-nombres" label="Nombres *" value={datos.nombres} maxLength={100} onChange={(v) => cambiar("nombres", v)} />
          <Campo id="cliente-apellidos" label="Apellidos *" value={datos.apellidos} maxLength={100} onChange={(v) => cambiar("apellidos", v)} />
        </div>
        <Campo
          id="cliente-dni"
          label="DNI *"
          value={datos.dni}
          maxLength={8}
          inputMode="numeric"
          pattern="[0-9]{8}"
          onChange={(v) => cambiar("dni", v.replace(/\D/g, "").slice(0, 8))}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo id="cliente-telefono" label="Teléfono" value={datos.telefono} maxLength={20} type="tel" onChange={(v) => cambiar("telefono", v)} />
          <Campo id="cliente-correo" label="Correo" value={datos.correo} maxLength={120} type="email" onChange={(v) => cambiar("correo", v)} />
        </div>
        <div>
          <label htmlFor="cliente-direccion" className="label">Dirección</label>
          <textarea
            id="cliente-direccion"
            className="input min-h-20"
            value={datos.direccion}
            maxLength={250}
            onChange={(event) => cambiar("direccion", event.target.value)}
          />
        </div>
        <p className="text-xs text-slate-400">Nombres, apellidos y DNI son obligatorios. Los demás datos son opcionales.</p>
        <div className="flex justify-end gap-2 pt-1">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={guardando}>
            Cancelar
          </button>
          <button type="submit" className="btn-primary" disabled={guardando}>
            {guardando ? "Guardando..." : editar ? "Guardar cambios" : "Crear cliente"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

function Campo({
  id,
  label,
  value,
  onChange,
  maxLength,
  type = "text",
  inputMode,
  pattern,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  maxLength: number;
  type?: string;
  inputMode?: "numeric";
  pattern?: string;
}) {
  return (
    <div>
      <label htmlFor={id} className="label">{label}</label>
      <input
        id={id}
        className="input"
        type={type}
        value={value}
        maxLength={maxLength}
        inputMode={inputMode}
        pattern={pattern}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
