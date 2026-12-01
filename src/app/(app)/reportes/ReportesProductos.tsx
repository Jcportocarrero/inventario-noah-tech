"use client";

import { useMemo, useState } from "react";
import { Download, FileSpreadsheet, Search } from "lucide-react";
import { strToU8, zipSync } from "fflate";
import { ESTADO_LABEL, type Estado } from "@/lib/constants";
import { formatDate } from "@/lib/format";

type NombreRelacionado = { nombre: string } | { razon_social: string } | null;

export interface ProductoReporte {
  id: string;
  codigo: string;
  numero_serie: string;
  modelo: string;
  estado: Estado;
  fecha_ingreso: string;
  garantia_hasta: string | null;
  categorias: NombreRelacionado;
  marcas: NombreRelacionado;
  ubicaciones: NombreRelacionado;
  proveedores: NombreRelacionado;
}

function nombreRelacion(relacion: NombreRelacionado): string {
  if (!relacion) return "Sin asignar";
  return "nombre" in relacion ? relacion.nombre : relacion.razon_social;
}

function protegerCsv(valor: string): string {
  const seguro = /^[\s]*[=+\-@]/.test(valor) ? `'${valor}` : valor;
  return `"${seguro.replace(/"/g, '""')}"`;
}

function escaparXml(valor: string): string {
  return valor
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function columnaExcel(indice: number): string {
  let columna = "";
  let numero = indice + 1;
  while (numero > 0) {
    const resto = (numero - 1) % 26;
    columna = String.fromCharCode(65 + resto) + columna;
    numero = Math.floor((numero - 1) / 26);
  }
  return columna;
}

function crearExcel(filas: string[][]): Uint8Array {
  const filasXml = filas.map((fila, indiceFila) => {
    const celdas = fila.map((valor, indiceColumna) => {
      const referencia = `${columnaExcel(indiceColumna)}${indiceFila + 1}`;
      return `<c r="${referencia}" t="inlineStr"><is><t xml:space="preserve">${escaparXml(valor)}</t></is></c>`;
    }).join("");
    return `<row r="${indiceFila + 1}">${celdas}</row>`;
  }).join("");
  const ultimaColumna = columnaExcel(Math.max(0, (filas[0]?.length ?? 1) - 1));
  const ultimaFila = Math.max(1, filas.length);
  const anchoColumnas = [18, 22, 24, 22, 22, 30, 22, 18, 18, 18]
    .map((ancho, indice) => `<col min="${indice + 1}" max="${indice + 1}" width="${ancho}" customWidth="1"/>`)
    .join("");
  const archivos = {
    "[Content_Types].xml": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' +
      '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>' +
      '<Default Extension="xml" ContentType="application/xml"/>' +
      '<Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>' +
      '<Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>' +
      '</Types>'
    ),
    "_rels/.rels": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>' +
      '</Relationships>'
    ),
    "xl/workbook.xml": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">' +
      '<sheets><sheet name="Productos" sheetId="1" r:id="rId1"/></sheets></workbook>'
    ),
    "xl/_rels/workbook.xml.rels": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
      '<Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>' +
      '</Relationships>'
    ),
    "xl/worksheets/sheet1.xml": strToU8(
      '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>' +
      '<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">' +
      `<cols>${anchoColumnas}</cols><sheetData>${filasXml}</sheetData>` +
      `<autoFilter ref="A1:${ultimaColumna}${ultimaFila}"/>` +
      '</worksheet>'
    ),
  };
  return zipSync(archivos);
}

export default function ReportesProductos({ productos }: { productos: ProductoReporte[] }) {
  const [busqueda, setBusqueda] = useState("");
  const [estado, setEstado] = useState("");
  const [categoria, setCategoria] = useState("");
  const [ubicacion, setUbicacion] = useState("");
  const [desde, setDesde] = useState("");
  const [hasta, setHasta] = useState("");

  const categorias = useMemo(
    () => [...new Set(productos.map((producto) => nombreRelacion(producto.categorias)))].sort(),
    [productos]
  );
  const ubicaciones = useMemo(
    () => [...new Set(productos.map((producto) => nombreRelacion(producto.ubicaciones)))].sort(),
    [productos]
  );

  const filtrados = useMemo(() => {
    const q = busqueda.trim().toLocaleLowerCase("es");
    return productos.filter((producto) => {
      const coincideTexto = !q || [
        producto.codigo,
        producto.numero_serie,
        producto.modelo,
        nombreRelacion(producto.marcas),
        nombreRelacion(producto.proveedores),
      ].some((valor) => valor.toLocaleLowerCase("es").includes(q));
      const coincideFecha = (!desde || producto.fecha_ingreso >= desde) &&
        (!hasta || producto.fecha_ingreso <= hasta);
      return coincideTexto &&
        (!estado || producto.estado === estado) &&
        (!categoria || nombreRelacion(producto.categorias) === categoria) &&
        (!ubicacion || nombreRelacion(producto.ubicaciones) === ubicacion) &&
        coincideFecha;
    });
  }, [productos, busqueda, estado, categoria, ubicacion, desde, hasta]);

  const resumen = useMemo(() => ({
    disponibles: filtrados.filter((producto) => producto.estado === "disponible").length,
    reparacion: filtrados.filter((producto) => producto.estado === "en_reparacion").length,
    baja: filtrados.filter((producto) => producto.estado === "de_baja").length,
  }), [filtrados]);

  function descargarCsv() {
    const encabezados = [
      "Código", "Número de serie", "Modelo", "Categoría", "Marca", "Proveedor",
      "Ubicación", "Estado", "Fecha de ingreso", "Garantía hasta",
    ];
    const filas = filtrados.map((producto) => [
      producto.codigo,
      producto.numero_serie,
      producto.modelo,
      nombreRelacion(producto.categorias),
      nombreRelacion(producto.marcas),
      nombreRelacion(producto.proveedores),
      nombreRelacion(producto.ubicaciones),
      ESTADO_LABEL[producto.estado],
      producto.fecha_ingreso,
      producto.garantia_hasta ?? "",
    ]);
    const contenido = [encabezados, ...filas]
      .map((fila) => fila.map(protegerCsv).join(","))
      .join("\r\n");
    const archivo = new Blob(["\uFEFF", contenido], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "reporte-productos.csv";
    enlace.click();
    URL.revokeObjectURL(url);
  }

  function descargarExcel() {
    const filas = [
      ["Código", "Número de serie", "Modelo", "Categoría", "Marca", "Proveedor", "Ubicación", "Estado", "Fecha de ingreso", "Garantía hasta"],
      ...filtrados.map((producto) => [
        producto.codigo,
        producto.numero_serie,
        producto.modelo,
        nombreRelacion(producto.categorias),
        nombreRelacion(producto.marcas),
        nombreRelacion(producto.proveedores),
        nombreRelacion(producto.ubicaciones),
        ESTADO_LABEL[producto.estado],
        producto.fecha_ingreso,
        producto.garantia_hasta ?? "",
      ]),
    ];
    const contenido = crearExcel(filas);
    const bytes = new ArrayBuffer(contenido.byteLength);
    new Uint8Array(bytes).set(contenido);
    const archivo = new Blob([bytes], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(archivo);
    const enlace = document.createElement("a");
    enlace.href = url;
    enlace.download = "reporte-productos.xlsx";
    enlace.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-5">
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <ResumenCard titulo="Productos filtrados" valor={filtrados.length} />
        <ResumenCard titulo="Disponibles" valor={resumen.disponibles} />
        <ResumenCard titulo="En reparación" valor={resumen.reparacion} />
        <ResumenCard titulo="De baja" valor={resumen.baja} />
      </section>

      <section className="card p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          <div className="relative sm:col-span-2 lg:col-span-3">
            <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              className="input pl-9"
              placeholder="Buscar por código, serie, modelo, marca o proveedor"
              value={busqueda}
              onChange={(event) => setBusqueda(event.target.value)}
              aria-label="Buscar en el reporte"
            />
          </div>
          <select className="input" value={estado} onChange={(event) => setEstado(event.target.value)} aria-label="Filtrar por estado">
            <option value="">Todos los estados</option>
            {(Object.keys(ESTADO_LABEL) as Estado[]).map((valor) => (
              <option key={valor} value={valor}>{ESTADO_LABEL[valor]}</option>
            ))}
          </select>
          <select className="input" value={categoria} onChange={(event) => setCategoria(event.target.value)} aria-label="Filtrar por categoría">
            <option value="">Todas las categorías</option>
            {categorias.map((valor) => <option key={valor} value={valor}>{valor}</option>)}
          </select>
          <select className="input" value={ubicacion} onChange={(event) => setUbicacion(event.target.value)} aria-label="Filtrar por ubicación">
            <option value="">Todas las ubicaciones</option>
            {ubicaciones.map((valor) => <option key={valor} value={valor}>{valor}</option>)}
          </select>
          <label className="text-xs text-slate-500">
            Ingresado desde
            <input className="input mt-1" type="date" value={desde} onChange={(event) => setDesde(event.target.value)} />
          </label>
          <label className="text-xs text-slate-500">
            Ingresado hasta
            <input className="input mt-1" type="date" value={hasta} onChange={(event) => setHasta(event.target.value)} />
          </label>
          <div className="flex flex-wrap items-end gap-2 sm:col-span-2 lg:col-span-3">
            <button type="button" className="btn-secondary justify-center" onClick={descargarCsv} disabled={filtrados.length === 0}>
              <Download className="h-4 w-4" /> Exportar CSV
            </button>
            <button type="button" className="btn-primary justify-center" onClick={descargarExcel} disabled={filtrados.length === 0}>
              <FileSpreadsheet className="h-4 w-4" /> Exportar Excel
            </button>
          </div>
        </div>
      </section>

      <section className="card overflow-x-auto">
        <table className="min-w-full text-left text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
            <tr>
              {["Código", "Producto", "Categoría", "Marca", "Proveedor", "Ubicación", "Estado", "Ingreso"].map((titulo) => (
                <th key={titulo} className="whitespace-nowrap px-4 py-3 font-semibold">{titulo}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtrados.map((producto) => (
              <tr key={producto.id} className="hover:bg-slate-50">
                <td className="whitespace-nowrap px-4 py-3 font-mono text-slate-600">{producto.codigo}</td>
                <td className="min-w-52 px-4 py-3">
                  <p className="font-medium text-slate-800">{producto.modelo}</p>
                  <p className="mt-1 text-xs text-slate-500">Serie: {producto.numero_serie}</p>
                </td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{nombreRelacion(producto.categorias)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{nombreRelacion(producto.marcas)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{nombreRelacion(producto.proveedores)}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{nombreRelacion(producto.ubicaciones)}</td>
                <td className="whitespace-nowrap px-4 py-3">{ESTADO_LABEL[producto.estado]}</td>
                <td className="whitespace-nowrap px-4 py-3 text-slate-600">{formatDate(producto.fecha_ingreso)}</td>
              </tr>
            ))}
            {filtrados.length === 0 && (
              <tr>
                <td colSpan={8} className="px-4 py-10 text-center text-slate-500">
                  {productos.length === 0 ? "No hay productos registrados." : "No se encontraron productos con esos filtros."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </section>
      <p className="text-xs text-slate-500">Mostrando {filtrados.length} de {productos.length} productos.</p>
    </div>
  );
}

function ResumenCard({ titulo, valor }: { titulo: string; valor: number }) {
  return (
    <div className="card p-4">
      <p className="text-xs font-medium text-slate-500">{titulo}</p>
      <p className="mt-1 text-2xl font-bold text-slate-900">{valor}</p>
    </div>
  );
}
