# Hyvento · Míralo antes de pagarlo

Sitio de Hyvento con dos mundos:

- **Landing** (`/`): portada en estilo grabado con una esfera armilar en 3D, vitrina animada del constructor (solo muestra), presentación (`/?pitch`) y hojas para imprimir (`/?imprimir`).
- **Constructor de ideas de software** (`/app`): la persona entra con una cuenta verificada (Google o correo y contraseña), elige web, escritorio o móvil, arma sus pantallas con una biblioteca de componentes, ajusta paleta, letra y esquinas, describe lo que no encuentra en un bloque «Personalizado» y envía el resumen a Hyvento por WhatsApp. Los proyectos se guardan en Supabase. No usa IA.

## Rutas

| Ruta | Qué es |
|---|---|
| `/` | Landing (`?pitch`, `?imprimir`) |
| `/acceso` | Entrar o crear cuenta |
| `/verificar` | Aviso de verificación pendiente y retorno del enlace del correo |
| `/restablecer` | Nueva contraseña |
| `/privacidad` | Aviso de privacidad |
| `/app` | Mis proyectos (requiere cuenta verificada) |
| `/app/p/:id` | Editor de un proyecto |

## Requisitos

- Node 24 (`.nvmrc`) y npm 11.
- Docker Desktop, solo para Supabase local y sus pruebas.

## Correr en local

### Modo memoria (sin Docker)

Datos ficticios en la memoria de la pestaña; sirve para ver el producto sin base de datos. Solo existe en desarrollo.

```bash
npm ci
echo VITE_BACKEND=memoria > .env.local
npm run dev
```

Abre http://localhost:5173/app, crea una cuenta con cualquier correo y contraseña, y pulsa el enlace de verificación que aparece en pantalla (en este modo no se envían correos). Al recargar la página se pierde todo.

### Con Supabase local

```bash
npm ci
npm run db:start                 # Docker encendido; imprime la URL y la clave publicable
cp .env.example .env.local       # pega la clave publicable en VITE_SUPABASE_PUBLISHABLE_KEY
npm run dev
```

- `npx supabase status -o env` vuelve a mostrar la URL y las claves.
- Los correos (verificación, recuperación) no salen a internet: se leen en Mailpit, http://127.0.0.1:54324.
- `npm run db:reset` vuelve a aplicar las migraciones desde cero; `npm run db:stop` apaga los contenedores.
- Google en local está apagado por defecto; ver `AGENTS.md`, sección «Supabase local».

## Comandos

| Qué | Comando |
|---|---|
| Instalar | `npm ci` |
| Desarrollo | `npm run dev` (puerto 5173) |
| Lint | `npm run lint` |
| Pruebas unitarias | `npm test` |
| Compilar | `npm run build` |
| Verificar todo | `npm run verify` (lint + pruebas + compilación) |
| Supabase local | `npm run db:start` · `npm run db:stop` · `npm run db:reset` |
| Pruebas de base de datos (pgTAP) | `npm run test:db` |
| Pruebas de integración | `npm run test:int` (tras `npm run db:start`) |

## Añadir un componente al catálogo

Un componente es un solo archivo; el registro lo descubre solo.

1. Crea `src/features/catalog/components/<web|escritorio|movil|comun>/<id>.tsx` con `export default define({ ... })`: `id`, `platforms`, `category`, `zone` si es fija (`superior`, `lateral`, `inferior` o `flotante`, la esquina inferior derecha sobre el contenido), `name`, `hint`, `icon`, `fields` (de 1 a 6, cada texto con `max` ≤ 600), `defaults`, `price`, `days` y `Render`.
2. Píntalo con el kit (`src/features/catalog/kit.tsx`) y solo variables `--s-*`: sin colores literales, sin fotos remotas y sin controles reales (`button`, `a`, `input`…). Es una maqueta.
3. El texto de los campos se pinta solo como texto; nunca llega a `href`, `src`, `style` ni `class`.
4. `npm test`: `registry.test.tsx` comprueba ids únicos, la pasada hostil y la prohibición de controles.
5. Para un estilo nuevo en un componente existente, añade un campo `opcion` cuyo valor por defecto reproduzca el aspecto anterior: los proyectos guardados sin ese campo lo reciben de `defaults` y se ven igual.

Usa `src/features/catalog/components/movil/lista.tsx` como referencia.

## Arquitectura

Capas `shared` ← `domain` ← `data` ← `ui`; `app` compone. El detalle y las reglas están en `AGENTS.md`; las comprueba `src/test/boundaries.test.ts`.

## Despliegue

Vercel como sitio estático (`vercel.json`: reescrituras y cabeceras de seguridad). La puesta en la nube y la lista de apertura a producción están en `docs/configuracion-nube.md`; el estado del trabajo, en `HANDOFF.md`.

## Stack

Vite, React 19, TypeScript, Tailwind CSS v4, wouter, dnd-kit, Supabase (Auth y Postgres con RLS), GSAP; en la landing además Lenis y Three.js. Pruebas con Vitest, Testing Library, pgTAP y Mailpit.

## Antes de usarlo en serio

- `src/lib/config.ts`: confirma que `WHATSAPP_NUMBER` es el número de Hyvento.
- `src/features/auth/ui/PrivacyPage.tsx`: el aviso de privacidad está «PENDIENTE» hasta que Hyvento entregue el texto; sin él no se abre el registro.
