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

- **Fecha:** 2026-12-02
- **Commit probado:** `11540ac` (rama `dev`). El único cambio sin commitear era `supabase/config.jsonc` (puertos temporales), que no se tocó.
- **Entorno:** Windows 11 Pro, Node 24, Chromium de Playwright (MCP) a 1280×800 salvo donde se indica, Supabase local con **puertos temporales** porque WinNAT reservó 54321–54324: API `http://127.0.0.1:55321`, base `55322`, Mailpit `http://127.0.0.1:55324`.
- **Servidores:** `VITE_BACKEND=memoria npx vite --port 5182` para B1–B4, B6, B7 y B10 (en B10 se leyó la landing del mismo servidor). `npm run build` con `VITE_SUPABASE_URL` y `VITE_SUPABASE_PUBLISHABLE_KEY` como variables del proceso (sin archivos) y `npx vite preview --port 4182`, con las cabeceras reales de `vercel.json`, para B8 y B9 contra Supabase local. Ambos servidores y el navegador se cerraron al terminar; `dist/` queda local e ignorado por git.
- **Ejecutó:** agente probador independiente
- **Capturas:** fuera del repo, en `C:\Users\User\AppData\Local\Temp\claude\h2`.

**Resultado: H2 parcial.** Las tres compuertas automáticas están en verde. De los diez escenarios, B2, B3, B6, B7, B8, B9 y B10 pasan; **B1 falla** (desborde horizontal en la ventana de escritorio a 1100 px); B4 y B5 quedan **pendientes de persona** y A1–A9 no se repasaron. Falta: corregir o aceptar la observación de B1, B4 con NVDA o VoiceOver, B5 en iPhone y Android reales, y repasar A1–A9 sobre este commit.

### Compuertas automáticas

| Compuerta | Resultado |
|---|---|
| `npm run verify` | Verde. Lint (oxlint): 0 errores, 28 avisos. Pruebas unitarias: 50 archivos, 752 pruebas aprobadas. `tsc -b && vite build` compila (solo el aviso de fragmentos mayores de 500 kB) |
| `npm run test:db` | Verde. `supabase/tests/projects.test.sql`: 66 pruebas, `Result: PASS` (contra `127.0.0.1:55322`) |
| `MAILPIT_URL=http://127.0.0.1:55324 npm run test:int` | Verde. 4 archivos, 116 pruebas aprobadas |

### Escenarios

| # | Escenario | Resultado | Evidencia |
|---|---|---|---|
| B1 | Las 43 piezas a 320 y 1100 px | Falla | Se añadieron todas las piezas del catálogo (web 15, escritorio 13, móvil 14; «Personalizado» es común y no se añadió) y se midió el lienzo a 320 y 1100 px. Web y móvil: sin desborde de página ni de la ventana a ninguno de los dos anchos (a 320, un `SPAN` de la barra de pestañas móvil sobresale: no verificado si es un desplazamiento intencional). **Escritorio a 1100 px: el área principal de la ventana mide 229 px y su contenido 278 px**, con barra de desplazamiento horizontal dentro de la maqueta y textos truncados («Los…») cuando se combinan panel lateral y formulario (`b1-escritorio-1100.png`). A 320 en escritorio solo sobresale la fila de pestañas. Revisión visual real de una captura de seis; el resto se juzgó por medición |
| B2 | Escritorio: barra de menú y de herramientas, segunda barra, ancho de teléfono | Pasa | Conviven en la capa «Arriba (fijo)». La segunda «Barra de menú» queda `disabled` con el texto «Ya hay una barra de menú en esta pantalla» (igual para la barra de herramientas). A 390 px la ventana se compone sin desplazamiento horizontal de página (`b2-390.png`) |
| B3 | Ratón: biblioteca → lienzo, reordenar, Escape, autodesplazamiento | Pasa | Arrastrar «Cifras» al lienzo: «Se añadió «Cifras» en la posición 1». Reordenar en Capas con el asa: «Se soltó «Texto» en la posición 1 de 9» y el orden cambió. Escape en pleno arrastre: «Movimiento cancelado» y no se añadió nada. Con el cursor en el borde inferior del lienzo el `scrollTop` pasó de 0 a 2342 y al subir volvió a 0. No se probó arrastrar entre paneles distintos más allá de biblioteca → lienzo y Capas |
| B4 | Teclado y lector de pantalla | Pendiente de persona | Parte emulable por teclado, correcta: Intro sobre una tarjeta añade; Espacio la toma («Se tomó «Cifras». Posición 1 de 2»), la flecha abajo mueve a «Posición 2 de 2», Escape cancela («Movimiento cancelado») y el foco vuelve a la tarjeta (`lib:web.cifras`), y Espacio, flecha y Espacio la sueltan («Se añadió «Cifras» en la posición 2»). No se probó el lienzo vacío frente al ocupado por separado ni Espacio y flechas en Capas, ni se contrastó con NVDA o VoiceOver. Dentro de la maqueta hay 2 elementos con `tabindex` ≥ 0; se suponen los botones de selección de bloque del editor y no se verificó |
| B5 | iPhone Safari y Android Chrome | Pendiente de persona | No ejecutado, ni siquiera la emulación táctil: no dio el tiempo |
| B6 | Selector de color | Pasa | El plano responde al puntero (arrastre: `#2f7bff` a `#993d3d`). Tono, Saturación y Brillo cambian con las flechas y con Re Pág / Av Pág (`#993d3d` a `#994c4c` y a `#804040`; el Tono no cambió su valor tras ArrowRight y ArrowLeft, como se espera). Un hexadecimal inválido (`zzz`, `#12`) vuelve al último válido. En el color del texto, con `#f0e6d2` aparece «Corregir» y al pulsarlo vuelve a `#16110b` y el botón desaparece. El texto literal del aviso de contraste no se capturó |
| B7 | Deshacer y rehacer | Pasa | Con dos bloques, Eliminar deja 1 bloque y el estado pasa a «Guardando…» y luego «Guardado»; Deshacer devuelve 2 bloques y vuelve a guardar; Rehacer deja 1 y guarda; Deshacer final y recarga dejan 2 bloques |
| B8 | Cambios pendientes: «Mis proyectos», «Salir», Atrás, otra cuenta, dos pestañas | Pasa | Contra Supabase local con el `PATCH` cortado: «Mis proyectos» y «Salir» abren «No pudimos guardar tus cambios» con «Salir y conservar el borrador en este equipo» y «Reintentar». Atrás y Adelante no pierden nada: al volver se ofrece «Recuperar cambios sin guardar» y, tras recuperar y restaurar la red, el estado es «Guardado» y el borrador se borra. Con otra cuenta recién creada, el mismo proyecto da «No encontramos ese proyecto» y no se ofrece ningún borrador. Dos pestañas: la segunda, al guardar, muestra «Hay una versión guardada más reciente» con «Quedarme con la versión guardada» y «Sobrescribir con mi versión» |
| B9 | `vite preview` con cabeceras reales; sin WebGL; movimiento reducido | Pasa | Cabecera `Content-Security-Policy` real servida (con `connect-src` a `127.0.0.1:55321`). Cero errores de CSP ni `pageerror` en `/`, `/?pitch`, `/acceso` y `/app` (esta redirige a `/acceso?volver=%2Fapp`), con movimiento normal y con `prefers-reduced-motion: reduce` y `getContext('webgl')` forzado a `null` (0 `<canvas>`, la landing sigue con título y contenido). Con una cuenta verificada por Mailpit, el editor `/app/p/<id>` también carga sin errores de CSP y llega a «Guardado» |
| B10 | Vitrina en todos sus estados sin controles reales | Pasa | 90 s de observación: tres estados (`data-sample` 0, 1 y 2: Café La Molienda en web, Inventario Taller Ruiz en escritorio y Turnos Barbería Norte en móvil). En todos, 0 coincidencias de `button, a[href], input, textarea, select, [contenteditable], [tabindex]` dentro del escenario `inert`. Un clic en su centro no cambió la URL ni el foco (queda en `BODY`) y 40 pulsaciones de Tab no entraron al escenario |
| A1–A9 | Repaso del recorrido de H1 | No ejecutado | Sin tiempo para repasarlos uno a uno. Se ejercitaron de paso, sin registro por escenario: registro con verificación por correo de Mailpit y redirección a `/app` (A3, A4), creación y guardado de un proyecto (A6), proyecto ajeno con otra cuenta (A7) y recuperación del borrador tras cortar la red (A8, vía B8) |

### Observaciones y fallos

1. **B1 · desborde de la ventana de escritorio a 1100 px (falla).** Reproducir: crear un proyecto de escritorio, añadir todas las piezas de la biblioteca y ver el lienzo a 1100 px de ancho. El `<main>` de la maqueta (`[aria-label=Lienzo] main`) tiene `scrollWidth` 278 y `clientWidth` 229. Archivos probables: `src/features/catalog/components/escritorio/` (Panel lateral, Formulario) y el marco de la ventana en `src/features/builder`.
2. **Clave duplicada en React (error de consola).** `Encountered two children with the same key, #1c1c1c`, una vez por cada cambio en el editor con la pestaña «Estilo». Causa probable: `src/features/builder/color/PaletteEditor.tsx:50` (`<i key={c}>`), porque una paleta repite el mismo color (por ejemplo `#1c1c1c` como primario y texto). Se arregla con `key={`${i}-${c}`}`. No rompe nada visible. **Corregido después de H2** en `b0c4a53` (clave por posición); pendiente de confirmar en la próxima pasada.
3. **Fila de pestañas a 320 px.** Un `SPAN` de `shrink-0 truncate` sobresale del marco en la ventana de escritorio y en la barra de pestañas móvil. Probablemente es un desplazamiento horizontal intencional; no se verificó.
4. **Retraso del diálogo de recuperación (menor).** Tras recargar con un borrador pendiente, el diálogo «Recuperar cambios sin guardar» aparece unos instantes después de la carga; una acción inmediata sobre la página se queda debajo del diálogo. No pierde datos.
5. **Foco inicial de «Recuperar cambios sin guardar».** Sigue pendiente la observación 2 de H1 (el foco cae en «Descartar»).

### Después de la revisión final (2026-12-02)

- **B1 pasa.** Corregido en `588f8cb`. Medido con Playwright en modo memoria, proyecto de escritorio con las 14 piezas de la biblioteca, `[aria-label=Lienzo] main[data-zone=contenido]`: 1100 px → `scrollWidth` 453, `clientWidth` 453; 320 px → 273/273; 1440 px → 569/569 (panel lateral al lado, 224 px).
- **Observación 5 corregida** en `dedb6ae`: el foco inicial va a «Recuperar» (y al título en el conflicto); lo cubre `Editor.test.tsx`. Falta confirmarlo con un lector de pantalla en B4.
- `npm run verify`: 50 archivos, 773 pruebas, en verde. `test:db` y `test:int` no se repitieron (sin Docker).
- Siguen pendientes de persona: B4, B5 y A1–A9.

### Cuentas y datos creados

Modo memoria (`h2@example.test` y proyectos de prueba) desaparece al recargar el servidor. En Supabase local, `h2-b9-47849@example.test` y `h2-b8-95178@example.test` con un proyecto «B9»; `npm run db:reset` los elimina.
