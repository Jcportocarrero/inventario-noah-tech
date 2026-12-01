-- ---------------------------------------------------------------------
-- 4. AUDITORIA DE ACTIVIDAD DE USUARIOS
-- Ejecutar una vez en Supabase > SQL Editor.
-- ---------------------------------------------------------------------

create table public.logs_actividad (
  id           uuid primary key default gen_random_uuid(),
  usuario_id   uuid not null references public.perfiles (id),
  accion       varchar(60) not null,
  descripcion  text not null,
  entidad      varchar(40),
  entidad_id   uuid,
  created_at   timestamptz not null default now()
);

create index idx_logs_actividad_fecha on public.logs_actividad (created_at desc);
create index idx_logs_actividad_usuario_fecha
  on public.logs_actividad (usuario_id, created_at desc);

alter table public.logs_actividad enable row level security;

create policy logs_actividad_select_admin on public.logs_actividad
  for select to authenticated
  using (public.mi_rol() = 'administrador');

create policy logs_actividad_insert_propio on public.logs_actividad
  for insert to authenticated
  with check (
    usuario_id = auth.uid()
    and accion in (
      'sesion.iniciada',
      'sesion.cerrada',
      'pagina.visitada',
      'productos.busqueda',
      'cuenta.clave_cambiada',
      'usuario.clave_restablecida'
    )
    and exists (
      select 1 from public.perfiles
      where id = auth.uid() and activo
    )
  );

grant select, insert on public.logs_actividad to authenticated;

create or replace function public.registrar_log_producto()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    insert into public.logs_actividad (usuario_id, accion, descripcion, entidad, entidad_id)
    values (auth.uid(), 'producto.creado', 'Se registró el producto ' || new.codigo || '.', 'producto', new.id);
  elsif row(
    new.codigo, new.numero_serie, new.categoria_id, new.marca_id, new.proveedor_id,
    new.modelo, new.ubicacion_id, new.estado, new.garantia_hasta, new.fecha_ingreso,
    new.motivo_baja, new.fecha_baja
  ) is distinct from row(
    old.codigo, old.numero_serie, old.categoria_id, old.marca_id, old.proveedor_id,
    old.modelo, old.ubicacion_id, old.estado, old.garantia_hasta, old.fecha_ingreso,
    old.motivo_baja, old.fecha_baja
  ) then
    insert into public.logs_actividad (usuario_id, accion, descripcion, entidad, entidad_id)
    values (auth.uid(), 'producto.actualizado', 'Se actualizó el producto ' || new.codigo || '.', 'producto', new.id);
  end if;

  return new;
end;
$$;

create trigger trg_logs_actividad_producto
  after insert or update on public.productos
  for each row execute function public.registrar_log_producto();

revoke all on function public.registrar_log_producto() from public, anon;
grant execute on function public.registrar_log_producto() to authenticated;

create or replace function public.registrar_log_perfil()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if tg_op = 'INSERT' then
    insert into public.logs_actividad (usuario_id, accion, descripcion, entidad, entidad_id)
    values (
      auth.uid(),
      'usuario.creado',
      'Se creó el usuario ' || new.nombre_completo || ' (' || new.correo || ').',
      'usuario',
      new.id
    );
  elsif row(new.nombre_completo, new.rol, new.activo) is distinct from
        row(old.nombre_completo, old.rol, old.activo) then
    insert into public.logs_actividad (usuario_id, accion, descripcion, entidad, entidad_id)
    values (
      auth.uid(),
      'usuario.actualizado',
      'Se actualizó el perfil de ' || new.nombre_completo || ' (' || new.correo || ').',
      'usuario',
      new.id
    );
  end if;

  return new;
end;
$$;

create trigger trg_logs_actividad_perfil
  after insert or update on public.perfiles
  for each row execute function public.registrar_log_perfil();

revoke all on function public.registrar_log_perfil() from public, anon;
grant execute on function public.registrar_log_perfil() to authenticated;
