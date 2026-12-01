"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import Modal from "@/components/Modal";
import type {
  ClienteSeguimiento,
  DatosSeguimiento,
} from "@/lib/clientes-tipos";
import ClientesKanban from "./ClientesKanban";
import { actualizarSeguimientoCliente } from "../clientes/actions";

const ETAPA_INICIAL = "nuevo" as const;

export default function KanbanTablero({
  clientes,
  puedeEditar,
}: {
  clientes: ClienteSeguimiento[];
  puedeEditar: boolean;
}) {
  const router = useRouter();
  const [busqueda, setBusqueda] = useState("");
  const [clienteEditando, setClienteEditando] = useState<ClienteSeguimiento | null>(null);
  const [error, setError] = useState<string | null>(null);
  const filtrados = useMemo(() => {
    const texto = busqueda.trim().toLocaleLowerCase("es");
    if (!texto) return clientes;
    return clientes.filter((cliente) =>
      [
        cliente.nombres,
        cliente.apellidos,
        cliente.dni,
        cliente.telefono ?? "",
        cliente.correo ?? "",
      ].some((campo) => campo.toLocaleLowerCase("es").includes(texto))
    );
  }, [busqueda, clientes]);

  return (
    <div>
      <div className="card mb-4 flex flex-wrap items-center gap-3 p-4">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
          <input
            className="input pl-9"
            placeholder="Buscar por nombre, DNI, teléfono o correo"
            value={busqueda}
            onChange={(event) => setBusqueda(event.target.value)}
            aria-label="Buscar clientes en Kanban"
          />
        </div>
        <p className="text-sm text-slate-500">
          {filtrados.length} de {clientes.length} clientes
        </p>
      </div>
      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <ClientesKanban
        clientes={filtrados}
        puedeEditar={puedeEditar}
        onEditar={(cliente) => {
          setError(null);
          setClienteEditando(cliente);
        }}
      />
      {clienteEditando && (
        <SeguimientoModal
          cliente={clienteEditando}
          onClose={() => setClienteEditando(null)}
          onGuardar={async (datos) => {
            const resultado = await actualizarSeguimientoCliente(clienteEditando.id, datos);
            if (resultado.ok) {
              setClienteEditando(null);
              router.refresh();
            } else {
              setError(resultado.error);
            }
            return resultado;
          }}
        />
      )}
    </div>
  );
}

function SeguimientoModal({
  cliente,
  onClose,
  onGuardar,
}: {
  cliente: ClienteSeguimiento;
  onClose: () => void;
  onGuardar: (datos: DatosSeguimiento) => Promise<{ ok: true } | { ok: false; error: string }>;
}) {
  const [datos, setDatos] = useState<DatosSeguimiento>({
    etapa_seguimiento: cliente.etapa_seguimiento || ETAPA_INICIAL,
    proximo_contacto: cliente.proximo_contacto ?? "",
    nota_seguimiento: cliente.nota_seguimiento ?? "",
  });
  const [error, setError] = useState<string | null>(null);
  const [guardando, setGuardando] = useState(false);

  async function enviar(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setGuardando(true);
    try {
      const resultado = await onGuardar(datos);
      if (!resultado.ok) setError(resultado.error);
    } catch (error) {
      setError(error instanceof Error ? error.message : "No se pudo guardar el seguimiento.");
    } finally {
      setGuardando(false);
    }
  }

  return (
    <Modal titulo={`Seguimiento: ${cliente.nombres} ${cliente.apellidos}`} onClose={onClose}>
      <form onSubmit={enviar} className="space-y-4">
        {error && (
          <div role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
            {error}
          </div>
        )}
        <div>
          <label htmlFor="kanban-etapa" className="label">Etapa</label>
          <select
            id="kanban-etapa"
            className="input"
            value={datos.etapa_seguimiento}
            onChange={(event) =>
              setDatos((actual) => ({
                ...actual,
                etapa_seguimiento: event.target.value as DatosSeguimiento["etapa_seguimiento"],
              }))
            }
          >
            <option value="nuevo">Nuevo</option>
            <option value="contactado">Contactado</option>
            <option value="en_seguimiento">En seguimiento</option>
            <option value="ganado">Ganado</option>
            <option value="no_interesado">No interesado</option>
          </select>
        </div>
        <div>
          <label htmlFor="kanban-proximo-contacto" className="label">Próximo contacto</label>
          <input
            id="kanban-proximo-contacto"
            className="input"
            type="date"
            value={datos.proximo_contacto}
            onChange={(event) =>
              setDatos((actual) => ({ ...actual, proximo_contacto: event.target.value }))
            }
          />
        </div>
        <div>
          <label htmlFor="kanban-nota" className="label">Nota de seguimiento</label>
          <textarea
            id="kanban-nota"
            className="input min-h-28"
            value={datos.nota_seguimiento}
            maxLength={1000}
            onChange={(event) =>
              setDatos((actual) => ({ ...actual, nota_seguimiento: event.target.value }))
            }
          />
          <p className="mt-1 text-xs text-slate-400">Máximo 1000 caracteres.</p>
        </div>
        <div className="flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={guardando}>
            Cancelar
          </button>
          <button type="submit" className="btn-primary" disabled={guardando}>
            {guardando ? "Guardando..." : "Guardar seguimiento"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
