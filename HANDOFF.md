# HANDOFF · hyvento-feria

## Dónde estamos

Rama `dev`, sin publicar (no hubo `push`). La construcción del plan v3 (`.wigi/plan/plan.md`, §16 prevalece) tiene todas las tareas T01–T46 hechas (T45 sin borrar archivos, ver abajo); H2 quedó parcial.

- **H1 pasó** (2026-12-01, commit `f117dc6`); evidencia en `docs/aceptacion.md`.
- **H2 parcial** (2026-12-02, commit `11540ac`; detalle en `docs/aceptacion.md`): `npm run verify` (50 archivos, 752 pruebas), `npm run test:db` (66) y `npm run test:int` (116) en verde; B2, B3, B6, B7, B8, B9 y B10 pasan; **B1 falla**; B4 y B5 son de persona; A1–A9 no se repasaron.
- Después de H2 se corrigió la clave repetida de `PaletteEditor` (`b0c4a53`).
- **Revisión final** (2026-12-02, `.wigi/revision-final.md`): sus 10 hallazgos `issue` están corregidos, de `f989899` a `5bc6be2`, cada uno con su prueba; `npm run verify` en verde (50 archivos, 773 pruebas). **B1 pasa** al medirlo en el navegador (ver abajo). Las sugerencias 11 (prueba de fronteras) y 12 (recuento redundante de IDs) quedan pendientes. No hay trabajo a medias ni `git stash`.
- **Catálogo móvil ampliado** (2026-12-02, de `f985e2a` a `b5721b5` y la vitrina): 12 componentes móviles pulidos (retícula de 8 pt, objetivos de 44 px, estados visibles; mismos ids, campos y precios); nuevos `comun.titulo`, `movil.portada-imagen`, `movil.portada-texto`, `movil.portada-carrusel`, `movil.portada-buscador` y `comun.agente` (botón de asistente, maqueta sin IA); estilos nuevos en `movil.barra-superior` (centrada, grande, buscador, transparente) y `movil.barra-pestanas` (clásica, flotante, central). Zona nueva `flotante` (solo en el código: el documento no guarda zonas, sin migración). `npm run verify` en verde (51 archivos, 849 pruebas). Revisado a ojo en el marco móvil con Playwright; el arrastre y la selección del asistente en el lienzo real no se probaron a mano.
- **Revisión del catálogo móvil** (2026-12-02, `.wigi/revision-catalogo-movil.md`, sobre `898a005..a61fef3`; después vino `bafdbbe`, barras de desplazamiento): corregidos los 5 `issue` (2 bloqueantes), la sugerencia 7 y el nitpick 8, de `424424d` a `a85b1ef`; de la 6 solo dos pruebas del editor. `npm run verify` en verde (51 archivos, 853 pruebas).
  - **1** (`424424d`): campo `implicit` en `Field`/`FieldSpec`; `normalizeProps` no escribe el `estilo` ausente de las barras y el render y el inspector leen el valor por defecto. Prueba con un documento de exactamente 180 000 bytes que se abre sin crecer y guarda un renombre de igual longitud.
  - **2** (`02cb601`, `e810484`): la zona `flotante` vive en una capa del tamaño de la fila (`container-type: size`, sin capturar clics); globo y chat miden como máximo `100cqh − 4.25rem` y recortan su parte central; con la fila por debajo de 9 rem (globo) o 12 rem (chat) solo queda el botón. Se adaptó una línea de `ScreenView.test.tsx` (la clase `absolute` está ahora en la capa).
  - **3** (`0e3b6b7`): la zona superior va `relative z-10`; la franja de 56 px de la barra transparente se selecciona sobre la portada y debajo se elige la portada (medido por coordenadas).
  - **4** (`6027fe5`): la clásica y la barra sin estilo vuelven al marcado de `898a005` (sin indicador, insignia ni barra de inicio); flotante y central ceden ancho y el botón central es adaptable. 3, 4 y 5 pestañas caben en el marco de 278 px de un viewport de 320.
  - **5** (`2301537`): sombras del mapa con `color-mix` de `--s-ink`.
  - **7** (`8c2a3a3`, `b0aba8e`): regla `reorderable` en `zones.ts`, compartida por lienzo y Capas; el bloque fijo solo en su zona no tiene asa ni arrastre, se anuncia como «bloque» y no como desactivado.
  - **8** (`a85b1ef`): `btnSoft` sale del kit a la portada con imagen; la portada de texto usa `eyebrow`.
  - **6** (`a029531`): prueba del editor con un proyecto en formato anterior (abre sin guardar, el inspector marca el estilo por defecto) y recorrido del asistente (añadir, elegir sin asa, ocultar, rechazar un segundo oculto, eliminar desde Capas); el resto, en «Lo que sigue».
  - Capturas en `.playwright-mcp/` (ignorado): `revision-2-chat-375.png`, `revision-2-chat-1280.png`, `revision-3-barra-transparente-375.png`, `revision-4-pestanas-{saludo,flotante,clasica}-320.png`.
- El producto funciona en modo memoria (`VITE_BACKEND=memoria`) y con Supabase local; nada está desplegado ni creado en la nube.

## Lo que sigue

1. **Prueba humana pendiente:** B4 con NVDA o VoiceOver; B5 en un iPhone con Safari y un Android con Chrome (incluye confirmar que la marca de inserción funciona en el Safari más antiguo disponible); repasar A1–A9. Conviene repetir también `npm run test:db` y `npm run test:int` con Docker, que no se corrieron tras estas correcciones.
2. Comprobar con Google real el retorno al destino guardado (hallazgo 7) y con dos pestañas reales el restablecimiento con cambio de cuenta (hallazgo 1).
3. Sugerencias 11 y 12 de la revisión final, si Juan las quiere.
3b. **Catálogo móvil, resto de la sugerencia 6:** pruebas que afirmen un resultado propio de cada variante (hoy se generan desde las opciones registradas), añadir el asistente por teclado y por arrastre desde la biblioteca, mostrarlo de nuevo desde Capas, y una prueba con geometría real (Playwright) para el recorte del flotante y la selección de la barra transparente. En Capas, un bloque de contenido solo en su zona sigue mostrando asa (regla anterior conservada).
4. `push` de `dev` cuando Juan lo decida, y la lista de apertura P1–P12 en el destino real.

Lo que se corrigió tras la revisión final:

- **1 · restablecimiento** (`f989899`): `setPassword` usa el token de la recuperación canjeada (`PUT /auth/v1/user`), nunca la sesión compartida entre pestañas.
- **2 · cambio de cuenta** (`3b86e7e`, `5bc6be2`): la zona protegida se remonta por identidad y el repositorio de la cuenta anterior se retira antes del último guardado del editor; una respuesta de `init()` sobre otra identidad se descarta.
- **3 y 4 · borradores y foco** (`dedb6ae`): el editor abierto retiene su borrador con Web Locks y las otras pestañas no lo ofrecen; al decidir se relee el borrador y, si cambió, se vuelve a ofrecer; al recuperar, el original se borra solo cuando la copia quedó guardada en el servidor. El modal enfoca «Recuperar» tras `showModal()`; en el conflicto, el título (Intro no elige versión).
- **5 · proyecto eliminado** (`c89032c`): sin reintentos; la pantalla de proyecto ausente ofrece «Guardarlos como proyecto nuevo», también al volver al enlace.
- **6 · nombres** (`ba8b370`): los tres campos de nombre escriben al teclear (`LiveNameInput`) y deshacen como un solo paso.
- **7 · Google** (`4dd64cb`): el destino se guarda con su propia clave y se consume al volver a `/acceso`.
- **8 · B1** (`588f8cb`): el panel lateral se queda como franja hasta 42rem de marco (también su variante compacta) y la zona de contenido es su propio contenedor. Medido en el navegador con las 14 piezas: contenido 453/453 px a 1100, 273/273 a 320, 569/569 a 1440 (`scrollWidth`/`clientWidth`).
- **9 · Safari 14** (`418cc88`): sin `findLast`.
- **10 · historial** (`6ef93f6`): con Navigation API se reanuda el mismo recorrido por su clave y el permiso se libera si no se completa; sin ella, se va a la dirección que alcanzó el recorrido.

## Lo que Juan tiene que configurar o decidir

1. **Cuentas y nube:** seguir `docs/configuracion-nube.md` (Supabase, Google, Resend con DNS en `hyvento.co`, Vercel, GitHub). Nada de eso se creó.
2. **Lista de apertura P1–P12:** está en `docs/configuracion-nube.md`, sección 9, con casillas. La ejecuta Juan en el destino de producción, después de H2. El alta queda cerrada hasta completarla.
3. **Aviso de privacidad:** `src/features/auth/ui/PrivacyPage.tsx` dice «PENDIENTE»; el texto lo aporta Hyvento (precondición de P5).
4. **Número de WhatsApp:** confirmar `WHATSAPP_NUMBER` en `src/lib/config.ts`.
5. **Archivos heredados del compañero (T45):** `src/components/Studio.tsx`, `MiniSite.tsx`, `Templates.tsx` y `Blocks.tsx` ya no se referencian desde la landing ni la app, pero **no se borraron**: el borrado espera la confirmación de Juan con su compañero (dueño de `MrxHuaang/hyvento-feria`). Comprobado con `grep`: nadie fuera de ellos mismos los importa.

## Supuestos vigentes

1. Nadie construye sin cuenta verificada. La landing es pública y no interactiva.
2. Código en inglés; interfaz, documentación y commits en español; literales de dominio en español.
3. Las cuentas en la nube son de Hyvento o personales, no de Wigilabs.
4. Se despliega en Vercel como sitio estático, sin funciones de servidor.
5. Un proyecto tiene hasta 8 pantallas; 40 bloques por pantalla; 600 caracteres por texto; 200 000 bytes por documento; 20 proyectos por usuario.
6. La cotización es simbólica en eurodólares; el Personalizado figura como «A cotizar».
7. En el constructor las imágenes son tramas grabadas: sin fotos remotas ni subida de archivos.
8. La salida hacia Hyvento es WhatsApp con el resumen y el identificador completo del proyecto.
9. El remitente de correo es un subdominio de `hyvento.co`; el dominio de la app está por definir.
10. La verificación del correo depende de que «Confirm email» esté activo (configuración obligatoria).
11. Entre la landing y la app se navega con recarga de documento.
12. El texto legal de privacidad lo aporta Hyvento; hasta entonces el registro de producción sigue cerrado.
13. **Configuración de Supabase en `supabase/config.jsonc`:** la CLI 3.5.0 genera JSONC, no `config.toml` como decía el plan. Se mantiene el formato de la CLI.
14. **Códigos de error de la API:** un sustituto suelto en el JSON lo rechaza PostgREST con `PGRST102` (no `22P02`); U+0000 da `22P05`. Las pruebas de integración esperan esos códigos.
15. **`name` y `platform` generados sin `NOT NULL`** y `content NOT NULL` (§16.1): un documento nulo da `23502`.
16. **Anuncios de arrastre en forma impersonal** («Se tomó «Mapa»»), para que concuerden con nombres masculinos y femeninos del catálogo.
17. **Modo memoria:** el enlace de verificación se muestra en pantalla y navega sin recargar (con recarga se perdería el usuario en memoria).
18. **CSP:** `font-src 'self' data:` porque Vite incrusta fuentes pequeñas como `data:`.
19. **Entrada del editor solo con opacidad** (T44): con desplazamiento, la colocación con teclado fallaba en las pruebas mientras la animación seguía en curso; los bloques nuevos sí llevan contorno punteado y revelado con `clip-path`.
20. **Táctil y desplazamiento automático (T42):** comprobados solo por código y por los valores de dnd-kit; en el navegador se probó el ratón. La aceptación táctil real es B5.

## Deuda conocida

- El repositorio es de un compañero (`MrxHuaang/hyvento-feria`); los archivos heredados siguen en el árbol (ver punto 5 de arriba).
- No hay CI obligatorio para mezclar: decisión de Juan y del dueño del repositorio. `.github/workflows/verificar.yml` corre pero no bloquea.
- `connect-src` de la CSP admite `https://*.supabase.co`; conviene estrecharlo al host real al desplegar (`docs/configuracion-nube.md`, sección 6).
- 27 avisos de oxlint en código heredado de la landing.
- El fragmento `Armillary` de la landing pesa más de 500 kB (aviso de Vite); no afecta a la app.
- `memoryProjects` usa `structuredClone` (Safari 15.4+); solo afecta al modo memoria, que no se publica.
- La prueba de Adelante sin Navigation API (`Editor.test.tsx`) pasa también con el código anterior en jsdom: no discrimina; la prueba con Navigation API sí.
- **Barra de pestañas con botón central:** con 3 o 5 pestañas el botón queda descentrado (se reparten `ceil(n/2)` a la izquierda) para conservar la cantidad elegida.
- **Puertos de Supabase local en Windows:** WinNAT puede reservar el rango que incluye 54321–54324 (`netsh interface ipv4 show excludedportrange protocol=tcp`). Arreglo, como administrador: `net stop winnat` y `net start winnat`; o mover temporalmente los puertos de `supabase/config.jsonc` (sin commitear) y pasar `MAILPIT_URL` a las pruebas de integración.
