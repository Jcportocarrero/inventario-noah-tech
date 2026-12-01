"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import { formatDate, hoyLima } from "@/lib/format";
import {
  ETAPAS_SEGUIMIENTO,
  type ClienteSeguimiento,
  type EtapaSeguimiento,
} from "@/lib/clientes-tipos";
import { actualizarEtapaCliente } from "../clientes/actions";

const ETAPAS: Record<EtapaSeguimiento, { titulo: string; color: string }> = {
  nuevo: { titulo: "Nuevo", color: "border-t-sky-500" },
  contactado: { titulo: "Contactado", color: "border-t-violet-500" },
  en_seguimiento: { titulo: "En seguimiento", color: "border-t-amber-500" },
  ganado: { titulo: "Ganado", color: "border-t-emerald-500" },
  no_interesado: { titulo: "No interesado", color: "border-t-slate-400" },
};

export default function ClientesKanban({
  clientes,
  puedeEditar,
  onEditar,
}: {
  clientes: ClienteSeguimiento[];
  puedeEditar: boolean;
  onEditar: (cliente: ClienteSeguimiento) => void;
}) {
  const router = useRouter();
  const [etapasLocales, setEtapasLocales] = useState<Record<string, EtapaSeguimiento>>({});
  const [arrastrando, setArrastrando] = useState<string | null>(null);
  const [guardando, setGuardando] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setEtapasLocales({});
  }, [clientes]);

  async function mover(cliente: ClienteSeguimiento, etapa: EtapaSeguimiento) {
    const etapaActual = etapasLocales[cliente.id] ?? cliente.etapa_seguimiento;
    if (etapaActual === etapa || guardando) return;

    setError(null);
    setGuardando(cliente.id);
    setEtapasLocales((actuales) => ({ ...actuales, [cliente.id]: etapa }));
    try {
      const resultado = await actualizarEtapaCliente(cliente.id, etapa);
      if (!resultado.ok) {
        setEtapasLocales((actuales) => {
          const siguientes = { ...actuales };
          if (etapaActual === cliente.etapa_seguimiento) delete siguientes[cliente.id];
          else siguientes[cliente.id] = etapaActual;
          return siguientes;
        });
        setError(resultado.error);
        return;
      }
      router.refresh();
    } catch (error) {
      setEtapasLocales((actuales) => {
        const siguientes = { ...actuales };
        if (etapaActual === cliente.etapa_seguimiento) delete siguientes[cliente.id];
        else siguientes[cliente.id] = etapaActual;
        return siguientes;
      });
      setError(error instanceof Error ? error.message : "No se pudo actualizar la etapa.");
    } finally {
      setGuardando(null);
    }
  }

  return (
    <div>
      {error && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}
      <div className="grid gap-4 overflow-x-auto pb-2 md:grid-cols-2 xl:grid-cols-5">
        {ETAPAS_SEGUIMIENTO.map((etapa) => {
          const filas = clientes.filter(
            (cliente) => (etapasLocales[cliente.id] ?? cliente.etapa_seguimiento) === etapa
          );
          return (
            <section
              key={etapa}
              aria-label={`${ETAPAS[etapa].titulo}: ${filas.length} clientes`}
              onDragOver={(event) => {
                if (puedeEditar) event.preventDefault();
              }}
              onDrop={(event) => {
                event.preventDefault();
                const id = event.dataTransfer.getData("text/plain");
                const cliente = clientes.find((fila) => fila.id === id);
                if (cliente) void mover(cliente, etapa);
                setArrastrando(null);
              }}
              className={`min-h-64 min-w-64 rounded-xl border border-slate-200 border-t-4 bg-slate-50 p-3 ${ETAPAS[etapa].color}`}
            >
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-slate-800">{ETAPAS[etapa].titulo}</h2>
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-medium text-slate-500">
                  {filas.length}
                </span>
              </div>
              <div className="space-y-3">
                {filas.map((cliente) => {
                  const vencido = cliente.proximo_contacto
                    ? cliente.proximo_contacto < hoyLima()
                    : false;
                  return (
                    <article
                      key={cliente.id}
                      draggable={puedeEditar && guardando !== cliente.id}
                      onDragStart={(event) => {
                        event.dataTransfer.setData("text/plain", cliente.id);
                        event.dataTransfer.effectAllowed = "move";
                        setArrastrando(cliente.id);
                      }}
                      onDragEnd={() => setArrastrando(null)}
                      className={`rounded-lg border border-slate-200 bg-white p-3 shadow-sm ${
                        puedeEditar ? "cursor-grab active:cursor-grabbing" : ""
                      } ${arrastrando === cliente.id ? "opacity-50" : ""}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <h3 className="break-words text-sm font-semibold text-slate-800">
                            {cliente.nombres} {cliente.apellidos}
                          </h3>
                          <p className="mt-0.5 text-xs text-slate-500">DNI {cliente.dni}</p>
                        </div>
                        {puedeEditar && (
                          <button
                            type="button"
                            className="shrink-0 rounded-md p-1.5 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                            aria-label={`Editar seguimiento de ${cliente.nombres} ${cliente.apellidos}`}
                            onClick={() => onEditar(cliente)}
                          >
                            <Pencil className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                      {cliente.telefono && (
                        <a className="mt-2 block text-xs text-brand-700 hover:underline" href={`tel:${cliente.telefono}`}>
                          {cliente.telefono}
                        </a>
                      )}
                      {cliente.correo && (
                        <a
                          className="mt-1 block break-all text-xs text-brand-700 hover:underline"
                          href={`mailto:${cliente.correo}`}
                        >
                          {cliente.correo}
                        </a>
                      )}
                      {cliente.proximo_contacto && (
                        <p className={`mt-3 text-xs font-medium ${vencido ? "text-red-700" : "text-slate-500"}`}>
                          {vencido ? "Contacto vencido: " : "Próximo contacto: "}
                          {formatDate(cliente.proximo_contacto)}
                        </p>
                      )}
                      {cliente.nota_seguimiento && (
                        <p className="mt-2 whitespace-pre-wrap break-words text-xs text-slate-500">
                          {cliente.nota_seguimiento}
                        </p>
                      )}
                      {puedeEditar && (
                        <label className="mt-3 block">
                          <span className="sr-only">Mover a otra etapa</span>
                          <select
                            className="input py-1.5 text-xs"
                            value={etapasLocales[cliente.id] ?? cliente.etapa_seguimiento}
                            disabled={guardando === cliente.id}
                            onChange={(event) => void mover(cliente, event.target.value as EtapaSeguimiento)}
                            aria-label={`Etapa de ${cliente.nombres} ${cliente.apellidos}`}
                          >
                            {ETAPAS_SEGUIMIENTO.map((opcion) => (
                              <option key={opcion} value={opcion}>{ETAPAS[opcion].titulo}</option>
                            ))}
                          </select>
                        </label>
                      )}
                    </article>
                  );
                })}
                {filas.length === 0 && (
                  <p className="rounded-lg border border-dashed border-slate-300 px-3 py-6 text-center text-xs text-slate-400">
                    {puedeEditar ? "Suelta aquí un cliente" : "No hay clientes en esta etapa."}
                  </p>
                )}
              </div>
            </section>
          );
        })}
      </div>
      {!puedeEditar && (
        <p className="mt-2 text-xs text-slate-500">
          Tienes acceso de solo lectura al tablero.
        </p>
      )}
    </div>
  );
}
