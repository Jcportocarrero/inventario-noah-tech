import { getSession } from "@/lib/auth";
import PageHeader from "@/components/PageHeader";
import ReportesProductos, { type ProductoReporte } from "./ReportesProductos";

export const dynamic = "force-dynamic";

const TAMANO_PAGINA = 1000;

export default async function ReportesPage() {
  const { supabase } = await getSession();
  const productos: ProductoReporte[] = [];
  let errorCarga: string | null = null;
  let desde = 0;

  while (true) {
    const { data, error } = await supabase
      .from("productos")
      .select(
        "id, codigo, numero_serie, modelo, estado, fecha_ingreso, garantia_hasta, categorias(nombre), marcas(nombre), ubicaciones(nombre), proveedores(razon_social)"
      )
      .order("id")
      .range(desde, desde + TAMANO_PAGINA - 1);

    if (error) {
      errorCarga = "No se pudieron cargar los datos de productos para el reporte.";
      console.error("Error cargando reporte de productos:", error);
      break;
    }

    productos.push(...((data ?? []) as unknown as ProductoReporte[]));
    if (!data || data.length < TAMANO_PAGINA) break;
    desde += TAMANO_PAGINA;
  }

  return (
    <div>
      <PageHeader
        titulo="Reportes de productos"
        descripcion="Consulta el inventario por estado, categoría, ubicación y fecha de ingreso."
      />
      {errorCarga && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700">
          {errorCarga}
        </div>
      )}
      <ReportesProductos productos={productos} />
    </div>
  );
}
