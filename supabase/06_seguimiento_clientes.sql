-- ---------------------------------------------------------------------
-- 6. TABLERO KANBAN PARA EL SEGUIMIENTO DE CLIENTES
-- Ejecutar despues de 05_clientes.sql en Supabase > SQL Editor.
-- ---------------------------------------------------------------------

alter table public.clientes
  add column etapa_seguimiento varchar(20) not null default 'nuevo'
    check (etapa_seguimiento in ('nuevo', 'contactado', 'en_seguimiento', 'ganado', 'no_interesado')),
  add column proximo_contacto date,
  add column nota_seguimiento varchar(1000);

create index idx_clientes_etapa_contacto
  on public.clientes (etapa_seguimiento, proximo_contacto);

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
    if old.etapa_seguimiento is distinct from new.etapa_seguimiento then
      insert into public.logs_actividad (usuario_id, accion, descripcion, entidad, entidad_id)
      values (
        v_usuario,
        'cliente.seguimiento_actualizado',
        'Se movió a ' || new.nombres || ' ' || new.apellidos ||
          ' de ' ||
          case old.etapa_seguimiento
            when 'nuevo' then 'Nuevo'
            when 'contactado' then 'Contactado'
            when 'en_seguimiento' then 'En seguimiento'
            when 'ganado' then 'Ganado'
            when 'no_interesado' then 'No interesado'
          end ||
          ' a ' ||
          case new.etapa_seguimiento
            when 'nuevo' then 'Nuevo'
            when 'contactado' then 'Contactado'
            when 'en_seguimiento' then 'En seguimiento'
            when 'ganado' then 'Ganado'
            when 'no_interesado' then 'No interesado'
          end || '.',
        'cliente',
        new.id
      );
    else
      insert into public.logs_actividad (usuario_id, accion, descripcion, entidad, entidad_id)
      values (
        v_usuario,
        'cliente.actualizado',
        'Se actualizaron los datos del cliente ' || new.nombres || ' ' || new.apellidos || '.',
        'cliente',
        new.id
      );
    end if;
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

revoke all on function public.registrar_log_cliente() from public, anon;
grant execute on function public.registrar_log_cliente() to authenticated;
