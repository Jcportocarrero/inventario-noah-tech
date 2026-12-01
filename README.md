# Inventario · NOAH TECH SOLUTIONS

Sistema web de registro de inventario de productos tecnológicos.
Next.js 14 (App Router) + TypeScript + Tailwind + Supabase (Auth + PostgreSQL con RLS).

## 1. Base de datos (Supabase > SQL Editor)

Ejecuta en este orden, cada script completo:

1. `supabase/01_schema_inventario.sql`  → tablas, RLS, triggers, vistas de KPIs
2. `supabase/02_funciones_consulta.sql` → historial y últimos movimientos
3. `supabase/03_seed_catalogos_ejemplo.sql` → (opcional) categorías, marcas y ubicaciones de ejemplo
4. `supabase/04_auditoria.sql` → registro protegido de actividad de usuarios
5. `supabase/05_clientes.sql` → clientes y permisos de acceso por rol
6. `supabase/06_seguimiento_clientes.sql` → etapas y próximo contacto del tablero Kanban
7. `supabase/07_productos_aleatorios.sql` → (opcional) insertar 100 productos de prueba
8. `supabase/08_modulo_proveedores.sql` → campos adicionales y auditoría de proveedores
9. `supabase/09_quitar_referencia_publica_proveedores.sql` → (opcional) elimina la columna antigua `osm_id`
10. `supabase/10_proveedores_ejemplo.sql` → (opcional) inserta 30 proveedores ficticios

## 2. Autenticación (Supabase > Authentication)

- **Providers > Email**: desactiva *Allow new users to sign up* (los usuarios los crea el administrador).
- Desactiva *Confirm email* o crea los usuarios con *Auto Confirm User*.

## 3. Primer administrador

1. Authentication > Users > **Add user** (correo + contraseña, *Auto Confirm User* activado).
2. En el SQL Editor:

```sql
insert into public.perfiles (id, nombre_completo, correo, rol)
select id, 'NOMBRE COMPLETO', email, 'administrador'
from auth.users where email = 'CORREO_DEL_ADMIN';
```

Para operadores y consultores, repite con `rol = 'operador'` o `'consultor'`
(hasta que exista la pantalla de gestión de usuarios).

## 4. Ejecutar el proyecto

```bash
npm install
cp .env.local.example .env.local   # completa URL y anon key de Supabase
npm run dev                         # http://localhost:3000
```

## Variables de entorno en Vercel

Importa `vercel.env.example` desde Vercel > Settings > Environment Variables
solo después de reemplazar los valores de ejemplo por los de tu proyecto Supabase.
También puedes añadirlas directamente en Vercel:

- `NEXT_PUBLIC_SUPABASE_URL`: URL del proyecto Supabase.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`: clave pública/anon del proyecto.
- `SUPABASE_SERVICE_ROLE_KEY`: clave secreta `service_role` del proyecto. No lleva
  el prefijo `NEXT_PUBLIC_`; no la publiques ni la subas a Git.

Activa las variables para Production (y Preview/Development si corresponde) y
vuelve a desplegar la aplicación. La clave `service_role` se obtiene en Supabase
> Project Settings > API Keys; otorga acceso privilegiado.

## Estructura

- `src/middleware.ts` → sesión + redirección y bloqueo de rutas por rol
- `src/app/login` → inicio de sesión
- `src/app/(app)/admin | operador | consultor` → pantalla principal de cada actor
- `src/app/(app)/productos` → listado con búsqueda, ficha con historial y `nuevo` (registro)
- `src/app/(app)/reportes` → reportes de productos con filtros y exportación CSV/Excel
- `src/app/(app)/clientes` → CRUD de clientes
- `src/app/(app)/kanban` → tablero independiente para dar seguimiento a clientes
- `src/app/(app)/proveedores` → CRUD manual de proveedores
- `src/lib/kpis.ts` → línea base y metas de los KPIs (Tablas 1 y 2 del informe)

## Módulo de proveedores

Los administradores pueden registrar, consultar, editar y desactivar proveedores
manualmente. El formulario incluye razón social, RUC, contacto, dirección y sitio web.
Ejecuta `supabase/08_modulo_proveedores.sql` después de `01` y `04`. Si ya habías
ejecutado una versión anterior de esa migración, ejecuta también la migración `09`
para eliminar la columna `osm_id`, que ya no se utiliza.

## Cómo se miden los KPIs dentro del sistema

| KPI | Medición |
|---|---|
| Tiempo de registro | Desde que se toca el formulario hasta guardar (`metricas_uso`, tipo `registro`) |
| Tiempo de búsqueda | Desde la primera búsqueda hasta abrir un producto (`metricas_uso`, tipo `busqueda`) |
| Exactitud | Último conteo físico (`conteos_fisicos` / `conteo_detalle`) |
| Trazabilidad | Productos con serie, ubicación, estado e historial de movimientos |
| Errores de registro | Revisión de muestra; el sistema bloquea duplicados y campos vacíos |
