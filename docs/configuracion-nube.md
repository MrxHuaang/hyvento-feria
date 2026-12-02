# Configuración en la nube

Guía para dejar Hyvento funcionando fuera del equipo de desarrollo: Supabase (base y acceso), Google Cloud (ingreso con Google), Resend y DNS (correo), Vercel (sitio) y GitHub. Incluye la lista de apertura a producción, el procedimiento de suspensión y saneamiento, y la operación diaria.

Fuente: `.wigi/plan/plan.md` §3.2, §5.2, §7.3, §8.3, §8.4, §11, §12 y §16 (el §16 prevalece sobre lo anterior), y el campo `apertura` de `.wigi/plan/tareas.json`.

## 1. Propósito y advertencias

Para qué sirve: que quien ejecute la configuración tenga, en un solo lugar, cada pantalla del panel, cada registro DNS y cada variable que hay que tocar, y sepa cuándo parar.

> **Cuentas.** Las cuentas de Supabase, Vercel, Resend y Google Cloud son de **Hyvento o personales**. **No son de Wigilabs**: nada de este proyecto se crea, despliega ni factura con la cuenta de Wigilabs.

> **Nunca apliques la configuración local sobre un proyecto alojado.** No ejecutes `npx supabase config push` (ni nada equivalente) contra un proyecto en la nube. La configuración de Auth alojada se hace a mano en el panel, con esta guía, y se comprueba con una lectura de `/auth/v1/settings`.

> **Mantén el alta cerrada** (Allow new users to sign up apagado, `disable_signup: true`) hasta completar la lista de apertura (sección 9). Con el alta cerrada, Auth rechaza también la primera entrada con Google.

> **Sin secretos en el repositorio.** La clave secreta de Supabase, la clave de API de Resend y el secreto de Google viven solo en los paneles (y, en local, en `supabase/.env`, ignorado por git). Al cliente solo llegan `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`, públicas por diseño. No pegues claves en commits, issues, chats ni en este documento.

> **«Confirm email» es obligatorio.** Si está apagado, una cuenta creada contra la API entra sin verificar el correo. Es una configuración, no algo que la base garantice sola (riesgo R12).

Marcadores usados en este documento: `<ref>` (referencia del proyecto de Supabase), `<sitio>` (origen del sitio, p. ej. `https://<dominio>`), `<url>` (`https://<ref>.supabase.co`), `<clave publicable>` (empieza por `sb_publishable_…`).

- [ ] Leí las advertencias anteriores.

## 2. Requisitos

- [ ] **Docker Desktop encendido** (solo para trabajo local). Está instalado con el motor apagado; lo necesitan `npm run db:start`, `npm run test:db` y `npm run test:int`.
- [ ] **Decisión de cuentas.** Confirmar de quién es cada cuenta (Supabase, Vercel, Resend, Google Cloud) antes de ejecutar cualquier comando que escriba en un servicio. Anotar el correo de cada una.
- [ ] Acceso al DNS del dominio `hyvento.co`.
- [ ] Node y dependencias instaladas (`npm ci`); el CLI de Supabase se usa con `npx supabase …` (serie 3.5.0).
- [ ] Un lugar donde guardar las claves de forma segura (gestor de contraseñas), fuera del repositorio.

## 3. Supabase

Recomendado: **dos proyectos**, «pruebas» y «producción». Las plantillas de correo usan `{{ .SiteURL }}`; con un solo proyecto, un correo pedido desde la vista previa llevaría a producción. Cada proyecto tiene su *Site URL*, sus retornos, sus plantillas, su SMTP, sus credenciales de Google y sus migraciones.

> Con uno o con dos proyectos, **la lista de apertura (sección 9) se ejecuta en el proyecto y el dominio de producción**. Lo comprobado en el de pruebas no demuestra nada sobre el de producción.

Repite esta sección en cada proyecto.

### 3.1 Crear el proyecto y copiar los datos públicos

- [ ] Crear el proyecto en la cuenta acordada (panel de Supabase → New project). Anotar su `<ref>`.
- [ ] Copiar la **URL** (`https://<ref>.supabase.co`) y la **clave publicable** (`sb_publishable_…`) desde Project Settings → API Keys / API.
- [ ] Guardarlas como variables de Vercel del entorno que corresponde (sección 6): `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY`. No uses la clave `anon` ni la secreta.
- [ ] **Decisión R1.** El plan gratuito pausa el proyecto tras una semana con poca actividad. Decidir y anotar: plan Pro, o una tarea programada que consulte la base a diario. Decisión: ______________________

### 3.2 Migraciones

- [ ] Comprobar la cuenta y el proyecto: `npx supabase projects list`.
- [ ] Enlazar: `npx supabase link --project-ref <ref>`.
- [ ] En el panel, SQL Editor, comprobar que `pg_jsonschema` está disponible:
  ```sql
  select name, default_version from pg_available_extensions where name = 'pg_jsonschema';
  ```
  Debe devolver una fila. **Si no devuelve ninguna, detente y avisa**: no se mantiene un segundo validador.
- [ ] Leer la ayuda del CLI y aplicar con el comando que indique para un proyecto remoto: `npx supabase db push --help` (según la guía de la serie 3, `db push --remote`; confirma en la ayuda antes de ejecutar).
- [ ] Revisar el resultado: tabla `public.projects` con RLS activo, `anon` sin permisos y `authenticated` con los permisos de la sección 8 (pasos 6).
- [ ] No ejecutar `config push`.

### 3.3 Auth en el panel

Todas las pantallas son del panel de Supabase, sección Authentication.

- [ ] **Authentication → URL Configuration.** *Site URL*: el origen del entorno (producción: el dominio final; pruebas: el dominio estable de la rama `dev`, ver sección 6). *Redirect URLs*: **solo** `<sitio>/acceso` (en pruebas se admite además `http://localhost:5173/acceso`). Ninguna otra.
- [ ] **Authentication → Providers → Email.** «Confirm email» **activo**. «Secure email change» **activo**. Longitud mínima de contraseña: **8**.
- [ ] **Authentication → Sign In / Providers.** En producción, «Allow new users to sign up» **apagado** hasta el paso P5 de la apertura.
- [ ] **Authentication → Email Templates.** Pegar el contenido de los archivos y poner los asuntos exactos:

  | Plantilla | Archivo | Asunto |
  |---|---|---|
  | Confirm signup | `supabase/templates/confirmacion.html` | `Confirma tu correo en Hyvento` |
  | Reset password | `supabase/templates/recuperacion.html` | `Restablece tu contraseña de Hyvento` |

  Los enlaces de las plantillas son `{{ .SiteURL }}/verificar?token_hash={{ .TokenHash }}&type=email` y `{{ .SiteURL }}/restablecer?token_hash={{ .TokenHash }}&type=recovery`. No los cambies.
- [ ] **Authentication → SMTP Settings** (Authentication → Emails → SMTP, según la versión del panel): activar «Enable custom SMTP» con los datos de la sección 5.3.
- [ ] **Authentication → Rate Limits.** Subir «Rate limit for sending emails» (correos por hora) para el pico de la feria. Con SMTP propio activo el límite es editable. Valor elegido: ______ por hora.
- [ ] **Authentication → Sign In / Providers → Google**: ver sección 4.4.

### 3.4 Comprobar con curl (y anotar la fecha)

```sh
curl <url>/auth/v1/settings -H "apikey: <clave publicable>"
```

Campos a leer en la respuesta:

| Campo | Valor esperado |
|---|---|
| `mailer_autoconfirm` | `false` siempre |
| `disable_signup` | `true` con el alta cerrada; `false` con el alta abierta |
| `external.google` | `true` cuando Google está configurado |

- [ ] Repetir esta comprobación **cada vez que se toque Auth** y **anotar cada resultado con fecha** en `docs/aceptacion.md`. La última comprobación correcta acota la ventana de cuentas a sanear si un día aparece mal (sección 10).
- [ ] La pantalla de acceso de la app es un canario: cierra el alta y avisa si `mailer_autoconfirm` no es `false`, si `disable_signup` no es `false` o si la respuesta falla. Es solo un aviso de la interfaz; no sustituye al `curl`.

## 4. Google Cloud

Cuenta de Google Cloud de Hyvento o personal.

### 4.1 Pantalla de consentimiento (OAuth consent screen)

- [ ] Tipo de usuario: **Externo**.
- [ ] Nombre de la aplicación: **Hyvento**.
- [ ] Correo de soporte del usuario: ______________________
- [ ] Dominios autorizados: `hyvento.co` y el dominio de la app si es otro.
- [ ] **Publicar** la aplicación (estado «En producción»), para que cualquier persona pueda ingresar.

### 4.2 Cliente OAuth

- [ ] APIs y servicios → Credenciales → Crear credenciales → **ID de cliente de OAuth** → tipo **Aplicación web**.
- [ ] Orígenes de JavaScript autorizados: el origen del sitio de cada entorno.
- [ ] URI de redirección autorizados: `https://<ref>.supabase.co/auth/v1/callback`, **uno por cada proyecto de Supabase**.
- [ ] Guardar el ID de cliente y el secreto en el gestor de contraseñas.

### 4.3 Pegar las credenciales en Supabase

- [ ] **Authentication → Sign In / Providers → Google**: activar, pegar el ID de cliente y el secreto, guardar. Comprobar con `curl` que `external.google` es `true`.

### 4.4 Google en local (opcional)

Google viene desactivado en local porque necesita credenciales reales.

- [ ] Crear `supabase/.env` (ignorado por git) con `GOOGLE_CLIENT_ID=…` y `GOOGLE_CLIENT_SECRET=…`.
- [ ] En `supabase/config.jsonc`, poner `"enabled": true` en `auth.external.google`.
- [ ] Reiniciar: `npm run db:stop && npm run db:start`.
- [ ] **No subir** el `enabled: true` ni el `.env`.

## 5. Resend y DNS

### 5.1 Dominio remitente

- [ ] En Resend → Domains → Add Domain: añadir el subdominio **`correo.hyvento.co`** (se recomienda subdominio para no mezclar con el correo del dominio principal).
- [ ] Remitente que se usará: `Hyvento <hola@correo.hyvento.co>`.

### 5.2 Registros DNS

Crear en el DNS de `hyvento.co` los registros que muestre Resend para el subdominio. Copia el valor exacto desde Resend; aquí se nombra cada uno:

| Registro | Tipo | Nombre / host | Valor |
|---|---|---|---|
| MX del subdominio | **MX** | `send.correo.hyvento.co` o el que indique Resend para `correo.hyvento.co` | el que muestre Resend (con su prioridad) |
| SPF | **TXT** | el mismo host del MX | el que muestre Resend (`v=spf1 …`) |
| DKIM | **TXT** | `resend._domainkey` (bajo `correo.hyvento.co`) | el que muestre Resend (`p=…`) |
| DMARC | **TXT** | `_dmarc` | `v=DMARC1; p=none;` y, si se quiere, `rua=mailto:<correo de reportes>`; empezar con `p=none` |

- [ ] MX creado.
- [ ] TXT (SPF) creado.
- [ ] TXT (DKIM) en `resend._domainkey` creado.
- [ ] TXT (DMARC) en `_dmarc` creado con `p=none`.
- [ ] En Resend, el dominio figura como **Verified**.

### 5.3 Clave de API, seguimiento y SMTP

- [ ] Resend → API Keys → crear una clave con permiso **solo de envío** (Sending access), **limitada al dominio** `correo.hyvento.co`. Guardarla en el gestor de contraseñas.
- [ ] Resend → Domains → `correo.hyvento.co`: **apagar el seguimiento de clics (Click tracking) y de aperturas (Open tracking)**. Si Resend reescribe los enlaces, la verificación del correo deja de funcionar (riesgo R3).
- [ ] Revisar el tope de envíos (diario y mensual) del plan de Resend frente al pico de la feria. Plan elegido: ______________________
- [ ] En Supabase → Authentication → SMTP Settings:

  | Campo | Valor |
  |---|---|
  | Host | `smtp.resend.com` |
  | Puerto | `465` |
  | Usuario | `resend` |
  | Contraseña | la clave de API de Resend |
  | Remitente (Sender email / name) | `hola@correo.hyvento.co` / `Hyvento` (es decir, `Hyvento <hola@correo.hyvento.co>`) |

## 6. Vercel

Cuenta de Vercel de Hyvento o personal (no la de Wigilabs). Antes del primer comando, comprobar con `vercel whoami` la cuenta activa y el equipo.

- [ ] Proyecto de Vercel enlazado al repositorio.
- [ ] Dominio de producción asignado al proyecto.
- [ ] Variables de entorno (Settings → Environment Variables):

  | Variable | Entorno | Valor |
  |---|---|---|
  | `VITE_SUPABASE_URL` | **Production** | URL del proyecto de producción |
  | `VITE_SUPABASE_PUBLISHABLE_KEY` | **Production** | clave publicable del proyecto de producción |
  | `VITE_SUPABASE_URL` | **Preview** | URL del proyecto de pruebas |
  | `VITE_SUPABASE_PUBLISHABLE_KEY` | **Preview** | clave publicable del proyecto de pruebas |
  | `VITE_BACKEND` | (ninguno) | **sin definir** (o `supabase`); `memoria` no debe usarse fuera de desarrollo |

- [ ] Usar el **dominio estable de la rama `dev`** como *Site URL* del proyecto de pruebas (sección 3.3).
- [ ] **Estrechar `connect-src`** en `vercel.json` cuando exista el proyecto: sustituir `https://*.supabase.co wss://*.supabase.co` por el host exacto `https://<ref>.supabase.co wss://<ref>.supabase.co` (con dos proyectos, incluir los dos hosts si la política es compartida). Desplegar y comprobar que el ingreso y los proyectos siguen funcionando.
- [ ] Una compilación de producción sin las variables de Supabase muestra un error de configuración en la app: comprobar que no pasa.

## 7. GitHub

- [ ] Decidir con el compañero (el repositorio es suyo) si la verificación del CI es **obligatoria para mezclar**: `.github/workflows/verificar.yml`, con los trabajos `verificar` (lint, pruebas, compilación) y `base-de-datos` (`db:start`, `test:db`, `test:int`). Decisión: ______________________

## 8. Contenido

- [ ] Confirmar el número de `WHATSAPP_NUMBER` en `src/lib/config.ts`.
- [ ] Recibir de Hyvento el **texto aprobado del aviso de privacidad** y sustituir el marcador PENDIENTE de `src/features/auth/ui/PrivacyPage.tsx`. Comprobación: `grep -rn PENDIENTE src` no devuelve nada.
- [ ] Desplegar el aviso aprobado (lo exige el paso P5).

## 9. Lista de apertura a producción (P1 a P12)

Se ejecuta **en el destino real** (el proyecto de Supabase y el dominio de producción), en una ventana controlada, después de H2 y antes de anunciar el sitio. **Vale igual si solo hay un proyecto.** Pasarla antes en el proyecto de pruebas es un ensayo opcional que no la sustituye. No es código ni una tarea del plan: la ejecuta Juan.

Reglas de la lista:

- **El alta de producción está cerrada hasta P5.**
- **Precondición de P5 (§16.5): el aviso de privacidad aprobado ya está desplegado** (sección 8; es el contenido de P11). Sin eso no se abre el alta.
- **Si falla P5 o cualquier prueba de verificación o aislamiento (P6 a P10): se cierra el alta y se suspende el acceso a proyectos** (sección 10, pasos 1 y 2) hasta corregir y repetir la prueba.
- `disable_signup` se valida con `curl` **antes (P2)** y **después (P5 y P12)**, nunca mirando el panel.
- Un intento con el alta cerrada no demuestra nada sobre la confirmación: P6 se hace con el alta abierta y una cuenta nueva de verdad.
- Cada resultado se anota con fecha en `docs/aceptacion.md`.

| Hecho | # | Paso | Se espera |
|---|---|---|---|
| - [ ] | P1 | `npx supabase projects list` y enlazar el proyecto (`npx supabase link --project-ref <ref>`) | La cuenta es la acordada y el proyecto enlazado es el de producción; su referencia queda anotada |
| - [ ] | P2 | `curl <url>/auth/v1/settings -H "apikey: <clave publicable>"`, antes de tocar nada | `disable_signup: true`: el alta está cerrada |
| - [ ] | P3 | Migración: comprobar que `pg_jsonschema` figura en `pg_available_extensions`; aplicar con el comando que indique `npx supabase db push --help` para un proyecto remoto; revisar tabla, RLS y permisos | Se aplica sin errores; RLS activo en `projects`; `anon` sin permisos; `authenticated` con los permisos de la sección 10, paso 6 |
| - [ ] | P4 | Configuración de Auth de la sección 3.3 (Confirm email, Secure email change, contraseña mínima, *Site URL* y retorno únicos del dominio final, plantillas, SMTP de Resend, Google) y `curl` | `mailer_autoconfirm: false` y `external.google: true` |
| - [ ] | P5 | **Abrir la ventana** (solo con el aviso de privacidad desplegado y aprobado): activar «Allow new users to sign up» sin anunciar el sitio; `curl` | `disable_signup: false` y `mailer_autoconfirm: false`; la pantalla de acceso ofrece crear cuenta |
| - [ ] | P6 | **Alta real** con un correo de Gmail y otro de Outlook. Antes de usar el enlace: abrir `/app` y `/app/p/<id>` e intentar ingresar | Sin sesión y sin editor; «Revisa tu correo» |
| - [ ] | P7 | **Confirmación** desde el correo recibido | Llega a la bandeja de entrada con remitente Hyvento; el enlace apunta al dominio final, sin reescritura de seguimiento; el botón confirma y lleva a `/app` |
| - [ ] | P8 | **Recuperación** («Olvidé mi contraseña») con una de esas cuentas | Correo de marca al dominio final; contraseña nueva; `/app` |
| - [ ] | P9 | **Google**: primera entrada con una cuenta nueva; consentimiento cancelado; el mismo correo con contraseña y con Google | Llega a `/app`; mensaje y reintento; una sola cuenta |
| - [ ] | P10 | **Dos cuentas**: crear, editar, guardar y recargar un proyecto; abrir con la segunda la URL del proyecto de la primera; enviar un resumen y buscar su referencia en el panel | Cada cuenta ve solo lo suyo («No encontramos ese proyecto»); el equipo encuentra el documento por la referencia |
| - [ ] | P11 | Privacidad y capacidad | El aviso tiene el texto aprobado por Hyvento (`grep -rn PENDIENTE src` sin resultados); límites de envío de Auth y plan de Resend dimensionados para el pico de la feria |
| - [ ] | P12 | **Cierre.** Si todo pasó: borrar las cuentas de prueba, `curl` final y anunciar. Si algo falló: cerrar el alta **y suspender el acceso a proyectos**, `curl`, corregir y repetir desde P5 | Abierto: `disable_signup: false` y `mailer_autoconfirm: false`. Cerrado: `disable_signup: true`. El resultado queda anotado con fecha |

(Si tu visor de Markdown no muestra las casillas dentro de la tabla, usa la columna «Hecho» como marca manual.)

- [ ] Resultado final anotado con fecha en `docs/aceptacion.md`.

## 10. Procedimiento de suspensión y saneamiento

### Cuándo se aplica

- Un `curl` de `/auth/v1/settings` devuelve `mailer_autoconfirm: true`, o
- «Confirm email» aparece apagado en el panel, o
- falla P5 o una prueba de verificación o aislamiento de la apertura (en ese caso, pasos 1 y 2, y corregir antes de repetir).

Mientras «Confirm email» esté apagado, una cuenta creada contra la API queda confirmada y entra. La ventana de riesgo va **desde la última comprobación correcta anotada con fecha** hasta el cierre del alta (paso 1).

Todo lo destructivo (borrar cuentas, borrar sesiones) **requiere autorización de Juan**. **No hay borrado masivo por defecto.**

### Pasos

1. **Cerrar el alta.**
   - [ ] Authentication → Sign In / Providers: «Allow new users to sign up» apagado.
   - [ ] `curl <url>/auth/v1/settings -H "apikey: <clave publicable>"` devuelve `disable_signup: true`. Anotar fecha y hora.

2. **Suspender el acceso a los datos** (SQL Editor). La app muestra su estado de error y no se pierde nada.
   ```sql
   revoke select, insert, update, delete on public.projects from authenticated;
   ```
   - [ ] Ejecutado. Anotar fecha y hora.

3. **Corregir la configuración.**
   - [ ] Authentication → Providers → Email: «Confirm email» **activo**.
   - [ ] `curl` devuelve `mailer_autoconfirm: false`. Anotar fecha y hora.

4. **Identificar las cuentas candidatas y exportar sus proyectos.** Candidatas: cuentas con identidad `email` creadas entre la última comprobación correcta y el cierre del alta, **incluidas las que además tienen Google**. Si la ventana no se puede acotar, son candidatas todas las cuentas con identidad `email`.
   ```sql
   select u.id, u.email, u.created_at, u.email_confirmed_at,
          exists (select 1 from auth.identities g
                   where g.user_id = u.id and g.provider = 'google') as tiene_google
     from auth.users u
    where exists (select 1 from auth.identities i
                   where i.user_id = u.id and i.provider = 'email')
      and u.created_at >= '<ultima comprobacion correcta>'
      and u.created_at <= '<cierre del alta>'
    order by u.created_at;
   ```
   - [ ] Lista de candidatas guardada (fuera del repositorio).
   - [ ] **Antes de cualquier acción destructiva, exportar los proyectos de esas cuentas** (el SQL Editor se ejecuta con un rol que ignora la RLS):
     ```sql
     select coalesce(jsonb_agg(to_jsonb(p)), '[]'::jsonb) as proyectos
       from public.projects p
      where p.user_id in ('<uuid 1>', '<uuid 2>');
     ```
     Descargar o copiar el resultado a un archivo fuera del repositorio. Con `psql` también sirve `\copy (select … ) to 'proyectos.json'`.

5. **Resolver cada cuenta candidata**, una por una, con autorización de Juan. Para cada una, una de dos salidas:
   - [ ] **Eliminarla**: Authentication → Users → eliminar, o `auth.admin.deleteUser`. Sus proyectos se borran en cascada (por eso el paso 4 exporta antes).
   - [ ] **O comprobar y dejar constancia de las tres cosas**: (a) sus **credenciales anteriores quedaron inutilizadas**; (b) sus **sesiones están revocadas**:
     ```sql
     delete from auth.sessions where user_id = '<uuid>';
     delete from auth.refresh_tokens where user_id = '<uuid>'::text;
     ```
     y (c) sus **JWT anteriores expiraron** (esperar la vida del JWT configurada en el proyecto; Project Settings → JWT / Auth → Sessions; por defecto 3600 s).
   - **«Desconfirmar y reenviar» ya no vale por sí solo.** No está comprobado cómo trata Auth las credenciales al volver a confirmar o al entrar con Google.
   - **Mientras quede alguna candidata sin resolver, el acceso sigue suspendido**, incluidas las enlazadas a Google.

6. **Reabrir** solo cuando no queden candidatas sin resolver.
   - [ ] Restaurar los permisos de `public.projects` (SQL Editor):
     ```sql
     grant select, delete on public.projects to authenticated;
     grant insert (content) on public.projects to authenticated;
     grant update (content, whatsapp_at) on public.projects to authenticated;
     ```
   - [ ] Repetir **P5 a P7** de la sección 9 (y, si algo del aislamiento se tocó, P10).
   - [ ] Dejar el alta abierta; `curl` con `disable_signup: false` y `mailer_autoconfirm: false`.
   - [ ] Anotar con fecha en `docs/aceptacion.md`: qué pasó, ventana, cuentas resueltas y resultado.

## 11. Operación

### Localizar un proyecto por la referencia del mensaje de WhatsApp

El mensaje de WhatsApp trae el identificador completo del proyecto (un UUID).

- [ ] Panel de Supabase → Table Editor → tabla `projects` → filtro `id` = `<uuid>`; o en SQL Editor:
  ```sql
  select name, platform, content from public.projects where id = '<uuid>';
  ```
- El equipo consulta el documento en el panel; no hay panel interno.

### Cupo de proyectos

- Cada cuenta puede tener hasta **20 proyectos**. Al superarlo, la base responde con el error **P0020** (pista `cupo`) y la app lo muestra.
- Otros límites del documento: 8 pantallas, 40 bloques por pantalla, 600 caracteres por texto, 200 000 bytes.

### Después de cada cambio de Auth

- [ ] `curl` de `/auth/v1/settings` y anotar fecha y resultado en `docs/aceptacion.md`.
