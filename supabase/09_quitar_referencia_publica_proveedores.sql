-- Elimina la columna osm_id, que ya no se utiliza en el CRUD manual.
alter table public.proveedores
  drop column if exists osm_id;
