-- ---------------------------------------------------------------------
-- 07. GENERAR 100 PRODUCTOS DE PRUEBA
-- Requiere ejecutar 01_schema_inventario.sql y contar con categorias,
-- marcas, ubicaciones y al menos un perfil activo de administrador u operador.
-- Cada ejecucion crea 100 productos nuevos con codigo y serie unicos.
-- ---------------------------------------------------------------------

begin;

do $$
declare
  v_categorias uuid[];
  v_marcas uuid[];
  v_ubicaciones uuid[];
  v_proveedores uuid[];
  v_usuario uuid;
  v_modelos text[] := array[
    'ThinkPad T14 Gen 4',
    'Latitude 5440',
    'ProBook 450 G10',
    'Aspire 5 A515',
    'MacBook Air 13',
    'Galaxy Tab S9',
    'ThinkCentre M80s',
    'ProDesk 600 G6',
    'UltraSharp U2422H',
    'EcoTank L3250',
    'Archer AX55',
    'PowerEdge T150',
    'MX Master 3S',
    'Kingston NV2 1TB'
  ];
  v_estados text[] := array['disponible', 'disponible', 'disponible', 'asignado', 'en_reparacion'];
  v_insertados integer;
begin
  select array_agg(id order by id)
    into v_categorias
    from public.categorias
    where activo;

  select array_agg(id order by id)
    into v_marcas
    from public.marcas
    where activo;

  select array_agg(id order by id)
    into v_ubicaciones
    from public.ubicaciones
    where activo;

  select array_agg(id order by id)
    into v_proveedores
    from public.proveedores
    where activo;

  select id
    into v_usuario
    from public.perfiles
    where activo and rol in ('administrador', 'operador')
    order by case rol when 'administrador' then 0 else 1 end, created_at
    limit 1;

  if coalesce(cardinality(v_categorias), 0) = 0 then
    raise exception 'No hay categorias activas. Ejecuta primero 03_seed_catalogos_ejemplo.sql o crea categorias.';
  end if;
  if coalesce(cardinality(v_marcas), 0) = 0 then
    raise exception 'No hay marcas activas. Ejecuta primero 03_seed_catalogos_ejemplo.sql o crea marcas.';
  end if;
  if coalesce(cardinality(v_ubicaciones), 0) = 0 then
    raise exception 'No hay ubicaciones activas. Ejecuta primero 03_seed_catalogos_ejemplo.sql o crea ubicaciones.';
  end if;
  if v_usuario is null then
    raise exception 'No existe un perfil activo de administrador u operador para registrar los productos.';
  end if;

  with muestras as materialized (
    select
      n,
      current_date - floor(random() * 731)::integer as fecha_ingreso
    from generate_series(1, 100) as serie(n)
  )
  insert into public.productos (
    codigo,
    numero_serie,
    categoria_id,
    marca_id,
    proveedor_id,
    modelo,
    ubicacion_id,
    estado,
    fecha_ingreso,
    garantia_hasta,
    registrado_por
  )
  select
    'SIM-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 20)),
    'SN-' || upper(replace(gen_random_uuid()::text, '-', '')),
    v_categorias[1 + floor(random() * cardinality(v_categorias))::integer],
    v_marcas[1 + floor(random() * cardinality(v_marcas))::integer],
    case
      when coalesce(cardinality(v_proveedores), 0) = 0 or random() < 0.25 then null
      else v_proveedores[1 + floor(random() * cardinality(v_proveedores))::integer]
    end,
    v_modelos[1 + floor(random() * cardinality(v_modelos))::integer],
    v_ubicaciones[1 + floor(random() * cardinality(v_ubicaciones))::integer],
    v_estados[1 + floor(random() * cardinality(v_estados))::integer],
    fecha_ingreso,
    fecha_ingreso + (365 + floor(random() * 731)::integer),
    v_usuario
  from muestras;

  get diagnostics v_insertados = row_count;
  raise notice 'Se insertaron % productos aleatorios.', v_insertados;
end;
$$;

commit;
