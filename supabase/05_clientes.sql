-- ---------------------------------------------------------------------
-- 5. MODULO DE CLIENTES
-- Ejecutar despues de 04_auditoria.sql en Supabase > SQL Editor.
-- ---------------------------------------------------------------------

create table public.clientes (
  id           uuid primary key default gen_random_uuid(),
  nombres      varchar(100) not null,
  apellidos    varchar(100) not null,
  dni          varchar(8) not null unique check (dni ~ '^[0-9]{8}$'),
  telefono     varchar(20),
  correo       varchar(120),
  direccion    varchar(250),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create index idx_clientes_nombre on public.clientes (apellidos, nombres);

alter table public.clientes enable row level security;

create policy clientes_select on public.clientes
  for select to authenticated
  using (public.mi_rol() is not null);

create policy clientes_insert on public.clientes
  for insert to authenticated
  with check (public.mi_rol() in ('administrador', 'operador'));

create policy clientes_update on public.clientes
  for update to authenticated
  using (public.mi_rol() in ('administrador', 'operador'))
  with check (public.mi_rol() in ('administrador', 'operador'));

create policy clientes_delete on public.clientes
  for delete to authenticated
  using (public.mi_rol() in ('administrador', 'operador'));

grant select, insert, update, delete on public.clientes to authenticated;

create or replace function public.fn_clientes_before_update()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger trg_clientes_before_update
  before update on public.clientes
  for each row execute function public.fn_clientes_before_update();

create or replace function public.registrar_log_cliente()
returns trigger
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_usuario uuid := auth.uid();
begin
  if v_usuario is null then
    if tg_op = 'DELETE' then
      return old;
    end if;
    return new;
  end if;

  if tg_op = 'INSERT' then
    insert into public.logs_actividad (usuario_id, accion, descripcion, entidad, entidad_id)
    values (
      v_usuario,
      'cliente.creado',
      'Se registró al cliente ' || new.nombres || ' ' || new.apellidos || '.',
      'cliente',
      new.id
    );
    return new;
  elsif tg_op = 'UPDATE' then
    insert into public.logs_actividad (usuario_id, accion, descripcion, entidad, entidad_id)
    values (
      v_usuario,
      'cliente.actualizado',
      'Se actualizaron los datos del cliente ' || new.nombres || ' ' || new.apellidos || '.',
      'cliente',
      new.id
    );
    return new;
  end if;

  insert into public.logs_actividad (usuario_id, accion, descripcion, entidad, entidad_id)
  values (
    v_usuario,
    'cliente.eliminado',
    'Se eliminó al cliente ' || old.nombres || ' ' || old.apellidos || '.',
    'cliente',
    old.id
  );
  return old;
end;
$$;

create trigger trg_clientes_auditoria
  after insert or update or delete on public.clientes
  for each row execute function public.registrar_log_cliente();

revoke all on function public.registrar_log_cliente() from public, anon;
grant execute on function public.registrar_log_cliente() to authenticated;
