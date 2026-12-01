# Aceptación

Registro de las compuertas de avance del plan (`.wigi/plan/plan.md` §10.3). Cada compuerta la ejecuta alguien distinto de quien construyó las tareas.

## H1 · Recorrido mínimo

- **Fecha:** 2026-12-01
- **Commit probado:** `f117dc6` (rama `dev`, árbol limpio)
- **Entorno:** Windows 11 Pro, Node 24, Chromium de Playwright (MCP) a 1280×800, Supabase local (CLI 3.5.0) con Mailpit en `http://127.0.0.1:54324`
- **Servidores:** A2a sobre una compilación sin variables de Supabase servida con `vite preview` en el puerto 4180; el resto sobre `npm run build` con `.env.local` temporal (`VITE_SUPABASE_URL=http://127.0.0.1:54321` y la clave publicable local) servida con `vite preview` en el 5173, el puerto al que apuntan los enlaces de los correos.
- **Ejecutó:** agente probador independiente

**Resultado: H1 pasa.** Las tres compuertas automáticas están en verde y los once escenarios (A1, A2a, A2b, A3, A4a, A4b, A5–A9) pasan.

### Compuertas automáticas

| Compuerta | Resultado |
|---|---|
| `npm run verify` | Verde. Lint (oxlint): 0 errores, 27 avisos (todos en código heredado, p. ej. `Studio.tsx`). Pruebas unitarias: 37 archivos, 456 pruebas aprobadas. `tsc -b && vite build` compila (solo el aviso de un fragmento mayor de 500 kB, `Armillary`) |
| `npm run test:db` | Verde. `supabase/tests/projects.test.sql`: 66 pruebas, `Result: PASS` |
| `npm run test:int` | Verde. 4 archivos, 116 pruebas aprobadas |

### Archivos de Three y Lenis en la compilación

`grep -l -E "WebGLRenderer|has-lenis|lenis" dist/assets/*.js` devuelve `App-tv31ZfHW.js`, `AppRoot-PmKnTRc1.js` y `Armillary-CUJTwici.js`. Revisados uno a uno:

- `Armillary-CUJTwici.js` contiene `WebGLRenderer` y la biblioteca Lenis. Es el único archivo con Three y Lenis.
- `App-tv31ZfHW.js` es la landing. Importa estáticamente `Armillary`, así que tampoco puede cargarse en la app.
- `AppRoot-PmKnTRc1.js` coincide solo por el atributo `data-lenis-prevent` del diálogo de la cotización (`src/features/builder/Summary.tsx:60`). No contiene ni importa Three ni Lenis. Es un falso positivo del patrón de `grep`.

En A2b se tratan como prohibidos `App-*` y `Armillary-*`.

### Escenarios

| # | Dado / Cuando / Entonces | Resultado | Evidencia |
|---|---|---|---|
| A1 | **Dado** `/` en un computador, **cuando** se baja hasta la vitrina (`#estudio`), se observa durante 30 s y se recorre la página con Tab y con el ratón, **entonces** ningún estado tiene controles dentro del escenario y «Crear mi proyecto» lleva a `/app` y de ahí a `/acceso` | Pasa | Se vieron los 4 estados de la rotación (`data-sample` 0–3: restaurante, barbería, gimnasio y pastelería). En las 30 comprobaciones hubo un solo escenario `[inert][aria-hidden="true"]` y siempre 0 coincidencias de `button, a[href], input, textarea, select, [contenteditable], [tabindex]`. Con 60 pulsaciones de Tab el foco nunca entró al escenario. Un clic en el centro del escenario no cambió la URL ni el foco (queda en `BODY`). Los dos enlaces «Crear mi proyecto» tienen `href="/app"`. URL final: `/acceso?volver=%2Fapp` |
| A2a | **Dado** una compilación sin `VITE_SUPABASE_URL` ni `VITE_SUPABASE_PUBLISHABLE_KEY` (y sin `.env.local`), **cuando** se sirven `/`, `/?pitch` y `/?imprimir`, **entonces** cargan y no piden nada a Supabase | Pasa | `/`: 18 peticiones a `localhost:4180` e `images.unsplash.com`. `/?pitch`: 10 peticiones, todas locales. `/?imprimir`: 7 peticiones, todas locales. En ninguna hay peticiones a `127.0.0.1:54321` ni a `supabase` ni errores de página. Títulos: «Hyvento · Arma tu idea…» y «Hyvento \| Pitch» |
| A2b | **Dado** Supabase local configurado y una sesión verificada, **cuando** se carga directamente `/app/p/072539c4-8d77-40ec-8e52-e53ad04de51f`, **entonces** el editor está montado, no se pide ningún archivo con Three o Lenis, `<html>` no tiene `has-lenis` y no hay `<canvas>` | Pasa | `main[aria-label="Editor de Café Móvil H1"]` montado, sin pantalla de error de configuración. Archivos pedidos: `index-BRvDhJf4.js`, `index-Cd0FTLRT.css`, `AppRoot-PmKnTRc1.js`, `config-CozOYqz-.js`, `Art-BaPuayYl.js`, `color-D1UWuV1Z.js` y una fuente. No se pidió `App-*` ni `Armillary-*`. `document.documentElement.className` vacío y 0 `<canvas>`. Peticiones a Supabase: `/auth/v1/user` y `/rest/v1/projects?…id=eq.072539…` |
| A3 | **Dado** `/acceso?volver=/app`, **cuando** se crea una cuenta con `h1-a-j55x88@example.test`, **entonces** se ve «Revisa tu correo» sin sesión, el correo de Mailpit tiene la plantilla de Hyvento, el enlace abre `/verificar` y tras «Confirmar mi correo» se entra a `/app` | Pasa | Texto: «Revisa tu correo. Enviamos un enlace de confirmación a h1-a-…». En `localStorage` solo quedan los verificadores PKCE y no hay `sb-…-auth-token`, o sea, no hay sesión. El correo de Mailpit tiene el asunto «Confirma tu correo en Hyvento», el texto con la marca HYVENTO y el botón «Confirmar mi correo», y enlaza a `http://localhost:5173/verificar?token_hash=pkce_…&type=email`. `/verificar` muestra «Confirma tu correo» con el botón «Confirmar mi correo». URL final: `/app` («Mis proyectos») |
| A4a | **Dado** una cuenta nueva registrada desde `/acceso?volver=/app/p/072539c4-…` y todavía sin confirmar, **cuando** se abren `/app`, `/app/p/072539c4-…` y `/app/p/11111111-2222-4333-8444-555555555555` y después se confirma el correo en el mismo navegador, **entonces** antes no se ve el editor y después se llega a la ruta pedida | Pasa | Cuenta `h1-b-ghkjjl@example.test`. `sessionStorage` guarda `hyvento:return-to=/app/p/072539c4-…`. Las tres rutas redirigen a `/acceso?volver=…`, con 0 editores montados. Tras confirmar, URL final: `/app/p/072539c4-8d77-40ec-8e52-e53ad04de51f`, que muestra «No encontramos ese proyecto» porque el proyecto es de otra cuenta y la ruta sigue sujeta al acceso por dueño. El destino se consume una sola vez: `sessionStorage` queda vacío |
| A4b | **Dado** una cuenta registrada desde `/acceso?volver=/app/p/072539c4-…` (`h1-c-debba1@example.test`), **cuando** el enlace de confirmación se abre en un contexto de navegador nuevo (sin `sessionStorage` ni `localStorage`) y se pulsa «Confirmar mi correo», **entonces** se entra a `/app` | Pasa | En el contexto nuevo, antes de confirmar, `sessionStorage` y `localStorage` estaban vacíos. URL final: `/app` («Mis proyectos», sesión de `h1-c-debba1@example.test`) |
| A5 | **Dado** la cuenta A sin sesión, **cuando** pulsa «Olvidé mi contraseña», pide el enlace, lo abre desde Mailpit, elige una contraseña nueva y después ingresa con ella, **entonces** llega a `/app`, la contraseña nueva funciona y la anterior no | Pasa | `/restablecer` muestra «Si ese correo existe, te enviamos un enlace.». El correo tiene el asunto «Restablece tu contraseña de Hyvento», la marca HYVENTO y el botón «Restablecer mi contraseña», y enlaza a `/restablecer?token_hash=pkce_…&type=recovery`. Al pulsar «Continuar» aparece «Nueva contraseña»; tras «Guardar contraseña», URL final: `/app`. Después de salir, la contraseña anterior da «Correo o contraseña incorrectos» (400 en `/auth/v1/token`) y la nueva entra a `/app` |
| A6 | **Dado** la cuenta A, **cuando** crea un proyecto móvil, añade piezas tocando la biblioteca, edita campos en el panel y añade un Personalizado con descripción, **entonces** se ve el aviso literal, el estado llega a «Guardado» y al recargar el proyecto está igual | Pasa | Proyecto «Café Móvil H1», `072539c4-8d77-40ec-8e52-e53ad04de51f`. Piezas añadidas: Barra superior, Lista y Barra de pestañas. Ediciones: pestañas 5 con la activa en 3, encabezado «Mis cafés favoritos» y detalle «Latte de avena, listo en 5 min». Personalizado: «Programa de puntos», con su descripción. Se ve «Se construirá en cuanto se pase al proceso de compra». Estado: «Guardado». Tras recargar, el lienzo muestra el mismo contenido, el panel conserva 5 y 3 y `public.projects.content` lo refleja en la base local |
| A7 | **Dado** la cuenta B, ya verificada, **cuando** abre `/app/p/072539c4-…`, que es de la cuenta A, **entonces** ve «No encontramos ese proyecto» | Pasa | Texto: «No encontramos ese proyecto. Puede que se haya eliminado o que pertenezca a otra cuenta.». La consulta `GET /rest/v1/projects…` devuelve `200 []` (RLS). La lista de proyectos de B está vacía |
| A8 | **Dado** el proyecto de A abierto, **cuando** se corta la red (`context.setOffline(true)`), se edita el encabezado, vuelve la red y se recarga, **entonces** se ve «Sin guardar · Reintentar», se ofrece recuperar el borrador y al recuperarlo se guarda | Pasa | Sin red: el estado muestra «Sin guardar ·» y el botón «Reintentar»; hubo 5 reintentos `ERR_INTERNET_DISCONNECTED`. El borrador queda en `borrador:<usuario>:<proyecto>:<draftId>`. Al recargar con red, `beforeunload` avisa y luego se abre el diálogo «Recuperar cambios sin guardar» con «Descartar» y «Recuperar». Con «Recuperar», el estado pasa por «Guardando…» a «Guardado», el borrador se borra y, tras una nueva recarga, sigue «Editado sin red» sin ningún diálogo |
| A9 | **Dado** el proyecto de A con un cambio sin guardar, **cuando** se abre «Ver resumen» y se pulsa «Abrir en WhatsApp», **entonces** el enlace espera a «Guardado», el mensaje empieza con la referencia completa, la lista marca «Abierto en WhatsApp» y el documento se encuentra por esa referencia en la base local | Pasa | Con el `PATCH` retrasado 3 s, el diálogo muestra «Guardando…» (`aria-disabled="true"`, sin enlace) durante unos 3 s y luego aparece el enlace `https://wa.me/573213873880?text=…`. La primera línea del texto decodificado es «Ref. 072539c4-8d77-40ec-8e52-e53ad04de51f» y el mensaje tiene 313 caracteres. El clic abrió una pestaña a `wa.me` (interceptada y cerrada). «Mis proyectos» muestra «Abierto en WhatsApp». `select name … where id = '072539c4-…'` devuelve `Café Móvil H1`, con `whatsapp_at` = `2026-12-01 22:43:36+00` |

### Observaciones que no bloquean

Ninguna incumple un criterio de H1. Se dejan para quien corresponda:

1. **Patrón de `grep` de A2b (sugerencia).** `lenis` también coincide con el atributo `data-lenis-prevent` de `src/features/builder/Summary.tsx:60`, así que `AppRoot` aparece como si tuviera Lenis sin tenerlo. Para H2 conviene identificar los archivos con un patrón propio de la biblioteca, como `lenisScrollEnd|WebGLRenderer`.
2. **Foco inicial del diálogo «Recuperar cambios sin guardar» (sugerencia).** El foco cae en «Descartar», así que Intro descarta el borrador. Sería más seguro enfocar «Recuperar». Archivo probable: `src/features/builder/SaveDialogs.tsx`.
3. **`/restablecer`.** Chromium avisa de que el formulario de contraseña nueva no tiene un campo de usuario (oculto) para los gestores de contraseñas. Es un detalle de accesibilidad menor.

### Cuentas y datos creados en la base local

`h1-a-j55x88@example.test` (contraseña final `Nueva-A-2026`, con el proyecto `072539c4-8d77-40ec-8e52-e53ad04de51f`), `h1-b-ghkjjl@example.test` y `h1-c-debba1@example.test`. Solo existen en Supabase local; `npm run db:reset` los elimina.

## H2 · Producto completo

Pendiente.
