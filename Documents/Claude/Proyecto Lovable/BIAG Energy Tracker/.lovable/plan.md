
## Objetivo

Generar un paquete de archivos descargables en `/mnt/documents/` con el esquema completo de la base, los datos en CSV, y scripts de INSERT listos para importar a otro Supabase/Postgres.

## Entregables

```
/mnt/documents/db-export/
├── schema.sql            # CREATE TABLEs, funciones, triggers, RLS, índices
├── csv/
│   ├── profiles.csv
│   ├── user_roles.csv
│   ├── plantas.csv
│   ├── costos.csv
│   ├── liquidaciones.csv
│   ├── generacion.csv
│   └── notificaciones.csv
├── inserts/
│   ├── profiles.sql
│   ├── user_roles.sql
│   ├── plantas.sql
│   ├── costos.sql
│   ├── liquidaciones.sql
│   ├── generacion.sql
│   └── notificaciones.sql
└── import-all.sql        # Orden recomendado: schema → inserts (respetando FKs)
```

## Cómo se va a generar

1. **schema.sql**
   - Reconstruir cada `CREATE TABLE` desde `information_schema` + `pg_catalog` (columnas, tipos, defaults, nullables, PKs, uniques).
   - Volcar todas las funciones de `public` (`update_updated_at_column`, `has_role`, `get_user_org`, `is_active`, `handle_new_user`, `notify_preliquidacion`, `create_default_planta_carpetas`) usando `pg_get_functiondef`.
   - Volcar triggers con `pg_get_triggerdef` (incluyendo los que dispara `handle_new_user` en `auth.users` si está accesible; si no, se documenta como nota).
   - Volcar el enum `app_role`.
   - Volcar todas las políticas RLS con `pg_policies` + `ALTER TABLE ... ENABLE ROW LEVEL SECURITY`.
   - Volcar `GRANT`s actuales por tabla a `anon`, `authenticated`, `service_role`.
   - Volcar índices con `pg_indexes` (excluyendo los implícitos de PK ya incluidos en CREATE TABLE).
   - Incluir las vistas `generacion_diaria` y `generacion_mensual` (`pg_get_viewdef`).

2. **CSVs**
   - `SELECT *` de cada tabla vía las herramientas de DB (paginando si supera 1000 filas).
   - Escribir CSV con encabezados, encoding UTF-8, comillas estándar.

3. **INSERTs**
   - Generar un `.sql` por tabla con `INSERT INTO public.<tabla> (...) VALUES (...);` por fila, escapando comillas, NULLs y tipos (uuid, timestamptz, numeric, jsonb).
   - Cada archivo abre con `BEGIN;` y cierra con `COMMIT;`.
   - Orden de import en `import-all.sql`: `profiles → user_roles → plantas → costos → liquidaciones → generacion → notificaciones` (notificaciones y generacion al final por FKs a plantas).

4. **Tablas adicionales detectadas no pedidas**
   - Existen también `planta_carpetas` y `sync_log` en el esquema. Por defecto **no** las incluyo en CSV/INSERT (no las pediste). El `schema.sql` sí las contiene para que el esquema esté completo.
   - Si las quieres exportadas también, dímelo y las añado.

## Notas técnicas

- El export se hace desde la base actual (Lovable Cloud) usando `supabase--read_query` y/o `psql` si los `PG*` env vars están disponibles en el sandbox.
- Objetos de los esquemas `auth`, `storage`, `realtime`, etc. **no** se exportan (son gestionados por Supabase y no se deben recrear manualmente).
- El trigger `on_auth_user_created` que llama a `handle_new_user()` vive en `auth.users` — se incluirá como comentario con el SQL para recrearlo manualmente en el destino, ya que requiere permisos sobre `auth`.
- Las contraseñas de usuarios viven en `auth.users` y **no** son exportables desde aquí; en el destino los usuarios tendrán que recrearse vía Supabase Auth (signup / admin API).

## Pregunta antes de ejecutar

¿Incluyo también `planta_carpetas` y `sync_log` en CSV + INSERTs, o las dejo solo en el schema?
