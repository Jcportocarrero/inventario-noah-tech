-- ---------------------------------------------------------------------
-- 08. MODULO CRUD MANUAL DE PROVEEDORES
-- Ejecutar despues de 01_schema_inventario.sql y 04_auditoria.sql.
-- ---------------------------------------------------------------------

alter table public.proveedores
  add column direccion varchar(250),
  add column sitio_web varchar(255);

create index idx_proveedores_activos_nombre
  on public.proveedores (activo, razon_social);

create or replace function public.registrar_log_proveedor()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_usuario uuid := auth.uid();
begin
  if v_usuario is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    insert into public.logs_actividad (usuario_id, accion, descripcion, entidad, entidad_id)
    values (
      v_usuario,
      'proveedor.creado',
      'Se registró el proveedor ' || new.razon_social || '.',
      'proveedor',
      new.id
    );
  elsif row(new.razon_social, new.ruc, new.contacto, new.direccion, new.sitio_web, new.activo)
        is distinct from
        row(old.razon_social, old.ruc, old.contacto, old.direccion, old.sitio_web, old.activo) then
    insert into public.logs_actividad (usuario_id, accion, descripcion, entidad, entidad_id)
    values (
      v_usuario,
      'proveedor.actualizado',
      'Se actualizaron los datos del proveedor ' || new.razon_social || '.',
      'proveedor',
      new.id
    );
  end if;

  return new;
end;
$$;

create trigger trg_proveedores_auditoria
  after insert or update on public.proveedores
  for each row execute function public.registrar_log_proveedor();

revoke all on function public.registrar_log_proveedor() from public, anon;
grant execute on function public.registrar_log_proveedor() to authenticated;
