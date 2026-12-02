# HANDOFF · hyvento-feria

## Dónde estamos

Rama `dev`, sin publicar (no hubo `push`). La construcción del plan v3 (`.wigi/plan/plan.md`, §16 prevalece) tiene todas las tareas T01–T46 hechas (T45 sin borrar archivos, ver abajo); H2 quedó parcial.

- **H1 pasó** (2026-12-01, commit `f117dc6`); evidencia en `docs/aceptacion.md`.
- **H2 parcial** (2026-12-02, commit `11540ac`; detalle en `docs/aceptacion.md`): `npm run verify` (50 archivos, 752 pruebas), `npm run test:db` (66) y `npm run test:int` (116) en verde; B2, B3, B6, B7, B8, B9 y B10 pasan; **B1 falla**; B4 y B5 son de persona; A1–A9 no se repasaron.
- Después de H2 se corrigió la clave repetida de `PaletteEditor` (`b0c4a53`). No hay trabajo a medias ni `git stash`.
- El producto funciona en modo memoria (`VITE_BACKEND=memoria`) y con Supabase local; nada está desplegado ni creado en la nube.

## Lo que sigue

1. **Corregir B1** y repetir H2 completa. Reproducción: proyecto de escritorio, añadir todas las piezas, editor a 1100 px de ventana: el área principal de la ventana (`[aria-label=Lienzo] main`) mide 229 px y su contenido 278 px, con barra horizontal y textos truncados cuando conviven Panel lateral y Formulario. Primero hay que medir en el navegador qué pieza de `src/features/catalog/components/escritorio/` impone ese ancho mínimo (tabla, kanban o métricas son candidatas) y ajustarla con container queries; el marco está en `src/features/builder/frames/`.
2. En la nueva pasada de H2: B4 con NVDA o VoiceOver y B5 en un iPhone con Safari y un Android con Chrome (los hace una persona), y repasar A1–A9.
3. Revisión final del código (no la hizo el constructor) y `push` de `dev` cuando Juan lo decida.
4. La lista de apertura P1–P12, en el destino real.

Observaciones menores de H2 (no bloquean): un elemento de la fila de pestañas sobresale del marco a 320 px; el diálogo «Recuperar cambios sin guardar» aparece un instante después de cargar y su foco inicial sigue en «Descartar».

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
- **Puertos de Supabase local en Windows:** WinNAT puede reservar el rango que incluye 54321–54324 (`netsh interface ipv4 show excludedportrange protocol=tcp`). Arreglo, como administrador: `net stop winnat` y `net start winnat`; o mover temporalmente los puertos de `supabase/config.jsonc` (sin commitear) y pasar `MAILPIT_URL` a las pruebas de integración.
